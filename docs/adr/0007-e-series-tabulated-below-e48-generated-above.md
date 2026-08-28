# ADR 0007 — E6/E12/E24 are tabulated; E48 and finer are generated

**Status:** accepted
**Date:** 2026-08-28

## Context

IEC 60063 preferred values are usually described as 10^(n/N) rounded to a fixed number of
significant figures. That description is accurate for E48, E96 and E192 — and wrong for the
three coarse series everyone actually uses.

E24 contains 27, 30, 33, 36 and 39 where the formula gives 26.1, 29.2, 32.7, 36.6 and 41.0.
A generated E24 table looks entirely reasonable and contains values that cannot be bought.

## Decision

Tabulate E6, E12 and E24 as literal arrays. Generate E48, E96 and E192 as
`Number((10 ** (n / count)).toPrecision(3))`.

Tests assert the coarse tables element-by-element against the published standard, and
spot-check the generated ones (E96 must contain 1.02, 1.05, 2.05, 4.75, 9.76; E48 must
contain 1.05, 1.21, 4.64, 9.53).

A separate test asserts that E6 ⊂ E12 ⊂ E24 and E48 ⊂ E96 ⊂ E192, and that **E24 is not a
subset of E48** — E24 has 4.3 where E48 has 4.22 and 4.42. The two families are unrelated,
and merging them would invent parts.

## Consequences

- Regenerating the coarse tables "for consistency" breaks a test that says exactly why.
- Magnitudes are cleaned with `toPrecision(12)` when scaling a decade, because `4.7 * 1000`
  is `4700.000000000001` in binary floating point and a component value that cannot be
  compared for equality is useless.
