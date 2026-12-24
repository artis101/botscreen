import type { ChipProps } from "tscircuit"

export const TS24CA_PIN_LABELS = {
  pin1: ["A"],
  pin2: ["B"],
  pin3: ["GND1"],
  pin4: ["GND2"],
} as const

export const Ts24caSwitch = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TS24CA"
    supplierPartNumbers={{ jlcpcb: ["C393942"] }}
    pinLabels={TS24CA_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.7mm" pcbY="-0.975mm" width="0.6mm" height="1.2mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="1.7mm" pcbY="-0.975mm" width="0.6mm" height="1.2mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="2.125mm" pcbY="0.975mm" width="1.05mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-2.125mm" pcbY="0.975mm" width="1.05mm" height="1.3mm" shape="rect" />
        <hole pcbX="0.8499mm" pcbY="0.325mm" diameter="0.7mm" />
        <hole pcbX="-0.8501mm" pcbY="0.325mm" diameter="0.7mm" />
        <silkscreenpath
          route={[
            { x: -2.28, y: -1.07 },
            { x: 2.28, y: -1.07 },
            { x: 2.28, y: 1.5 },
            { x: -2.28, y: 1.5 },
            { x: -2.28, y: -1.07 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreenpath
          route={[
            { x: -1.1, y: 1.5 },
            { x: -1.1, y: 2.43 },
            { x: 1.1, y: 2.43 },
            { x: 1.1, y: 1.5 },
          ]}
          strokeWidth="0.12mm"
        />
      </footprint>
    }
  />
)
