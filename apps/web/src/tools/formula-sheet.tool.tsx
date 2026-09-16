import { formulaSheet, type SheetFormula } from '@bench/core';
import { useMemo } from 'react';

import { Math } from '../components/Math.js';
import { useLocale } from '../i18n/locale.js';
import { type CourseFilter, usePreferences } from '../state/preferences.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * The formula sheet, generated from the relation registry.
 *
 * Nothing on this page is written here. Every equation is the `latex` a relation already
 * declares and a derivation already renders, so a formula cannot appear on the sheet in one
 * form and in a calculator in another — and a relation added in core turns up here on its own.
 *
 * It is built to be printed: A4 portrait with wide margins, because it is read and annotated
 * on a reMarkable rather than on screen. The print rules live in `styles/index.css`.
 */

const COURSES: readonly CourseFilter[] = ['all', '34600', '02138'];

function Formula({ formula, dim = false }: { readonly formula: SheetFormula; dim?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <Math latex={formula.latex} className={dim ? 'text-dim' : 'text-ink'} />
    </div>
  );
}

function FormulaSheetPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const preferred = usePreferences((state) => state.course);
  const setCourse = usePreferences((state) => state.setCourse);

  // The link wins over the preference, so a sheet someone sends is the sheet they saw.
  const course = (params['course'] as CourseFilter | undefined) ?? preferred;
  const showRearrangements = params['rearrangements'] === '1';

  const sheet = useMemo(() => formulaSheet(course === 'all' ? {} : { course }), [course]);

  const choose = (next: CourseFilter) => {
    setCourse(next);
    onParamsChange({ ...params, course: next });
  };

  const print = () => {
    if (typeof window.print === 'function') window.print();
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end gap-3 rounded-sm border border-line bg-panel p-4 print:hidden">
        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="sheet-course">
          {t('ui.course')}
          <select
            id="sheet-course"
            value={course}
            onChange={(event) => choose(event.target.value as CourseFilter)}
            className="rounded-sm border border-line bg-inset px-3 py-2 text-sm text-ink"
          >
            {COURSES.map((code) => (
              <option key={code} value={code}>
                {code === 'all' ? t('ui.course.all') : code}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          aria-pressed={showRearrangements}
          onClick={() =>
            onParamsChange({ ...params, rearrangements: showRearrangements ? '' : '1' })
          }
          className={`rounded-sm border px-3 py-2 text-xs ${
            showRearrangements ? 'border-signal text-ink' : 'border-line text-dim hover:text-ink'
          }`}
        >
          {t('ui.sheet.rearrangements')}
        </button>

        <button
          type="button"
          onClick={print}
          className="ml-auto rounded-sm border border-line px-3 py-2 text-xs text-dim hover:border-signal hover:text-ink"
        >
          {t('ui.sheet.print')}
        </button>
      </section>

      {/* Only on paper: a printed sheet has to say what it is once it leaves the browser. */}
      <header className="hidden print:block">
        <h1 className="text-lg font-semibold">
          {t('ui.sheet.printTitle', { course: course === 'all' ? '34600 · 02138' : course })}
        </h1>
      </header>

      {sheet.sections.length === 0 ? (
        <p className="max-w-[62ch] text-sm text-dim">{t('ui.sheet.emptyCourse', { course })}</p>
      ) : (
        sheet.sections.map((section) => (
          <section key={section.category} className="flex flex-col gap-4">
            <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
              {t(`category.${section.category}`)}
            </h2>

            <div className="flex flex-col gap-4">
              {section.entries.map((entry) => (
                <article
                  key={entry.relationId}
                  className="flex break-inside-avoid flex-col gap-2 rounded-sm border border-line bg-panel p-4 print:border-0 print:bg-transparent print:p-0"
                >
                  <h3 className="flex items-baseline gap-2 text-sm font-semibold">
                    {t(entry.nameKey)}
                    <span className="font-mono text-xs font-normal text-dim">
                      {entry.courses.join(' · ')}
                    </span>
                  </h3>

                  <div className="flex flex-col gap-1">
                    {entry.statements.map((statement) => (
                      <Formula key={statement.key} formula={statement} />
                    ))}
                  </div>

                  <p className="max-w-[72ch] text-xs text-dim">{t(entry.noteKey)}</p>

                  <dl className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-dim">
                    {entry.variables.map((variable) => (
                      <div key={variable.id} className="flex items-baseline gap-1.5">
                        <dt className="text-ink">
                          <Math latex={variable.latexSymbol} />
                        </dt>
                        <dd>
                          {t(variable.labelKey)}
                          {variable.unitSymbol !== '' && ` [${variable.unitSymbol}]`}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {showRearrangements && entry.rearrangements.length > 0 && (
                    <div className="flex flex-col gap-1 border-t border-line pt-2">
                      {entry.rearrangements.map((rearrangement) => (
                        <Formula key={rearrangement.key} formula={rearrangement} dim />
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'formula-sheet',
  title: { da: 'Formelsamling', en: 'Formula sheet' },
  blurb: {
    da: 'Hver relation i Bench, samlet og filtrerbar på kursus — og klar til print i A4 med brede marginer.',
    en: 'Every relation in Bench, filterable by course and ready to print on A4 with wide margins.',
  },
  category: 'study',
  courses: ['34600', '02138'],
  keywords: {
    da: ['formler', 'formelsamling', 'noter', 'print', 'pdf', 'eksamen', 'oversigt'],
    en: ['formulas', 'formula sheet', 'reference', 'print', 'pdf', 'exam', 'cheat sheet'],
  },
  relations: [],
  rules: [],
  variables: [],
  example: { course: 'all' },
  eSeries: 'E24',
  panel: FormulaSheetPanel,
};
