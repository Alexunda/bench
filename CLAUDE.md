# CLAUDE.md — Bench

Bench is an offline-capable web app for first-semester Elektroteknologi at DTU Lyngby:
part calculator suite, part interactive simulator, part formula reference. It is a
learning and bench-work tool. **It is not a SPICE simulator and must never grow into one.**

Full spec and phase plan: `docs/BRIEF.md`.
Re-read this file at the start of every session.

---

## Machine rules (macOS, MacBook)

### Python environments — read before any package operation

This machine has Miniforge. The conda `base` environment holds DTU's pinned course
packages (Python 3.12: dtumathtools, pandas, scipy, statsmodels, uncertainties) and the
terminal auto-activates `base` on launch.

**`base` is off-limits:**

- NEVER run `pip install`, `conda install`, `uv pip install --system`, or any package
  operation while `(base)` is active.
- If a command would install into `base`, stop and tell Alexander instead of running it.
- Breaking `base` breaks his coursework. This is a hard constraint, not a preference.

**Every project gets its own isolated environment.**

- `uv` manages its own Python interpreter and its own `.venv`, fully independent of conda.
  Use `uv` for any Python work.
- Never activate a venv with `source .venv/bin/activate` — use `uv run`.
- `pip`, `poetry`, `pipenv` and `python -m venv` can reach into base. Do not use them.
- Do not use conda for project work at all. Conda on this machine belongs to DTU only.

### Before the first install in any project

Verify isolation and report back:

```
which python3
echo $CONDA_DEFAULT_ENV
```

If `$CONDA_DEFAULT_ENV` is `base` and no project `.venv` exists yet, create one first.
Never install into whatever environment happens to be active.

> Checked 2026-08-28: `which python3` → `/Users/alexandermikkelsen/miniforge3/bin/python3`
> (conda base). Bench is a Node/TypeScript project and needs no Python, so no Python
> install is planned. If that changes, `uv init` + `uv run` in this folder — never base.

### Node toolchain

- Node v26.5.0 and npm via Homebrew (`/opt/homebrew/bin`). `git` and `uv` present.
- **`pnpm` and `corepack` are not installed.** The workspace requires pnpm; installing it
  is a prerequisite for Phase 0 and needs Alexander's approval (see "Open decisions").
- Node is Homebrew-managed and unrelated to conda. Node work cannot damage `base`.

---

## Architecture rules (non-negotiable)

1. **`packages/core` is pure TypeScript: zero runtime dependencies, no React.** All physics,
   units, solving and validation lives there. It must run under a plain Node script, so it
   can later be reused by Study Hub or a CLI.
2. **`apps/web` is UI only.** A formula never appears in a component. If a component needs a
   number computed, it calls core.
3. **Tools are data, not code paths.** Each tool is a manifest object in a registry: id,
   `da`/`en` names, category, DTU course, relations, input fields, visualisations. Adding a
   tool means adding _one file_. If it also requires touching routing, navigation or search,
   the architecture is wrong — fix that before continuing.
4. **One number type.** Every quantity in core is `Quantity { value: number; unit: Unit }`.
   A raw `number` never crosses a module boundary. No component formats a number itself;
   formatting is a core function.
5. **No hardcoded strings in components.** `da` and `en` locale files exist from day one,
   even while the Danish translation is incomplete.
6. **Tests before UI for anything in core.** Table-driven Vitest tests with textbook values.

## Stack

**Installed and in use.** `packages/core` has **zero** runtime dependencies, by rule.

| Where      | What                                                                                                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| both       | TypeScript 5.9 strict · Vitest · ESLint 9 flat config · Prettier · pnpm 11 workspaces                                                                                      |
| `apps/web` | Vite 7 · React 19 · Tailwind 4 (`@theme`, tokens as CSS variables) · KaTeX · Zustand · IBM Plex Sans/Mono self-hosted via `@fontsource` · jsdom + `@testing-library/react` |

**Named in the brief but NOT installed yet** — do not assume these exist:

- `vite-plugin-pwa`. Offline and installability are Phase 8.
- Any canvas, animation or state-machine library. Phase 5 wrote its own scope, driver and
  models without one; ask before adding one.

Routing is hand-rolled hash routing, not a router (ADR 0011). Tool state lives in the URL;
`localStorage` holds only theme and locale.

