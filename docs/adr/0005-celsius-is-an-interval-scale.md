# ADR 0005 — °C is an interval scale, and arithmetic enforces it

**Status:** accepted
**Date:** 2026-08-28

## Context

The unit system covers °C because Phase 4 computes resistor temperature rise from a package
θJA figure. °C is unlike every other unit in the system: its zero is arbitrary, so it is an
interval scale rather than a ratio scale.

Treating it like the others produces answers that are wrong but plausible. `20 °C + 5 °C`
evaluates to 25 °C under naive arithmetic, and means nothing. `2 × 20 °C` evaluates to
40 °C, which is not twice as hot by any measure.

## Decision

Model the offset explicitly on `Unit` (`toBaseOffset`, 273.15 for °C) and enforce four rules
in `arithmetic.ts`:

| Operation                                    | Result                                   |
| -------------------------------------------- | ---------------------------------------- |
| `°C + °C`                                    | throws `OffsetUnitError`                 |
| `°C − °C`                                    | a difference, in **K**                   |
| `°C + K` and `K + °C`                        | stays in **°C** — an ambient plus a rise |
| `°C − K`                                     | stays in **°C**; `K − °C` throws         |
| `multiply`, `divide`, `scale`, `power` on °C | throws `OffsetUnitError`                 |

°C is also excluded from SI prefixing, since `25 m°C` is not a quantity anyone writes.

## Consequences

- Phase 4's temperature rise falls out correctly: θJA × P is a rise in K, and
  `ambient + rise` is an absolute junction temperature in °C.
- Code that wants arithmetic freedom converts to K first, which is explicit and correct.
- °C is the only unit in the system with an offset, so this machinery has exactly one user
  today. It is still worth having, because the failure mode it prevents is silent.
