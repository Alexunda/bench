import { ohmsLaw, resistorDeratingRule, variables } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * The reference implementation. Everything a tool can be is in this file and nowhere else:
 * no route, no navigation entry, no search registration, no component.
 */
export const tool: ToolManifest = {
  id: 'ohms-law',
  title: { da: 'Ohms lov og effekt', en: "Ohm's law and power" },
  blurb: {
    da: 'Indtast to vilkårlige af V, I, R og P — de øvrige udledes.',
    en: 'Enter any two of V, I, R and P — the rest follow.',
  },
  category: 'dc',
  courses: ['34600'],
  keywords: {
    da: ['ohm', 'spænding', 'strøm', 'modstand', 'effekt', 'watt', 'volt', 'ampere'],
    en: ['ohm', 'voltage', 'current', 'resistance', 'power', 'watt', 'volt', 'ampere'],
  },
  relations: [ohmsLaw],
  rules: [resistorDeratingRule],
  variables: ['V', 'I', 'R', 'P', 'Prating'],
  // Prating is not solvable — it comes off the resistor's datasheet.
  parameters: [variables.P_RATING],
  // 12 V across 24 Ω: 500 mA and 6 W, all exact.
  example: { V: '12V', I: '500m' },
  eSeries: 'E24',
};
