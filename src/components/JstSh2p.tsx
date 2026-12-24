import type { ChipProps } from "tscircuit"

export const JST_SH_2P_PIN_LABELS = {
  pin1: ["SIG"],
  pin2: ["GND"],
  pin3: ["SHIELD1"],
  pin4: ["SHIELD2"],
} as const

export const JstSh2p = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="ZX-SH1.0-2PWT"
    supplierPartNumbers={{ jlcpcb: ["C7430444"] }}
    pinLabels={JST_SH_2P_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.5001mm" pcbY="1.8mm" width="0.8mm" height="1.6mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="0.4999mm" pcbY="1.8mm" width="0.8mm" height="1.6mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="1.65mm" pcbY="-1.8mm" width="1mm" height="2.3mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-1.65mm" pcbY="-1.8mm" width="1mm" height="2.3mm" shape="rect" />
        <silkscreenpath
          route={[
            { x: -2.35, y: -0.3 },
            { x: -2.35, y: 0.9 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: 2.35, y: -0.3 },
            { x: 2.35, y: 0.9 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={-1.55} pcbY={2.05} radius={0.18} />
      </footprint>
    }
  />
)
