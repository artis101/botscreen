import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import JSZip from "jszip"
import { ANTENNA_KEEPOUT, USBC_PLACEMENT } from "../src/shared/geometry"

let passed = 0
let failed = 0

async function check(name: string, fn: () => void | Promise<void>) {
  try {
    await fn()
    console.log(`  PASS  ${name}`)
    passed++
  } catch (err: any) {
    console.error(`  FAIL  ${name}: ${err.message}`)
    failed++
  }
}

type Aper = { shape: string; params: number[] }
type Flash = { x: number; y: number; def: Aper; dark: boolean }
type Draw = { x1: number; y1: number; x2: number; y2: number; def: Aper; dark: boolean }

function parseGerber(file: string) {
  const lines = fs.readFileSync(file, "utf8").split("\n")
  const apers = new Map<string, Aper>()
  let curAper = ""
  let curX = 0
  let curY = 0
  let inRegion = false
  let dark = true
  let dec = 6
  const flashes: Flash[] = []
  const draws: Draw[] = []
  const regions: { dark: boolean; rings: [number, number][][] }[] = []
  let regRings: [number, number][][] = []
  let curRing: [number, number][] = []

  for (const raw of lines) {
    const l = raw.trim()
    const fm = l.match(/%FSLAX(\d)(\d)Y/)
    if (fm) dec = Number(fm[2])
    if (l.startsWith("%LPD")) dark = true
    if (l.startsWith("%LPC")) dark = false
    const am = l.match(/^%ADD(\d+)([A-Za-z0-9_]+),([^*]+)\*%/)
    if (am) apers.set(`D${am[1]}`, { shape: am[2], params: am[3].split("X").map(Number) })
    if (/^D\d+\*$/.test(l) && !["D01*", "D02*", "D03*"].includes(l)) curAper = l.slice(0, -1)
    if (l === "G36*") {
      inRegion = true
      regRings = []
      curRing = []
      continue
    }
    if (l === "G37*") {
      inRegion = false
      if (curRing.length >= 3) regRings.push(curRing)
      if (regRings.length) regions.push({ dark, rings: regRings })
      regRings = []
      curRing = []
      continue
    }
    const m = l.match(/^(?:G0?[123])?(?:X(-?\d+))?(?:Y(-?\d+))?.*?(D0[123])\*$/)
    if (!m) continue
    const nx = m[1] !== undefined ? Number(m[1]) / 10 ** dec : curX
    const ny = m[2] !== undefined ? Number(m[2]) / 10 ** dec : curY
    const op = m[3]
    if (inRegion) {
      if (op === "D02") {
        if (curRing.length >= 3) regRings.push(curRing)
        curRing = [[nx, ny]]
      } else if (op === "D01") {
        curRing.push([nx, ny])
      }
    } else {
      const def = apers.get(curAper) || { shape: "C", params: [0.15] }
      if (op === "D03") flashes.push({ x: nx, y: ny, def, dark })
      else if (op === "D01") draws.push({ x1: curX, y1: curY, x2: nx, y2: ny, def, dark })
    }
    curX = nx
    curY = ny
  }
  return { flashes, draws, regions }
}

function parseExcellon(file: string) {
  const lines = fs.readFileSync(file, "utf8").split("\n")
  const tools = new Map<string, number>()
  let curT = ""
  const holes: { x: number; y: number; d: number }[] = []
  for (const raw of lines) {
    const l = raw.trim()
    const tm = l.match(/^(T\d+)C([\d.]+)$/)
    if (tm) tools.set(tm[1], Number(tm[2]))
    else if (tools.has(l)) curT = l
    else {
      const sm = l.match(/^X([-\d.]+)Y([-\d.]+)G85X([-\d.]+)Y([-\d.]+)$/)
      if (sm) {
        holes.push({
          x: (Number(sm[1]) + Number(sm[3])) / 2,
          y: (Number(sm[2]) + Number(sm[4])) / 2,
          d: tools.get(curT) || 0.3,
        })
      } else {
        const hm = l.match(/^X([-\d.]+)Y([-\d.]+)$/)
        if (hm) holes.push({ x: Number(hm[1]), y: Number(hm[2]), d: tools.get(curT) || 0.3 })
      }
    }
  }
  return holes
}

