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
const { translate, rotateX, rotateY, rotateZ } = transforms
const { extrudeLinear } = extrusions
const { hull } = hulls

/**
 * Shared enclosure constants (mm). Right-handed: +X right, +Y up, +Z front screen.
 * Thick 5.4 mm rounded-cube body (92 x 92 x 74 mm overall with clip-over front bezel).
 * Stack from the posts forward: main board, baffle grid, acrylic, 0.5 mm foam ring, bezel. Four
 * M2.5x8 cap screws hold both PCBs to the posts; their heads sit in holes in the acrylic, hidden
 * by the bezel. The rear cover carries an open cable bay, so a USB-C plug reaches J1 directly.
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
  zCollar: 5.75, // body collar end = inside face of the bezel
  zAcrylicFront: 5.45, // 0.3 mm behind the bezel, filled by a compressed 0.5 mm foam ring
  zAcrylicBack: 2.65, // rests on the baffle grid
  zPostTop: -0.55, // main-board back face
  clipCollarW: 86.4,
  clipCollarH: 86.4,
  clipCollarR: 9.0,
  bezelBoreW: 86.7,
  bezelBoreH: 86.7,
  bezelBoreR: 9.15,
  crtCenterY: 1.5,
  crtInnerW: 65.0,
  crtInnerH: 65.0,
  crtInnerR: 9.5, // hides the top two screw heads, still clears the corner LEDs
  crtOuterW: 69.2,
  crtOuterH: 69.2,
  crtOuterR: 11.2,
  screenRecessW: 80.8,
  screenRecessH: 80.8,
  screenRecessR: 8.4,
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
  postR: 3.1,
  insertR: 1.8, // M2.5 x 4 mm heat-set insert
  screwHeadHoleD: 5.2, // acrylic clearance for an M2.5 cap screw head (4.5 mm)
} as const

/** Rear cable bay: inner opening, open to the back, with its floor just short of J1's mouth. */
export const USB_BAY = {
  xHalf: 26.4, // outer wall at ±28.4 -> 1.00 mm gap to bottom corner posts (±29.4)
  yMin: -37.6, // outer wall at -39.6 -> 1.00 mm gap to lower cavity floor (-40.6)
  yMax: -11.5,
  wall: 2,
  zFloorBack: -9.6, // J1's mouth is at -10.55, so the plug seats before touching the floor
  zFloorFront: -7.6,
  connectorW: 10.4,
  connectorH: 6.0,
  pinholeR: 0.8,
  guideZFront: -3.1, // stops 0.55 mm short of the 2.0 mm tall RST/BOOT switches (-2.55)
  guideOuterR: 2.0,
} as const

/**
 * Top button stack, as heights on +Y (mm), sized for a Cherry MX Green switch
 * (80 cN clicky, 4.0 mm travel, built-in steel return spring).
 * Cherry's MX datasheet puts the stem shoulder 11.6 mm and the stem top 15.2 mm above the PCB, so
 * y_pcb_top = 23.80 -> 1.5 mm MX switch plate at [27.3, 28.8] -> '+' cross-stem [35.4, 39.0].
 * The datasheet gives no housing height, so the cap clears it as if it reached the shoulder.
 */
