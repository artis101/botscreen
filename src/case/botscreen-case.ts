import jscad from "@jscad/modeling"
import {
  BOARD,
  BUTTON_BOARD,
  MOUNTING_HOLES,
  SERVICE_SWITCHES,
  USBC_PLACEMENT,
} from "../shared/geometry"

const { primitives, booleans, transforms, extrusions, hulls, measurements } = jscad
const { roundedRectangle, cuboid, cylinder, sphere } = primitives
const { subtract, union } = booleans
const { translate, rotateX, rotateY } = transforms
const { extrudeLinear } = extrusions
const { hull } = hulls

/**
 * Shared enclosure constants (mm). Right-handed: +X right, +Y up, +Z front screen.
 * Thick 5.4 mm rounded-cube body (92 x 92 x 74 mm overall with clip-over front bezel).
 * Front acrylic sits clamped tightly behind the 65 x 65 mm chamfered CRT bezel aperture.
 */
export const CASE = {
  outerWidth: 92,
  outerHeight: 92,
  outerDepth: 74,
  outerCornerR: 10.5,
  frontFilletR: 2.4,
  rearFilletR: 4.5,
  wall: 5.4,
  zFront: 8.35,
  zBack: -65.65,
  zSeam: 3.55,
  zAcrylicFront: 5.75,
  zAcrylicBack: 2.95,
  clipCollarW: 86.4,
  clipCollarH: 86.4,
  clipCollarR: 9.0,
  bezelBoreW: 86.7,
  bezelBoreH: 86.7,
  bezelBoreR: 9.15,
  crtCenterY: 1.5,
  crtInnerW: 65.0,
  crtInnerH: 65.0,
  crtInnerR: 6.5,
  crtOuterW: 69.2,
  crtOuterH: 69.2,
  crtOuterR: 8.2,
  screenRecessW: 80.4,
  screenRecessH: 80.4,
  screenRecessR: 8.2,
  cavityW: 81.2,
  cavityH: 81.2,
  cavityR: 8.4,
  rearRabbetW: 81.6,
  rearRabbetH: 81.6,
  rearRabbetR: 8.4,
  rearRabbetDepth: 2.6,
  rearCoverW: 81.2,
  rearCoverH: 81.2,
  rearCoverR: 8.2,
  rearCoverT: 2.5,
  topBtnZ: -28.0,
  topBtnBoreD: 17.6,
  topBtnChamferD: 19.4,
  topBtnCapD: 17.2,
  topBtnSkirtD: 19.2,
} as const

function roundedSlabZ(w: number, h: number, r: number, z0: number, z1: number, segments = 24) {
  const safeR = Math.max(0.5, Math.min(r, w / 2 - 0.1, h / 2 - 0.1))
  const shape = roundedRectangle({ size: [w, h], roundRadius: safeR, segments })
  return translate([0, 0, z0], extrudeLinear({ height: z1 - z0 }, shape))
}

/**
 * Thick-walled rounded-cube main body (92 x 92 x 71.4 mm, 5.4 mm walls, R=10.5 corners,
 * 4.5 mm rear fillet) with stepped front clip collar and recessed acrylic seat pocket.
 */
