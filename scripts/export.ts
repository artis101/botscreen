import fs from "node:fs"
import path from "node:path"
import React from "react"
import JSZip from "jszip"
import { RootCircuit } from "tscircuit"
import { convertCircuitJsonToGerberFiles } from "circuit-json-to-gerber"
import { convertCircuitJsonToBomRows } from "circuit-json-to-bom-csv"
import { convertCircuitJsonToPickAndPlaceRows } from "circuit-json-to-pnp-csv"
import { convertCircuitJsonToPcbSvg, convertCircuitJsonToSchematicSvg } from "circuit-to-svg"
import { MainBoard } from "../src/boards/main-board"
import { BaffleGrid } from "../src/boards/baffle-grid"
import { Backplate } from "../src/boards/backplate"
import { ButtonBoard } from "../src/boards/button-board"

const DIST_DIR = path.resolve("dist")

function csvEscape(v: string): string {
  if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`
  return v
}

async function writeZip(dir: string, files: Record<string, string>, zipPath: string) {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  const zip = new JSZip()
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content, "utf8")
    zip.file(name, content)
  }
  const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" })
  fs.writeFileSync(zipPath, buf)
}

function buildJlcpcbBomCsv(bomRows: any[]): { csv: string; totalQty: number; uniqueLines: number } {
  // Group identical parts for clean JLCPCB BOM upload
  const groups = new Map<string, { comment: string; footprint: string; lcsc: string; designators: string[] }>()
  for (const row of bomRows) {
    const des = String(row.designator || "")
    if (des.startsWith("TP_")) continue
    const lcsc = String(row.supplier_part_number_columns?.["JLCPCB Part #"] || "").trim()
    const rawComment = String(row.comment || row.value || "").trim()
    let footprint = String(row.footprint || "").trim()
    if (des.startsWith("D") && /^D\d+$/.test(des)) footprint = "0603"
    else if (footprint === "res0603") footprint = "0603"
    else if (footprint === "cap0603_nonpolarized") footprint = "0603"
    else if (footprint === "cap0805_nonpolarized") footprint = "0805"
    else if (lcsc === "C2838502") footprint = "WIFIM-SMD_ESP32-C3-MINI-1"
    else if (lcsc === "C2940545") footprint = "SSOP-28"
    else if (lcsc === "C3151749") footprint = "TYPE-C-SMD_16PLT-H10.0"
    else if (lcsc === "C23380830") footprint = "SOT-23-5"
    else if (lcsc === "C720477") footprint = "SW-SMD_L3.9-W3.0-P4.45"
    else if (lcsc === "C7430444") footprint = "CONN-SMD_2P-P1.00"
    else if (lcsc === "C318884") footprint = "SW-SMD_4P-5.1x5.1"
    else if (lcsc === "C41430893") footprint = "SMD_KEYBOARD-SW"
    else if (lcsc === "C7519") footprint = "SOT-23-6"
    else if (lcsc === "C55136") footprint = "SOT-23-5"

    const comment = rawComment
    const key = `${lcsc}|${comment}|${footprint}`
    const g = groups.get(key) || { comment, footprint, lcsc, designators: [] }
    g.designators.push(des)
    groups.set(key, g)
  }

  const lines = ["Comment,Designator,Footprint,LCSC Part #"]
  let totalQty = 0
  for (const g of groups.values()) {
    totalQty += g.designators.length
    lines.push(
      [
        csvEscape(g.comment),
        csvEscape(g.designators.join(",")),
        csvEscape(g.footprint),
        csvEscape(g.lcsc),
      ].join(",")
    )
  }
  return { csv: lines.join("\n") + "\n", totalQty, uniqueLines: groups.size }
}

function buildJlcpcbCplCsv(pnpRows: any[]): { csv: string; count: number } {
  const lines = ["Designator,Mid X,Mid Y,Layer,Rotation"]
  let count = 0
  for (const r of pnpRows) {
    const des = String(r.designator || "")
    if (des.startsWith("TP_")) continue
    const layer = String(r.layer || "").toLowerCase() === "bottom" ? "Bottom" : "Top"
    const x = `${Number(r.mid_x).toFixed(4)}mm`
    const y = `${Number(r.mid_y).toFixed(4)}mm`
    const rot = Number(r.rotation || 0) % 360
    lines.push([csvEscape(des), x, y, layer, rot].join(","))
    count++
  }
  return { csv: lines.join("\n") + "\n", count }
}

async function exportMainBoard() {
  console.log("\n=== Building & Exporting main-board ===")
  const t0 = Date.now()
  const circuit = new RootCircuit({ platform: { schematicDisabled: true } } as any)
  circuit.schematicDisabled = true
  circuit.add(React.createElement(MainBoard))
  await circuit.renderUntilSettled()
  const cj = circuit.getCircuitJson()
  console.log(`Built main-board in ${((Date.now() - t0) / 1000).toFixed(1)}s`)

  const outDir = path.join(DIST_DIR, "main-board")
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, "main-board.circuit.json"), JSON.stringify(cj, null, 2))

  // Gerbers + Zip
  const gerbers = convertCircuitJsonToGerberFiles(cj)
  await writeZip(path.join(outDir, "gerbers"), gerbers, path.join(outDir, "main-board-gerbers.zip"))
  console.log(`Gerbers (${Object.keys(gerbers).length} files):`, Object.keys(gerbers).join(", "))

  // JLCPCB BOM CSV
  const bomRows = await convertCircuitJsonToBomRows({ circuitJson: cj })
  const bom = buildJlcpcbBomCsv(bomRows)
  fs.writeFileSync(path.join(outDir, "main-board-bom.csv"), bom.csv, "utf8")
  console.log(`BOM: ${bom.uniqueLines} unique line items, ${bom.totalQty} total parts`)

  // JLCPCB CPL CSV
  const pnpRows = await convertCircuitJsonToPickAndPlaceRows(cj)
  const cpl = buildJlcpcbCplCsv(pnpRows)
  fs.writeFileSync(path.join(outDir, "main-board-cpl.csv"), cpl.csv, "utf8")
  console.log(`CPL: ${cpl.count} placed parts`)

  // SVG Renders (combined, top-only, bottom-only, schematic)
  fs.writeFileSync(
    path.join(outDir, "main-board-pcb.svg"),
    convertCircuitJsonToPcbSvg(cj, { shouldDrawRatsNest: false } as any),
    "utf8"
  )
  fs.writeFileSync(
    path.join(outDir, "main-board-pcb-top.svg"),
    convertCircuitJsonToPcbSvg(cj, { layer: "top", shouldDrawRatsNest: false } as any),
    "utf8"
  )
  fs.writeFileSync(
    path.join(outDir, "main-board-pcb-bottom.svg"),
    convertCircuitJsonToPcbSvg(cj, { layer: "bottom", shouldDrawRatsNest: false } as any),
    "utf8"
  )
  console.log("Wrote PCB SVGs (schematic skipped for 302-part autoroute speed)")
}

async function exportBaffleGrid() {
  console.log("\n=== Building & Exporting baffle-grid ===")
  const t0 = Date.now()
  const circuit = new RootCircuit()
  circuit.add(React.createElement(BaffleGrid))
  await circuit.renderUntilSettled()
  const cj = circuit.getCircuitJson()
  console.log(`Built baffle-grid in ${((Date.now() - t0) / 1000).toFixed(1)}s`)

  const outDir = path.join(DIST_DIR, "baffle-grid")
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, "baffle-grid.circuit.json"), JSON.stringify(cj, null, 2))

  // Gerbers + Zip
  const gerbers = convertCircuitJsonToGerberFiles(cj)
  await writeZip(path.join(outDir, "gerbers"), gerbers, path.join(outDir, "baffle-grid-gerbers.zip"))
  console.log(`Gerbers (${Object.keys(gerbers).length} files):`, Object.keys(gerbers).join(", "))

  // SVG Render
  fs.writeFileSync(
    path.join(outDir, "baffle-grid-pcb.svg"),
    convertCircuitJsonToPcbSvg(cj, { shouldDrawRatsNest: false } as any),
    "utf8"
  )
  console.log("Wrote baffle-grid PCB SVG")
}

async function exportBackplate() {
  console.log("\n=== Building & Exporting backplate ===")
  const t0 = Date.now()
  const circuit = new RootCircuit()
  circuit.add(React.createElement(Backplate))
  await circuit.renderUntilSettled()
  const cj = circuit.getCircuitJson()
  console.log(`Built backplate in ${((Date.now() - t0) / 1000).toFixed(1)}s`)

  const outDir = path.join(DIST_DIR, "backplate")
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, "backplate.circuit.json"), JSON.stringify(cj, null, 2))

  const gerbers = convertCircuitJsonToGerberFiles(cj)
  await writeZip(path.join(outDir, "gerbers"), gerbers, path.join(outDir, "backplate-gerbers.zip"))
  console.log(`Gerbers (${Object.keys(gerbers).length} files):`, Object.keys(gerbers).join(", "))

  fs.writeFileSync(
    path.join(outDir, "backplate-pcb.svg"),
    convertCircuitJsonToPcbSvg(cj, { shouldDrawRatsNest: false } as any),
    "utf8"
  )
  console.log("Wrote backplate PCB SVG")
}

async function exportButtonBoard() {
  console.log("\n=== Building & Exporting button-board ===")
  const t0 = Date.now()
  const circuit = new RootCircuit()
  circuit.add(React.createElement(ButtonBoard))
  await circuit.renderUntilSettled()
  const cj = circuit.getCircuitJson()
  console.log(`Built button-board in ${((Date.now() - t0) / 1000).toFixed(1)}s`)

  const outDir = path.join(DIST_DIR, "button-board")
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, "button-board.circuit.json"), JSON.stringify(cj, null, 2))

  const gerbers = convertCircuitJsonToGerberFiles(cj)
  await writeZip(path.join(outDir, "gerbers"), gerbers, path.join(outDir, "button-board-gerbers.zip"))
  console.log(`Gerbers (${Object.keys(gerbers).length} files):`, Object.keys(gerbers).join(", "))

  const bomRows = await convertCircuitJsonToBomRows({ circuitJson: cj })
  const bom = buildJlcpcbBomCsv(bomRows)
  fs.writeFileSync(path.join(outDir, "button-board-bom.csv"), bom.csv, "utf8")
  console.log(`BOM: ${bom.uniqueLines} unique line items, ${bom.totalQty} total parts`)

  const pnpRows = await convertCircuitJsonToPickAndPlaceRows(cj)
  const cpl = buildJlcpcbCplCsv(pnpRows)
  fs.writeFileSync(path.join(outDir, "button-board-cpl.csv"), cpl.csv, "utf8")
  console.log(`CPL: ${cpl.count} placed parts`)

  fs.writeFileSync(
    path.join(outDir, "button-board-pcb.svg"),
    convertCircuitJsonToPcbSvg(cj, { shouldDrawRatsNest: false } as any),
    "utf8"
  )
  console.log("Wrote button-board PCB SVG")
}

async function main() {
  fs.mkdirSync(DIST_DIR, { recursive: true })
  await exportMainBoard()
  await exportBaffleGrid()
  await exportBackplate()
  await exportButtonBoard()
  console.log("\nExport complete ->", DIST_DIR)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
