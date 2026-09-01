# ADR 0012 — Not everything is a unit, and not every tool is a solver

**Status:** accepted
**Date:** 2026-08-29

## Context

Phase 4 added ten calculators, and four of them do not fit the two abstractions the project
had built by Phase 3. Forcing them in would have made the type system say things that are
false.

- **Decibels.** A dB is the logarithm of a ratio. No dimension vector describes it, and
  adding two decibels multiplies the underlying ratio rather than adding it. As a `Unit` with
  a `toBaseFactor` it would be silently wrong under every arithmetic operation.
- **AWG.** The relationship between gauge and area is exponential and the numbers run
  backwards. It is a lookup, not a scale factor.
- **The resistor colour code.** A lookup with a picture. There is no unknown to find and
  nothing to rearrange.
- **The E-series finder.** A search over a table, which Phase 1 already implements.

## Decision

**dB and AWG are plain functions in their own core modules**, operating on numbers with
documented meaning, not on `Quantity`. A caller that wants a quantity wraps the result. dBm
converts to and from watts, because it is an absolute power on a logarithmic scale rather
than a ratio.

**A tool may declare a `panel` instead of relations.** `ToolPage` renders it in place of the
inputs/readout/derivation face. Such a tool still keeps its state in the URL and still comes
with a worked example, so it behaves like every other tool from the outside. Colour code,
E-series finder and the unit converter are panel tools.

**A tool may declare `annotate`** for a secondary reading that is not a unit conversion. The
conductor tool uses it to print the AWG equivalent under a cross-section in mm², which stays
the primary unit.

Two smaller consequences, recorded so they are not re-litigated:

- **List values travel through the URL joined by `|`, not by a comma.** A comma is a decimal
  separator on a Danish keyboard, and `3,3k|4,7k` has to survive a round trip.
- **`m` is not a parseable unit symbol.** It has meant the milli prefix since Phase 1, and
  `500m` in a current field must stay 500 mA. A length field supplies metres as its
  `defaultUnit`, so a bare number still lands correctly.

## Consequences

- The unit system stays honest: everything in it really is a linear scale on a dimension.
- The one-file rule survives. A panel tool puts its component in its own `.tool.tsx`, and
  ESLint's Fast Refresh rule is waived for exactly that glob, with the reason in the config.
- `registry.test.ts` now distinguishes the two shapes: a tool is either a solver with
  relations and variables, or a panel — never neither.
