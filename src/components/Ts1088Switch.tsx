import type { ChipProps } from "tscircuit"

export const Ts1088Switch = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TS-1088-AR02016"
    supplierPartNumbers={{ jlcpcb: ["C720477"] }}
    pinLabels={{ pin1: ["A"], pin2: ["B"] }}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-2.1849mm" pcbY="0mm" width="1.23mm" height="1.86mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="2.1849mm" pcbY="0mm" width="1.23mm" height="1.86mm" shape="rect" />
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
