import { describe, expect, it } from 'vitest';

import { expectClose } from '../test-support/close.js';
import { findBestCombination, parallelResistance, suggestStandardValue } from './combinations.js';

describe('parallelResistance', () => {
  it.each([
    { first: 100, second: 100, expected: 50, why: 'two equal resistors halve' },
    { first: 10000, second: 10000, expected: 5000, why: 'equal, larger magnitude' },
    { first: 1000, second: 100, expected: 90.909090909, why: 'dominated by the smaller' },
    { first: 1000, second: 1e12, expected: 999.999999, why: 'a huge parallel leg barely matters' },
  ])('$first ∥ $second = $expected ($why)', ({ first, second, expected }) => {
    expectClose(parallelResistance(first, second), expected, 1e-6);
  });

  it('is zero when either leg is zero, because a short wins', () => {
    expect(parallelResistance(0, 1000)).toBe(0);
  });
});

describe('findBestCombination', () => {
  // Hand-verifiable goldens: these are exact, so they do not depend on the search strategy.
  it('finds an exact parallel pair for 50 Ω, which E24 cannot hit with one resistor', () => {
    const result = findBestCombination(50, 'E24', { modes: ['parallel'] });

    expect(result).toBeDefined();
    expectClose(result!.value, 50, 1e-9);
    expectClose(result!.errorPercent, 0);
    expectClose(parallelResistance(result!.first, result!.second), 50, 1e-9);
  });

  it('finds an exact series pair for 5000 Ω', () => {
    const result = findBestCombination(5000, 'E24', { modes: ['series'] });

    expect(result).toBeDefined();
    expectClose(result!.value, 5000, 1e-9);
    expectClose(result!.first + result!.second, 5000, 1e-9);
  });

  it('beats the best single E24 value for 173.91 Ω', () => {
    const single = 3.5017; // |error| of 180 Ω, the nearest single E24 value
    const result = findBestCombination(173.91, 'E24');

    expect(result).toBeDefined();
    expect(Math.abs(result!.errorPercent)).toBeLessThan(single);
    expect(Math.abs(result!.errorPercent)).toBeLessThan(1);
  });

  it('reports a value consistent with its own mode and operands', () => {
    for (const target of [173.91, 2718, 33333, 0.55]) {
      const result = findBestCombination(target, 'E24');
      expect(result).toBeDefined();

      const recomputed =
        result!.mode === 'series'
          ? result!.first + result!.second
          : parallelResistance(result!.first, result!.second);

      expectClose(result!.value, recomputed, 1e-9);
    }
  });

  it('only ever proposes real standard values', () => {
    const result = findBestCombination(173.91, 'E12');
    expect(result).toBeDefined();

    for (const value of [result!.first, result!.second]) {
      const mantissa = value / 10 ** Math.floor(Math.log10(value));
      const e12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
      expect(e12.some((v) => Math.abs(v - mantissa) < 1e-6)).toBe(true);
    }
  });

  it('breaks ties toward the smaller spread, since mismatched pairs track tolerance worse', () => {
    // 100 ∥ 100 = 50 and (many) other exact pairs exist; the balanced one must win.
    const result = findBestCombination(50, 'E24', { modes: ['parallel'] });
    expect(result!.first).toBe(result!.second);
  });
});

describe('suggestStandardValue', () => {
  it('offers only a single value when that value is close enough', () => {
    const suggestion = suggestStandardValue(4700, 'E24');

    expectClose(suggestion.single.value, 4700, 1e-9);
    expectClose(suggestion.single.errorPercent, 0);
    expect(suggestion.combination).toBeUndefined();
  });

  it('adds a combination once the single value misses by more than the threshold', () => {
    const suggestion = suggestStandardValue(173.91, 'E24');

    expectClose(suggestion.single.value, 180, 1e-9);
    expect(suggestion.combination).toBeDefined();
    expect(Math.abs(suggestion.combination!.errorPercent)).toBeLessThan(
      Math.abs(suggestion.single.errorPercent),
    );
  });

  it('respects a custom threshold', () => {
    // 180 Ω is 3.5% off. With a 5% threshold that is acceptable, so no combination is offered.
    expect(suggestStandardValue(173.91, 'E24', 5).combination).toBeUndefined();
    expect(suggestStandardValue(173.91, 'E24', 0.5).combination).toBeDefined();
  });
});

describe('combination guards', () => {
  it.each([
    { target: 0, why: 'zero' },
    { target: -100, why: 'negative' },
    { target: Number.NaN, why: 'NaN' },
  ])('throws for a $why target', ({ target }) => {
    expect(() => findBestCombination(target, 'E24')).toThrow(RangeError);
  });

  it('reaches an exact hit in E192, where a pair can land on the target outright', () => {
    // 1.91 + 172 = 173.91 exactly. The suggestion layer only shows a second component when
    // it genuinely improves on the single value, and here it does.
    const suggestion = suggestStandardValue(173.91, 'E192', 0);

    expect(suggestion.combination).toBeDefined();
    expectClose(suggestion.combination!.errorPercent, 0);
    expect(Math.abs(suggestion.combination!.errorPercent)).toBeLessThan(
      Math.abs(suggestion.single.errorPercent),
    );
  });
});
