# Botscreen CRT-16: handoff

State on `main` (v2.2 silkscreen). Design files only: no board has been built, nothing has been printed, and there is no firmware.

## What it is

A 92 × 92 × 74 mm desk display: 16 × 16 amber LEDs, ESP32-C3-MINI-1, two IS31FL3731 drivers (I2C `0x74`, `0x77`), 5 V USB-C with 5-line ESD and soft-start overcurrent protection. Boards are tscircuit (TypeScript), the case is `@jscad/modeling`. All dimensions are shared through `src/shared/geometry.ts`.

| Path | Contents |
|---|---|
| `src/boards/` | main board (4-layer, 303 parts), baffle grid, backplate, button board (2-layer, `32 × 24 mm R=4`, 2 parts) |
| `src/routing/plane-router.ts` | custom router for the main board (reserves `inner1` as unbroken GND plane) |
| `src/case/botscreen-case.ts` | all 5 printed parts and the 2.8 mm acrylic |
| `scripts/verify.ts`, `verify-gerbers.ts`, `verify-case.ts` | 49 board checks, 6 raw-Gerber CAM checks, 12 case fit & Gerber sweep checks |
| `dist/` | generated manufacturing files; never edit by hand |

## What changed since `b7acc25` / `d383bce`

### Main board & component footprints
| Problem | Fix |
|---|---|
| No USB-C ESD or short-circuit / hot-plug inrush protection (`74.3 µF` directly on raw VBUS) | Added `2× USBLC6-2SC6` (`C7519`, `D_ESD1`/`D_ESD2`) + `SY6280AAC` (`C55136`, `U5`) soft-start `~1.33 A` eFuse (`R_ILIM = 5.1 kΩ`), splitting `VBUS_RAW` (`1 µF` `C_VBUS_IN`) from protected `VBUS`. `D_ESD2.VBUS` left floating intentionally so cold-plug CC cannot clamp below `0.85 V`. |
| `J1` (`C3151749`) missing 2× plastic locating peg NPTH holes (`±3.75, 0`) | Added `Ø0.65 mm` NPTH holes to `TypeC16pVert.tsx`, `r = 0.65 mm` 4-layer keepouts on `main-board`, and `Ø1.0 mm` peg relief holes on `baffle-grid`. |
| NPTH mounting-hole pours at `0.20 mm` clearance (below JLCPCB's `0.25 mm` 4-layer inner rule) | Added 4× `r = 1.7 mm` circular keepouts on all 4 layers (`0.35 mm` drill-to-pour clearance). |
| 42 silkscreen-over-pad mask collisions across `main-board` (34) and `button-board` (8) | Replaced closed pad-crossing silkscreen boxes with clear end/side bars in `generate-components.ts` and moved `button-board`'s `PIN1:BTN PIN2:GND` label to `y = 4.5 mm`. |
| Rattle-prone loose cap resting `0.1 mm` above SMD `TS-1187A` tactile switch | Upgraded `button-board` (`32 × 24 mm, R = 4 mm`) to a single-sided bottom-mounted **Kailh `CPG151101S11-16` (`C41430893`)** MX hot-swap socket + 5-pin NPTH holes (`Ø4.05` + `2× Ø1.75 mm`). Rounded `botscreen-button-bracket.stl` (`50 × 5 × 24 mm, R = 4 mm`) integrates a `14 × 14 × 1.5 mm` Cherry MX snap-in plate with `3 mm` full-height front/back stiffening rails, and `botscreen-top-button-cap.stl` seats on Cherry's datasheet `3.6 mm` (`+15.2 mm` above PCB) `+` cross-stem with an `Ø15.2 mm` underside housing recess (`80 cN` steel spring, `4.0 mm` travel, zero rattle). |
| Bottom silkscreen version stale | Updated to `BOTSCREEN CRT-16 v2.2 \| 0x74 / 0x77`. |

### Case & repo
| Problem | Fix |
|---|---|
| Tight `0.40 mm` rear USB bay clearance to bottom corner posts & floor | Shrunk `USB_BAY` (`xHalf: 26.4`, `yMin: -37.6`, inner corner radius `1.8 mm`) for `1.00 mm` FDM clearance. |
| Blind `5.4 mm` air gap behind `RST`/`BOOT` pinholes | Added `Ø4.0 mm` guide barrels extending from the bay floor to `z = -3.1 mm` (`0.55 mm` short of the switches). |
| Missing runtime deps in `package.json` | Listed `@jscad/modeling` (`^2.13.0`) and `circuit-json-to-gltf` (`^0.0.169`). |
| Throwaway Gerber netlist script wasn't committed | Added permanent `npm run verify:gerbers` (`scripts/verify-gerbers.ts`). |

### Previously fixed in `d383bce` (kept intact)
- All 256 `C965802` LED pads swapped (`pin2`/cathode at `-X`, matching EasyEDA library; `CPL Rotation = 0`).
- Solid unbroken `inner1` GND plane + `bottom` GND fill via `plane-router.ts`.
- Outer-layer power widths (`VBUS_RAW` / `VBUS` `0.6 mm`, `V3V3` `0.4 mm`, short `0.3 mm` pad necks).
- `100 nF` decoupling caps within `4 mm` of `U1`/`U3`/`U4` supply pins.
- USB-C current sensing: `CC1 → 10 kΩ → IO1`, `CC2 → 10 kΩ → IO3` (`R_ADC1/2`, `C_ADC1/2`).
- Webbed corner posts, rear cover cable bay, separate `botscreen-button-bracket.stl`, `Ø5.2 mm` acrylic screw-head holes, `R = 9.5 mm` bezel opening, watertight STL exporter.

## Decisions to keep unless there is a reason

- **Keep `D_ESD2.VBUS` floating.** Connecting pin 5 to `VBUS_RAW` or `VBUS` forward-biases the internal steering diode at cold plug-in and clamps `CC` below `0.85 V`, blocking 3 A USB-C sources.
- **Keep the 10 kΩ in each CC line.** Wired directly, an unpowered ESP32 can clamp CC low enough that a 3 A source never turns VBUS on.
- **Keep `J1`'s `Ø0.65 mm` NPTH holes and `baffle-grid`'s `Ø1.0 mm` reliefs.** Without them, `C3151749`'s plastic pegs will not seat flat.
- **Keep `inner1` free of traces.** Both `verify.ts` and `verify-gerbers.ts` enforce it.
- **Keep CPL rotation and LED pads in step.** Changing one alone reverses every LED.
- **Keep `npm run verify:gerbers` passing** after any footprint, keepout, or routing change.

## Verified (latest run)

- `npm run verify` — **49/49 passed** (0 errors, 21 `@tscircuit/checks` rules, LED polarity, `VBUS_RAW`/`VBUS`/`V3V3` widths, `U5` + `D_ESD1`/`D_ESD2` + `1–10 µF` `VBUS_RAW` cap, `D_ESD2.VBUS` floating, pour antenna & `≥ 0.30 mm` NPTH clearance, `baffle-grid` `J1` peg reliefs, `303` BOM/CPL parts).
- `npm run verify:gerbers` — **6/6 passed** directly from exported manufacturing files:
  - All 4 `*-gerbers.zip` archives match their `gerbers/` folders byte-for-byte.
  - All 4 `Edge_Cuts.gbr` files have exact closed polygons (`1`, `261`, `2`, `1`; 0 unclosed).
  - 4-layer `main-board` (`drill-L1-L4.drl`, `463` vias + `4` slots) and 2-layer `button-board` (`drill-L1-L2.drl`) rasterized at `40 µm`: **0 missing pads, 0 opens, 0 shorts**.
  - **0 copper pixels** in `ANTENNA_KEEPOUT` on all 4 layers, **0 trace draws** in `In1_Cu.gbr`.
  - `drill_npth.drl` has **6 NPTH holes** (`4× 2.70 mm` + `2× 0.65 mm` at `±3.75, -33.50`) with `≥ 0.24 mm` copper clearance (`≥ 0.325 mm` actual).
  - All `463` vias tented on both sides; **0 silkscreen-over-pad mask collisions** on `main-board` and `button-board`.
- `npm run verify:case` — **12/12 passed** (includes real `Edge_Cuts.gbr` 3D insertion sweeps with sharp-square negative control, `>= 0.35 mm/side` front-pocket slip-fit margin via `80.8 × 80.8 mm, R = 8.4 mm`, datasheet MX stem/stroke clearance and bracket stiffening-rail checks, `>= 0.95 mm` bay clearances, and `0.55 mm` paperclip guide gap); all 6 binary STLs watertight (`0` unmatched edges).
- Key post-reroute metrics: `VBUS_RAW` = `31.24 mm`, `VBUS` = `131.57 mm` (100% `bottom`), `V3V3` = `167.21 mm`, `USB_DP` = `54.52 mm`, `USB_DN` = `60.08 mm` (`5.56 mm` skew).

## Not verified (must check before ordering / on hardware)

- **JLCPCB 3D SMT placement preview** — visually confirm bottom-side rotations and offsets before checkout:
  - `U1` (`ESP32-C3-MINI-1-N4`, `C2838502`): exported `Bottom, 270°`; EasyEDA 3D origin is shifted `+2.715 mm` toward the antenna.
  - `U2` (`AP2112K-3.3`, `C23380830`), `U5` (`SY6280AAC`, `C55136`), `D_ESD1`/`D_ESD2` (`USBLC6-2SC6`, `C7519`): EasyEDA 3D models carry `90°` rotations and origin offsets (check pin-1 dots against copper/silkscreen).
  - `U3`/`U4` (`C2940545`), `J1` (`C3151749`), `J_BTN` (`C7430444`), and the `0603`/`0805` passives.
  - On `button-board`: `HS_SW1` (`CPG151101S11-16`, `C41430893`, `Bottom, 0°`) and `J_BTN` (`C7430444`, `Bottom, 0°`) — confirm hot-swap socket barrel alignment over the `Ø3.0 mm` NPTH holes.
- **Physical hardware:** LED brightness/color, heat, Wi-Fi range, USB enumeration, CC readings, ESD/short-circuit trips.
- **Component heights in `verify-case.ts`:** `J1` (`10.0 mm`) and service switches (`2.0 mm`) from part names; Cherry MX stem/shoulder/travel (`15.2 / 11.6 / 4.06 mm`) from Cherry's MX datasheet; `HS_SW1` (`2.2 mm`), `J_BTN` (`4.0 mm`), and remaining passives/ICs are rounded-up estimates.
- **Printed fits:** bezel snaps, `0.2 mm` button cap bore clearance per side, Cherry MX `+` stem press-fit (`4.2 × 1.3 mm` socket on nominal `4.10 × 1.17 mm` stem) and `14.0 × 14.0 mm` switch-plate snap fit (printer-dependent — test-print cap & bracket first), foam compression, rear bay supports (bridge `56 mm` up inside bay when printed rear-face-down).

## Known gaps

1. **No firmware yet.** Nothing limits LED brightness today (all 256 LEDs full drive ≈ `0.8 A` + ESP32 > `500 mA`). Use CC thresholds in `README.md` and keep brightness capped regardless of source.
2. **No USB Power Delivery negotiation** (5 V current level via CC only; `SY6280AAC` abs max `6 V`).
3. **USB D+/D− not impedance-controlled** (`0.18 mm`, `54.5`/`60.1 mm`, `USB_DN` partly on `inner2`/`top`; fine for `12 Mbit/s` FS, untested).
4. **Small isolated slivers in the `bottom` GND fill** (electrically connected via GND vias; harmless, fab may query).
5. **`backplate` PCB is unused with the printed case** (kept for bare-stack builds).
6. **README renderings refreshed** (`assets/{hero,desk,exploded,rear-bay}.jpg`) to showcase the rounded bezel, 4-hole acrylic, button bracket, webbed corner posts, and recessed rear USB-C cable bay. *(Note: studio illustrations, not CAD screenshots.)*
7. **Other dependencies in `package.json` still use `latest`** (`npm ci` with the lockfile reproduces the tested versions).
8. **TypeScript `tsc` has pre-existing prop/geometry type errors** (`tsx` executes scripts cleanly).

## Working on it

```bash
npm ci
npm run verify && npm run verify:gerbers && npm run verify:case   # baseline: 49 / 6 / 12
# edit src/
npm run export           # ~1 min; writes dist/
npm run export:3d
npm run export:case
npm run verify && npm run verify:gerbers && npm run verify:case
```

If parts are added, update the expected counts in `scripts/verify.ts` (`303` total, `47` bottom).
