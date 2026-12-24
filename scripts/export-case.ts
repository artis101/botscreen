import fs from "node:fs"
import path from "node:path"
import jscad from "@jscad/modeling"
import {
  buildAcrylicPanel,
  buildCaseBody,
  buildCaseRear,
  buildFrontBezel,
  buildTopButtonCap,
  getCaseBounds,
} from "../src/case/botscreen-case"

const { geometries } = jscad
const OUT_DIR = path.resolve("dist/case")

function geom3ToBinaryStl(geom: any, headerText: string): { buf: Buffer; triCount: number } {
  const polygons = geometries.geom3.toPolygons(geom)
  const tris: number[][] = []

  for (const poly of polygons) {
    const verts = poly.vertices
    if (!verts || verts.length < 3) continue
    const v0 = verts[0]
    for (let i = 1; i < verts.length - 1; i++) {
      const v1 = verts[i]
      const v2 = verts[i + 1]
      const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2]
      const vx = v2[0] - v0[0], vy = v2[1] - v0[1], vz = v2[2] - v0[2]
      let nx = uy * vz - uz * vy
      let ny = uz * vx - ux * vz
      let nz = ux * vy - uy * vx
      const len = Math.hypot(nx, ny, nz)
      if (len < 1e-10) continue
      nx /= len; ny /= len; nz /= len
      tris.push([nx, ny, nz, v0[0], v0[1], v0[2], v1[0], v1[1], v1[2], v2[0], v2[1], v2[2]])
    }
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
