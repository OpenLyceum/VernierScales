# Implementation Notes - Vernier Scales

Developer-facing notes on the architecture. The vernier principle and the instruments
themselves are documented for educators in [model.md](./model.md).

## Architecture Overview

Four-screen SceneryStack simulation. The shared core is a pure tick-arithmetic library
plus one reactive instrument model; each screen wraps that model in its own UI.

```
main.ts
  ├─ VernierPrincipleScreen   bare scales — geometry and division count are free
  ├─ CaliperScreen            caliper + workpiece (four jaw modes, five scales)
  ├─ InstrumentsScreen        micrometer (rotating thimble) + bevel protractor
  └─ PracticeScreen           vegas game: choose a level, read five instruments, score

src/common/model/
  ├─ vernier.ts               tick maths — EnumerationValue for VernierType; no axon/scenery/units
  ├─ VernierScaleSpec.ts      units, ten real-instrument presets, unit conversion
  ├─ VernierScaleModel.ts     reactive instrument: offset, reading, zero error, steps
  ├─ inchFraction.ts          exact reduction / format / parse of mixed inch fractions
  └─ readingFormat.ts         reading → text in decimal / fraction / angular; parse answers

src/common/view/
  ├─ VernierScaleNode.ts      the two combs, coincidence highlight, drag + keyboard
  ├─ VernierHotkeyData.ts     shared HotkeyData for vernier motion bindings
  ├─ createVernierKeyboardListener.ts  listener + step helper from those bindings
  ├─ ScaleViewsNode.ts        wide view + magnified view, paired
  ├─ ReadingReadoutNode.ts    reading shown as its decomposition
  ├─ readingProperties.ts     locale-aware reactive strings (all Intl use lives here)
  └─ VernierKeyboardHelpSection.ts   shared "Move the Vernier" help (`fromHotkeyData`)

src/caliper/ · src/instruments/ · src/principle/ · src/practice/
  each: model/, view/, *Screen.ts, keyboard help, screen summary
```

Data flows Model → View through AXON `Property` objects. The view never integrates
physics; the model never imports scenery. Tick maths in `vernier.ts` uses
`EnumerationValue` for the three geometries and otherwise has no axon or scenery
dependency; `inchFraction.ts` / `readingFormat.ts` / `VernierScaleSpec.ts` stay
fully unit-tested without scenery.

## Key design decisions

- **Everything is measured in ticks.** One tick is one least count. Coincidence is
  decided by integer arithmetic, not float comparison against an epsilon.
  `VernierScaleSpec` attaches physical units at the boundary; `VernierScaleModel`
  wraps the whole thing in Properties.
- **`coincidentIndex` is derived from the reading, never rounded independently.**
  `Math.round` breaks half-ties toward +∞, so `round(-x) ≠ -round(x)`; computing the
  two separately made a retrograde vernier highlight the line printed "8" while the
  readout said "9". There is a regression test named for this.
- **The three vernier types differ in geometry and numbering, never in what they
  read.** `readingTicks` is deliberately independent of `VernierType`.
- **True value and reading are separate.** `measurementProperty` holds the continuous
  true size in canonical units (mm or degrees). The reading quantises. That gap is
  the instrument's resolution (`readingErrorProperty`), exposed by "Show true value"
  on the Caliper screen — not an artefact to round away.
- **Zero error is added to the display and subtracted from the report.**
  `offsetTicksProperty` includes it (what the scales show); `readingTicksProperty`
  corrects it (what you should write down). The Practice screen's third level drills
  that correction.
- **Caliper modes are four dimensions of one workpiece**, not four objects. Switching
  jaws swaps which dimension is read without resetting the others.
- **Practice challenges snap to whole least counts.** A challenge whose true answer
  falls between readable values has no correct response to type. Resolution error is
  taught on the Caliper screen, not used as marking noise here.
- **Practice never highlights coincidence and is not draggable**
  (`highlightCoincidence: false`) — both would hand the student the answer.
- **Practice is a `vegas` game, and the model is a state machine.** `GameState` drives
  every visible difference between choosing a level, playing, and reading a result;
  the view holds no game state of its own. Scoring is the PhET standard — two points
  first try, one on the second, none after — and text that is not a reading at all is
  not an attempt at all.
- **Every user-visible number goes through `readingProperties.ts`**, keyed off
  `localeProperty`, so `23.14 mm` becomes `23,14 mm` in French/Spanish. Do not use
  `toFixed` for a value a user is meant to read off.

