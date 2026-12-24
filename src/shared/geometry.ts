export interface Point2D {
  x: number
  y: number
}

export interface MountingHole extends Point2D {
  name: string
  drillDiameter: number
  keepoutDiameter: number
}

export interface LedSpec extends Point2D {
  index: number // 0..255 (xIdx + yIdx * 16)
  name: string // D1..D256
  matrixName: string // C{localRow}-{col}
  driver: "U3" | "U4"
  driverAddr: "0x74" | "0x77"
  row: number // 1..16 (1 = top row, +Y)
  localRow: number // 1..8 within its IS31FL3731 driver
  col: number // 1..16 (1 = leftmost col, -X)
  xIdx: number // 0..15
  yIdx: number // 0..15
  bank: "A" | "B"
  anodeNet: string // U3_CA1..U3_CA9, U3_CB1..U3_CB9, U4_CA1..U4_CA9, U4_CB1..U4_CB9
  cathodeNet: string
}

/**
 * 80 x 80 mm rounded-square (R = 8 mm) mini eMac / early-2000s CRT silhouette.
 * Origin is board center (0, 0) -> X ∈ [-40, +40], Y ∈ [-40, +40].
 */
export const BOARD = {
  width: 80,
  height: 80,
  thickness: 1.6,
  borderRadius: 8,
  halfWidth: 40,
  halfHeight: 40,
} as const

/**
 * Shared 36-vertex rounded-square outline (8 segments per 90° corner arc,
 * < 0.04 mm chord error) used verbatim by main-board, baffle-grid, and backplate.
 */
export const ROUNDED_BOARD_OUTLINE: readonly Point2D[] = (() => {
  const hw = BOARD.halfWidth
  const hh = BOARD.halfHeight
  const r = BOARD.borderRadius
  const segs = 8
  const corners = [
    { cx: hw - r, cy: -hh + r, a0: -Math.PI / 2, a1: 0 },
    { cx: hw - r, cy: hh - r, a0: 0, a1: Math.PI / 2 },
    { cx: -hw + r, cy: hh - r, a0: Math.PI / 2, a1: Math.PI },
    { cx: -hw + r, cy: -hh + r, a0: Math.PI, a1: (3 * Math.PI) / 2 },
  ]
  const pts: Point2D[] = []
  for (const c of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / segs
      pts.push({
        x: Number((c.cx + Math.cos(a) * r).toFixed(4)),
        y: Number((c.cy + Math.sin(a) * r).toFixed(4)),
      })
    }
  }
  return pts
})()

export const DESIGN_RULES = {
  minTraceWidth: 0.15, // mm (6 mil)
  powerTraceWidth: 0.28, // mm (button-board)
  vbusTraceWidth: 0.6, // mm (main-board 5 V: up to ~1.1 A with every LED on; outer layers only)
  v3v3TraceWidth: 0.4, // mm (main-board 3.3 V: up to ~0.4 A during Wi-Fi TX; outer layers only)
  signalTraceWidth: 0.18, // mm
  matrixTraceWidth: 0.16, // mm
  minClearance: 0.15, // mm (6 mil)
  viaHoleDiameter: 0.3, // mm
  viaOuterDiameter: 0.6, // mm
} as const

/**
 * Four M2.5 mounting holes concentric with the R = 8 mm rounded corners.
 */
export const MOUNTING_HOLES: readonly MountingHole[] = [
  { name: "MH1", x: -32.5, y: 32.5, drillDiameter: 2.7, keepoutDiameter: 5.0 },
  { name: "MH2", x: 32.5, y: 32.5, drillDiameter: 2.7, keepoutDiameter: 5.0 },
  { name: "MH3", x: -32.5, y: -32.5, drillDiameter: 2.7, keepoutDiameter: 5.0 },
  { name: "MH4", x: 32.5, y: -32.5, drillDiameter: 2.7, keepoutDiameter: 5.0 },
] as const

export const LED_GRID_COLS = 16
export const LED_GRID_ROWS = 16
export const LED_PITCH = 3.7 // mm
export const LED_CRT_Y_OFFSET = 1.5 // mm upward shift for subtle classic CRT chin bezel

/**
 * Baffle grid milled cutout size per LED.
 * 2.7 x 2.7 mm clears 0603 body (1.6 x 0.8 mm) + solder pads (2.45 x 0.95 mm)
 * while leaving sturdy 1.0 mm matte-black FR4 ribs at 3.7 mm pitch.
 */
