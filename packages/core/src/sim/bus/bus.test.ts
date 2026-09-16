import { describe, expect, it } from 'vitest';

import { COPPER_RESISTIVITY } from '../../conductor/awg.js';
import { quantity, toBaseValue } from '../../quantity/quantity.js';
import {
  AMPERE,
  METRE,
  OHM,
  OHM_METRE,
  PERCENT,
  RATIO,
  SECOND,
  SQUARE_MILLIMETRE,
  VOLT,
} from '../../quantity/units.js';
import { conductorSizing } from '../../relations/library/conductor.js';
import { ohmsLaw } from '../../relations/library/ohm.js';
import { busSagRule } from '../../relations/rules/index.js';
import { solve } from '../../relations/solver.js';
import { evaluateRules, makeValidationContext } from '../../relations/validation.js';
import { expectClose } from '../../test-support/close.js';
import {
  type BusConfig,
  type BusLoad,
  busSag,
  busValidationContext,
  CURRENT_SINK_COMPLIANCE,
  lumpedRun,
  prepareBus,
  solveBus,
  sweepBus,
  tapLetter,
  totalConductorResistance,
} from './bus.js';

const base = (value: { value: number } | undefined) => toBaseValue(value as never);

function bus(
  taps: readonly { distance: number; load: BusLoad }[],
  overrides: Partial<Omit<BusConfig, 'taps'>> = {},
): BusConfig {
  return {
    openCircuit: quantity(12, VOLT),
    internal: quantity(0, OHM),
    resistivity: quantity(COPPER_RESISTIVITY, OHM_METRE),
    area: quantity(1.5, SQUARE_MILLIMETRE),
    ...overrides,
    taps: taps.map((tap) => ({ distance: quantity(tap.distance, METRE), load: tap.load })),
  };
}

const current = (amps: number): BusLoad => ({ kind: 'current', current: quantity(amps, AMPERE) });
const resistance = (ohms: number): BusLoad => ({
  kind: 'resistance',
  resistance: quantity(ohms, OHM),
});
const pulsed = (amps: number, period: number, duty: number): BusLoad => ({
  kind: 'pulsed',
  current: quantity(amps, AMPERE),
  period: quantity(period, SECOND),
  duty: quantity(duty, RATIO),
});
const OFF: BusLoad = { kind: 'off' };

describe('bus segments come from the conductor relation', () => {
  it('10 m of 1.5 mm² copper each way is 0.2299 Ω, because the current comes back', () => {
    // ρ·L/A = 1.724e-8 · 20 / 1.5e-6
    const prepared = prepareBus(bus([{ distance: 10, load: OFF }]));
    expectClose(base(prepared.segmentResistance[0]), 0.229867, 1e-5);
  });

  it('agrees exactly with what the conductor-drop calculator solves for the same run', () => {
    // The calculator's own worked example: 20 m of 1.5 mm² copper at 10 A from 12 V. A one-tap
    // bus with a stiff source is the same circuit, so it must give the same drop — this is
    // what makes the simulator's link to that calculator honest.
    const calculator = solve({
      relations: [conductorSizing, ohmsLaw],
      given: [
        { id: 'rho', value: quantity(COPPER_RESISTIVITY, OHM_METRE) },
        { id: 'L', value: quantity(20, METRE) },
        { id: 'A', value: quantity(1.5, SQUARE_MILLIMETRE) },
        { id: 'I', value: quantity(10, AMPERE) },
        { id: 'Vsource', value: quantity(12, VOLT) },
      ],
    });
    const drop = base(calculator.values.get('V'));
    const dropPercent = base(calculator.values.get('dropPercent'));

    const solution = solveBus(bus([{ distance: 10, load: current(10) }]), { pulses: 'off' });
    expectClose(base(solution.taps[0]), 12 - drop, 1e-12);
    expectClose(base(solution.sag[0]), dropPercent, 1e-12);
  });
});