**Never add a dependency without asking first.** Justify it in one line.

## Cross-cutting core infrastructure

Built in core _before_ any calculator, because every calculator depends on it:

- **Engineering-notation parser** — accepts `4k7`, `2u2`, `220n`, `1M5`, `3.3k`, `10 mA`,
  `0.001`, `1e-3`, `1R2`, `47R`, and comma as decimal separator (Danish keyboard).
- **E-series module** — E6/E12/E24/E48/E96/E192: nearest value above/below/closest,
  percentage error, and best two-resistor series/parallel combination when single-value
  error exceeds threshold. Appears automatically on every component-value result.
- **Derivation objects** — a solve returns the relation used, symbolic LaTeX, substituted
  LaTeX, the result, and a one-sentence plain-language explanation. The UI renders these;
  it never constructs them.
- **Validation rules** — take a solved result set, return warnings with severity
  (dissipation over 80% of package rating, LED current over the part maximum, bus sag over
  5%, divider load within 10× of the lower leg, …). Rules live in core and are tested.

## Design direction

**Settled in Phase 3 — `docs/DESIGN.md` holds the palette, the type pairing, the layout and
the reasoning for every value. Read it before changing anything visual.** The summary:

Bench instrument, not dashboard: dense, legible, high-contrast, monospace numerals,
precisely aligned digits. **Numbers are the hero of every screen.**

- Tabular-figure monospace for all numeric readouts so digits do not jitter.
- 5–6 named palette tokens. Dark theme first, light theme supported.
- Visible keyboard focus everywhere; the whole app usable without a mouse.
- `prefers-reduced-motion` respected — simulator animation is the only motion that matters.
- Responsive to phone width (used in lecture halls).
- Avoid the default AI-app look (cream + serif + terracotta; near-black + acid green).
  Whatever palette is chosen must be justified from the subject matter in `docs/DESIGN.md`.

## Working agreement

- **One phase per session.** Never start the next phase's work.
- End of phase: tests pass, lint clean, typecheck clean, build succeeds → then _one_ commit.
- Commit at the end of a phase, never mid-phase.
- Update this file at the end of every phase: what exists, conventions, what's next.
- Record non-obvious decisions as short ADRs in `docs/adr/`.
- If a phase spec is ambiguous, **ask** — do not invent an answer.
- If a phase spec turns out to be wrong, fix `docs/BRIEF.md` in the same commit. Document
  and code must not diverge.
- If a session ends mid-phase, write remaining work under "In progress" below before stopping.
- Never commit an API key. Anything needing one goes through a local proxy, never the bundle.

## Traps to avoid

1. No general circuit solver. Fixed topologies, variable parameters. Writing a nodal
   analysis matrix means stop and ask.
2. No calculator formats its own numbers. One formatter, in core.
3. No formula duplicated between calculator, formula sheet and quiz generator. One
   definition, three consumers.
4. No API key in the frontend. A key in a client bundle is a published key.
5. Never ship the unloaded voltage divider without the loaded case — the single most common
   source of wrong answers in first-year circuit work.
6. Brightness is never linear in duty cycle. Perception is roughly a power law.
7. No Danish strings scattered through components "to be translated later".
8. Never skip the E-series layer. Returning `173.91 Ω` and stopping has done half the job.

## Course mapping

| Course                      | Tools                                                                                                                  |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 34600 Elektriske kredsløb 1 | Ohm/power, dividers, series/parallel, Thévenin/Norton, star-delta, RC/RL, reactance, filters, RMS, power bus simulator |
| 02138 Digital elektronik 1  | Number bases, logic gates, truth tables/K-maps, flip-flops and counters, fan-out, GPIO timing, logic analyser          |
| 02002 / 30010 Programmering | The project itself: TypeScript, testing, state, canvas rendering                                                       |
| Practical bench work        | LED resistor, colour code, E-series, battery runtime, conductor sizing, PWM, 555                                       |

## Repo layout

