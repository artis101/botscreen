import type { ChipProps } from "tscircuit"

export const SY6280AAC_PIN_LABELS = {
  pin1: ["OUT"],
  pin2: ["GND"],
  pin3: ["ISET"],
  pin4: ["EN"],
  pin5: ["IN"],
} as const

export const Sy6280aac = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="SY6280AAC"
    supplierPartNumbers={{ jlcpcb: ["C55136"] }}
    pinLabels={SY6280AAC_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.95mm" pcbY="-1.1537mm" width="0.49mm" height="1.157mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="0mm" pcbY="-1.1537mm" width="0.49mm" height="1.157mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="0.95mm" pcbY="-1.1537mm" width="0.49mm" height="1.157mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="0.95mm" pcbY="1.1537mm" width="0.49mm" height="1.175mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="-0.95mm" pcbY="1.1537mm" width="0.49mm" height="1.175mm" shape="rect" />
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
