import {
  AMPERE,
  type ChannelSpec,
  createEngine,
  createSignalBuffer,
  createSineGenerator,
  HERTZ,
  METRE,
  OHM,
  PERCENT,
  quantity,
  RATIO,
  SECOND,
  SQUARE_METRE,
  SQUARE_MILLIMETRE,
  VOLT,
} from '@bench/core';
import { describe, expect, it } from 'vitest';

import { parseHash } from '../routing/hash.js';
import { acquire } from './acquire.js';
import { moveCursor, readCursor } from './cursor.js';
import { calculatorHref } from './links.js';
import { readScopeSettings } from './scope-settings.js';
import { channelSymbol, measurementSymbol, subscripted } from './symbols.js';

describe('cursor', () => {
  function captured(params: Record<string, string> = {}) {
    const model = createSineGenerator({
      amplitude: quantity(1, VOLT),
      frequency: quantity(100, HERTZ),
      dt: quantity(1e-4, SECOND),
      phase: 0.4,
    });
    const buffer = createSignalBuffer(model.channels, 1 << 13);
    createEngine({ model, buffer, seed: 1 }).advance(2000);
    const settings = readScopeSettings(
      params,
      buffer.channels,
      { dt: 1e-4, capacity: buffer.capacity },
      {
        timePerDivision: 1e-3,
      },
    );
    const frame = acquire({
      buffer,
      settings,
      viewport: { width: 1000, height: 100 },
      channels: [0],
      previous: undefined,
    });
    return { buffer, frame };
  }

  it('reads time relative to the newest sample when free-running, so the right edge is now', () => {
    const { buffer, frame } = captured();
    const reading = readCursor({
      frame,
      buffer,
      dt: 1e-4,
      x: 1000,
      pinnedX: undefined,
      width: 1000,
      channels: [0],
    });
    expect(reading?.time.value).toBeCloseTo(0, 9);
    const left = readCursor({
      frame,
      buffer,
      dt: 1e-4,
      x: 0,
      pinnedX: undefined,
      width: 1000,
      channels: [0],
    });
    expect(left?.time.value).toBeCloseTo(-10e-3, 9);
  });

  it('reads time relative to the trigger when there is one', () => {
    const { buffer, frame } = captured({ trig: '0', tlvl: '0' });
    const reading = readCursor({
      frame,
      buffer,
      dt: 1e-4,
      x: 500,
      pinnedX: undefined,
      width: 1000,
      channels: [0],
    });
    expect(reading?.time.value).toBeCloseTo(0, 9);
  });

  it('measures the time between two cursors, and its frequency', () => {
    const { buffer, frame } = captured();
    // 1000 px across 10 ms: 500 px is 5 ms, which is a 200 Hz period.
    const reading = readCursor({
      frame,
      buffer,
      dt: 1e-4,
      x: 750,
      pinnedX: 250,
      width: 1000,
      channels: [0],
    });
    expect(reading?.delta?.value).toBeCloseTo(5e-3, 12);
    expect(reading?.frequency?.value).toBeCloseTo(200, 9);
    expect(reading?.frequency?.unit).toBe(HERTZ);
  });

  it('reports no frequency for two cursors in the same place', () => {
    const { buffer, frame } = captured();
    const reading = readCursor({
      frame,
      buffer,
      dt: 1e-4,
      x: 300,
      pinnedX: 300,
      width: 1000,
      channels: [0],
    });
    expect(reading?.delta?.value).toBe(0);
    expect(reading?.frequency).toBeUndefined();
  });

  it('reads the recorded value under the cursor', () => {
    const { buffer, frame } = captured();
    const reading = readCursor({
      frame,
      buffer,
      dt: 1e-4,
      x: 1000,
      pinnedX: undefined,
      width: 1000,
      channels: [0],
    });
    expect(reading?.values.get(0)).toEqual(buffer.latest(0));
  });

  it('reads nothing where the record has no sample', () => {
    const { buffer, frame } = captured();
    const past = { ...frame, window: { start: -5, span: 0.01 } };
    const reading = readCursor({
      frame: past,
      buffer,
      dt: 1e-4,
      x: 0,
      pinnedX: undefined,
      width: 1000,
      channels: [0],
    });
    expect(reading?.values.get(0)).toBeUndefined();
  });

  it('has nothing to say about an empty frame', () => {
    const { buffer, frame } = captured();
    expect(
      readCursor({
        frame: { ...frame, status: 'empty' },
        buffer,
        dt: 1e-4,
        x: 1,
        pinnedX: undefined,
        width: 10,
        channels: [0],
      }),
    ).toBeUndefined();
  });

  it.each([
    { x: 50, key: 'ArrowRight', shift: false, expected: 51 },
    { x: 50, key: 'ArrowLeft', shift: false, expected: 49 },
    {
      x: 50,
      key: 'ArrowRight',
      shift: true,
      expected: 70,
      why: 'a division is a tenth of the face',
    },
    { x: 0, key: 'ArrowLeft', shift: false, expected: 0, why: 'stops at the edge' },
    {
      x: undefined,
      key: 'ArrowRight',
      shift: false,
      expected: 101,
      why: 'appears in the middle first',
    },
    { x: 50, key: 'Home', shift: false, expected: 0 },
    { x: 50, key: 'End', shift: false, expected: 200 },
    { x: 50, key: 'Escape', shift: false, expected: undefined },
    { x: 50, key: 'q', shift: false, expected: 50 },
  ])('$key from $x goes to $expected', ({ x, key, shift, expected }) => {
    expect(moveCursor(x, key, shift, 200)).toBe(expected);
  });
});

