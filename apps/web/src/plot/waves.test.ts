import {
  quantity,
  sineWave,
  solve,
  squareWave,
  toBaseValue,
  triangularWave,
  VOLT,
  type Relation,
} from '@bench/core';
import { describe, expect, it } from 'vitest';

import { valueAt, type WaveShape, wavePoints } from './waves.js';

/**
 * The drawn shapes against the relations. A shape whose RMS is not the one the readout prints
 * would be a picture of a different wave, so each is integrated numerically and compared.
 */

const RELATION: Record<WaveShape, Relation> = {
  sine: sineWave,
  square: squareWave,
  triangle: triangularWave,
  sawtooth: triangularWave,
};

function integrate(shape: WaveShape, of: (value: number) => number): number {
  const points = wavePoints(shape, 1);
  const samples = 200_000;
  let sum = 0;
  // Midpoints, so a vertical edge at exactly half a period is never sampled on the edge.
  for (let index = 0; index < samples; index += 1) {
    sum += of(valueAt(points, (index + 0.5) / samples));
  }
  return sum / samples;
}

describe('waveform shapes', () => {
  it.each(['sine', 'square', 'triangle', 'sawtooth'] as const)(
    'a drawn %s has the RMS and rectified average its relation states',
    (shape) => {
      const outcome = solve({
        relations: [RELATION[shape]],
        given: [{ id: 'Vp', value: quantity(1, VOLT) }],
      });
      const rms = Math.sqrt(integrate(shape, (value) => value * value));
      const average = integrate(shape, Math.abs);

      // The sine is drawn from 240 straight segments, which shaves a few parts in 10⁵ off it.
      expect(Math.abs(rms - toBaseValue(outcome.values.get('Vrms')!))).toBeLessThan(1e-4);
      expect(Math.abs(average - toBaseValue(outcome.values.get('Vavg')!))).toBeLessThan(1e-4);
    },
  );

  it('peaks at the peak and is symmetric about zero', () => {
    for (const shape of ['sine', 'square', 'triangle', 'sawtooth'] as const) {
      const { values } = wavePoints(shape, 5);
      expect(Math.max(...values)).toBeCloseTo(5, 9);
      expect(Math.min(...values)).toBeCloseTo(-5, 9);
    }
  });
});
