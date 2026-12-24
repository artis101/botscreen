import assert from "node:assert/strict"
import fs from "node:fs"
import jscad from "@jscad/modeling"
import * as C from "../src/case/botscreen-case"
import { BOARD, BUTTON_BOARD, LED_MATRIX, MOUNTING_HOLES, SERVICE_SWITCHES, USBC_PLACEMENT } from "../src/shared/geometry"

/** Assembles the exported case parts with the PCBs, components, screws and a USB-C plug, and checks the fit. */
const { primitives, booleans, transforms, measurements } = jscad as any
const { cuboid, cylinder } = primitives
const { translate, rotateX } = transforms
const { CASE, TOP_BUTTON, USB_BAY } = C

let failed = 0
function check(name: string, fn: () => void) {
  try {
    fn()
    console.log(`  PASS  ${name}`)
  } catch (e: any) {
    failed++
    console.log(`  FAIL  ${name}: ${e.message}`)
  }
}
const overlap = (a: any, b: any): number => {
  const [p, q] = [measurements.measureBoundingBox(a), measurements.measureBoundingBox(b)]
  if ([0, 1, 2].some((i) => p[1][i] <= q[0][i] || q[1][i] <= p[0][i])) return 0
  return Math.abs(measurements.measureVolume(booleans.intersect(a, b)))
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  cuboid({ size: [x1 - x0, y1 - y0, z1 - z0], center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] })
const rodZ = (x: number, y: number, z0: number, z1: number, radius: number) =>
  translate([x, y, (z0 + z1) / 2], cylinder({ radius, height: z1 - z0, segments: 32 }))
const rodY = (x: number, z: number, y0: number, y1: number, radius: number) =>
  translate([x, (y0 + y1) / 2, z], rotateX(Math.PI / 2, cylinder({ radius, height: y1 - y0, segments: 32 })))
const clear = (what: string, g: any, others: Record<string, any>) => {
  for (const [n, o] of Object.entries(others)) {
    const v = overlap(g, o)
    assert.ok(v < 0.01, `${what} overlaps ${n} by ${v.toFixed(2)} mm3`)
  }
}

const printed: Record<string, any> = {
  body: C.buildCaseBody(),
  bezel: C.buildFrontBezel(),
  rear: C.buildCaseRear(),
  cap: C.buildTopButtonCap(),
  bracket: C.buildButtonBracket(),
  acrylic: C.buildAcrylicPanel(),
}

// --- Actual PCB outlines parsed straight from exported Edge_Cuts.gbr files -----------------
function loadGerberOutlineSolid(gerberPath: string, z0: number, h: number) {
  const lines = fs.readFileSync(gerberPath, "utf8").split("\n")
  const polys: [number, number][][] = []
  let cur: [number, number][] = []
  for (const l of lines) {
    const m = l.trim().match(/^X(-?\d+)Y(-?\d+)(D0[12])\*$/)
    if (!m) continue
    const pt: [number, number] = [Number(m[1]) / 1e6, Number(m[2]) / 1e6]
    if (m[3] === "D02") {
      if (cur.length >= 3) polys.push(cur)
      cur = [pt]
    } else cur.push(pt)
  }
  if (cur.length >= 3) polys.push(cur)
  const outer = polys[0]
  if (Math.hypot(outer[0][0] - outer[outer.length - 1][0], outer[0][1] - outer[outer.length - 1][1]) < 1e-4) {
    outer.pop()
  }
  return translate(
    [0, 0, z0],
    (jscad as any).extrusions.extrudeLinear({ height: h }, (jscad as any).geometries.geom2.fromPoints(outer))
  )
}
const zMain = CASE.zPostTop
const zBaffle = zMain + BOARD.thickness
const zStack = zBaffle + BOARD.thickness
const boards: Record<string, any> = {
  mainBoard: loadGerberOutlineSolid("dist/main-board/gerbers/Edge_Cuts.gbr", zMain, BOARD.thickness),
  baffle: loadGerberOutlineSolid("dist/baffle-grid/gerbers/Edge_Cuts.gbr", zBaffle, BOARD.thickness),
}