export const TOP_BUTTON = {
  capTop: 47.0, // 1.0 mm proud of the case (+46.0) at rest
  skirtTop: 40.25, // 0.35 mm below the ceiling (+40.6) at rest, captive against pull-out
  skirtBottom: 39.25, // rim only; it passes outside the MX upper housing
  recessR: 7.6, // underside recess over the MX upper housing
  recessTop: 39.8, // 0.34 mm above the housing (+35.4 at most) at the full 4.06 mm stroke
  stemPostR: 2.7, // Ø5.40 mm post enters the MX housing's 5.80 x 7.32 mm top aperture
  stemPostBottom: 35.6, // 0.20 mm above the MX sliding stem shoulder (+35.4)
  stemSlotTop: 39.0, // 3.40 mm deep cruciform '+' socket; its roof rests on the MX stem top
  stemCrossSpan: 4.2, // for the nominal 4.10 mm MX cross; grip depends on the printer, test first
  stemCrossThick: 1.3, // for the nominal 1.17 mm MX cross; grip depends on the printer, test first
  bracketTop: 28.8, // +5.0 mm above button-board top (top surface of 1.5 mm MX plate)
  plateBottom: 27.3, // +3.5 mm above button-board top (underside of 1.5 mm MX plate)
  bracketBottom: 23.8, // button-board top face
  bracketHalfX: 25.0, // 50 mm wide rounded bar (clears ±29.4 corner posts by 4.4 mm)
  bracketHalfZ: 12.0, // 24 mm deep rounded bar, flush with the button-board edges
  pocketHalfZ: 9.0, // clip room under the plate, leaving 3 mm full-height rails front and back
  bracketR: 4.0,
  mxPlateCut: 14.0, // standard 14.0 x 14.0 mm Cherry MX snap-in plate cutout
  roofScrewX: 20.5,
  roofBossR: 3.6,
} as const

function roundedSlabZ(w: number, h: number, r: number, z0: number, z1: number, segments = 32) {
  const safeR = Math.max(0.5, Math.min(r, w / 2 - 0.1, h / 2 - 0.1))
  const shape = roundedRectangle({ size: [w, h], roundRadius: safeR, segments })
  return translate([0, 0, z0], extrudeLinear({ height: z1 - z0 }, shape))
}

/** Cylinder along Y between y0 and y1. */
function cylY(x: number, z: number, y0: number, y1: number, radius: number) {
  return translate([x, (y0 + y1) / 2, z], rotateX(Math.PI / 2, cylinder({ radius, height: y1 - y0, segments: 32 })))
}

/** Rounded box between two corners, rounded in the XY plane. */
function slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, r: number) {
  return translate([(x0 + x1) / 2, (y0 + y1) / 2, 0], roundedSlabZ(x1 - x0, y1 - y0, r, z0, z1, 24))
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
    CASE.zCollar,
    32
  )

  let body = union(outerShell, clipCollar)

  // Internal hollow cavity (81.2 x 81.2 mm, R=8.4) leaving thick 5.4 mm side walls
  const cavity = roundedSlabZ(
    CASE.cavityW,
    CASE.cavityH,
    CASE.cavityR,
    CASE.zBack + CASE.rearCoverT,
    CASE.zAcrylicBack + 0.05,
    32
  )

  // Recessed front acrylic seat pocket (80.8 x 80.8 mm, R=8.4, z in [2.65, 5.75])
  const acrylicPocket = roundedSlabZ(
    CASE.screenRecessW,
    CASE.screenRecessH,
    CASE.screenRecessR,
    CASE.zAcrylicBack,
    CASE.zCollar + 0.75,
    32
  )

  // Rear cover rabbet step (81.6 x 81.6 mm, R=8.4, 2.6 mm deep)
  const rearRabbet = roundedSlabZ(
    CASE.rearRabbetW,
    CASE.rearRabbetH,
    CASE.rearRabbetR,
    CASE.zBack - 1.0,
    CASE.zBack + CASE.rearRabbetDepth,
    32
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

  // 4x corner posts aligned with MOUNTING_HOLES, each webbed into its corner wall along its
  // full length, with a blind M2.5 insert pocket at both ends (PCBs in front, cover behind)
  const bosses: any[] = []
  const bossPilots: any[] = []
  const bossZ0 = CASE.zBack + CASE.rearRabbetDepth
  const bossZ1 = CASE.zPostTop
  const pocket = 8
  for (const mh of MOUNTING_HOLES) {
    const zMid = (bossZ0 + bossZ1) / 2
    const h = bossZ1 - bossZ0
    bosses.push(translate([mh.x, mh.y, zMid], cylinder({ radius: CASE.postR, height: h, segments: 24 })))
    const webL = 9.5
    bosses.push(
      translate(
        [mh.x, mh.y, zMid],
        rotateZ(Math.atan2(mh.y, mh.x), cuboid({ size: [webL, 4, h], center: [webL / 2, 0, 0] }))
      )
    )
    for (const z of [bossZ0 + pocket / 2 - 0.5, bossZ1 - pocket / 2 + 0.5]) {
      bossPilots.push(
        translate([mh.x, mh.y, z], cylinder({ radius: CASE.insertR, height: pocket + 1, segments: 24 }))
      )
    }
  }

  // 2x ceiling bosses for the MX switch bracket, outside the cap's path
  const roofY = CASE.cavityH / 2
  for (const x of [-TOP_BUTTON.roofScrewX, TOP_BUTTON.roofScrewX]) {
    bosses.push(cylY(x, CASE.topBtnZ, TOP_BUTTON.bracketTop, roofY + 0.5, TOP_BUTTON.roofBossR))
    bossPilots.push(cylY(x, CASE.topBtnZ, TOP_BUTTON.bracketTop - 0.1, TOP_BUTTON.bracketTop + 6.0, CASE.insertR))
  }

  body = subtract(union(body, ...bosses), ...bossPilots)
  return body
}

