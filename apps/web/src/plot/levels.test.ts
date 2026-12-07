import { describe, expect, it } from 'vitest';

import { levelGeometry } from './levels.js';

const HC_INTO_LS = { VOH: 3.84, VOL: 0.33, VIH: 2, VIL: 0.8 };
const LS_INTO_HC = { VOH: 2.5, VOL: 0.5, VIH: 3.15, VIL: 1.35 };

describe('the logic-level diagram', () => {
  it('draws higher voltages higher', () => {
    const geometry = levelGeometry(HC_INTO_LS, 220);
    expect(geometry.y(3.84)).toBeLessThan(geometry.y(2));
    expect(geometry.y(0)).toBeGreaterThan(geometry.y(0.8));
  });

  it('puts the receiver’s forbidden band between its thresholds', () => {
    const { input, y } = levelGeometry(HC_INTO_LS, 220);
    expect(input.forbidden.top).toBeCloseTo(y(2), 9);
    expect(input.forbidden.bottom).toBeCloseTo(y(0.8), 9);
    expect(input.high.bottom).toBeCloseTo(input.forbidden.top, 9);
    expect(input.low.top).toBeCloseTo(input.forbidden.bottom, 9);
  });

  it('marks both margins positive for a 74HC output into 74LS inputs', () => {
    const { margins } = levelGeometry(HC_INTO_LS, 220);
    expect(margins.high.positive).toBe(true);
    expect(margins.low.positive).toBe(true);
  });

  it('marks the high margin negative for a 74LS output into 74HC inputs', () => {
    const { margins, y } = levelGeometry(LS_INTO_HC, 220);
    expect(margins.high.positive).toBe(false);
    // Still drawn, between the two levels, so the gap that is missing can be seen.
    expect(margins.high.top).toBeCloseTo(y(3.15), 9);
    expect(margins.high.bottom).toBeCloseTo(y(2.5), 9);
    expect(margins.low.positive).toBe(true);
  });

  it('keeps every tick inside the plot, the top one above the highest level', () => {
    const { ticks, y } = levelGeometry(HC_INTO_LS, 220);
    for (const tick of ticks) {
      expect(tick.y).toBeGreaterThanOrEqual(0);
      expect(tick.y).toBeLessThanOrEqual(220);
    }
    expect(Math.max(...ticks.map((tick) => tick.volts))).toBeGreaterThan(3.84);
    expect(y(0)).toBeLessThanOrEqual(220);
  });
});
