import type { SignalBuffer } from './buffer.js';
import type { SimSeconds } from './types.js';

/**
 * Trigger search. This is arithmetic over the buffer, not drawing, so it lives here rather
 * than inside a canvas component — the scope asks where to start the sweep and is told an
 * index.
 *
 * A trigger is what makes a repeating waveform stand still on screen. Without one, each
 * frame draws from wherever the buffer happens to end and the trace slides sideways.
 */

export type TriggerSlope = 'rising' | 'falling';

export interface TriggerSpec {
  /** Index into the buffer's channels. */
  readonly channel: number;
  /** Threshold in SI base units, matching how the buffer stores samples. */
  readonly level: number;
  readonly slope: TriggerSlope;
  /**
   * Minimum simulated time between two accepted triggers.
   *
   * Real scopes have this knob for waveforms that cross the level more than once per
   * period — a burst, or a square wave with ringing on the edge. Zero accepts every
   * crossing, which is the right default for a clean sine.
   */
  readonly holdoff: SimSeconds;
}

/**
 * The most recent accepted crossing in `[fromIndex, toIndex)`, or `undefined`.
 *
 * The scan runs forwards, because holdoff is defined relative to the *previous* accepted
 * trigger and that ordering only exists going forwards. The range is bounded by the caller
 * — the scope passes the window it is about to draw — so this stays proportional to what is
 * on screen rather than to the whole buffer.
 */
export function findTrigger(
  buffer: SignalBuffer,
  spec: TriggerSpec,
  fromIndex = 0,
  toIndex = buffer.length,
): number | undefined {
  const from = Math.max(1, Math.min(fromIndex, buffer.length));
  const to = Math.max(from, Math.min(toIndex, buffer.length));

  let accepted: number | undefined;
  let acceptedTime = Number.NEGATIVE_INFINITY;

  for (let i = from; i < to; i += 1) {
    const previous = buffer.rawAt(spec.channel, i - 1);
    const current = buffer.rawAt(spec.channel, i);
    if (previous === undefined || current === undefined) continue;

    const crossed =
      spec.slope === 'rising'
        ? previous < spec.level && current >= spec.level
        : previous > spec.level && current <= spec.level;
    if (!crossed) continue;

    // `i` is clamped to the buffer above, so this index always has a timestamp. The
    // channel is not clamped, which is why the sample reads above still have to check.
    const time = buffer.timeAt(i) as number;
    if (accepted !== undefined && time - acceptedTime < spec.holdoff) continue;

    accepted = i;
    acceptedTime = time;
  }

  return accepted;
}
