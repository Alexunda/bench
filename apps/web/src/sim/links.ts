import { type Quantity, toBaseValue, type Unit } from '@bench/core';

import { buildHash } from '../routing/hash.js';
import { serialiseInUnit } from './scope-settings.js';

/**
 * A link into a calculator, pre-filled with a simulator's own numbers.
 *
 * The acceptance test for the phase is that every simulator links to the calculator computing
 * the same quantity statically. Opening that calculator blank would make the link decorative;
 * opening it on the simulator's values makes the two directly comparable.
 *
 * Each value goes out in the unit of the calculator variable it fills, because a calculator
 * reads a bare number in its field's own unit.
 */
export function calculatorHref(
  toolId: string,
  entries: readonly (readonly [id: string, value: Quantity, unit: Unit])[],
  /** Anything that is not a quantity — which variant of the calculator to open on. */
  extra: Readonly<Record<string, string>> = {},
): string {
  const params: Record<string, string> = { ...extra };
  for (const [id, value, unit] of entries) {
    const base = toBaseValue(value);
    if (Number.isFinite(base)) params[id] = serialiseInUnit(base, unit);
  }
  return buildHash({ toolId, params });
}
