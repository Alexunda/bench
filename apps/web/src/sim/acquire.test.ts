import {
  createEngine,
  createSignalBuffer,
  createSineGenerator,
  HERTZ,
  quantity,
  SECOND,
  VOLT,
} from '@bench/core';
import { describe, expect, it } from 'vitest';

import { acquire, type Frame, holdAxis } from './acquire.js';
import { HORIZONTAL_DIVISIONS } from './geometry.js';
import { readScopeSettings } from './scope-settings.js';

const VIEWPORT = { width: 500, height: 300 };

/** A 100 Hz sine with a comparator, sampled at 100 µs: 100 samples a period. */
function sine() {
  const model = createSineGenerator({
    amplitude: quantity(2, VOLT),
    frequency: quantity(100, HERTZ),
    comparator: quantity(0, VOLT),
    dt: quantity(1e-4, SECOND),
    // Off the sample grid, so crossings never land exactly on a sample.
    phase: 0.4,
  });
  const buffer = createSignalBuffer(model.channels, 1 << 14);
  const engine = createEngine({ model, buffer, seed: 1 });
  return { buffer, engine, model };
}

function settingsFor(params: Record<string, string>, buffer = sine().buffer) {
  return readScopeSettings(
    params,
    buffer.channels,
    { dt: 1e-4, capacity: buffer.capacity },
    {
      timePerDivision: 2e-3,
    },
  );
}

