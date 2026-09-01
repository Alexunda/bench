import { ledCurrentRule, ledSeriesResistor, variables } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * The presets are the point of the colour buttons: a forward voltage is a property of the
 * chemistry, not something a first-year student should be expected to remember. Picking a
 * colour fills in both Vf and the absolute maximum the current rule checks against.
 */
export const tool: ToolManifest = {
  id: 'led-resistor',
  title: { da: 'Seriemodstand til LED', en: 'LED series resistor' },
  blurb: {
    da: 'Hvilken modstand giver den ønskede diodestrøm — og hvad får du med den nærmeste standardværdi?',
    en: 'Which resistor gives the forward current you want — and what do you actually get from the nearest standard value?',
  },
  category: 'semiconductor',
  courses: ['34600'],
  keywords: {
    da: ['led', 'diode', 'lysdiode', 'seriemodstand', 'strømbegrænsning', 'fremadspænding'],
    en: ['led', 'diode', 'series resistor', 'current limiting', 'forward voltage'],
  },
  relations: [ledSeriesResistor],
  rules: [ledCurrentRule],
  variables: ['Vs', 'Vf', 'If', 'Rs', 'Ps', 'IfMax'],
  parameters: [variables.I_FORWARD_MAX],
  presets: [
    { id: 'red', label: { da: 'Rød', en: 'Red' }, values: { Vf: '1.8V', IfMax: '20m' } },
    { id: 'amber', label: { da: 'Ravgul', en: 'Amber' }, values: { Vf: '2.0V', IfMax: '20m' } },
    { id: 'yellow', label: { da: 'Gul', en: 'Yellow' }, values: { Vf: '2.1V', IfMax: '20m' } },
    { id: 'green', label: { da: 'Grøn', en: 'Green' }, values: { Vf: '2.2V', IfMax: '20m' } },
    { id: 'blue', label: { da: 'Blå', en: 'Blue' }, values: { Vf: '3.2V', IfMax: '20m' } },
    { id: 'white', label: { da: 'Hvid', en: 'White' }, values: { Vf: '3.2V', IfMax: '20m' } },
    {
      id: 'infrared',
      label: { da: 'Infrarød', en: 'Infrared' },
      values: { Vf: '1.4V', IfMax: '50m' },
    },
  ],
  // A 2.1 V yellow LED at 20 mA from 5 V wants 145 Ω, which nobody sells.
  example: { Vs: '5V', Vf: '2.1V', If: '20m', IfMax: '20m' },
  eSeries: 'E24',
};
