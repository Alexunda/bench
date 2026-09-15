import { ledCurrentRule, ledSeriesResistor, variables } from '@bench/core';

import { LED_PRESETS } from './presets/led.js';
import type { ToolManifest } from './types.js';

/**
 * The presets are the point of the colour buttons: a forward voltage is a property of the
 * chemistry, not something a first-year student should be expected to remember. Picking a
 * colour fills in both Vf and the absolute maximum the current rule checks against. They are
 * shared with the GPIO and PWM simulators, so all three agree on what a red LED is.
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
  presets: LED_PRESETS,
  // A 2.1 V yellow LED at 20 mA from 5 V wants 145 Ω, which nobody sells.
  example: { Vs: '5V', Vf: '2.1V', If: '20m', IfMax: '20m' },
  eSeries: 'E24',
};