function checkGerberNetlist(boardName: string, layerFiles: string[], pthDrillFile: string, halfSize: number, res = 0.04) {
  const size = halfSize * 2
  const W = Math.round(size / res) + 1
  const toI = (x: number) => Math.max(0, Math.min(W - 1, Math.round((x + halfSize) / res)))
  const toJ = (y: number) => Math.max(0, Math.min(W - 1, Math.round((y + halfSize) / res)))
  const dir = path.resolve(`dist/${boardName}/gerbers`)

  const grids = layerFiles.map((f) => {
    const g = new Uint8Array(W * W)
    const parsed = parseGerber(path.join(dir, f))
    const fillDisc = (cx: number, cy: number, r: number, val: number) => {
      const i0 = toI(cx - r), i1 = toI(cx + r), j0 = toJ(cy - r), j1 = toJ(cy + r)
      const r2 = r * r + 1e-9
      for (let j = j0; j <= j1; j++) {
        const y = -halfSize + j * res
        for (let i = i0; i <= i1; i++) {
          const x = -halfSize + i * res
          if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) g[j * W + i] = val
        }
      }
    }
    const fillRect = (cx: number, cy: number, hw: number, hh: number, val: number) => {
      for (let j = toJ(cy - hh); j <= toJ(cy + hh); j++)
        for (let i = toI(cx - hw); i <= toI(cx + hw); i++) g[j * W + i] = val
    }
    for (const reg of parsed.regions) {
      const val = reg.dark ? 1 : 0
      let minY = Infinity, maxY = -Infinity
      for (const ring of reg.rings) for (const [, y] of ring) { minY = Math.min(minY, y); maxY = Math.max(maxY, y) }
      for (let j = toJ(minY); j <= toJ(maxY); j++) {
        const y = -halfSize + j * res + 1e-7
        const xs: number[] = []
        for (const ring of reg.rings) {
          for (let k = 0, m = ring.length - 1; k < ring.length; m = k++) {
            const [x1, y1] = ring[m], [x2, y2] = ring[k]
            if ((y1 > y) !== (y2 > y)) xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1))
          }
        }
        xs.sort((a, b) => a - b)
        for (let k = 0; k + 1 < xs.length; k += 2) {
          for (let i = toI(xs[k]); i <= toI(xs[k + 1]); i++) {
            const x = -halfSize + i * res
            if (x >= xs[k] - 1e-6 && x <= xs[k + 1] + 1e-6) g[j * W + i] = val
          }
        }
      }
    }
    for (const fl of parsed.flashes) {
      const val = fl.dark ? 1 : 0
      if (fl.def.shape === "C") fillDisc(fl.x, fl.y, fl.def.params[0] / 2, val)
      else fillRect(fl.x, fl.y, fl.def.params[0] / 2, (fl.def.params[1] ?? fl.def.params[0]) / 2, val)
    }
    for (const dr of parsed.draws) {
      const val = dr.dark ? 1 : 0
      const r = dr.def.params[0] / 2
      const len = Math.hypot(dr.x2 - dr.x1, dr.y2 - dr.y1)
      const steps = Math.max(1, Math.ceil(len / (res * 0.5)))
      for (let s = 0; s <= steps; s++) fillDisc(dr.x1 + ((dr.x2 - dr.x1) * s) / steps, dr.y1 + ((dr.y2 - dr.y1) * s) / steps, r, val)
    }
    return g
  })

  const drillPath = path.join(dir, pthDrillFile)
  const drills = fs.existsSync(drillPath) ? parseExcellon(drillPath) : []
  const N = W * W
  const compId = new Int32Array(layerFiles.length * N).fill(-1)
  const parent: number[] = []
  const find = (a: number) => {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]]
      a = parent[a]
    }
    return a
  }
  const unite = (a: number, b: number) => {
    a = find(a)
    b = find(b)
    if (a !== b) parent[a] = b
  }

  for (let l = 0; l < layerFiles.length; l++) {
    const g = grids[l], base = l * N
    for (let j = 0; j < W; j++) {
      for (let i = 0; i < W; i++) {
        const idx = j * W + i
        if (!g[idx]) continue
        let id = -1
        if (i > 0 && g[idx - 1]) id = compId[base + idx - 1]
        if (j > 0 && g[idx - W]) {
          const up = compId[base + idx - W]
          if (id < 0) id = up
          else unite(id, up)
        }
        if (id < 0) {
          id = parent.length
          parent.push(id)
        }
        compId[base + idx] = id
      }
    }
  }
  for (const d of drills) {
    const idx = toJ(d.y) * W + toI(d.x)
    let anchor = -1
    for (let l = 0; l < layerFiles.length; l++) {
      const cid = compId[l * N + idx]
      if (cid >= 0) {
        if (anchor < 0) anchor = cid
        else unite(anchor, cid)
      }
    }
  }

  const cj = JSON.parse(fs.readFileSync(path.resolve(`dist/${boardName}/${boardName}.circuit.json`), "utf8"))
  const srcNets = new Map<string, string>(cj.filter((e: any) => e.type === "source_net").map((n: any) => [n.source_net_id, n.name]))
  const portToNet = new Map<string, string>()
  for (const st of cj.filter((e: any) => e.type === "source_trace")) {
    const netName = (st.connected_source_net_ids || []).map((id: string) => srcNets.get(id)).find(Boolean) || st.source_trace_id
    for (const pid of st.connected_source_port_ids || []) portToNet.set(pid, netName)
  }
  const pcbPortToNet = new Map<string, string>()
  for (const pp of cj.filter((e: any) => e.type === "pcb_port")) {
    if (portToNet.has(pp.source_port_id)) pcbPortToNet.set(pp.pcb_port_id, portToNet.get(pp.source_port_id)!)
  }

  const netToRoot = new Map<string, Set<number>>()
  const rootToNet = new Map<number, Set<string>>()
  let missingCopper = 0
  let checkedPads = 0
  const botLayer = layerFiles.length - 1
  for (const pad of cj.filter((e: any) => e.type === "pcb_smtpad" || e.type === "pcb_plated_hole")) {
    const l = pad.layer === "bottom" ? botLayer : 0
    const rawId = compId[l * N + toJ(pad.y) * W + toI(pad.x)]
    if (rawId < 0) {
      missingCopper++
      continue
    }
    checkedPads++
    const net = pcbPortToNet.get(pad.pcb_port_id)
    if (!net) continue
    const root = find(rawId)
    if (!netToRoot.has(net)) netToRoot.set(net, new Set())
    netToRoot.get(net)!.add(root)
    if (!rootToNet.has(root)) rootToNet.set(root, new Set())
    rootToNet.get(root)!.add(net)
  }

  const opens = [...netToRoot.entries()].filter(([, s]) => s.size > 1)
  const shorts = [...rootToNet.entries()].filter(([, s]) => s.size > 1)
  assert.equal(missingCopper, 0, `${boardName}: ${missingCopper} pads missing Gerber copper`)
  assert.equal(opens.length, 0, `${boardName}: opens on ${opens.map(([n]) => n).join(", ")}`)
  assert.equal(shorts.length, 0, `${boardName}: shorts on ${shorts.map(([, s]) => [...s].join("/")).join("; ")}`)
  assert.ok(checkedPads > 0, `${boardName}: no pads checked`)

  return { grids, W, halfSize, res, toI, toJ, cj }
}

