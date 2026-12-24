import type { ChipProps } from "tscircuit"

export const USBLC6_2SC6_PIN_LABELS = {
  pin1: ["IO1_A"],
  pin2: ["GND"],
  pin3: ["IO2_A"],
  pin4: ["IO2_B"],
  pin5: ["VBUS"],
  pin6: ["IO1_B"],
} as const

export const Usblc62sc6 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="USBLC6-2SC6"
    supplierPartNumbers={{ jlcpcb: ["C7519"] }}
    pinLabels={USBLC6_2SC6_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.95mm" pcbY="-1.1491mm" width="0.532mm" height="1.072mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="0mm" pcbY="-1.1491mm" width="0.532mm" height="1.072mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="0.95mm" pcbY="-1.1491mm" width="0.532mm" height="1.072mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="0.95mm" pcbY="1.1491mm" width="0.532mm" height="1.072mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="0mm" pcbY="1.1491mm" width="0.532mm" height="1.072mm" shape="rect" />
        <smtpad portHints={["pin6"]} pcbX="-0.95mm" pcbY="1.1491mm" width="0.532mm" height="1.072mm" shape="rect" />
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
