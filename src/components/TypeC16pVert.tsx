import type { ChipProps } from "tscircuit"

export const TYPE_C_16P_VERT_PIN_LABELS = {
  pin1: ["GND_B12"],
  pin2: ["VBUS_B9"],
  pin3: ["SBU2"],
  pin4: ["DN2"],
  pin5: ["DP2"],
  pin6: ["CC2"],
  pin7: ["VBUS_B4"],
  pin8: ["GND_B1"],
  pin9: ["GND_A1"],
  pin10: ["VBUS_A4"],
  pin11: ["CC1"],
  pin12: ["DP1"],
  pin13: ["DN1"],
  pin14: ["SBU1"],
  pin15: ["VBUS_A9"],
  pin16: ["GND_A12"],
  pin17: ["EH1"],
  pin18: ["EH2"],
  pin19: ["EH3"],
  pin20: ["EH4"],
} as const

export const TYPE_C_16P_VERT_SHIELD_PEGS = [
  {
    "label": "EH1",
    "x": -2.4,
    "y": -2.15,
    "w": 1.35,
    "h": 1.1
  },
  {
    "label": "EH2",
    "x": 2.4,
    "y": -2.15,
    "w": 1.35,
    "h": 1.1
  },
  {
    "label": "EH3",
    "x": -2.4,
    "y": 2.15,
    "w": 1.35,
    "h": 1.1
  },
  {
    "label": "EH4",
    "x": 2.4,
    "y": 2.15,
    "w": 1.35,
    "h": 1.1
  }
] as const

export const TypeC16pVert = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TYPE-C 16PLT-H10.0"
    supplierPartNumbers={{ jlcpcb: ["C3151749"] }}
    pinLabels={TYPE_C_16P_VERT_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-2.7501mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="-1.2499mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="-0.7501mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-0.2499mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="0.2499mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin6"]} pcbX="0.7501mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin7"]} pcbX="1.2499mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin8"]} pcbX="2.7501mm" pcbY="-0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin9"]} pcbX="-2.7501mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin10"]} pcbX="-1.2499mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin11"]} pcbX="-0.7501mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin12"]} pcbX="-0.2499mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin13"]} pcbX="0.2499mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin14"]} pcbX="0.7501mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin15"]} pcbX="1.2499mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <smtpad portHints={["pin16"]} pcbX="2.7501mm" pcbY="0.8mm" width="0.3mm" height="0.87mm" shape="rect" />
        <platedhole portHints={["pin17"]} pcbX="-2.4mm" pcbY="-2.15mm" shape="pill" holeWidth="0.85mm" holeHeight="0.6mm" outerWidth="1.35mm" outerHeight="1.1mm" />
        <platedhole portHints={["pin18"]} pcbX="2.4mm" pcbY="-2.15mm" shape="pill" holeWidth="0.85mm" holeHeight="0.6mm" outerWidth="1.35mm" outerHeight="1.1mm" />
        <platedhole portHints={["pin19"]} pcbX="-2.4mm" pcbY="2.15mm" shape="pill" holeWidth="0.85mm" holeHeight="0.6mm" outerWidth="1.35mm" outerHeight="1.1mm" />
        <platedhole portHints={["pin20"]} pcbX="2.4mm" pcbY="2.15mm" shape="pill" holeWidth="0.85mm" holeHeight="0.6mm" outerWidth="1.35mm" outerHeight="1.1mm" />
        <hole pcbX="3.7501mm" pcbY="-0.0001mm" diameter="0.65mm" />
        <hole pcbX="-3.7501mm" pcbY="-0.0001mm" diameter="0.65mm" />
        <silkscreenpath
          route={[
            { x: -4.55, y: -2.0 },
            { x: -4.55, y: 2.0 },
          ]}
          strokeWidth="0.14mm"
        />
        <silkscreenpath
          route={[
            { x: 4.55, y: -2.0 },
            { x: 4.55, y: 2.0 },
          ]}
          strokeWidth="0.14mm"
        />
      </footprint>
    }
  />
)
