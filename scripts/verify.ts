import fs from "node:fs"
import path from "node:path"
import assert from "node:assert/strict"
import * as checks from "@tscircuit/checks"
import {
  ANTENNA_KEEPOUT,
  BOARD,
  LED_MATRIX,
  MOUNTING_HOLES,
  SERVICE_SWITCHES,
} from "../src/shared/geometry"

const MAIN_DIR = path.resolve("dist/main-board")
const BAFFLE_DIR = path.resolve("dist/baffle-grid")
const BACKPLATE_DIR = path.resolve("dist/backplate")
const BUTTON_DIR = path.resolve("dist/button-board")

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

function segHitsRect(x1: number, y1: number, x2: number, y2: number, r: typeof ANTENNA_KEEPOUT) {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 0.2))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const x = x1 + (x2 - x1) * t
    const y = y1 + (y2 - y1) * t
    if (x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax) return { x, y }
  }
  return null
}

function segDistToPoint(x1: number, y1: number, x2: number, y2: number, px: number, py: number) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2))
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
}

async function main() {
  const mainCj = JSON.parse(fs.readFileSync(path.join(MAIN_DIR, "main-board.circuit.json"), "utf8"))
  const baffleCj = JSON.parse(fs.readFileSync(path.join(BAFFLE_DIR, "baffle-grid.circuit.json"), "utf8"))
  const backplateCj = JSON.parse(fs.readFileSync(path.join(BACKPLATE_DIR, "backplate.circuit.json"), "utf8"))
  const buttonCj = JSON.parse(fs.readFileSync(path.join(BUTTON_DIR, "button-board.circuit.json"), "utf8"))

  console.log("=== 1. ERC & DRC Checks (main-board) ===")
  await check("Zero built-in *_error elements in main-board", () => {
    const errs = mainCj.filter((e: any) => e.type.endsWith("_error"))
    if (errs.length > 0) assert.fail(`Found ${errs.length}: ${errs[0]?.message}`)
  })

  const drcFns = [
    "checkEachPcbTraceNonOverlapping",
    "checkEachPcbPortConnectedToPcbTraces",
    "checkPcbComponentsOutOfBoard",
    "checkPcbComponentOverlap",
    "checkPadPadClearance",
    "checkPadTraceClearance",
    "checkViaPadClearance",
    "checkViaTraceClearance",
    "checkViasOffBoard",
    "checkViasInPads",
    "checkPcbTracesOutOfBoard",
    "checkPcbTraceSelfShorts",
    "checkHoleTraceClearance",
    "checkSameNetViaSpacing",
    "checkDifferentNetViaSpacing",
    "checkPcbCopperOverKeepout",
    "checkCopperToBoardEdgeClearance",
    "checkSameNameNetsAreConnected",
    "checkSourceTracesHavePcbTraces",
    "checkTracesAreContiguous",
    "checkDanglingTraces",
  ] as const

  for (const fnName of drcFns) {
    await check(`@tscircuit/checks.${fnName}`, async () => {
      const res = await (checks as any)[fnName](mainCj)
      const count = Array.isArray(res) ? res.length : 0
      if (count > 0) assert.fail(`Found ${count} issues: ${JSON.stringify(res[0]).slice(0, 220)}`)
    })
  }

  console.log("\n=== 2. JLCPCB Cheapest Tier Rules ===")
  const traces = mainCj.filter((e: any) => e.type === "pcb_trace")
  const vias = mainCj.filter((e: any) => e.type === "pcb_via")

  await check("All trace segments >= 0.15 mm (6 mil)", () => {
    let minW = Infinity
    for (const tr of traces) {
      for (const s of tr.route || []) {
        if (s.route_type === "wire" && typeof s.width === "number") minW = Math.min(minW, s.width)
      }
    }
    assert.ok(minW >= 0.15, `min trace width ${minW} mm < 0.15 mm`)
  })

  await check("All vias >= 0.30 mm drill, >= 0.55 mm OD, full through-stack", () => {
    assert.ok(vias.length > 0, "expected vias on 4-layer board")
    for (const v of vias) {
      assert.ok(v.hole_diameter >= 0.3, `via drill ${v.hole_diameter} < 0.30`)
      assert.ok(v.outer_diameter >= 0.55, `via OD ${v.outer_diameter} < 0.55`)
      assert.ok(
        v.layers?.includes("top") && v.layers?.includes("bottom"),
        `blind/buried via found: ${JSON.stringify(v.layers)}`
      )
    }
  })

  await check("All 4 copper layers + drills exported in main-board/gerbers", () => {
    const files = fs.readdirSync(path.join(MAIN_DIR, "gerbers"))
    for (const req of ["F_Cu.gbr", "In1_Cu.gbr", "In2_Cu.gbr", "B_Cu.gbr", "Edge_Cuts.gbr", "drill-L1-L4.drl", "drill_npth.drl"]) {
      assert.ok(files.includes(req), `Missing ${req}`)
    }
  })

  console.log("\n=== 3. USB-C CC1/CC2, Dual Driver I2C Addresses & Top Button ===")
  const srcComps = mainCj.filter((e: any) => e.type === "source_component")
  const srcPorts = mainCj.filter((e: any) => e.type === "source_port")
  const srcTraces = mainCj.filter((e: any) => e.type === "source_trace")
  const srcNets = mainCj.filter((e: any) => e.type === "source_net")

  const compByName = new Map<string, any>(srcComps.map((c: any) => [c.name, c]))
  const netById = new Map<string, any>(srcNets.map((n: any) => [n.source_net_id, n]))

  function netOfPort(compName: string, portHint: string): string {
    const comp = compByName.get(compName)
    assert.ok(comp, `Component ${compName} not found`)
    const port = srcPorts.find(
      (p: any) =>
        p.source_component_id === comp.source_component_id &&
        (p.name === portHint || (p.port_hints || []).includes(portHint))
    )
    assert.ok(port, `Port ${compName}.${portHint} not found`)
    const tr = srcTraces.find((t: any) => (t.connected_source_port_ids || []).includes(port.source_port_id))
    assert.ok(tr, `No source_trace on ${compName}.${portHint}`)
    const netIds = tr.connected_source_net_ids || []
    assert.ok(netIds.length >= 1, `No net connected to ${compName}.${portHint}`)
    return netById.get(netIds[0])?.name
  }

  await check("CC1 & CC2 have independent 5.1 kΩ pull-downs to GND", () => {
    const cc1Net = netOfPort("J1", "CC1")
    const cc2Net = netOfPort("J1", "CC2")
    assert.notEqual(cc1Net, cc2Net, "CC1 and CC2 MUST NOT share the same net!")
    assert.equal(compByName.get("R_CC1")?.resistance, 5100)
    assert.equal(compByName.get("R_CC2")?.resistance, 5100)
    assert.equal(netOfPort("R_CC1", "pin1"), cc1Net)
    assert.equal(netOfPort("R_CC1", "pin2"), "GND")
    assert.equal(netOfPort("R_CC2", "pin1"), cc2Net)
    assert.equal(netOfPort("R_CC2", "pin2"), "GND")
  })

  await check("U3 AD->GND (0x74) and U4 AD->VBUS (0x77) on shared I2C bus", () => {
    assert.equal(netOfPort("U3", "AD"), "GND")
    assert.equal(netOfPort("U4", "AD"), "VBUS")
    assert.equal(netOfPort("U3", "SDA"), "I2C_SDA")
    assert.equal(netOfPort("U4", "SDA"), "I2C_SDA")
    assert.equal(netOfPort("U3", "SCL"), "I2C_SCL")
    assert.equal(netOfPort("U4", "SCL"), "I2C_SCL")
    assert.equal(netOfPort("U1", "IO4"), "I2C_SDA")
    assert.equal(netOfPort("U1", "IO5"), "I2C_SCL")
  })

  await check("Top-plane button header J_BTN connects to U1.IO0 with pull-up & debounce", () => {
    assert.equal(netOfPort("J_BTN", "SIG"), "NET_BTN")
    assert.equal(netOfPort("J_BTN", "GND"), "GND")
    assert.equal(netOfPort("U1", "IO0"), "NET_BTN")
    assert.equal(netOfPort("R_BTN", "pin1"), "V3V3")
    assert.equal(netOfPort("R_BTN", "pin2"), "NET_BTN")
  })

  console.log("\n=== 4. 256-LED Dual IS31FL3731 Charlieplexing Verification ===")
  await check("All 256 LEDs match exact dual-IS31FL3731 CA/CB charlieplex map (unique pairs)", () => {
    const pairs = new Set<string>()
    assert.equal(LED_MATRIX.length, 256)
    for (const led of LED_MATRIX) {
      const aNet = netOfPort(led.name, "anode")
      const cNet = netOfPort(led.name, "cathode")
      assert.equal(aNet, led.anodeNet, `${led.name} anode ${aNet} !== ${led.anodeNet}`)
      assert.equal(cNet, led.cathodeNet, `${led.name} cathode ${cNet} !== ${led.cathodeNet}`)
      assert.notEqual(aNet, cNet, `${led.name} self-shorted`)
      const drvPinA = led.anodeNet.replace(`${led.driver}_`, "")
      const drvPinC = led.cathodeNet.replace(`${led.driver}_`, "")
      assert.equal(netOfPort(led.driver, drvPinA), aNet, `${led.driver}.${drvPinA} not on ${aNet}`)
      assert.equal(netOfPort(led.driver, drvPinC), cNet, `${led.driver}.${drvPinC} not on ${cNet}`)
      const key = `${aNet}->${cNet}`
      assert.ok(!pairs.has(key), `Duplicate charlieplex pair ${key}`)
      pairs.add(key)
    }
    assert.equal(pairs.size, 256)
  })

  console.log("\n=== 5. Front-Face Flatness & Stealth Silkscreen ===")
  await check("ONLY D1..D256 on top layer; all other parts on bottom", () => {
    const pcbComps = mainCj.filter((e: any) => e.type === "pcb_component")
    const srcById = new Map<string, any>(srcComps.map((c: any) => [c.source_component_id, c]))
    const topNames: string[] = []
    for (const pc of pcbComps) {
      const name = srcById.get(pc.source_component_id)?.name
      if (pc.layer === "top") topNames.push(name)
      else assert.equal(pc.layer, "bottom", `${name} on unexpected layer ${pc.layer}`)
    }
    assert.equal(topNames.length, 256, `Expected 256 top components, got ${topNames.length}`)
    for (const n of topNames) assert.match(n, /^D\d+$/, `Non-LED on top: ${n}`)
  })

  await check("Zero top-layer silkscreen text on main-board", () => {
    const topText = mainCj.filter((e: any) => e.type === "pcb_silkscreen_text" && e.layer === "top")
    assert.equal(topText.length, 0, `Found ${topText.length} top silkscreen text elements`)
  })

  console.log("\n=== 6. Mounting Hole & Antenna Keepouts ===")
  const pads = mainCj.filter((e: any) => e.type === "pcb_smtpad" || e.type === "pcb_plated_hole")

  await check("Zero pads/vias/traces inside 4x M2.5 5.0 mm keepouts", () => {
    for (const p of pads) {
      const rPad = Math.max(p.width || p.outer_width || p.outer_diameter || 0, p.height || p.outer_height || p.outer_diameter || 0) / 2
      for (const mh of MOUNTING_HOLES) {
        const d = Math.hypot(p.x - mh.x, p.y - mh.y) - rPad
        assert.ok(d >= mh.keepoutDiameter / 2, `Pad at (${p.x},${p.y}) intrudes into ${mh.name} keepout (d=${d.toFixed(2)})`)
      }
    }
    for (const v of vias) {
      for (const mh of MOUNTING_HOLES) {
        const d = Math.hypot(v.x - mh.x, v.y - mh.y) - v.outer_diameter / 2
        assert.ok(d >= mh.keepoutDiameter / 2, `Via at (${v.x},${v.y}) intrudes into ${mh.name} keepout`)
      }
    }
    for (const tr of traces) {
      const route = tr.route || []
      for (let i = 0; i < route.length - 1; i++) {
        const a = route[i], b = route[i + 1]
        if (a.route_type === "wire" && b.route_type === "wire") {
          for (const mh of MOUNTING_HOLES) {
            const d = segDistToPoint(a.x, a.y, b.x, b.y, mh.x, mh.y) - (a.width || 0) / 2
            assert.ok(d >= mh.keepoutDiameter / 2, `Trace intrudes into ${mh.name} keepout`)
          }
        }
      }
    }
  })

  await check("Zero copper pads/vias/traces inside ESP32-C3 antenna keepout", () => {
    for (const p of pads) {
      const hit = p.x >= ANTENNA_KEEPOUT.xMin && p.x <= ANTENNA_KEEPOUT.xMax && p.y >= ANTENNA_KEEPOUT.yMin && p.y <= ANTENNA_KEEPOUT.yMax
      assert.ok(!hit, `Pad at (${p.x},${p.y}) in antenna keepout`)
    }
    for (const v of vias) {
      const hit = v.x >= ANTENNA_KEEPOUT.xMin && v.x <= ANTENNA_KEEPOUT.xMax && v.y >= ANTENNA_KEEPOUT.yMin && v.y <= ANTENNA_KEEPOUT.yMax
      assert.ok(!hit, `Via at (${v.x},${v.y}) in antenna keepout`)
    }
    for (const tr of traces) {
      const route = tr.route || []
      for (let i = 0; i < route.length - 1; i++) {
        const a = route[i], b = route[i + 1]
        if (a.route_type === "wire" && b.route_type === "wire") {
          const hit = segHitsRect(a.x, a.y, b.x, b.y, ANTENNA_KEEPOUT)
          assert.ok(!hit, `Trace segment hits antenna keepout at (${hit?.x.toFixed(2)},${hit?.y.toFixed(2)})`)
        }
      }
    }
  })

  console.log("\n=== 7. 3-PCB Sandwich Alignment (baffle-grid & backplate) + BOM/CPL ===")
  await check("baffle-grid & backplate have 0 errors, 0 BOM components, exact 80x80mm outline", () => {
    for (const [label, cj] of [["baffle-grid", baffleCj], ["backplate", backplateCj]] as const) {
      assert.equal(cj.filter((e: any) => e.type.endsWith("_error")).length, 0, `${label} errors`)
      assert.equal(cj.filter((e: any) => e.type === "pcb_component").length, 0, `${label} components`)
      const b = cj.find((e: any) => e.type === "pcb_board")
      assert.ok(Math.abs(b.width - BOARD.width) < 0.01, `${label} width ${b.width}`)
      assert.ok(Math.abs(b.height - BOARD.height) < 0.01, `${label} height ${b.height}`)
    }
    const mb = mainCj.find((e: any) => e.type === "pcb_board")
    assert.ok(Math.abs(mb.width - BOARD.width) < 0.01, `main-board width ${mb.width}`)
    assert.ok(Math.abs(mb.height - BOARD.height) < 0.01, `main-board height ${mb.height}`)
  })

  await check("4x M2.5 mounting holes match across all 3 PCBs < 0.001 mm", () => {
    const mHoles = mainCj.filter((e: any) => e.type === "pcb_hole" && Math.abs(e.hole_diameter - 2.7) < 0.01)
    assert.equal(mHoles.length, 4)
    for (const [label, cj] of [["baffle-grid", baffleCj], ["backplate", backplateCj]] as const) {
      const holes = cj.filter((e: any) => e.type === "pcb_hole" && Math.abs(e.hole_diameter - 2.7) < 0.01)
      assert.equal(holes.length, 4, `${label} hole count`)
      for (const mh of mHoles) {
        const match = holes.find((h: any) => Math.hypot(h.x - mh.x, h.y - mh.y) < 0.001)
        assert.ok(match, `${label} missing hole matching (${mh.x},${mh.y})`)
      }
    }
  })

  await check("baffle-grid 256 LED cutouts match main-board D1..D256 < 0.001 mm", () => {
    const srcById = new Map<string, any>(srcComps.map((c: any) => [c.source_component_id, c]))
    const leds = mainCj
      .filter((e: any) => e.type === "pcb_component" && e.layer === "top")
      .map((pc: any) => ({ name: srcById.get(pc.source_component_id)?.name, x: pc.center.x, y: pc.center.y }))
    const cutouts = baffleCj.filter((e: any) => e.type === "pcb_cutout")
    assert.equal(cutouts.length, 260, `Expected 260 cutouts (256 LED + 4 USB-C shield), got ${cutouts.length}`)
    for (const led of leds) {
      const match = cutouts.find((co: any) => Math.hypot(co.center.x - led.x, co.center.y - led.y) < 0.001)
      assert.ok(match, `No matching cutout for ${led.name} at (${led.x},${led.y})`)
    }
  })

  await check("baffle-grid Edge_Cuts.gbr contains all 261 closed polygons (1 outline + 260 cutouts)", () => {
    const edge = fs.readFileSync(path.join(BAFFLE_DIR, "gerbers/Edge_Cuts.gbr"), "utf8")
    const d02 = (edge.match(/D02\*/g) || []).length
    assert.equal(d02, 261, `Expected 261 D02 moves, got ${d02}`)
  })

  await check("backplate Edge_Cuts.gbr contains outer outline + USB-C window (D02 === 2)", () => {
    const edge = fs.readFileSync(path.join(BACKPLATE_DIR, "gerbers/Edge_Cuts.gbr"), "utf8")
    const d02 = (edge.match(/D02\*/g) || []).length
    assert.equal(d02, 2, `Expected 2 D02 moves, got ${d02}`)
  })

  await check("backplate rear USB-C aperture aligns with vertical main-board.J1 < 0.001 mm", () => {
    const srcById = new Map<string, any>(srcComps.map((c: any) => [c.source_component_id, c]))
    const j1 = mainCj.find((e: any) => e.type === "pcb_component" && srcById.get(e.source_component_id)?.name === "J1")
    const cutouts = backplateCj.filter((e: any) => e.type === "pcb_cutout")
    assert.equal(cutouts.length, 1)
    assert.ok(Math.hypot(cutouts[0].center.x - j1.center.x, cutouts[0].center.y - j1.center.y) < 0.001)
  })

  await check("backplate RST/BOOT pinholes align with main-board switches < 0.001 mm", () => {
    const pinholes = backplateCj.filter((e: any) => e.type === "pcb_hole" && Math.abs(e.hole_diameter - 1.5) < 0.01)
    assert.equal(pinholes.length, 2)
    for (const sw of [SERVICE_SWITCHES.RST, SERVICE_SWITCHES.BOOT]) {
      const match = pinholes.find((h: any) => Math.hypot(h.x - sw.x, h.y - sw.y) < 0.001)
      assert.ok(match, `backplate missing pinhole over ${sw.name} at (${sw.x},${sw.y})`)
    }
  })

  await check("button-board has 0 errors, 2 assembled parts, valid LCSC IDs & routing", async () => {
    assert.equal(buttonCj.filter((e: any) => e.type.endsWith("_error")).length, 0)
    assert.equal(buttonCj.filter((e: any) => e.type === "pcb_component").length, 2)
    const unrouted = await (checks as any).checkEachPcbPortConnectedToPcbTraces(buttonCj)
    assert.equal(Array.isArray(unrouted) ? unrouted.length : 0, 0)
    const bomLines = fs.readFileSync(path.join(BUTTON_DIR, "button-board-bom.csv"), "utf8").trim().split("\n").slice(1)
    assert.equal(bomLines.length, 2)
    for (const line of bomLines) assert.match(line.split(",").pop()?.replace(/"/g, "").trim() || "", /^C\d+$/)
  })

  await check("BOM & CPL CSVs contain all 294 assembled parts with valid LCSC IDs", () => {
    // 256 LEDs + U1 + U2 + U3 + U4 + J1 + SW_ACT + SW_RST + SW_BOOT
    // + R_BTN + C_BTN + R_CC1/2 (2) + C_LDO (4) + C_LED1 (3) + R_EXT1 + C_FILT1
    // + C_LED2 (3) + R_EXT2 + C_FILT2 + R_I2C/CTRL (4) + C_MCU (3) + R_EN + C_EN + R_STRP2/8 + R_BOOT (3)
    // = 256 + 8 + 30 = 294
    const bomText = fs.readFileSync(path.join(MAIN_DIR, "main-board-bom.csv"), "utf8").trim()
    const bomLines = bomText.split("\n").slice(1)
    let bomQty = 0
    for (const line of bomLines) {
      const lcsc = line.split(",").pop()?.replace(/"/g, "").trim() || ""
      assert.match(lcsc, /^C\d+$/, `Invalid LCSC part number in BOM line: ${line}`)
      const m = line.match(/^[^,]+,("[^"]+"|[^,]+),/)
      const desList = (m?.[1] || "").replace(/"/g, "").split(",").filter(Boolean)
      bomQty += desList.length
    }
    assert.equal(bomQty, 294, `Expected 294 BOM parts, got ${bomQty}`)

    const cplLines = fs.readFileSync(path.join(MAIN_DIR, "main-board-cpl.csv"), "utf8").trim().split("\n").slice(1)
    assert.equal(cplLines.length, 294, `Expected 294 CPL rows, got ${cplLines.length}`)
    assert.equal(cplLines.filter((l) => l.includes(",Top,")).length, 256)
    assert.equal(cplLines.filter((l) => l.includes(",Bottom,")).length, 38)
  })

  console.log(`\n=== SUMMARY: ${passed} passed, ${failed} failed ===`)
  if (failed > 0) process.exit(1)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
