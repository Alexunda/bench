import { useLocale } from '../i18n/locale.js';
import { buildHash } from '../routing/hash.js';
import { usePreferences } from '../state/preferences.js';
import { populatedCategories, toolsForCourse } from '../tools/registry.js';

/**
 * Navigation, generated from the registry. Adding a tool file makes it appear here with no
 * edit — that is the architecture rule, enforced by there being nothing to edit.
 *
 * The course filter narrows this list and the ⌘K list from the same function, so the two
 * cannot disagree about what 02138 contains.
 */
export function Rail({
  currentToolId,
  onNavigate,
}: {
  readonly currentToolId: string;
  readonly onNavigate?: () => void;
}) {
  const { t, locale } = useLocale();
  const course = usePreferences((state) => state.course);
  const tools = toolsForCourse(course);

  return (
    <nav aria-label={t('ui.menu')} className="flex flex-col gap-5">
      {populatedCategories(tools).map((category) => (
        <div key={category} className="flex flex-col gap-1">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t(`category.${category}`)}
          </h2>
          <ul className="flex flex-col">
            {tools
              .filter((tool) => tool.category === category)
              .map((tool) => {
                const active = tool.id === currentToolId;
                return (
                  <li key={tool.id}>
                    <a
                      href={buildHash({ toolId: tool.id, params: {} })}
                      aria-current={active ? 'page' : undefined}
                      onClick={onNavigate}
                      className={`block border-l-2 py-1 pl-3 text-sm ${
                        active
                          ? 'border-signal text-ink'
                          : 'border-transparent text-dim hover:border-line hover:text-ink'
                      }`}
                    >
                      {tool.title[locale]}
                    </a>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