```
Electro/                        # folder name kept; packages are scoped @bench/*
├── CLAUDE.md                   # this file — read at the start of every session
├── package.json                # workspace root: scripts only, no app code
├── tsconfig.base.json          # strict options, shared by every package
├── eslint.config.js            # flat config; enforces core purity
├── .nvmrc                      # Node LTS pin (24), read by CI
├── .claude/launch.json         # dev server config for the preview tooling
├── scripts/check-core-purity.mjs
├── .github/workflows/ci.yml
├── docs/
│   ├── BRIEF.md                # the full spec and phase plan
│   ├── DESIGN.md               # palette, type, layout + the reasoning for every value
│   └── adr/                    # 0001–0015
├── packages/core/src/          # pure TS, zero runtime dependencies
│   ├── quantity/               # dimension, units, Quantity, arithmetic, prefixes,
│   │                           #   parse, format, format-latex
│   ├── eseries/                # series tables, nearest lookup, two-resistor search
│   ├── relations/
│   │   ├── types.ts            # Relation, Solution, Derivation, ValidationRule, SolveOutcome
│   │   ├── latex.ts solver.ts validation.ts registry.ts
│   │   ├── library/            # ohm, divider, thermal, led, network, battery, conductor,
│   │   │                       #   variables.ts (every VariableSpec lives here)
│   │   └── rules/index.ts      # ALL_RULES
│   ├── colourcode/             # band table + encode/decode        ─┐ deliberately NOT
│   ├── decibel/                # dB, dB(amplitude), dBm             ├─ relations or units
│   ├── conductor/awg.ts        # AWG lookup, copper/aluminium ρ    ─┘  (ADR 0012)
│   ├── perception/lightness.ts # CIE L* — perceived brightness, a function (ADR 0012)
│   ├── sim/                    # the Phase 5 kernel: types, rng, buffer, engine, trigger,
│   │   │                       #   measure, first-order.ts (exact integration, ADR 0015)
│   │   ├── bus/                # ladder.ts (the O(n) solve), bus.ts (config, sweep, lumpedRun)
│   │   └── models/             # sine, power-bus, gpio, pwm (ADR 0014)
│   └── test-support/close.ts   # expectClose — excluded from coverage
└── apps/web/src/
    ├── styles/tokens.css       # the real palette, both themes
    ├── i18n/                   # da.ts, en.ts, types.ts, locale.ts, LocaleProvider.tsx
    ├── state/preferences.ts    # zustand: theme + locale only
    ├── routing/hash.ts         # hand-rolled; route AND tool state in one URL
    ├── tools/
    │   ├── types.ts            # ToolManifest
    │   ├── registry.ts         # import.meta.glob over *.tool.ts and *.tool.tsx
    │   ├── ToolPage.tsx        # renders ANY manifest
    │   ├── presets/led.ts      # LED colours, shared by the calculator and two simulators
    │   └── *.tool.ts(x)        # fourteen tools, one file each
    ├── sim/                    # everything pure behind the instruments: acquire.ts (what the
    │                           #   face shows), geometry.ts, scope-settings.ts (URL keys),
    │                           #   cursor.ts, symbols.ts, links.ts, params.ts, theme.ts,
    │                           #   and useSimulation.ts — the only clock in the app
    ├── components/             # Readout, NumericField, ListField, DerivationPanel,
    │                           #   WarningBanner, ESeriesChip, Rail, CommandPalette, AppShell,
    │                           #   Math, Scope, LogicAnalyser, Multimeter, Transport,
    │                           #   CalculatorLink, LedGlyph, EdgeInspector, BusChart,
    │                           #   BlinkProgram
    └── test-support/           # render.tsx (renderWithLocale), setup.ts (cleanup)
```

## Commands

`pnpm verify` runs the whole gate in CI order: lint → typecheck → test → build → core purity.
Run it before every commit.

| Command                  | What it does                                                       |
| ------------------------ | ------------------------------------------------------------------ |
| `pnpm dev`               | Vite dev server for `apps/web`                                     |
| `pnpm build`             | Builds every package (core emits `dist/`, web emits a bundle)      |
| `pnpm test`              | Vitest across every package                                        |
| `pnpm typecheck`         | `tsc --noEmit` across every package                                |
| `pnpm lint`              | ESLint across the repo                                             |
| `pnpm format`            | Prettier write                                                     |
| `pnpm check:core-purity` | Asserts core has zero runtime dependencies and no platform imports |

## How core purity is enforced

