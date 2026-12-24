import fs from "node:fs"
import path from "node:path"

const RAW_DIR = path.resolve("src/components/raw-easyeda")
const OUT_DIR = path.resolve("src/components")
const MIL10_TO_MM = 0.254

interface ParsedPad {
  shape: string
  x: number
  y: number
  w: number
  h: number
  layer: string
  num: string
  holeR: number
  rot: number
  holeLen: number
  plated: string
}

function loadEasyEda(lcsc: string) {
  const raw = JSON.parse(fs.readFileSync(path.join(RAW_DIR, `${lcsc}.json`), "utf8"))
  const pkg = raw.result.packageDetail
  const ox = Number(pkg.dataStr.head.x || 0)
  const oy = Number(pkg.dataStr.head.y || 0)
  const shapes: string[] = pkg.dataStr.shape || []

  const pads: ParsedPad[] = shapes
    .filter((s) => typeof s === "string" && s.startsWith("PAD~"))
    .map((s) => {
      const f = s.split("~")
      const rawX = Number(f[2])
      const rawY = Number(f[3])
      const rawRot = Number(f[11] || 0)
      const rawW = Number(f[4])
      const rawH = Number(f[5])
      return {
        shape: f[1],
        x: Number(((rawX - ox) * MIL10_TO_MM).toFixed(4)),
        y: Number((-(rawY - oy) * MIL10_TO_MM).toFixed(4)),
        w: Number((rawW * MIL10_TO_MM).toFixed(4)),
        h: Number((rawH * MIL10_TO_MM).toFixed(4)),
        layer: f[6],
        num: f[8],
        holeR: Number(f[9] || 0),
        rot: rawRot,
        holeLen: Number(f[13] || 0),
        plated: f[15],
      }
    })

  const holes = shapes
    .filter((s) => typeof s === "string" && s.startsWith("HOLE~"))
    .map((s) => {
      const f = s.split("~")
      return {
        x: Number(((Number(f[1]) - ox) * MIL10_TO_MM).toFixed(4)),
        y: Number((-(Number(f[2]) - oy) * MIL10_TO_MM).toFixed(4)),
        d: Number((Number(f[3]) * 2 * MIL10_TO_MM).toFixed(4)),
      }
    })

  return { pkg, pads, holes }
}

/**
 * In EasyEDA, rot=90/270 rotates the w/h rect. For tscircuit <smtpad shape="rect">,
 * we emit axis-aligned width/height directly (swapping w/h when rot is 90 or 270).
 */
function effectiveDims(w: number, h: number, rot: number) {
  const r = ((Math.round(rot) % 360) + 360) % 360
  if (r === 90 || r === 270) return { width: h, height: w }
  return { width: w, height: h }
}

function fmt(n: number) {
  return `${Number(n.toFixed(4))}mm`
}

