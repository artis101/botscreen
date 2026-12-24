import fs from "node:fs"
import path from "node:path"

const OUT_DIR = path.resolve("src/components/raw-easyeda")
fs.mkdirSync(OUT_DIR, { recursive: true })

const PARTS = [
  { name: "ESP32-C3-MINI-1-N4", lcsc: "C2838502" },
  { name: "IS31FL3731-SALS2-TR", lcsc: "C2940545" },
  { name: "TYPE-C-31-M-12", lcsc: "C165948" },
  { name: "AP2112K-3.3TRG1", lcsc: "C23380830" },
  { name: "TS-1088-AR02016", lcsc: "C720477" },
  { name: "TS24CA", lcsc: "C393942" },
  { name: "TYPE-C-16PLT-H10.0", lcsc: "C3151749" },
  { name: "ZX-SH1.0-2PWT", lcsc: "C7430444" },
  { name: "TS-1187A-B-A-B", lcsc: "C318884" },
  { name: "XL-1608UYC-06", lcsc: "C965802" },
  { name: "USBLC6-2SC6", lcsc: "C7519" },
  { name: "SY6280AAC", lcsc: "C55136" },
]

// EasyEDA coordinates are in units of 10 mil = 0.254 mm
const MIL10_TO_MM = 0.254

function parsePad(shapeStr: string) {
  // PAD~shape~x~y~w~h~layer~net~num~holeR~points~rotation~id~holeLen~holePoints~plated~locked
  const f = shapeStr.split("~")
  return {
    shape: f[1],
    x: Number(f[2]),
    y: Number(f[3]),
    w: Number(f[4]),
    h: Number(f[5]),
    layer: f[6],
    net: f[7],
    num: f[8],
    holeR: Number(f[9] || 0),
    points: f[10],
    rot: Number(f[11] || 0),
    holeLen: Number(f[13] || 0),
    plated: f[15],
  }
}

function parsePinNames(symData: any): Record<string, string> {
  const map: Record<string, string> = {}
  for (const s of symData?.shape || []) {
    if (typeof s === "string" && s.startsWith("P~")) {
      const parts = s.split("^^")
      const head = parts[0].split("~")
      const num = head[3]
      const name = parts[3]?.split("~")[4] || ""
      if (num) map[num] = name
    }
  }
  return map
}

async function run() {
  for (const part of PARTS) {
    const url = `https://easyeda.com/api/products/${part.lcsc}/components?version=6.4.19.5`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Failed to fetch ${part.lcsc}: ${res.status}`)
    const json = await res.json()
    fs.writeFileSync(path.join(OUT_DIR, `${part.lcsc}.json`), JSON.stringify(json, null, 2))

    const pkg = json.result?.packageDetail
    const head = pkg?.dataStr?.head
    const originX = Number(head?.x || 0)
    const originY = Number(head?.y || 0)
    const shapes: string[] = pkg?.dataStr?.shape || []
    const pads = shapes.filter((s) => typeof s === "string" && s.startsWith("PAD~")).map(parsePad)
    const holes = shapes.filter((s) => typeof s === "string" && s.startsWith("HOLE~"))
    const pinNames = parsePinNames(json.result?.dataStr)

    // Bounding box in mm relative to origin
    const xs = pads.map((p) => (p.x - originX) * MIL10_TO_MM)
    const ys = pads.map((p) => -(p.y - originY) * MIL10_TO_MM)
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2

    console.log(`\n=== ${part.name} (${part.lcsc}) — ${pkg?.title} ===`)
    console.log(`Origin: (${originX}, ${originY}) | Pads: ${pads.length} | NPTH Holes: ${holes.length}`)
    console.log(`Pad bbox X: [${Math.min(...xs).toFixed(3)}, ${Math.max(...xs).toFixed(3)}] mm (center ${cx.toFixed(3)})`)
    console.log(`Pad bbox Y: [${Math.min(...ys).toFixed(3)}, ${Math.max(...ys).toFixed(3)}] mm (center ${cy.toFixed(3)})`)

    for (const p of pads.slice(0, part.lcsc === "C165948" ? 20 : 12)) {
      const xm = (p.x - originX) * MIL10_TO_MM
      const ym = -(p.y - originY) * MIL10_TO_MM
      const wm = p.w * MIL10_TO_MM
      const hm = p.h * MIL10_TO_MM
      const holeDm = p.holeR * 2 * MIL10_TO_MM
      const holeLenM = p.holeLen * MIL10_TO_MM
      console.log(
        `  pad ${String(p.num).padEnd(5)} (${(pinNames[p.num] || "").padEnd(6)}) ` +
          `x=${xm.toFixed(3).padStart(7)} y=${ym.toFixed(3).padStart(7)} ` +
          `w=${wm.toFixed(3)} h=${hm.toFixed(3)} shape=${p.shape} layer=${p.layer} rot=${p.rot}` +
          (holeDm > 0 ? ` holeD=${holeDm.toFixed(3)} holeLen=${holeLenM.toFixed(3)}` : "")
      )
    }
    if (pads.length > 12 && part.lcsc !== "C165948") {
      console.log(`  ... (${pads.length - 12} more pads)`)
    }
    for (const h of holes) {
      const f = h.split("~")
      const xm = (Number(f[1]) - originX) * MIL10_TO_MM
      const ym = -(Number(f[2]) - originY) * MIL10_TO_MM
      const dm = Number(f[3]) * 2 * MIL10_TO_MM
      console.log(`  HOLE x=${xm.toFixed(3)} y=${ym.toFixed(3)} d=${dm.toFixed(3)}`)
    }
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
