/**
 * Core distinguishes two failure modes, and the distinction is deliberate.
 *
 * Bad *user input* is expected and routine, so the parser returns a discriminated result
 * rather than throwing — a UI cannot render a stack trace into a field label.
 *
 * Bad *program logic*, such as adding volts to amperes, is a bug in Bench itself. It throws,
 * loudly, so it fails a test rather than silently producing a plausible wrong number.
 */

export class DimensionError extends Error {
  override readonly name = 'DimensionError';

  constructor(message: string) {
    super(message);
  }
}

export class OffsetUnitError extends Error {
  override readonly name = 'OffsetUnitError';

  constructor(message: string) {
    super(message);
  }
}