describe('solveBus', () => {
  const threeTaps = bus(
    [
      { distance: 5, load: resistance(20) },
      { distance: 12, load: current(1.5) },
      { distance: 25, load: pulsed(3, 0.1, 0.2) },
    ],
    { internal: quantity(0.15, OHM) },
  );

  it('sags further at every tap along the run', () => {
    const { taps } = solveBus(threeTaps, { pulses: 'on' });
    expect(base(taps[0])).toBeLessThan(12);
    expect(base(taps[1])).toBeLessThan(base(taps[0]));
    expect(base(taps[2])).toBeLessThan(base(taps[1]));
  });

  it('sags more with the pulsed load drawing than without', () => {
    const on = solveBus(threeTaps, { pulses: 'on' });
    const off = solveBus(threeTaps, { pulses: 'off' });
    expect(base(on.taps[2])).toBeLessThan(base(off.taps[2]));
    expectClose(base(off.loadCurrents[2]), 0, 1e-12);
    expectClose(base(on.loadCurrents[2]), 3, 1e-12);
  });

  it('accounts for every watt: source, cable and loads add up to what is delivered', () => {
    const { power } = solveBus(threeTaps, { pulses: 'on' });
    expectClose(
      base(power.delivered),
      base(power.source) + base(power.conductors) + base(power.loads),
      1e-12,
    );
  });

  it('reports the internal loss as I²·Rint', () => {
    const solution = solveBus(threeTaps, { pulses: 'on' });
    expectClose(base(solution.power.source), base(solution.total) ** 2 * 0.15, 1e-12);
    expectClose(base(solution.terminal), 12 - base(solution.total) * 0.15, 1e-12);
  });

  it('lists segments along the run, source first', () => {
    const { segments } = solveBus(threeTaps, { pulses: 'on' });
    expect(segments.map((segment) => [segment.from, segment.to])).toEqual([
      [undefined, 0],
      [0, 1],
      [1, 2],
    ]);
    expectClose(
      base(totalConductorResistance(solveBus(threeTaps, { pulses: 'on' }))),
      (COPPER_RESISTIVITY * 50) / 1.5e-6,
      1e-12,
    );
  });

  it('does not care what order the taps were entered in', () => {
    const shuffled = bus(
      [
        { distance: 25, load: pulsed(3, 0.1, 0.2) },
        { distance: 5, load: resistance(20) },
        { distance: 12, load: current(1.5) },
      ],
      { internal: quantity(0.15, OHM) },
    );
    const a = solveBus(threeTaps, { pulses: 'on' });
    const b = solveBus(shuffled, { pulses: 'on' });
    // Same physical taps, reported under the indices they were entered at.
    expectClose(base(b.taps[1]), base(a.taps[0]), 1e-12);
    expectClose(base(b.taps[2]), base(a.taps[1]), 1e-12);
    expectClose(base(b.taps[0]), base(a.taps[2]), 1e-12);
  });

  it('keeps two loads at the same point in the order they were entered', () => {
    const solution = solveBus(
      bus([
        { distance: 10, load: resistance(10) },
        { distance: 10, load: current(0.5) },
      ]),
      { pulses: 'off' },
    );
    expect(solution.segments.map((segment) => segment.to)).toEqual([0, 1]);
    expectClose(base(solution.segments[1]?.resistance), 0, 1e-12);
    expectClose(base(solution.taps[0]), base(solution.taps[1]), 1e-12);
  });

  it('expresses sag as a percentage of the open-circuit voltage', () => {
    const solution = solveBus(bus([{ distance: 10, load: current(10) }]), { pulses: 'off' });
    expect(solution.sag[0]?.unit).toBe(PERCENT);
    expectClose(base(solution.sag[0]), (12 - base(solution.taps[0])) / 12, 1e-12);
  });

  it('flags a current load that has run out of headroom', () => {
    const solution = solveBus(
      bus([{ distance: 200, load: current(40) }], { area: quantity(0.5, SQUARE_MILLIMETRE) }),
      { pulses: 'off' },
    );
    expect(solution.limited[0]).toBe(true);
    expect(base(solution.taps[0])).toBeLessThanOrEqual(CURRENT_SINK_COMPLIANCE + 1e-9);
  });

  it.each([
    { name: 'no taps', config: bus([]) },
    {
      name: 'four taps',
      config: bus([0, 1, 2, 3].map((d) => ({ distance: d, load: OFF }))),
    },
    {
      name: 'zero supply',
      config: bus([{ distance: 1, load: OFF }], { openCircuit: quantity(0, VOLT) }),
    },
    {
      name: 'negative internal',
      config: bus([{ distance: 1, load: OFF }], { internal: quantity(-1, OHM) }),
    },
    {
      name: 'zero area',
      config: bus([{ distance: 1, load: OFF }], { area: quantity(0, SQUARE_MILLIMETRE) }),
    },
    { name: 'negative distance', config: bus([{ distance: -1, load: OFF }]) },
    { name: 'zero-ohm load', config: bus([{ distance: 1, load: resistance(0) }]) },
    { name: 'negative current', config: bus([{ distance: 1, load: current(-2) }]) },
    { name: 'duty above 1', config: bus([{ distance: 1, load: pulsed(1, 0.1, 1.5) }]) },
    { name: 'zero pulse period', config: bus([{ distance: 1, load: pulsed(1, 0, 0.5) }]) },
  ])('refuses $name', ({ config }) => {
    expect(() => prepareBus(config)).toThrow(RangeError);
  });

  it('names taps by letter', () => {
    expect([0, 1, 2].map(tapLetter)).toEqual(['A', 'B', 'C']);
    expect(tapLetter(7)).toBe('8');
  });
});

