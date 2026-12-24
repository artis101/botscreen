import {
  BACKPLATE_USBC_CUTOUT,
  BOARD,
  MOUNTING_HOLES,
  ROUNDED_BOARD_OUTLINE,
  SERVICE_SWITCHES,
} from "../shared/geometry"

/**
 * Botscreen CRT-16 Backplate (80 x 80 mm, R=8 mm, 2-layer, 1.6 mm matte-black).
 * Component-less protective rear enclosure PCB forming the 3-PCB sandwich.
 * Exposes USB-C cable clearance and two recessed paperclip pinholes (RST/BOOT)
 * so only the single top-edge tactile button is exposed on the device.
 */
export const Backplate = () => (
  <board
    width={`${BOARD.width}mm`}
    height={`${BOARD.height}mm`}
    outline={ROUNDED_BOARD_OUTLINE as any}
    thickness={`${BOARD.thickness}mm`}
    layers={2}
    routingDisabled
  >
    {/* Four symmetrical M2.5 mounting holes matching main-board & baffle-grid */}
    {MOUNTING_HOLES.map((mh) => (
      <hole
        key={mh.name}
        pcbX={`${mh.x}mm`}
        pcbY={`${mh.y}mm`}
        diameter={`${mh.drillDiameter}mm`}
      />
    ))}

    {/* USB-C cable clearance window */}
    <cutout
      shape="rect"
      pcbX={`${BACKPLATE_USBC_CUTOUT.x}mm`}
      pcbY={`${BACKPLATE_USBC_CUTOUT.y}mm`}
      width={`${BACKPLATE_USBC_CUTOUT.width}mm`}
      height={`${BACKPLATE_USBC_CUTOUT.height}mm`}
    />

    {/* Recessed paperclip pinholes directly over SW_RST & SW_BOOT */}
    <hole
      pcbX={`${SERVICE_SWITCHES.RST.x}mm`}
      pcbY={`${SERVICE_SWITCHES.RST.y}mm`}
      diameter={`${SERVICE_SWITCHES.RST.pinholeDiameter}mm`}
    />
    <hole
      pcbX={`${SERVICE_SWITCHES.BOOT.x}mm`}
      pcbY={`${SERVICE_SWITCHES.BOOT.y}mm`}
      diameter={`${SERVICE_SWITCHES.BOOT.pinholeDiameter}mm`}
    />

    {/* Retro early-2000s spec badge silkscreen on outer back face */}
    <silkscreentext
      text="BOTSCREEN CRT-16"
      pcbX={0}
      pcbY={12}
      fontSize="3.2mm"
      layer="bottom"
    />
    <silkscreentext
      text="16x16 AMBER 590nm · DEAD-FRONT DISPLAY"
      pcbX={0}
      pcbY={5.5}
      fontSize="1.6mm"
      layer="bottom"
    />
    <silkscreentext
      text="5V USB-C · ESP32-C3 · I2C 0x74 / 0x77"
      pcbX={0}
      pcbY={0.5}
      fontSize="1.4mm"
      layer="bottom"
    />
    <silkscreentext
      text="MODEL BS-16R · REV 2.0"
      pcbX={0}
      pcbY={-6}
      fontSize="1.3mm"
      layer="bottom"
    />
    <silkscreentext
      text="RST"
      pcbX={SERVICE_SWITCHES.RST.x}
      pcbY={SERVICE_SWITCHES.RST.y - 3.0}
      fontSize="1.3mm"
      layer="bottom"
    />
    <silkscreentext
      text="BOOT"
      pcbX={SERVICE_SWITCHES.BOOT.x}
      pcbY={SERVICE_SWITCHES.BOOT.y + 3.0}
      fontSize="1.3mm"
      layer="bottom"
    />
    <silkscreentext
      text="USB-C 5V"
      pcbX={0}
      pcbY={-29.2}
      fontSize="1.2mm"
      layer="bottom"
    />
  </board>
)

export default Backplate
