import { criticalPath, frequencyPeriod, rippleCounter, synchronousTiming } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * How fast can it be clocked? Two circuits, two answers.
 *
 * A synchronous circuit is as fast as its slowest register-to-register path: out of a flip-flop,
 * through the critical path's gates, into the next flip-flop's setup window. The gate delays go
 * in as a list and their sum is the logic delay — or type the logic delay itself, and the list
 * is not needed. A ripple counter has no logic to speak of, but each stage waits for the one
 * before it.
 *
 * The worked examples are 74HC parts at 4.5 V, worst case over −40 to 85 °C: NAND gates at 23 ns
 * (SN74HC00, SCLS181H §6.7), D flip-flops at 44 ns clock-to-Q and 25 ns setup (SN74HC74,
 * SCLS094F §6.7 and §6.9). The ripple example takes the flip-flop's typical 20 ns, the figure
 * the simulator runs on, so following its link lands on the same number.
 */
export const tool: ToolManifest = {
  id: 'clock-timing',
  title: { da: 'Forsinkelse og clockfrekvens', en: 'Propagation delay and clock speed' },
  blurb: {
    da: 'Den kritiske sti, den korteste clockperiode og den hurtigste clock – for et synkront kredsløb og en ripple-tæller.',
    en: 'The critical path, the shortest clock period and the fastest clock — for a synchronous circuit and a ripple counter.',
  },
  category: 'digital',
  courses: ['02138'],
  keywords: {
    da: [
      'kritisk sti',
      'udbredelsesforsinkelse',
      'setup',
      'clock',
      'fmax',
      'ripple',
      'tæller',
      'flip-flop',
    ],
    en: [
      'critical path',
      'propagation delay',
      'setup time',
      'clock',
      'fmax',
      'ripple',
      'counter',
      'flip-flop',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  example: {},
  eSeries: 'E24',
  variants: [
    {
      id: 'synchronous',
      label: { da: 'Synkront kredsløb', en: 'Synchronous circuit' },
      relations: [criticalPath, synchronousTiming, frequencyPeriod],
      variables: ['tpdList', 'tlogic', 'tcq', 'tsu', 'T', 'f'],
      // Three NAND levels between two flip-flops: 44 + 3 × 23 + 25 = 138 ns, about 7 MHz.
      example: { tpdList: '23n|23n|23n', tcq: '44n', tsu: '25n' },
    },
    {
      id: 'ripple',
      label: { da: 'Ripple-tæller', en: 'Ripple counter' },
      relations: [rippleCounter, frequencyPeriod],
      variables: ['n', 'tpd', 'T', 'f'],
      // Four stages at 20 ns each: the count settles 80 ns after the clock edge.
      example: { n: '4', tpd: '20n' },
    },
  ],
};
