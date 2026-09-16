# ADR 0017 — A practice problem is a circuit that could exist, not a set of independent draws

**Status:** accepted
**Date:** 2026-09-16

## Context

The brief asks the practice mode for "problems from the same relations with randomised
realistic values". Every variable already carries a domain with a range and a sampling scale,
so the obvious generator draws each variable independently and computes the unknown.

The obvious generator is wrong, in four ways that all show up immediately:

- **Physically impossible problems.** `Vs` ranges over 0.1–48 V and `Vf` over 1.6–3.6 V, so a
  large share of draws puts the supply below the LED's forward voltage and asks for a negative
  resistor. The same applies to a tap above its own supply and a junction colder than the air.
- **Absurd magnitudes.** `I·R` with independent draws reaches 2 MV.
- **Values that do not exist.** A 47,213 Ω resistor is not a resistor.
- **One domain, several physical situations.** `R` is 1 Ω to 1 MΩ, which is right for Ohm's
  law and wrong for the conductor relation that deliberately reuses it: 20 m of 1.5 mm² copper
  is 0.23 Ω.

## Decision

**A problem is built the way a circuit is.** The relation declares which variables are the
free inputs — a supply rail and a standard resistor, not a tap voltage — and those are drawn.
Everything else comes from the solver, through the same relations the calculators use. If any
value the relation declares lands outside its domain, the whole draw is discarded and another
is made. Rejection is the common case and not a failure.

**Drawn values are rounded to ones that exist.** A variable's domain says how: an E12 value
for a resistor, a rail for a supply, a cross-section cable is sold in, or two significant
figures by default.

**The parts of one circuit stay within a decade of each other,** per dimension. Without that
rule a "divider" comes out as 39 Ω under 330 kΩ, whose tap is the supply to three figures.

**A relation may narrow a domain for its own context.** The conductor relation says `R` is
1 mΩ to 10 Ω and its current tens of amps, because that is what a cable is.

**The values the student reads are the values the answer is solved from.** Each given is
rounded to the three significant figures it is printed with, and the expected answer is then
solved from exactly those. A problem whose answer moves by more than 0.5% under that rounding
is discarded: the answer would depend on digits nobody was shown.

**Answers are marked within 1%** — the same tolerance the solver calls a conflict — except on
an offset scale, where relative comparison is meaningless: 1% of a 75 °C junction is 3.5 K in
kelvin, so 71 °C would pass. Those variables declare a fixed tolerance instead.

## Consequences

- Every problem is a circuit that could be built, with values that could be bought, and is
  answerable to the last digit it prints. 400 seeds are tested for exactly those properties.
- Generation is deterministic in its seed, so a problem is a link, and a wrong answer is
  revisitable.
- Relations do not reject at the same rate — a series network never fails a draw, an LED
  circuit often does — so the generator retries _within_ a relation before choosing another.
  Retrying the choice instead quietly turned practice into a networks quiz.
- A relation with no realistic worlds would loop and throw rather than ask a nonsense
  question. That is a programming error in the relation's practice spec, not a user error.
