import { createSignalBuffer, RATIO, VOLT, type ChannelSpec } from '@bench/core';
import { describe, expect, it } from 'vitest';

import {
  autoRange,
  envelopeColumns,
  gridGeometry,
  HORIZONTAL_DIVISIONS,
  logicRuns,
  nearestTimebase,
  niceStep,
  placeRecord,
  plotPoints,
  plotX,
  plotY,
  stepScale,
  timebaseLadder,
  timeToX,
  trailingWindow,
  valueToY,
  VERTICAL_DIVISIONS,
  xToTime,
  yToValue,
} from './geometry.js';

const VIEWPORT = { width: 800, height: 400 };
const AXIS = { perDivision: 1, centre: 0 };

const ANALOG: ChannelSpec = {
  id: 'v',
  labelKey: 'sim.channel.voltage',
  unit: VOLT,
  trace: 0,
  kind: 'analog',
};
const LOGIC: ChannelSpec = {
  id: 'd',
  labelKey: 'sim.channel.comparator',
  unit: RATIO,
  trace: 1,
  kind: 'logic',
};

function envelopeOf(values: readonly number[], columns: number, channels = [ANALOG]) {
  const buffer = createSignalBuffer(channels, Math.max(values.length, 1));
  values.forEach((value, index) => buffer.push(index, [value, value]));
  return buffer.envelope(0, 0, values.length, columns);
}

describe('time axis', () => {
  it.each([
    { time: 0, x: 0, why: 'the left edge' },
    { time: 0.5, x: 400, why: 'the middle' },
    { time: 1, x: 800, why: 'the right edge' },
    { time: 0.25, x: 200, why: 'a quarter along' },
  ])('t=$time maps to x=$x ($why)', ({ time, x }) => {
    expect(timeToX(time, { start: 0, span: 1 }, VIEWPORT)).toBeCloseTo(x, 9);
  });

  it('respects a window that does not start at zero', () => {
    expect(timeToX(10, { start: 10, span: 2 }, VIEWPORT)).toBeCloseTo(0, 9);
    expect(timeToX(12, { start: 10, span: 2 }, VIEWPORT)).toBeCloseTo(800, 9);
  });

  it('round-trips through xToTime', () => {
    const axis = { start: 3, span: 0.02 };
    for (const time of [3, 3.005, 3.019]) {
      expect(xToTime(timeToX(time, axis, VIEWPORT), axis, VIEWPORT)).toBeCloseTo(time, 9);
    }
  });

  it('trailingWindow ends at the newest sample', () => {
    expect(trailingWindow(5, 2)).toEqual({ start: 3, span: 2 });
  });
});

describe('value axis', () => {
  it('puts the centre value at the vertical middle', () => {
    expect(valueToY(0, AXIS, VIEWPORT)).toBeCloseTo(200, 9);
    expect(valueToY(5, { perDivision: 1, centre: 5 }, VIEWPORT)).toBeCloseTo(200, 9);
  });

  it('grows upward, which is the opposite of the canvas y axis', () => {
    expect(valueToY(1, AXIS, VIEWPORT)).toBeLessThan(valueToY(0, AXIS, VIEWPORT));
  });

  it.each([
    { value: 4, y: 0, why: 'four divisions up is the top edge' },
    { value: -4, y: 400, why: 'four down is the bottom' },
    { value: 2, y: 100, why: 'two up is a quarter from the top' },
  ])('$value V lands at y=$y ($why)', ({ value, y }) => {
    // Eight vertical divisions at 1 V each: the face spans -4 V to +4 V.
    expect(valueToY(value, AXIS, VIEWPORT)).toBeCloseTo(y, 9);
  });

  it('round-trips through yToValue', () => {
    const axis = { perDivision: 0.5, centre: 2.5 };
    for (const value of [0, 2.5, 4.1, -1]) {
      expect(yToValue(valueToY(value, axis, VIEWPORT), axis, VIEWPORT)).toBeCloseTo(value, 9);
    }
  });
});

