import {
  checkAnswer,
  formatQuantityText,
  generateProblem,
  type PracticeCheck,
  type PracticeDepth,
  type PracticeProblem,
  parseQuantity,
  relationById,
  type VariableSpec,
} from '@bench/core';
import { useMemo, useState } from 'react';

import { DerivationPanel } from '../components/DerivationPanel.js';
import { ESeriesChip } from '../components/ESeriesChip.js';
import { Math } from '../components/Math.js';
import { NumericField } from '../components/NumericField.js';
import { useLocale } from '../i18n/locale.js';
import { summarise, usePracticeLog } from '../state/practice-log.js';
import { type CourseFilter, usePreferences } from '../state/preferences.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * Practice: problems drawn from the same relations every calculator uses.
 *
 * Nothing about a question is written here either. Core draws a consistent set of values,
 * states them to three figures, works out the answer from exactly those figures and marks
 * what is typed against it; this file shows the result and remembers how it went.
 */

const DEPTHS: readonly PracticeDepth[] = ['any', 'single', 'chain'];

function newSeed(): number {
  // `Math` in this file is the formula renderer, so the global one needs saying out loud.
  return globalThis.Math.floor(globalThis.Math.random() * 1_000_000_000) + 1;
}

function Question({
  problem,
  check,
  answer,
  onAnswer,
  onCheck,
}: {
  readonly problem: PracticeProblem;
  readonly check: PracticeCheck | undefined;
  readonly answer: string;
  readonly onAnswer: (next: string) => void;
  readonly onCheck: () => void;
}) {
  const { t } = useLocale();
  const relation = relationById(problem.relationId);

  return (
    <form
      className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onCheck();
      }}
    >
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.practice.given')}
      </h2>

      <dl className="flex flex-col gap-1.5">
        {problem.given.map((given) => {
          const spec = specOf(problem, given.id);
          return (
            <div key={given.id} className="flex flex-wrap items-baseline gap-2 text-sm">
              <dt className="flex items-baseline gap-2">
                <span className="font-mono text-ink">
                  <Math latex={spec?.latexSymbol ?? given.id} />
                </span>
                <span className="text-dim">{spec ? t(spec.labelKey) : given.id}</span>
              </dt>
              <dd className="tnum ml-auto font-mono text-ink">{given.text}</dd>
            </div>
          );
        })}
      </dl>

      <div className="flex flex-col gap-1 border-t border-line pt-3">
        <p className="text-sm text-dim">
          {t('ui.practice.find', { what: t(problem.target.labelKey) })}
        </p>
        <NumericField
          latexSymbol={problem.target.latexSymbol}
          label={t(problem.target.labelKey)}
          unit={problem.target.unit}
          value={answer}
          onChange={onAnswer}
          derived={undefined}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={answer.trim() === '' || check !== undefined}
          className="rounded-sm border border-line px-3 py-1.5 text-sm text-ink hover:border-signal disabled:cursor-not-allowed disabled:text-dim"
        >
          {t('ui.practice.check')}
        </button>
        {relation && (
          <span className="font-mono text-xs text-dim">
            {t('ui.practice.from', { relation: t(relation.nameKey) })}
          </span>
        )}
      </div>
    </form>
  );
}

/** A given's symbol and name come from the relation that declares it, never from this file. */
function specOf(problem: PracticeProblem, id: string): VariableSpec | undefined {
  const relation = relationById(problem.relationId);
  if (!relation) return undefined;

  for (const source of [relation, ...(relation.practice.alongside ?? [])]) {
    const spec = source.variables.find((variable) => variable.id === id);
    if (spec) return spec;
  }
  return undefined;
}

function Verdict({
  problem,
  check,
}: {
  readonly problem: PracticeProblem;
  readonly check: PracticeCheck;
}) {
  const { t } = useLocale();

  return (
    <section
      className={`flex flex-col gap-3 rounded-sm border p-4 ${
        check.correct ? 'border-signal' : 'border-danger'
      }`}
    >
      <p className={`text-sm ${check.correct ? 'text-ink' : 'text-danger'}`}>
        {check.correct
          ? t('ui.practice.correct')
          : t('ui.practice.wrong', {
              expected: formatQuantityText(problem.expected),
              errorPercent: Number.isFinite(check.errorPercent)
                ? check.errorPercent.toFixed(1)
                : '—',
            })}
      </p>

      {problem.target.isComponentValue && (
        <div className="font-mono text-xs text-dim">
          <ESeriesChip value={problem.expected} series="E12" />
        </div>
      )}

      <div className="border-t border-line pt-3">
        <DerivationPanel derivations={problem.derivations} />
      </div>
    </section>
  );
}

