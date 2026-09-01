import { batteryRuntime } from './library/battery.js';
import { conductorSizing } from './library/conductor.js';
import { dividerLoaded, dividerUnloaded } from './library/divider.js';
import { ledSeriesResistor } from './library/led.js';
import { parallelNetwork, seriesNetwork } from './library/network.js';
import { ohmsLaw } from './library/ohm.js';
import { resistorTemperatureRise } from './library/thermal.js';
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
  seriesNetwork,
  parallelNetwork,
  batteryRuntime,
  conductorSizing,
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
