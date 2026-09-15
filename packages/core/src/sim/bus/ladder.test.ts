import { describe, expect, it } from 'vitest';

import { expectClose } from '../../test-support/close.js';
import { createLadderWorkspace, type LadderInput, solveLadder } from './ladder.js';

type Load = { g?: number; i?: number; compliance?: number };

function ladder(openCircuit: number, internal: number, segments: number[], loads: Load[]) {
  const input: LadderInput = {
    openCircuit,
    internal,
    segments: Float64Array.from(segments),
    conductance: Float64Array.from(loads.map((load) => load.g ?? 0)),
    current: Float64Array.from(loads.map((load) => load.i ?? 0)),
    compliance: Float64Array.from(loads.map((load) => load.compliance ?? 1)),
  };
  return solveLadder(input, createLadderWorkspace(segments.length));
}

const at = (array: ArrayLike<number>, index: number) => array[index] as number;

describe('ladder, against circuits solved by hand', () => {
  it('one resistive load: 12 V behind 0.5 Ω, 0.5 Ω of cable, 11 Ω of load', () => {
    // 12 Ω in total, so exactly 1 A; half a volt lost in the source and half in the cable.
    const result = ladder(12, 0.5, [0.5], [{ g: 1 / 11 }]);
    expectClose(result.total, 1);
    expectClose(result.terminal, 11.5);
    expectClose(at(result.taps, 0), 11);
    expectClose(at(result.loadCurrents, 0), 1);
  });

  it('a current sink near the source and a resistor at the far end', () => {
    // 10 V ideal source, 1 Ω per segment, 1 A sink at tap 1, 8 Ω at tap 2.
    // Far end: I2 = V2 / 8 and V1 = V2 + I2, so V1 = 9/8 · V2.
    // Near end: V1 = 10 − (1 + V2 / 8). Together, V2 = 7.2, V1 = 8.1, I = 1.9.
    const result = ladder(10, 0, [1, 1], [{ i: 1 }, { g: 1 / 8 }]);
    expectClose(at(result.taps, 0), 8.1);
    expectClose(at(result.taps, 1), 7.2);
    expectClose(result.total, 1.9);
    expectClose(at(result.segmentCurrents, 1), 0.9);
  });

  it('an ideal source with no load at all delivers its open-circuit voltage everywhere', () => {
    const result = ladder(24, 0.3, [0.1, 0.2, 0.3], [{}, {}, {}]);
    expect(result.total).toBe(0);
    for (let k = 0; k < 3; k += 1) expectClose(at(result.taps, k), 24);
  });

  it('tolerates a zero-length segment, where two loads share one point on the run', () => {
    const result = ladder(5, 0, [1, 0], [{ g: 1 }, { g: 1 }]);
    // Two 1 Ω loads in parallel are 0.5 Ω, behind 1 Ω of cable: 1.5 Ω, 10/3 A, 5/3 V each.
    expectClose(at(result.taps, 0), 5 / 3);
    expectClose(at(result.taps, 1), 5 / 3);
    expectClose(result.total, 10 / 3);
  });
});