export const BAFFLE_CUTOUT = {
  width: 2.7,
  height: 2.7,
} as const

/**
 * Generate the 256-LED (16x16) dual-IS31FL3731 charlieplexed matrix.
 *
 *   Top half    (rows  1..8,  D1..D128):   U3 (I2C 0x74, AD -> GND)
 *   Bottom half (rows  9..16, D129..D256): U4 (I2C 0x77, AD -> VBUS)
 *
 * Within each driver (localRow r = 1..8, col = 1..16):
 *   Matrix A (col 1..8):          cathode = {U}_CA{r}, anode = {U}_CA{col < r ? col : col + 1}
 *   Matrix B (col 9..16, c=col-8): cathode = {U}_CB{r}, anode = {U}_CB{c < r ? c : c + 1}
 *
 * Row 9 of each driver is unused as cathode while CA9/CB9 serve as anodes,
 * yielding 128 unique ordered (anode, cathode) pairs per chip (256 total)
 * and matching Adafruit_IS31FL3731::drawPixel(x, y % 8) directly.
 */
export const LED_MATRIX: readonly LedSpec[] = (() => {
  const leds: LedSpec[] = []
  for (let row = 1; row <= LED_GRID_ROWS; row++) {
    const isBottom = row > 8
    const driver: "U3" | "U4" = isBottom ? "U4" : "U3"
    const driverAddr: "0x74" | "0x77" = isBottom ? "0x77" : "0x74"
    const localRow = isBottom ? row - 8 : row

    for (let col = 1; col <= LED_GRID_COLS; col++) {
      const xIdx = col - 1
      const yIdx = row - 1
      const index = xIdx + yIdx * LED_GRID_COLS
      const isB = col > 8
      const prefix = isB ? "CB" : "CA"
      const c = isB ? col - 8 : col
      const cathodeNet = `${driver}_${prefix}${localRow}`
      const anodeNet = `${driver}_${prefix}${c < localRow ? c : c + 1}`
      leds.push({
        index,
        name: `D${index + 1}`,
        matrixName: `C${localRow}-${col}`,
        driver,
        driverAddr,
        row,
        localRow,
        col,
        xIdx,
        yIdx,
        bank: isB ? "B" : "A",
        anodeNet,
        cathodeNet,
        x: Number(((col - 8.5) * LED_PITCH).toFixed(4)),
        y: Number(((8.5 - row) * LED_PITCH + LED_CRT_Y_OFFSET).toFixed(4)),
      })
    }
  }
  return leds
})()

/**
 * ESP32-C3-MINI-1-N4 antenna keepout zone (copper-free on ALL 4 layers).
 */
export const ANTENNA_KEEPOUT = {
  xMin: 34.0,
  xMax: 40.0,
  yMin: -7.5,
  yMax: 7.5,
} as const

/**
 * Vertical rear-facing USB-C receptacle (TYPE-C 16PLT-H10.0, C3151749).
 * Mounted on the back (-Z) of main-board so the USB-C cable plugs straight
 * into the rear face of the rounded cube (not the bottom edge).
 */
export const USBC_PLACEMENT = {
  x: 0,
  y: -33.5,
  rotation: 0,
} as const

export interface ReliefCutout extends Point2D {
  name: string
  width: number
  height: number
  shape: "rect" | "circle"
}

/**
 * Relief cutouts in baffle-grid matching C3151749's 4 TH shield pegs (±2.40, ±2.15 local).
 */
export const USBC_SHIELD_RELIEFS: readonly ReliefCutout[] = [
  { name: "SHIELD_EH1", x: -2.4, y: Number((USBC_PLACEMENT.y - 2.15).toFixed(4)), width: 1.6, height: 1.4, shape: "rect" },
  { name: "SHIELD_EH2", x: 2.4, y: Number((USBC_PLACEMENT.y - 2.15).toFixed(4)), width: 1.6, height: 1.4, shape: "rect" },
  { name: "SHIELD_EH3", x: -2.4, y: Number((USBC_PLACEMENT.y + 2.15).toFixed(4)), width: 1.6, height: 1.4, shape: "rect" },
  { name: "SHIELD_EH4", x: 2.4, y: Number((USBC_PLACEMENT.y + 2.15).toFixed(4)), width: 1.6, height: 1.4, shape: "rect" },
] as const

