# Bench — Interactive Electronics Toolkit
## Claude Code project brief and phase plan

Rename the project if you want. Everything below assumes the repo is called `bench`.

**How to use this document**

1. Create the folder, `git init`, and drop this file in as `docs/BRIEF.md`.
2. Open a fresh Claude Code session in the folder and paste **Section A**. Ask it to write `CLAUDE.md` from it before writing any code.
3. Run **one phase per session**. Paste the phase's kickoff prompt, let it finish, review, commit, then start a new session for the next phase.
4. Keep `CLAUDE.md` updated at the end of every phase. That file is the memory between sessions.

---

# SECTION A — Project brief (paste this first)

## Who this is for

I am a first-semester Elektroteknologi student at DTU Lyngby. First-semester courses are 01001 Matematik 1a, 34600 Elektriske kredsløb 1, 02138 Digital elektronik 1, 02002 Programmering and 30010 Programmeringsprojekt. I work on a MacBook. I already run a separate local-first app called Study Hub (Python/FastAPI backend, React/TypeScript frontend, SQLite) and I want this project to stay compatible with that stack so pieces can be reused later.

This tool is for learning and for quick bench work. It is not a SPICE simulator and must not try to become one.

## What Bench is

A fast, offline-capable web app that is part calculator suite, part interactive simulator, part formula reference. Every tool must do three things:

1. **Solve** in any direction. If a relation has four variables, entering any valid subset returns the rest. Never a one-way "inputs on the left, answer on the right" form.
2. **Show its work.** Every result comes with the symbolic formula, the same formula with the numbers substituted, and the result, all rendered as proper maths.
3. **Warn.** Results that are physically or practically questionable get flagged, with the reason.

## Non-negotiable architecture rules

- **`packages/core` is pure TypeScript with zero runtime dependencies and no React.** All physics, unit handling, solving and validation lives there. It must be importable by a plain Node script. This is so it can later be reused inside Study Hub or a CLI.
- **`apps/web` contains only UI.** No formula ever appears in a component.
- **Tools are data, not code paths.** Every tool is a manifest object registered in a registry: id, name (da + en), category, related DTU course, the relations it exposes, its input fields, its visualisations. Adding a new tool must mean adding one file and nothing else. If adding a tool requires touching routing, navigation or search, the architecture is wrong and must be fixed before continuing.
- **One number type.** Every quantity in core is a `Quantity { value: number; unit: Unit }`. Raw `number` is never passed across a module boundary. No component formats a number itself; formatting is a core function.
- **No hardcoded strings in components.** Danish and English strings live in locale files from day one, even before the Danish translation is complete.
- **Tests before UI for anything in core.** Table-driven Vitest tests with textbook values.

## Stack

- Vite + React + TypeScript in strict mode
- pnpm workspaces: `packages/core`, `apps/web`
- Tailwind for styling, with design tokens defined once as CSS variables
- Vitest for unit tests, `@testing-library/react` for component tests
- KaTeX for formula rendering
- Canvas (not SVG) for the oscilloscope and any signal that redraws per frame; SVG is fine for static diagrams
- Zustand for app state, URL hash for shareable tool state, localStorage for preferences
- A service worker for offline (Phase 8 hand-wrote it rather than add `vite-plugin-pwa`; ADR 0024)
- GitHub Actions: lint, typecheck, test, build on every push

Do not add a dependency without asking me first. Justify it in one line.

## Cross-cutting features (these are infrastructure, not tools)

These must exist in core before the calculators are built, because every calculator depends on them.

**1. Engineering-notation input parser.** The input field must accept the way engineers actually write values: `4k7`, `2u2`, `220n`, `1M5`, `3.3k`, `10 mA`, `0.001`, `1e-3`, `1R2`, `47R`. Also accept comma as decimal separator, since I am Danish and my keyboard produces it. Output is always formatted in engineering notation with SI prefixes and a sensible number of significant figures.

**2. E-series module.** E6, E12, E24, E48, E96, E192. Given any computed value: the nearest standard value above, below and closest; the resulting percentage error; and the best two-resistor series or parallel combination if the single-value error exceeds a threshold. This appears automatically on every result that represents a component value.

**3. Derivation objects.** A solve returns not just a number but a `Derivation`: the relation used, the LaTeX for the symbolic form, the LaTeX for the substituted form, the result, and a one-sentence plain-language explanation. The UI renders these; it never constructs them.