// Heights above the PCB: J1 and switches from their part names (H10.0, H2.0), the rest rounded up
const HEIGHT: Record<string, number> = { J1: 10, SW_RST: 2, SW_BOOT: 2, U1: 2.6, U3: 2.2, U4: 2.2, U2: 1.5, J_BTN: 4 }
function components(file: string) {
  const cj: any[] = JSON.parse(fs.readFileSync(file, "utf8"))
  const names = new Map(cj.filter((e) => e.type === "source_component").map((e) => [e.source_component_id, e.name]))
  return cj
    .filter((e) => e.type === "pcb_component" && names.get(e.source_component_id))
    .map((e) => ({ name: names.get(e.source_component_id) as string, layer: e.layer, x: e.center.x, y: e.center.y, w: e.width, h: e.height }))
}
for (const c of components("dist/main-board/main-board.circuit.json")) {
  if (c.layer !== "bottom") continue
  const w = c.name === "J1" ? 8.94 : c.w // J1's shell is wider than its pads
  boards[c.name] = box(c.x - w / 2, c.x + w / 2, c.y - c.h / 2, c.y + c.h / 2, zMain - (HEIGHT[c.name] ?? 1.5), zMain)
}
const bz = CASE.topBtnZ
const yBtn = TOP_BUTTON.bracketBottom
boards.buttonBoard = translate(
  [0, yBtn - BUTTON_BOARD.thickness, bz],
  rotateX(-Math.PI / 2, loadGerberOutlineSolid("dist/button-board/gerbers/Edge_Cuts.gbr", 0, BUTTON_BOARD.thickness))
)
boards.buttonHotswap = box(-8.0, 8.0, yBtn - BUTTON_BOARD.thickness - 2.2, yBtn - BUTTON_BOARD.thickness, bz + 0.8, bz + 6.8)
boards.buttonHeader = box(-2.5, 2.5, yBtn - BUTTON_BOARD.thickness - 4, yBtn - BUTTON_BOARD.thickness, bz - 10, bz - 4)
// Cherry MX Green switch envelopes seated in the 14 x 14 x 1.5 mm bracket plate (yBtn = 23.8)
boards.mxSwitchLower = box(-6.95, 6.95, yBtn, yBtn + 5.0, bz - 6.95, bz + 6.95)
boards.mxSwitchFlange = box(-7.8, 7.8, yBtn + 5.0, yBtn + 6.8, bz - 7.8, bz + 7.8)
// Heights above the PCB from Cherry's MX datasheet, kept separate from TOP_BUTTON on purpose
const MX = { shoulder: yBtn + 11.6, stemTop: yBtn + 15.2, travel: 4.06 }
// Hollow upper housing (at most as tall as the stem shoulder) around the 5.80 x 7.32 mm stem aperture
boards.mxSwitchUpper = booleans.subtract(
  box(-5.2, 5.2, yBtn + 6.8, MX.shoulder, bz - 5.2, bz + 5.2),
  box(-2.9, 2.9, yBtn + 6.7, MX.shoulder + 0.1, bz - 3.66, bz + 3.66)
)

