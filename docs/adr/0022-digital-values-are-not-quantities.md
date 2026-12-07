# ADR 0022 — Digital values are not quantities, and what 02138 needed from core

**Status:** accepted
**Date:** 2026-12-07

## Context

Phase 7b adds course 02138, Digital elektronik 1. Its course base lists number representation,
Boolean algebra and the canonical forms, gates, latches and flip-flops, critical-path delay
and synchronous circuits. The plan agreed before 7a, and recorded in `CLAUDE.md`, split the
work by whether it is a quantity:

- **The number-base converter, the gate playground and the truth table / expression / K-map
  are not.** A word is bits, a Boolean function is a column of 0s, 1s and don't-cares, and a
  flip-flop's next state is a table row. None has a unit, none can be added to a volt, and
  forcing them into `Quantity` would make the type system say false things — the reason ADR
  0012 gave for dB and AWG.
- **The levels and timing of real logic are quantities.** A noise margin is volts, a fan-out is
  currents in a ratio, and a clock period is seconds. Those are relations like any other.

The phase's acceptance criterion is still 7a's: **no shared type or logic in `packages/core`
changed shape**, with registration excepted. 7b makes one deliberate exception, the channel
colour below, and says why.

## Decision

### Rule 4 is about physical quantities

Architecture rule 4 — "every quantity in core is a `Quantity`; a raw `number` never crosses a
module boundary" — **governs physical quantities**. Discrete values have types of their own, in
`packages/core/src/digital/`:

| Module        | Type                                 | What it does                                                           |
| ------------- | ------------------------------------ | ---------------------------------------------------------------------- |
| `word.ts`     | `Word { bits, pattern: bigint }`     | parse and format in bases 2/8/10/16, two's complement, resize, N Z C V |
| `boolean.ts`  | `BooleanFunction`, `Expression`      | a function of 1–4 variables with don't-cares; parse, evaluate, LaTeX   |
| `minimise.ts` | `Implicant` (a cube: value and mask) | Quine–McCluskey and an exact minimum cover: minimal SOP and POS        |
| `kmap.ts`     | `KmapLayout`, `KmapRectangle`        | Gray-coded layout; a group as up to four non-wrapping rectangles       |
| `gates.ts`    | `GateKind`                           | evaluate a gate, or turn it into an `Expression`                       |
| `flipflop.ts` | `CharacteristicTable`                | SR, D, T and JK as the tables a course prints; `nextState` reads them  |

The same rules hold for them as for everything in core: zero dependencies, a parser that returns
a result with a locale key rather than throwing, a formatter in core rather than in a component
(`formatWord`, `expressionLatex`), and table-driven tests. A word is BigInt from 4 to 64 bits.
Subtraction's carry flag follows ARM: C = 1 means no borrow, and the module says so. A minimal
cover is exact — the fewest terms, then the fewest literals — and tested against every 3-variable
function and a seeded sample of 4-variable ones with don't-cares.

**A flip-flop's characteristic table is the definition.** `nextState` looks the row up rather
than restating `J·Q̄ + K̄·Q`; a test checks the table against the characteristic equations, which
are written down only there.

### `COUNT`, the one approved change to core beyond registration

A fan-out is 4000 gates and a counter has four stages. Neither is `4.00 k` or `4.00`, so
`COUNT` is a dimensionless unit like `RATIO` that the formatter prints **whole and exact, every
digit**: three significant figures of 4321 would be a different number of gates. The formatter
recognises it by id; `Unit` did not change shape. A value that is not whole is not a count, and is
printed as the ratio it is rather than rounded into one. Its symbol is empty, like `RATIO`'s, so it
is not in `ALL_UNITS` (whose symbols must be unique); a field reaches it as its default unit.

### The 02138 relations

Five, all `courses: ['02138']`, category `digital`, registered after the AC relations so the
formula sheet prints a digital section last:

- **`logic.noiseMargin`** — `NM_H = V_OH − V_IH`, `NM_L = V_IL − V_OL`, and the four
  rearrangements. **A noise margin is signed**: a 74LS output into a 74HC input is built every
  day and fails intermittently, so its domain reaches below zero, the non-physical-result rule
  leaves it alone, and the new `noiseMarginRule` (danger) says what is wrong, side by side.
- **`logic.fanOut`** — `N_H = ⌊I_OH/I_IH⌋`, `N_L = ⌊I_OL/I_IL⌋`, `N = min(N_H, N_L)`. Currents
  are magnitudes. The floor has no inverse, so the rearrangements are **bounds** — the most each
  input may draw, the least drive that serves N — and their steps say so. `fanOutRule` (danger)
  reads a `loads` parameter against `N`.
- **`timing.criticalPath`** — the path delay is the sum of the gate delays along it, a list
  variable like a series network's resistors. Finding the critical path is the skill; adding it
  up is the relation.
- **`timing.synchronous`** — `T_min = t_cq + t_logic + t_su`, register to register; hold time
  and clock skew are left out and the note says so.
- **`timing.ripple`** — `T_min = n · t_pd`, and `n = ⌊T/t_pd⌋` the other way.

**`T` and `f` are `frequencyPeriod`'s.** The timing relations declare them with the symbols a
timing diagram uses, `T_min` and `f_max`, and put `frequencyPeriod` alongside, so `f = 1/T` is
still said once (7a's rule: a variable's id fixes its dimension; its symbol belongs to the
relation). Every relation generates answerable problems: each was run alone for 300 seeds with no
failed draw and no wrong mark, and the practice suite now also asks 02138 400 seeds' worth of
questions from its own relations.

