import { AMPERE, VOLT } from '../../quantity/units.js';
import { applyPulsesAt, type BusConfig, prepareBus, tapLetter } from '../bus/bus.js';
import { createLadderWorkspace, solveLadder } from '../bus/ladder.js';
import type { ChannelSpec, SimModel, TraceIndex } from '../types.js';

/**
 * The power bus as a simulation: the ladder solved once per step, with pulsed loads switched
 * according to their schedules.
 *
 * The bus has no dynamics of its own — no inductance, no capacitance — so every step is an
 * independent DC solve and the timestep only has to resolve the pulses. 50 µs gives a 1 ms
 * pulse twenty samples and costs 20 000 solves a second at real time.
 *
 * Channels: the voltage at each tap, then the total current. Three taps and the current fill
 * the scope's four traces exactly, which is why a bus has at most three.
 */

export const POWER_BUS_DT = 50e-6;

export interface PowerBusModel extends SimModel {
  /**
   * Swap in a new configuration without restarting. The bus holds no state but time, so a
   * thinner cable or a heavier load shows up on the very next step — which is what dragging a
   * value should look like. The tap count cannot change, because it fixes the channels.
   */
  configure(config: BusConfig): void;
}

export function createPowerBusModel(config: BusConfig): PowerBusModel {
  let bus = prepareBus(config);
  const taps = bus.tapCount;
  const work = createLadderWorkspace(taps);
  let steps = 0;

  const channels: ChannelSpec[] = [
    ...Array.from({ length: taps }, (_, index): ChannelSpec => ({
      id: `tap${tapLetter(index)}`,
      labelKey: `sim.channel.tap${tapLetter(index)}`,
      unit: VOLT,
      trace: index as TraceIndex,
      kind: 'analog',
      latexSymbol: `V_${tapLetter(index)}`,
    })),
    {
      id: 'current',
      labelKey: 'sim.channel.busCurrent',
      unit: AMPERE,
      trace: taps as TraceIndex,
      kind: 'analog',
      latexSymbol: 'I',
    },
  ];

  const settle = () => {
    // A sample at t reports the step that starts at t. Evaluated exactly at t, a sample that
    // falls on a pulse edge — and at 50 µs most round pulse periods put one there — would be
    // on or off according to floating-point rounding rather than to the schedule.
    applyPulsesAt(bus, (steps + 0.5) * POWER_BUS_DT);
    solveLadder(bus.input, work);
  };
  settle();

  return {
    id: 'power-bus',
    channels,
    dt: POWER_BUS_DT,

    configure(next) {
      const fresh = prepareBus(next);
      if (fresh.tapCount !== taps) {
        throw new RangeError(
          `this bus was built with ${taps} taps and cannot be reconfigured to ${fresh.tapCount}`,
        );
      }
      bus = fresh;
      settle();
    },

    reset() {
      steps = 0;
      settle();
    },

    step() {
      steps += 1;
      settle();
    },

    sample(out) {
      for (let tap = 0; tap < taps; tap += 1) {
        out[tap] = work.taps[bus.position[tap] as number] as number;
      }
      out[taps] = work.total;
    },
  };
}