export function buildCaseBody() {
  // Build watertight convex outer body via hulled fillet slices from zBack to zSeam
  const rearSlices: any[] = []
  const steps = 5
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * (Math.PI / 2)
    const shrink = CASE.rearFilletR * (1 - Math.sin(a))
    const w = CASE.outerWidth - 2 * shrink
    const h = CASE.outerHeight - 2 * shrink
    const r = Math.max(2, CASE.outerCornerR - shrink * 0.55)
    const z = CASE.zBack + CASE.rearFilletR * (1 - Math.cos(a))
    rearSlices.push(roundedSlabZ(w, h, r, z, z + 0.08, 24))
  }
  const mainStraight = roundedSlabZ(
    CASE.outerWidth,
    CASE.outerHeight,
    CASE.outerCornerR,
    CASE.zBack + CASE.rearFilletR,
    CASE.zSeam,
    24
  )
  const outerShell = hull(...rearSlices, mainStraight)

  // Stepped front clip collar (86.4 x 86.4 mm, R=9.0) engaging the clip-over front bezel
  const clipCollar = roundedSlabZ(
    CASE.clipCollarW,
    CASE.clipCollarH,
    CASE.clipCollarR,
    CASE.zSeam - 0.1,
    CASE.zAcrylicFront,
    24
  )

  let body = union(outerShell, clipCollar)

  // Internal hollow cavity (81.2 x 81.2 mm, R=8.4) leaving thick 5.4 mm side walls
  const cavity = roundedSlabZ(
    CASE.cavityW,
    CASE.cavityH,
    CASE.cavityR,
    CASE.zBack + CASE.rearCoverT,
    CASE.zAcrylicBack + 0.05,
    24
  )

  // Recessed front acrylic seat pocket (80.4 x 80.4 mm, R=8.2, z in [2.95, 5.75])
  const acrylicPocket = roundedSlabZ(
    CASE.screenRecessW,
    CASE.screenRecessH,
    CASE.screenRecessR,
    CASE.zAcrylicBack,
    CASE.zAcrylicFront + 0.75,
    24
  )

  // Rear cover rabbet step (81.6 x 81.6 mm, R=8.4, 2.6 mm deep)
  const rearRabbet = roundedSlabZ(
    CASE.rearRabbetW,
    CASE.rearRabbetH,
    CASE.rearRabbetR,
    CASE.zBack - 1.0,
    CASE.zBack + CASE.rearRabbetDepth,
    24
  )

  // 4x snap-catch detent notches on the clip collar flanks (z = 4.4)
  const detents: any[] = [
    translate([0, CASE.clipCollarH / 2, 4.4], cuboid({ size: [10.8, 1.0, 0.9] })),
    translate([0, -CASE.clipCollarH / 2, 4.4], cuboid({ size: [10.8, 1.0, 0.9] })),
    translate([CASE.clipCollarW / 2, 0, 4.4], cuboid({ size: [1.0, 10.8, 0.9] })),
    translate([-CASE.clipCollarW / 2, 0, 4.4], cuboid({ size: [1.0, 10.8, 0.9] })),
  ]

  // Top-plane circular button bore + subtle chamfered recess
  const btnBore = translate(
    [0, CASE.outerHeight / 2 - 3.0, CASE.topBtnZ],
    rotateX(Math.PI / 2, cylinder({ radius: CASE.topBtnBoreD / 2, height: 12.0, segments: 32 }))
  )
  const btnChamfer = translate(
    [0, CASE.outerHeight / 2 - 0.5, CASE.topBtnZ],
    rotateX(Math.PI / 2, cylinder({ radius: CASE.topBtnChamferD / 2, height: 2.0, segments: 32 }))
  )

  // 4x recessed early-2000s side cooling louvers on left & right flanks
  const louvers: any[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      louvers.push(
        translate(
          [side * (CASE.outerWidth / 2 - 0.4), -18.0 - i * 4.0, -34.0],
          cuboid({ size: [2.2, 1.5, 22.0] })
        )
      )
    }
  }

  // 4x silicone rubber foot pockets on bottom plane (-Y)
  const footPockets: any[] = []
  for (const fx of [-28, 28]) {
    for (const fz of [-10, -48]) {
      footPockets.push(
        translate(
          [fx, -CASE.outerHeight / 2 + 0.5, fz],
          rotateX(Math.PI / 2, cylinder({ radius: 5.0, height: 2.0, segments: 24 }))
        )
      )
    }
  }

  body = subtract(
    body,
    cavity,
    acrylicPocket,
    rearRabbet,
    ...detents,
    btnBore,
    btnChamfer,
    ...louvers,
    ...footPockets
  )

  // 4x internal M2.5 heat-set insert corner bosses aligned with MOUNTING_HOLES
  const bosses: any[] = []
  const bossPilots: any[] = []
  const bossZ0 = CASE.zBack + CASE.rearRabbetDepth
  const bossZ1 = -0.8
  for (const mh of MOUNTING_HOLES) {
    bosses.push(
      translate(
        [mh.x, mh.y, (bossZ0 + bossZ1) / 2],
        cylinder({ radius: 3.1, height: bossZ1 - bossZ0, segments: 20 })
      )
    )
    bossPilots.push(
      translate(
        [mh.x, mh.y, (bossZ0 + bossZ1) / 2],
        cylinder({ radius: 1.8, height: bossZ1 - bossZ0 + 0.8, segments: 18 })
      )
    )
  }

  // 2x internal M2.5 mounting bosses under top plane for button-board (±8.5 mm)
  for (const mh of BUTTON_BOARD.mountingHoles) {
    bosses.push(
      translate(
        [mh.x, CASE.outerHeight / 2 - 5.8, CASE.topBtnZ],
        rotateX(Math.PI / 2, cylinder({ radius: 2.6, height: 4.0, segments: 18 }))
      )
    )
    bossPilots.push(
      translate(
        [mh.x, CASE.outerHeight / 2 - 5.8, CASE.topBtnZ],
        rotateX(Math.PI / 2, cylinder({ radius: 1.35, height: 4.2, segments: 16 }))
      )
    )
  }

  body = subtract(union(body, ...bosses), ...bossPilots)
  return body
}