// ---------------------------------------------------------------------------
// 1. ESP32-C3-MINI-1-N4 (C2838502)
// ---------------------------------------------------------------------------
function genEsp32() {
  const { pads } = loadEasyEda("C2838502")
  const pinNames: Record<string, string> = {
    "1": "GND1",
    "2": "GND2",
    "3": "V3V3",
    "4": "NC4",
    "5": "IO2",
    "6": "IO3",
    "7": "NC7",
    "8": "EN",
    "9": "NC9",
    "10": "NC10",
    "11": "GND11",
    "12": "IO0",
    "13": "IO1",
    "14": "GND14",
    "15": "NC15",
    "16": "IO10",
    "17": "NC17",
    "18": "IO4",
    "19": "IO5",
    "20": "IO6",
    "21": "IO7",
    "22": "IO8",
    "23": "IO9",
    "24": "NC24",
    "25": "NC25",
    "26": "IO18",
    "27": "IO19",
    "28": "NC28",
    "29": "NC29",
    "30": "RXD0",
    "31": "TXD0",
    "32": "NC32",
    "33": "NC33",
    "34": "NC34",
    "35": "NC35",
    "36": "GND36",
    "37": "GND37",
    "38": "GND38",
    "39": "GND39",
    "40": "GND40",
    "41": "GND41",
    "42": "GND42",
    "43": "GND43",
    "44": "GND44",
    "45": "GND45",
    "46": "GND46",
    "47": "GND47",
    "48": "GND48",
    "50": "GND50",
    "51": "GND51",
    "52": "GND52",
    "53": "GND53",
  }

  let epCount = 0
  const pinLabelsEntries: string[] = []
  const smtPadLines: string[] = []

  // Sort by numeric pad num then position for determinism
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num) || a.x - b.x || a.y - b.y)
  for (const p of sorted) {
    let label: string
    let pinKey: string
    if (p.num === "49") {
      epCount++
      pinKey = `pin${53 + epCount}`
      label = `EP${epCount}`
    } else {
      pinKey = `pin${p.num}`
      label = pinNames[p.num] || `P${p.num}`
    }
    pinLabelsEntries.push(`  ${pinKey}: ["${label}"],`)
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    smtPadLines.push(
      `        <smtpad portHints={["${pinKey}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
    )
  }

  const code = `import type { ChipProps } from "tscircuit"

export const ESP32_C3_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Esp32C3Mini1 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="ESP32-C3-MINI-1-N4"
    supplierPartNumbers={{ jlcpcb: ["C2838502"] }}
    pinLabels={ESP32_C3_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -6.6, y: -5.6 },
            { x: 6.6, y: -5.6 },
            { x: 6.6, y: 11.0 },
            { x: -6.6, y: 11.0 },
            { x: -6.6, y: -5.6 },
          ]}
          strokeWidth="0.15mm"
        />
        <silkscreenpath
          route={[
            { x: -6.6, y: 5.5 },
            { x: 6.6, y: 5.5 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={-6.9} pcbY={4.0} radius={0.25} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Esp32C3Mini1.tsx"), code)
  console.log(`Generated Esp32C3Mini1.tsx (${sorted.length} pads, ${epCount} EP pads)`)
}

// ---------------------------------------------------------------------------
// 2. IS31FL3731-SALS2-TR SSOP-28 (C2940545)
// ---------------------------------------------------------------------------
function genIs31fl3731() {
  const { pads } = loadEasyEda("C2940545")
  const pinNames: Record<string, string> = {
    "1": "CA9",
    "2": "VCC",
    "3": "SDB",
    "4": "INTB",
    "5": "GND",
    "6": "R_EXT",
    "7": "CB1",
    "8": "CB2",
    "9": "CB3",
    "10": "CB4",
    "11": "CB5",
    "12": "CB6",
    "13": "CB7",
    "14": "CB8",
    "15": "CB9",
    "16": "C_FILT",
    "17": "IN",
    "18": "AD",
    "19": "SDA",
    "20": "SCL",
    "21": "CA1",
    "22": "CA2",
    "23": "CA3",
    "24": "CA4",
    "25": "CA5",
    "26": "CA6",
    "27": "CA7",
    "28": "CA8",
  }

  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  // Use rect pads slightly narrower (0.364mm -> 0.36mm) so pad-to-pad gap = 0.29mm (>=0.15mm!)
  // Height 1.6mm (center at ±3.455mm -> inner edge at ±2.655mm, outer at ±4.255mm, ample toe/heel fillet!)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })

  const code = `import type { ChipProps } from "tscircuit"

export const IS31FL3731_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Is31fl3731Sals2 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="IS31FL3731-SALS2-TR"
    supplierPartNumbers={{ jlcpcb: ["C2940545"] }}
    pinLabels={IS31FL3731_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -5.08, y: -2.2 },
            { x: 5.08, y: -2.2 },
            { x: 5.08, y: 2.2 },
            { x: -5.08, y: 2.2 },
            { x: -5.08, y: -2.2 },
          ]}
          strokeWidth="0.15mm"
        />
        <silkscreencircle pcbX={-4.8} pcbY={-1.6} radius={0.25} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Is31fl3731Sals2.tsx"), code)
  console.log(`Generated Is31fl3731Sals2.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 3. TYPE-C-31-M-12 (C165948)
// ---------------------------------------------------------------------------
function genUsbC() {
  const { pads, holes } = loadEasyEda("C165948")
  const pinMap: Record<string, string> = {
    A1B12: "GND1",
    B1A12: "GND2",
    A4B9: "VBUS1",
    B4A9: "VBUS2",
    A5: "CC1",
    B5: "CC2",
    A6: "DP1",
    B6: "DP2",
    A7: "DN1",
    B7: "DN2",
    A8: "SBU1",
    B8: "SBU2",
    "1": "EH1",
    "2": "EH2",
    "3": "EH3",
    "4": "EH4",
  }

  const smtPadLines: string[] = []
  const thLines: string[] = []
  const pinLabelsEntries: string[] = []
  let pinIndex = 0
  const shieldPegs: { label: string; x: number; y: number; w: number; h: number }[] = []

  // Sort consistently: SMD first then TH
  const smdPads = pads.filter((p) => p.holeR === 0).sort((a, b) => a.x - b.x)
  const thPads = pads.filter((p) => p.holeR > 0).sort((a, b) => Number(a.num) - Number(b.num))

  for (const p of smdPads) {
    pinIndex++
    const label = pinMap[p.num] || p.num
    const key = `pin${pinIndex}`
    pinLabelsEntries.push(`  ${key}: ["${label}"],`)
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    smtPadLines.push(
      `        <smtpad portHints={["${key}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
    )
  }

  for (const p of thPads) {
    pinIndex++
    const label = pinMap[p.num] || `EH${p.num}`
    const key = `pin${pinIndex}`
    pinLabelsEntries.push(`  ${key}: ["${label}"],`)
    const holeD = Number((p.holeR * 2 * MIL10_TO_MM).toFixed(4))
    const holeH = Number((p.holeLen * MIL10_TO_MM).toFixed(4))
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    thLines.push(
      `        <platedhole portHints={["${key}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" shape="pill" holeWidth="${fmt(holeD)}" holeHeight="${fmt(holeH)}" outerWidth="${fmt(width)}" outerHeight="${fmt(height)}" />`
    )
    shieldPegs.push({ label, x: p.x, y: p.y, w: width, h: height })
  }

  const holeLines = holes.map(
    (h) => `        <hole pcbX="${fmt(h.x)}" pcbY="${fmt(h.y)}" diameter="${fmt(h.d)}" />`
  )

  const code = `import type { ChipProps } from "tscircuit"

export const TYPE_C_31_M_12_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

/**
 * Local coordinates (mm) of the 4 through-hole shield pegs relative to J1 origin.
 * Remember bottom-layer mirroring flips X: boardX = j1X - localX, boardY = j1Y + localY.
 */
export const TYPE_C_31_M_12_SHIELD_PEGS = ${JSON.stringify(shieldPegs, null, 2)} as const

export const TypeC31M12 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TYPE-C-31-M-12"
    supplierPartNumbers={{ jlcpcb: ["C165948"] }}
    pinLabels={TYPE_C_31_M_12_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
${thLines.join("\n")}
${holeLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -4.47, y: -5.09 },
            { x: 4.47, y: -5.09 },
            { x: 4.47, y: 0.49 },
            { x: -4.47, y: 0.49 },
            { x: -4.47, y: -5.09 },
          ]}
          strokeWidth="0.15mm"
        />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "TypeC31M12.tsx"), code)
  console.log(`Generated TypeC31M12.tsx (${smdPads.length} SMD, ${thPads.length} TH, ${holes.length} NPTH)`)
}

// ---------------------------------------------------------------------------
// 4. AP2112K-3.3TRG1 SOT-23-5 (C23380830)
// ---------------------------------------------------------------------------
function genAp2112k() {
  const { pads } = loadEasyEda("C23380830")
  const pinNames: Record<string, string> = {
    "1": "VIN",
    "2": "GND",
    "3": "EN",
    "4": "NC",
    "5": "VOUT",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const code = `import type { ChipProps } from "tscircuit"

export const AP2112K_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Ap2112k33 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="AP2112K-3.3TRG1"
    supplierPartNumbers={{ jlcpcb: ["C23380830"] }}
    pinLabels={AP2112K_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -0.4, y: -1.65 },
            { x: 0.4, y: -1.65 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: -0.4, y: 1.65 },
            { x: 0.4, y: 1.65 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={1.1} pcbY={-1.85} radius={0.18} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Ap2112k33.tsx"), code)
  console.log(`Generated Ap2112k33.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 5. TS-1088-AR02016 Tactile Switch (C720477)
// ---------------------------------------------------------------------------
function genSwitch() {
  const { pads } = loadEasyEda("C720477")
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const code = `import type { ChipProps } from "tscircuit"

export const Ts1088Switch = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TS-1088-AR02016"
    supplierPartNumbers={{ jlcpcb: ["C720477"] }}
    pinLabels={{ pin1: ["A"], pin2: ["B"] }}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -1.25, y: -1.5 },
            { x: 1.25, y: -1.5 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: -1.25, y: 1.5 },
            { x: 1.25, y: 1.5 },
          ]}
          strokeWidth="0.12mm"
        />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Ts1088Switch.tsx"), code)
  console.log(`Generated Ts1088Switch.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 6. TS24CA Right-Angle Top-Edge Tactile Switch (C393942)
// ---------------------------------------------------------------------------
function genTs24caSwitch() {
  const { pads, holes } = loadEasyEda("C393942")
  const pinNames: Record<string, string> = {
    "1": "A",
    "2": "B",
    "3": "GND1",
    "4": "GND2",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const holeLines = holes.map(
    (h) => `        <hole pcbX="${fmt(h.x)}" pcbY="${fmt(h.y)}" diameter="${fmt(h.d)}" />`
  )
  const code = `import type { ChipProps } from "tscircuit"

export const TS24CA_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Ts24caSwitch = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TS24CA"
    supplierPartNumbers={{ jlcpcb: ["C393942"] }}
    pinLabels={TS24CA_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
${holeLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -2.28, y: -1.07 },
            { x: 2.28, y: -1.07 },
            { x: 2.28, y: 1.5 },
            { x: -2.28, y: 1.5 },
            { x: -2.28, y: -1.07 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: -1.1, y: 1.5 },
            { x: -1.1, y: 2.43 },
            { x: 1.1, y: 2.43 },
            { x: 1.1, y: 1.5 },
          ]}
          strokeWidth="0.12mm"
        />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Ts24caSwitch.tsx"), code)
  console.log(`Generated Ts24caSwitch.tsx (${sorted.length} pads, ${holes.length} NPTH)`)
}

// ---------------------------------------------------------------------------
// 7. TYPE-C 16PLT-H10.0 Vertical Rear-Facing USB-C (C3151749)
// ---------------------------------------------------------------------------
function genUsbCVert() {
  const { pads, holes } = loadEasyEda("C3151749")
  const smdPads = pads.filter((p) => p.holeR === 0).sort((a, b) => a.y - b.y || a.x - b.x)
  const thPads = pads.filter((p) => p.holeR > 0).sort((a, b) => a.y - b.y || a.x - b.x)

  const pinNameMap: Record<string, string> = {
    A1: "GND_A1",
    A12: "GND_A12",
    B1: "GND_B1",
    B12: "GND_B12",
    A4: "VBUS_A4",
    A9: "VBUS_A9",
    B4: "VBUS_B4",
    B9: "VBUS_B9",
    A5: "CC1",
    B5: "CC2",
    A6: "DP1",
    B6: "DP2",
    A7: "DN1",
    B7: "DN2",
    A8: "SBU1",
    B8: "SBU2",
  }

  let idx = 0
  const pinLabelsEntries: string[] = []
  const smtPadLines: string[] = []
  const thLines: string[] = []
  const shieldPegs: { label: string; x: number; y: number; w: number; h: number }[] = []

  for (const p of smdPads) {
    idx++
    const key = `pin${idx}`
    const label = pinNameMap[p.num] || `P_${p.num}`
    pinLabelsEntries.push(`  ${key}: ["${label}"],`)
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    smtPadLines.push(
      `        <smtpad portHints={["${key}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
    )
  }

  let ehIdx = 0
  for (const p of thPads) {
    idx++
    ehIdx++
    const key = `pin${idx}`
    const label = `EH${ehIdx}`
    pinLabelsEntries.push(`  ${key}: ["${label}"],`)
    const holeD = Number((p.holeR * 2 * MIL10_TO_MM).toFixed(4))
    const holeH = p.holeLen > 0 ? Number((p.holeLen * MIL10_TO_MM).toFixed(4)) : holeD
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    if (holeH > holeD + 0.05) {
      const hw = width > height ? holeH : holeD
      const hh = width > height ? holeD : holeH
      thLines.push(
        `        <platedhole portHints={["${key}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" shape="pill" holeWidth="${fmt(hw)}" holeHeight="${fmt(hh)}" outerWidth="${fmt(width)}" outerHeight="${fmt(height)}" />`
      )
    } else {
      thLines.push(
        `        <platedhole portHints={["${key}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" shape="circle" holeDiameter="${fmt(holeD)}" outerDiameter="${fmt(Math.max(width, height))}" />`
      )
    }
    shieldPegs.push({ label, x: p.x, y: p.y, w: width, h: height })
  }

  const holeLines = holes.map(
    (h) => `        <hole pcbX="${fmt(h.x)}" pcbY="${fmt(h.y)}" diameter="0.65mm" />`
  )

  const code = `import type { ChipProps } from "tscircuit"

export const TYPE_C_16P_VERT_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const TYPE_C_16P_VERT_SHIELD_PEGS = ${JSON.stringify(shieldPegs, null, 2)} as const

export const TypeC16pVert = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TYPE-C 16PLT-H10.0"
    supplierPartNumbers={{ jlcpcb: ["C3151749"] }}
    pinLabels={TYPE_C_16P_VERT_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
${thLines.join("\n")}
${holeLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -4.55, y: -2.0 },
            { x: -4.55, y: 2.0 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: 4.55, y: -2.0 },
            { x: 4.55, y: 2.0 },
          ]}
          strokeWidth="0.14mm"
        />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "TypeC16pVert.tsx"), code)
  console.log(`Generated TypeC16pVert.tsx (${smdPads.length} SMD, ${thPads.length} TH, ${holes.length} NPTH)`)
}

// ---------------------------------------------------------------------------
// 8. ZX-SH1.0-2PWT 2-Pin JST-SH 1.0mm SMD Header (C7430444)
// ---------------------------------------------------------------------------
function genJstSh2p() {
  const { pads } = loadEasyEda("C7430444")
  const pinNames: Record<string, string> = {
    "1": "SIG",
    "2": "GND",
    "3": "SHIELD1",
    "4": "SHIELD2",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const code = `import type { ChipProps } from "tscircuit"

export const JST_SH_2P_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const JstSh2p = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="ZX-SH1.0-2PWT"
    supplierPartNumbers={{ jlcpcb: ["C7430444"] }}
    pinLabels={JST_SH_2P_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -2.35, y: -0.3 },
            { x: -2.35, y: 0.9 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: 2.35, y: -0.3 },
            { x: 2.35, y: 0.9 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={-1.55} pcbY={2.05} radius={0.18} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "JstSh2p.tsx"), code)
  console.log(`Generated JstSh2p.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 9. TS-1187A-B-A-B 5.1x5.1mm Vertical Tactile Switch (C318884, BASIC)
// ---------------------------------------------------------------------------
function genTs1187aSwitch() {
  const { pads } = loadEasyEda("C318884")
  const pinNames: Record<string, string> = {
    "1": "A1",
    "2": "A2",
    "3": "B1",
    "4": "B2",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const code = `import type { ChipProps } from "tscircuit"

export const TS1187A_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Ts1187aSwitch = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TS-1187A-B-A-B"
    supplierPartNumbers={{ jlcpcb: ["C318884"] }}
    pinLabels={TS1187A_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -2.1, y: -2.55 },
            { x: 2.1, y: -2.55 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: -2.1, y: 2.55 },
            { x: 2.1, y: 2.55 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: -2.55, y: -1.1 },
            { x: -2.55, y: 1.1 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: 2.55, y: -1.1 },
            { x: 2.55, y: 1.1 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreencircle pcbX={0} pcbY={0} radius={1.2} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Ts1187aSwitch.tsx"), code)
  console.log(`Generated Ts1187aSwitch.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 10. USBLC6-2SC6 Dual-Channel USB 2.0 ESD Protection (C7519, SOT-23-6)
// ---------------------------------------------------------------------------
function genUsblc62sc6() {
  const { pads } = loadEasyEda("C7519")
  const pinNames: Record<string, string> = {
    "1": "IO1_A",
    "2": "GND",
    "3": "IO2_A",
    "4": "IO2_B",
    "5": "VBUS",
    "6": "IO1_B",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const code = `import type { ChipProps } from "tscircuit"

export const USBLC6_2SC6_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Usblc62sc6 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="USBLC6-2SC6"
    supplierPartNumbers={{ jlcpcb: ["C7519"] }}
    pinLabels={USBLC6_2SC6_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -1.6, y: -0.35 },
            { x: -1.6, y: 0.35 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: 1.6, y: -0.35 },
            { x: 1.6, y: 0.35 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={-1.65} pcbY={-1.15} radius={0.18} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Usblc62sc6.tsx"), code)
  console.log(`Generated Usblc62sc6.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 11. SY6280AAC High-Side Current-Limiting Power Switch (C55136, SOT-23-5)
// ---------------------------------------------------------------------------
function genSy6280aac() {
  const { pads } = loadEasyEda("C55136")
  const pinNames: Record<string, string> = {
    "1": "OUT",
    "2": "GND",
    "3": "ISET",
    "4": "EN",
    "5": "IN",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const code = `import type { ChipProps } from "tscircuit"

export const SY6280AAC_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const Sy6280aac = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="SY6280AAC"
    supplierPartNumbers={{ jlcpcb: ["C55136"] }}
    pinLabels={SY6280AAC_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -1.6, y: -0.35 },
            { x: -1.6, y: 0.35 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: 1.6, y: -0.35 },
            { x: 1.6, y: 0.35 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={-1.65} pcbY={-1.15} radius={0.18} />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "Sy6280aac.tsx"), code)
  console.log(`Generated Sy6280aac.tsx (${sorted.length} pads)`)
}

// ---------------------------------------------------------------------------
// 12. Kailh CPG151101S11-16 MX Hot-Swap Socket (C41430893, SMD_KEYBOARD-SW)
// ---------------------------------------------------------------------------
function genKailhHotswapMx() {
  const { pads, holes } = loadEasyEda("C41430893")
  const pinNames: Record<string, string> = {
    "1": "A",
    "2": "B",
  }
  const sorted = [...pads].sort((a, b) => Number(a.num) - Number(b.num))
  const pinLabelsEntries = sorted.map((p) => `  pin${p.num}: ["${pinNames[p.num]}"],`)
  const smtPadLines = sorted.map((p) => {
    const { width, height } = effectiveDims(p.w, p.h, p.rot)
    return `        <smtpad portHints={["pin${p.num}"]} pcbX="${fmt(p.x)}" pcbY="${fmt(p.y)}" width="${fmt(width)}" height="${fmt(height)}" shape="rect" />`
  })
  const holeLines = holes.map(
    (h) => `        <hole pcbX="${fmt(h.x)}" pcbY="${fmt(h.y)}" diameter="${fmt(h.d)}" />`
  )
  const code = `import type { ChipProps } from "tscircuit"

export const KAILH_MX_HOTSWAP_PIN_LABELS = {
${pinLabelsEntries.join("\n")}
} as const

export const KailhHotswapMx = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="CPG151101S11-16"
    supplierPartNumbers={{ jlcpcb: ["C41430893"] }}
    pinLabels={KAILH_MX_HOTSWAP_PIN_LABELS}
    footprint={
      <footprint>
${smtPadLines.join("\n")}
${holeLines.join("\n")}
        <silkscreenpath
          route={[
            { x: -4.0, y: 3.15 },
            { x: 4.0, y: 3.15 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: -8.45, y: 0.5 },
            { x: -8.45, y: 2.0 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: 8.45, y: -2.0 },
            { x: 8.45, y: -0.5 },
          ]}
          strokeWidth="0.14mm"
        />
      </footprint>
    }
  />
)
`
  fs.writeFileSync(path.join(OUT_DIR, "KailhHotswapMx.tsx"), code)
  console.log(`Generated KailhHotswapMx.tsx (${sorted.length} pads, ${holes.length} NPTH)`)
}

genEsp32()
genIs31fl3731()
genUsbC()
genAp2112k()
genSwitch()
genTs24caSwitch()
genUsbCVert()
genJstSh2p()
genTs1187aSwitch()
genUsblc62sc6()
genSy6280aac()
genKailhHotswapMx()
