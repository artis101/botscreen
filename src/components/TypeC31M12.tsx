import type { ChipProps } from "tscircuit"

export const TYPE_C_31_M_12_PIN_LABELS = {
  pin1: ["GND1"],
  pin2: ["VBUS1"],
  pin3: ["SBU2"],
  pin4: ["CC1"],
  pin5: ["DN2"],
  pin6: ["DP1"],
  pin7: ["DN1"],
  pin8: ["DP2"],
  pin9: ["SBU1"],
  pin10: ["CC2"],
  pin11: ["VBUS2"],
  pin12: ["GND2"],
  pin13: ["EH1"],
  pin14: ["EH2"],
  pin15: ["EH3"],
  pin16: ["EH4"],
} as const

/**
 * Local coordinates (mm) of the 4 through-hole shield pegs relative to J1 origin.
 * Remember bottom-layer mirroring flips X: boardX = j1X - localX, boardY = j1Y + localY.
 */
export const TYPE_C_31_M_12_SHIELD_PEGS = [
  {
    "label": "EH1",
    "x": 4.3251,
    "y": 1.7057,
    "w": 1.2,
    "h": 2
  },
  {
    "label": "EH2",
    "x": 4.3251,
    "y": -2.4741,
    "w": 1.2,
    "h": 1.8
  },
  {
    "label": "EH3",
    "x": -4.3251,
    "y": -2.4741,
    "w": 1.2,
    "h": 1.8
  },
  {
    "label": "EH4",
    "x": -4.3251,
    "y": 1.7057,
    "w": 1.2,
    "h": 2
  }
] as const

export const TypeC31M12 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="TYPE-C-31-M-12"
    supplierPartNumbers={{ jlcpcb: ["C165948"] }}
    pinLabels={TYPE_C_31_M_12_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-3.1999mm" pcbY="2.4741mm" width="0.6mm" height="1.3002mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="-2.4mm" pcbY="2.4741mm" width="0.6mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="-1.7501mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-1.2499mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="-0.7501mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin6"]} pcbX="-0.2499mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin7"]} pcbX="0.2499mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin8"]} pcbX="0.7501mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin9"]} pcbX="1.2497mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin10"]} pcbX="1.7501mm" pcbY="2.4741mm" width="0.3mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin11"]} pcbX="2.4003mm" pcbY="2.4741mm" width="0.6mm" height="1.3mm" shape="rect" />
        <smtpad portHints={["pin12"]} pcbX="3.2001mm" pcbY="2.4741mm" width="0.6mm" height="1.3mm" shape="rect" />
        <platedhole portHints={["pin13"]} pcbX="4.3251mm" pcbY="1.7057mm" shape="pill" holeWidth="0.8mm" holeHeight="1.5mm" outerWidth="1.2mm" outerHeight="2mm" />
        <platedhole portHints={["pin14"]} pcbX="4.3251mm" pcbY="-2.4741mm" shape="pill" holeWidth="0.8mm" holeHeight="1.2mm" outerWidth="1.2mm" outerHeight="1.8mm" />
        <platedhole portHints={["pin15"]} pcbX="-4.3251mm" pcbY="-2.4741mm" shape="pill" holeWidth="0.8mm" holeHeight="1.2mm" outerWidth="1.2mm" outerHeight="1.8mm" />
        <platedhole portHints={["pin16"]} pcbX="-4.3251mm" pcbY="1.7057mm" shape="pill" holeWidth="0.8mm" holeHeight="1.5mm" outerWidth="1.2mm" outerHeight="2mm" />
        <hole pcbX="-2.8999mm" pcbY="1.2056mm" diameter="0.6mm" />
        <hole pcbX="2.8999mm" pcbY="1.2056mm" diameter="0.6mm" />
        <silkscreenpath
          route={[
            { x: -4.47, y: -5.09 },
            { x: 4.47, y: -5.09 },
            { x: 4.47, y: 0.49 },
            { x: -4.47, y: 0.49 },
            { x: -4.47, y: -5.09 },
          ]}
          strokeWidth="0.15mm"
        />
      </footprint>
    }
  />
)