/**
 * Separate clip-over front bezel panel (92 x 92 x 4.8 mm) that snaps onto the body's
 * 86.4 mm collar and clamps tightly over the 80 x 80 mm front acrylic with zero gap.
 * Features a 45° chamfered CRT viewport (65 x 65 mm inner -> 69.2 x 69.2 mm outer)
 * centered at (0, +1.5) over the 16x16 LED matrix (58.2 x 58.2 mm).
 */
export function buildFrontBezel() {
  const zFilletStart = CASE.zFront - CASE.frontFilletR // 5.95
  const frontSlices: any[] = []
  const steps = 5
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * (Math.PI / 2)
    const shrink = CASE.frontFilletR * (1 - Math.cos(a))
    const w = CASE.outerWidth - 2 * shrink
    const h = CASE.outerHeight - 2 * shrink
    const r = Math.max(2, CASE.outerCornerR - shrink)
    const z = zFilletStart + CASE.frontFilletR * Math.sin(a)
    frontSlices.push(roundedSlabZ(w, h, r, Math.min(z, CASE.zFront - 0.08), Math.min(z + 0.08, CASE.zFront), 24))
  }
  const baseBand = roundedSlabZ(
    CASE.outerWidth,
    CASE.outerHeight,
    CASE.outerCornerR,
    CASE.zSeam,
    zFilletStart,
    24
  )
  const outer = hull(baseBand, ...frontSlices)

  // Rear clip-skirt bore fitting over the body's 86.4 mm clip collar
  const skirtBore = roundedSlabZ(
    CASE.bezelBoreW,
    CASE.bezelBoreH,
    CASE.bezelBoreR,
    CASE.zSeam - 0.55,
    CASE.zAcrylicFront,
    24
  )

  // 45° chamfered CRT viewport opening centered at (0, +1.5)
  const viewportCut = translate(
    [0, CASE.crtCenterY, 0],
    hull(
      roundedSlabZ(CASE.crtInnerW, CASE.crtInnerH, CASE.crtInnerR, 5.2, 5.8, 28),
      roundedSlabZ(CASE.crtOuterW, CASE.crtOuterH, CASE.crtOuterR, 8.25, 8.9, 28)
    )
  )

  let bezel = subtract(outer, skirtBore, viewportCut)

  // 4x inward snap-fit clip tabs engaging the body's collar detent notches at z = 4.4
  const tabs: any[] = [
    translate([0, CASE.bezelBoreH / 2 - 0.1, 4.4], cuboid({ size: [10.0, 0.8, 0.7] })),
    translate([0, -CASE.bezelBoreH / 2 + 0.1, 4.4], cuboid({ size: [10.0, 0.8, 0.7] })),
    translate([CASE.bezelBoreW / 2 - 0.1, 0, 4.4], cuboid({ size: [0.8, 10.0, 0.7] })),
    translate([-CASE.bezelBoreW / 2 + 0.1, 0, 4.4], cuboid({ size: [0.8, 10.0, 0.7] })),
  ]

  bezel = union(bezel, ...tabs)
  return bezel
}

