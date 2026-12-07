/**
 * Fetches KaTeX once, on demand (ADR 0023), and tells subscribed formulas when it has arrived.
 * Kept apart from `Math.tsx` so that file exports only a component.
 */

export type Katex = typeof import('katex').default;

let katex: Katex | undefined;
let pending: Promise<Katex> | undefined;
const listeners = new Set<() => void>();

/** Fetches KaTeX and its stylesheet once. Printing and tests await it; components subscribe. */
export function loadKatex(): Promise<Katex> {
  pending ??= import('./katex.js').then(
    (module) => {
      katex = module.default;
      for (const listener of listeners) listener();
      return module.default;
    },
    (error: unknown) => {
      // Offline before the app was cached: try again the next time a formula asks.
      pending = undefined;
      throw error;
    },
  );
  return pending;
}

export function subscribeKatex(listener: () => void): () => void {
  listeners.add(listener);
  void loadKatex().catch(() => undefined);
  return () => listeners.delete(listener);
}

export const loadedKatex = (): Katex | undefined => katex;
