import type { RelationCategory } from '@bench/core';
import { TOOL_INDEX } from 'virtual:tool-index';

import type { CourseFilter } from '../state/preferences.js';
import type { ToolIndexEntry, ToolManifest } from './types.js';

/**
 * Tools are discovered from disk, not registered by hand (ADR 0011), and loaded when opened
 * (ADR 0023).
 *
 * Two views of the same files. The index — id, title, blurb, category, courses, keywords — is
 * read from each tool file at build time and ships with the app, because the rail and ⌘K list
 * every tool. The tool itself is a lazy glob: its panel, its picture and the simulator behind it
 * arrive when it is opened. Adding a tool is still one file; both views find it on their own.
 */

const loaders = import.meta.glob<{ readonly tool: ToolManifest }>(['./*.tool.ts', './*.tool.tsx']);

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

/** The one order every list of tools is in: by category, then by id. */
export function compareTools(
  a: Pick<ToolIndexEntry, 'category' | 'id'>,
  b: Pick<ToolIndexEntry, 'category' | 'id'>,
): number {
  return categoryRank(a.category) - categoryRank(b.category) || a.id.localeCompare(b.id);
}

export const TOOLS: readonly ToolIndexEntry[] = [...(TOOL_INDEX as readonly ToolIndexEntry[])].sort(
  compareTools,
);

/** The tool a bare `#/` opens on: the first in the rail. */
export function landingTool(): ToolIndexEntry | undefined {
  return TOOLS[0];
}

export function toolEntryById(id: string): ToolIndexEntry | undefined {
  return TOOLS.find((tool) => tool.id === id);
}

/**
 * The tools for one course, or all of them.
 *
 * One list, filtered once: the rail, ⌘K and anything else that lists tools read it, so they
 * cannot disagree about what a course contains.
 */
export function toolsForCourse(course: CourseFilter): readonly ToolIndexEntry[] {
  return course === 'all' ? TOOLS : TOOLS.filter((tool) => tool.courses.includes(course));
}

/** Categories that actually contain a tool, in display order. */
export function populatedCategories(
  tools: readonly Pick<ToolIndexEntry, 'category'>[] = TOOLS,
): readonly RelationCategory[] {
  return CATEGORY_ORDER.filter((category) => tools.some((tool) => tool.category === category));
}

/** A tool's code could not be fetched, as opposed to a tool that ran and threw. */
export class ToolLoadError extends Error {
  constructor(
    readonly toolId: string,
    cause: unknown,
  ) {
    super(
      `Tool "${toolId}" could not be loaded: ${cause instanceof Error ? cause.message : String(cause)}`,
      { cause },
    );
    this.name = 'ToolLoadError';
  }
}

const loading = new Map<string, Promise<ToolManifest>>();
const loaded = new Map<string, ToolManifest>();

/** The manifest if it has already arrived, without waiting. */
export function loadedTool(id: string): ToolManifest | undefined {
  return loaded.get(id);
}

/**
 * The whole manifest, fetched once and then shared. A failed fetch — offline before the app was cached,
 * or a deploy that renamed the chunk — is dropped from the cache so that retrying fetches again.
 */
export function loadTool(entry: ToolIndexEntry): Promise<ToolManifest> {
  const cached = loading.get(entry.id);
  if (cached) return cached;

  const loader = loaders[entry.file];
  const promise = (
    loader ? loader() : Promise.reject(new Error(`no module at ${entry.file}`))
  ).then(
    (module) => {
      loaded.set(entry.id, module.tool);
      return module.tool;
    },
    (cause: unknown) => {
      loading.delete(entry.id);
      throw new ToolLoadError(entry.id, cause);
    },
  );

  loading.set(entry.id, promise);
  return promise;
}

export { CATEGORY_ORDER };
