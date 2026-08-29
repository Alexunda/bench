import {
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
import { NumericField } from '../components/NumericField.js';
import { Readout, type ReadoutTone } from '../components/Readout.js';
import { WarningBanner } from '../components/WarningBanner.js';
import { useLocale } from '../i18n/locale.js';
import type { ToolManifest } from './types.js';

/**
 * Renders any manifest. There is exactly one of these, and it is the reason a tool is one
 * file: everything below is driven by data the manifest supplies and by what `solve` returns.
 *
 * Nothing here knows about Ohm's law.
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
    if (Object.keys(params).length === 0) onParamsChange(tool.example);
  }, [tool, params, onParamsChange]);

  const { outcome, fieldErrors } = useMemo(() => {
    const given: GivenValue[] = [];
    const errors = new Set<VariableId>();

    for (const id of tool.variables) {
      const raw = params[id];
      const spec = specs.get(id);
      if (!raw || raw.trim() === '' || !spec) continue;

      const parsed = parseQuantity(raw, { defaultUnit: spec.unit });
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

  const setField = (id: VariableId, next: string) => {
    onParamsChange({ ...params, [id]: next });
  };

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="font-mono text-xs text-dim">
          {tool.courses.join(' · ')} <span className="text-signal">›</span>{' '}
          {t(`category.${tool.category}`)}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">{tool.title[locale]}</h1>
        <p className="max-w-[62ch] text-sm text-dim">{tool.blurb[locale]}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.inputs')}
          </h2>
          <div className="flex flex-col gap-3">
            {tool.variables.map((id) => {
              const spec = specs.get(id);
              if (!spec) return null;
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
            {tool.variables.map((id) => {
              const spec = specs.get(id);
              if (!spec) return null;
              const value = outcome.values.get(id);
              const origin = originOf(id, value);

              return (
                <div key={id} className="flex flex-col gap-1">
                  <Readout
                    latexSymbol={spec.latexSymbol}
                    quantity={value}
                    origin={origin}
                    tone={toneFor(id)}
                    tagLabel={origin === 'empty' ? '' : t(`ui.${origin}`)}
                  />
                  {origin === 'derived' && spec.isComponentValue && value && (
                    <div className="pl-[3rem] sm:pl-[4rem]">
                      <ESeriesChip value={value} series={tool.eSeries} />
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
                id: conflict.id,
                given: String(conflict.given.value),
                derived: String(conflict.derived.value),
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
