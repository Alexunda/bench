import {
  formatQuantityText,
  type GivenValue,
  parseQuantity,
  type Quantity,
  type Severity,
  solve,
  type VariableId,
  type VariableSpec,
} from '@bench/core';
import { useEffect, useMemo, useRef } from 'react';

import { DerivationPanel } from '../components/DerivationPanel.js';
import { ESeriesChip } from '../components/ESeriesChip.js';
import { ListField } from '../components/ListField.js';
import { NumericField } from '../components/NumericField.js';
import { Readout, type ReadoutTone } from '../components/Readout.js';
import { WarningBanner } from '../components/WarningBanner.js';
import { useLocale } from '../i18n/locale.js';
import { LIST_SEPARATOR, type ToolManifest } from './types.js';

/**
 * Renders any manifest. There is exactly one of these, and it is the reason a tool is one
 * file: everything below is driven by data the manifest supplies and by what `solve` returns.
 *
 * Nothing here knows about any particular tool.
 */

const SEVERITY_RANK: Record<Severity, number> = { info: 0, caution: 1, danger: 2 };
const SEVERITY_TONE: Record<Severity, ReadoutTone> = {
  info: 'neutral',
  caution: 'caution',
  danger: 'danger',
};

function indexVariables(tool: ToolManifest): ReadonlyMap<VariableId, VariableSpec> {
  const specs = new Map<VariableId, VariableSpec>();
  for (const relation of tool.relations) {
    for (const spec of relation.variables) {
      if (!specs.has(spec.id)) specs.set(spec.id, spec);
    }
  }
  for (const spec of tool.parameters ?? []) {
    if (!specs.has(spec.id)) specs.set(spec.id, spec);
  }
  return specs;
}

function splitList(raw: string | undefined): readonly string[] {
  if (raw === undefined || raw === '') return [''];
  return raw.split(LIST_SEPARATOR);
}