describe('acquire', () => {
  it('reports an empty record as empty', () => {
    const buffer = createSignalBuffer(sine().model.channels, 16);
    const frame = acquire({
      buffer,
      settings: settingsFor({}, buffer),
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    expect(frame.status).toBe('empty');
    expect(frame.traces.size).toBe(0);
  });

  it('free-runs on the newest slice of the record when there is no trigger', () => {
    const { buffer, engine } = sine();
    engine.advance(1000);
    const frame = acquire({
      buffer,
      settings: settingsFor({}),
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    expect(frame.status).toBe('free');
    expect(frame.window.start + frame.window.span).toBeCloseTo(0.1, 9);
    expect(frame.window.span).toBeCloseTo(2e-3 * HORIZONTAL_DIVISIONS, 12);
  });

  it('holds a periodic signal still: every frame triggers at the same phase', () => {
    const { buffer, engine } = sine();
    const settings = settingsFor({ trig: '0', tlvl: '0', slope: 'rising' });
    engine.advance(2000);
    const first = acquire({
      buffer,
      settings,
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    engine.advance(137);
    const second = acquire({
      buffer,
      settings,
      viewport: VIEWPORT,
      channels: [0],
      previous: first,
    });

    expect(first.status).toBe('triggered');
    expect(second.status).toBe('triggered');
    // The two triggers are a whole number of 10 ms periods apart — the trace does not slide.
    const periods = ((second.triggerTime as number) - (first.triggerTime as number)) / 0.01;
    expect(Math.abs(periods - Math.round(periods))).toBeLessThan(0.011);
  });

  it('puts the trigger in the middle of the window', () => {
    const { buffer, engine } = sine();
    engine.advance(2000);
    const frame = acquire({
      buffer,
      settings: settingsFor({ trig: '0', tlvl: '0' }),
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    const middle = frame.window.start + frame.window.span / 2;
    expect(frame.triggerTime).toBeCloseTo(middle, 12);
  });

  it('triggers on a logic channel too, so a timing diagram can be held still', () => {
    const { buffer, engine } = sine();
    engine.advance(2000);
    const frame = acquire({
      buffer,
      settings: settingsFor({ trig: '1', tlvl: '0.5' }),
      viewport: VIEWPORT,
      channels: [1],
      previous: undefined,
    });
    expect(frame.status).toBe('triggered');
    expect(frame.traces.get(1)?.axis).toBeUndefined();
  });

  it('finds an edge that arrived between two frames further apart than a sweep', () => {
    // A 10 Hz sine on a 10 ms sweep, 70 ms a frame: a single-step burst does this. Searching only
    // the newest sweep saw one rising crossing in seven and held "waiting" through the rest.
    const model = createSineGenerator({
      amplitude: quantity(2, VOLT),
      frequency: quantity(10, HERTZ),
      comparator: quantity(0, VOLT),
      dt: quantity(1e-4, SECOND),
      phase: 0.4,
    });
    const buffer = createSignalBuffer(model.channels, 1 << 14);
    const engine = createEngine({ model, buffer, seed: 1 });
    const settings = settingsFor({ tdiv: '1m', trig: '0', tlvl: '0', tmode: 'normal' }, buffer);

    let previous: Frame | undefined;
    let triggered = 0;
    for (let frame = 0; frame < 40; frame += 1) {
      engine.advance(700);
      previous = acquire({ buffer, settings, viewport: VIEWPORT, channels: [0], previous });
      if (previous.status === 'triggered') triggered += 1;
    }
    // 2.8 s holds 28 rising crossings, never two in one 70 ms frame: every one of them is found.
    expect(triggered).toBe(28);
  });

  describe('when the trigger never fires', () => {
    // A level the ±2 V sine never reaches.
    const params = { trig: '0', tlvl: '5' };

    it('rolls in auto mode rather than freezing', () => {
      const { buffer, engine } = sine();
      engine.advance(1000);
      const frame = acquire({
        buffer,
        settings: settingsFor(params),
        viewport: VIEWPORT,
        channels: [0],
        previous: undefined,
      });
      expect(frame.status).toBe('auto');
      expect(frame.traces.size).toBe(1);
    });

    it('holds the last capture in normal mode', () => {
      const { buffer, engine } = sine();
      engine.advance(2000);
      const captured = acquire({
        buffer,
        settings: settingsFor({ trig: '0', tlvl: '0', tmode: 'normal' }),
        viewport: VIEWPORT,
        channels: [0],
        previous: undefined,
      });
      engine.advance(500);
      const held = acquire({
        buffer,
        settings: settingsFor({ ...params, tmode: 'normal' }),
        viewport: VIEWPORT,
        channels: [0],
        previous: captured,
      });
      expect(held.status).toBe('waiting');
      expect(held.triggerTime).toBe(captured.triggerTime);
      expect(held.traces.get(0)?.envelope).toBe(captured.traces.get(0)?.envelope);
    });

    it('shows nothing in normal mode until the first trigger arrives', () => {
      const { buffer, engine } = sine();
      engine.advance(1000);
      const frame = acquire({
        buffer,
        settings: settingsFor({ ...params, tmode: 'normal' }),
        viewport: VIEWPORT,
        channels: [0],
        previous: undefined,
      });
      expect(frame.status).toBe('waiting');
      expect(frame.traces.size).toBe(0);
    });
  });

  it('leaves the empty past blank while the record is still shorter than the window', () => {
    const { buffer, engine } = sine();
    engine.advance(50); // 5 ms of record in a 20 ms window
    const frame = acquire({
      buffer,
      settings: settingsFor({}),
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    expect(frame.placement.startX).toBeCloseTo(375, 0);
  });

  it('uses a fixed scale when one is set, and autoranges otherwise', () => {
    const { buffer, engine } = sine();
    engine.advance(1000);
    const fixed = acquire({
      buffer,
      settings: settingsFor({ vdiv0: '5' }),
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    expect(fixed.traces.get(0)?.axis?.perDivision).toBe(5);
    const auto = acquire({
      buffer,
      settings: settingsFor({}),
      viewport: VIEWPORT,
      channels: [0],
      previous: undefined,
    });
    // ±2 V would exactly fill a face at 0.5 V/div; autorange's headroom takes it a step up.
    expect(auto.traces.get(0)?.axis?.perDivision).toBe(1);
  });

  it('only captures the channels it was asked for', () => {
    const { buffer, engine } = sine();
    engine.advance(500);
    const frame: Frame = acquire({
      buffer,
      settings: settingsFor({}),
      viewport: VIEWPORT,
      channels: [1],
      previous: undefined,
    });
    expect([...frame.traces.keys()]).toEqual([1]);
  });
});

describe('holdAxis', () => {
  const settled = { perDivision: 0.5, centre: 0 }; // a face from −2 V to +2 V

  it('keeps the scale while the signal still fits and fills a fair part of the face', () => {
    expect(holdAxis(settled, -1.9, 1.8, undefined)).toBe(settled);
  });

  it('rescales when the signal outgrows the face', () => {
    expect(holdAxis(settled, -3, 3, undefined)).not.toBe(settled);
  });

  it('rescales when the signal shrinks to a sliver of the face', () => {
    expect(holdAxis(settled, -0.1, 0.1, undefined).perDivision).toBeLessThan(0.5);
  });

  it('never throws a scale away the frame after choosing it', () => {
    // Whatever autorange picks, it must be stable against the same extremes next frame.
    for (const [low, high] of [
      [0, 1],
      [-0.3, 0.9],
      [2, 2.37],
      [-5, 4.4],
      [0, 0.0121],
    ] as const) {
      const chosen = holdAxis(undefined, low, high, undefined);
      expect(holdAxis(chosen, low, high, undefined)).toBe(chosen);
    }
  });

  it('keeps a flat signal on the scale it already had', () => {
    expect(holdAxis(settled, 1, 1, undefined)).toBe(settled);
  });

  it('centres a fixed scale on the signal, snapped to a division', () => {
    expect(holdAxis(undefined, 4.6, 5.1, 1)).toEqual({ perDivision: 1, centre: 5 });
  });

  it('keeps the previous axis when there is nothing to measure', () => {
    expect(holdAxis(settled, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, undefined)).toBe(
      settled,
    );
    expect(holdAxis(undefined, Number.NaN, 1, 2)).toEqual({ perDivision: 2, centre: 0 });
  });
});