Architecture rule 1 is checked three ways, all in CI (see ADR 0003):

1. ESLint `no-restricted-imports` on `packages/core/**/*.ts` bans React, `node:*` and the app.
2. `scripts/check-core-purity.mjs` asserts core declares no runtime dependencies.
3. CI imports the built `packages/core/dist/index.js` from a plain Node script.

The correct response to a failure is to remove the dependency, never to relax the check.

Note the asymmetry: the workspace consumes core from `src/` (so Vite and Vitest get live TS
with no build step), while `pnpm build` still emits `dist/` because the plain-Node smoke test
needs a real artifact.

## How to add a tool

**Create one file: `apps/web/src/tools/<id>.tool.ts`, exporting `tool`. Nothing else.**

```ts
import { someRelation, someRule, variables } from '@bench/core';
import type { ToolManifest } from './types.js';

export const tool: ToolManifest = {
  id: 'my-tool', // url slug: #/my-tool
  title: { da: '…', en: '…' },
  blurb: { da: '…', en: '…' },
  category: 'dc', // groups it in the rail
  courses: ['34600'],
  keywords: { da: ['…'], en: ['…'] }, // extra ⌘K search terms
  relations: [someRelation], // from core's registry, never redefined here
  rules: [someRule],
  variables: ['V', 'I'], // display order; each row is an input until derived
  parameters: [variables.P_RATING], // optional: datasheet inputs no relation solves for
  example: { V: '12V', I: '500m' }, // loaded on arrival, so no form is ever empty
  eSeries: 'E24',
};
```

The rail, ⌘K search, the route, the URL state, the readouts, the E-series chips, the warning
banners and the derivation panel all follow with no further edit. `registry.test.ts` iterates
every discovered tool and checks the manifest is well-formed.

Two things that would break the one-file rule and must not be done:

- **Do not write a formula in a manifest.** If the relation does not exist, add it to core
  first (see "How to add a relation") — that is a separate change to a separate package.
- **Do not add tool strings to the locale files.** Titles and blurbs live on the manifest.
  The dictionaries hold only what _core_ emits: relation names, explanations, warnings,
  variable labels, parse errors.

The dev server resolves the tool glob at startup, so restart it after adding a file.

---

## Testing conventions

Accumulated the hard way. Ignoring these produces failures that look like product bugs.

- **`expectClose`, never `toBeCloseTo`.** `toBeCloseTo` is absolute, and assertions here span
  1e-12 F to 1e12 Ω. `packages/core/src/test-support/close.ts`.
- **Web tests render through `renderWithLocale`** (`apps/web/src/test-support/render.tsx`),
  which resets preferences and supplies the locale provider.
- **Cleanup is explicit.** Testing Library's auto-cleanup only runs with `globals: true`,
  which this project does not use, so `test-support/setup.ts` calls `afterEach(cleanup)`.
  Without it every query finds several matches.
- **jsdom needs a real origin** for `localStorage`; `vite.config.ts` sets one. The
  preferences store also degrades to memory, because private windows and webviews can leave
  `localStorage` missing or make the accessor throw.
- **A readout splits its number across nodes.** `24.0 Ω` is `24`, `.0` and `Ω` in separate
  spans, so `getByText('24.0')` never matches. Query the integer slot.
- **Units usually appear twice** — once in the readout, once inside the rendered formula —
  so reach for `getAllByText` unless you mean uniqueness.
- **Locale keys must exist in both dictionaries.** `dictionaries.test.ts` enumerates every
  key core can emit, asserts both languages define it, and fails if the two key sets diverge
  or if a prose key is identical in both. It cannot see tool chrome or channel labels:
  `simulators.test.tsx` renders each simulator in both languages and fails on any raw key.
- **Vitest does not typecheck.** A test passes with a type error in it; `pnpm typecheck` is what
  catches that, which is why the gate runs both.
- **A simulator gets a long-run test, not just a short one.** Floating-point edge ambiguity
  passed a five-period test and read 2% high over two hundred periods. Count on-samples in
  every one of thousands of periods.

## Gotchas that have already cost time

- **`%` is LaTeX's comment character.** `\mathrm{%}` silently swallows the rest of a formula.
  `format-latex.ts` escapes it; anything new that reaches KaTeX must too.
