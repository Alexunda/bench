import { batteryDeratingRule, batteryRuntime } from '@bench/core';

import type { ToolManifest } from './types.js';

/**
 * A cell is sold in mAh or in Wh, so both routes are here and the nominal voltage converts
 * between them. The derating factor is not optional decoration: a runtime computed from
 * nameplate capacity is optimistic, and the rule says so when it is left at 1.
 */
export const tool: ToolManifest = {
  id: 'battery-runtime',
  title: { da: 'Batterilevetid', en: 'Battery runtime' },
  blurb: {
    da: 'Hvor længe holder cellen ved den belastning — med et realistisk udbytte af mærkekapaciteten?',
    en: 'How long does the cell last at that load — with a realistic fraction of its nameplate capacity?',
  },
  category: 'power',
  courses: ['34600'],
  keywords: {
    da: ['batteri', 'celle', 'levetid', 'kapacitet', 'mah', 'wh', 'driftstid', 'udladning'],
    en: ['battery', 'cell', 'runtime', 'capacity', 'mah', 'wh', 'discharge', 'endurance'],
  },
  relations: [batteryRuntime],
  rules: [batteryDeratingRule],
  variables: ['Qcap', 'Ecap', 'Vnom', 'Iload', 'Pload', 'derating', 'runtime'],
  presets: [
    {
      id: 'aa',
      label: { da: 'AA alkaline', en: 'AA alkaline' },
      values: { Qcap: '2.5Ah', Vnom: '1.5V' },
    },
    {
      id: 'lipo',
      label: { da: '18650 Li-ion', en: '18650 Li-ion' },
      values: { Qcap: '3.0Ah', Vnom: '3.7V' },
    },
    {
      id: 'ninemV',
      label: { da: '9 V blok', en: '9 V block' },
      values: { Qcap: '0.55Ah', Vnom: '9V' },
    },
    { id: 'coin', label: { da: 'CR2032', en: 'CR2032' }, values: { Qcap: '0.22Ah', Vnom: '3V' } },
  ],
  // 2000 mAh at 3.7 V driving 250 mA, at 80% of nameplate: 6.4 hours.
  example: { Qcap: '2000mAh', Vnom: '3.7V', Iload: '250m', derating: '0.8' },
  eSeries: 'E24',
};
