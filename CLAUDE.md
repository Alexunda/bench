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
- Any canvas, animation or state-machine library. Phase 5 writes its own; ask first if that
  turns out to be wrong.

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
│   └── adr/                    # 0001–0012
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
    │   └── *.tool.ts(x)        # ten tools, one file each
    ├── components/             # Readout, NumericField, ListField, DerivationPanel,
    │                           #   WarningBanner, ESeriesChip, Rail, CommandPalette,
    │                           #   AppShell, Math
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
  or if a prose key is identical in both.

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

## Status

**Phase 4 complete** (2026-08-29). Phases 0-3 complete (2026-08-28 / 29).

**Exists now:** the full calculator suite — ten tools, all ten rows of the brief's table.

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

**702 tests** — 462 core, 240 web. Core coverage 99.1% / 95.6% / 100% against the 95% gate.

**In progress:** nothing.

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

| Decision                                                                                   | ADR  |
| ------------------------------------------------------------------------------------------ | ---- |
| `R` is R-notation, never ronna; `K` is kilo only between digits; `E` is never infix        | 0004 |
| °C is an interval scale: `°C + °C` throws, `°C − °C` is K, `°C + K` stays °C               | 0005 |
| Parser returns a result, arithmetic throws, `V / 0 A` is Infinity, formatter never throws  | 0006 |
| E6/E12/E24 tabulated, E48+ generated; E24 is deliberately not a subset of E48              | 0007 |
| One LaTeX declaration rendered two ways; parenthesised squares; list term templates        | 0008 |
| Fixpoint solver, given-first preference, list variables input-only, all conflicts reported | 0009 |
| Chrome is achromatic because colour is data; warm means hot; 6 chrome + 2 semantic tokens  | 0010 |
| Tools discovered by glob; manifests carry their own strings; hash routing, no router       | 0011 |
| dB and AWG are functions not units; a panel tool has no relations; lists join with `\|`    | 0012 |

### How to add a relation

One file in `packages/core/src/relations/library/`, then one line in `registry.ts`. The
registry integrity tests check the rest.

**Next: Phase 5 — the interactive simulators.** The kickoff: build the kernel and the
oscilloscope first and prove them with a single sine generator before touching any of the
three simulators. Then the power bus, the GPIO blink demo and the PWM demo.

Done when all three run at 60 fps, produce identical output for identical inputs and seeds,
and every simulator links to the calculator that computes the same quantity statically.

### What Phase 5 needs to know before it starts

**Where the kernel goes.** The simulation belongs in `packages/core` — pure, deterministic,
testable — and the render driver belongs in `apps/web`. That split is not optional: core has
zero runtime dependencies and no platform access. Concretely:

- **A step function takes `dt` as a parameter and never reads a clock.** `performance.now()`
  and `requestAnimationFrame` are not caught by `check-core-purity.mjs` (it greps for
  `document.` and `window.`), so this one is a convention rather than an enforced rule. Keep
  it anyway, or the kernel stops being testable and stops being deterministic.
- **Determinism means no bare `Math.random()`.** Anything stochastic needs a seeded PRNG in
  core, so "identical output for identical inputs and seeds" is a property a test can assert.
- **`SignalBuffer` belongs in core too.** It is a ring buffer, the scope, multimeter and
  logic analyser all read from it, and it has nothing to do with the DOM.

**A simulator is almost certainly a panel tool.** It has no unknown to solve for, so it
declares `panel` in a `.tool.tsx` rather than relations — same as the colour code and the
converter. It still keeps its state in the URL and still needs a worked example. ESLint's
Fast Refresh rule is already waived for that glob.

**The trace colours are already reserved for this phase.** ADR 0010 keeps the four DSO
channel hues — yellow, cyan, magenta, green — free precisely so the scope can use them, and
that is _why_ the interface chrome is achromatic. Do not spend them on UI. Canvas cannot read
CSS custom properties directly: use `getComputedStyle(document.documentElement)
.getPropertyValue('--color-…')`, and re-read on a theme change.

**Reduced motion is this phase's one exception, and it is not automatic.** The brief says
simulator animation is the only motion that matters, but the global rule in `index.css` only
zeroes CSS animations and transitions — canvas and rAF are untouched. The render loop has to
check the preference itself.

**Canvas is untestable in jsdom** (`getContext('2d')` returns `null`). Test the kernel, and
make the canvas component tolerate a null context rather than assuming one.

**Reuse what core already has, rather than restating it.** The power bus brief calls for
source resistance _and_ conductor resistance — `conductorSizing` already computes ρL/A and
`ohmsLaw` already computes the drop, so a bus segment is those two relations with different
parameters, not new arithmetic. Trap 3 applies to simulators exactly as it does to
calculators.

**Linking a simulator to its calculator** is a hash link with the tool's id. The ten stable
ids: `ohms-law`, `voltage-divider`, `resistor-power`, `led-resistor`, `colour-code`,
`resistor-network`, `eseries-finder`, `unit-converter`, `battery-runtime`, `conductor-drop`.
State goes in the query part, e.g. `#/led-resistor?Vs=5V&Vf=2.1V&If=20m`.

**Two traps the brief names for this phase specifically:**

1. **Brightness is never linear in duty cycle.** Perception is roughly a power law, and a
   linear model teaches the wrong thing.
2. **The power bus needs both source resistance and conductor resistance.** Without them the
   tool is arithmetic; with them it teaches something. Both are required.

**Out of scope, permanently:** nodal analysis of arbitrary user-drawn circuits. Fixed
topologies with variable parameters. Writing a nodal analysis matrix means stop and ask.

**Ask before adding a dependency.** Nothing in the current stack does canvas drawing,
animation or state machines for you, and the brief's answer to all three is "write it".

## Known follow-ups (not blocking)

- **No git remote yet.** `.github/workflows/ci.yml` has never run. Same steps as `pnpm verify`.
- **KaTeX is most of the 157 kB gzipped bundle.** The Phase 8 budget is 200 kB for the
  initial load, so it fits, but Phase 8 should lazy-load it.
- **ESLint 9 is npm-deprecated**; staying on 9 while `typescript-eslint` 8 and
  `eslint-plugin-react-hooks` 5 are aligned there. TypeScript 7 exists; repo is on 5.9.
- **Relation `steps` are declared but unused** — Phase 6's step-by-step toggle.
- The dev server resolves the tool glob at startup, so restart it after adding a tool file.
