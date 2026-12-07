import { batteryRuntime } from './library/battery.js';
import { conductorSizing } from './library/conductor.js';
import { dividerLoaded, dividerUnloaded } from './library/divider.js';
import { highPassFilter, lowPassFilter } from './library/filter.js';
import { ledSeriesResistor } from './library/led.js';
import { fanOut, noiseMargin } from './library/logic.js';
import { parallelNetwork, seriesNetwork } from './library/network.js';
import { ohmsLaw } from './library/ohm.js';
import { frequencyPeriod } from './library/period.js';
import { capacitiveReactance, inductiveReactance } from './library/reactance.js';
import { deltaToStar, starToDelta } from './library/star-delta.js';
import { theveninDivider, theveninLoad, theveninMillman } from './library/thevenin.js';
import { resistorTemperatureRise } from './library/thermal.js';
import { criticalPath, rippleCounter, synchronousTiming } from './library/timing.js';
import { timer555Astable, timer555Monostable } from './library/timer555.js';
import {
  capacitorStep,
  cornerFrequency,
  inductorStep,
  rcTimeConstant,
  rlTimeConstant,
} from './library/transient.js';
import { sineWave, squareWave, triangularWave, waveformPeakToPeak } from './library/waveform.js';
import { zenerShuntRegulator } from './library/zener.js';
import type { CourseId, Relation, RelationCategory, RelationId } from './types.js';

/**
 * The single registry of every relation in Bench.
 *
 * This is the one definition trap 3 is about. Phase 3 builds tools from it, Phase 6
 * generates the formula sheet and the practice questions from it, and nothing anywhere else
 * is allowed to write a formula down. Adding a relation means adding it here and nowhere
 * else.
 */
export const ALL_RELATIONS: readonly Relation[] = [
  ohmsLaw,
  dividerUnloaded,
  dividerLoaded,
  resistorTemperatureRise,
  ledSeriesResistor,
  zenerShuntRegulator,
  timer555Astable,
  timer555Monostable,
  seriesNetwork,
  parallelNetwork,
  starToDelta,
  deltaToStar,
  theveninDivider,
  theveninMillman,
  theveninLoad,
  batteryRuntime,
  conductorSizing,
  /*
   * Grouped by category, because the formula sheet prints sections in the order categories
   * first appear here — and within AC, in the order a course meets them.
   */
  frequencyPeriod,
  waveformPeakToPeak,
  sineWave,
  squareWave,
  triangularWave,
  capacitiveReactance,
  inductiveReactance,
  rcTimeConstant,
  rlTimeConstant,
  capacitorStep,
  inductorStep,
  cornerFrequency,
  lowPassFilter,
  highPassFilter,
  /*
   * 02138, in the order the course meets it: whether one gate can drive another, then how fast
   * a circuit of them can be clocked (ADR 0022).
   */
  noiseMargin,
  fanOut,
  criticalPath,
  synchronousTiming,
  rippleCounter,
];

const BY_ID = new Map<RelationId, Relation>(
  ALL_RELATIONS.map((relation) => [relation.id, relation]),
);

export function relationById(id: RelationId): Relation | undefined {
  return BY_ID.get(id);
}

export function relationsByCourse(course: CourseId): readonly Relation[] {
  return ALL_RELATIONS.filter((relation) => relation.courses.includes(course));
}

export function relationsByCategory(category: RelationCategory): readonly Relation[] {
  return ALL_RELATIONS.filter((relation) => relation.category === category);
}
