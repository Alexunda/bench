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

**Named in the brief but NOT installed** — do not assume these exist:

- `vite-plugin-pwa`. Phase 8 hand-wrote the service worker instead (ADR 0024).
- `@types/node` in `apps/web`. The two Node calls the build plugins make are typed by hand in
  `apps/web/build/node.d.ts`; delete that file if the package is ever added.
- Any canvas, animation or state-machine library. Phase 5 wrote its own scope, driver and
  models without one; ask before adding one.

Routing is hand-rolled hash routing, not a router (ADR 0011). Tool state lives in the URL;
`localStorage` holds preferences and the practice log (ADR 0018). The service worker's cache holds
the build's own files and nothing else (ADR 0024).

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
├── scripts/                    # check-core-purity.mjs, check-budget.mjs (the 200 kB gate),
│                               #   make-icons.mjs (draws the app icon, SVG + PNGs)
├── .github/workflows/ci.yml
├── docs/
│   ├── BRIEF.md                # the full spec and phase plan
│   ├── DESIGN.md               # palette, type, layout + the reasoning for every value
│   └── adr/                    # 0001–0025
├── packages/core/src/          # pure TS, zero runtime dependencies
│   ├── quantity/               # dimension, units (incl. COUNT, ADR 0022), Quantity,
│   │                           #   arithmetic, prefixes, parse, format, format-latex
│   ├── eseries/                # series tables, nearest lookup, two-resistor search
│   ├── relations/
│   │   ├── types.ts            # Relation, Solution, Derivation, ValidationRule, SolveOutcome
│   │   ├── latex.ts solver.ts validation.ts registry.ts
│   │   ├── solutions.ts        # solutionKey, statementsOf, solutionSteps (ADR 0016)
│   │   ├── sweep.ts            # the same relations solved across a range — every curve (0021)
│   │   ├── library/            # ohm, divider, thermal, led, network, battery, conductor;
│   │   │                       #   7a: reactance, transient (τ, corner, step responses),
│   │   │                       #   filter, period, waveform, thevenin, star-delta, timer555,
│   │   │                       #   zener; 7b: logic (noise margin, fan-out), timing
│   │   │                       #   (critical path, synchronous, ripple counter);
│   │   │                       #   variables.ts (every VariableSpec lives here)
│   │   └── rules/index.ts      # ALL_RULES, incl. nonPhysicalResultRule (ADR 0021)
│   ├── colourcode/             # band table + encode/decode        ─┐ deliberately NOT
│   ├── decibel/                # dB, dB(amplitude), dBm             ├─ relations or units
│   ├── conductor/awg.ts        # AWG lookup, copper/aluminium ρ    ─┘  (ADR 0012)
│   ├── perception/lightness.ts # CIE L* — perceived brightness, a function (ADR 0012)
│   ├── digital/                # discrete values, not quantities (ADR 0022): word.ts (BigInt
│   │                           #   words, bases, two's complement, N Z C V), boolean.ts
│   │                           #   (functions, expressions), minimise.ts (exact SOP/POS),
│   │                           #   kmap.ts, gates.ts, flipflop.ts (characteristic tables)
│   ├── learning/               # sheet.ts (the generated formula sheet), practice.ts
│   │                           #   (problem generation and marking, ADR 0017)
│   ├── sim/                    # the Phase 5 kernel: types, rng, buffer, engine, trigger,
│   │   │                       #   measure, first-order.ts (exact integration, ADR 0015;
│   │   │                       #   τ and the corner moved to relations in 7a)
│   │   ├── bus/                # ladder.ts (the O(n) solve), bus.ts (config, sweep, lumpedRun)
│   │   └── models/             # sine, power-bus, gpio, pwm (ADR 0014), sequential (7b:
│   │                           #   SR latch, D, T, JK, ripple and synchronous counters)
│   └── test-support/close.ts   # expectClose — excluded from coverage
├── apps/web/build/             # Vite plugins, run at build time (ADRs 0023, 0024):
│                               #   tool-index.ts (virtual:tool-index, read from the tool files
│                               #   without running them), service-worker.ts + sw-template.js
│                               #   (dist/sw.js), node.d.ts (two hand-typed Node calls)
├── apps/web/public/            # manifest.webmanifest, icons/ (from scripts/make-icons.mjs)
└── apps/web/src/
    ├── main.tsx                # starts the dictionary and the linked tool, then renders
    ├── App.tsx                 # the route, the overlays, the shell's shortcuts, OpenTool
    ├── styles/                 # tokens.css (the real palette, both themes), index.css,
    │                           #   katex.css (loaded with KaTeX), contrast.test.ts
    ├── i18n/                   # da.ts, en.ts (each its own chunk), types.ts, locale.ts
    │                           #   (loadDictionary), LocaleProvider.tsx
    ├── keyboard/shortcuts.ts   # SHORTCUTS, the one table; useShortcut, the one listener
    ├── pwa/service-worker.ts   # registration and the update notice's state
    ├── state/                  # preferences.ts (theme, locale, course, step toggle, tourSeen)
    │                           #   and practice-log.ts (attempts + summarise), ADR 0018
    ├── routing/hash.ts         # hand-rolled; route AND tool state in one URL
    ├── tools/
    │   ├── types.ts            # ToolManifest, ToolVariant, ToolVisualiseProps
    │   ├── faces.ts            # activeFace, facesOf, exampleFor, switchVariant (variants)
    │   ├── registry.ts         # TOOLS (the index), loadTool (a lazy glob), ADR 0023
    │   ├── tool-index.d.ts     # the virtual module's type
    │   ├── ToolPage.tsx        # renders ANY manifest, its variants and its picture
    │   ├── presets/led.ts      # LED colours, shared by the calculator and two simulators
    │   ├── presets/logic-families.ts # 74HC/HCT/LS/LVC worst cases, cited TI datasheets
    │   └── *.tool.ts(x)        # thirty tools, one file each
    ├── plot/                   # pure chart and schematic arithmetic: axes.ts (scales, ticks,
    │                           #   ranges), format.ts (tick labels via core), waves.ts (drawn
    │                           #   waveforms, pinned to the relations), schematic.ts, useReveal,
    │                           #   gates.ts (ANSI symbols), levels.ts (logic-level diagram)
    ├── sim/                    # everything pure behind the instruments: acquire.ts (what the
    │                           #   face shows), geometry.ts, scope-settings.ts (URL keys),
    │                           #   cursor.ts, useInstrumentCursor.ts, symbols.ts, links.ts,
    │                           #   params.ts, theme.ts, and useSimulation.ts — the only clock
    ├── components/             # Readout, NumericField, ListField, DerivationPanel,
    │                           #   WarningBanner, ESeriesChip, Rail, CommandPalette, AppShell,
    │                           #   Math, Scope, LogicAnalyser, Multimeter, Transport,
    │                           #   CalculatorLink, LedGlyph, EdgeInspector, BusChart,
    │                           #   BlinkProgram, Plot (static charts), Schematic,
    │                           #   AcquisitionControls (timebase + trigger, scope or analyser),
    │                           #   katex.ts + katex-loader.ts (the lazy KaTeX chunk), Dialog,
    │                           #   ShortcutsOverlay, Tour, ToolStates (header, loading, failed,
    │                           #   not found), UpdateChip
    └── test-support/           # render.tsx (renderWithLocale), setup.ts (cleanup, preloads
                                #   KaTeX and both dictionaries), tools.ts (ALL_TOOLS, eager —
                                #   tests only)
