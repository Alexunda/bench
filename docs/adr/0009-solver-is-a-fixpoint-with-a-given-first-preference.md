# ADR 0009 — The solver is a fixpoint that prefers what the user actually typed

**Status:** accepted
**Date:** 2026-08-29

## Context

The brief is emphatic that this is not a symbolic algebra system: rearrangements are written
by hand. That leaves the question of which rearrangement to apply when several are available.

Given V and I, `P` can come from `V·I`, from `I²R` once R is derived, or from `V²/R`. All
three produce 6 W. Only the first is the explanation a student should read, and only a
deterministic choice can be tested — or replayed identically, which Phase 5 requires.

## Decision

Repeatedly apply the single best applicable solution until nothing more can be derived.
"Best" is: a solution whose inputs were **all supplied by the user** outranks one that leans
on a derived value; ties break by declaration order, relations first, then solutions.

Ohm's law therefore declares all twelve rearrangements of the V/I/R/P set explicitly, rather
than letting six of them fall out by chaining. Chaining would still reach the right number,
but by the long way round.

Two further consequences of the same principle:

- **List variables are input-only.** They can be required, never solved for. Inverting a
  network is a search, not a rearrangement, and Phase 1's `findBestCombination` already
  answers that question properly.
- **Over-determined input reports every disagreeing variable, not one.** If V, I and R
  mutually contradict, all three are flagged. Nothing in the input says which was mistyped,
  and picking one would be a guess presented as an answer. The default tolerance is 1%, so
  entering a rounded 217 Ω beside 5 V and 23 mA is not treated as a contradiction.

## Consequences

- The derivation panel always shows the direct route, and the same input always produces the
  same derivations in the same order.
- Adding a rearrangement to a relation can change which derivation is displayed. The
  ordering test in `solver.test.ts` pins the current choice so that change is deliberate.
- `convert()` doubles as the dimension check on every result: a rearrangement that produces
  the wrong dimension throws at the point of computation rather than returning a plausible
  wrong number.
