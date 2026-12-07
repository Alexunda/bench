import { useCallback, useEffect, useReducer, useState } from 'react';

import { AppShell } from './components/AppShell.js';
import { CommandPalette } from './components/CommandPalette.js';
import { ShortcutsOverlay } from './components/ShortcutsOverlay.js';
import { NotFound, ToolBoundary, ToolSkeleton } from './components/ToolStates.js';
import { Tour } from './components/Tour.js';
import { UpdateChip } from './components/UpdateChip.js';
import { useShortcut, useShortcutListener } from './keyboard/shortcuts.js';
import { parseHash, useHashRoute } from './routing/hash.js';
import { applyTheme, type ThemeChoice, usePreferences } from './state/preferences.js';
import {
  landingTool,
  loadedTool,
  loadTool,
  toolEntryById,
  toolsForCourse,
} from './tools/registry.js';
import { ToolPage } from './tools/ToolPage.js';
import type { ToolIndexEntry } from './tools/types.js';

/**
 * Shows the tool once its code has arrived, and its heading with a loading line until then. A
 * failed fetch is rethrown during render, so the boundary above shows it with a retry.
 */
function OpenTool({
  entry,
  params,
  onParamsChange,
}: {
  readonly entry: ToolIndexEntry;
  readonly params: Readonly<Record<string, string>>;
  readonly onParamsChange: (next: Readonly<Record<string, string>>) => void;
}) {
  const tool = loadedTool(entry.id);
  const [, arrived] = useReducer((count: number) => count + 1, 0);
  const [failure, setFailure] = useState<{ readonly error: unknown }>();

  useEffect(() => {
    if (tool) return;
    let current = true;
    loadTool(entry).then(
      () => current && arrived(),
      (error: unknown) => current && setFailure({ error }),
    );
    return () => {
      current = false;
    };
  }, [entry, tool]);

  if (failure) throw failure.error;
  if (!tool) return <ToolSkeleton entry={entry} />;
  return <ToolPage tool={tool} params={params} onParamsChange={onParamsChange} />;
}

const NEXT_THEME: Record<ThemeChoice, ThemeChoice> = {
  system: 'dark',
  dark: 'light',
  light: 'system',
};

type Overlay = 'none' | 'search' | 'keys' | 'tour';

export function App() {
  const { theme, setTheme, locale, setLocale, showSteps, setShowSteps, course } = usePreferences();
  const tourSeen = usePreferences((state) => state.tourSeen);
  const setTourSeen = usePreferences((state) => state.setTourSeen);
  const { route, navigate } = useHashRoute();
  // The tour opens by itself once, on the very first visit.
  const [overlay, setOverlay] = useState<Overlay>(() => (tourSeen ? 'none' : 'tour'));

  useEffect(() => {
    applyTheme(theme, document.documentElement);
  }, [theme]);

  // A bare `#/` opens the first tool; a name that is not a tool says so rather than quietly
  // showing a different one.
  const entry = route.toolId === '' ? landingTool() : toolEntryById(route.toolId);

  const setParams = useCallback(
    (params: Readonly<Record<string, string>>) => {
      if (!entry) return;
      // A tool that finishes loading after the person has already moved on still seeds its
      // example; that write must not drag the address back to the page they left.
      const showing = parseHash(window.location.hash).toolId;
      if (showing !== entry.id && !(showing === '' && entry === landingTool())) return;
      navigate({ toolId: entry.id, params }, { replace: true });
    },
    [navigate, entry],
  );

  /** P and N walk the rail in its order, inside the course filter, wrapping at the ends. */
  const step = (offset: number) => {
    const tools = toolsForCourse(course);
    const index = entry ? tools.findIndex((tool) => tool.id === entry.id) : -1;
    const next = tools[(index + offset + tools.length) % tools.length];
    if (next) navigate({ toolId: next.id, params: {} });
  };

  const closeOverlay = () => {
    if (overlay === 'tour') setTourSeen(true);
    setOverlay('none');
  };

  useShortcutListener();
  const free = overlay === 'none';
  useShortcut('search', () => setOverlay(overlay === 'search' ? 'none' : 'search'));
  useShortcut('search.slash', () => setOverlay('search'), free);
  useShortcut('help', () => setOverlay('keys'), free);
  useShortcut('tool.previous', () => step(-1), free);
  useShortcut('tool.next', () => step(1), free);
  useShortcut('theme', () => setTheme(NEXT_THEME[theme]), free);
  useShortcut('language', () => setLocale(locale === 'da' ? 'en' : 'da'), free);
  useShortcut('steps', () => setShowSteps(!showSteps), free);

  return (
    <>
      <AppShell
        currentToolId={entry?.id ?? ''}
        onOpenSearch={() => setOverlay('search')}
        onOpenKeys={() => setOverlay('keys')}
      >
        {entry ? (
          <ToolBoundary key={entry.id} entry={entry} onReset={() => setParams({})}>
            <OpenTool entry={entry} params={route.params} onParamsChange={setParams} />
          </ToolBoundary>
        ) : (
          <NotFound
            id={route.toolId}
            first={landingTool()}
            onOpenSearch={() => setOverlay('search')}
          />
        )}
      </AppShell>

      <CommandPalette
        open={overlay === 'search'}
        onClose={closeOverlay}
        onSelect={(selected) => navigate({ toolId: selected.id, params: {} })}
      />
      <ShortcutsOverlay
        open={overlay === 'keys'}
        onClose={closeOverlay}
        onStartTour={() => setOverlay('tour')}
      />
      <Tour open={overlay === 'tour'} onClose={closeOverlay} />
      <UpdateChip />
    </>
  );
}