```

## Commands

`pnpm verify` runs the whole gate in CI order: lint → typecheck → test → build → core purity →
budget.
Run it before every commit.

| Command                       | What it does                                                       |
| ----------------------------- | ------------------------------------------------------------------ |
| `pnpm dev`                    | Vite dev server for `apps/web`                                     |
| `pnpm build`                  | Builds every package (core emits `dist/`, web emits a bundle)      |
| `pnpm test`                   | Vitest across every package                                        |
| `pnpm typecheck`              | `tsc --noEmit` across every package                                |
| `pnpm lint`                   | ESLint across the repo                                             |
| `pnpm format`                 | Prettier write                                                     |
| `pnpm check:core-purity`      | Asserts core has zero runtime dependencies and no platform imports |
| `pnpm check:budget`           | After a build: the first screen under 200 kB gzipped, and the rest |
| `node scripts/make-icons.mjs` | Redraws the app icon (SVG and PNGs) after a geometry change        |

`pnpm --filter @bench/web preview` serves the production build, the only place the service worker
runs. The preview tooling has no configuration for it yet — see the follow-ups.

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

**Write `id`, `title`, `blurb`, `category`, `courses` and `keywords` out as literals** — strings,
arrays and objects of strings, no constants. The rail and ⌘K list tools from an index read out of
the files at build time without running them, and the tool's code loads when it is opened
(ADR 0023). A field that is not a literal stops the build naming the file and the field.

The dev server resolves the tool glob at startup, so restart it after adding a file.

**Variants** (since 7a): when one page should switch between relation sets — low-pass and
high-pass, astable and monostable — give the manifest `variants`, each with its own `id`,
`label`, `relations`, `variables`, `example` and optional `presets`, and leave the manifest's
own `relations`, `variables` and `example` empty (`registry.test.ts` checks both). The active
variant is the URL's `variant` key.

**Preset groups** (since 7b): give presets a `group` and they render as one labelled row per
group, each chosen apart — a driver family and a receiver family. A grouped preset shows pressed
while every value it sets still holds.

**A picture** (since 7a): `visualise` is a component handed `{ outcome, variant, params }`. It
draws from the solve and from core's `sweep` — never from a formula of its own — with
`components/Plot` and `components/Schematic`, and its strings go under `ui.<tool>.*` in both
dictionaries, as a simulator's do. That makes it a `.tool.tsx`.

---

## Testing conventions

Accumulated the hard way. Ignoring these produces failures that look like product bugs.

- **`expectClose`, never `toBeCloseTo`.** `toBeCloseTo` is absolute, and assertions here span
  1e-12 F to 1e12 Ω. `packages/core/src/test-support/close.ts`.
- **Web tests render through `renderWithLocale`** (`apps/web/src/test-support/render.tsx`),
  which resets preferences _and the practice log_ and supplies the locale provider.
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
- **A generator gets hundreds of seeds, not a golden.** A bad draw is rare by construction, so
  `practice.test.ts` runs 400 seeds and asserts each problem is answerable from exactly what it
  prints and stays inside every domain it declares. One example would never see the failure.
- **`expectClose` takes a _relative_ tolerance.** Handing it an absolute one — a problem's own
  answer tolerance, say — silently tightens the assertion by orders of magnitude. If the thing
  being checked is "would this be marked correct", call `checkAnswer` instead of re-deriving it.
- **Tests get every tool from `test-support/tools.ts`** (`ALL_TOOLS`, `toolById`), an eager glob.
  The app's registry only has the index and `loadTool`. Never import the test list from app code.
- **KaTeX and both dictionaries are loaded in `setup.ts`** before any test renders, so formulas
  and either language render synchronously, as they did before Phase 8.
- **`renderWithLocale` marks the tour as seen**; pass `{ tourSeen: false }` to test it.
- **A readout is said twice**: once in its visual slots and once whole, in an `sr-only` span, for a
  screen reader. A regex over a value can therefore match two elements.
- **A second `renderWithLocale` in one test does not replace the first.** Cleanup runs
  `afterEach`, so both trees are mounted and every query finds two. To test a preference change,
  render once and drive the store inside `act`.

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
- **`Math` is shadowed in any file that imports the formula renderer.** `Math.random()` there
  resolves to the React component; write `globalThis.Math` and say why.
- **A legend cell is one text node.** `Resistance [Ω]` is a single string, so
  `getByText('Resistance')` misses it — match a regex, as with the readout's split digits.
- **Print rules must not hide chrome by element selector.** `header:first-of-type` also matches
  the formula sheet's own print-only heading. The app's chrome carries `print:hidden`, which
  Tailwind generates inside its own `@media print` block.
- **`%` parses as a unit since Phase 6.** It had never been in the parser's table, so a percent
  field only accepted a bare number — which a practice answer in percent needs.
- **The hidden preview pane delivers no `ResizeObserver` callbacks**, the same way it stops
  `requestAnimationFrame`. A chart that only measured itself through an observer stayed at its
  fallback width there. `Plot` measures once in a layout effect, before the first paint, and
  observes after that.
- **`peakToPeak` is the scope's measurement function.** The waveform relation is
  `waveformPeakToPeak`; core's index would not build with both.
- **A domain's lower bound is now a physical claim.** The non-physical-result rule flags any
  derived value below a domain minimum of zero or more, so a domain that is positive only for
  practice's sake must be widened and narrowed back in `practice.domains` (ADR 0021).
- **Adding relations moves which problem a seed draws.** The generator picks a relation from the
  registry, so every seed-pinned practice test can land somewhere new. 7b's did, and found that
  rounding the givens could print an answer just outside its domain.
- **A tool with variants has an empty `tool.example`.** A test that renders `tool.example`
  renders a blank face; hand it the variant's example and its `variant` key.
- **KaTeX's text carries zero-width characters**, so `textContent` reads `tlogic​69.0ns`. Match
  numbers with a regex, not a string containing the symbol.
- **`COUNT` is not in `ALL_UNITS`**: its symbol is empty like `RATIO`'s, and that list's symbols
  must be unique. A field reaches it as its `defaultUnit`.
- **React's `use` with Suspense never re-rendered under Testing Library** when a lazy import
  resolved outside `act`: the tool stayed on its loading line for ever. `OpenTool` loads in an
  effect instead, which behaves the same in the browser.
- **The URL changes before the page does.** `navigate` sets the hash at once and the route state
  follows on `hashchange`, so a tool finishing its load in between can write its own old URL back.
  `App.setParams` ignores a write for a tool the address no longer names; a test pins it.
- **Vitest does not process CSS**, so `tokens.css?raw` comes back empty, and `import.meta.url` is
  not a file URL under jsdom. Tests read such files by a path relative to the package.
- **The skip link cannot be `href="#main"`**: the hash is the route, so it would open a tool
  called "main". It is a button that focuses `main`.
- **The dev server never registers the service worker**; offline can only be checked against a
  production build, by loading it, stopping the server and reloading.
- **`rsync --exclude dist` also drops every package's `dist`** inside `node_modules`. Anchor the
  pattern (`/apps/web/dist`) when copying the repo to build an older commit for comparison.

## Status

**Phase 8 core polish complete** (2026-12-07) — offline, keyboard, accessibility, states, the
budget and CI with a Pages deploy job. The optional integrations wait for Alexander's choice.
Phase 7b complete (2026-12-07); Phase 7a (2026-10-28); Phase 6 (2026-09-16); Phase 5 (2026-09-15); phases 0-4
(2026-08-28 / 29).

**Exists now:** thirty tools — ten Phase 4 calculators, eight Phase 7a calculators, two Phase 7b
calculators, three Phase 7b panel tools, five simulators and two study tools.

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

| Phase 7a tool         | Variants                                        | Picture                                                |
| --------------------- | ----------------------------------------------- | ------------------------------------------------------ |
| Reactance             | —                                               | XC and XL against frequency, log–log                   |
| RC and RL transients  | RC capacitor voltage, RL inductor current       | The step response drawing itself, each τ marked        |
| RC and RL filters     | RC/RL × low-/high-pass                          | Bode plot of magnitude (dB) and phase; gain dB readout |
| RMS, peak and average | Sine, square, triangle, sawtooth                | One period with peak, RMS and average levels           |
| Thévenin and Norton   | Divider + series R; two sources + shared R      | Both schematics, and the power-transfer curve          |
| Star–delta            | — (both directions on one page)                 | Star and delta drawn on the same three nodes           |
| 555 timer             | Astable (incl. design from f and D), monostable | Output and the capacitor between ⅓ and ⅔ Vcc           |
| Zener regulator       | — (worst-case design, power rule)               | —                                                      |

| Phase 7b tool                     | What it is                                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Number bases and two's complement | One word in four bases, both readings, a bit grid, sign extension and truncation, + − and negate with N Z C V — panel |
| Logic gates                       | One gate (8 kinds, 1–4 inputs) as an ANSI symbol, its inputs to press and its truth table with the row lit — panel    |
| Truth table, expression and K-map | Three synced views of a 1–4-variable function with don't-cares; minimal SOP and POS drawn as groups — panel           |
| Fan-out and logic levels          | Noise margins and DC fan-out; driver and receiver family presets in two rows; the level diagram                       |
| Propagation delay and clock speed | Variants: critical path into a synchronous clock period, and a ripple counter's settling time                         |

| Simulator               | What it teaches                                                                                                                           | Links to                             |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Signal generator        | Peak, peak-to-peak and RMS on one sine; the phase's proof gate                                                                            | `waveform`                           |
| Power bus               | Source + cable + three taps; both operating points, where the watts go, add load until brownout                                           | `conductor-drop`                     |
| GPIO blink              | The four-line program, commanded vs read-back logic, and real nanosecond edges zoomed in                                                  | `led-resistor`                       |
| PWM                     | Perceived vs linear LED brightness; motor speed and discontinuous conduction; RC ripple vs closed form                                    | `led-resistor`, `ohms-law`, `filter` |
| Flip-flops and counters | SR latch at gate level (the forbidden row's race), D, T, JK; 4-bit ripple vs synchronous, the carry rippling through counts never counted | `clock-timing` (ripple)              |

Every simulator shares the same instruments: an oscilloscope with a timebase limited to what the
record can show, a scale per channel, a trigger (source, slope, level, auto or normal) and two
cursors; a logic analyser on the same window, which carries the timebase, trigger and cursors
itself when a simulator has no analog channel; a multimeter; and a transport with slow motion
that says when the frame budget has slowed time down.

| Study tool    | What it is                                                                                               |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| Formula sheet | Every relation's statements, its validity note and its legend, filterable by course, printable to A4 PDF |
| Practice      | Problems drawn from the same relations, marked within 1%, with a log of what keeps going wrong           |

Plus a step-by-step toggle that expands any derivation into the rearrangement that produced it,
and a course filter in the header that narrows the rail, ⌘K, the sheet and the practice mode.

Every solve, in every tool, now also runs `nonPhysicalResultRule`: a negative resistor, a duty
cycle a 555 cannot make or a time a curve never reaches is said out loud (ADR 0021).

**4114 tests** — 2835 core, 1279 web. Core coverage 99.6% / 97.5% / 100% against the 95% gate;
`digital/`, `relations/library/` and the sequential model's lines are at 100%. **First screen
107.3 kB gzipped** (100.0 kB JS + 7.4 kB CSS) against the 200 kB budget, from 283.4 kB at the end
of 7b; the landing page with KaTeX, its dictionary and its tool is 214.3 kB (ADR 0023).

**Phase 8's acceptance criteria, as measured:**

- **Budget.** `pnpm check:budget` reads the build manifest: first screen 107.3 kB. Reported
  beside it: one dictionary 21.0 kB, KaTeX 85.4 kB, Ohm's law 0.5 kB, the heaviest tool (GPIO
  blink) 21.1 kB. It fails the build above 200 kB, locally and in CI.
- **60 fps.** Per-frame work on the PWM simulator, timed inside its animation callbacks on the
  dev build: 0.9 ms median, 4.3 ms p95, 8.1 ms worst — the driver's 8 ms cap. The preview pane was
  hidden, so this is work per frame, not observed vsync. Simulation code did not change; only
  where it loads from.
- **Offline and installable.** A web manifest, icons at 192, 512, maskable and Apple touch, and a
  service worker that caches the build's ~90 files (1.5 MB) and answers every navigation from
  cache. Tested by running the real worker against a fake `self`. **Not checked in a browser**:
  the dev server never registers it, and there is no preview-server configuration yet — see the
  follow-ups.
- **Keyboard.** One table, printed by the `?` overlay: ? · ⌘K or / · Esc · P N · S · T · L ·
  Space · `.` (ADR 0025). Dialogs trap focus and give it back; a skip button jumps to the tool.
- **Accessibility.** A contrast test over `tokens.css` (every text token on every ground 4.5:1,
  every trace 3:1, both themes); readouts read as one value with their tag; formulas carry MathML;
  the scope and analyser describe their cursor keys; a non-standalone analyser names its rows;
  `<html lang>` follows the language.
- **States.** Loading (the heading from the index and a line), failed to load (retry, reload),
  crashed (retry, load the worked example, details), a link to no tool (search, open the first),
  and a corner notice for "saved for offline" and "new version ready". A four-card first-run tour.
- **Checked in the browser** on the dev server at 375 px and 1280 px, light and dark: the tour, the
  `?` overlay, the not-found state, a filter and a simulator; no horizontal scroll, no console
  errors, Space pauses a simulator.

**Phase 7b's acceptance criteria, as measured:**

- **No shared type or logic changed shape — with one deliberate exception.** `relations/types.ts`
  and `Unit` are untouched. **`ChannelSpec.trace` widened** from `TraceIndex` to
  `TraceIndex | 'reference'`, Alexander's choice: a counter and its clock are five logic rows and
  there are four trace colours, and the clock is the stimulus every row is measured against, so it
  is drawn in ink and the data keeps the colours. Beyond that and registration, core gained the
  approved `COUNT` unit and its formatter branch, the `digital/` module and the sequential model,
  and the practice generator a domain check on what it prints (ADR 0022).
- **Discrete values have their own types**, `Word`, `BooleanFunction`, `Expression`,
  `Implicant` and `CharacteristicTable`, with core parsers and formatters; ADR 0022 says rule 4 is
  about physical quantities.
- **02138 has five relations**, each run alone for 300 seeds with no failed draw and no wrong
  mark, and a 400-seed test that asks 02138 only its own questions. The four tests that asserted
  02138 empty now assert what it holds; `02002` stands in as the course with none.
- **The counter is pinned to the ripple relation**: the edge the model draws into Q3 is
  `n · t_pd` after the clock, and long runs count every edge of every stage across thousands of
  periods. Smoked from plain Node against `dist/`: 4000 periods, every edge counted.
- **Checked in the browser** at 375 px and 1280 px, light and dark: no horizontal scroll, no raw
  keys, the K-map's groups on the right cells, the carry caught by the trigger at 20 ns/div.

**Phase 7a's acceptance criteria, as measured:**

- **No shared type or logic changed shape.** `relations/types.ts` is untouched; every AC tool
  fits the `Relation` model. What else core needed is listed in ADR 0021: the `DEGREE` unit, the
  non-physical-result rule (and domains honest enough for it), `sweep`, the PWM migration and the
  555's comparator levels.
- **The PWM demo takes its corner and τ from the RC relations**, pinned by a test, and its RC case
  links to the filter calculator at the PWM frequency.
- **Every new relation generates answerable problems**: each was run alone for 200 seeds with no
  failed draw and no wrong mark, and the 400-seed suite covers them all together.
- **Checked in the browser** at 375 px and 1280 px, light and dark: no horizontal scroll, no raw
  keys, formulas rendered, every variant-only link opening on its example.

**Phase 6's acceptance criteria, as measured:**

- **No formula is written down twice**, with three documented exceptions, each pinned to its
  relation by a test: the GPIO and motor per-step currents and the E-series pair search
  (ADR 0019). Everything static that restated a relation was removed.
- **Adding a relation produces a sheet entry and practice questions**, provided it declares the
  statements, steps, practice spec and note that `registry.test.ts` now requires (ADR 0016).
- **Every problem is answerable from exactly what it prints**: 400 seeds are generated, solved
  from their own stated givens, and marked correct.

**Phase 5's acceptance criteria, as measured:**

- **60 fps.** Per-frame work — simulation, acquisition and painting at 2× — timed in the
  browser: under 1 ms at every default; the heaviest configuration a user can pick, the motor at
  20 kHz, 3.5 ms median and 13 ms worst. The preview pane was hidden, so this is work per frame
  rather than observed vsync intervals. The driver caps simulation at 8 ms a frame regardless.
- **Identical output for identical inputs and seeds.** A determinism test on `advance(n)` for
  every model, and long-run tests counting on-samples in each of thousands of periods.
- **Every simulator links to its calculator**, pre-filled, and a consistency test pins the two
  together. (The PWM RC case gained its link in 7a.)

**In progress:** nothing.

### Conventions Phase 8 established

Loading:

- **The first screen is budgeted**: entry chunk, static imports and CSS under 200 kB gzipped,
  enforced by `pnpm check:budget`. Anything a tool, a formula or a language needs arrives after.
- **A tool's six listing fields are literals**; everything else in the manifest is free. The index
  and the manifests are checked against each other by `registry.test.ts`.
- **Never import KaTeX, a dictionary or the eager tool list statically** from app code. Each has
  one loader: `katex-loader.ts`, `loadDictionary`, `loadTool`.
- **A screen that waits says what for**, in a sentence under a heading that is already right.

Keyboard and access:

- **A shortcut is a row in `SHORTCUTS`** plus `ui.keys.<id>` in both dictionaries, and a
  `useShortcut` where the action lives. Nothing else lists keys.
- **Every modal is a `Dialog`**; nothing builds its own backdrop or focus handling.
- **A value is read aloud as one phrase.** A component that splits a number across nodes for the
  eye gives a screen reader the whole of it once, through core's formatter.

Offline:

- **The service worker is a template and a plugin**, both in `apps/web/build/`. It caches what the
  build emits; a file under `public/` is listed from disk, and its contents go into the version.
- **A new build never replaces the running one by itself.** The page asks the person.

### Conventions Phase 7b established

Discrete values:

- **A word, a Boolean function and a flip-flop's next state are not quantities** (ADR 0022). They
  live in `digital/` with their own types, a parser that returns a result carrying a locale key,
  and a formatter in core (`formatWord`, `expressionLatex`, `expressionText`). Their error codes
  are types, so `dictionaries.test.ts` lists them by hand, as it does the parser's.
- **The table is the definition**: `nextState` reads a flip-flop's characteristic table, and the
  characteristic equations exist only in the test that checks the table against them.
- **A count is whole and exact.** `COUNT` prints every digit and no prefix; a floor in a relation
  carries a whisker of tolerance (`⌊x·(1 + 10⁻⁹)⌋`) so 4 mA / 0.4 mA is 10, not 9. A rearrangement
  of a floor is a bound, and its step says so.

Relations:

- **A margin can be negative and still physical.** Its domain reaches below zero and a rule of its
  own says what the sign means; the non-physical-result rule is for what cannot exist.
- **Reuse `T` and `f` with the symbols the context uses** — `T_min`, `f_max` — and put
  `frequencyPeriod` alongside rather than writing `f = 1/T` again.
- **Practice draws a logic family's figures**, as choices, from the same cited worst cases the
  presets use.

The simulator and the instruments:

- **Events, not integration, for logic.** A change is scheduled at its exact time and shown from
  the first sample at or after it, read half a step in. Inputs change on the falling edge, so the
  setup time is met and the picture is the logic.
- **Gate level only where it is the lesson**: the SR latch is two NOR gates with a delay each,
  because the forbidden row's race only exists there. Everything clocked is closed-form per edge.
- **A clock is drawn in ink** (`trace: 'reference'`), and the four trace colours are the data's;
  `traceColour` and `traceCss` in `sim/theme.ts` resolve a channel's colour, nothing else does.
  On a flip-flop the inputs take the first two colours and Q and Q̄ always the last two.
- **A logic-only simulator gets a standalone logic analyser** (`standalone`): the same
  `AcquisitionControls` and `useInstrumentCursor` the scope uses. A logic trigger has no level.
- **The trigger search starts where the last frame's stopped**, never only the newest sweep — a
  step burst longer than the sweep was blind to half of every period.
- **`Transport` takes its speeds**; below a thousandth a speed reads as simulated time per second.

The web side:

- **A preset can belong to a group** — driver and receiver are two rows, chosen apart — and a
  grouped preset shows as pressed while its values hold. Two families with the same figures are
  both pressed, which is true.
- **No arithmetic in a tool file** extends to the panel tools: the current truth-table row is found
  by `rowAssignment`, not by shifting bits, and symbol and diagram geometry lives in `plot/`.

### Conventions Phase 7a established

Relations:

- **A variable's id fixes its dimension everywhere; its symbol and label belong to the relation.**
  The Thévenin load reuses Ohm's law's `V`, `I`, `R`, `P` written `V_L`, `I_L`, `R_L`, `P_L`, so
  the load's voltage and power come from `ohmsLaw`; Millman's `R1`/`R2` are labelled as source
  resistances. A tool shows the symbol of the first relation in its list that declares the id.
- **Go through the intermediate, not around it.** The corner is `f_c = 1/(2πτ)` after `τ = RC` or
  `τ = L/R`, so one corner line serves both circuits; Thévenin's `V_th = V_out` takes the unloaded
  divider's tap rather than restating it.
- **One formula, several relations, through a factory**: the step response is written once and
  instantiated for a capacitor's voltage and an inductor's current. Two shapes with the same
  factors are one relation (triangle and sawtooth).
- **A relation may declare a variable none of its solutions uses**, so a practice problem can ask
  for it through an `alongside` relation: the 555 declares `f`, the Thévenin load `V_L` and `P_L`.
- **A domain's lower bound is a physical claim** (see the gotchas). Signed where the quantity can
  be signed; narrowed back in `practice.domains` where problems should stay positive.
- **Use the exact constant and say why**: ln 2 and ln 3 in the 555, not 0.693 and 1.1.
- **Inputs that cross in practice are drawn from lists that cannot**: the zener's lowest input
  from 9–12 V and its highest from 12–15 V, so worst case is never better than best case.

The web side:

- **Variants keep everything**; the manifest's own `relations`, `variables` and `example` stay
  empty. Switching carries typed values only for the new variant's example keys. A link with only
  `variant` opens that variant's example; Clear keeps the variant.
- **A picture is handed the solve.** Curves come from `sweep`, levels and markers from
  `outcome.values` or a single `solve` at a point; range arithmetic lives in `plot/axes.ts`.
- **Charts draw at their measured width**, measured before first paint; tick labels go through
  `tickFormatter` (core's formatter, fewest exact figures) and are thinned, not shrunk.
- **A drawn shape is pinned to its relation**: `waves.test.ts` integrates each drawn waveform
  and checks its RMS and rectified average against the waveform relations.
- **The E-series chip swaps series and parallel for a capacitance**; inductors combine like
  resistors.

### Conventions Phase 6 established

The relation model:

- **A relation is its statements, not one canonical form.** `statement: true` marks the
  equations the formula sheet prints and the only lines a rearrangement's steps may start from.
  `canonicalSolution` is gone (ADR 0016).
- **Every rearrangement carries its steps**, symbolic, and a step either writes a line or
  `use`s another solution of the same relation — so no line exists twice.
- **A solution's identity is derived**: `solutionKey` is `solves(sorted requires)`, as
  `P(I,R)`. Nothing declares an id, and the practice log records this.
- **A step's sentence says what is done to reach the _next_ line**, the way a textbook writes
  the operation in the margin. The last step explains the move onto the solved form.
- **Every relation says when it holds** (`noteKey`) and how to practise it (`practice`).

Generating a problem (ADR 0017):

- **Draw the free inputs, solve the rest, reject the impossible.** Sampling variables
  independently produces supplies under an LED's forward voltage and 2 MV across a resistor.
- **Realistic means it exists**: E12 for a resistor, a rail for a supply, a cross-section cable
  is sold in. The parts of one circuit stay within a decade of each other, per dimension.
- **A relation may narrow a shared variable's domain for its own context.** `R` is kilohms in
  Ohm's law and milliohms in a cable.
- **What is printed is what the answer came from**: givens are rounded to their three figures
  before the expected value is solved, and a problem whose answer moves more than 0.5% under
  that rounding is discarded.
- **Marking is 1%, except on an offset scale**, where a relative tolerance is measured from
  absolute zero and would accept 71 °C for 75 °C.
- **Relations are retried individually**, because they do not fail at the same rate: a series
  network never rejects a draw and an LED circuit often does.

The app:

- **The study tools are panel tools** in a new `study` category — one file each, and the rail,
  ⌘K, routing and URL state follow as for any tool.
- **The course filter is a preference**, read by the rail and ⌘K, and also accepted as a URL
  parameter by the sheet and the practice mode so a shared link shows what the sender saw.
- **`localStorage` now holds preferences and the practice log**, and nothing else (ADR 0018).
- **PDF is the browser's print pipeline**, not a library: vector maths, `@page` A4 with 25/30 mm
  margins, chrome marked `print:hidden` (ADR 0020).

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
| A relation states its equations, expands its rearrangements, and says how to practise it      | 0016 |
| A practice problem is a circuit that could exist: draw the inputs, solve the rest, reject     | 0017 |
| `localStorage` holds preferences and the practice log, and nothing else                       | 0018 |
| A formula exists once; hot loops and the E-series search are the three pinned exceptions      | 0019 |
| The formula sheet is printed through the browser, not generated by a PDF library              | 0020 |
| 7a: `DEGREE`; a non-physical-result rule on every solve; `sweep`; τ and f_c are relations     | 0021 |
| 7b: discrete values are not quantities (`digital/`); `COUNT`; five 02138 relations; events    | 0022 |
| 7b: a clock draws in ink (`trace: 'reference'`) — the one shared type widened, by choice      | 0022 |
| 8: the first screen is budgeted; tools, KaTeX and the dictionary load on demand               | 0023 |
| 8: a hand-written service worker, not `vite-plugin-pwa`; deployed to Pages by `ci.yml`        | 0024 |
| 8: shortcuts are one table; P and N, not [ and ], for a Danish keyboard; the tour is a pref   | 0025 |

### How to add a relation

One file in `packages/core/src/relations/library/`, then one line in `registry.ts`. Since
Phase 6 a relation carries four more things, and `registry.test.ts` fails without them:

- **`statement: true`** on each defining equation — what the formula sheet prints.
- **`steps`** on every other solution: the rearrangement, symbolic, starting with a `use` of a
  statement. A step's sentence says what is done to reach the next line.
- **`practice`** — the free inputs to sample, `alongside` for a relation a problem needs to be
  completable, and `domains` where a shared variable means something different here.
- **`noteKey`** — when the statements hold.

Both dictionaries then need the note and every step's explanation; `dictionaries.test.ts`
enumerates them. Nothing else changes: the sheet, the step-by-step toggle and the practice
mode pick the relation up on their own.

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

### How to add a study page

Both study tools are panel tools in the `study` category, so the one-file rule holds: one
`*.tool.tsx` under `apps/web/src/tools/`, with its data coming from `@bench/core`
(`formulaSheet`, `generateProblem`, `checkAnswer`). Neither computes anything itself.

**Next: one of Phase 8's optional integrations — and only once Alexander has said which.** In
BRIEF's order: A, "Ask the bench" (a Claude explainer behind a local proxy; the key never in the
bundle); B, a WebSerial hardware bridge for the GPIO and PWM demos; C, Bench inside Study Hub.
Start it in a fresh session.

What Phase 8 leaves:

- **Turn on GitHub Pages** (repository Settings → Pages → Source: GitHub Actions). Until then the
  `deploy` job in `ci.yml` fails on every push to `main`, though the gate itself passes.
- **Check offline in a real browser**: add a `bench-preview` configuration to
  `.claude/launch.json` (`pnpm --filter @bench/web preview --port 4173 --strictPort`), load the
  build, stop the server, reload. Or check the deployed site once Pages is on.

## Known follow-ups (not blocking)

- **The service worker has not been seen working in a browser** — see "What Phase 8 leaves".
- **Field boundaries are faint.** A text field is an `inset` well with a `line` border, and
  `line` is 1.2–1.5:1 against its ground — an engraved hairline by design. WCAG 1.4.11 asks 3:1 of
  what identifies a control. DESIGN.md says a field is told by its well and its label; if that is
  judged not enough, a stronger border on form controls only would be a palette decision.
- **The landing page with everything is 214.3 kB**, KaTeX being 85 of it. Under the agreed
  definition that is fine; if the whole landing page should fit 200 kB, `#/` would need a screen
  without formulas.
