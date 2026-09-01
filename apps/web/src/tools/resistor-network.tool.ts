import { parallelNetwork, seriesNetwork } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * One list of resistors, both totals. Showing series and parallel for the same set is what
 * makes the difference concrete — three 10 kΩ resistors are 30 kΩ one way and 3.33 kΩ the
 * other.
 *
 * Deliberately not a topology editor. Trap 1: fixed topologies with variable parameters, and
 * a general network solver is a different project.
 */
export const tool: ToolManifest = {
  id: 'resistor-network',
  title: { da: 'Modstande i serie og parallelt', en: 'Resistors in series and parallel' },
  blurb: {
    da: 'Vilkårligt mange modstande, begge totaler på én gang.',
    en: 'Any number of resistors, both totals at once.',
  },
  category: 'network',
  courses: ['34600'],
  keywords: {
    da: ['serie', 'parallel', 'netværk', 'modstande', 'total', 'ækvivalent'],
    en: ['series', 'parallel', 'network', 'resistors', 'total', 'equivalent'],
  },
  relations: [seriesNetwork, parallelNetwork],
  rules: [],
  variables: ['Rlist', 'Rseries', 'Rparallel'],
  example: { Rlist: '100|220|470' },
  eSeries: 'E24',
};
