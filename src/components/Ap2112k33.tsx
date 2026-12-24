import type { ChipProps } from "tscircuit"

export const AP2112K_PIN_LABELS = {
  pin1: ["VIN"],
  pin2: ["GND"],
  pin3: ["EN"],
  pin4: ["NC"],
  pin5: ["VOUT"],
} as const

export const Ap2112k33 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="AP2112K-3.3TRG1"
    supplierPartNumbers={{ jlcpcb: ["C23380830"] }}
    pinLabels={AP2112K_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="1.1mm" pcbY="-0.9498mm" width="1mm" height="0.6mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="1.1mm" pcbY="-0.0001mm" width="1mm" height="0.6mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="1.1mm" pcbY="0.9498mm" width="1mm" height="0.6mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-1.1002mm" pcbY="0.9501mm" width="1mm" height="0.6mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="-1.1002mm" pcbY="-0.9501mm" width="1mm" height="0.6mm" shape="rect" />
        <silkscreenpath
          route={[
            { x: -0.4, y: -1.65 },
            { x: 0.4, y: -1.65 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: -0.4, y: 1.65 },
            { x: 0.4, y: 1.65 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={1.1} pcbY={-1.85} radius={0.18} />
      </footprint>
    }
  />
)
