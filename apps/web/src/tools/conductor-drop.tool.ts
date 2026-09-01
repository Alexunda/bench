import {
  conductorDropRule,
  conductorSizing,
  formatQuantityText,
  nearestGauge,
  ohmsLaw,
  quantity,
  SQUARE_MILLIMETRE,
  variables,
} from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * Conductor sizing and voltage drop, in mm² because that is what European datasheets and DTU
 * labs use. The AWG equivalent is on the E-series-style readout rather than being a second
 * unit, since AWG is a lookup and not a scale factor.
 *
 * `L` is the total conductor length. On a two-wire run that is twice the distance to the
 * load, because the current has to come back.
 */
export const tool: ToolManifest = {
  id: 'conductor-drop',
  title: { da: 'Ledertværsnit og spændingsfald', en: 'Conductor sizing and voltage drop' },
  blurb: {
    da: 'Hvor meget taber en leder på vejen — og hvilket tværsnit skal der til?',
    en: 'How much does a run lose on the way — and what cross-section does it take?',
  },
  category: 'power',
  courses: ['34600'],
  keywords: {
    da: ['leder', 'kabel', 'tværsnit', 'spændingsfald', 'mm2', 'awg', 'kobber', 'aluminium'],
    en: ['conductor', 'cable', 'wire', 'cross-section', 'voltage drop', 'mm2', 'awg', 'copper'],
  },
  relations: [conductorSizing, ohmsLaw],
  rules: [conductorDropRule],
  variables: ['rho', 'L', 'A', 'I', 'R', 'V', 'Vsource', 'dropPercent'],
  parameters: [variables.V_SOURCE],
  presets: [
    {
      id: 'copper',
      label: { da: 'Kobber', en: 'Copper' },
      values: { rho: '1.724e-8' },
    },
    {
      id: 'aluminium',
      label: { da: 'Aluminium', en: 'Aluminium' },
      values: { rho: '2.65e-8' },
    },
  ],
  // 20 m of 1.5 mm² copper at 10 A from 12 V loses 2.3 V — nearly a fifth of the supply.
  example: { rho: '1.724e-8', L: '20', A: '1.5', I: '10', Vsource: '12V' },
  eSeries: 'E24',
  // mm² is the primary unit; AWG rides along as a secondary reading, because it is a lookup
  // and not a scale factor, so it cannot be a unit conversion.
  annotate: ({ id, value, t }) => {
    if (id !== 'A' || !Number.isFinite(value.value) || value.value <= 0) return undefined;

    const match = nearestGauge(value.value);
    return t('ui.converter.gaugeResult', {
      area: formatQuantityText(value),
      gauge: match.label,
      gaugeArea: formatQuantityText(quantity(match.area, SQUARE_MILLIMETRE)),
      errorPercent: match.errorPercent.toFixed(1),
    });
  },
};
