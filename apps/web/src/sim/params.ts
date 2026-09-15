import {
  parseQuantity,
  type Quantity,
  type SignalBuffer,
  toBaseValue,
  type Unit,
} from '@bench/core';

/**
 * A tool parameter as a quantity, or `fallback` when the text does not describe one.
 *
 * A simulator rebuilds from its parameters on every keystroke, and a half-typed "4k" or a
 * volts field holding "5 A" must not take the running model down. `expectedUnit` is what
 * rejects the second: `defaultUnit` alone only fills in a missing unit, and happily parses
 * amperes in a volts field. The field itself shows the
 * parse error; the model keeps running on the last sensible value.
 */
export function quantityParam(
  params: Readonly<Record<string, string>>,
  key: string,
  unit: Unit,
  fallback: Quantity,
): Quantity {
  const raw = params[key];
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = parseQuantity(raw, { defaultUnit: unit, expectedUnit: unit });
  return parsed.ok ? parsed.quantity : fallback;
}

/** Halfway between two levels, in base units: a default trigger level. */
export function midway(a: Quantity, b: Quantity): number {
  return (toBaseValue(a) + toBaseValue(b)) / 2;
}

/**
 * The last `count` whole periods of the record, as `[from, to)`, by counting samples rather
 * than searching by time. A mean, an RMS or a ripple is exact only over whole periods, and
 * finding the start by time can land a sample either side and skew it. `undefined` until the
 * record is that long.
 */
export function wholePeriods(
  buffer: SignalBuffer,
  dt: number,
  period: number,
  count: number,
): { readonly from: number; readonly to: number } | undefined {
  const perPeriod = Math.round(period / dt);
  const samples = perPeriod * count;
  if (perPeriod < 1 || buffer.length < samples + 1) return undefined;
  const to = buffer.length - 1;
  return { from: to - samples, to };
}