- **The mean of a sine reads `−119 aV`** on the signal generator's multimeter: floating-point
  residue formatted with a prefix. A zero threshold in the formatter, or in `mean`, would fix it.
- **Boolean laws are not on the 02138 sheet**, by the 7b plan: they are not relations. A sheet
  section of its own — De Morgan, absorption, consensus — rendered from `digital/` would be the
  way, not new relations.
- **02138's lab uses 4000-series CMOS**, which is not among the four agreed presets. A CD4000B
  family from its TI datasheet would be one more entry in `presets/logic-families.ts`.
- **The sequential model has no setup or hold violations**, and so no synchronous counter
  `f_max`: inputs change on the falling edge by design. Showing a violation would need the carry
  logic's delay and a metastability model, which is a decision, not a tweak.
- **Single-stepping a zoomed-in analyser** steps 200 samples a press, which at the counter's
  2 ns is 400 ns — two sweeps at 20 ns/div. The trigger now finds every edge, but a finer step for
  a zoomed face would feel better.
- **Components still format numbers in Phase 3–4 code** — `toFixed`/`toPrecision` in
  `unit-converter.tool.tsx`, `eseries-finder.tool.tsx`, `ESeriesChip.tsx` and the conductor
  tool's `annotate`. A rule 4 slip found in passing; none of the Phase 5 code does it.