describe('symbols', () => {
  it.each([
    { symbol: 'V', sub: 'RMS', expected: 'V_{\\mathrm{RMS}}' },
    { symbol: 'V_A', sub: 'min', expected: 'V_{A,\\mathrm{min}}' },
    { symbol: 'I_{LED}', sub: 'pp', expected: 'I_{LED,\\mathrm{pp}}' },
  ])('merges $sub into $symbol without a double subscript', ({ symbol, sub, expected }) => {
    expect(subscripted(symbol, sub)).toBe(expected);
  });

  it('writes a mean as an overline and the shape measurements as their own letters', () => {
    expect(measurementSymbol('V_{out}', 'mean')).toBe('\\overline{V_{out}}');
    expect(measurementSymbol('V', 'frequency')).toBe('f');
    expect(measurementSymbol('V', 'dutyCycle')).toBe('D');
    expect(measurementSymbol('V', 'maximum')).toBe('V_{\\mathrm{max}}');
  });

  it.each([
    { unit: VOLT, expected: 'V' },
    { unit: AMPERE, expected: 'I' },
    { unit: RATIO, expected: 'x' },
  ])('falls back to the letter the unit implies: $expected', ({ unit, expected }) => {
    const spec: ChannelSpec = { id: 'c', labelKey: 'x', unit, trace: 0, kind: 'analog' };
    expect(channelSymbol(spec)).toBe(expected);
    expect(channelSymbol({ ...spec, latexSymbol: 'n' })).toBe('n');
  });
});

describe('calculator links', () => {
  it('opens a calculator on the simulator’s own numbers, each in its field’s unit', () => {
    // An area held in m² goes into the calculator's mm² field as 2.5, not as 2.5e-6.
    const href = calculatorHref('conductor-drop', [
      ['L', quantity(24, METRE), METRE],
      ['A', quantity(2.5e-6, SQUARE_METRE), SQUARE_MILLIMETRE],
      ['I', quantity(0.35, AMPERE), AMPERE],
    ]);
    expect(parseHash(href)).toEqual({
      toolId: 'conductor-drop',
      params: { L: '24', A: '2.5', I: '0.35' },
    });
  });

  it('leaves out a value that is not a number, rather than writing NaN into a field', () => {
    const href = calculatorHref('ohms-law', [
      ['V', quantity(5, VOLT), VOLT],
      ['R', quantity(Number.NaN, OHM), OHM],
    ]);
    expect(parseHash(href).params).toEqual({ V: '5' });
  });

  it('writes a percentage as the calculator’s field expects it', () => {
    expect(parseHash(calculatorHref('x', [['d', quantity(0.25, RATIO), PERCENT]])).params).toEqual({
      d: '25',
    });
  });
});