function segRectDist(x1: number, y1: number, x2: number, y2: number, rx: number, ry: number, hw: number, hh: number) {
  const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.02))
  let minD = Infinity
  for (let i = 0; i <= steps; i++) {
    const x = x1 + ((x2 - x1) * i) / steps
    const y = y1 + ((y2 - y1) * i) / steps
    minD = Math.min(minD, Math.hypot(Math.max(0, Math.abs(x - rx) - hw), Math.max(0, Math.abs(y - ry) - hh)))
  }
  return minD
}

async function main() {
  console.log("=== Raw Gerber & CAM Verification ===")

  await check("All 4 Gerber zips match their gerbers/ folders byte-for-byte", async () => {
    for (const b of ["main-board", "baffle-grid", "backplate", "button-board"]) {
      const dir = path.resolve(`dist/${b}/gerbers`)
      const zip = await JSZip.loadAsync(fs.readFileSync(path.resolve(`dist/${b}/${b}-gerbers.zip`)))
      const dirFiles = fs.readdirSync(dir).sort()
      const zipFiles = Object.keys(zip.files).sort()
      assert.deepEqual(zipFiles, dirFiles, `${b} zip file list mismatch`)
      for (const f of dirFiles) {
        const a = fs.readFileSync(path.join(dir, f), "utf8")
        const c = await zip.files[f].async("string")
        assert.equal(c, a, `${b}/${f} differs between zip and folder`)
      }
    }
  })

  await check("All 4 Edge_Cuts.gbr files contain exact, closed polygons", () => {
    const expected: Record<string, number> = { "main-board": 1, "baffle-grid": 261, backplate: 2, "button-board": 1 }
    for (const [b, count] of Object.entries(expected)) {
      const lines = fs.readFileSync(path.resolve(`dist/${b}/gerbers/Edge_Cuts.gbr`), "utf8").split("\n")
      let dec = 6, sx: number | null = null, sy: number | null = null, cx = 0, cy = 0, polys = 0, openPolys = 0
      for (const raw of lines) {
        const l = raw.trim()
        const fm = l.match(/%FSLAX(\d)(\d)Y/)
        if (fm) dec = Number(fm[2])
        const m = l.match(/^(?:G0?[123])?(?:X(-?\d+))?(?:Y(-?\d+))?.*?(D0[12])\*$/)
        if (!m) continue
        const nx = m[1] !== undefined ? Number(m[1]) / 10 ** dec : cx
        const ny = m[2] !== undefined ? Number(m[2]) / 10 ** dec : cy
        if (m[3] === "D02") {
          if (sx !== null && Math.hypot(cx - sx, cy - sy) > 0.005) openPolys++
          sx = nx; sy = ny; polys++
        }
        cx = nx; cy = ny
      }
      if (sx !== null && Math.hypot(cx - sx, cy - sy) > 0.005) openPolys++
      assert.equal(openPolys, 0, `${b} has ${openPolys} unclosed Edge_Cuts polygons`)
      assert.equal(polys, count, `${b} expected ${count} polygons, got ${polys}`)
    }
  })

  let mainRes!: ReturnType<typeof checkGerberNetlist>
  await check("main-board 4-layer raw Gerber + PTH netlist: 0 missing pads, 0 opens, 0 shorts", () => {
    mainRes = checkGerberNetlist("main-board", ["F_Cu.gbr", "In1_Cu.gbr", "In2_Cu.gbr", "B_Cu.gbr"], "drill-L1-L4.drl", 40, 0.04)
  })

  await check("button-board 2-layer raw Gerber + PTH netlist: 0 missing pads, 0 opens, 0 shorts & 7 MX NPTH holes", () => {
    checkGerberNetlist("button-board", ["F_Cu.gbr", "B_Cu.gbr"], "drill-L1-L2.drl", 16, 0.04)
    const btnNpth = parseExcellon(path.resolve("dist/button-board/gerbers/drill_npth.drl"))
    assert.equal(btnNpth.length, 7, `Expected 7 NPTH holes on button-board, got ${btnNpth.length}`)
    for (const [hx, hy, hd] of [
      [-12, 0, 2.7],
      [12, 0, 2.7],
      [0, 0, 4.05],
      [-5.08, 0, 1.75],
      [5.08, 0, 1.75],
      [-3.81, 2.54, 3.0],
      [2.54, 5.08, 3.0],
    ]) {
      assert.ok(
        btnNpth.find((h) => Math.hypot(h.x - hx, h.y - hy) < 0.02 && Math.abs(h.d - hd) < 0.02),
        `button-board drill_npth.drl missing (${hx}, ${hy}) D=${hd} mm`
      )
    }
  })

  await check("Raw Gerbers: 0 antenna copper, 0 In1_Cu traces, 6 NPTH holes with >=0.24 mm copper clearance", () => {
    const { grids, W, halfSize, res, toI, toJ } = mainRes
    for (let l = 0; l < 4; l++) {
      for (let j = toJ(ANTENNA_KEEPOUT.yMin + 0.05); j <= toJ(ANTENNA_KEEPOUT.yMax - 0.05); j++) {
        for (let i = toI(ANTENNA_KEEPOUT.xMin + 0.05); i <= toI(ANTENNA_KEEPOUT.xMax - 0.05); i++) {
          assert.equal(grids[l][j * W + i], 0, `Copper inside antenna keepout on layer ${l}`)
        }
      }
    }
    const in1 = parseGerber(path.resolve("dist/main-board/gerbers/In1_Cu.gbr"))
    assert.equal(in1.draws.length, 0, `In1_Cu.gbr has ${in1.draws.length} routed trace draws`)

    const npth = parseExcellon(path.resolve("dist/main-board/gerbers/drill_npth.drl"))
    assert.equal(npth.length, 6, `Expected 6 NPTH holes (4x M2.5 + 2x J1 pegs), got ${npth.length}`)
    for (const dx of [-3.75, 3.75]) {
      assert.ok(
        npth.find((h) => Math.abs(h.d - 0.65) < 0.01 && Math.hypot(h.x - (USBC_PLACEMENT.x + dx), h.y - USBC_PLACEMENT.y) < 0.01),
        `Missing 0.65 mm J1 peg NPTH hole at (${USBC_PLACEMENT.x + dx}, ${USBC_PLACEMENT.y})`
      )
    }
    for (const h of npth) {
      const checkR = h.d / 2 + 0.24
      for (let l = 0; l < 4; l++) {
        for (let j = toJ(h.y - checkR); j <= toJ(h.y + checkR); j++) {
          const y = -halfSize + j * res
          for (let i = toI(h.x - checkR); i <= toI(h.x + checkR); i++) {
            const x = -halfSize + i * res
            if (Math.hypot(x - h.x, y - h.y) <= checkR) {
              assert.equal(grids[l][j * W + i], 0, `Copper within 0.24 mm of NPTH hole (${h.x},${h.y}) on layer ${l}`)
            }
          }
        }
      }
    }
  })

  await check("All vias tented both sides & zero silkscreen-over-pad mask collisions (main & button boards)", () => {
    for (const b of ["main-board", "button-board"]) {
      const fMask = parseGerber(path.resolve(`dist/${b}/gerbers/F_Mask.gbr`))
      const bMask = parseGerber(path.resolve(`dist/${b}/gerbers/B_Mask.gbr`))
      const fSilk = parseGerber(path.resolve(`dist/${b}/gerbers/F_SilkScreen.gbr`))
      const bSilk = parseGerber(path.resolve(`dist/${b}/gerbers/B_SilkScreen.gbr`))

      if (b === "main-board") {
        const vias = mainRes.cj.filter((e: any) => e.type === "pcb_via")
        for (const v of vias) {
          for (const [side, mask] of [["Top", fMask], ["Bottom", bMask]] as const) {
            const hit = mask.flashes.find((m) => Math.hypot(m.x - v.x, m.y - v.y) < 0.15)
            assert.ok(!hit, `Untented via at (${v.x},${v.y}) on ${side}`)
          }
        }
      }

      for (const [side, mask, silk] of [["Top", fMask, fSilk], ["Bottom", bMask, bSilk]] as const) {
        const hits: string[] = []
        for (const d of silk.draws) {
          const sw = (d.def.params[0] || 0.12) / 2
          for (const m of mask.flashes) {
            const hw = m.def.params[0] / 2
            const hh = (m.def.params[1] ?? m.def.params[0]) / 2
            const gap = segRectDist(d.x1, d.y1, d.x2, d.y2, m.x, m.y, hw, hh) - sw
            if (gap < 0) {
              hits.push(`(${m.x.toFixed(2)},${m.y.toFixed(2)}):${gap.toFixed(3)}`)
              break
            }
          }
        }
        assert.equal(hits.length, 0, `${b} ${side} silkscreen hits ${hits.length} mask openings: ${hits.slice(0, 5).join(", ")}`)
      }
    }
  })

  console.log(`\n=== GERBER CAM SUMMARY: ${passed} passed, ${failed} failed ===`)
  if (failed > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
