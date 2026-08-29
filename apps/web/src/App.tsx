import { useCallback, useEffect, useState } from 'react';

import { AppShell } from './components/AppShell.js';
import { CommandPalette } from './components/CommandPalette.js';
import { useLocale } from './i18n/locale.js';
import { applyTheme, usePreferences } from './state/preferences.js';
import { useHashRoute } from './routing/hash.js';
import { ALL_TOOLS, toolById } from './tools/registry.js';
import { ToolPage } from './tools/ToolPage.js';

export function App() {
  const { t } = useLocale();
  const theme = usePreferences((state) => state.theme);
  const { route, navigate } = useHashRoute();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    applyTheme(theme, document.documentElement);
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const tool = toolById(route.toolId) ?? ALL_TOOLS[0];

  const setParams = useCallback(
    (params: Readonly<Record<string, string>>) => {
      if (!tool) return;
      navigate({ toolId: tool.id, params }, { replace: true });
    },
    [navigate, tool],
  );

  return (
    <>
      <AppShell currentToolId={tool?.id ?? ''} onOpenSearch={() => setSearchOpen(true)}>
        {tool ? (
          <ToolPage tool={tool} params={route.params} onParamsChange={setParams} />
        ) : (
          <p className="text-sm text-dim">{t('ui.notFound')}</p>
        )}
      </AppShell>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(selected) => navigate({ toolId: selected.id, params: {} })}
      />
    </>
  );
}
