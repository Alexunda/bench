import { scale } from '../../quantity/arithmetic.js';
import type { LatexRenderer, Relation, RelationId } from '../types.js';
import { V_AVERAGE, V_PEAK, V_PEAK_TO_PEAK, V_RMS } from './variables.js';

/**
 * Peak, peak-to-peak, RMS and rectified average for the four waveforms a function generator
 * offers, each symmetric about zero.
 *
 * "Average" is the rectified average, the mean of |v|. A wave symmetric about zero has a plain
 * mean of zero, which is true and useless; the rectified average is what an average-responding
 * meter reads and what a rectifier's output is built from.
 *
 * A triangle and a sawtooth share both factors — every voltage between −Vp and +Vp is visited
 * equally often by each, only in a different order — so they are one relation rather than the
 * same two formulas printed twice.
 */

/** One waveform's two factors, and each written forwards and backwards. */
interface Shape {
  /** `V_rms` from `V_p`, then `V_p` from `V_rms`. */
  readonly rms: {
    readonly factor: number;
    readonly forward: (vp: string) => string;
    readonly inverse: (vrms: string) => string;
  };
  readonly average: {
    readonly factor: number;
    readonly forward: (vp: string) => string;
    readonly inverse: (vavg: string) => string;
  };
}

const SINE: Shape = {
  rms: {
    factor: Math.SQRT1_2,
    forward: (vp) => `\\frac{${vp}}{\\sqrt{2}}`,
    inverse: (vrms) => `\\sqrt{2} \\cdot ${vrms}`,
  },
  average: {
    factor: 2 / Math.PI,
    forward: (vp) => `\\frac{2}{\\pi} \\cdot ${vp}`,
    inverse: (vavg) => `\\frac{\\pi}{2} \\cdot ${vavg}`,
  },
};

const SQUARE: Shape = {
  rms: { factor: 1, forward: (vp) => vp, inverse: (vrms) => vrms },
  average: { factor: 1, forward: (vp) => vp, inverse: (vavg) => vavg },
};

const TRIANGULAR: Shape = {
  rms: {
    factor: 1 / Math.sqrt(3),
    forward: (vp) => `\\frac{${vp}}{\\sqrt{3}}`,
    inverse: (vrms) => `\\sqrt{3} \\cdot ${vrms}`,
  },
  average: {
    factor: 0.5,
    forward: (vp) => `\\frac{${vp}}{2}`,
    inverse: (vavg) => `2 \\cdot ${vavg}`,
  },
};

/** Peak-to-peak is twice the peak for every symmetric wave, so it is stated once for all four. */
export const waveformPeakToPeak: Relation = {
  id: 'waveform.peakToPeak',
  nameKey: 'relation.waveform.peakToPeak.name',
  courses: ['34600'],
  category: 'ac',
  noteKey: 'relation.waveform.peakToPeak.note',
  variables: [V_PEAK, V_PEAK_TO_PEAK],
  practice: { sample: ['Vp'] },
  solutions: [
    {
      solves: 'Vpp',
      requires: ['Vp'],
      statement: true,
      compute: ({ scalar }) => scale(scalar('Vp'), 2),
      latex: (w) => `${w('Vpp')} = 2 \\cdot ${w('Vp')}`,
      explanationKey: 'relation.waveform.peakToPeak.explain.Vpp',
    },
    {
      solves: 'Vp',
      requires: ['Vpp'],
      compute: ({ scalar }) => scale(scalar('Vpp'), 0.5),
      latex: (w) => `${w('Vp')} = \\frac{${w('Vpp')}}{2}`,
      explanationKey: 'relation.waveform.peakToPeak.explain.Vp',
      steps: [{ use: 'Vpp(Vp)', explanationKey: 'relation.waveform.peakToPeak.step.Vp.1' }],
    },
  ],
};

function waveform(id: RelationId, key: string, shape: Shape): Relation {
  const peak = (w: LatexRenderer) => w('Vp');
  return {
    id,
    nameKey: `${key}.name`,
    courses: ['34600'],
    category: 'ac',
    noteKey: `${key}.note`,
    variables: [V_PEAK, V_RMS, V_AVERAGE],
    practice: { sample: ['Vp'] },
    solutions: [
      {
        solves: 'Vrms',
        requires: ['Vp'],
        statement: true,
        compute: ({ scalar }) => scale(scalar('Vp'), shape.rms.factor),
        latex: (w) => `${w('Vrms')} = ${shape.rms.forward(peak(w))}`,
        explanationKey: `${key}.explain.Vrms`,
      },
      {
        solves: 'Vavg',
        requires: ['Vp'],
        statement: true,
        compute: ({ scalar }) => scale(scalar('Vp'), shape.average.factor),
        latex: (w) => `${w('Vavg')} = ${shape.average.forward(peak(w))}`,
        explanationKey: `${key}.explain.Vavg`,
      },
      {
        solves: 'Vp',
        requires: ['Vrms'],
        compute: ({ scalar }) => scale(scalar('Vrms'), 1 / shape.rms.factor),
        latex: (w) => `${w('Vp')} = ${shape.rms.inverse(w('Vrms'))}`,
        explanationKey: `${key}.explain.VpFromRms`,
        steps: [{ use: 'Vrms(Vp)', explanationKey: `${key}.step.VpFromRms.1` }],
      },
      {
        solves: 'Vp',
        requires: ['Vavg'],
        compute: ({ scalar }) => scale(scalar('Vavg'), 1 / shape.average.factor),
        latex: (w) => `${w('Vp')} = ${shape.average.inverse(w('Vavg'))}`,
        explanationKey: `${key}.explain.VpFromAverage`,
        steps: [{ use: 'Vavg(Vp)', explanationKey: `${key}.step.VpFromAverage.1` }],
      },
    ],
  };
}

export const sineWave = waveform('waveform.sine', 'relation.waveform.sine', SINE);
export const squareWave = waveform('waveform.square', 'relation.waveform.square', SQUARE);
/** Triangle and sawtooth: one relation, because they are one pair of formulas. */
export const triangularWave = waveform(
  'waveform.triangular',
  'relation.waveform.triangular',
  TRIANGULAR,
);