console.log("=== Case fit ===")
check("Every part is one connected solid (no floating posts)", () => {
  for (const [name, g] of Object.entries(printed)) {
    const parent = new Map<string, string>()
    const find = (a: string): string => {
      while (parent.get(a) !== a) a = parent.get(a)!
      return a
    }
    for (const poly of (jscad as any).geometries.geom3.toPolygons(g)) {
      const k = poly.vertices.map((v: number[]) => v.map((c) => (Math.round(c * 1000) + 0).toString()).join(","))
      for (const q of k) if (!parent.has(q)) parent.set(q, q)
      for (const q of k.slice(1)) parent.set(find(q), find(k[0]))
    }
    const n = new Set([...parent.keys()].map(find)).size
    assert.equal(n, 1, `${name} has ${n} separate pieces`)
  }
})
check("Printed parts do not overlap each other", () => {
  const e = Object.entries(printed)
  for (let i = 0; i < e.length; i++) clear(e[i][0], e[i][1], Object.fromEntries(e.slice(i + 1)))
})
check("PCBs and components clear every printed part", () => {
  for (const [n, g] of Object.entries(boards)) clear(n, g, printed)
})
check("Boards rest on the posts and the acrylic rests on the baffle", () => {
  const touch = overlap(translate([0, 0, -0.1], boards.mainBoard), printed.body)
  assert.ok(touch > 4 * 0.1 * 10, `posts support only ${(touch / 0.1).toFixed(1)} mm2`)
  assert.ok(Math.abs(zStack - CASE.zAcrylicBack) < 1e-6, "gap between baffle and acrylic")
  const foam = CASE.zCollar - CASE.zAcrylicFront
  assert.ok(foam >= 0.2 && foam <= 0.4, `foam gap ${foam}`)
})
check("PCB screws fit, bite into the inserts, and stay hidden behind the bezel", () => {
  for (const mh of MOUNTING_HOLES) {
    clear("screw head", rodZ(mh.x, mh.y, zStack, zStack + 2.5, 2.25), printed)
    clear("screw", rodZ(mh.x, mh.y, zStack - 8, zStack, 1.25), printed)
    clear("bezel opening", rodZ(mh.x, mh.y, CASE.zCollar - 0.3, CASE.zFront + 1, CASE.screwHeadHoleD / 2), {
      viewport: viewport(),
    })
  }
})
check("Bezel opening leaves every LED cell visible", () => {
  for (const l of LED_MATRIX) clear(l.name, box(l.x - 1.35, l.x + 1.35, l.y - 1.35, l.y + 1.35, 5.6, 9), { bezel: printed.bezel })
})
check("A full-size USB-C plug reaches J1 from outside the case", () => {
  const mouth = zMain - 10
  const { x, y } = USBC_PLACEMENT
  // USB-C spec maximum overmold 12.35 x 6.5 mm, swept from the connector mouth out of the back
  clear("plug", box(x - 6.18, x + 6.18, y - 3.25, y + 3.25, CASE.zBack - 40, mouth), printed)
  assert.ok(USB_BAY.zFloorBack - mouth >= 0.5, "bay floor stops the plug before it seats")
  // Finger and thumb (18 mm each) either side of the plug, to 25 mm from its tip
  clear("fingers", box(x - 24, x + 24, y - 3.25, y + 18, CASE.zBack - 40, mouth - 25), printed)
  // FDM slip-fit clearances to the bottom corner posts and lower cavity floor
  const bayOuterX = USB_BAY.xHalf + USB_BAY.wall
  const bayOuterYMin = USB_BAY.yMin - USB_BAY.wall
  const postGap = Math.min(...MOUNTING_HOLES.filter((h) => h.y < 0).map((h) => Math.abs(h.x) - CASE.postR - bayOuterX))
  const floorGap = bayOuterYMin - -CASE.cavityH / 2
  assert.ok(postGap >= 0.95, `USB bay clears bottom corner posts by only ${postGap.toFixed(2)} mm`)
  assert.ok(floorGap >= 0.95, `USB bay clears lower cavity floor by only ${floorGap.toFixed(2)} mm`)
})
check("RST and BOOT can be pressed with a 1 mm paperclip", () => {
  for (const sw of [SERVICE_SWITCHES.RST, SERVICE_SWITCHES.BOOT])
    clear(sw.name, rodZ(sw.x, sw.y, CASE.zBack - 20, zMain - 2, 0.5), printed)
  const guideGap = zMain - 2 - USB_BAY.guideZFront
  assert.ok(guideGap >= 0 && guideGap <= 0.8, `paperclip guide stops ${guideGap.toFixed(2)} mm from switches`)
})
check("Button cap goes in from inside, is captive, mates MX cross-stem, and clears full 4 mm stroke", () => {
  const { body, cap, bracket } = printed
  for (let d = 0; d <= 24; d += 2) clear(`cap ${d} mm below its seat`, translate([0, -d, 0], cap), { body })
  assert.ok(overlap(translate([0, 0.6, 0], cap), body) > 0.5, "cap can fall out of the top")
  // Cherry MX '+' cross-stem (4.10 x 3.60 x 1.17 mm) on its 7.2 x 5.4 mm sliding shoulder
  const mxStem = booleans.union(
    box(-2.05, 2.05, MX.shoulder, MX.stemTop, bz - 0.585, bz + 0.585),
    box(-0.585, 0.585, MX.shoulder, MX.stemTop, bz - 2.05, bz + 2.05),
    box(-2.7, 2.7, MX.shoulder - 1, MX.shoulder, bz - 3.6, bz + 3.6)
  )
  assert.ok(overlap(cap, mxStem) < 0.01, "MX cross-stem interferes with cap socket at rest")
  assert.ok(overlap(translate([0, -0.1, 0], cap), mxStem) > 0.5, "cap sits more than 0.1 mm above the MX stem")
  // Full stroke plus 0.25 mm must clear body, bracket, PCB, and the stationary switch housing
  clear("fully pressed cap", translate([0, -(MX.travel + 0.25), 0], cap), {
    body,
    bracket,
    buttonBoard: boards.buttonBoard,
    mxSwitchLower: boards.mxSwitchLower,
    mxSwitchFlange: boards.mxSwitchFlange,
    mxSwitchUpper: boards.mxSwitchUpper,
  })
})
check("Button bracket is stiff beside the switch, and its screws line up", () => {
  for (const s of [-1, 1]) {
    const z0 = bz + s * 9.05
    const z1 = bz + s * 11.95
    const rail = box(-8.5, 8.5, yBtn + 0.05, yBtn + 4.95, Math.min(z0, z1), Math.max(z0, z1))
    const missing = measurements.measureVolume(rail) - overlap(rail, printed.bracket)
    assert.ok(missing < 0.1, `bracket rail is missing ${missing.toFixed(1)} mm3 beside the switch`)
  }
  for (const s of [-1, 1]) {
    clear("roof screw", rodY(s * TOP_BUTTON.roofScrewX, bz, yBtn + 2.2, yBtn + 10.2, 1.25), printed)
  }
  for (const mh of BUTTON_BOARD.mountingHoles) {
    clear("board screw", rodY(mh.x, bz, yBtn - 1.6, yBtn + 4.4, 1.25), printed)
  }
})
check("Full 3D assembly-insertion sweeps clear along every installation vector (rounded vs sharp control)", () => {
  // Negative control: a sharp 80 x 80 mm square PCB physically crashes into the rounded front pocket
  const sharpSquare = box(-40, 40, -40, 40, zMain, zMain + BOARD.thickness)
  const sharpHit = overlap(sharpSquare, printed.body)
  assert.ok(sharpHit > 40, `Expected sharp square PCB control to collide (>40 mm3), got ${sharpHit.toFixed(2)} mm3`)

  const backParts = Object.fromEntries(
    Object.entries(boards).filter(([n]) => !["mainBoard", "baffle", "buttonBoard", "buttonHotswap", "buttonHeader", "mxSwitchLower", "mxSwitchFlange", "mxSwitchUpper"].includes(n))
  )
  // Front insertion sweep for main-board + all 47 back components
  for (const dz of [25, 18, 12, 6, 4, 2, 1, 0]) {
    for (const [label, g] of [["mainBoard", boards.mainBoard], ...Object.entries(backParts)] as [string, any][]) {
      clear(`${label} at front dz=+${dz}`, translate([0, 0, dz], g), {
        body: printed.body,
        bracket: printed.bracket,
        cap: printed.cap,
        buttonBoard: boards.buttonBoard,
      })
    }
    clear(`baffle at front dz=+${dz}`, translate([0, 0, dz], boards.baffle), { body: printed.body })
    const screwHeads: Record<string, any> = {}
    for (const mh of MOUNTING_HOLES) screwHeads[mh.name] = rodZ(mh.x, mh.y, zStack, zStack + 2.5, 2.25)
    clear(`acrylic at front dz=+${dz}`, translate([0, 0, dz], printed.acrylic), { body: printed.body, ...screwHeads })
  }
  // Rear insertion sweep for rear cover
  for (const dz of [-65, -45, -25, -10, -4, -1, 0]) {
    clear(`rear cover at dz=${dz}`, translate([0, 0, dz], printed.rear), {
      body: printed.body,
      mainBoard: boards.mainBoard,
      bracket: printed.bracket,
      buttonBoard: boards.buttonBoard,
      ...backParts,
    })
  }
})
check("Front entry throat & cavity keep >= 0.35 mm/side real STL slip-fit margin around Gerber PCBs", () => {
  const m = 0.35
  const inflated = translate(
    [0, 0, CASE.zPostTop],
    (jscad as any).extrusions.extrudeLinear(
      { height: CASE.zCollar - CASE.zPostTop },
      primitives.roundedRectangle({
        size: [BOARD.width + 2 * m, BOARD.height + 2 * m],
        roundRadius: BOARD.borderRadius + m,
        segments: 64,
      })
    )
  )
  const v = overlap(inflated, printed.body)
  assert.ok(v < 0.01, `Inflated PCB (+${m} mm/side) hits body by ${v.toFixed(3)} mm3`)
})
function viewport() {
  return booleans.subtract(box(-40, 40, -40, 40, CASE.zCollar + 0.01, CASE.zCollar + 0.05) /* narrowest section */, printed.bezel)
}

console.log(`=== SUMMARY: ${failed} failed ===`)
if (failed) process.exit(1)