export function ToolPage({
  tool,
  params,
  onParamsChange,
}: {
  readonly tool: ToolManifest;
  readonly params: Readonly<Record<string, string>>;
  readonly onParamsChange: (next: Readonly<Record<string, string>>) => void;
}) {
  const { t, locale } = useLocale();
  const specs = useMemo(() => indexVariables(tool), [tool]);

  // No tool is ever an empty form: the worked example loads on first arrival, but only once,
  // so clearing the fields does not immediately refill them.
  const seeded = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (seeded.current === tool.id) return;
    seeded.current = tool.id;
    if (Object.keys(params).length === 0 && Object.keys(tool.example).length > 0) {
      onParamsChange(tool.example);
    }
  }, [tool, params, onParamsChange]);

  const { outcome, fieldErrors } = useMemo(() => {
    const given: GivenValue[] = [];
    const errors = new Set<VariableId>();

    for (const id of tool.variables) {
      const spec = specs.get(id);
      if (!spec) continue;

      if (spec.arity === 'list') {
        const entries = splitList(params[id])
          .map((entry) =>
            entry.trim() === ''
              ? undefined
              : parseQuantity(entry, { defaultUnit: spec.unit, expectedUnit: spec.unit }),
          )
          .filter((result) => result !== undefined);

        if (entries.some((result) => !result.ok)) errors.add(id);
        const values = entries.flatMap((result) => (result.ok ? [result.quantity] : []));
        if (values.length > 0) given.push({ id, value: values });
        continue;
      }

      const raw = params[id];
      if (!raw || raw.trim() === '') continue;

      const parsed = parseQuantity(raw, { defaultUnit: spec.unit, expectedUnit: spec.unit });
      if (parsed.ok) given.push({ id, value: parsed.quantity });
      else errors.add(id);
    }

    return {
      outcome: solve({ relations: tool.relations, given, rules: tool.rules }),
      fieldErrors: errors,
    };
  }, [tool, params, specs]);

  const toneFor = (id: VariableId): ReadoutTone => {
    let worst: Severity | undefined;
    for (const warning of outcome.warnings) {
      if (!warning.variables.includes(id)) continue;
      if (!worst || SEVERITY_RANK[warning.severity] > SEVERITY_RANK[worst])
        worst = warning.severity;
    }
    return worst ? SEVERITY_TONE[worst] : 'neutral';
  };

  const originOf = (id: VariableId, value: Quantity | undefined) => {
    if (!value) return 'empty' as const;
    return params[id]?.trim() && !fieldErrors.has(id) ? ('given' as const) : ('derived' as const);
  };

  const setField = (id: VariableId, next: string) => onParamsChange({ ...params, [id]: next });

  const header = (
    <header className="flex flex-col gap-1">
      <p className="font-mono text-xs text-dim">
        {tool.courses.join(' · ')} <span className="text-signal">›</span>{' '}
        {t(`category.${tool.category}`)}
      </p>
      <h1 className="text-2xl font-semibold tracking-tight">{tool.title[locale]}</h1>
      <p className="max-w-[62ch] text-sm text-dim">{tool.blurb[locale]}</p>
    </header>
  );

  // A lookup or a converter has no unknown to find, so it draws its own face.
  if (tool.panel) {
    const Panel = tool.panel;
    return (
      <article className="flex flex-col gap-6">
        {header}
        <Panel params={params} onParamsChange={onParamsChange} />
      </article>
    );
  }

  const scalarVariables = tool.variables.filter((id) => specs.get(id)?.arity !== 'list');

  return (
    <article className="flex flex-col gap-6">
      {header}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.inputs')}
          </h2>

          {tool.presets && tool.presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tool.presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onParamsChange({ ...params, ...preset.values })}
                  className="rounded-sm border border-line px-2.5 py-1 text-xs text-dim hover:border-signal hover:text-ink"
                >
                  {preset.label[locale]}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {tool.variables.map((id) => {
              const spec = specs.get(id);
              if (!spec) return null;

              if (spec.arity === 'list') {
                return (
                  <ListField
                    key={id}
                    latexSymbol={spec.latexSymbol}
                    label={t(spec.labelKey)}
                    unit={spec.unit}
                    values={splitList(params[id])}
                    onChange={(next) => setField(id, next.join(LIST_SEPARATOR))}
                  />
                );
              }

              return (
                <NumericField
                  key={id}
                  latexSymbol={spec.latexSymbol}
                  label={t(spec.labelKey)}
                  unit={spec.unit}
                  value={params[id] ?? ''}
                  onChange={(next) => setField(id, next)}
                  derived={params[id]?.trim() ? undefined : outcome.values.get(id)}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onParamsChange(tool.example)}
              className="rounded-sm border border-line px-3 py-1.5 text-xs text-dim hover:border-signal hover:text-ink"
            >
              {t('ui.reset')}
            </button>
            <button
              type="button"
              onClick={() => onParamsChange({})}
              className="rounded-sm border border-line px-3 py-1.5 text-xs text-dim hover:border-signal hover:text-ink"
            >
              {t('ui.clear')}
            </button>
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.readout')}
          </h2>

          <div className="flex flex-col gap-3 overflow-x-auto">
            {scalarVariables.map((id) => {
              const spec = specs.get(id);
              if (!spec) return null;
              const value = outcome.values.get(id);
              const origin = originOf(id, value);
              const annotation = value ? tool.annotate?.({ id, value, t }) : undefined;

              return (
                <div key={id} className="flex flex-col gap-1">
                  <Readout
                    latexSymbol={spec.latexSymbol}
                    quantity={value}
                    origin={origin}
                    tone={toneFor(id)}
                    tagLabel={origin === 'empty' ? '' : t(`ui.${origin}`)}
                  />
                  {value && (annotation || (origin === 'derived' && spec.isComponentValue)) && (
                    <div className="pl-[3rem] font-mono text-xs text-dim sm:pl-[4rem]">
                      {origin === 'derived' && spec.isComponentValue && (
                        <ESeriesChip value={value} series={tool.eSeries} />
                      )}
                      {annotation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {outcome.conflicts.length > 0 && (
        <ul className="flex flex-col gap-2">
          {outcome.conflicts.map((conflict) => (
            <li
              key={conflict.id}
              className="rounded-sm border border-caution/60 bg-inset px-3 py-2 text-sm"
            >
              {t('ui.conflict', {
                id: t(specs.get(conflict.id)?.labelKey ?? conflict.id),
                given: formatQuantityText(conflict.given),
                derived: formatQuantityText(conflict.derived),
                errorPercent: conflict.errorPercent.toFixed(1),
              })}
            </li>
          ))}
        </ul>
      )}

      <WarningBanner warnings={outcome.warnings} />

      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.derivation')}
        </h2>
        <DerivationPanel derivations={outcome.derivations} />
      </section>
    </article>
  );
}