describe('niceStep', () => {
  it.each([
    { rough: 1, expected: 1 },
    { rough: 0.9, expected: 1 },
    { rough: 1.1, expected: 2 },
    { rough: 2, expected: 2 },
    { rough: 2.1, expected: 5 },
    { rough: 5, expected: 5 },
    { rough: 5.1, expected: 10 },
    { rough: 12, expected: 20 },
    { rough: 0.037, expected: 0.05 },
    { rough: 3.3e-6, expected: 5e-6 },
    { rough: 7e5, expected: 1e6 },
  ])('rounds $rough up to $expected', ({ rough, expected }) => {
    expect(niceStep(rough)).toBeCloseTo(expected, 12);
  });

  it.each([
    { rough: 0, why: 'zero' },
    { rough: -5, why: 'negative' },
    { rough: Number.NaN, why: 'not a number' },
    { rough: Number.POSITIVE_INFINITY, why: 'infinite' },
  ])('falls back to 1 for a $why step', ({ rough }) => {
    expect(niceStep(rough)).toBe(1);
  });

  it('only ever returns 1, 2 or 5 times a power of ten', () => {
    for (let i = 1; i < 400; i += 1) {
      const step = niceStep(i * 0.017);
      const mantissa = step / 10 ** Math.round(Math.log10(step));
      expect([0.1, 0.2, 0.5, 1, 2, 5, 10]).toContainEqual(
        // Floating point leaves 0.30000000000000004-shaped values behind.
        Number(mantissa.toPrecision(6)),
      );
    }
  });
});

describe('autoRange', () => {
  it('fits a signal inside the face with headroom', () => {
    const axis = autoRange(-10, 10);
    const full = axis.perDivision * VERTICAL_DIVISIONS;
    expect(full).toBeGreaterThanOrEqual(20);
  });

  it('snaps the centre to a whole division, so grid lines read round numbers', () => {
    const axis = autoRange(0, 3.7);
    expect(axis.centre % axis.perDivision).toBeCloseTo(0, 9);
  });

  it('centres a symmetric signal on zero', () => {
    expect(autoRange(-5, 5).centre).toBe(0);
  });

  it('gives a flat signal a scale rather than a division of zero', () => {
    const axis = autoRange(3.3, 3.3);
    expect(axis.perDivision).toBeGreaterThan(0);
    expect(Number.isFinite(valueToY(3.3, axis, VIEWPORT))).toBe(true);
  });

  it('gives a flat signal at zero a usable scale too', () => {
    const axis = autoRange(0, 0);
    expect(axis.perDivision).toBeGreaterThan(0);
  });

  it.each([
    { min: Number.NaN, max: 1 },
    { min: 0, max: Number.POSITIVE_INFINITY },
  ])('falls back when handed $min to $max', ({ min, max }) => {
    const axis = autoRange(min, max);
    expect(axis.perDivision).toBe(1);
    expect(axis.centre).toBe(0);
  });

  it('keeps a small signal readable rather than showing it as a flat line', () => {
    // 10 mV peak-to-peak should fill the face, not sit in one division.
    const axis = autoRange(-0.005, 0.005);
    expect(axis.perDivision).toBeLessThanOrEqual(0.002);
  });
});

describe('placeRecord', () => {
  const window = { start: 0, span: 0.08 };

  it('takes the whole width once the record covers the window', () => {
    expect(placeRecord(0, window, VIEWPORT)).toMatchObject({ startX: 0, width: 800 });
  });

  it('sits at the right-hand end while the buffer is still filling', () => {
    // 62.5 ms of record in an 80 ms sweep: the newest data is at the right and the
    // unrecorded past is blank to its left.
    const placement = placeRecord(0.08 - 0.0625, window, VIEWPORT);
    expect(placement.startX).toBeCloseTo(175, 6);
    expect(placement.width).toBeCloseTo(625, 6);
  });

  it('asks for one column per pixel of the space it actually occupies', () => {
    expect(placeRecord(0.04, window, VIEWPORT).columns).toBe(400);
  });

  it('clamps a record older than the window rather than drawing off the left edge', () => {
    expect(placeRecord(-999, window, VIEWPORT).startX).toBe(0);
  });

  it('clamps a record newer than the window rather than a negative width', () => {
    const placement = placeRecord(999, window, VIEWPORT);
    expect(placement.startX).toBe(800);
    expect(placement.width).toBe(0);
  });

  it('never asks for fewer than one column', () => {
    expect(placeRecord(999, window, VIEWPORT).columns).toBe(1);
  });
});

