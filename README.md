# botscreen

A tiny rounded-cube 16×16 amber dead-front desk display designed in TypeScript with [`tscircuit`](https://tscircuit.com/) and [`@jscad/modeling`](https://openjscad.xyz/).

![Botscreen CRT-16](assets/hero.jpg)

## Specs

- **Form factor:** `92 × 92 × 74 mm` rounded cube with `5.4 mm` walls and clip-over front bezel
- **Display:** `16 × 16` (256) 590 nm amber 0603 LEDs behind `2.8 mm` black diffusion acrylic
- **Brains:** `ESP32-C3-MINI-1` + dual `IS31FL3731` LED drivers (`0x74` / `0x77`)
- **I/O:** Rear-facing USB-C (`5V`, native USB)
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
  - `botscreen-acrylic-panel.stl`

## Commands

```bash
npm install
npm run export       # Build & export Gerbers, BOM, CPL, SVGs for all 4 PCBs
npm run verify       # Run 42 ERC/DRC, charlieplex, keepout & alignment checks
npm run export:case  # Regenerate enclosure STLs into dist/case/
```
