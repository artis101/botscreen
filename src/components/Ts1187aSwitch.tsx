import type { ChipProps } from "tscircuit"

export const TS1187A_PIN_LABELS = {
  pin1: ["A1"],
  pin2: ["A2"],
  pin3: ["B1"],
  pin4: ["B2"],
} as const

export const Ts1187aSwitch = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TS-1187A-B-A-B"
    supplierPartNumbers={{ jlcpcb: ["C318884"] }}
    pinLabels={TS1187A_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-3mm" pcbY="1.8499mm" width="1mm" height="0.75mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="3mm" pcbY="1.8499mm" width="1mm" height="0.75mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="-3mm" pcbY="-1.8499mm" width="1mm" height="0.75mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="3mm" pcbY="-1.8499mm" width="1mm" height="0.75mm" shape="rect" />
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
