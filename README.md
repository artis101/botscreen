# botscreen

A pocket-sized `92 × 92 × 74 mm` 590 nm amber dead-front CRT desk display — built to be driven by LLMs over USB-C or Wi-Fi, designed in TypeScript with [`tscircuit`](https://tscircuit.com/) and [`@jscad/modeling`](https://openjscad.xyz/).

![Botscreen CRT-16](assets/hero.jpg)

## Highlights

- **Dead-front amber CRT:** `16 × 16` (`256`) 590 nm amber 0603 LEDs behind a `2.8 mm` smoked-black diffusion acrylic lens and a 1:1 matte-black FR4 baffle grid — zero pixel bleed, zero visible hardware.
- **Built for agents & code:** `ESP32-C3-MINI-1` (Wi-Fi/BLE + native USB) driving dual `IS31FL3731` matrix controllers (`0x74` / `0x77`).
- **Properly protected USB-C:** 5-line ESD clamping (`2× USBLC6-2SC6`), `~1.33 A` soft-start current-limiting eFuse (`SY6280AAC`, isolating `74.3 µF` internal bulk caps), and CC current sensing.
- **One tactile button:** Sculpted concave button on the top plane (`IO0`) riding on a **Cherry MX Green (`80 cN` clicky)** mechanical switch in a hot-swap socket — zero rattle, full `4.0 mm` travel — with recessed `RST`/`BOOT` switches reachable from the back.
- **Open & manufacturable:** Ready-to-order JLCPCB 4-layer PCBA Gerbers/BOM/CPL and watertight 3D-printable STLs.

![Botscreen CRT-16 on Desk — banana for scale](assets/desk.jpg)
*`92 × 92 × 74 mm` — banana (and iPhone) for scale.*

## Inside the Cube

Every layer stacks cleanly with zero wasted space: the snap-on front bezel and `0.5 mm` foam seal frame a `4`-hole smoked acrylic panel, which drops flat over four M2.5 screws clamping the matte-black baffle grid and 4-layer main PCB into webbed corner posts. All `47` ICs, passives, USB-C socket, and protection parts live on the back of `main-board`, while a rounded ceiling bracket (`14 × 14 × 1.5 mm` plate) holds a **Cherry MX Green** switch plugged into a Kailh hot-swap socket (`C41430893`) on `button-board` (`32 × 24 mm`, `R = 4 mm`), with the captive concave cap press-fitting straight onto the MX `+` cross-stem.

![Botscreen CRT-16 Exploded Architecture](assets/exploded.jpg)

## Rear Cable Bay & USB-C Power Sensing

A recessed bay molded into the rear cover brings a standard USB-C plug straight into `main-board.J1` — no internal USB extension cable needed — alongside guided `RST` (lower) and `BOOT` (upper) paperclip pinholes and five upper cooling slots.

![Botscreen CRT-16 Rear USB-C Bay](assets/rear-bay.jpg)

The USB-C source announces its 5 V current limit as a voltage on whichever CC line is connected. Firmware reads both lines (`CC1` on `IO1`, `CC2` on `IO3`, ADC1 with 12 dB attenuation), takes the higher reading, and caps LED brightness to match:

| Higher CC voltage | Source supplies |
|---|---|
| under 0.2 V | nothing announced: treat as 500 mA |
| 0.2 – 0.66 V | default USB, 500 mA (also USB-A cables) |
| 0.66 – 1.23 V | 1.5 A |
| over 1.23 V | 3 A |

Start dim, read before raising brightness, and keep re-reading: a source may change its limit at any time. This reads the 5 V current level only (no USB PD negotiation).

## Manufacturing Files

- **PCBs (JLCPCB, `1.6 mm`, matte black):**
  - [`dist/main-board/`](dist/main-board/) — 4-layer main board (`303` parts: Gerbers, BOM, CPL, `.glb`)
  - [`dist/baffle-grid/`](dist/baffle-grid/) — 2-layer pixel baffle grid (`256` cutouts + `J1` reliefs)
  - [`dist/backplate/`](dist/backplate/) — 2-layer rear plate *(bare-stack only; replaced by the printed rear cover)*
  - [`dist/button-board/`](dist/button-board/) — 2-layer `32 × 24 mm` (`R = 4 mm`) top-plane MX button PCB (`2` parts: Kailh hot-swap `C41430893` + `J_BTN` `C7430444`)
- **Enclosure STLs ([`dist/case/`](dist/case/)):** `botscreen-case-body.stl`, `botscreen-front-bezel.stl`, `botscreen-case-rear.stl`, `botscreen-top-button-cap.stl`, `botscreen-button-bracket.stl`, `botscreen-acrylic-panel.stl`

## Commands

```bash
npm ci
npm run export          # Build & export Gerbers, BOM, CPL, SVGs for all 4 PCBs
npm run verify          # Run 49 ERC/DRC, LED polarity, power, USB protection, keepout & alignment checks
npm run verify:gerbers  # Extract raw Gerber + Excellon netlists, mask, tenting, NPTH & silkscreen checks
npm run export:case     # Regenerate enclosure STLs into dist/case/
npm run verify:case     # Check the assembled fit of the case, PCBs, screws and USB-C plug
```

## Assembly

Hardware: 12× M2.5×4 mm heat-set inserts, 6× M2.5×8 and 2× M2.5×6 cap screws (head ≤ Ø4.5 × 2.5 mm), 4× M2.5×6 rear screws, 1× Cherry MX Green switch (`MX1A-F1NW` 5-pin or `MX1A-F1NN` 3-pin), 0.5 mm foam tape, and a 2-pin SH1.0 cable.

1. Press the inserts into both ends of the four corner posts, the two ceiling bosses and the two inner bracket holes (`±12 mm`).
2. Snap the Cherry MX Green switch down into the `14 × 14 mm` plate cutout in the bracket, then seat the button board underneath (M2.5×6) so the switch pins click into the Kailh hot-swap socket.
3. Push the button cap up into the ceiling hole from inside, align its `+` cross socket onto the MX stem, and screw the bracket up to the ceiling bosses (M2.5×8).
4. Connect the button cable, then fix the main board and baffle grid to the posts from the front (M2.5×8).
5. Lay the acrylic on the baffle, run foam tape around its hidden edge and snap on the bezel.
6. Fit the rear cover and plug USB-C straight into the recessed bay (`RST` lower pinhole, `BOOT` upper pinhole).
