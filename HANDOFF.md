# Botscreen CRT-16: handoff

State at commit `d383bce` on `main`. Design files only: no board has been built, nothing has been printed, and there is no firmware.

## What it is

A 92 × 92 × 74 mm desk display: 16 × 16 amber LEDs, ESP32-C3-MINI-1, two IS31FL3731 drivers (I2C `0x74`, `0x77`), 5 V USB-C. Boards are tscircuit (TypeScript), the case is `@jscad/modeling`. All dimensions are shared through `src/shared/geometry.ts`.

| Path | Contents |
|---|---|
| `src/boards/` | main board (4-layer), baffle grid, backplate, button board (2-layer) |
| `src/routing/plane-router.ts` | custom router for the main board |
| `src/case/botscreen-case.ts` | all printed parts and the acrylic |
| `scripts/verify.ts`, `scripts/verify-case.ts` | 47 board checks, 10 case fit checks |
| `dist/` | generated manufacturing files; never edit by hand |

## What was wrong and what changed

### Main board
| Problem | Fix |
|---|---|
| All 256 LEDs reversed: pads did not match supplier part C965802 (pad 1 = cathode, at −X) | Pads swapped in `main-board.tsx`; CPL rotation stays 0 |
| No ground plane | Solid GND plane on `inner1` with no traces, GND fill on the back |
| Supply traces 0.15–0.18 mm | VBUS 0.6 mm, V3V3 0.4 mm, outer layers only, 0.3 mm necks at fine-pitch pads |
| 100 nF capacitors ~13 mm from the driver supply pins | Within 4 mm, bulk capacitors alongside |
| No way to know what the USB source can supply | CC1 → `IO1`, CC2 → `IO3` (`R_ADC1/2`, `C_ADC1/2`) |

Estimated VBUS resistance from J1 (before the CC sensing re-route): U3 226 → 48 mΩ, U4 181 → 12 mΩ.

### Case
| Problem | Fix |
|---|---|
| Four corner posts touched no wall | Webbed into the corners along their full length |
| USB-C socket ~52 mm short of the rear cover | Open cable bay in the rear cover, with RST/BOOT pinholes in its floor |
| Button cap blocked by its own screw posts | Separate `botscreen-button-bracket.stl`, fitted after the cap |
| No room for PCB screw heads, acrylic unsupported | Heads sit in 4 new Ø5.2 mm acrylic holes; acrylic rests on the baffle, foam tape behind the bezel |
| STLs had unmatched edges | Exporter now refuses to write a mesh that is not watertight |

The bezel opening radius went from 6.5 to 9.5 mm to hide the top screw heads. Assembly steps and hardware are in the README.

## Decisions to keep unless there is a reason

- **Keep the 10 kΩ in each CC line.** Wired directly, an unpowered ESP32 can clamp CC low enough that a 3 A source never turns VBUS on.
- **Keep `inner1` free of traces.** The checks enforce it.
- **Keep CPL rotation and LED pads in step.** Changing one alone reverses every LED.
- **The stock tscircuit router did not finish** (stopped after 580 s) with `inner1` reserved. The custom one takes about a minute.
- **The router is sensitive to placement.** Capacitors placed too close to U3/U4 trap `LED_SDB`/`LED_INTB` and it stops with "unresolved conflicts" naming the nets. Move parts before tuning it.
- **Fix the source, then re-export.** `scripts/export.ts` rebuilds all four boards; `export:3d` rebuilds the GLBs from `dist/*/*.circuit.json`.

## Verified, and how

- `npm run verify` 47/47 and `npm run verify:case` 10/10. The LED, plane, width and capacitor checks fail on the original board, and the fit check caught six deliberate faults. The new CC check was not tested that way.
- Connections rebuilt from the exported Gerbers by a separate throwaway script (not in the repo): no opens, no shorts, no copper in the antenna area.
- The Gerber zip matches the Gerber folder. All six STLs are watertight, single solids.

## Not verified

- Anything on hardware: LED brightness and colour, heat, Wi-Fi range, USB data, CC readings.
- JLCPCB's placement preview, especially bottom-side rotations of U1–U4, J1 and the four `ADC` parts.
- Component heights in the fit check: J1 (10.0 mm), the service switches (2.0 mm) and the button (1.5 mm) come from part names; the rest are rounded-up estimates.
- Printed fits: bezel snaps, 0.2 mm button clearance per side, foam compression.

## Known gaps

1. **No firmware.** Nothing limits brightness today. All LEDs at full drive draw about 0.8 A plus the ESP32, more than a 500 mA port supplies. The owner never wants full brightness, whatever the source. CC voltage thresholds are in the README.
2. **No USB Power Delivery negotiation.** CC sensing reads the 5 V current level only.
3. **No ESD protection or fuse** on the USB-C input.
4. **USB D+/D− are not impedance controlled** (0.18 mm traces, about 50–57 mm long, partly on `inner2`, measured before the CC sensing re-route). Probably fine at the ESP32-C3's 12 Mbit/s, but untested.
5. **Small isolated slivers in the back GND fill.** Harmless electrically; the fab may ask about them.
6. **`backplate` PCB has no place in the printed case**; the rear cover replaces it.
7. **README images show the old bezel and case.**
8. **Dependencies are set to `latest`** in `package.json`, and `@jscad/modeling` is not listed there although the case code imports it. Use `npm ci` with the lockfile (tested with Node 24.18, `@tscircuit/core` 0.0.2559) and pin versions before upgrading.
9. **Type errors remain** when running `tsc` (tscircuit prop types and jscad geometry types). Scripts run through `tsx`, which ignores them.

## Working on it

```bash
npm ci
npm run verify && npm run verify:case   # baseline: 47 and 10 passing
# edit src/
npm run export        # about 1–2 minutes; writes dist/
npm run export:3d
npm run export:case
npm run verify && npm run verify:case   # both read dist/, so export first
```

If parts are added, update the expected counts in `verify.ts` (298 total, 42 on the bottom).
