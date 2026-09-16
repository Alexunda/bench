# ADR 0016 — A relation states its equations, expands its rearrangements, and says how to practise it

**Status:** accepted
**Date:** 2026-09-16

## Context

Phase 6's kickoff asks whether the Phase 2 relation model carries enough metadata for a
formula sheet and a quiz generator. It does not, in three specific ways.

- **`canonicalSolution: VariableId` cannot describe a relation.** Six of the nine relations
  are more than one equation. Ohm's law states `V = I·R` _and_ `P = V·I`; the loaded divider
  states the parallel lower leg, the tap it produces and the error against the unloaded
  formula. A sheet built from one canonical solution would print a third of what a student
  needs. The field is ambiguous as well: two solutions solve `runtime`, and two solve `ΔT`.
- **`steps` was declared in Phase 2 and never used**, and the solver rendered it with values
  already substituted — which puts units inside the algebra. Nothing let a step reuse another
  solution's line either, so writing the steps for `R = P/I²` would have meant writing
  `P = I²·R` a second time: exactly the duplication trap 3 is about.
- **Nothing said how to generate a problem.** Sampling each variable independently from its
  domain produces circuits that cannot exist (ADR 0017).

## Decision

Three additions to `relations/types.ts`, and one removal.

**A solution may declare `statement: true`.** Those are the relation's defining equations:
what the formula sheet prints, and the only place a rearrangement's steps may start. Every
relation declares at least one. `canonicalSolution` is removed. Ohm's law marks four —
`V = I·R`, `P = V·I`, `P = I²·R`, `P = V²/R` — because that set is how a formula sheet prints
the power relations, and every other rearrangement starts from one of them.

**Every non-statement declares `steps`,** rendered symbolically, and a step is either a line
of LaTeX or `{ use }` naming another solution of the same relation. A step's sentence says
what is done to reach the _next_ line, the way a textbook writes the operation in the margin.
The derivation appends the solved form, the substituted form and the result, so steps hold
only what comes in between.

**A solution's identity is derived, not declared:** `solutionKey` is `solves` plus its sorted
`requires`, as `P(I,R)`. An id written out 42 times is an id that eventually gets copy-pasted
wrong; a derived one cannot be. It is what `use` references and what the practice log records.

**A relation declares `practice`** — the free inputs to sample, any companion relation a
problem needs, and any domain that means something different here (ADR 0017) — and a
`noteKey`, the conditions under which its statements hold. The note is required: applying a
formula outside its validity is the mistake a formula sheet exists to prevent, and trap 5 is
exactly that mistake.

## Consequences

- The formula sheet, the step-by-step toggle and the practice generator are three consumers
  of one declaration, as the derivation panel already was. A relation added in core appears in
  all four with no other edit.
- `registry.test.ts` enforces the shape: at least one statement, steps on every rearrangement,
  every expansion starting from a statement, every `use` resolving, distinct solution keys,
  and a fixed tolerance on every offset-unit variable.
- `Derivation` gained `solutionKey`, which also gives a reader of a derivation the solution's
  `requires` — `inputs` holds only the scalars, so a list variable was invisible there.
- Phase 7 adds relations to a model that now asks for more per relation: statements, steps,
  a practice spec and a note. That is more to write, and all of it is content a learning tool
  needs anyway.
