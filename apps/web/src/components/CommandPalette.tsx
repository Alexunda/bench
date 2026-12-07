import { useEffect, useMemo, useRef, useState } from 'react';

import { useLocale } from '../i18n/locale.js';
import { usePreferences } from '../state/preferences.js';
import { loadTool, toolsForCourse } from '../tools/registry.js';
import type { ToolIndexEntry } from '../tools/types.js';
import { Dialog } from './Dialog.js';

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
  readonly onSelect: (tool: ToolIndexEntry) => void;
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
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  // The highlighted tool is the likely next one: start fetching it.
  const highlighted = open ? matches[active] : undefined;
  useEffect(() => {
    if (highlighted) void loadTool(highlighted).catch(() => undefined);
  }, [highlighted]);

  const choose = (tool: ToolIndexEntry | undefined) => {
    if (!tool) return;
    onSelect(tool);
    onClose();
  };

  const optionId = (tool: ToolIndexEntry) => `palette-option-${tool.id}`;
  const activeTool = matches[active];

  return (
    <Dialog open={open} onClose={onClose} label={t('ui.search')} initialFocus={inputRef}>
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-results"
        aria-autocomplete="list"
        aria-activedescendant={activeTool ? optionId(activeTool) : undefined}
        value={query}
        placeholder={t('ui.searchHint')}
        aria-label={t('ui.search')}
        autoComplete="off"
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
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
            choose(activeTool);
          }
        }}
        className="border-b border-line bg-transparent px-4 py-3 text-ink placeholder:text-dim focus:outline-none"
      />

      {matches.length === 0 ? (
        <p className="px-4 py-6 text-sm text-dim" role="status">
          {t('ui.searchEmpty')}
        </p>
      ) : (
        <ul
          id="palette-results"
          role="listbox"
          aria-label={t('ui.menu')}
          className="max-h-[50vh] overflow-y-auto"
        >
          {matches.map((tool, index) => (
            <li
              key={tool.id}
              id={optionId(tool)}
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(tool)}
              className={`flex w-full cursor-pointer flex-col items-start gap-0.5 border-l-2 px-4 py-2 text-left ${
                index === active ? 'border-signal bg-inset' : 'border-transparent'
              }`}
            >
              <span className="text-sm text-ink">{tool.title[locale]}</span>
              <span className="text-xs text-dim">{tool.blurb[locale]}</span>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