**4. Validation rules.** A rule takes a solved result set and returns zero or more warnings with severity. Examples: computed resistor dissipation exceeds 80% of the selected package rating; LED forward current exceeds the selected part's maximum; bus voltage sag exceeds 5%; a divider's load resistance is within 10× of the lower leg, so the unloaded formula is misleading. Rules live in core and are testable.

## Design direction

Ground the visual identity in real test equipment, not in generic dashboard design. Think bench instrument: dense, legible, high-contrast, unafraid of monospace numerals, precise alignment of digits, a readout that looks like it means something. Numbers are the hero of every screen.

Requirements:
- Tabular-figure monospace for all numeric readouts so digits do not jitter as values change
- A deliberate palette of 5–6 named tokens, dark theme first, light theme supported
- Visible keyboard focus everywhere; the whole app must be usable without a mouse
- `prefers-reduced-motion` respected; simulator animation is the only motion that matters
- Responsive down to phone width, because I will use this in a lecture hall

Avoid the default AI-app look: cream background with a serif display face and a terracotta accent, or near-black with one acid-green accent. Pick something you can justify from the subject matter and write the justification into `docs/DESIGN.md`.

## Working agreement

- One phase per session. Do not start the next phase's work.
- At the end of a phase: all tests pass, lint clean, typecheck clean, build succeeds, then a single commit with a clear message.
- Update `CLAUDE.md` at the end of every phase with what exists now, what the conventions are, and what is next.
- Record any non-obvious decision as a short ADR in `docs/adr/`.
- If a phase's spec is ambiguous, ask me before inventing an answer.
- Never commit an API key. If a feature needs one, it goes through a local proxy, never into the frontend bundle.

---

# SECTION B — Phase plan

Each phase lists a goal, what to deliver, what "done" means, and what is explicitly out of scope. The kickoff prompt is what you paste into the session.

---

## Phase 0 — Foundation and guardrails

**Goal:** A repo that builds, tests and lints, with zero features.

**Deliver**
- pnpm workspace with `packages/core` and `apps/web`
- TypeScript strict, ESLint, Prettier, Vitest, Tailwind
- GitHub Actions workflow
- `CLAUDE.md`, `README.md`, `docs/adr/`, `docs/DESIGN.md` stub
- Folder structure documented in `CLAUDE.md`

**Done when:** `pnpm dev`, `pnpm test`, `pnpm lint`, `pnpm typecheck` and `pnpm build` all succeed from a clean clone, and CI is green.

**Out of scope:** Any calculator, any styling beyond tokens, any content.

> **Kickoff:** Read `docs/BRIEF.md`. Write `CLAUDE.md` first, summarising the architecture rules and conventions in your own words, then set up Phase 0 exactly as specified. Do not write any feature code. Show me the folder tree when done.

---

## Phase 1 — Units, numbers and standard values

**Goal:** The numeric foundation. No UI at all.

**Deliver (in `packages/core`)**
- `Quantity` type and unit system covering V, A, Ω, W, F, H, Hz, s, C, °C, and dimensionless ratios
- Parser handling every input format listed in the brief, including comma decimals and R-notation
- Formatter producing engineering notation with SI prefixes and configurable significant figures
- Unit-safety helpers: multiply, divide, add with dimension checking, so `V / A` yields Ω and `V + A` throws
- E-series module: series tables, nearest-value lookup, error percentage, and two-resistor series/parallel search for a target value

**Done when:** Coverage above 95% on this package, tests are table-driven, and the parser test table includes malformed input, negative values, zero, very large and very small magnitudes, and unit-less input.

**Out of scope:** Formulas, React, styling.

> **Kickoff:** Phase 1 from `docs/BRIEF.md`. Write the tests first as a table of cases, show me the table before implementing, then implement until green.

---

## Phase 2 — Formula engine and derivations

**Goal:** A generic solver that all calculators sit on top of. Still no UI.

**Deliver**
- A `Relation` model: a named set of variables plus explicit solve functions for each unknown. Do not build a symbolic algebra system; write the rearrangements by hand and test them.
- A solver that takes known values, picks the applicable relations, and returns all derivable unknowns plus their `Derivation` objects
- The validation-rule engine described in the brief
- Relations implemented and tested: Ohm's law and the full power set (any two of V, I, R, P gives the other two), unloaded and loaded voltage divider, Joule heating and resistor temperature rise, LED series resistor, series and parallel resistance networks

**Done when:** For every pair of known values in {V, I, R, P} the solver returns the other two with correct derivations, and each result is checked against a hand-calculated golden value in the test suite.

**Out of scope:** Any React component.

