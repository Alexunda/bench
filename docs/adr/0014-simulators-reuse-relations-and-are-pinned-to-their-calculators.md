# ADR 0014 — Simulators reuse the calculators' relations and are pinned to them by test

**Status:** accepted; amended by ADR 0021 — the PWM demo's corner now comes from the RC relations
**Date:** 2026-09-15

## Context

Trap 3 says a formula is written down once. The Phase 5 simulators need the same physics the
calculators already solve — a length of copper's resistance, an LED's current through its
resistor, a motor's stall current — and they need some of it thousands of times a frame.

Writing `(Vs − Vf) / Rs` into the GPIO model would be the LED calculator's formula in a second
place. Calling `solve()` on every step instead would be correct and unusably slow: the solver
allocates `Quantity` objects and derivations, and the PWM motor takes 85 000 steps a frame.

## Decision

**Static quantities come from the calculators' own relations, through the solver, once per
configuration change.** A bus segment's resistance is `conductorSizing`; the GPIO and PWM LED's
on-current is `ledSeriesResistor`; the motor's stall current is `ohmsLaw`. The calculators'
rules run on the results too — `ledCurrentRule` directly, and the two new rules, `busSagRule`
and `pwmFilterRule`, through `evaluateRules` on a context the model builds. The hot loop then
works from the resulting base-unit numbers.

**The dynamics are the model's numerical method, not a formula definition.** The ladder walk
that finds the bus's node voltages and the exact first-order updates that move a pin, a filter
or a winding are how a simulator integrates time. They are not what a formula sheet would print,
and they are not restated anywhere else.

**Every simulator is pinned to its calculator by a test, not just by construction.** A one-tap
bus with a stiff source must give exactly the drop the conductor calculator solves for its own
worked example; the GPIO pin, settled high, must draw exactly the current `ledSeriesResistor`
returns; the PWM LED's on-current likewise. If either side changes, the pair fails together.
The link from each simulator opens that calculator pre-filled with the simulator's numbers, so
the agreement is also something a student can check.

**A relation that fails to produce a value it was given the inputs for throws.** The helper
`requireSolved` replaces the tempting `outcome.values.get('If') ?? quantity(0, AMPERE)`, which
would turn a broken relation into a silent zero amps.

## What is still written outside a relation

Recorded so that Phase 6's "no formula written down twice" audit starts from a known list:

- **The RC corner, `1/(2πRC)`, and the PWM ripple closed form** are in `sim/models/pwm.ts`,
  because RC relations are Phase 7. When they exist, the PWM demo must take the corner from
  them.
- **CIE L\*** is a function in `perception/lightness.ts`, the same shape as decibels (ADR 0012).
- **The motor's continuous-conduction speed, `n = D − load`,** is derived algebra in
  `analyseMotorPwm`, documented where it lives.

## Consequences

- A calculator and its simulator cannot drift apart without a failing test.
- The simulators' per-step cost is arithmetic on numbers, which is what makes the 60 fps
  criterion achievable at all.
- Phase 6 inherits a short, explicit list of formulas that live outside the relation registry,
  rather than discovering them.