- **Fixed in Phase 5, recorded because it predates it:** every unit-bound parse passed only
  `defaultUnit`, so a valid quantity in the wrong unit crashed every calculator during render.
  All call sites pass `expectedUnit`; a ToolPage test pins it.
- **The motor's torque constant, inertia and friction are fixed**, because none has a unit in the
  Phase 1 system. Exposing them means adding V·s/rad, kg·m² and N·m·s/rad first.
- **The plain-text formatter writes `45.0 °` with a space.** Every place a user reads a phase —
  the readout, the plot, the LaTeX — joins the parts itself, so nothing shows it; a warning that
  ever prints an angle through `formatQuantityText` would. `format.ts` was left alone in 7a
  because only `units`, `parse` and `format-latex` were approved to change.
- **The RL transient takes the final current directly**, not the supply over R. Deriving I∞ from
  a supply would be Ohm's law alongside the step relation, which the tool could include; for now
  the user types I∞ — 50 mA in the example, which is 5 V across its 100 Ω.
- **The zener regulator has no picture.** A schematic with the two worst cases marked would earn
  one; it was the last in line in 7a.
- **The repository is `Alexunda/bench`**, public. Commits from Phase 8 on use the GitHub noreply
  address; earlier ones carry the address they were made with (ADR 0024).
- **ESLint 9 is npm-deprecated**; staying on 9 while `typescript-eslint` 8 and
  `eslint-plugin-react-hooks` 5 are aligned there. TypeScript 7 exists; repo is on 5.9.
- **`/run`** (`.claude/commands/run.md`) starts the dev server through the preview tooling and
  opens it, optionally at a named tool. The tool glob resolves at startup: restart after adding
  a tool file.
