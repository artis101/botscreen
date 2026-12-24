/**
 * Verified in-stock LCSC / JLCPCB part numbers for Botscreen CRT-16 (16x16).
 * Every part was queried against jlcsearch.tscircuit.com / EasyEDA API.
 */
export const LCSC_PARTS = {
  // Active ICs & Modules (Extended)
  ESP32_C3_MINI_1: {
    lcsc: "C2838502",
    mfr: "ESP32-C3-MINI-1-N4",
    footprint: "WIFIM-SMD_ESP32-C3-MINI-1",
    jlcpcbClass: "Extended",
  },
  AP2112K_3V3: {
    lcsc: "C23380830",
    mfr: "AP2112K-3.3TRG1",
    footprint: "SOT-23-5",
    jlcpcbClass: "Extended",
  },
  IS31FL3731_SSOP28: {
    lcsc: "C2940545",
    mfr: "IS31FL3731-SALS2-TR",
    footprint: "SSOP-28",
    jlcpcbClass: "Extended",
  },
  USB_C_16P_VERT: {
    lcsc: "C3151749",
    mfr: "TYPE-C 16PLT-H10.0",
    footprint: "TYPE-C-SMD_16PLT-H10.0",
    jlcpcbClass: "Extended",
  },
  LED_0603_AMBER: {
    lcsc: "C965802",
    mfr: "XL-1608UYC-06",
    footprint: "0603",
    jlcpcbClass: "Extended",
    color: "yellow", // 590 nm amber-yellow, 435 mcd @ 20 mA
  },
  JST_SH_2P: {
    lcsc: "C7430444",
    mfr: "ZX-SH1.0-2PWT",
    footprint: "CONN-SMD_2P-P1.00",
    jlcpcbClass: "Extended",
  },
  TOP_BUTTON_VERT: {
    lcsc: "C318884",
    mfr: "TS-1187A-B-A-B",
    footprint: "SW-SMD_4P-5.1x5.1",
    jlcpcbClass: "Basic",
  },
  KAILH_MX_HOTSWAP: {
    lcsc: "C41430893",
    mfr: "CPG151101S11-16",
    footprint: "SMD_KEYBOARD-SW",
    jlcpcbClass: "Extended",
  },
  USBLC6_2SC6: {
    lcsc: "C7519",
    mfr: "USBLC6-2SC6",
    footprint: "SOT-23-6",
    jlcpcbClass: "Extended",
  },
  SY6280AAC: {
    lcsc: "C55136",
    mfr: "SY6280AAC",
    footprint: "SOT-23-5",
    jlcpcbClass: "Extended",
  },

  // Mechanical (Basic)
  TACTILE_SWITCH: {
    lcsc: "C720477",
    mfr: "TS-1088-AR02016",
    footprint: "SW-SMD_L3.9-W3.0-P4.45",
    jlcpcbClass: "Basic",
  },

  // Resistors 0603 (All Basic)
  R_5K1_0603: { lcsc: "C23186", mfr: "0603WAF5101T5E", value: "5.1k", jlcpcbClass: "Basic" },
  R_4K7_0603: { lcsc: "C23162", mfr: "0603WAF4701T5E", value: "4.7k", jlcpcbClass: "Basic" },
  R_10K_0603: { lcsc: "C25804", mfr: "0603WAF1002T5E", value: "10k", jlcpcbClass: "Basic" },
  R_20K_0603: { lcsc: "C4184", mfr: "0603WAF2002T5E", value: "20k", jlcpcbClass: "Basic" },

  // Capacitors 0603 / 0805 (All Basic)
  C_100NF_0603: { lcsc: "C14663", mfr: "CC0603KRX7R9BB104", value: "100nF", jlcpcbClass: "Basic" },
  C_1UF_0603: { lcsc: "C15849", mfr: "CL10A105KB8NNNC", value: "1uF", jlcpcbClass: "Basic" },
  C_10UF_0603: { lcsc: "C19702", mfr: "CL10A106KP8NNNC", value: "10uF", jlcpcbClass: "Basic" },
  C_22UF_0805: { lcsc: "C45783", mfr: "CL21A226MAQNNNE", value: "22uF", jlcpcbClass: "Basic" },
} as const