- **`ch` column widths resolve against the element they are declared on.** Declared on a
  container in the sans face while the digits render larger in mono, the readout columns come
  out far too narrow and the unit lands on the last digit.
- **The tool glob resolves when the dev server starts.** Restart it after adding a tool file,
  or the new tool silently does not exist.
- **jsdom returns `null` from `canvas.getContext('2d')`.** Canvas rendering cannot be tested
  in the current setup; `requestAnimationFrame` does exist. Put the logic somewhere pure and
  test that instead.
- **The global `prefers-reduced-motion` rule in `index.css` only zeroes CSS animations and
  transitions.** It does not touch canvas or rAF, so anything drawing frames has to honour
  the preference itself.
- **Floating point shows up in goldens.** `0.045² × 100` formats as 202 mW, not 203. Prefer
  example values that are exact.
- **`parseQuantity` with only `defaultUnit` accepts any unit.** `defaultUnit` only fills in a
  missing one, so "5 A" in a volts field parsed as amperes and crashed every calculator in the
  solver. A field of one dimension passes `expectedUnit` as well.
- **The preview pane stops `requestAnimationFrame` while it is hidden**, and screenshots taken
  after scrolling come back blank. Check a canvas page with a tall `resize_window` viewport and
  no scrolling; time per-frame work by importing the real modules into the page
  (`/@fs/…/packages/core/src/index.ts`, `/src/sim/acquire.ts`) and running them there, warm —
  a run straight after a reload is JIT noise. Hash-only navigation does not reload the page.
- **Prettier reflows lines, so a scripted exact-string edit can silently match nothing.** Assert
  a match count of one.

## Status

**Phase 5 complete** (2026-09-15). Phases 0-4 complete (2026-08-28 / 29).

**Exists now:** fourteen tools — the ten Phase 4 calculators and four simulators.

| Tool                         | Notes                                                             |
| ---------------------------- | ----------------------------------------------------------------- |
| Ohm's law and power          | The reference implementation                                      |
| Voltage divider              | Unloaded **and** loaded, with the error between them as a readout |
| Resistor power and heating   | Dissipation feeds θJA rise; derating warning                      |
| LED series resistor          | Vf presets per colour; what the standard value really gives       |
| Resistor colour code         | Both directions, bands rendered — panel tool                      |
| Series and parallel networks | One list, both totals                                             |
| E-series finder              | Nearest single value and the best pair — panel tool               |
| Units and prefixes           | Prefix ladder, plus dB, dBm and AWG — panel tool                  |
| Battery runtime              | mAh or Wh, with a derating factor that is not optional            |
| Conductor sizing             | mm² primary, AWG as a secondary reading, drop warning             |

| Simulator        | What it teaches                                                                                        | Links to                   |
| ---------------- | ------------------------------------------------------------------------------------------------------ | -------------------------- |
| Signal generator | Peak, peak-to-peak and RMS on one sine; the phase's proof gate                                         | —                          |
| Power bus        | Source + cable + three taps; both operating points, where the watts go, add load until brownout        | `conductor-drop`           |
| GPIO blink       | The four-line program, commanded vs read-back logic, and real nanosecond edges zoomed in               | `led-resistor`             |
| PWM              | Perceived vs linear LED brightness; motor speed and discontinuous conduction; RC ripple vs closed form | `led-resistor`, `ohms-law` |

Every simulator shares the same instruments: an oscilloscope with a timebase limited to what the
record can show, a scale per channel, a trigger (source, slope, level, auto or normal) and two
cursors; a logic analyser on the same window; a multimeter; and a transport with slow motion
that says when the frame budget has slowed time down.

**1346 tests** — 869 core, 477 web. Core coverage 99.5% / 97.6% / 100% against the 95% gate;
every Phase 5 core module is at 100% on all four. Bundle **198.8 kB gzipped** against Phase 8's
200 kB — see the follow-ups.

**The acceptance criteria, as measured:**

- **60 fps.** Per-frame work — simulation, acquisition and painting at 2× — timed in the
  browser: under 1 ms at every default; the heaviest configuration a user can pick, the motor at
  20 kHz, 3.5 ms median and 13 ms worst. The preview pane was hidden, so this is work per frame
  rather than observed vsync intervals. The driver caps simulation at 8 ms a frame regardless.
