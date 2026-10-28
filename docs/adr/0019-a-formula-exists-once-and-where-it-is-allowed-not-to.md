# ADR 0019 — A formula exists once, and the three places that are allowed an exception

**Status:** accepted; amended by ADR 0021 — the step response is a fourth pinned exception, and
`τ = RC`, `τ = L/R` and the corner are relations now
**Date:** 2026-09-16

## Context

Phase 6 is done when "no formula is written down twice anywhere in the repo". An audit at the
start of the phase found that it was not true, in two different kinds of place.

**Static calculations that restated a relation:**

- `dividerLoadingRule` recomputed the loading error the loaded divider already solves.
- `busSagRule` recomputed the sag `solveBus` already returns.
- `bus.ts` wrote out `I²R` and `V·I` for its four power figures.
- The percentage-error formula appeared in the solver, in the E-series combination search and
  in the AWG lookup, beside an `errorPercent` helper that already existed.
- `D·Vs` appeared three times and `I·D` twice across the PWM and GPIO models; `τ = RC` and
  `τ = L/R` twice each.

**Numerics in a hot loop or a search**, which ADR 0014 had already reasoned about for the
simulators: the GPIO model's per-step `(V − Vf)/R`, the motor's back-EMF current, and
`parallelResistance` inside a pair search that evaluates up to ~300 000 combinations.

## Decision

**Every static duplicate is removed.** Rules read the values their relations produce. The
bus's dissipation comes from `ohmsLaw` through the solver, once per configuration change, and
its sag from `conductorSizing` — the same relation the conductor calculator uses for a drop.
The repeated helpers collapse to one definition each: `errorPercent` in `quantity/arithmetic`,
and `switchedAverage`, `rcTimeConstant`, `rlTimeConstant` and `cornerFrequency` in
`sim/first-order`.

**Three exceptions remain, and they are the hot paths.** A model that integrates a pin's edge,
a winding's current or a filter's output computes the same arithmetic thousands of times a
frame, and `solve()` allocates `Quantity` objects, derivations and LaTeX. The E-series search
is the same argument at a different scale. Each is pinned to its relation by a test, so the
two cannot drift apart even though the arithmetic is written in two forms.

**`τ = RC`, `τ = L/R` and the corner frequency now exist once each, in `sim/first-order`, and
become relations in Phase 7**, which is where BRIEF already says the RC and RL tools arrive.
That file is the one place Phase 7 has to look.

## Consequences

- The formula sheet prints the only copy of every formula it shows.
- A rule can no longer disagree with the relation it is warning about, because it no longer
  computes anything the relation computes.
- The bus solve now runs a handful of solver calls per configuration change. It is not in the
  frame loop — `solveLadder` is — so the cost buys the guarantee and nothing else.
- The list of exceptions is short, explicit and testable, which is what ADR 0014 promised
  Phase 6 would inherit rather than discover.
