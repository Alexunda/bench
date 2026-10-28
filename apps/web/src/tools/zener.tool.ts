import { zenerPowerRule, zenerShuntRegulator } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * A zener shunt regulator, designed for its two bad days: the lowest input at the heaviest load,
 * which caps the series resistor, and the highest input at the lightest load, which is what the
 * zener has to survive.
 *
 * R_s is the largest resistor that still regulates, so the standard value to fit is the next one
 * below it. Type that one in and clear I_L(max) to see what load it really supports.
 */
export const tool: ToolManifest = {
  id: 'zener',
  title: { da: 'Zenerregulator', en: 'Zener regulator' },
  blurb: {
    da: 'Dimensionér seriemodstanden til det værste tilfælde — og se, hvor meget zenerdioden skal kunne tåle i det andet.',
    en: 'Size the series resistor for the worst case — and see how much the zener has to survive in the other one.',
  },
  category: 'semiconductor',
  courses: ['34600'],
  keywords: {
    da: [
      'zener',
      'zenerdiode',
      'regulator',
      'spændingsregulator',
      'shunt',
      'seriemodstand',
      'stabilisering',
    ],
    en: ['zener', 'zener diode', 'regulator', 'voltage regulator', 'shunt', 'series resistor'],
  },
  relations: [zenerShuntRegulator],
  rules: [zenerPowerRule],
  variables: [
    'VinMin',
    'VinMax',
    'Vz',
    'IzMin',
    'ILmax',
    'ILmin',
    'Rs',
    'IzMax',
    'Pz',
    'Ps',
    'PzRated',
  ],
  // An unregulated 9–12 V adapter down to 5.1 V for up to 20 mA: 156 Ω, and 226 mW in the zener
  // when the load is off — under half of a 500 mW part.
  example: {
    VinMin: '9V',
    VinMax: '12V',
    Vz: '5.1V',
    IzMin: '5m',
    ILmax: '20m',
    ILmin: '0',
    PzRated: '500m',
  },
  eSeries: 'E24',
};