function Log() {
  const { t } = useLocale();
  const attempts = usePracticeLog((state) => state.attempts);
  const clear = usePracticeLog((state) => state.clear);
  const scores = useMemo(() => summarise(attempts), [attempts]);

  if (scores.length === 0) {
    return <p className="text-sm text-dim">{t('ui.practice.logEmpty')}</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-xs text-dim">
            <th className="py-1 font-normal">{t('ui.practice.relation')}</th>
            <th className="py-1 font-normal">{t('ui.practice.attempts')}</th>
            <th className="py-1 font-normal">{t('ui.practice.accuracy')}</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((score) => {
            const relation = relationById(score.relationId);
            return (
              <tr key={score.relationId} className={score.accuracy < 0.6 ? 'text-ink' : 'text-dim'}>
                <td className="py-1">{relation ? t(relation.nameKey) : score.relationId}</td>
                <td className="tnum py-1">
                  {score.correct}/{score.attempts}
                </td>
                <td className="tnum py-1">{(score.accuracy * 100).toFixed(0)} %</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <button
        type="button"
        onClick={clear}
        className="self-start rounded-sm border border-line px-3 py-1.5 text-xs text-dim hover:border-signal hover:text-ink"
      >
        {t('ui.practice.clearLog')}
      </button>
    </div>
  );
}

function PracticePanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const preferred = usePreferences((state) => state.course);
  const setCourse = usePreferences((state) => state.setCourse);
  const record = usePracticeLog((state) => state.record);

  const course = (params['course'] as CourseFilter | undefined) ?? preferred;
  const depth = (params['depth'] as PracticeDepth | undefined) ?? 'any';
  const seed = Number(params['seed'] ?? 1) || 1;

  const [answer, setAnswer] = useState('');
  const [check, setCheck] = useState<PracticeCheck | undefined>(undefined);

  const drawn = useMemo(() => {
    try {
      return {
        problem: generateProblem({
          seed,
          depth,
          ...(course === 'all' ? {} : { course }),
        }),
      };
    } catch {
      // A course with no relations yet has no questions. That is a fact about the registry,
      // not a failure, so it gets a sentence rather than a blank screen.
      return { problem: undefined };
    }
  }, [seed, depth, course]);

  const next = (patch: Readonly<Record<string, string>> = {}) => {
    setAnswer('');
    setCheck(undefined);
    onParamsChange({ ...params, seed: String(newSeed()), ...patch });
  };

  const onCheck = () => {
    const problem = drawn.problem;
    if (!problem || check) return;

    const parsed = parseQuantity(answer, {
      defaultUnit: problem.target.unit,
      expectedUnit: problem.target.unit,
    });
    if (!parsed.ok) return;

    const outcome = checkAnswer(problem, parsed.quantity);
    setCheck(outcome);
    record({
      at: Date.now(),
      relationId: problem.relationId,
      solutionKey: problem.solutionKey,
      target: problem.target.id,
      seed: problem.seed,
      correct: outcome.correct,
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-end gap-3 rounded-sm border border-line bg-panel p-4">
        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="practice-course">
          {t('ui.course')}
          <select
            id="practice-course"
            value={course}
            onChange={(event) => {
              const chosen = event.target.value as CourseFilter;
              setCourse(chosen);
              next({ course: chosen });
            }}
            className="rounded-sm border border-line bg-inset px-3 py-2 text-sm text-ink"
          >
            <option value="all">{t('ui.course.all')}</option>
            <option value="34600">34600</option>
            <option value="02138">02138</option>
          </select>
        </label>

        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="practice-depth">
          {t('ui.practice.depth')}
          <select
            id="practice-depth"
            value={depth}
            onChange={(event) => next({ depth: event.target.value })}
            className="rounded-sm border border-line bg-inset px-3 py-2 text-sm text-ink"
          >
            {DEPTHS.map((option) => (
              <option key={option} value={option}>
                {t(`ui.practice.depth.${option}`)}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => next()}
          className="ml-auto rounded-sm border border-line px-3 py-2 text-xs text-dim hover:border-signal hover:text-ink"
        >
          {t('ui.practice.next')}
        </button>
      </section>

      {drawn.problem ? (
        <>
          <Question
            problem={drawn.problem}
            check={check}
            answer={answer}
            onAnswer={(value) => {
              setAnswer(value);
              setCheck(undefined);
            }}
            onCheck={onCheck}
          />
          {check && <Verdict problem={drawn.problem} check={check} />}
        </>
      ) : (
        <p className="max-w-[62ch] text-sm text-dim">{t('ui.practice.emptyCourse', { course })}</p>
      )}

      <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.practice.log')}
        </h2>
        <Log />
      </section>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'practice',
  title: { da: 'Træning', en: 'Practice' },
  blurb: {
    da: 'Opgaver trukket fra de samme relationer som regnemaskinerne, med realistiske værdier — og en log over hvad der går galt.',
    en: 'Problems drawn from the same relations as the calculators, with realistic values — and a log of what keeps going wrong.',
  },
  category: 'study',
  courses: ['34600', '02138'],
  keywords: {
    da: ['træning', 'opgaver', 'quiz', 'øvelse', 'eksamen', 'repetition'],
    en: ['practice', 'problems', 'quiz', 'drill', 'exam', 'revision'],
  },
  relations: [],
  rules: [],
  variables: [],
  example: { seed: '4711', depth: 'any' },
  eSeries: 'E12',
  panel: PracticePanel,
};
