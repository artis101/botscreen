import type { ChipProps } from "tscircuit"

export const ESP32_C3_PIN_LABELS = {
  pin1: ["GND1"],
  pin2: ["GND2"],
  pin3: ["V3V3"],
  pin4: ["NC4"],
  pin5: ["IO2"],
  pin6: ["IO3"],
  pin7: ["NC7"],
  pin8: ["EN"],
  pin9: ["NC9"],
  pin10: ["NC10"],
  pin11: ["GND11"],
  pin12: ["IO0"],
  pin13: ["IO1"],
  pin14: ["GND14"],
  pin15: ["NC15"],
  pin16: ["IO10"],
  pin17: ["NC17"],
  pin18: ["IO4"],
  pin19: ["IO5"],
  pin20: ["IO6"],
  pin21: ["IO7"],
  pin22: ["IO8"],
  pin23: ["IO9"],
  pin24: ["NC24"],
  pin25: ["NC25"],
  pin26: ["IO18"],
  pin27: ["IO19"],
  pin28: ["NC28"],
  pin29: ["NC29"],
  pin30: ["RXD0"],
  pin31: ["TXD0"],
  pin32: ["NC32"],
  pin33: ["NC33"],
  pin34: ["NC34"],
  pin35: ["NC35"],
  pin36: ["GND36"],
  pin37: ["GND37"],
  pin38: ["GND38"],
  pin39: ["GND39"],
  pin40: ["GND40"],
  pin41: ["GND41"],
  pin42: ["GND42"],
  pin43: ["GND43"],
  pin44: ["GND44"],
  pin45: ["GND45"],
  pin46: ["GND46"],
  pin47: ["GND47"],
  pin48: ["GND48"],
  pin54: ["EP1"],
  pin55: ["EP2"],
  pin56: ["EP3"],
  pin57: ["EP4"],
  pin58: ["EP5"],
  pin59: ["EP6"],
  pin60: ["EP7"],
  pin61: ["EP8"],
  pin62: ["EP9"],
  pin50: ["GND50"],
  pin51: ["GND51"],
  pin52: ["GND52"],
  pin53: ["GND53"],
} as const

export const Esp32C3Mini1 = (props: Omit<ChipProps, "footprint" | "pinLabels">) => (
  <chip
    {...props}
    manufacturerPartNumber="ESP32-C3-MINI-1-N4"
    supplierPartNumbers={{ jlcpcb: ["C2838502"] }}
    pinLabels={ESP32_C3_PIN_LABELS}
    footprint={
      <footprint>
        <smtpad portHints={["pin1"]} pcbX="-5.8999mm" pcbY="4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="-5.8999mm" pcbY="3.1999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="-5.8999mm" pcbY="2.4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-5.8999mm" pcbY="1.5999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="-5.8999mm" pcbY="0.8001mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin6"]} pcbX="-5.8999mm" pcbY="0mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin7"]} pcbX="-5.8999mm" pcbY="-0.8001mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin8"]} pcbX="-5.8999mm" pcbY="-1.5999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin9"]} pcbX="-5.8999mm" pcbY="-2.4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin10"]} pcbX="-5.8999mm" pcbY="-3.1999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin11"]} pcbX="-5.8999mm" pcbY="-4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin12"]} pcbX="-4.8001mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin13"]} pcbX="-4mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin14"]} pcbX="-3.1999mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin15"]} pcbX="-2.4mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin16"]} pcbX="-1.5999mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin17"]} pcbX="-0.8001mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin18"]} pcbX="0mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin19"]} pcbX="0.8001mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin20"]} pcbX="1.5999mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin21"]} pcbX="2.4mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin22"]} pcbX="3.1999mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin23"]} pcbX="4mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin24"]} pcbX="4.8001mm" pcbY="-4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin25"]} pcbX="5.8999mm" pcbY="-4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin26"]} pcbX="5.8999mm" pcbY="-3.1999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin27"]} pcbX="5.8999mm" pcbY="-2.4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin28"]} pcbX="5.8999mm" pcbY="-1.5999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin29"]} pcbX="5.8999mm" pcbY="-0.8001mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin30"]} pcbX="5.8999mm" pcbY="0mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin31"]} pcbX="5.8999mm" pcbY="0.8001mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin32"]} pcbX="5.8999mm" pcbY="1.5999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin33"]} pcbX="5.8999mm" pcbY="2.4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin34"]} pcbX="5.8999mm" pcbY="3.1999mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin35"]} pcbX="5.8999mm" pcbY="4mm" width="0.8mm" height="0.4mm" shape="rect" />
        <smtpad portHints={["pin36"]} pcbX="4.8001mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin37"]} pcbX="4mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin38"]} pcbX="3.1999mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin39"]} pcbX="2.4mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin40"]} pcbX="1.5999mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin41"]} pcbX="0.8001mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin42"]} pcbX="0mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin43"]} pcbX="-0.8001mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin44"]} pcbX="-1.5999mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin45"]} pcbX="-2.4mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin46"]} pcbX="-3.1999mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin47"]} pcbX="-4mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin48"]} pcbX="-4.8001mm" pcbY="4.8999mm" width="0.4mm" height="0.8mm" shape="rect" />
        <smtpad portHints={["pin54"]} pcbX="-1.9751mm" pcbY="-1.9751mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin55"]} pcbX="-1.9751mm" pcbY="0mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin56"]} pcbX="-1.9751mm" pcbY="1.9751mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin57"]} pcbX="0mm" pcbY="-1.9751mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin58"]} pcbX="0mm" pcbY="0mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin59"]} pcbX="0mm" pcbY="1.9749mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin60"]} pcbX="1.9749mm" pcbY="-1.9751mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin61"]} pcbX="1.9749mm" pcbY="0mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin62"]} pcbX="1.9749mm" pcbY="1.9749mm" width="1.45mm" height="1.45mm" shape="rect" />
        <smtpad portHints={["pin50"]} pcbX="5.95mm" pcbY="4.95mm" width="0.7mm" height="0.7mm" shape="rect" />
        <smtpad portHints={["pin51"]} pcbX="5.95mm" pcbY="-4.95mm" width="0.7mm" height="0.7mm" shape="rect" />
        <smtpad portHints={["pin52"]} pcbX="-5.95mm" pcbY="-4.95mm" width="0.7mm" height="0.7mm" shape="rect" />
        <smtpad portHints={["pin53"]} pcbX="-5.95mm" pcbY="4.95mm" width="0.7mm" height="0.7mm" shape="rect" />
        <silkscreenpath
          route={[
            { x: -6.6, y: -5.6 },
            { x: 6.6, y: -5.6 },
            { x: 6.6, y: 11.0 },
            { x: -6.6, y: 11.0 },
            { x: -6.6, y: -5.6 },
          ]}
          strokeWidth="0.15mm"
        />
        <silkscreenpath
          route={[
            { x: -6.6, y: 5.5 },
            { x: 6.6, y: 5.5 },
          ]}
          strokeWidth="0.12mm"
        />
        <silkscreencircle pcbX={-6.9} pcbY={4.0} radius={0.25} />
      </footprint>
    }
  />
)
