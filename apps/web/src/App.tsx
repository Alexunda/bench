import { CORE_PACKAGE } from '@bench/core';

/**
 * Phase 0 placeholder. The real application shell — navigation, tool registry
 * and routing — is Phase 3. Nothing here is intended to survive.
 */
export function App() {
  return (
    <main className="grid min-h-dvh place-items-center bg-surface text-fg">
      <div className="text-center">
        <h1 className="font-mono text-3xl tracking-tight tabular-nums">Bench</h1>
        <p className="mt-2 text-sm text-muted">
          Phase 0 scaffold — linked to <code className="font-mono">{CORE_PACKAGE}</code>
        </p>
      </div>
    </main>
  );
}