- **Identical output for identical inputs and seeds.** A determinism test on `advance(n)` for
  every model, and long-run tests counting on-samples in each of thousands of periods.
- **Every simulator links to its calculator**, pre-filled, and a consistency test pins the two
  together. The PWM RC case has no calculator until Phase 7; BRIEF records the follow-through.

**In progress:** nothing.

### Conventions Phase 5 established

The kernel:

- **Simulated time is not wall time.** Each model declares the `dt` its physics needs; the
  speed multiplier maps wall time onto it, slow motion included.
- **Determinism is a claim about `advance(n)`**, never about the render loop, which takes however
  many steps the last frame bought.
- **A sample is a `number`; its unit lives on the `ChannelSpec`** (ADR 0013). Readings out of the
  kernel are still `Quantity`.
- **Integrate the closed form, not Euler** (ADR 0015). Every element is first order, so `relax`
  is exact at any `dt`, and the step becomes a question of resolution rather than accuracy.
- **A sample at t reports the step that starts at t.** PWM edges land on samples by construction
  (an 8-bit timer), so its switch state is integer arithmetic; float-scheduled programs are read
  half a step in.
- **Static physics comes from the calculators' relations**, solved once per configuration change
  and pinned by a consistency test (ADR 0014). `requireSolved`, never `?? quantity(0, …)`.
- **Measurement: levels and spans differ, and a frequency counter needs hysteresis.**
- **Smoke every simulator from plain Node against `dist/`.** It found the 335 Hz counter and the
  9%-high LED mean; the unit tests had passed both.

The instruments:

- **`acquire` decides what the face shows and is pure.** The canvas components only paint a
  `Frame`. The scope and the logic analyser read the same URL keys, so they share a window.
- **Scope settings are URL state** (`tdiv`, `trig`, `slope`, `tlvl`, `tmode`, `vdiv<n>`), stored as
  the text chosen and parsed in `scope-settings.ts`.
- **One stroked path per trace; `placeRecord` for a record shorter than the sweep.**
- **The canvas palette follows `data-theme` through a `MutationObserver`**, and a paused
  instrument repaints when a setting, theme or cursor changes — nothing else will ask it to.
- **The DOM re-renders at 150 ms; the canvases paint every frame.**
- **Autorange holds its scale** while a signal fits and fills 30% of the face, or it flickers.
- **The frame budget is time, not step count**, and an effective speed below 90% of the
  requested one is shown.

The simulators:

- **A simulator is a panel tool in the `simulation` category.** Its model is rebuilt only for
  what fixes the channels and timestep; everything else goes through `configure`, so dragging a
  duty cycle shows the filter settle instead of restarting it.
- **Invalid input keeps the worked example running and says so.** Never a white screen.
- **Measured readings use `wholePeriods`**, and the multimeter is handed the same window, so a
  readout and a meter never disagree in the last digit.
- **Changing a load kind clears channel-specific scope keys.**
- **No arithmetic in a tool file.** Program position, perceived brightness, the lumped run and
  every midpoint live in core or in `sim/`.

### Conventions Phase 4 established

- **Not everything is a unit.** dB is logarithmic and AWG is a lookup, so both are plain
  functions in their own core modules, never `Unit`. See ADR 0012.
- **Not every tool is a solver.** A lookup or converter declares `panel` and draws its own
  face, in a `.tool.tsx`. It still keeps state in the URL and still needs a worked example.
- **`annotate` on a manifest** adds one secondary line under a readout — the AWG equivalent
  of a cross-section — without `ToolPage` learning what it means.
- **List values are joined by `|` in the URL**, never a comma: a comma is a decimal
  separator on a Danish keyboard.
- **`m` is not a parseable unit symbol** — it is the milli prefix. Length fields get metres
  from `defaultUnit`.
- **Reuse a relation rather than restating it.** The conductor tool takes its voltage drop
  from `ohmsLaw`, because `V = I · R` is already written down once.

### Decisions worth not re-litigating

