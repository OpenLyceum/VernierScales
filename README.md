# Vernier Scales

[![CI](../../actions/workflows/ci.yml/badge.svg)](../../actions/workflows/ci.yml)

**[Launch the simulation](https://openlyceum.github.io/VernierScales/)**

An interactive simulation about reading vernier calipers — and about the vernier principle in
general — built with [SceneryStack](https://scenerystack.org/), Vite 8, TypeScript 7, and Biome 2.

A vernier scale reads a fraction of a division by sliding a second scale, whose divisions are
slightly a different size, against the first. Only one pair of lines ever coincides, and which pair
it is gives you the fraction. This sim takes that one idea and follows it from bare scales to real
instruments. The physics and the reading procedure are written up for teachers in
[`doc/model.md`](doc/model.md).

## Features

Four screens:

- **Vernier Principle** — two bare scales. Choose direct, retrograde or extended geometry and any
  number of divisions, slide the vernier, and watch the coincidence move.
- **Caliper** — a caliper measuring a workpiece with its outside jaws, inside jaws, depth rod or
  step faces, at five different scales, with an optional zero error and a true-value readout.
- **Instruments** — a vernier micrometer (vernier on a rotating thimble) and a bevel protractor
  (circular scale, least count five arcminutes).
- **Practice** — a game, in the PhET `vegas` style: choose a level, read five instruments, type the
  answers, collect points and stars. Metric, imperial, and a level where the tool is miscalibrated.

Imperial is covered properly: decimal-inch calipers reading 0.001 in and 0.0005 in, and
fractional-inch ones reading 1/128 in and 1/64 in whose answers are reduced mixed fractions.

- Every reading shown as its decomposition — main-scale part, coincident line, least count — not
  just as a finished number
- Wide and magnified views of the scales, because a vernier is read from the pattern across many
  marks and confirmed at one
- Full keyboard control in the instrument's own increments: arrows move one least count, Page
  Up/Down one main division
- Live screen-reader descriptions that name which line coincides — the one thing a non-visual user
  cannot otherwise get
- English, Spanish, and French localization, with locale-aware decimal separators
- Default and projector color profiles
- Progressive Web App (installable, offline-capable)

## Quick Start

```bash
npm install
npm run icons    # generate PNG icons from public/icons/icon.svg
npm start        # dev server → http://localhost:5173
```

Requires Node 26+.

## Scripts

| Command | Description |
|---|---|
| `npm start` / `npm run dev` | Start Vite dev server |
| `npm run build` | Type-check + production build → `dist/` |
| `npm run build:single` | Type-check + self-contained single-file HTML build |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run Vitest unit tests (includes memory-leak suite) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:fuzz` | Playwright fuzz smoke: pointer (`?fuzz`) + keyboard (`?fuzzBoard`), with `?ea`, 30s each |
| `npm run test:fuzz -- 90` | Same fuzz for 90 seconds (`--duration 90` or `FUZZ_DURATION=90` also work) |
| `npm run test:fuzz:quick` | Shorter fuzz smoke (10s) |
| `npm run test:fuzz:long` | Longer fuzz smoke (300s) |
| `npm run test:soak` | By-hand leak soaks: headless, then browser |
| `npm run test:soak:headless` | Headless soak only (`tests/soak/headless.soak.ts`) |
| `npm run test:soak:browser` | Browser soak only (`tests/soak/browser.spec.ts`) |
| `npm run test:architecture` | Node tests of the dependency-cruiser and Biome plugin rules |
| `npm run test:browser` | Run the sim's Playwright specs in `tests/browser/` |
| `npm run check` | TypeScript type check (sources, scripts and tests) |
| `npm run watch` | TypeScript type check in watch mode |
| `npm run lint` | Biome check (warnings fail too) |
| `npm run check:unused` / `npm run knip` | Report unused files, exports, and dependencies (also a required CI step) |
| `npm run check:architecture` | dependency-cruiser layer and cycle rules on `src/` (also in pre-push, release and CI) |
| `npm run format` | Auto-format all files |
| `npm run fix` | Lint + auto-fix |
| `npm run icons` | Regenerate PNG icons from `public/icons/icon.svg` |
| `npm run release` | `check && lint && check:architecture && build && test`, then version patch + push tags |
| `npm run clean` | Remove `dist/` |

## Tech Stack

| Tool | Version | Purpose |
|---|---|---|
| [SceneryStack](https://scenerystack.org/) | ^3.0.0 | Simulation framework |
| [Vite](https://vitejs.dev/) | ^8 | Build tool + dev server |
| [TypeScript](https://www.typescriptlang.org/) | ^7 | Type-safe JavaScript |
| [Biome](https://biomejs.dev/) | ^2.5 | Linting + formatting |
| [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) | ^2 | PWA + service worker |

## License

GNU Affero General Public License v3.0 or later — see [OpenLyceum org license](https://github.com/OpenLyceum/.github/blob/main/LICENSE).

## Contributing

See [OpenLyceum contributing guidelines](https://github.com/OpenLyceum/.github/blob/main/CONTRIBUTING.md).
Report bugs via GitHub Issues; use org issue templates.