## Common components

- `VernierScalesPanel` — pre-themed panel; all control panels use it so projector-mode
  switching is automatic.
- `VernierScalesButtonOptions` / `VERNIER_SCALES_COMBO_BOX_OPTIONS` — flat button and
  combo-box option bundles (see `AGENTS.md`).

## View pitfalls specific to this sim

- **Scale faces follow the colour profile** — dark in default mode, light in
  projector, with ticks in the inverse shade (`scaleFaceColorProperty`,
  `scaleTickColorProperty`, `scaleLabelColorProperty`). Use these dedicated
  properties so marks track the face; the general `textColorProperty` does not.
- **Never pass `visible: false` alongside a `visibleProperty`.** Scenery applies
  `visible` after `visibleProperty` and writes it through, silently setting the
  caller's Property to false. Use a constant `new BooleanProperty(false)` instead.

## Accessibility

Each screen has a `*ScreenSummaryContent` with a live `currentDetailsContent`
`DerivedProperty` that names which vernier line coincides — the one thing a
non-visual user cannot otherwise get — plus explicit `pdomOrder`, localized
`accessibleName` strings on controls and graphics (including `TimerToggleButton`
in `PracticeLevelSelectionNode`), and per-screen keyboard help:

- `VernierPrincipleKeyboardHelpContent`, `CaliperKeyboardHelpContent`, and
  `InstrumentsKeyboardHelpContent` include the shared `VernierKeyboardHelpSection`
  for vernier motion. On `VernierScaleNode`, the pointer `DragListener` is
  pointer-only because the focusable scale target already handles Arrow,
  PageUp/PageDown, and Home/End motion through `createVernierKeyboardListener`
  (`VernierHotkeyData`), avoiding duplicate arrow-key bindings.
- `PracticeKeyboardHelpContent` presents a two-column help dialog with a
  Practice controls section (starting a level with Space/Enter, moving to the
  answer field with Tab, checking an answer with Space/Enter) alongside
  `BasicActionsKeyboardHelpSection`. The Practice answer field is a real PDOM
  `<input>` mirrored into a Property (`AnswerFieldNode`).

Full checklist: [Baton/ACCESSIBILITY.md](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).

## Testing

Requires Node ≥ 26 (`engines.node: ">=26"`). Fleet-standard Vitest layout under
root `tests/`, mirroring `src/`.

| Path | Covers |
|---|---|
| `tests/vernier.test.ts` | Tick arithmetic: geometry, coincidence, resolution, zero error |
| `tests/inchFraction.test.ts` | Fraction reduction, mixed-number formatting, parsing |
| `tests/VernierScaleSpec.test.ts` | Presets against the numbers stamped on the real tools |
| `tests/readingFormat.test.ts` | Locale separators, angular format, round trips |
| `tests/VernierScaleModel.test.ts` | Reactive state: unit switching, zero error, keyboard steps |
| `tests/PracticeModel.test.ts` | Challenge generation, marking, the state machine, scoring |
| `tests/memory-leak.test.ts` | WeakRef + `forceGC` dispose regression (fleet pattern) |
| `tests/soak/headless.soak.ts`, `tests/soak/browser.spec.ts` | Headless (`vitest.soak.config.ts`) and browser leak soaks (`npm run test:soak`) |
| `tests/fuzz/fuzz.spec.ts` | Playwright fuzz smoke via joist `?fuzz` (`npm run test:fuzz`) |
| `tests/architecture.node-test.ts`, `tests/biome-plugins.node-test.ts` | Architecture and Biome plugin checks (`npm run test:architecture`) |

Run `npm test` (plus `npm run test:soak`, `npm run test:fuzz`, `npm run test:architecture`).

## Multi-screen simulations

Already four screens. To add another, see [SceneryStackTemplate `doc/multi-screen.md`](https://github.com/OpenLyceum/SceneryStackTemplate/blob/main/doc/multi-screen.md) §
"adding a second screen by hand": mirror an existing screen folder, add screen-name
and `a11y.<screen>` keys to all three locale files, add a `StringManager` getter, add
an icon factory in `VernierScalesScreenIcons.ts`, and register it in `main.ts`.
(`scaffold-screens` was a one-shot template script and has been removed.)

## PWA

After `npm run build`, the sim is installable offline via Workbox
(`dist/manifest.webmanifest`).