describe('ladder obeys the laws it is built from', () => {
  const cases = [
    {
      name: 'mixed loads',
      args: [12, 0.2, [0.05, 0.1, 0.2], [{ g: 0.5 }, { i: 2 }, { g: 0.1, i: 0.3 }]],
    },
    {
      name: 'long thin run',
      args: [5, 0.05, [0.3, 0.3, 0.3], [{ i: 0.2 }, { i: 0.4 }, { g: 0.25 }]],
    },
    { name: 'stiff source', args: [48, 0, [0.01, 0.02, 0.5], [{ g: 1 }, { g: 1 }, { i: 10 }]] },
  ] as const;

  it.each(cases)('$name: Kirchhoff’s current law at every tap', ({ args }) => {
    const [voc, rint, segments, loads] = args;
    const result = ladder(voc, rint, [...segments], [...loads]);
    for (let k = 0; k < result.size; k += 1) {
      const onward = k + 1 < result.size ? at(result.segmentCurrents, k + 1) : 0;
      expectClose(at(result.segmentCurrents, k), at(result.loadCurrents, k) + onward, 1e-12);
    }
    expectClose(result.total, at(result.segmentCurrents, 0), 1e-12);
  });

  it.each(cases)('$name: Ohm’s law across every segment', ({ args }) => {
    const [voc, rint, segments, loads] = args;
    const result = ladder(voc, rint, [...segments], [...loads]);
    let upstream = result.terminal;
    for (let k = 0; k < result.size; k += 1) {
      expectClose(
        upstream - at(result.taps, k),
        at(result.segmentCurrents, k) * at(segments, k),
        1e-9,
      );
      upstream = at(result.taps, k);
    }
    expectClose(voc - result.terminal, result.total * rint, 1e-9);
  });

  it.each(cases)('$name: every watt the source delivers is dissipated somewhere', ({ args }) => {
    const [voc, rint, segments, loads] = args;
    const result = ladder(voc, rint, [...segments], [...loads]);
    let conductors = 0;
    let loadPower = 0;
    for (let k = 0; k < result.size; k += 1) {
      conductors += at(result.segmentCurrents, k) ** 2 * at(segments, k);
      loadPower += at(result.taps, k) * at(result.loadCurrents, k);
    }
    const delivered = voc * result.total;
    const internal = result.total ** 2 * rint;
    expectClose(delivered, internal + conductors + loadPower, 1e-12);
  });
});