describe('sweepBus: add load until brownout', () => {
  // One resistive load behind a source resistance and a cable. The rail sits at
  // Voc · (R/s) / (R/s + Rt), which crosses Voc·(1 − tol) at s* = R·tol·Voc / (Voc·(1 − tol)·Rt).
  const cable = (COPPER_RESISTIVITY * 20) / 1.5e-6;
  const closedForm = (ohms: number, internal: number, tolerance: number) =>
    (ohms * tolerance) / ((1 - tolerance) * (internal + cable));

  it.each([
    { ohms: 100, why: 'a light load, which the sweep has to double its way up to' },
    { ohms: 10, why: 'a load already past brownout as configured' },
  ])('finds the brownout point of $ohms Ω exactly ($why)', ({ ohms }) => {
    const config = bus([{ distance: 10, load: resistance(ohms) }], {
      internal: quantity(0.5, OHM),
    });
    const sweep = sweepBus(config, { rail: 0, tolerance: quantity(5, PERCENT) });
    expect(sweep.brownout).toBeDefined();
    expectClose(base(sweep.brownout?.load), closedForm(ohms, 0.5, 0.05), 1e-9);
    expectClose(base(sweep.brownout?.rail), 11.4, 1e-9);
    expectClose(base(sweep.threshold), 11.4, 1e-12);
  });

  it('draws the rail falling and the current rising across the whole sweep', () => {
    const config = bus(
      [
        { distance: 4, load: current(0.5) },
        { distance: 9, load: resistance(30) },
        { distance: 15, load: pulsed(2, 0.05, 0.1) },
      ],
      { internal: quantity(0.2, OHM) },
    );
    const { points } = sweepBus(config, { rail: 2, tolerance: quantity(10, PERCENT) });
    for (let i = 1; i < points.length; i += 1) {
      expect(base(points[i]?.rail)).toBeLessThanOrEqual(base(points[i - 1]?.rail) + 1e-12);
      expect(base(points[i]?.total)).toBeGreaterThanOrEqual(base(points[i - 1]?.total) - 1e-12);
      // The terminal is upstream of the cable, so it never sits below the rail.
      expect(base(points[i]?.terminal)).toBeGreaterThanOrEqual(base(points[i]?.rail) - 1e-12);
    }
  });

  it('extends the chart past the brownout point so the crossing is visible', () => {
    const config = bus([{ distance: 10, load: resistance(100) }], { internal: quantity(0.5, OHM) });
    const sweep = sweepBus(config, { rail: 0, tolerance: quantity(5, PERCENT) });
    const last = sweep.points[sweep.points.length - 1];
    expect(base(last?.load)).toBeGreaterThan(base(sweep.brownout?.load));
    expect(base(last?.rail)).toBeLessThan(11.4);
  });

  it('holds pulsed loads on, because brownout is a worst-case question', () => {
    const config = bus([{ distance: 10, load: pulsed(2, 0.1, 0.01) }]);
    const sweep = sweepBus(config, { rail: 0, tolerance: quantity(5, PERCENT) });
    expectClose(base(sweep.operating.total), 2, 1e-12);
  });

  it('reports no brownout when nothing draws any current', () => {
    const sweep = sweepBus(bus([{ distance: 10, load: OFF }]), {
      rail: 0,
      tolerance: quantity(5, PERCENT),
    });
    expect(sweep.brownout).toBeUndefined();
    expect(sweep.points.every((point) => base(point.rail) === 12)).toBe(true);
  });

  it.each([
    { rail: 3, tolerance: 5, why: 'a tap that does not exist' },
    { rail: -1, tolerance: 5, why: 'a negative tap' },
    { rail: 0, tolerance: 0, why: 'a tolerance of nothing' },
    { rail: 0, tolerance: 100, why: 'a tolerance of everything' },
  ])('refuses $why', ({ rail, tolerance }) => {
    expect(() =>
      sweepBus(bus([{ distance: 1, load: current(1) }]), {
        rail,
        tolerance: quantity(tolerance, PERCENT),
      }),
    ).toThrow(RangeError);
  });
});