> **Kickoff:** Phase 2 from `docs/BRIEF.md`. Propose the `Relation` and `Derivation` type signatures and wait for my approval before implementing them, since every later phase depends on those shapes.

---

## Phase 3 — App shell and tool registry

**Goal:** The pattern that every tool will follow, proven end to end with exactly one tool.

**Deliver**
- Design tokens and both themes, written up in `docs/DESIGN.md` with the reasoning
- App layout: sidebar or command-bar navigation, tool search bound to ⌘K, breadcrumb, responsive collapse
- The tool registry and `ToolManifest` type; routes generated from the registry
- Shared components: the smart numeric input using the Phase 1 parser, the readout display, the derivation panel with KaTeX, the warning banner, the E-series suggestion chip
- Locale scaffolding with `da` and `en` files
- Tool state serialised into the URL hash so a configured calculator is shareable and bookmarkable
- Ohm's law wired up completely as the reference implementation

**Done when:** `CLAUDE.md` contains a section titled "How to add a tool" and following it requires creating exactly one new file.

**Out of scope:** Every other calculator.

> **Kickoff:** Phase 3 from `docs/BRIEF.md`. Start with the design plan only: palette as named hex tokens, type pairing, layout as an ASCII wireframe, and the one signature element. Show me that plan and wait before writing components.

---

## Phase 4 — Calculator suite

**Goal:** Breadth. Each tool is one manifest file plus its relations in core.

**Tools**

| Tool | Notes |
|---|---|
| Ohm's law and power | Already done in Phase 3, revisit for polish |
| Voltage divider | Both unloaded and loaded. The loaded case is the point: show the error the unloaded formula introduces for the given load |
| Resistor power and heating | P = I²R, temperature rise from a package θJA figure, derating warning |
| LED series resistor | Vf presets per LED colour and type, supply voltage, target current, resulting dissipation, E-series snap, "what current do I actually get with the nearest standard resistor" |
| Resistor colour code | Both directions: bands to value, value to bands. Render the bands. |
| Series and parallel networks | Arbitrary number of resistors. One list, both totals side by side — *not* arbitrary nested groups, which is a topology editor and runs into trap 1. Revised during Phase 4. |
| E-series finder | Given a target, find the best single value and the best two-resistor combination |
| Unit and prefix converter | Free-standing, plus dB and dBm |
| Battery runtime | Capacity in mAh or Wh, average load current, derating factor, resulting hours |
| Conductor sizing and voltage drop | Support mm² as the primary unit with AWG as a secondary, since European datasheets and DTU labs use mm² |

**Done when:** Every tool has tests, a warning rule where one is meaningful, E-series integration where a component value is produced, a shareable URL, and a worked example that loads on first visit so no tool is ever an empty form.

> **Kickoff:** Phase 4 from `docs/BRIEF.md`. Implement the tools in the table order. After the first two, stop and show me the diff so I can confirm the pattern is holding before you do the rest.

---

## Phase 5 — Interactive simulators

**Goal:** The part that is not a calculator. This is where the app earns its name.

**Deliver first: the simulation kernel**
- Fixed-timestep deterministic loop, decoupled from rendering
- Transport controls: play, pause, single-step, speed multiplier
- A shared `SignalBuffer` ring buffer that instruments read from
- A virtual oscilloscope component: one to four traces, time base, volts per division, trigger, cursor readout, canvas-rendered
- A virtual multimeter and a logic analyser view sharing the same buffer

**Then the three simulators**

**Power bus simulator.** A source with configurable open-circuit voltage and internal resistance, a bus modelled as resistive segments, and multiple loads attached at different points. Load types: constant resistance, constant current, and pulsed. Live output: node voltage at every tap, current in every segment, total dissipation, and a chart of bus voltage versus total load current. Include a "add load until brownout" mode that sweeps load and shows where a chosen rail falls below its tolerance. Without source resistance and conductor resistance in the model this tool is arithmetic; with them it teaches something, so both are required.

**GPIO blink demo.** A virtual MCU pin driven by a small visual program of the form set-high, delay, set-low, delay, with editable timings. Show the pin state as a timing diagram on the logic analyser, the LED with its series resistor pulled from the Phase 4 tool, and the resulting current draw. Add configurable rise and fall times so the difference between an ideal and a real edge is visible.