| Decision                                                                                      | ADR  |
| --------------------------------------------------------------------------------------------- | ---- |
| `R` is R-notation, never ronna; `K` is kilo only between digits; `E` is never infix           | 0004 |
| °C is an interval scale: `°C + °C` throws, `°C − °C` is K, `°C + K` stays °C                  | 0005 |
| Parser returns a result, arithmetic throws, `V / 0 A` is Infinity, formatter never throws     | 0006 |
| E6/E12/E24 tabulated, E48+ generated; E24 is deliberately not a subset of E48                 | 0007 |
| One LaTeX declaration rendered two ways; parenthesised squares; list term templates           | 0008 |
| Fixpoint solver, given-first preference, list variables input-only, all conflicts reported    | 0009 |
| Chrome is achromatic because colour is data; warm means hot; 6 chrome + 2 semantic tokens     | 0010 |
| Tools discovered by glob; manifests carry their own strings; hash routing, no router          | 0011 |
| dB and AWG are functions not units; a panel tool has no relations; lists join with `\|`       | 0012 |
| A sim sample is a base-unit number; the unit lives once on its channel                        | 0013 |
| Simulators take static physics from the calculators' relations and are pinned to them by test | 0014 |
| Exact first-order integration; 8-bit PWM; a sample reports the step that starts at it         | 0015 |

### How to add a relation

One file in `packages/core/src/relations/library/`, then one line in `registry.ts`. The
registry integrity tests check the rest.

### How to add a simulator

1. **A model** in `packages/core/src/sim/models/` implementing `SimModel`: fixed topology, exact
   integration, static quantities from existing relations via `solve()`. Tests: determinism on
   `advance(n)`, a long run counting edges per period, goldens against closed forms, and a
   consistency test against the calculator it will link to.
2. **A panel tool**, `apps/web/src/tools/<id>.tool.tsx`, `category: 'simulation'`. Build the model
   in a `useMemo` keyed only on what fixes channels and timestep, push the rest through
   `configure`, and pass `Scope` and `LogicAnalyser` a `ScopeBinding` with sensible defaults.
3. **Strings** under `ui.<tool>.*`, channel labels under `sim.channel.*`, in both dictionaries.
4. **A `CalculatorLink`** built with `calculatorHref`, carrying the simulator's own numbers.
5. **A smoke run** of the model from plain Node against `dist/`, before trusting the readouts.

**Next: Phase 6 — the learning layer.** Its kickoff asks whether the relation registry carries
enough metadata for a formula sheet and a quiz generator. Two things from Phase 5 bear on the
answer:

- **Simulators are not relations**, but they hold formulas outside the registry: the RC corner
  and the PWM ripple closed form, CIE L*, and the motor's `n = D − load`. ADR 0014 lists them.
  The sheet has to decide whether functions like L* and dB belong on it.
- **Relation `steps` are declared but unused** — they are what the step-by-step toggle expands.

## Known follow-ups (not blocking)

- **The bundle is 198.8 kB gzipped against Phase 8's 200 kB budget.** Everything loads up front:
  the tool registry's glob is eager (ADR 0011) and KaTeX is imported at the root. Phase 8 has to
  lazy-load KaTeX and code-split tool panels, or the budget is spent before it starts.
- **Components still format numbers in Phase 3–4 code** — `toFixed`/`toPrecision` in
  `unit-converter.tool.tsx`, `eseries-finder.tool.tsx`, `ESeriesChip.tsx` and the conductor
  tool's `annotate`. A rule 4 slip found in passing; none of the Phase 5 code does it.
- **Fixed in Phase 5, recorded because it predates it:** every unit-bound parse passed only
  `defaultUnit`, so a valid quantity in the wrong unit crashed every calculator during render.
  All call sites pass `expectedUnit`; a ToolPage test pins it.
- **The motor's torque constant, inertia and friction are fixed**, because none has a unit in the
  Phase 1 system. Exposing them means adding V·s/rad, kg·m² and N·m·s/rad first.
- **No git remote yet.** `.github/workflows/ci.yml` has never run. Same steps as `pnpm verify`.
- **ESLint 9 is npm-deprecated**; staying on 9 while `typescript-eslint` 8 and
  `eslint-plugin-react-hooks` 5 are aligned there. TypeScript 7 exists; repo is on 5.9.
- **`/run`** (`.claude/commands/run.md`) starts the dev server through the preview tooling and
  opens it, optionally at a named tool. The tool glob resolves at startup: restart after adding
  a tool file.