/**
 * Separate clip-over front bezel panel (92 x 92 x 4.8 mm) that snaps onto the body's
 * 86.4 mm collar and holds the 80 x 80 mm front acrylic against the baffle through a foam ring.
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
    CASE.zCollar,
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
 * Flush rear cover plate (81.2 x 81.2 x 2.5 mm, R=8.2 mm) fitting into rear rabbet,
 * with an open cable bay reaching forward to J1 and the RST/BOOT switches.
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

  const bay = USB_BAY
  const guideZ0 = bay.zFloorFront - 0.5
  const guideH = bay.guideZFront - guideZ0
  const guideBosses = [SERVICE_SWITCHES.RST, SERVICE_SWITCHES.BOOT].map((sw) =>
    translate(
      [sw.x, sw.y, (guideZ0 + bay.guideZFront) / 2],
      cylinder({ radius: bay.guideOuterR, height: guideH, segments: 24 })
    )
  )
  rear = union(
    rear,
    slab(
      -bay.xHalf - bay.wall, bay.xHalf + bay.wall, bay.yMin - bay.wall, bay.yMax + bay.wall,
      CASE.zBack + 1, bay.zFloorFront, 4
    ),
    ...guideBosses
  )
  cuts.push(slab(-bay.xHalf, bay.xHalf, bay.yMin, bay.yMax, CASE.zBack - 1, bay.zFloorBack, 1.8))
  cuts.push(
    translate(
      [USBC_PLACEMENT.x, USBC_PLACEMENT.y, 0],
      roundedSlabZ(bay.connectorW, bay.connectorH, 1.5, bay.zFloorBack - 1, bay.zFloorFront + 1, 16)
    )
  )

  // 2x paperclip pinholes + continuous guide barrels in the bay floor over SW_RST & SW_BOOT
  const pinZ0 = bay.zFloorBack - 0.5
  const pinZ1 = bay.guideZFront + 0.5
  for (const sw of [SERVICE_SWITCHES.RST, SERVICE_SWITCHES.BOOT]) {
    cuts.push(
      translate(
        [sw.x, sw.y, (pinZ0 + pinZ1) / 2],
        cylinder({ radius: bay.pinholeR, height: pinZ1 - pinZ0, segments: 16 })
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
 * Sculpted top-plane keycap (Ø17.2 mm, concave dish, captive Ø19.2 mm skirt, Ø5.4 mm MX post
 * with cruciform '+' cross-stem socket), in its assembled position. Goes in from inside the case
 * and pushes directly onto the Cherry MX Green switch's cross-stem (4 mm travel).
 */
