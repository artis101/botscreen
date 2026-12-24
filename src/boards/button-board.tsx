import { JstSh2p } from "../components/JstSh2p"
import { KailhHotswapMx } from "../components/KailhHotswapMx"
import { BUTTON_BOARD, DESIGN_RULES, ROUNDED_BUTTON_BOARD_OUTLINE } from "../shared/geometry"

/**
 * Horizontal top-plane button PCB (32 x 24 x 1.6 mm, R=4 mm, 2-layer matte-black).
 * Mounted flat beneath the cube's top plane (+Y) under a 14 x 14 x 1.5 mm MX switch
 * plate in botscreen-button-bracket.stl. A single Cherry MX Green switch plugs down
 * into the bottom-mounted Kailh CPG151101S11-16 (C41430893) hot-swap socket.
 * Connects to main-board.J_BTN via a 2-pin JST-SH 1.0 mm jumper cable.
 */
export const ButtonBoard = () => (
  <board
    width={`${BUTTON_BOARD.width}mm`}
    height={`${BUTTON_BOARD.height}mm`}
    outline={ROUNDED_BUTTON_BOARD_OUTLINE as any}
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

    {/* Cherry MX 5-pin center post + plastic stabilizing leg holes */}
    {BUTTON_BOARD.mxSwitchHoles.map((h) => (
      <hole
        key={h.name}
        pcbX={`${h.x}mm`}
        pcbY={`${h.y}mm`}
        diameter={`${h.diameter}mm`}
      />
    ))}

    <net name="NET_BTN" />
    <net name="GND" />

    {/* Bottom-mounted Kailh MX hot-swap socket (boardX = pcbX - localX -> holes at (+2.54,+5.08) and (-3.81,+2.54)) */}
    <KailhHotswapMx
      name="HS_SW1"
      layer="bottom"
      pcbX={-0.635}
      pcbY={3.81}
      pcbRotation={0}
      connections={{
        A: "net.NET_BTN",
        B: "net.GND",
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
      }}
    />

    {/* Top-side 14 x 14 mm guide outline showing where the Cherry MX switch plugs in */}
    <silkscreenpath
      layer="top"
      route={[
        { x: -7.0, y: -7.0 },
        { x: 7.0, y: -7.0 },
        { x: 7.0, y: 7.0 },
        { x: -7.0, y: 7.0 },
        { x: -7.0, y: -7.0 },
      ]}
      strokeWidth="0.14mm"
    />

    <silkscreentext text="BOTSCREEN MX BTN" pcbX={0} pcbY={9.6} fontSize="1.0mm" layer="bottom" />
    <silkscreentext text="PIN1:BTN  PIN2:GND" pcbX={0} pcbY={8.0} fontSize="0.85mm" layer="bottom" />
  </board>
)

export default ButtonBoard
