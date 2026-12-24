# botscreen

A tiny rounded-cube 16×16 amber dead-front desk display designed in TypeScript with [`tscircuit`](https://tscircuit.com/) and [`@jscad/modeling`](https://openjscad.xyz/).

![Botscreen CRT-16](assets/hero.jpg)

## Specs

- **Form factor:** `92 × 92 × 74 mm` rounded cube with `5.4 mm` walls and clip-over front bezel
- **Display:** `16 × 16` (256) 590 nm amber 0603 LEDs behind `2.8 mm` black diffusion acrylic
- **Brains:** `ESP32-C3-MINI-1` + dual `IS31FL3731` LED drivers (`0x74` / `0x77`)
- **I/O:** Rear-facing USB-C (`5V`, native USB) with 5-line ESD (`2× USBLC6-2SC6`) and `~1.33 A` soft-start eFuse (`SY6280AAC`)
- **Control:** Single tactile button on the top plane (`IO0`, recessed `RST`/`BOOT` on the back)

![Botscreen CRT-16 Exploded Assembly](assets/exploded.jpg)

## Manufacturing Files

- **PCBs (JLCPCB, `1.6 mm`, matte black):**
  - [`dist/main-board/`](dist/main-board/) — 4-layer main board (Gerbers, BOM, CPL, `.glb`)
  - [`dist/baffle-grid/`](dist/baffle-grid/) — 2-layer pixel baffle grid
  - [`dist/backplate/`](dist/backplate/) — 2-layer rear plate
  - [`dist/button-board/`](dist/button-board/) — 2-layer top-plane button PCB
- **Enclosure STLs ([`dist/case/`](dist/case/)):**
  - `botscreen-case-body.stl`
  - `botscreen-front-bezel.stl`
  - `botscreen-case-rear.stl`
  - `botscreen-top-button-cap.stl`
  - `botscreen-button-bracket.stl`
  - `botscreen-acrylic-panel.stl`

## USB-C power sensing

The USB-C source announces how much 5 V current it can supply as a voltage on whichever CC line is connected. Firmware reads both lines (`CC1` on `IO1`, `CC2` on `IO3`, ADC1 with 12 dB attenuation), takes the higher one and limits LED brightness to match:

| Higher CC voltage | Source supplies |
|---|---|
| under 0.2 V | nothing announced: treat as 500 mA |
| 0.2 – 0.66 V | default USB, 500 mA (also USB-A cables) |
| 0.66 – 1.23 V | 1.5 A |
| over 1.23 V | 3 A |

Start dim, read before raising brightness, and keep re-reading: a source may change its limit at any time. This reads the current level only; it does not negotiate USB Power Delivery, and the board always runs on 5 V.

## Commands

```bash
npm install
npm run export          # Build & export Gerbers, BOM, CPL, SVGs for all 4 PCBs
npm run verify          # Run 49 ERC/DRC, LED polarity, power, USB protection, keepout & alignment checks
npm run verify:gerbers  # Extract raw Gerber + Excellon netlists, mask, tenting, NPTH & silkscreen checks
npm run export:case     # Regenerate enclosure STLs into dist/case/
npm run verify:case     # Check the assembled fit of the case, PCBs, screws and USB-C plug
```

## Assembly

Hardware: 12× M2.5×4 mm heat-set inserts, 6× M2.5×8 and 2× M2.5×6 cap screws (head ≤ Ø4.5 × 2.5 mm), 4× M2.5×6 rear screws, 0.5 mm foam tape, and a 2-pin SH1.0 cable.

1. Press the inserts into both ends of the four corner posts, the two ceiling bosses and the two inner bracket holes.
2. Screw the button board under the bracket (M2.5×6), switch facing up.
3. Push the button cap up into its hole from inside, then screw the bracket to the ceiling (M2.5×8).
4. Connect the button cable, then fix the main board and baffle grid to the posts from the front (M2.5×8).
5. Lay the acrylic on the baffle, run foam tape around its hidden edge and snap on the bezel.
6. Fit the rear cover. The USB-C cable plugs in through its bay, where the `RST` (lower) and `BOOT` (upper) pinholes are too.

The printed rear cover takes the place of the `backplate` PCB, which is only for use without the case.
