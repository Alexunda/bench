# ADR 0008 — A formula is declared once, as a function of a renderer

**Status:** accepted
**Date:** 2026-08-29

## Context

Every solve must produce three things from the same relationship: the symbolic form
(`R = V/I`), the same form with values substituted (`R = 12.0 V / 500 mA`), and — from
Phase 6 — an entry in a generated formula sheet. Trap 3 in the brief names the failure mode
directly: the formula ends up written once in the calculator, once in the formula sheet and
once in the quiz generator, and the three drift apart.

A template string with placeholders is the obvious approach and a bad one, because LaTeX is
made of braces and so is every placeholder syntax.

## Decision

A solution declares its LaTeX **once**, as a function of a renderer:

```ts
latex: (w) => `${w('R')} = \\frac{${w('V')}}{${w('I')}}`;
```

`LatexRenderer` maps a variable id to a string. Call the declaration with a renderer that
returns symbols and the result is symbolic; call it with one that returns formatted values
and the result is substituted. The variable being solved for always renders as its symbol,
because it is the unknown.

Two consequences follow directly:

- **Squared terms are parenthesised** — `\left(I\right)^{2}`, not `I^{2}`. Under
  substitution the latter becomes `0.500\,\mathrm{A}^{2}`, where the exponent binds to the
  unit rather than the quantity. The redundant parentheses in the symbolic form are the
  price of the substituted form being correct.
- **List variables take a term template.** `w('Rlist', (e) => \`\\frac{1}{${e}}\`)`puts the
substitution inside each summand, so the parallel formula renders as`1/100 Ω + 1/220 Ω` rather than wrapping a reciprocal around the whole sum.

## Consequences

- There is exactly one place any formula exists. Phase 6's formula sheet is a third caller
  of the same function, not a second copy of the string.
- Relations cannot render a variable they do not declare: the renderer throws, and a
  registry-wide test renders every solution in both modes to catch it at build time.
- LaTeX lives in core, which means core also owns quantity-to-LaTeX formatting. That is
  consistent with rule 4 — a number inside a formula is still a number no component formats.
