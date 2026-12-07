/**
 * Written by `build/tool-index.ts`: the six listing fields of every `*.tool.ts(x)` file, plus the
 * file's name. Typed loosely here and narrowed in `registry.ts`; `registry.test.ts` checks every
 * entry against the manifest it was read from.
 */
declare module 'virtual:tool-index' {
  export const TOOL_INDEX: readonly unknown[];
}
