import { useEffect, useMemo, useRef, useState } from 'react';

import { useLocale } from '../i18n/locale.js';
import { usePreferences } from '../state/preferences.js';
import { toolsForCourse } from '../tools/registry.js';
import type { ToolManifest } from '../tools/types.js';

/**
 * ⌘K search over the registry. On phone width this is also the navigation, so there is one
 * list of tools rather than two that could disagree.
 */
export function CommandPalette({
  open,
  onClose,
  onSelect,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onSelect: (tool: ToolManifest) => void;
}) {
  const { t, locale } = useLocale();
  const course = usePreferences((state) => state.course);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const tools = toolsForCourse(course);
    const needle = query.trim().toLowerCase();
    if (needle === '') return tools;

    return tools.filter((tool) => {
      const haystack = [tool.title[locale], tool.blurb[locale], ...tool.keywords[locale], tool.id]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [query, locale, course]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  if (!open) return null;

  const choose = (tool: ToolManifest | undefined) => {
    if (!tool) return;
    onSelect(tool);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ground/80 p-4 pt-[10vh]"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('ui.search')}
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-sm border border-line bg-panel"
        onClick={(event) => event.stopPropagation()}
      >
        <input
          ref={inputRef}
          type="text"
          value={query}
          placeholder={t('ui.searchHint')}
          aria-label={t('ui.search')}
          autoComplete="off"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onClose();
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActive((index) => Math.min(index + 1, matches.length - 1));
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            }
            if (event.key === 'Enter') {
              event.preventDefault();
              choose(matches[active]);
            }
          }}
          className="border-b border-line bg-transparent px-4 py-3 text-ink placeholder:text-dim focus:outline-none"
        />

        {matches.length === 0 ? (
          <p className="px-4 py-6 text-sm text-dim">{t('ui.searchEmpty')}</p>
        ) : (
          <ul className="max-h-[50vh] overflow-y-auto">
            {matches.map((tool, index) => (
              <li key={tool.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(tool)}
                  className={`flex w-full flex-col items-start gap-0.5 border-l-2 px-4 py-2 text-left ${
                    index === active ? 'border-signal bg-inset' : 'border-transparent'
                  }`}
                >
                  <span className="text-sm text-ink">{tool.title[locale]}</span>
                  <span className="text-xs text-dim">{tool.blurb[locale]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
