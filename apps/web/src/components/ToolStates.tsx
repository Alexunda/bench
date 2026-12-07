import { Component, type ErrorInfo, type ReactNode } from 'react';

import { useLocale } from '../i18n/locale.js';
import { buildHash } from '../routing/hash.js';
import { ToolLoadError } from '../tools/registry.js';
import type { ToolIndexEntry } from '../tools/types.js';

/**
 * What a tool's place on the page shows when it is not showing the tool: still loading, failed
 * to load, crashed, or not a tool at all. Each says what happened and offers the one thing that
 * helps. None is ever a blank page.
 */

/** The heading every tool page opens with. It needs only the index, so it shows while loading. */
export function ToolHeader({
  entry,
}: {
  readonly entry: Pick<ToolIndexEntry, 'courses' | 'category' | 'title' | 'blurb'>;
}) {
  const { t, locale } = useLocale();
  return (
    <header className="flex flex-col gap-1">
      <p className="font-mono text-xs text-dim">
        {entry.courses.join(' · ')} <span className="text-signal">›</span>{' '}
        {t(`category.${entry.category}`)}
      </p>
      <h1 className="text-2xl font-semibold tracking-tight">{entry.title[locale]}</h1>
      <p className="max-w-[62ch] text-sm text-dim">{entry.blurb[locale]}</p>
    </header>
  );
}

/**
 * Shown while a tool's code arrives. No spinner and no shimmer: the only motion in Bench is the
 * live rule under a derived value (DESIGN.md), and the wait is a fraction of a second.
 */
export function ToolSkeleton({ entry }: { readonly entry: ToolIndexEntry }) {
  const { t } = useLocale();
  return (
    <article className="flex flex-col gap-6" aria-busy="true">
      <ToolHeader entry={entry} />
      <section className="rounded-sm border border-line bg-panel p-4">
        <p className="text-sm text-dim" role="status">
          {t('ui.state.loading')}
        </p>
      </section>
    </article>
  );
}

function StatePanel({
  title,
  body,
  children,
}: {
  readonly title: string;
  readonly body: string;
  readonly children: ReactNode;
}) {
  return (
    <section
      role="alert"
      className="flex flex-col gap-3 rounded-sm border border-line border-l-2 border-l-caution bg-panel p-4"
    >
      <h2 className="text-base font-semibold">
        <span aria-hidden="true" className="mr-2 text-caution">
          △
        </span>
        {title}
      </h2>
      <p className="max-w-[62ch] text-sm text-dim">{body}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </section>
  );
}

export const STATE_BUTTON =
  'min-h-11 rounded-sm border border-line bg-inset px-3 py-2 text-sm text-ink hover:border-signal';

function ToolFailure({
  entry,
  error,
  onRetry,
  onReset,
}: {
  readonly entry: ToolIndexEntry;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly onReset: () => void;
}) {
  const { t } = useLocale();
  const loadFailed = error instanceof ToolLoadError;

  return (
    <article className="flex flex-col gap-6">
      <ToolHeader entry={entry} />
      <StatePanel
        title={t(loadFailed ? 'ui.state.loadFailed.title' : 'ui.state.crashed.title')}
        body={t(loadFailed ? 'ui.state.loadFailed.body' : 'ui.state.crashed.body')}
      >
        <button type="button" className={STATE_BUTTON} onClick={onRetry}>
          {t('ui.state.retry')}
        </button>
        {loadFailed ? (
          <button type="button" className={STATE_BUTTON} onClick={() => window.location.reload()}>
            {t('ui.state.reload')}
          </button>
        ) : (
          <button type="button" className={STATE_BUTTON} onClick={onReset}>
            {t('ui.reset')}
          </button>
        )}
      </StatePanel>
      {error instanceof Error && (
        <details className="text-xs text-dim">
          <summary className="cursor-pointer">{t('ui.state.detail')}</summary>
          <pre className="mt-2 overflow-x-auto font-mono whitespace-pre-wrap">{error.message}</pre>
        </details>
      )}
    </article>
  );
}

interface BoundaryProps {
  readonly entry: ToolIndexEntry;
  /** Opens the tool on its worked example, which is what a crash in its inputs needs. */
  readonly onReset: () => void;
  readonly children: ReactNode;
}

/**
 * Catches a tool that fails to load or throws while rendering, so one broken tool never takes
 * the rail, the search or the other twenty-nine with it. Keyed by tool id where it is used, so
 * opening another tool starts clean.
 */
export class ToolBoundary extends Component<BoundaryProps, { readonly error: unknown }> {
  override state: { readonly error: unknown } = { error: undefined };

  static getDerivedStateFromError(error: unknown) {
    return { error };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    // Left in the console for whoever opens it; the page itself says what to do.
    console.error(error, info.componentStack);
  }

  override render() {
    if (this.state.error === undefined) return this.props.children;
    return (
      <ToolFailure
        entry={this.props.entry}
        error={this.state.error}
        onRetry={() => this.setState({ error: undefined })}
        onReset={() => {
          this.props.onReset();
          this.setState({ error: undefined });
        }}
      />
    );
  }
}

/** A link to a tool id that does not exist — mistyped, or renamed since it was shared. */
export function NotFound({
  id,
  first,
  onOpenSearch,
}: {
  readonly id: string;
  readonly first: ToolIndexEntry | undefined;
  readonly onOpenSearch: () => void;
}) {
  const { t, locale } = useLocale();
  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t('ui.notFound')}</h1>
        <p className="font-mono text-sm break-all text-dim">#/{id}</p>
      </header>
      <StatePanel title={t('ui.state.notFound.title')} body={t('ui.state.notFound.body')}>
        <button type="button" className={STATE_BUTTON} onClick={onOpenSearch}>
          {t('ui.search')}
        </button>
        {first && (
          <a
            href={buildHash({ toolId: first.id, params: {} })}
            className={`${STATE_BUTTON} inline-flex items-center`}
          >
            {t('ui.state.notFound.first', { title: first.title[locale] })}
          </a>
        )}
      </StatePanel>
    </article>
  );
}