**PWM demo.** Frequency and duty-cycle controls, average voltage, and three loads to switch between: an LED, a small DC motor, and an RC low-pass filter. For the RC case show the ripple amplitude and settling behaviour on the scope, and let the user see why the filter corner must sit well below the PWM frequency. For the LED, model perceived brightness with a gamma curve rather than linearly with duty cycle, because human brightness perception is roughly a power law and a linear model teaches the wrong thing.

**Done when:** All three run at 60 fps, produce identical output for identical inputs and seeds, and every simulator links to the calculator that computes the same quantity statically.

One exception, found when planning the phase: the PWM demo's RC low-pass case has no calculator to link to, because RC time constants and filters are Phase 7. The LED and motor cases link to `led-resistor` and `ohms-law`; the RC link is added when Phase 7 builds the RC tool.

"Identical output for identical inputs and seeds" is a claim about a fixed number of kernel steps, not about the render loop. The real-time driver takes however many steps the last frame's duration bought, which depends on frame timing and so cannot be identical run to run. The determinism tests assert on `advance(n)`.

**Out of scope:** Nodal analysis of arbitrary user-drawn circuits. Each simulator has a fixed topology with variable parameters. A general circuit solver is a separate project.

> **Kickoff:** Phase 5 from `docs/BRIEF.md`. Build the kernel and the oscilloscope first and prove them with a single sine generator before touching any of the three simulators.

---

## Phase 6 — Learning layer

**Goal:** Turn the tool into study material for 34600 and 02138.

**Deliver**
- A step-by-step toggle that expands every derivation into full rearrangement steps
- A formula sheet generated automatically from the relation registry, filterable by course, so there is exactly one definition of each formula in the codebase
- A practice mode that generates problems from the same relations with randomised realistic values, checks answers within a tolerance, and keeps a log of which relations I get wrong
- Per-course filtering across the whole app, tagged 34600 and 02138
- PDF export of the formula sheet, A4 portrait with wide margins, since I read and annotate on a reMarkable

**Done when:** No formula is written down twice anywhere in the repo. Adding a relation in core automatically produces a formula-sheet entry and practice questions.

Five things the phase settled, recorded because the spec above did not anticipate them:

