import { Ap2112k33 } from "../components/Ap2112k33"
import { Esp32C3Mini1 } from "../components/Esp32C3Mini1"
import { Is31fl3731Sals2 } from "../components/Is31fl3731Sals2"
import { JstSh2p } from "../components/JstSh2p"
import { Sy6280aac } from "../components/Sy6280aac"
import { Ts1088Switch } from "../components/Ts1088Switch"
import { TypeC16pVert } from "../components/TypeC16pVert"
import { Usblc62sc6 } from "../components/Usblc62sc6"
import { createPlaneRouter } from "../routing/plane-router"
import { LCSC_PARTS } from "../shared/bom"
import {
  ANTENNA_KEEPOUT,
  BOARD,
  BTN_HEADER_PLACEMENT,
  DESIGN_RULES,
  LED_MATRIX,
  MOUNTING_HOLES,
  ROUNDED_BOARD_OUTLINE,
  SERVICE_SWITCHES,
  TEST_POINTS,
  USBC_PLACEMENT,
} from "../shared/geometry"

export interface MainBoardProps {
  routingDisabled?: boolean
}

/**
 * Botscreen CRT-16 Main Board (80 x 80 mm, R=8 mm, 4-layer, 1.6 mm matte-black).
 *
 * Top side:    256x 0603 amber LEDs (590 nm, C965802) ONLY — zero silkscreen.
 * Inner 1:     solid GND plane (never routed; see src/routing/plane-router.ts).
 * Bottom side: ESP32-C3-MINI-1-N4, 2x IS31FL3731-SALS2-TR (0x74 + 0x77),
 *              AP2112K-3.3, USB-C 16P, single top-edge TS24CA button (IO0),
 *              recessed RST/BOOT service switches, passives, and 8 test points.
 */
