import {
  BAFFLE_CUTOUT,
  BOARD,
  LED_MATRIX,
  MOUNTING_HOLES,
  ROUNDED_BOARD_OUTLINE,
  USBC_PLACEMENT,
  USBC_SHIELD_RELIEFS,
} from "../shared/geometry"

/**
 * Botscreen CRT-16 Baffle Grid (80 x 80 mm, R=8 mm, 2-layer, 1.6 mm matte-black).
 * Component-less FR4 light-isolation grid aligned 1:1 with main-board's 256 LEDs.
 * Top bezel is 100% solid (button now sits on the cube's top plane via button-board).
 */
export const BaffleGrid = () => (
  <board
    width={`${BOARD.width}mm`}
    height={`${BOARD.height}mm`}
    outline={ROUNDED_BOARD_OUTLINE as any}
    thickness={`${BOARD.thickness}mm`}
    layers={2}
    routingDisabled
  >
    {/* Four symmetrical M2.5 mounting holes matching main-board 1:1 */}
    {MOUNTING_HOLES.map((mh) => (
      <hole
        key={mh.name}
        pcbX={`${mh.x}mm`}
        pcbY={`${mh.y}mm`}
        diameter={`${mh.drillDiameter}mm`}
      />
    ))}

    {/* 256 milled pixel cutouts aligned 1:1 with main-board LED_MATRIX */}
    {LED_MATRIX.map((led) => (
      <cutout
        key={led.name}
        shape="rect"
        pcbX={`${led.x}mm`}
        pcbY={`${led.y}mm`}
        width={`${BAFFLE_CUTOUT.width}mm`}
        height={`${BAFFLE_CUTOUT.height}mm`}
      />
    ))}

    {/* Relief cutouts for vertical rear-facing USB-C shield pegs + Ø1.0 mm plastic locating peg clearances */}
    {USBC_SHIELD_RELIEFS.map((r) => (
      <cutout
        key={r.name}
        shape="rect"
        pcbX={`${r.x}mm`}
        pcbY={`${r.y}mm`}
        width={`${r.width}mm`}
        height={`${r.height}mm`}
      />
    ))}
    {[-3.75, 3.75].map((dx) => (
      <hole
        key={`J1_peg_${dx}`}
        pcbX={`${USBC_PLACEMENT.x + dx}mm`}
        pcbY={`${USBC_PLACEMENT.y}mm`}
        diameter="1.0mm"
      />
    ))}

    {/* Bottom-only silkscreen (front face stays 100% blank matte black) */}
    <silkscreentext
      text="BOTSCREEN CRT-16 BAFFLE v2.1"
      pcbX={0}
      pcbY={34.2}
      fontSize="1.5mm"
      layer="bottom"
    />
  </board>
)

export default BaffleGrid
