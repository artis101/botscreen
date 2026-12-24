import fs from "node:fs"
import path from "node:path"
import jscad from "@jscad/modeling"
import {
  buildAcrylicPanel,
  buildButtonBracket,
  buildCaseBody,
  buildCaseRear,
  buildFrontBezel,
  buildTopButtonCap,
  getCaseBounds,
} from "../src/case/botscreen-case"

const { geometries } = jscad
const OUT_DIR = path.resolve("dist/case")

type Vec3 = [number, number, number]

/**
 * Triangulate and make watertight: weld vertices to 1 um, then split every triangle edge that has
 * another triangle's vertex on it, so neighbouring triangles always share whole edges.
 */
function watertightTriangles(geom: any): Vec3[][] {
  const verts: Vec3[] = []
  const cells = new Map<string, number>()
  const weld = (v: number[]) => {
    const c = v.map((x) => Math.round(x * 1000))
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++) {
          const hit = cells.get(`${c[0] + dx},${c[1] + dy},${c[2] + dz}`)
          if (hit !== undefined) return hit
        }
    cells.set(c.join(","), verts.length)
    return verts.push([c[0] / 1000, c[1] / 1000, c[2] / 1000]) - 1
  }
  const polys: number[][] = geometries.geom3
    .toPolygons(geom)
    .map((p: any) => p.vertices.map(weld).filter((v: number, i: number, a: number[]) => v !== a[(i + 1) % a.length]))
    .filter((p: number[]) => p.length >= 3)

  const onEdge = (a: number, b: number): number[] => {
    const [p, q] = [verts[a], verts[b]]
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]
    const len2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2
    const hits: [number, number][] = []
    for (let i = 0; i < verts.length; i++) {
      if (i === a || i === b) continue
      const v = verts[i]
      const t = ((v[0] - p[0]) * d[0] + (v[1] - p[1]) * d[1] + (v[2] - p[2]) * d[2]) / len2
      if (t <= 0 || t >= 1) continue
      if (Math.hypot(v[0] - p[0] - t * d[0], v[1] - p[1] - t * d[1], v[2] - p[2] - t * d[2]) < 0.003) hits.push([t, i])
    }
    return hits.sort((x, y) => x[0] - y[0]).map((h) => h[1])
  }

  const tris: Vec3[][] = []
  for (const poly of polys) {
    const ring = poly.flatMap((v, i) => [v, ...onEdge(v, poly[(i + 1) % poly.length])])
    if (ring.length === 3) {
      tris.push(ring.map((i) => verts[i]))
      continue
    }
    // Polygons are convex, so a fan from the centroid never overlaps itself
    const c = [0, 1, 2].map((k) => poly.reduce((s, i) => s + verts[i][k], 0) / poly.length) as Vec3
    ring.forEach((v, i) => tris.push([c, verts[v], verts[ring[(i + 1) % ring.length]]]))
  }

  const edges = new Map<string, number>()
  for (const t of tris)
    for (let i = 0; i < 3; i++) {
      const [a, b] = [t[i].join(), t[(i + 1) % 3].join()]
      if (a === b) continue
      edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) ?? 0) + 1)
      edges.set(`${b}|${a}`, (edges.get(`${b}|${a}`) ?? 0) - 1)
    }
  const open = [...edges.values()].filter((n) => n > 0).length
  if (open) throw new Error(`Mesh is not watertight: ${open} unmatched edges`)
  return tris
}

function geom3ToBinaryStl(geom: any, headerText: string): { buf: Buffer; triCount: number } {
  const tris: number[][] = []
  for (const [v0, v1, v2] of watertightTriangles(geom)) {
    const [ux, uy, uz] = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]]
    const [vx, vy, vz] = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]]
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const len = Math.hypot(n[0], n[1], n[2]) || 1
    tris.push([n[0] / len, n[1] / len, n[2] / len, ...v0, ...v1, ...v2])
  }

  const buf = Buffer.alloc(84 + tris.length * 50)
  buf.write(headerText.slice(0, 79), 0, "ascii")
  buf.writeUInt32LE(tris.length, 80)

  let offset = 84
  for (const t of tris) {
    for (let i = 0; i < 12; i++) {
      buf.writeFloatLE(t[i], offset)
      offset += 4
    }
    buf.writeUInt16LE(0, offset)
    offset += 2
  }
  return { buf, triCount: tris.length }
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const parts = [
    { file: "botscreen-case-body.stl", label: "Botscreen CRT-16 Rounded Cube Body", build: buildCaseBody },
    { file: "botscreen-front-bezel.stl", label: "Botscreen CRT-16 Clip-Over Front Bezel", build: buildFrontBezel },
    { file: "botscreen-case-rear.stl", label: "Botscreen CRT-16 Rear Cover", build: buildCaseRear },
    { file: "botscreen-top-button-cap.stl", label: "Botscreen CRT-16 Sculpted Top Button Cap", build: buildTopButtonCap },
    { file: "botscreen-button-bracket.stl", label: "Botscreen CRT-16 Top Button Bracket", build: buildButtonBracket },
    { file: "botscreen-acrylic-panel.stl", label: "Botscreen CRT-16 Blacked-Out Acrylic Panel", build: buildAcrylicPanel },
  ]

  for (const part of parts) {
    const t0 = Date.now()
    const geom = part.build()
    const [min, max] = getCaseBounds(geom)
    const { buf, triCount } = geom3ToBinaryStl(geom, part.label)
    const outPath = path.join(OUT_DIR, part.file)
    fs.writeFileSync(outPath, buf)

    const expectedBytes = 84 + 50 * triCount
    if (buf.length !== expectedBytes || triCount === 0) {
      throw new Error(`Invalid STL size for ${part.file}: ${buf.length} !== ${expectedBytes}`)
    }
    console.log(
      `  ${part.file.padEnd(30)} ${triCount.toString().padStart(6)} tris  ` +
        `${(buf.length / 1024).toFixed(1).padStart(7)} KB  ` +
        `size=[${(max[0] - min[0]).toFixed(1)}, ${(max[1] - min[1]).toFixed(1)}, ${(max[2] - min[2]).toFixed(1)}] mm  ` +
        `(${((Date.now() - t0) / 1000).toFixed(2)}s)`
    )
  }
  console.log("Case STL export complete ->", OUT_DIR)
}

main()