/**
 * 2-pin JST-SH header (ZX-SH1.0-2PWT, C7430444) on top-center back of main-board,
 * connecting IO0 + GND via a short jumper cable to the horizontal top-plane button-board.
 */
export const BTN_HEADER_PLACEMENT = {
  x: 0,
  y: 36.2,
  rotation: 0,
} as const

/**
 * Horizontal top-plane button PCB mounted directly beneath the cube's top face (+Y).
 * Holds a JLCPCB-assembled Kailh CPG151101S11-16 (C41430893) SMD hot-swap socket on
 * the bottom so a 5-pin or 3-pin Cherry MX Green switch plugs straight in from above.
 */
export const BUTTON_BOARD = {
  width: 32,
  height: 24,
  thickness: 1.6,
  borderRadius: 4,
  mountingHoles: [
    { name: "BMH1", x: -12.0, y: 0, drillDiameter: 2.7, keepoutDiameter: 5.0 },
    { name: "BMH2", x: 12.0, y: 0, drillDiameter: 2.7, keepoutDiameter: 5.0 },
  ],
  mxSwitchHoles: [
    { name: "MX_CENTER", x: 0, y: 0, diameter: 4.05 },
    { name: "MX_PIN_L", x: -5.08, y: 0, diameter: 1.75 },
    { name: "MX_PIN_R", x: 5.08, y: 0, diameter: 1.75 },
  ],
} as const

/**
 * Shared 36-vertex rounded-rectangle outline (32 x 24 mm, R = 4 mm) for button-board.
 */
export const ROUNDED_BUTTON_BOARD_OUTLINE: readonly Point2D[] = (() => {
  const hw = BUTTON_BOARD.width / 2
  const hh = BUTTON_BOARD.height / 2
  const r = BUTTON_BOARD.borderRadius
  const segs = 8
  const corners = [
    { cx: hw - r, cy: -hh + r, a0: -Math.PI / 2, a1: 0 },
    { cx: hw - r, cy: hh - r, a0: 0, a1: Math.PI / 2 },
    { cx: -hw + r, cy: hh - r, a0: Math.PI / 2, a1: Math.PI },
    { cx: -hw + r, cy: -hh + r, a0: Math.PI, a1: (3 * Math.PI) / 2 },
  ]
  const pts: Point2D[] = []
  for (const c of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / segs
      pts.push({
        x: Number((c.cx + Math.cos(a) * r).toFixed(4)),
        y: Number((c.cy + Math.sin(a) * r).toFixed(4)),
      })
    }
  }
  return pts
})()

/**
 * Recessed back-side Reset & Boot switches (accessible through backplate pinholes).
 */
export const SERVICE_SWITCHES = {
  RST: { name: "SW_RST", x: -25.0, y: -24.0, pinholeDiameter: 1.5 },
  BOOT: { name: "SW_BOOT", x: -25.0, y: -16.0, pinholeDiameter: 1.5 },
} as const

/**
 * Backplate rear USB-C plug aperture aligned 1:1 over vertical J1 at (0, -33.5).
 */
export const BACKPLATE_USBC_CUTOUT = {
  x: USBC_PLACEMENT.x,
  y: USBC_PLACEMENT.y,
  width: 10.0,
  height: 4.6,
} as const

export const TEST_POINTS = [
  { name: "TP_5V", label: "5V", net: "VBUS", x: -21, y: 33.2 },
  { name: "TP_3V3", label: "3V3", net: "V3V3", x: -15, y: 33.2 },
  { name: "TP_GND", label: "GND", net: "GND", x: -9, y: 33.2 },
  { name: "TP_SDA", label: "SDA", net: "I2C_SDA", x: -3, y: 33.2 },
  { name: "TP_SCL", label: "SCL", net: "I2C_SCL", x: 3, y: 33.2 },
  { name: "TP_RST", label: "RST", net: "MCU_EN", x: 9, y: 33.2 },
  { name: "TP_BOOT", label: "BOOT", net: "MCU_BOOT", x: 15, y: 33.2 },
  { name: "TP_BTN", label: "BTN", net: "NET_BTN", x: 21, y: 33.2 },
] as const