describe('grid', () => {
  it('has one more line than it has divisions, because the edges count', () => {
    const grid = gridGeometry(VIEWPORT);
    expect(grid.verticals).toHaveLength(HORIZONTAL_DIVISIONS + 1);
    expect(grid.horizontals).toHaveLength(VERTICAL_DIVISIONS + 1);
  });

  it('spans the full viewport', () => {
    const grid = gridGeometry(VIEWPORT);
    expect(grid.verticals[0]).toBe(0);
    expect(grid.verticals[grid.verticals.length - 1]).toBe(800);
    expect(grid.horizontals[grid.horizontals.length - 1]).toBe(400);
  });

  it('puts the centre cross in the middle', () => {
    expect(gridGeometry(VIEWPORT)).toMatchObject({ centreX: 400, centreY: 200 });
  });
});

describe('envelopeColumns', () => {
  it('gives one column per envelope column', () => {
    const columns = envelopeColumns(envelopeOf([0, 1, 2, 3, 4, 5, 6, 7], 4), AXIS, VIEWPORT);
    expect(columns).toHaveLength(4);
  });

  it('spaces columns evenly across the width', () => {
    const columns = envelopeColumns(envelopeOf([0, 1, 2, 3], 4), AXIS, VIEWPORT);
    expect(columns.map((c) => c.x)).toEqual([0, 200, 400, 600]);
  });

  it('puts top above bottom, since the higher voltage has the smaller y', () => {
    const columns = envelopeColumns(envelopeOf([-2, 2], 1), AXIS, VIEWPORT);
    expect(columns[0]?.top).toBeLessThan(columns[0]?.bottom as number);
  });

  it('drops empty columns rather than drawing them at zero', () => {
    // Two samples across eight columns leaves six with nothing in them.
    expect(envelopeColumns(envelopeOf([1, 2], 8), AXIS, VIEWPORT)).toHaveLength(2);
  });

  it('gives a flat trace a hairline, or it would draw as nothing', () => {
    const columns = envelopeColumns(envelopeOf([1, 1, 1, 1], 2), AXIS, VIEWPORT);
    for (const column of columns) {
      expect(column.bottom - column.top).toBeCloseTo(1, 9);
    }
  });

  it('centres that hairline on the value it represents', () => {
    const columns = envelopeColumns(envelopeOf([0, 0], 1), AXIS, VIEWPORT);
    const middle = ((columns[0]?.top as number) + (columns[0]?.bottom as number)) / 2;
    expect(middle).toBeCloseTo(200, 9);
  });

  it('leaves a tall column alone', () => {
    const columns = envelopeColumns(envelopeOf([-3, 3], 1), AXIS, VIEWPORT);
    expect((columns[0]?.bottom as number) - (columns[0]?.top as number)).toBeGreaterThan(100);
  });
});

describe('logicRuns', () => {
  it('merges neighbouring columns at the same level into one run', () => {
    const runs = logicRuns(envelopeOf([0, 0, 0, 0], 4, [LOGIC, LOGIC]), VIEWPORT);
    expect(runs).toHaveLength(1);
    expect(runs[0]).toMatchObject({ fromX: 0, toX: 800, high: false });
  });

  it('splits at an edge', () => {
    const runs = logicRuns(envelopeOf([0, 0, 1, 1], 4, [LOGIC, LOGIC]), VIEWPORT);
    expect(runs.map((run) => run.high)).toEqual([false, true]);
    expect(runs[0]?.toX).toBeCloseTo(400, 9);
    expect(runs[1]?.fromX).toBeCloseTo(400, 9);
  });

  it('counts a mixed column as high, so a narrow pulse survives decimation', () => {
    // Eight samples with a single high one, squeezed into two columns. Losing it would
    // make a timing diagram lie about a pulse that really happened.
    const runs = logicRuns(envelopeOf([0, 0, 0, 1, 0, 0, 0, 0], 2, [LOGIC, LOGIC]), VIEWPORT);
    expect(runs.some((run) => run.high)).toBe(true);
  });

  it('covers the whole width with no gaps between runs', () => {
    const runs = logicRuns(envelopeOf([0, 1, 0, 1, 1, 0], 6, [LOGIC, LOGIC]), VIEWPORT);
    for (let i = 1; i < runs.length; i += 1) {
      expect(runs[i]?.fromX).toBeCloseTo(runs[i - 1]?.toX as number, 9);
    }
    expect(runs[runs.length - 1]?.toX).toBeCloseTo(800, 9);
  });

  it('skips columns with no samples', () => {
    const runs = logicRuns(envelopeOf([1, 1], 8, [LOGIC, LOGIC]), VIEWPORT);
    expect(runs.length).toBeGreaterThan(0);
    expect(runs.every((run) => run.toX <= 800)).toBe(true);
  });

  it('returns nothing for an empty envelope', () => {
    expect(logicRuns(envelopeOf([], 4, [LOGIC, LOGIC]), VIEWPORT)).toEqual([]);
  });
});

