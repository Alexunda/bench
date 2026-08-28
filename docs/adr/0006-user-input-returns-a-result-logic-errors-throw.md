# ADR 0006 — Bad user input returns a result; bad program logic throws

**Status:** accepted
**Date:** 2026-08-28

## Context

Core has two failure modes that look similar in a type signature and are completely
different in kind. A user typing `4k7k` into a field is ordinary, expected, and happens
continuously while someone is mid-keystroke. Bench itself trying to add volts to amperes is
a bug that should never reach a user.

Using exceptions for both means the UI wraps every keystroke in a `try`/`catch` and cannot
distinguish "keep typing" from "this build is broken". Using result objects for both means a
genuine bug returns a value that a caller can ignore.

## Decision

Split them by origin:

- **`parseQuantity` returns a discriminated `ParseResult`.** Failure carries a `code`, the
  original `input`, a `messageKey` for the locale files, and an English `detail` that is
  never rendered. Six codes: `empty`, `unparseable`, `unknown-unit`,
  `multiple-decimal-separators`, `not-finite`, `unit-mismatch`.
- **Arithmetic throws** `DimensionError` or `OffsetUnitError`. These are assertions about
  Bench's own correctness, and they should fail a test, not degrade a readout.
- **Division by zero is neither.** `R = V / 0 A` returns `Infinity`, because an open circuit
  is a real state of a real circuit. Flagging it is the Phase 2 validation layer's job.
- **The formatter never throws.** It renders a placeholder (`—`) for non-finite values,
  because formatting runs during render and a crash there takes the page down.

## Consequences

- A field can show a specific message per error code without a `try`/`catch`.
- `messageKey` keeps the no-hardcoded-strings rule intact from Phase 1, before any locale
  file exists.
- Phase 2's solver can rely on arithmetic being total for well-formed input, and on failure
  being loud for anything else.
