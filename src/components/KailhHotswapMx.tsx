import type { ChipProps } from "tscircuit"

export const KAILH_MX_HOTSWAP_PIN_LABELS = {
  pin1: ["A"],
  pin2: ["B"],
} as const

export const KailhHotswapMx = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="CPG151101S11-16"
    supplierPartNumbers={{ jlcpcb: ["C41430893"] }}
    pinLabels={KAILH_MX_HOTSWAP_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-6.7249mm" pcbY="1.27mm" width="2.5mm" height="2.55mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="6.7249mm" pcbY="-1.27mm" width="2.5mm" height="2.55mm" shape="rect" />
        <hole pcbX="-3.175mm" pcbY="1.27mm" diameter="3mm" />
        <hole pcbX="3.175mm" pcbY="-1.27mm" diameter="3mm" />
        <silkscreenpath
          route={[
            { x: -4.0, y: 3.15 },
            { x: 4.0, y: 3.15 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: -8.45, y: 0.5 },
            { x: -8.45, y: 2.0 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: 8.45, y: -2.0 },
            { x: 8.45, y: -0.5 },
          ]}
          strokeWidth="0.14mm"
        />
      </footprint>
    }
  />
)
