import { AMPERE, type ChannelSpec, RATIO, VOLT } from '@bench/core';
import { describe, expect, it } from 'vitest';

import {
  readScopeSettings,
  scaleKey,
  type ScopeDefaults,
  scopeSettingsKey,
  serialiseInUnit,
} from './scope-settings.js';

const CHANNELS: readonly ChannelSpec[] = [
  { id: 'v', labelKey: 'x', unit: VOLT, trace: 0, kind: 'analog' },
  { id: 'i', labelKey: 'x', unit: AMPERE, trace: 1, kind: 'analog' },
  { id: 'd', labelKey: 'x', unit: RATIO, trace: 2, kind: 'logic' },
];
const RECORD = { dt: 1e-5, capacity: 1 << 15 };
const DEFAULTS: ScopeDefaults = { timePerDivision: 1e-3 };

const read = (params: Record<string, string>, defaults: ScopeDefaults = DEFAULTS) =>
  readScopeSettings(params, CHANNELS, RECORD, defaults);

describe('scope settings from the URL', () => {
  it('falls back to the tool’s defaults when the URL says nothing', () => {
    const settings = read({});
    expect(settings.timePerDivision).toBeCloseTo(1e-3, 12);
    expect(settings.trigger.channel).toBeUndefined();
    expect(settings.trigger.mode).toBe('auto');
    expect(settings.scales).toEqual([undefined, undefined, undefined]);
  });

  it('reads a timebase written in engineering notation', () => {
    expect(read({ tdiv: '200u' }).timePerDivision).toBeCloseTo(200e-6, 12);
  });

  it('snaps a timebase the record cannot show onto one it can', () => {
    // 10 µs samples: nothing faster than 100 µs/div.
    expect(read({ tdiv: '1u' }).timePerDivision).toBeCloseTo(100e-6, 12);
    expect(read({ tdiv: '3m' }).timePerDivision).toBeCloseTo(5e-3, 12);
  });

  it('ignores a timebase that does not parse', () => {
    expect(read({ tdiv: 'fast' }).timePerDivision).toBeCloseTo(1e-3, 12);
  });

  it('reads a per-channel scale in that channel’s unit', () => {
    const settings = read({ [scaleKey(0)]: '2', [scaleKey(1)]: '500m' });
    expect(settings.scales[0]).toBe(2);
    expect(settings.scales[1]).toBeCloseTo(0.5, 12);
  });

  it('treats a zero or negative scale as autoranging', () => {
    expect(read({ [scaleKey(0)]: '0' }).scales[0]).toBeUndefined();
    expect(read({ [scaleKey(0)]: '-1' }).scales[0]).toBeUndefined();
  });

  it('reads the whole trigger', () => {
    const settings = read({ trig: '1', slope: 'falling', tlvl: '250m', tmode: 'normal' });
    expect(settings.trigger).toEqual({ channel: 1, slope: 'falling', level: 0.25, mode: 'normal' });
  });

  it('lets the URL switch a default trigger off', () => {
    const settings = read({ trig: 'off' }, { timePerDivision: 1e-3, trigger: { channel: 0 } });
    expect(settings.trigger.channel).toBeUndefined();
  });

  it.each([
    { trig: '9', why: 'a channel that does not exist' },
    { trig: 'two', why: 'not a number' },
    { trig: '-1', why: 'negative' },
  ])('falls back to the default trigger channel for $why', ({ trig }) => {
    const settings = read({ trig }, { timePerDivision: 1e-3, trigger: { channel: 0 } });
    expect(settings.trigger.channel).toBe(0);
  });

  it('takes the default level and slope when the URL gives nonsense', () => {
    const settings = read(
      { trig: '0', slope: 'sideways', tlvl: 'high', tmode: 'maybe' },
      { timePerDivision: 1e-3, trigger: { level: 1.65, slope: 'falling', mode: 'normal' } },
    );
    expect(settings.trigger).toEqual({ channel: 0, slope: 'falling', level: 1.65, mode: 'normal' });
  });

  it('serialises a base-unit value into its unit without floating-point noise', () => {
    expect(serialiseInUnit(0.1 + 0.2, VOLT)).toBe('0.3');
    expect(serialiseInUnit(2e-9, VOLT)).toBe('2e-9');
  });

  it('gives equal settings equal keys and different settings different ones', () => {
    expect(scopeSettingsKey(read({ tdiv: '2m' }))).toBe(scopeSettingsKey(read({ tdiv: '2m' })));
    expect(scopeSettingsKey(read({ tdiv: '2m' }))).not.toBe(scopeSettingsKey(read({ tdiv: '5m' })));
  });
});