### The flip-flop and counter simulator

One model, `sim/models/sequential.ts`, six circuits: the SR latch, D, T and JK flip-flops, and
4-bit ripple and synchronous counters. **Events, not integration**: every change is scheduled at
its exact time and shown on the first sample at or after it, read half a step in (ADR 0015).
Inputs change on the clock's falling edge, so the setup time is always met and what is on screen
is the logic, not a violation. Counters and flip-flops are closed-form per edge; ripple stage i
switches (i + 1)·t_pd after the clock. **The SR latch is gate-level** — two cross-coupled NOR
gates with a delay each — because its one interesting behaviour is: released together from S = R
= 1, ideal gates chase each other every delay for as long as nothing breaks the tie. That is the
honest picture of why the row is forbidden.

`counterTiming` takes the ripple counter's settling time from `rippleCounter`, and a test pins
it to the edge the model actually draws — the same pattern as ADR 0014. A synchronous counter's
fastest clock also needs its carry logic and a setup time, which the model does not have, so it
gives none rather than a wrong one.

### Data

The logic-family presets are worst-case figures from TI datasheets, cited where they live
(`apps/web/src/tools/presets/logic-families.ts`): SN74HC00 (SCLS181H), SN74HCT00 (SCLS062F),
SN74LS00 (SDLS025D) and SN74LVC00A (SCAS279U); the timing examples use SN74HC74 (SCLS094F). Two
things the datasheets themselves got wrong or changed are noted there: SCLS181H prints the HC
input current in µA where its own military table gives nA, and SDLS025D gives the 74LS V_OH as
2.5 V for both grades where older revisions gave 2.7 V for the SN74LS.

## What else changed, and why

None of these changed a shared type's shape.

- **The practice generator rejects a problem whose printed numbers leave a domain.** Rounding
  the givens can move an answer across an edge the world respected — 470 nF and a reactance
  stated as 33.9 kΩ give 9.99 Hz under a 10 Hz floor. Adding relations moved which problem seed 1
  draws, and the 400-seed suite caught it.
- **The scope's trigger search starts where the last frame's stopped.** It searched only the
  newest sweep, so a frame further than a sweep from the last — a single-step burst of 400 ns
  against a 200 ns sweep — was blind to half of every period, and the counter's carry, landing at
  the same phase each time, was never caught. A test reproduces it: 4 edges found of 28 before,
  all 28 after.
- **The logic analyser can stand alone.** A simulator with only logic channels has no scope to
  carry the controls, so the timebase and trigger strip (`AcquisitionControls`) and the two
  cursors (`useInstrumentCursor`) were lifted out of `Scope` and are shared. A logic trigger has no
  level to set.
- **`Transport` takes its speeds**, so a megahertz clock is watched at microseconds a second, and
  labels a speed below a thousandth as simulated time per second.
- **A preset may belong to a group**, so the fan-out checker's driver and receiver families are two
  rows, chosen apart. A grouped preset shows as pressed while its values hold.

## Five channels, four colours — the one shared type that widened

A 4-bit counter with its clock is five logic rows, and ADR 0010 reserved exactly four trace
colours. The options were to let colours repeat on the analyser, to draw every row in one colour as
a mixed-signal scope does, to add a fifth trace token, or to take the clock out of the trace
colours altogether. **Alexander chose the last**, before it was built:

**The clock is drawn in the face's own ink, and the four trace colours are the data's.** The
clock is not a measurement; it is the stimulus every other row is measured against — the
reference a timing diagram is read from, the way the trigger line is drawn in `line` rather than
in a channel's colour. So `ChannelSpec.trace` is now a `TraceColour`: `TraceIndex | 'reference'`.

- **This is a change of shape to a shared type**, in `sim/types.ts`, and the one deliberate
  exception to the phase's criterion. It is a widening: every existing channel still says
  `0 | 1 | 2 | 3` and means what it meant. Only a reader of `trace` had to learn the new value,
  and there are two — the scope and the analyser — through one helper, `traceColour`, that resolves
  `reference` to the `ink` token.
- **The rejected options each cost more.** Repeated colours make the colour a row is drawn in mean
  nothing. One colour for every analyser row would have taken the GPIO demo's commanded and
  read-back rows' colours away to solve a problem only the counter has. A fifth token has nowhere
  to go: warm is severity, mint is the interface, and a violet sits too close to both the blue and
  the magenta traces.
- **It holds for every circuit, not just the counter.** Every clocked circuit draws CLK in ink; a
  flip-flop's inputs take the first two trace colours and Q and Q̄ always the last two, so Q is the
  same colour whichever flip-flop is on screen. The JK gained its Q̄ row from the freed colour.

## Consequences

- `relations/types.ts` and `units.ts`'s `Unit` are untouched. `ChannelSpec.trace` widened to
  admit `'reference'`, by Alexander's decision above. Otherwise the approved `COUNT` and its
  formatter branch are the only change to core beyond registration and new modules.
- 02138 has a formula sheet and a practice mode: five relations, two rules.
- Boolean laws stay off the sheet; they are not relations. A follow-up.
- The course's lab uses 4000-series CMOS, which is not among the agreed four presets. A follow-up.
