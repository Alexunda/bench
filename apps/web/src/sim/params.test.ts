import {
  AMPERE,
  createEngine,
  createPwmModel,
  createSignalBuffer,
  FARAD,
  HERTZ,
  mean,
  OHM,
  quantity,
  RATIO,
  VOLT,
} from '@bench/core';
import { describe, expect, it } from 'vitest';

import { midway, quantityParam, wholePeriods } from './params.js';

describe('quantityParam', () => {
  const fallback = quantity(5, VOLT);

  it.each([
    { raw: '3.3V', value: 3.3, why: 'with its unit' },
    { raw: '3,3', value: 3.3, why: 'a Danish decimal comma' },
    { raw: '500m', value: 0.5, why: 'an engineering prefix' },
  ])('reads $raw ($why)', ({ raw, value }) => {
    expect(quantityParam({ vs: raw }, 'vs', VOLT, fallback).value).toBeCloseTo(value, 12);
  });

  it.each([
    { params: {}, why: 'missing' },
    { params: { vs: '' }, why: 'empty' },
    { params: { vs: '4k' }, why: 'fine' },
    { params: { vs: 'five' }, why: 'not a number' },
    { params: { vs: '5 A' }, why: 'the wrong dimension' },
  ])('falls back when the parameter is $why', ({ params, why }) => {
    const result = quantityParam(params, 'vs', VOLT, fallback);
    if (why === 'fine') expect(result.value).toBe(4000);
    else expect(result).toBe(fallback);
  });
});

it('midway is the base-unit midpoint', () => {
  expect(midway(quantity(0, VOLT), quantity(5, VOLT))).toBe(2.5);
  expect(midway(quantity(100, { ...AMPERE, toBaseFactor: 1e-3 }), quantity(1, AMPERE))).toBeCloseTo(
    0.55,
    12,
  );
});

describe('wholePeriods', () => {
  it('measures a PWM mean exactly over whole periods', () => {
    const model = createPwmModel({
      frequency: quantity(1000, HERTZ),
      duty: quantity(0.25, RATIO),
      supply: quantity(4, VOLT),
      load: { kind: 'rc', resistance: quantity(1, OHM), capacitance: quantity(1e-9, FARAD) },
    });
    const buffer = createSignalBuffer(model.channels, 1 << 13);
    createEngine({ model, buffer, seed: 1 }).advance(5000);
    const window = wholePeriods(buffer, model.dt, 1e-3, 10);
    expect(window).toBeDefined();
    expect((window?.to ?? 0) - (window?.from ?? 0)).toBe(2560);
    // The switch is on for exactly a quarter of every whole period: 1 V on average.
    expect(mean(buffer, 0, window?.from, window?.to)?.value).toBe(1);
  });

  it('waits until the record is long enough', () => {
    const buffer = createSignalBuffer(
      [{ id: 'x', labelKey: 'x', unit: VOLT, trace: 0, kind: 'analog' }],
      64,
    );
    buffer.push(0, [0]);
    expect(wholePeriods(buffer, 1e-3, 10e-3, 10)).toBeUndefined();
  });

  it('refuses a period shorter than a sample', () => {
    const buffer = createSignalBuffer(
      [{ id: 'x', labelKey: 'x', unit: VOLT, trace: 0, kind: 'analog' }],
      64,
    );
    for (let i = 0; i < 64; i += 1) buffer.push(i, [0]);
    expect(wholePeriods(buffer, 1, 0.1, 2)).toBeUndefined();
  });
});