- **The registry did not carry enough metadata**, and the answer to the kickoff question was
  no. A relation now marks which of its solutions are *statements* (the equations the sheet
  prints and the only place a rearrangement's steps may start), every other solution carries
  the steps that reach it, and each relation declares how to build a practice problem from it
  plus a note saying when its statements hold. `canonicalSolution` is gone — it could not
  describe a relation that is more than one equation, which six of the nine are. See ADR 0016.
- **A practice problem is a circuit, not a set of independent draws.** Drawing each variable
  from its own domain produces supplies below an LED's forward voltage and taps above their own
  supply. The generator draws the free inputs, solves the rest and discards anything
  impossible. ADR 0017.
- **PDF export is the browser's**, through a print stylesheet with `@page` A4 and wide
  margins. A PDF library would add dependencies and rasterise the maths. ADR 0020.
- **"No formula written down twice" holds for everything static**, and keeps ADR 0014's
  exception for per-step simulator arithmetic and the E-series pair search, each pinned to its
  relation by a test. ADR 0019 lists them exhaustively.
- **02138 has no relations until Phase 7.** Its formula sheet and practice mode are honestly
  empty rather than absent, and the per-course filter works on the tools it does have. *(7b gave
  it five.)*

Phase 7 inherits the obligation: a new relation declares statements, steps, a practice spec
and a note, or `registry.test.ts` fails.

> **Kickoff:** Phase 6 from `docs/BRIEF.md`. Confirm first that the relation registry from Phase 2 carries enough metadata for the formula sheet and quiz generator. If it does not, propose the metadata extension before building anything.

---

## Phase 7 — Digital and AC expansion

**Goal:** Prove the architecture by adding a whole new domain without changing core's shape.

**Digital (02138 Digital elektronik 1)**
- Number base converter with two's complement, sign extension and overflow flags
- Logic gate playground with live truth table
- Truth table, Boolean expression and Karnaugh map, with simplification, all three views synchronised
- Flip-flop and counter simulator on the Phase 5 kernel, shown on the logic analyser
- Fan-out and logic-level compatibility checker

**AC and later 34600 material**
- RC and RL time constants with an animated charge and discharge curve
- Capacitive and inductive reactance
- RC and RL filters with a Bode plot and a phase plot
- RMS, peak, peak-to-peak and average conversions for common waveforms
- Thévenin and Norton equivalents for a small resistive network
- Star-delta transformation
- 555 timer in astable and monostable configurations
- Zener shunt regulator

**Done when:** No shared type or logic in `packages/core` changed shape. Appending to `registry.ts`, `index.ts`, `rules/index.ts` and `variables.ts` is registration, not a change of shape. If anything shared did have to change, note in the ADR why the abstraction leaked.

*(Amended in 7a. The first wording — "no file in `packages/core` outside the new relation files was modified" — could not be literally true: a relation has to be registered and exported somewhere.)*

Two Phase 5 dependencies to honour here: the PWM demo computes an RC corner frequency, `1/(2πRC)`, itself because no RC relation existed yet (ADR 0014). When this phase adds RC relations, the demo must take the corner from them, and its RC case must gain the calculator link it was deliberately left without. *(Done in 7a.)*

**The phase is split in two, AC first, each its own session and commit.**

- **7a — AC and the rest of 34600** (done, ADR 0021): reactance, RC/RL transients, RC/RL filters with a Bode plot, RMS/peak/average, Thévenin/Norton, star–delta, the 555, the zener regulator, and the PWM migration.
- **7b — digital (02138)** (done, ADR 0022): number bases, the gate playground, truth table / expression / K-map, the flip-flop and counter simulator, the fan-out checker, and the 02138 relations.

What 7a settled, recorded because the spec above did not anticipate it:

- **Every AC tool fits the `Relation` model.** `relations/types.ts` did not change. What core did need — a `DEGREE` unit for phase, a non-physical-result rule, the PWM migration and a `sweep` that solves relations across a range — is in ADR 0021.
- **A tool may have variants**: switchable relation sets on one page (four filters, two transients, four waveforms, two Thévenin networks, two 555 modes), with the active one in the URL. **And a picture**: a Bode plot, a charging curve, a schematic, drawn from the solve and from `sweep`, never from a second copy of a formula.
- **Gain in decibels stays off the formula sheet.** The sheet prints |H| and φ; the plot and the readout convert through `decibel/` (ADR 0012).
- **A result no circuit can have is now flagged on every tool** — a negative resistor, a duty cycle a 555 cannot make, a time a curve never reaches.

What 7b settled:

- **Discrete values are not quantities.** A word, a Boolean function and a flip-flop's next state have types of their own, in core's `digital/` module: plain functions with a parser that returns a result and a formatter in core, like everything else there. Architecture rule 4 is about physical quantities (ADR 0022).
- **Five 02138 relations**, and they are the parts of digital logic that are quantities: noise margins, DC fan-out, the critical path's delay, a synchronous circuit's shortest clock period, and a ripple counter's settling time. A noise margin is signed, because a negative one is a real pair of parts that fails, not a circuit that cannot exist.
- **One unit was added, `COUNT`**, printed whole and exact: a fan-out of 4000 is not "4.00 k".
- **The flip-flop and counter simulator is one model with six circuits**, events rather than integration, and its SR latch simulated gate by gate so the forbidden row's race can be seen. The ripple counter's settling time comes from the timing relation and a test pins the two together.
- **A clock is drawn in the face's ink, not a trace colour** — Alexander's choice, because a counter and its clock are five rows and there are four trace colours, and the clock is the stimulus every row is measured against. `ChannelSpec.trace` widened to admit `'reference'`: the one shared type 7b changed, deliberately, and the one exception to "done when" above (ADR 0022).
- **The logic analyser can stand alone**, carrying its own timebase, trigger and cursors, because a simulator whose channels are all logic has no scope to borrow them from.
- **A timing calculator was added** beside the five planned tools, so the simulator has a calculator to link to, as every simulator must.
- **Logic-family figures are cited worst cases** from TI datasheets: 74HC, 74HCT, 74LS and LVCMOS 3.3 V. The course's lab uses 4000-series CMOS, which is a follow-up.
- **Boolean laws stay off the formula sheet**; they are not relations.

> **Kickoff:** Phase 7 from `docs/BRIEF.md`. Before implementing, tell me which of these do not fit the existing `Relation` model and why.
>
> **Kickoff, 7b:** Phase 7b from `docs/BRIEF.md`, following the plan in `CLAUDE.md`.

---

## Phase 8 — Polish, offline and optional integrations

**Goal:** Make it something I actually reach for.

**Deliver**
- PWA with full offline capability and installability
- Keyboard shortcuts across the app, documented on a `?` overlay
- Accessibility pass: contrast, focus order, screen-reader labels on all instruments
- Real empty states, error states and a first-run tour
- Performance budget: initial load under 200 kB gzipped, simulators holding 60 fps
- Deploy to GitHub Pages or Vercel with CI

**Core polish: done** (ADRs 0023–0025). What Phase 8 settled, recorded because the list above did not:

- **"Initial load" means the first screen**: the entry chunk, what it imports statically, and its CSS — 107.3 kB gzipped, from 283.4 kB. KaTeX, the opened tool and the one dictionary in use arrive just after and are reported beside it. `pnpm check:budget` enforces the 200 kB in `pnpm verify` and CI (ADR 0023).
- **Tools load when opened**, and adding one is still one file: the rail and ⌘K read an index taken from each tool file at build time, so a manifest's `id`, `title`, `blurb`, `category`, `courses` and `keywords` are written as literals. ADR 0011's eager glob is amended, not its one-file rule.
- **KaTeX and the dictionaries load on demand**, one dictionary at a time; formulas carry MathML for screen readers.
- **Offline is a hand-written service worker, not `vite-plugin-pwa`** — one HTML file, content-hashed assets and no runtime caching made Workbox more than the job needed, and it would have been a new dependency (ADR 0024). A new build waits for the person to choose Reload.
- **Deployed to GitHub Pages** by a job in `ci.yml` after the whole gate passes, from a public repository.
- **Shortcuts are one table** that both the key handler and the `?` overlay read; P and N step through tools because `[` and `]` need Option or AltGr on a Danish keyboard (ADR 0025).
- **The first-run tour is four cards**, shown once and remembered as a preference, reopenable from `?`.
- **States**: a tool that fails to load or throws shows its heading, what happened and the one useful button; a link to a tool that does not exist says so instead of opening another one.

**Optional, in this order**

*A. "Ask the bench" panel.* A Claude-powered explainer that takes the current tool state and answers questions about it. The API key must never be in the frontend. Route it through a small local proxy, or reuse the Study Hub FastAPI backend as the proxy. Cache aggressively and use a cheap model for short explanations.

*B. Hardware bridge.* WebSerial connection to an Arduino or a Pico so the GPIO and PWM demos drive a real pin instead of a virtual one, with the scope reading back real measured values. Chrome or Edge only, which is acceptable for a personal tool.

*C. Study Hub integration.* Expose Bench as a route or embedded module inside Study Hub, importing `packages/core` directly rather than duplicating it.

> **Kickoff:** Phase 8 from `docs/BRIEF.md`, core polish items only. Do not start the optional integrations until I say which one I want.

---

# SECTION C — Traps to avoid

Tell Claude Code these explicitly, because these are the mistakes that show up in this kind of project.

1. **Do not build a general circuit solver.** Fixed topologies with variable parameters. If you find yourself writing a nodal analysis matrix, stop and ask.
2. **Do not let a calculator format its own numbers.** One formatter, in core.
3. **Do not duplicate a formula between a calculator, the formula sheet and the quiz generator.** One definition, three consumers.
4. **Do not put the API key in the frontend.** A key in a client-side bundle is a published key, even on a private deploy.
5. **Do not ship the unloaded voltage divider formula without the loaded case.** It is the single most common source of wrong answers in first-year circuit work.
6. **Do not make brightness linear in duty cycle.** Perception is roughly a power law.
7. **Do not scatter Danish strings through components** on the assumption that translation comes later.
8. **Do not skip the E-series layer.** A calculator that returns 173.91 Ω and stops there has done half the job.

---

# SECTION D — Course mapping

Useful for tagging tools and for deciding what to build first.

| Course | Tools |
|---|---|
| 34600 Elektriske kredsløb 1 | Ohm and power, dividers, series/parallel, Thévenin/Norton, star-delta, RC/RL, reactance, filters, RMS, power bus simulator |
| 02138 Digital elektronik 1 | Number bases, logic gates, truth tables and K-maps, flip-flops and counters, fan-out, GPIO timing, logic analyser |
| 02002 / 30010 Programmering | The project itself: TypeScript, testing, state management, canvas rendering |
| Practical bench work | LED resistor, colour code, E-series, battery runtime, conductor sizing, PWM demo, 555 |

---

# SECTION E — Session hygiene

- One phase per Claude Code session. Long sessions drift.
- Commit at the end of every phase, never mid-phase.
- Re-read `CLAUDE.md` at the start of every session.
- When something in a phase spec turns out to be wrong, fix the spec in `docs/BRIEF.md` in the same commit. The document and the code must not diverge.
- Ask before adding a dependency.
- If a session ends mid-phase, write the remaining work into `CLAUDE.md` under "In progress" before stopping.
