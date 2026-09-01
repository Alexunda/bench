import { dividerLoaded, dividerLoadingRule, dividerUnloaded } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * Trap 5. The unloaded formula is the one everybody learns and the one that produces most of
 * the wrong answers in first-year work, so this tool never shows it alone: the load, the
 * loaded tap and the error between them are all on screen at once.
 */
export const tool: ToolManifest = {
  id: 'voltage-divider',
  title: { da: 'Spændingsdeler', en: 'Voltage divider' },
  blurb: {
    da: 'Ubelastet og belastet side om side — med fejlen den ubelastede formel giver.',
    en: 'Unloaded and loaded side by side — with the error the unloaded formula introduces.',
  },
  category: 'dc',
  courses: ['34600'],
  keywords: {
    da: ['deler', 'spændingsdeling', 'potentiometer', 'belastning', 'udtag', 'tap'],
    en: ['divider', 'potential divider', 'potentiometer', 'loading', 'tap'],
  },
  relations: [dividerUnloaded, dividerLoaded],
  rules: [dividerLoadingRule],
  variables: ['Vin', 'R1', 'R2', 'Vout', 'RL', 'R2eff', 'VoutLoaded', 'loadingError'],
  // Three equal 10 kΩ resistors: the unloaded formula says 5 V, the tap sits at 3.33 V.
  example: { Vin: '10V', R1: '10k', R2: '10k', RL: '10k' },
  eSeries: 'E24',
};
