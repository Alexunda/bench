import { ohmsLaw, resistorDeratingRule, resistorTemperatureRise } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * Dissipation and the heat it produces. `P` is the same variable Ohm's law solves, so I²R
 * feeds the thermal model with no second definition of dissipation anywhere.
 */
export const tool: ToolManifest = {
  id: 'resistor-power',
  title: { da: 'Effekt og opvarmning', en: 'Resistor power and heating' },
  blurb: {
    da: 'Hvor meget afsætter modstanden, og hvor varm bliver den?',
    en: 'How much does the resistor dissipate, and how hot does it get?',
  },
  category: 'thermal',
  courses: ['34600'],
  keywords: {
    da: ['effekt', 'varme', 'derating', 'mærkeeffekt', 'temperatur', 'termisk', 'kapsling'],
    en: ['power', 'heat', 'derating', 'rating', 'temperature', 'thermal', 'package', 'dissipation'],
  },
  relations: [ohmsLaw, resistorTemperatureRise],
  rules: [resistorDeratingRule],
  variables: ['V', 'I', 'R', 'P', 'Prating', 'thetaJA', 'Tamb', 'deltaT', 'Tj'],
  // 45 mA through 100 Ω is 203 mW — 81% of a 250 mW part, just past the derating point.
  example: { I: '45m', R: '100', Prating: '250m', thetaJA: '200', Tamb: '25' },
  eSeries: 'E24',
};