describe('busSagRule', () => {
  const context = (taps: readonly number[], limit = 5) => {
    const nominal = quantity(12, VOLT);
    const voltages = taps.map((v) => quantity(v, VOLT));

    return makeValidationContext(
      new Map([
        ['Vnominal', nominal],
        ['sagLimit', quantity(limit, PERCENT)],
      ]),
      new Map([
        ['Vtaps', voltages],
        // The same way `solveBus` works them out, because the rule now reads sag rather than
        // deriving it — and a test that subtracted here would be the formula written twice.
        ['sag', voltages.map((v) => busSag(nominal, v))],
      ]),
      [],
    );
  };

  it('says nothing about an empty context, because tools render half-filled forms', () => {
    expect(evaluateRules([busSagRule], makeValidationContext(new Map(), new Map(), []))).toEqual(
      [],
    );
  });

  it.each([
    { taps: [11.9, 11.8], count: 0, why: '1.7% is well inside a 5% tolerance' },
    { taps: [11.8, 11.55], count: 1, severity: 'caution', why: '3.75% is most of the way there' },
    { taps: [11.5, 11.2], count: 1, severity: 'danger', why: '6.7% is past it' },
  ])('$why', ({ taps, count, severity }) => {
    const warnings = evaluateRules([busSagRule], context(taps));
    expect(warnings).toHaveLength(count);
    if (severity) expect(warnings[0]?.severity).toBe(severity);
  });

  it('names the worst tap, wherever it is', () => {
    const [warning] = evaluateRules([busSagRule], context([11.9, 10.5, 11.0]));
    expect(warning?.params['tap']).toBe('B');
    expect(warning?.params['sag']).toBe('12.5');
    expect(warning?.messageKey).toBe('warning.busSag.exceeded');
  });

  it('runs on a real bus solution through the same engine as every calculator', () => {
    const config = bus([{ distance: 10, load: current(10) }]);
    const solution = solveBus(config, { pulses: 'off' });
    const warnings = evaluateRules(
      [busSagRule],
      busValidationContext(solution, config, quantity(5, PERCENT)),
    );
    expect(warnings[0]?.severity).toBe('danger');
  });
});

describe('lumpedRun', () => {
  const config = bus([
    { distance: 4, load: resistance(24) },
    { distance: 15, load: current(1) },
    { distance: 9, load: current(0.5) },
  ]);

  it('is twice the farthest distance, whatever order the taps are in', () => {
    const run = lumpedRun(config, solveBus(config, { pulses: 'on' }));
    expect(base(run.length)).toBe(30);
    expect(run.length.unit).toBe(METRE);
  });

  it('carries the whole bus current', () => {
    const solution = solveBus(config, { pulses: 'on' });
    expect(lumpedRun(config, solution).current).toBe(solution.total);
  });

  it('overstates the drop, because nearer loads never draw through the far cable', () => {
    const solution = solveBus(config, { pulses: 'on' });
    const run = lumpedRun(config, solution);
    const lumped = solve({
      relations: [conductorSizing, ohmsLaw],
      given: [
        { id: 'rho', value: config.resistivity },
        { id: 'L', value: run.length },
        { id: 'A', value: config.area },
        { id: 'I', value: run.current },
      ],
    });
    const distributed = 12 - base(solution.taps[1]);
    expect(base(lumped.values.get('V'))).toBeGreaterThan(distributed);
  });
});