/**
 * Flush rear cover plate (81.2 x 81.2 x 2.5 mm, R=8.2 mm) fitting into rear rabbet.
 */
export function buildCaseRear() {
  let rear = roundedSlabZ(
    CASE.rearCoverW,
    CASE.rearCoverH,
    CASE.rearCoverR,
    CASE.zBack,
    CASE.zBack + CASE.rearCoverT,
    24
  )

  const cuts: any[] = []

  // Rear USB-C through-slot + pill-shaped plug overmold recess at (0, -33.5)
  cuts.push(
    translate(
      [USBC_PLACEMENT.x, USBC_PLACEMENT.y, CASE.zBack + CASE.rearCoverT / 2],
      roundedSlabZ(9.8, 4.0, 1.5, -CASE.rearCoverT, CASE.rearCoverT, 16)
    )
  )
  cuts.push(
    translate(
      [USBC_PLACEMENT.x, USBC_PLACEMENT.y, CASE.zBack + 0.6],
      roundedSlabZ(12.6, 7.2, 2.4, -1.2, 1.2, 16)
    )
  )

  // 2x recessed paperclip pinholes over SW_RST & SW_BOOT
  for (const sw of [SERVICE_SWITCHES.RST, SERVICE_SWITCHES.BOOT]) {
    cuts.push(
      translate(
        [sw.x, sw.y, CASE.zBack + CASE.rearCoverT / 2],
        cylinder({ radius: 0.8, height: CASE.rearCoverT + 2, segments: 16 })
      )
    )
  }

  // 4x M2.5 countersunk corner fastener holes aligned with MOUNTING_HOLES
  for (const mh of MOUNTING_HOLES) {
    cuts.push(
      translate(
        [mh.x, mh.y, CASE.zBack + CASE.rearCoverT / 2],
        cylinder({ radius: 1.4, height: CASE.rearCoverT + 2, segments: 18 })
      )
    )
    cuts.push(
      translate(
        [mh.x, mh.y, CASE.zBack + 0.5],
        cylinder({ radius: 2.5, height: 1.4, segments: 18 })
      )
    )
  }

  // 5x upper rear horizontal cooling slots
  for (let i = 0; i < 5; i++) {
    cuts.push(
      translate(
        [0, 26.0 - i * 3.5, CASE.zBack + CASE.rearCoverT / 2],
        roundedSlabZ(42.0, 1.5, 0.7, -CASE.rearCoverT, CASE.rearCoverT, 12)
      )
    )
  }

  rear = subtract(rear, ...cuts)
  return rear
}

/**
 * Sculpted top-plane tactile button keycap (Ø17.2 mm, concave dish, captive skirt, Ø4.2 mm plunger).
 */
export function buildTopButtonCap() {
  const cap = cylinder({ radius: CASE.topBtnCapD / 2, height: 4.8, segments: 32 })
  const skirt = translate([0, 0, -2.5], cylinder({ radius: CASE.topBtnSkirtD / 2, height: 1.4, segments: 32 }))
  const plunger = translate([0, 0, -4.6], cylinder({ radius: 2.1, height: 3.4, segments: 24 }))
  // Subtle concave spherical finger dish on top surface
  const dish = translate([0, 0, 14.8], sphere({ radius: 13.0, segments: 28 }))
  return rotateX(-Math.PI / 2, subtract(union(cap, skirt, plunger), dish))
}

/**
 * Exact 80.0 x 80.0 x 2.8 mm (R=8.0 mm) laser-cut blacked-out acrylic reference panel.
 */
export function buildAcrylicPanel() {
  return roundedSlabZ(BOARD.width, BOARD.height, BOARD.borderRadius, CASE.zAcrylicBack, CASE.zAcrylicFront, 24)
}

export function getCaseBounds(geom: any) {
  return measurements.measureBoundingBox(geom)
}

export { rotateY }