export const MainBoard = ({ routingDisabled = false }: MainBoardProps) => (
  <board
    width={`${BOARD.width}mm`}
    height={`${BOARD.height}mm`}
    outline={ROUNDED_BOARD_OUTLINE as any}
    thickness={`${BOARD.thickness}mm`}
    layers={4}
    defaultTraceWidth={`${DESIGN_RULES.signalTraceWidth}mm`}
    minTraceWidth={`${DESIGN_RULES.minTraceWidth}mm`}
    minViaHoleDiameter={`${DESIGN_RULES.viaHoleDiameter}mm`}
    minViaPadDiameter={`${DESIGN_RULES.viaOuterDiameter}mm`}
    defaultViaTenting="both_sides"
    routeRemaining={true}
    routingDisabled={routingDisabled}
    autorouter={{ local: true, groupMode: "subcircuit", algorithmFn: createPlaneRouter }}
  >
    {/* ==================================================================== */}
    {/* MECHANICALS: 4x M2.5 mounting holes (2.7 mm drill, 5.0 mm keepout)   */}
    {/* ==================================================================== */}
    {MOUNTING_HOLES.map((mh) => (
      <hole
        key={mh.name}
        pcbX={`${mh.x}mm`}
        pcbY={`${mh.y}mm`}
        diameter={`${mh.drillDiameter}mm`}
      />
    ))}
    {MOUNTING_HOLES.map((mh) => (
      <keepout
        key={`${mh.name}_ko`}
        shape="circle"
        pcbX={mh.x}
        pcbY={mh.y}
        radius={1.7}
        layers={["top", "inner1", "inner2", "bottom"]}
      />
    ))}
    {/* Keepouts around J1's two Ø0.65 mm NPTH locating pegs (±3.75, -33.50) -> >=0.325 mm clearance */}
    {[-3.75, 3.75].map((dx) => (
      <keepout
        key={`J1_peg_ko_${dx}`}
        shape="circle"
        pcbX={USBC_PLACEMENT.x + dx}
        pcbY={USBC_PLACEMENT.y}
        radius={0.65}
        layers={["top", "inner1", "inner2", "bottom"]}
      />
    ))}

    {/* ESP32-C3 PCB antenna keepout zone (copper-free on ALL 4 layers) */}
    <keepout
      shape="rect"
      pcbX={(ANTENNA_KEEPOUT.xMin + ANTENNA_KEEPOUT.xMax) / 2}
      pcbY={(ANTENNA_KEEPOUT.yMin + ANTENNA_KEEPOUT.yMax) / 2}
      width={ANTENNA_KEEPOUT.xMax - ANTENNA_KEEPOUT.xMin}
      height={ANTENNA_KEEPOUT.yMax - ANTENNA_KEEPOUT.yMin}
      layers={["top", "inner1", "inner2", "bottom"]}
    />

    {/* ==================================================================== */}
    {/* POWER RAILS & NAMED NETS                                             */}
    {/* ==================================================================== */}
    <net name="GND" isGroundNet />
    <net name="VBUS_RAW" isPowerNet nominalTraceWidth={`${DESIGN_RULES.vbusTraceWidth}mm`} />
    <net name="VBUS_ISET" />
    <net name="VBUS" isPowerNet nominalTraceWidth={`${DESIGN_RULES.vbusTraceWidth}mm`} />
    <net name="V3V3" isPowerNet nominalTraceWidth={`${DESIGN_RULES.v3v3TraceWidth}mm`} />
    <net name="USB_CC1" />
    <net name="USB_CC2" />
    <net name="ADC_CC1" />
    <net name="ADC_CC2" />
    <net name="USB_DP" />
    <net name="USB_DN" />
    <net name="I2C_SDA" />
    <net name="I2C_SCL" />
    <net name="LED_SDB" />
    <net name="LED_INTB" />
    <net name="MCU_EN" />
    <net name="MCU_BOOT" />
    <net name="MCU_IO2" />
    <net name="MCU_IO8" />
    <net name="NET_BTN" />
    <net name="LED1_REXT" />
    <net name="LED1_CFILT" />
    <net name="LED2_REXT" />
    <net name="LED2_CFILT" />
    {["U3", "U4"].flatMap((u) =>
      ["CA", "CB"].flatMap((bank) =>
        [1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <net key={`${u}_${bank}${i}`} name={`${u}_${bank}${i}`} />
        ))
      )
    )}

    {/* Solid GND plane on inner1 (kept free of signal traces) + GND fill on the back */}
    <copperpour name="GND_PLANE" layer="inner1" connectsTo="net.GND" unbroken clearance="0.2mm" boardEdgeMargin="0.4mm" />
    <copperpour name="GND_FILL" layer="bottom" connectsTo="net.GND" useThermalReliefs clearance="0.2mm" boardEdgeMargin="0.4mm" />

    {/* ==================================================================== */}
    {/* FRONT / TOP SIDE: 256x 0603 Amber LEDs ONLY (no other parts/text!)   */}
    {/* ==================================================================== */}
    {LED_MATRIX.map((led) => (
      <led
        key={led.name}
        name={led.name}
        layer="top"
        pcbX={`${led.x}mm`}
        pcbY={`${led.y}mm`}
        color="yellow"
        manufacturerPartNumber={LCSC_PARTS.LED_0603_AMBER.mfr}
        supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.LED_0603_AMBER.lcsc] }}
        // Cathode on -X, matching C965802's library footprint (pad 1 = K at -X), so that
        // CPL rotation 0 places the part the right way round.
        footprint={
          <footprint>
            <smtpad portHints={["pin1", "anode"]} pcbX="0.825mm" pcbY="0mm" width="0.8mm" height="0.95mm" shape="rect" />
            <smtpad portHints={["pin2", "cathode"]} pcbX="-0.825mm" pcbY="0mm" width="0.8mm" height="0.95mm" shape="rect" />
          </footprint>
        }
        connections={{
          anode: `net.${led.anodeNet}`,
          cathode: `net.${led.cathodeNet}`,
        }}
      />
    ))}

    {/* ==================================================================== */}
    {/* BACK / BOTTOM SIDE: MCU, 2x LED Drivers, USB-C, LDO, Buttons, Caps   */}
    {/* ==================================================================== */}

    {/* U1: ESP32-C3-MINI-1-N4 (antenna faces right edge +X = +39.5 mm) */}
    <Esp32C3Mini1
      name="U1"
      layer="bottom"
      pcbX={28.5}
      pcbY={0}
      pcbRotation={-90}
      connections={{
        GND1: "net.GND",
        GND2: "net.GND",
        GND11: "net.GND",
        GND14: "net.GND",
        GND36: "net.GND",
        GND37: "net.GND",
        GND38: "net.GND",
        GND39: "net.GND",
        GND40: "net.GND",
        GND41: "net.GND",
        GND42: "net.GND",
        GND43: "net.GND",
        GND44: "net.GND",
        GND45: "net.GND",
        GND46: "net.GND",
        GND47: "net.GND",
        GND48: "net.GND",
        GND50: "net.GND",
        GND51: "net.GND",
        GND52: "net.GND",
        GND53: "net.GND",
        EP1: "net.GND",
        EP2: "net.GND",
        EP3: "net.GND",
        EP4: "net.GND",
        EP5: "net.GND",
        EP6: "net.GND",
        EP7: "net.GND",
        EP8: "net.GND",
        EP9: "net.GND",
        V3V3: "net.V3V3",
        EN: "net.MCU_EN",
        IO0: "net.NET_BTN",
        IO1: "net.ADC_CC1",
        IO2: "net.MCU_IO2",
        IO3: "net.ADC_CC2",
        IO4: "net.I2C_SDA",
        IO5: "net.I2C_SCL",
        IO6: "net.LED_SDB",
        IO7: "net.LED_INTB",
        IO8: "net.MCU_IO8",
        IO9: "net.MCU_BOOT",
        IO18: "net.USB_DN",
        IO19: "net.USB_DP",
      }}
    />

    {/* U3: IS31FL3731-SALS2-TR (top half rows 1..8, I2C addr 0x74, AD -> GND) */}
    <Is31fl3731Sals2
      name="U3"
      layer="bottom"
      pcbX={-4.0}
      pcbY={14.0}
      pcbRotation={0}
      connections={{
        VCC: "net.VBUS",
        GND: "net.GND",
        AD: "net.GND",
        IN: "net.GND",
        R_EXT: "net.LED1_REXT",
        C_FILT: "net.LED1_CFILT",
        SDB: "net.LED_SDB",
        INTB: "net.LED_INTB",
        SDA: "net.I2C_SDA",
        SCL: "net.I2C_SCL",
        CA1: "net.U3_CA1",
        CA2: "net.U3_CA2",
        CA3: "net.U3_CA3",
        CA4: "net.U3_CA4",
        CA5: "net.U3_CA5",
        CA6: "net.U3_CA6",
        CA7: "net.U3_CA7",
        CA8: "net.U3_CA8",
        CA9: "net.U3_CA9",
        CB1: "net.U3_CB1",
        CB2: "net.U3_CB2",
        CB3: "net.U3_CB3",
        CB4: "net.U3_CB4",
        CB5: "net.U3_CB5",
        CB6: "net.U3_CB6",
        CB7: "net.U3_CB7",
        CB8: "net.U3_CB8",
        CB9: "net.U3_CB9",
      }}
    />

    {/* U4: IS31FL3731-SALS2-TR (bottom half rows 9..16, I2C addr 0x77, AD -> VBUS) */}
    <Is31fl3731Sals2
      name="U4"
      layer="bottom"
      pcbX={-4.0}
      pcbY={-14.0}
      pcbRotation={0}
      connections={{
        VCC: "net.VBUS",
        GND: "net.GND",
        AD: "net.VBUS",
        IN: "net.GND",
        R_EXT: "net.LED2_REXT",
        C_FILT: "net.LED2_CFILT",
        SDB: "net.LED_SDB",
        INTB: "net.LED_INTB",
        SDA: "net.I2C_SDA",
        SCL: "net.I2C_SCL",
        CA1: "net.U4_CA1",
        CA2: "net.U4_CA2",
        CA3: "net.U4_CA3",
        CA4: "net.U4_CA4",
        CA5: "net.U4_CA5",
        CA6: "net.U4_CA6",
        CA7: "net.U4_CA7",
        CA8: "net.U4_CA8",
        CA9: "net.U4_CA9",
        CB1: "net.U4_CB1",
        CB2: "net.U4_CB2",
        CB3: "net.U4_CB3",
        CB4: "net.U4_CB4",
        CB5: "net.U4_CB5",
        CB6: "net.U4_CB6",
        CB7: "net.U4_CB7",
        CB8: "net.U4_CB8",
        CB9: "net.U4_CB9",
      }}
    />

    {/* J1: Vertical rear-facing USB-C 16P (cable plugs straight into the back) */}
    <TypeC16pVert
      name="J1"
      layer="bottom"
      pcbX={USBC_PLACEMENT.x}
      pcbY={USBC_PLACEMENT.y}
      pcbRotation={USBC_PLACEMENT.rotation}
      connections={{
        GND_A1: "net.GND",
        GND_A12: "net.GND",
        GND_B1: "net.GND",
        GND_B12: "net.GND",
        EH1: "net.GND",
        EH2: "net.GND",
        EH3: "net.GND",
        EH4: "net.GND",
        VBUS_A4: "net.VBUS_RAW",
        VBUS_A9: "net.VBUS_RAW",
        VBUS_B4: "net.VBUS_RAW",
        VBUS_B9: "net.VBUS_RAW",
        CC1: "net.USB_CC1",
        CC2: "net.USB_CC2",
        DP1: "net.USB_DP",
        DP2: "net.USB_DP",
        DN1: "net.USB_DN",
        DN2: "net.USB_DN",
      }}
    />

    {/* J_BTN: 2-pin JST-SH header to horizontal top-plane button-board */}
    <JstSh2p
      name="J_BTN"
      layer="bottom"
      pcbX={BTN_HEADER_PLACEMENT.x}
      pcbY={BTN_HEADER_PLACEMENT.y}
      pcbRotation={BTN_HEADER_PLACEMENT.rotation}
      connections={{
        SIG: "net.NET_BTN",
        GND: "net.GND",
        SHIELD1: "net.GND",
        SHIELD2: "net.GND",
      }}
    />
    <resistor
      name="R_BTN"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={-5.5}
      pcbY={37.0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.NET_BTN" }}
    />
    <capacitor
      name="C_BTN"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={5.5}
      pcbY={37.0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.NET_BTN", pin2: "net.GND" }}
    />

    {/* USB-C input protection: 2x USBLC6-2SC6 (5-line ESD) + SY6280AAC soft-start eFuse (~1.33 A limit) */}
    <capacitor
      name="C_VBUS_IN"
      capacitance="1uF"
      footprint="0603"
      layer="bottom"
      pcbX={-1.6}
      pcbY={-28.2}
      pcbRotation={90}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_1UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_1UF_0603.mfr}
      connections={{ pin1: "net.VBUS_RAW", pin2: "net.GND" }}
    />
    <Sy6280aac
      name="U5"
      layer="bottom"
      pcbX={-5.6}
      pcbY={-28.8}
      pcbRotation={180}
      connections={{
        IN: "net.VBUS_RAW",
        EN: "net.VBUS_RAW",
        GND: "net.GND",
        ISET: "net.VBUS_ISET",
        OUT: "net.VBUS",
      }}
    />
    <resistor
      name="R_ILIM"
      resistance="5.1k"
      footprint="0603"
      layer="bottom"
      pcbX={-4.6}
      pcbY={-25.4}
      pcbRotation={0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_5K1_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_5K1_0603.mfr}
      connections={{ pin1: "net.VBUS_ISET", pin2: "net.GND" }}
    />
    <Usblc62sc6
      name="D_ESD1"
      layer="bottom"
      pcbX={5.0}
      pcbY={-29.2}
      pcbRotation={180}
      connections={{
        IO1_A: "net.USB_DP",
        IO1_B: "net.USB_DP",
        IO2_A: "net.USB_DN",
        IO2_B: "net.USB_DN",
        VBUS: "net.VBUS_RAW",
        GND: "net.GND",
      }}
    />
    {/* D_ESD2.VBUS is intentionally left floating so cold-plug CC lines cannot be clamped below 0.85 V */}
    <Usblc62sc6
      name="D_ESD2"
      layer="bottom"
      pcbX={10.6}
      pcbY={-31.8}
      pcbRotation={0}
      connections={{
        IO1_A: "net.USB_CC1",
        IO1_B: "net.USB_CC1",
        IO2_A: "net.USB_CC2",
        IO2_B: "net.USB_CC2",
        GND: "net.GND",
      }}
    />

    {/* U2: AP2112K-3.3TRG1 600 mA LDO */}
    <Ap2112k33
      name="U2"
      layer="bottom"
      pcbX={-15.0}
      pcbY={-32.5}
      connections={{
        VIN: "net.VBUS",
        EN: "net.VBUS",
        GND: "net.GND",
        VOUT: "net.V3V3",
      }}
    />

    {/* Dedicated 5.1 kΩ USB-C CC1 & CC2 pull-downs to GND */}
    <resistor
      name="R_CC1"
      resistance="5.1k"
      footprint="0603"
      layer="bottom"
      pcbX={7.8}
      pcbY={-35.8}
      pcbRotation={0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_5K1_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_5K1_0603.mfr}
      connections={{ pin1: "net.USB_CC1", pin2: "net.GND" }}
    />
    <resistor
      name="R_CC2"
      resistance="5.1k"
      footprint="0603"
      layer="bottom"
      pcbX={-7.8}
      pcbY={-35.8}
      pcbRotation={0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_5K1_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_5K1_0603.mfr}
      connections={{ pin1: "net.USB_CC2", pin2: "net.GND" }}
    />

    {/* LDO Input / Output Decoupling */}
    <capacitor
      name="C_LDO_IN1"
      capacitance="10uF"
      footprint="0603"
      layer="bottom"
      pcbX={-11.2}
      pcbY={-34.0}
      pcbRotation={90}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_10UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_10UF_0603.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LDO_IN2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={-11.2}
      pcbY={-30.5}
      pcbRotation={90}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LDO_OUT1"
      capacitance="10uF"
      footprint="0603"
      layer="bottom"
      pcbX={-18.8}
      pcbY={-34.0}
      pcbRotation={90}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_10UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_10UF_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LDO_OUT2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={-18.8}
      pcbY={-30.5}
      pcbRotation={90}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.GND" }}
    />

    {/* U3 (0x74) Bulk/Bypass Caps, R_EXT1 (20k), C_FILT1 */}
    <capacitor
      name="C_LED1_BULK"
      capacitance="22uF"
      footprint="0805"
      layer="bottom"
      pcbX={3.6}
      pcbY={7.6}
      pcbRotation={180}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_22UF_0805.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_22UF_0805.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LED1_1"
      capacitance="10uF"
      footprint="0603"
      layer="bottom"
      pcbX={-1.4}
      pcbY={5.7}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_10UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_10UF_0603.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LED1_2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={-1.4}
      pcbY={7.6}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <resistor
      name="R_EXT1"
      resistance="20k"
      footprint="0603"
      layer="bottom"
      pcbX={-5.5}
      pcbY={6.2}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_20K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_20K_0603.mfr}
      connections={{ pin1: "net.LED1_REXT", pin2: "net.GND" }}
    />
    <capacitor
      name="C_FILT1"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={-0.5}
      pcbY={21.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.LED1_CFILT", pin2: "net.GND" }}
    />

    {/* U4 (0x77) Bulk/Bypass Caps, R_EXT2 (20k), C_FILT2 */}
    <capacitor
      name="C_LED2_BULK"
      capacitance="22uF"
      footprint="0805"
      layer="bottom"
      pcbX={3.6}
      pcbY={-20.4}
      pcbRotation={180}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_22UF_0805.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_22UF_0805.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LED2_1"
      capacitance="10uF"
      footprint="0603"
      layer="bottom"
      pcbX={-1.4}
      pcbY={-22.3}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_10UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_10UF_0603.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <capacitor
      name="C_LED2_2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={-1.4}
      pcbY={-20.4}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.VBUS", pin2: "net.GND" }}
    />
    <resistor
      name="R_EXT2"
      resistance="20k"
      footprint="0603"
      layer="bottom"
      pcbX={-5.5}
      pcbY={-21.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_20K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_20K_0603.mfr}
      connections={{ pin1: "net.LED2_REXT", pin2: "net.GND" }}
    />
    <capacitor
      name="C_FILT2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={-0.5}
      pcbY={-6.2}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.LED2_CFILT", pin2: "net.GND" }}
    />

    {/* Shared I2C Pull-Ups (4.7 kΩ) & IS31FL3731 Control Pull-Ups (10 kΩ) */}
    <resistor
      name="R_SDA"
      resistance="4.7k"
      footprint="0603"
      layer="bottom"
      pcbX={10.0}
      pcbY={2.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_4K7_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_4K7_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.I2C_SDA" }}
    />
    <resistor
      name="R_SCL"
      resistance="4.7k"
      footprint="0603"
      layer="bottom"
      pcbX={10.0}
      pcbY={5.6}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_4K7_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_4K7_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.I2C_SCL" }}
    />
    <resistor
      name="R_SDB"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={10.0}
      pcbY={-2.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.LED_SDB" }}
    />
    <resistor
      name="R_INTB"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={10.0}
      pcbY={-5.6}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.LED_INTB" }}
    />

    {/* ESP32-C3 Power Decoupling & Strapping / Reset Passives */}
    <capacitor
      name="C_MCU_BULK"
      capacitance="22uF"
      footprint="0805"
      layer="bottom"
      pcbX={27.6}
      pcbY={-13.0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_22UF_0805.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_22UF_0805.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.GND" }}
    />
    <capacitor
      name="C_MCU_1"
      capacitance="10uF"
      footprint="0603"
      layer="bottom"
      pcbX={31.7}
      pcbY={-9.8}
      pcbRotation={180}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_10UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_10UF_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.GND" }}
    />
    <capacitor
      name="C_MCU_2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={31.7}
      pcbY={-7.9}
      pcbRotation={180}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.GND" }}
    />
    <resistor
      name="R_EN"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={24.0}
      pcbY={-9.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.MCU_EN" }}
    />
    <capacitor
      name="C_EN"
      capacitance="1uF"
      footprint="0603"
      layer="bottom"
      pcbX={28.0}
      pcbY={-9.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_1UF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_1UF_0603.mfr}
      connections={{ pin1: "net.MCU_EN", pin2: "net.GND" }}
    />
    <resistor
      name="R_STRP2"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={32.0}
      pcbY={-13.0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.MCU_IO2" }}
    />
    <resistor
      name="R_STRP8"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={17.5}
      pcbY={3.0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.MCU_IO8" }}
    />
    <resistor
      name="R_BOOT"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={17.5}
      pcbY={5.8}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.V3V3", pin2: "net.MCU_BOOT" }}
    />

    {/* USB-C source current sensing: CC1 -> IO1, CC2 -> IO3 (ADC1). The 10k in series matters: without it,
        the unpowered ESP32's input diodes pull CC low enough that a 3 A source may never turn VBUS on. */}
    <resistor
      name="R_ADC1"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={18.0}
      pcbY={-5.2}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.ADC_CC1", pin2: "net.USB_CC1" }}
    />
    <capacitor
      name="C_ADC1"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={18.0}
      pcbY={-3.6}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.ADC_CC1", pin2: "net.GND" }}
    />
    <resistor
      name="R_ADC2"
      resistance="10k"
      footprint="0603"
      layer="bottom"
      pcbX={19.6}
      pcbY={-7.4}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.R_10K_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.R_10K_0603.mfr}
      connections={{ pin1: "net.ADC_CC2", pin2: "net.USB_CC2" }}
    />
    <capacitor
      name="C_ADC2"
      capacitance="100nF"
      footprint="0603"
      layer="bottom"
      pcbX={19.6}
      pcbY={-9.0}
      supplierPartNumbers={{ jlcpcb: [LCSC_PARTS.C_100NF_0603.lcsc] }}
      manufacturerPartNumber={LCSC_PARTS.C_100NF_0603.mfr}
      connections={{ pin1: "net.ADC_CC2", pin2: "net.GND" }}
    />

    {/* Recessed Reset & Boot Service Switches (accessed via backplate pinholes) */}
    <Ts1088Switch
      name={SERVICE_SWITCHES.RST.name}
      layer="bottom"
      pcbX={SERVICE_SWITCHES.RST.x}
      pcbY={SERVICE_SWITCHES.RST.y}
      connections={{ A: "net.MCU_EN", B: "net.GND" }}
    />
    <Ts1088Switch
      name={SERVICE_SWITCHES.BOOT.name}
      layer="bottom"
      pcbX={SERVICE_SWITCHES.BOOT.x}
      pcbY={SERVICE_SWITCHES.BOOT.y}
      connections={{ A: "net.MCU_BOOT", B: "net.GND" }}
    />

    {/* 8x Back-side SMD Test Points + Silkscreen Labels */}
    {TEST_POINTS.map((tp) => (
      <testpoint
        key={tp.name}
        name={tp.name}
        footprintVariant="pad"
        padShape="circle"
        padDiameter="1.2mm"
        layer="bottom"
        pcbX={`${tp.x}mm`}
        pcbY={`${tp.y}mm`}
        connections={{ pin1: `net.${tp.net}` }}
      />
    ))}
    {TEST_POINTS.map((tp) => (
      <silkscreentext
        key={`${tp.name}_lbl`}
        text={tp.label}
        pcbX={`${tp.x}mm`}
        pcbY={`${tp.y - 2.3}mm`}
        fontSize="1.1mm"
        layer="bottom"
      />
    ))}

    {/* Switch & Board Silkscreen Labels (bottom side only!) */}
    <silkscreentext
      text="RST"
      pcbX={SERVICE_SWITCHES.RST.x}
      pcbY={SERVICE_SWITCHES.RST.y - 3.0}
      fontSize="1.2mm"
      layer="bottom"
    />
    <silkscreentext
      text="BOOT"
      pcbX={SERVICE_SWITCHES.BOOT.x}
      pcbY={SERVICE_SWITCHES.BOOT.y - 3.0}
      fontSize="1.2mm"
      layer="bottom"
    />
    <silkscreentext
      text="BOTSCREEN CRT-16 v2.2 | 0x74 / 0x77"
      pcbX={-4.0}
      pcbY={26.2}
      fontSize="1.2mm"
      layer="bottom"
    />
  </board>
)

export default MainBoard
