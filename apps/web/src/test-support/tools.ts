import { compareTools } from '../tools/registry.js';
import type { ToolManifest } from '../tools/types.js';

/**
 * Every tool, loaded at once — for tests only.
 *
 * The app loads a tool when it is opened (ADR 0023). A test wants all of them synchronously,
 * which is exactly what would undo the split if the app imported it, so this lives here and
 * the budget check fails the build if it ever reaches the first screen.
 */

const modules = import.meta.glob<{ readonly tool: ToolManifest }>(
  ['../tools/*.tool.ts', '../tools/*.tool.tsx'],
  { eager: true },
);

export const ALL_TOOLS: readonly ToolManifest[] = Object.values(modules)
  .map((module) => module.tool)
  .sort(compareTools);

export function toolById(id: string): ToolManifest | undefined {
  return ALL_TOOLS.find((tool) => tool.id === id);
}
