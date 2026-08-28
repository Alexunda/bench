# ADR 0004 — R-notation wins over the SI prefixes it collides with

**Status:** accepted
**Date:** 2026-08-28

## Context

The input parser must accept both SI prefixes (`3.3k`, `10 mA`) and electronics resistor
notation, where a letter stands in for the decimal point (`4k7`, `1R2`, `R47`). The two
notations overlap on three characters:

- **`R`** is ronna (10²⁷) in SI since 2022, and the decimal point for ohms in electronics.
- **`K`** is kelvin as a unit, and is widely typed as kilo inside infix notation (`4K7`).
- **`E`** is exa (10¹⁸), and also the exponent marker in `1E-3`.

Guessing wrong is not a cosmetic failure. Reading `4R7` as 4.7 × 10²⁷ Ω rather than 4.7 Ω
is off by twenty-seven orders of magnitude, and the value looks plausible in a field.

## Decision

Resolve each collision in favour of what an electronics student actually types:

1. **`R` is never a prefix.** Ronna is removed from both the parse and the format tables.
   `R` means ohms, and in infix position it is the decimal point.
2. **`K` is kilo only between digits.** `4K7` is 4.7 kΩ; standalone `K` is kelvin. The
   infix position is unambiguous because a unit cannot sit between two digit runs.
3. **`E`/`e` are never infix separators.** Exponent notation wins, so `1E3` is 1000.
4. The formatter emits prefixes only in the range yocto..yotta (±24). Quetta and ronna are
   excluded with their small-end counterparts; values outside that range fall back to
   scientific notation rather than growing the table.

## Consequences

- Bench cannot express 10²⁷ Ω, which no circuit contains.
- The parse and format prefix tables are deliberately asymmetric: the parser additionally
  accepts `u`, `µ` (U+00B5) and `μ` (U+03BC) for micro, while the formatter emits only `µ`.
- A user who genuinely means ronna is out of luck, and that is the correct trade.