export function buildTopButtonCap() {
  const b = TOP_BUTTON
  const z = CASE.topBtnZ
  const cap = cylY(0, z, b.skirtBottom, b.capTop, CASE.topBtnCapD / 2)
  const skirt = cylY(0, z, b.skirtBottom, b.skirtTop, CASE.topBtnSkirtD / 2)
  const recess = cylY(0, z, b.skirtBottom - 0.5, b.recessTop, b.recessR)
  const post = cylY(0, z, b.stemPostBottom, b.recessTop + 0.5, b.stemPostR)
  // Subtle concave spherical finger dish on top surface
  const dish = translate([0, b.capTop + 12.4, z], sphere({ radius: 13.0, segments: 28 }))
  // Cruciform '+' press-fit socket for the standard 4.10 x 1.17 mm Cherry MX stem
  const slotY0 = b.stemPostBottom - 0.1
  const slotY1 = b.stemSlotTop
  const slotH = slotY1 - slotY0
  const slotYMid = (slotY0 + slotY1) / 2
  const slotX = cuboid({ size: [b.stemCrossSpan, slotH, b.stemCrossThick], center: [0, slotYMid, z] })
  const slotZ = cuboid({ size: [b.stemCrossThick, slotH, b.stemCrossSpan], center: [0, slotYMid, z] })
  return subtract(union(subtract(union(cap, skirt), recess), post), dish, slotX, slotZ)
}

/**
 * Rounded-corner switch-plate bracket (50 x 5 x 24 mm, R=4 mm) with an integral 14 x 14 x 1.5 mm
 * Cherry MX snap-in cutout, underside pocket for the switch clips between two full-height rails, two M2.5x8
 * counterbored holes into the ceiling bosses (±20.5 mm), and two M2.5x4 brass insert pockets
 * (±12.0 mm) holding the 32 x 24 mm button-board underneath.
 */
export function buildButtonBracket() {
  const b = TOP_BUTTON
  const z = CASE.topBtnZ
  const shape = roundedRectangle({
    size: [2 * b.bracketHalfX, 2 * b.bracketHalfZ],
    roundRadius: b.bracketR,
    segments: 24,
  })
  const bar = translate(
    [0, b.bracketBottom, z],
    rotateX(-Math.PI / 2, extrudeLinear({ height: b.bracketTop - b.bracketBottom }, shape))
  )
  const y0 = b.bracketBottom - 1
  const y1 = b.bracketTop + 1
  const cuts: any[] = [
    // Underside pocket leaving the 1.5 mm MX plate deck [27.3, 28.8], ±12 mm pillars and side rails
    cuboid({
      size: [17.2, b.plateBottom - (b.bracketBottom - 0.5), 2 * b.pocketHalfZ],
      center: [0, (b.plateBottom + (b.bracketBottom - 0.5)) / 2, z],
    }),
    // Standard 14.0 x 14.0 mm Cherry MX snap-in square cutout through the 1.5 mm plate deck
    cuboid({
      size: [b.mxPlateCut, b.bracketTop - b.plateBottom + 1.0, b.mxPlateCut],
      center: [0, (b.plateBottom + b.bracketTop) / 2, z],
    }),
  ]
  for (const mh of BUTTON_BOARD.mountingHoles) cuts.push(cylY(mh.x, z, y0, y1, CASE.insertR))
  for (const x of [-b.roofScrewX, b.roofScrewX]) {
    cuts.push(cylY(x, z, y0, y1, 1.45), cylY(x, z, y0, b.bracketBottom + 2.2, 2.6))
  }
  return subtract(bar, ...cuts)
}

/**
 * Exact 80.0 x 80.0 x 2.8 mm (R=8.0 mm) laser-cut blacked-out acrylic reference panel,
 * with four Ø5.2 mm corner holes for the PCB screw heads (hidden behind the bezel).
 */
export function buildAcrylicPanel() {
  const panel = roundedSlabZ(BOARD.width, BOARD.height, BOARD.borderRadius, CASE.zAcrylicBack, CASE.zAcrylicFront, 32)
  const holes = MOUNTING_HOLES.map((mh) =>
    translate([mh.x, mh.y, 4], cylinder({ radius: CASE.screwHeadHoleD / 2, height: 6, segments: 32 }))
  )
  return subtract(panel, ...holes)
}

export function getCaseBounds(geom: any) {
  return measurements.measureBoundingBox(geom)
}

export { rotateY }