describe('placeRecord with an end time', () => {
  const window = { start: 0, span: 0.08 };

  it('ends the record where its newest sample actually is', () => {
    const placement = placeRecord(0.02, window, VIEWPORT, 0.06);
    expect(placement.startX).toBeCloseTo(200, 6);
    expect(placement.width).toBeCloseTo(400, 6);
    expect(placement.columns).toBe(400);
  });

  it('never gives a negative width for an end before the start', () => {
    expect(placeRecord(0.06, window, VIEWPORT, 0.02).width).toBe(0);
  });
});

describe('stepScale', () => {
  it.each([
    { value: 1, up: 2, down: 0.5 },
    { value: 2, up: 5, down: 1 },
    { value: 5, up: 10, down: 2 },
    { value: 0.001, up: 0.002, down: 0.0005 },
    { value: 1000, up: 2000, down: 500 },
    { value: 0.3, up: 0.5, down: 0.2, why: 'an autoranged value between steps' },
  ])('from $value turns up to $up and down to $down', ({ value, up, down }) => {
    expect(stepScale(value, 1)).toBeCloseTo(up, 12);
    expect(stepScale(value, -1)).toBeCloseTo(down, 12);
  });

  it('walks a whole decade and back to where it started', () => {
    let value = 1e-6;
    for (let i = 0; i < 9; i += 1) value = stepScale(value, 1);
    expect(value).toBeCloseTo(1e-3, 15);
    for (let i = 0; i < 9; i += 1) value = stepScale(value, -1);
    expect(value).toBeCloseTo(1e-6, 18);
  });
});

describe('timebaseLadder', () => {
  it('starts at ten samples a division and ends at the whole record', () => {
    // 1 ms samples, 10 000 of them: from 10 ms/div to 1 s/div.
    const ladder = timebaseLadder(1e-3, 10_001);
    expect(ladder[0]).toBeCloseTo(0.01, 12);
    expect(ladder[ladder.length - 1]).toBeCloseTo(1, 12);
  });

  it('only offers 1-2-5 steps', () => {
    for (const value of timebaseLadder(3.3e-6, 1 << 17)) {
      const mantissa = Number((value / 10 ** Math.floor(Math.log10(value) + 1e-9)).toPrecision(6));
      expect([1, 2, 5]).toContain(mantissa);
    }
  });

  it('still offers one timebase when the record is too short for any', () => {
    expect(timebaseLadder(1e-3, 5)).toHaveLength(1);
  });

  it('picks the fastest timebase at least as slow as the one wanted', () => {
    const ladder = [0.001, 0.002, 0.005, 0.01];
    expect(nearestTimebase(ladder, 0.002)).toBe(0.002);
    expect(nearestTimebase(ladder, 0.003)).toBe(0.005);
    expect(nearestTimebase(ladder, 1)).toBe(0.01);
    expect(nearestTimebase(ladder, 0)).toBe(0.001);
  });
});

describe('plotPoints', () => {
  const bounds = { xMin: 0, xMax: 10, yMin: 0, yMax: 5 };
  const box = { width: 100, height: 50 };

  it('maps data into the box with y growing upward', () => {
    expect(plotPoints([0, 10], [0, 5], bounds, box)).toBe('0.00,50.00 100.00,0.00');
  });

  it('agrees with the single-value mappings used for markers', () => {
    expect(plotX(5, bounds, box)).toBe(50);
    expect(plotY(2.5, bounds, box)).toBe(25);
  });

  it('does not divide by zero on a degenerate range', () => {
    const flat = { xMin: 1, xMax: 1, yMin: 3, yMax: 3 };
    expect(plotPoints([1], [3], flat, box)).toBe('0.00,50.00');
  });
});
