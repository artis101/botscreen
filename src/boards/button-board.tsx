import { JstSh2p } from "../components/JstSh2p"
import { Ts1187aSwitch } from "../components/Ts1187aSwitch"
import { BUTTON_BOARD, DESIGN_RULES } from "../shared/geometry"

/**
 * Horizontal top-plane button PCB (24 x 24 x 1.6 mm, R=4 mm, 2-layer matte-black).
 * Mounted flat beneath the center of the rounded cube's TOP plane (+Y) so the
 * single tactile button faces straight UP rather than protruding from the screen edge.
 * Connects to main-board.J_BTN via a 2-pin JST-SH 1.0 mm jumper cable.
 */
export const ButtonBoard = () => (
  <board
    width={`${BUTTON_BOARD.width}mm`}
    height={`${BUTTON_BOARD.height}mm`}
    borderRadius={`${BUTTON_BOARD.borderRadius}mm`}
    thickness={`${BUTTON_BOARD.thickness}mm`}
    layers={2}
    defaultTraceWidth={`${DESIGN_RULES.powerTraceWidth}mm`}
    minTraceWidth={`${DESIGN_RULES.minTraceWidth}mm`}
    minViaHoleDiameter={`${DESIGN_RULES.viaHoleDiameter}mm`}
    minViaPadDiameter={`${DESIGN_RULES.viaOuterDiameter}mm`}
    defaultViaTenting="both_sides"
    routeRemaining={true}
  >
    {/* Two M2.5 mounting holes */}
    {BUTTON_BOARD.mountingHoles.map((mh) => (
      <hole
        key={mh.name}
        pcbX={`${mh.x}mm`}
        pcbY={`${mh.y}mm`}
        diameter={`${mh.drillDiameter}mm`}
      />
    ))}

    <net name="NET_BTN" />
    <net name="GND" />

    {/* Vertical tactile switch facing straight UP (+Y of the cube) */}
    <Ts1187aSwitch
      name="SW_ACT"
      layer="top"
      pcbX={0}
      pcbY={0}
      connections={{
        A1: "net.NET_BTN",
        B1: "net.GND",
      }}
    />

    {/* 2-pin JST-SH jumper header underneath */}
    <JstSh2p
      name="J_BTN"
      layer="bottom"
      pcbX={0}
      pcbY={-6.8}
      connections={{
        SIG: "net.NET_BTN",
        GND: "net.GND",
        SHIELD1: "net.GND",
        SHIELD2: "net.GND",
      }}
    />

    <silkscreentext text="BOTSCREEN TOP BTN" pcbX={0} pcbY={7.5} fontSize="1.1mm" layer="bottom" />
    <silkscreentext text="PIN1:BTN  PIN2:GND" pcbX={0} pcbY={-10.2} fontSize="0.9mm" layer="bottom" />
  </board>
)

export default ButtonBoard
