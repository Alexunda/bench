/**
 * The power bus as a resistive ladder: one source, a chain of series segments, one load at
 * each tap. Fixed topology, variable parameters — trap 1 holds, and there is no matrix.
 *
 * **Why no matrix is needed.** Every element here is linear: a resistance, a series segment,
 * and a constant-current sink, which is an ideal current source. A linear ladder collapses
 * from its far end: whatever hangs below a node draws `Y·V + J` for some admittance `Y` and
 * current offset `J`, and pushing that through one series resistance `R` gives another affine
 * law, `Y/(1 + Y·R)` and `J/(1 + Y·R)`. One sweep back to the source finds the terminal voltage
 * exactly, and one sweep forward recovers every tap. O(n), exact, no iteration.
 *
 * **Where iteration does come in.** A real current sink cannot hold its current at any voltage:
 * below its compliance voltage there is no headroom left, and it behaves like a resistor.
 * That is the one nonlinearity: each sink draws `min(I, V · I / compliance)`, where the
 * fallback resistance `compliance / I` meets the constant-current law exactly at the
 * compliance voltage. It is what stops a brownout sweep from reporting negative volts at a
 * tap.
 *
 * Every sink starts on its fallback resistance, and a sink found above its compliance
 * voltage is released to draw its set current instead. Release only ever goes one way:
 * releasing a sink lowers what it draws, which can only raise every voltage in a resistive
 * network, so a released sink stays above compliance for good. The loop therefore ends in at
 * most n + 1 solves, and ends at the unique self-consistent answer.
 *
 * The obvious version runs the other way — start with every sink holding its current and
 * switch the ones that run out of headroom — and it is wrong. Switching several at once can
 * lift the nearest tap back above compliance, leaving a sink on its fallback that should be
 * drawing its full current; measured, a near tap sat at 2.04 V against 2 V of compliance.
 * The self-consistency test below exists to catch exactly that.
 *
 * Typed arrays in, typed arrays out, into a reusable workspace. The model calls this once per
 * step, and at a hundred times real speed that is two million solves a second — an array per
 * solve would be tens of millions of allocations.
 */

export interface LadderInput {
  readonly openCircuit: number;
  /** Source internal resistance, Ω. May be zero. */
  readonly internal: number;
  /** Ω. Segment k runs from the previous tap — or the source terminal, for k = 0 — to tap k. */
  readonly segments: Float64Array;
  /** S. The resistive part of the load at each tap; zero where there is none. */
  readonly conductance: Float64Array;
  /** A. The current-sink part of the load at each tap; zero where there is none. */
  readonly current: Float64Array;
  /** V, positive. Below it a sink cannot hold its current and falls back to a resistance. */
  readonly compliance: Float64Array;
}

export interface LadderWorkspace {
  readonly size: number;
  /** V at each tap. */
  readonly taps: Float64Array;
  /** A through each segment, towards the far end. */
  readonly segmentCurrents: Float64Array;
  /** A drawn by the load at each tap. */
  readonly loadCurrents: Float64Array;
  /** 1 where a current sink has no headroom left and draws as a resistance instead. */
  readonly limited: Uint8Array;
  /** V at the source terminals, after the internal resistance. */
  terminal: number;
  /** A drawn from the source. */
  total: number;
  /** Downstream admittance at each tap, from the backward sweep. */
  readonly admittance: Float64Array;
  /** Downstream current offset at each tap, from the backward sweep. */
  readonly offset: Float64Array;
}

export function createLadderWorkspace(size: number): LadderWorkspace {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError(`a ladder needs at least one tap, got ${size}`);
  }
  return {
    size,
    taps: new Float64Array(size),
    segmentCurrents: new Float64Array(size),
    loadCurrents: new Float64Array(size),
    limited: new Uint8Array(size),
    terminal: 0,
    total: 0,
    admittance: new Float64Array(size),
    offset: new Float64Array(size),
  };
}

// Every index below is in [0, size), which the workspace fixes and the arrays share, so
// the reads cannot be `undefined`. `noUncheckedIndexedAccess` cannot see that.
export function solveLadder(input: LadderInput, work: LadderWorkspace): LadderWorkspace {
  const n = work.size;
  const { segments, conductance, current, compliance, openCircuit, internal } = input;
  const { taps, segmentCurrents, loadCurrents, limited, admittance, offset } = work;

  // Every sink starts on its fallback; the loop releases the ones that turn out to have
  // headroom. A load with no sink part is never limited, since it has nothing to fall back.
  for (let k = 0; k < n; k += 1) limited[k] = (current[k] as number) > 0 ? 1 : 0;

  for (let pass = 0; pass <= n; pass += 1) {
    // Backward: fold everything below each tap into one affine law, far end first.
    let branchY = 0;
    let branchJ = 0;
    for (let k = n - 1; k >= 0; k -= 1) {
      const sink = current[k] as number;
      const fallsBack = limited[k] === 1;
      const y =
        (conductance[k] as number) + (fallsBack ? sink / (compliance[k] as number) : 0) + branchY;
      const j = (fallsBack ? 0 : sink) + branchJ;
      admittance[k] = y;
      offset[k] = j;
      const through = 1 + y * (segments[k] as number);
      branchY = y / through;
      branchJ = j / through;
    }

    // The source: an ideal voltage behind its internal resistance.
    work.terminal = (openCircuit - branchJ * internal) / (1 + branchY * internal);
    work.total = branchY * work.terminal + branchJ;

    // Forward: recover each tap from the one above it. The current is taken from the
    // downstream law rather than from the drop across the segment, so a zero-length segment
    // — two loads at the same distance — does not divide by zero.
    let upstream = work.terminal;
    for (let k = 0; k < n; k += 1) {
      const r = segments[k] as number;
      const y = admittance[k] as number;
      const j = offset[k] as number;
      const v = (upstream - j * r) / (1 + y * r);
      taps[k] = v;
      segmentCurrents[k] = y * v + j;
      upstream = v;
    }

    let released = false;
    for (let k = 0; k < n; k += 1) {
      const v = taps[k] as number;
      const g = conductance[k] as number;
      const sink = current[k] as number;
      if (limited[k] === 1 && v > (compliance[k] as number)) {
        // Headroom after all. The currents below are from this pass's solve, which the next
        // pass replaces, so the flag is all that has to change here.
        limited[k] = 0;
        released = true;
      }
      loadCurrents[k] =
        limited[k] === 1 ? g * v + (sink / (compliance[k] as number)) * v : g * v + sink;
    }
    if (!released) break;
  }

  return work;
}
