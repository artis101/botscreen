import type { ChipProps } from "tscircuit"

export const IS31FL3731_PIN_LABELS = {
  pin1: ["CA9"],
  pin2: ["VCC"],
  pin3: ["SDB"],
  pin4: ["INTB"],
  pin5: ["GND"],
  pin6: ["R_EXT"],
  pin7: ["CB1"],
  pin8: ["CB2"],
  pin9: ["CB3"],
  pin10: ["CB4"],
  pin11: ["CB5"],
  pin12: ["CB6"],
  pin13: ["CB7"],
  pin14: ["CB8"],
  pin15: ["CB9"],
  pin16: ["C_FILT"],
  pin17: ["IN"],
  pin18: ["AD"],
  pin19: ["SDA"],
  pin20: ["SCL"],
  pin21: ["CA1"],
  pin22: ["CA2"],
  pin23: ["CA3"],
  pin24: ["CA4"],
  pin25: ["CA5"],
  pin26: ["CA6"],
  pin27: ["CA7"],
  pin28: ["CA8"],
} as const

export const Is31fl3731Sals2 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="IS31FL3731-SALS2-TR"
    supplierPartNumbers={{ jlcpcb: ["C2940545"] }}
    pinLabels={IS31FL3731_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-4.225mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="-3.575mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="-2.9251mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-2.2751mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="-1.6251mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin6"]} pcbX="-0.9751mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin7"]} pcbX="-0.3249mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin8"]} pcbX="0.3251mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin9"]} pcbX="0.9751mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin10"]} pcbX="1.6251mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin11"]} pcbX="2.2751mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin12"]} pcbX="2.9251mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin13"]} pcbX="3.575mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin14"]} pcbX="4.225mm" pcbY="-3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin15"]} pcbX="4.225mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin16"]} pcbX="3.575mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin17"]} pcbX="2.9251mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin18"]} pcbX="2.2751mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin19"]} pcbX="1.6251mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin20"]} pcbX="0.9751mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin21"]} pcbX="0.3251mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin22"]} pcbX="-0.3249mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin23"]} pcbX="-0.9751mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin24"]} pcbX="-1.6251mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin25"]} pcbX="-2.2751mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin26"]} pcbX="-2.9251mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin27"]} pcbX="-3.575mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <smtpad portHints={["pin28"]} pcbX="-4.225mm" pcbY="3.4552mm" width="0.364mm" height="2.0155mm" shape="rect" />
        <silkscreenpath
          route={[
            { x: -5.08, y: -2.2 },
            { x: 5.08, y: -2.2 },
            { x: 5.08, y: 2.2 },
            { x: -5.08, y: 2.2 },
            { x: -5.08, y: -2.2 },
          ]}
          strokeWidth="0.15mm"
        />
        <silkscreencircle pcbX={-4.8} pcbY={-1.6} radius={0.25} />
      </footprint>
    }
  />
)
