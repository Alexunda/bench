/**
 * One period of each function-generator waveform, for drawing — symmetric about zero, peaking at
 * `peak`, with phase running from 0 to 1.
 *
 * This is the shape, not its RMS: the factors the readouts show come from core's waveform
 * relations. A test integrates these points and checks they land on those factors, so the curve
 * a reader looks at and the numbers beside it cannot describe different waves.
 */

export type WaveShape = 'sine' | 'square' | 'triangle' | 'sawtooth';

export interface WavePoints {
  readonly phases: readonly number[];
  readonly values: readonly number[];
}

/** Enough points that a sine looks round at any size it is drawn. */
const SMOOTH = 240;

export function wavePoints(shape: WaveShape, peak: number): WavePoints {
  switch (shape) {
    case 'sine': {
      const phases = Array.from({ length: SMOOTH + 1 }, (_, index) => index / SMOOTH);
      return { phases, values: phases.map((phase) => peak * Math.sin(2 * Math.PI * phase)) };
    }
    // The straight-line shapes are their corners: a vertical edge is two points at one phase.
    case 'square':
      return { phases: [0, 0.5, 0.5, 1], values: [peak, peak, -peak, -peak] };
    case 'triangle':
      return { phases: [0, 0.25, 0.75, 1], values: [0, peak, -peak, 0] };
    case 'sawtooth':
      return { phases: [0, 0.5, 0.5, 1], values: [0, peak, -peak, 0] };
  }
}

/**
 * The value at a phase, by straight lines between the points — exact for the straight-line
 * shapes and close enough for the sine. Only the test needs it, to integrate a drawn shape.
 */
export function valueAt(points: WavePoints, phase: number): number {
  const { phases, values } = points;
  for (let index = phases.length - 1; index > 0; index -= 1) {
    const left = phases[index - 1] as number;
    const right = phases[index] as number;
    if (phase >= left && phase <= right && right > left) {
      const fraction = (phase - left) / (right - left);
      return (
        (values[index - 1] as number) +
        ((values[index] as number) - (values[index - 1] as number)) * fraction
      );
    }
  }
  return values[0] as number;
}