describe('current sink compliance', () => {
  it('falls back to a resistance once there is no headroom left', () => {
    // A 10 A sink on 5 V behind 1 Ω would put the tap at −5 V. With 1 V compliance it
    // becomes 1 V / 10 A = 0.1 Ω: 5 / 1.1 = 4.545 A, at 0.4545 V.
    const result = ladder(5, 1, [0], [{ i: 10, compliance: 1 }]);
    expect(at(result.limited, 0)).toBe(1);
    expectClose(at(result.taps, 0), 5 / 11, 1e-12);
    expectClose(result.total, 50 / 11, 1e-12);
  });

  it('never reports a negative tap voltage, however hard the loads pull', () => {
    const result = ladder(5, 0.5, [0.5, 0.5, 0.5], [{ i: 50 }, { i: 50 }, { i: 50 }]);
    for (let k = 0; k < 3; k += 1) expect(at(result.taps, k)).toBeGreaterThan(0);
  });

  it('leaves a sink with headroom alone', () => {
    const result = ladder(12, 0.1, [0.1], [{ i: 1, compliance: 1 }]);
    expect(at(result.limited, 0)).toBe(0);
    expectClose(at(result.loadCurrents, 0), 1, 1e-12);
  });

  it('is self-consistent: every limited sink sits below compliance, every other one above', () => {
    const loads = [
      { i: 3, compliance: 2 },
      { i: 3, compliance: 2 },
      { i: 3, compliance: 2 },
    ];
    const result = ladder(6, 0.4, [0.2, 0.2, 0.2], loads);
    for (let k = 0; k < 3; k += 1) {
      const v = at(result.taps, k);
      if (at(result.limited, k) === 1) expect(v).toBeLessThanOrEqual(2 + 1e-9);
      else expect(v).toBeGreaterThanOrEqual(2 - 1e-9);
    }
  });

  it('agrees with an independent nodal solve over every possible set of limited sinks', () => {
    /*
     * The oracle deliberately shares nothing with the ladder. For each of the eight ways three
     * sinks can be limited or not, it writes Kirchhoff's current law at all four nodes as a
     * matrix and solves it by Gaussian elimination — the general method trap 1 keeps out of
     * the product, which is exactly what makes it a fair check on the special-purpose one.
     * Exactly one of the eight is self-consistent, and the ladder has to find it unaided.
     */
    const [voc, rint, compliance] = [6, 0.4, 2];
    const segments = [0.2, 0.2, 0.2];
    const sinks = [3, 3, 3];

    const gaussian = (a: number[][], b: number[]) => {
      const n = b.length;
      for (let col = 0; col < n; col += 1) {
        let pivot = col;
        for (let row = col + 1; row < n; row += 1) {
          if (Math.abs(a[row]![col]!) > Math.abs(a[pivot]![col]!)) pivot = row;
        }
        [a[col], a[pivot]] = [a[pivot]!, a[col]!];
        [b[col], b[pivot]] = [b[pivot]!, b[col]!];
        for (let row = col + 1; row < n; row += 1) {
          const factor = a[row]![col]! / a[col]![col]!;
          for (let k = col; k < n; k += 1) a[row]![k]! -= factor * a[col]![k]!;
          b[row]! -= factor * b[col]!;
        }
      }
      const x = new Array<number>(n).fill(0);
      for (let row = n - 1; row >= 0; row -= 1) {
        let sum = b[row]!;
        for (let k = row + 1; k < n; k += 1) sum -= a[row]![k]! * x[k]!;
        x[row] = sum / a[row]![row]!;
      }
      return x;
    };

    // Unknowns: [terminal, tap 1, tap 2, tap 3]. Each row is KCL at one node.
    const nodal = (mask: number) => {
      const [g1, g2, g3] = segments.map((r) => 1 / r) as [number, number, number];
      const load = sinks.map((i, k) => ((mask >> k) & 1 ? i / compliance : 0));
      const injected = sinks.map((i, k) => ((mask >> k) & 1 ? 0 : i));
      const a = [
        [1 / rint + g1, -g1, 0, 0],
        [-g1, g1 + g2 + load[0]!, -g2, 0],
        [0, -g2, g2 + g3 + load[1]!, -g3],
        [0, 0, -g3, g3 + load[2]!],
      ];
      return gaussian(a, [voc / rint, -injected[0]!, -injected[1]!, -injected[2]!]);
    };

    const consistent = [...Array(8).keys()].filter((mask) => {
      const v = nodal(mask);
      return sinks.every((_, k) =>
        (mask >> k) & 1 ? v[k + 1]! <= compliance + 1e-9 : v[k + 1]! >= compliance - 1e-9,
      );
    });

    expect(consistent).toHaveLength(1);
    const mask = consistent[0]!;
    // The case that broke the first version: a mixed answer, not all-or-nothing.
    expect(mask).not.toBe(0);
    expect(mask).not.toBe(7);

    const expected = nodal(mask);
    const actual = ladder(
      voc,
      rint,
      segments,
      sinks.map((i) => ({ i, compliance })),
    );
    expectClose(actual.terminal, expected[0]!, 1e-12);
    for (let k = 0; k < 3; k += 1) {
      expectClose(at(actual.taps, k), expected[k + 1]!, 1e-12);
      expect(at(actual.limited, k)).toBe((mask >> k) & 1);
    }
  });

  it('is continuous at the compliance voltage, so a sweep does not jump', () => {
    // Just above and just below the load at which the tap reaches exactly 1 V.
    // 5 V behind 1 Ω reaches 1 V at 4 A.
    const below = ladder(5, 1, [0], [{ i: 4 * (1 - 1e-9), compliance: 1 }]);
    const above = ladder(5, 1, [0], [{ i: 4 * (1 + 1e-9), compliance: 1 }]);
    expectClose(at(below.taps, 0), at(above.taps, 0), 1e-6);
  });
});

it('refuses a workspace with no taps', () => {
  expect(() => createLadderWorkspace(0)).toThrow(RangeError);
  expect(() => createLadderWorkspace(1.5)).toThrow(RangeError);
});

it('reuses its workspace without leaking a previous solve into the next', () => {
  const work = createLadderWorkspace(1);
  const heavy: LadderInput = {
    openCircuit: 5,
    internal: 1,
    segments: Float64Array.of(0),
    conductance: Float64Array.of(0),
    current: Float64Array.of(10),
    compliance: Float64Array.of(1),
  };
  solveLadder(heavy, work);
  expect(at(work.limited, 0)).toBe(1);
  solveLadder({ ...heavy, current: Float64Array.of(0.1) }, work);
  expect(at(work.limited, 0)).toBe(0);
  expectClose(at(work.taps, 0), 4.9, 1e-12);
});
