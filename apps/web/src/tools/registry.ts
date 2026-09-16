import type { RelationCategory } from '@bench/core';

import type { CourseFilter } from '../state/preferences.js';
import type { ToolManifest } from './types.js';

/**
 * Tools are discovered from disk, not registered by hand.
 *
 * The brief's acceptance test for this phase is that adding a tool requires creating exactly
 * one new file. A hand-maintained array would make it two. Vite's `import.meta.glob` resolves
 * at build time, so this stays statically analysable and tree-shakeable.
 */

const modules = import.meta.glob<{ readonly tool: ToolManifest }>(['./*.tool.ts', './*.tool.tsx'], {
  eager: true,
});

const CATEGORY_ORDER: readonly RelationCategory[] = [
  'dc',
  'power',
  'network',
  'thermal',
  'semiconductor',
  'ac',
  'digital',
  // Last, because a simulator is where you go after the arithmetic, not instead of it.
  'simulation',
  // Then the material behind all of it: the formulas themselves, and practice on them.
  'study',
];

function categoryRank(category: RelationCategory): number {
  const index = CATEGORY_ORDER.indexOf(category);
  return index === -1 ? CATEGORY_ORDER.length : index;
}

export const ALL_TOOLS: readonly ToolManifest[] = Object.values(modules)
  .map((module) => module.tool)
  .sort((a, b) => categoryRank(a.category) - categoryRank(b.category) || a.id.localeCompare(b.id));

export function toolById(id: string): ToolManifest | undefined {
  return ALL_TOOLS.find((tool) => tool.id === id);
}

/**
 * The tools for one course, or all of them.
 *
 * One list, filtered once: the rail, ⌘K and anything else that lists tools read it, so they
 * cannot disagree about what a course contains.
 */
export function toolsForCourse(course: CourseFilter): readonly ToolManifest[] {
  return course === 'all' ? ALL_TOOLS : ALL_TOOLS.filter((tool) => tool.courses.includes(course));
}

/** Categories that actually contain a tool, in display order. */
export function populatedCategories(
  tools: readonly ToolManifest[] = ALL_TOOLS,
): readonly RelationCategory[] {
  return CATEGORY_ORDER.filter((category) => tools.some((tool) => tool.category === category));
}

export { CATEGORY_ORDER };
