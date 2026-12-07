import {
  type BooleanFunction,
  booleanFunction,
  dontCaresOf,
  expressionLatex,
  expressionText,
  type Implicant,
  implicantRectangles,
  kmapLayout,
  maxtermsOf,
  minimalProduct,
  minimalSum,
  mintermsOf,
  parseExpression,
  productOfSums,
  rowAssignment,
  sumOfProducts,
  truthTableOf,
  type TruthValue,
} from '@bench/core';
import { useId } from 'react';

import { Math as Formula } from '../components/Math.js';
import { useLocale } from '../i18n/locale.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * One Boolean function, three ways: an expression, a truth table and a Karnaugh map, kept in step.
 *
 * Whichever was edited last is the function; the other two are derived from it. Typing an
 * expression fills the table and the map. Pressing a cell — in the table or on the map, they are
 * the same cell — cycles it 0, 1, don't-care, and the expression field then shows the minimal
 * sum of products of what is on the map, ready to be edited in turn.
 *
 * The groups on the map are core's minimal cover, not a drawing of the user's guess: the fewest
 * terms, then the fewest literals. They are coloured because colour is data here (ADR 0010) —
 * each group is one term — and every group is also listed by its term, so the colour is never
 * the only way to tell them apart.
 */

const NAMES = ['A', 'B', 'C', 'D'] as const;
const NEXT: Readonly<Record<string, TruthValue>> = { '0': 1, '1': 'x', x: 0 };
type Cover = 'sum' | 'product';

interface Reading {
  readonly fn: BooleanFunction;
  readonly source: 'expression' | 'table';
  readonly error:
    { readonly messageKey: string; readonly params: Readonly<Record<string, string>> } | undefined;
}

function tableFrom(raw: string | undefined, count: number): readonly TruthValue[] | undefined {
  if (!raw || raw.length !== 2 ** count || !/^[01x]+$/.test(raw)) return undefined;
  return [...raw].map((one) => (one === 'x' ? 'x' : one === '1' ? 1 : 0));
}

function readCount(raw: string | undefined): number {
  const count = Number(raw);
  return Number.isInteger(count) && count >= 2 && count <= 4 ? count : 3;
}

function readFunction(params: Readonly<Record<string, string>>): Reading {
  const count = readCount(params['n']);
  const variables = NAMES.slice(0, count);
  const table = tableFrom(params['table'], count);
  if (table) return { fn: booleanFunction(variables, table), source: 'table', error: undefined };

  const parsed = parseExpression(params['expr'] ?? '');
  if (parsed.ok)
    return { fn: truthTableOf(parsed.expression), source: 'expression', error: undefined };
  return {
    fn: booleanFunction(variables, Array<TruthValue>(2 ** count).fill(0)),
    source: 'expression',
    error: parsed.error,
  };
}

const encode = (outputs: readonly TruthValue[]) => outputs.map(String).join('');

/** Bits of a Gray-coded header, as the map labels them: `01`, `11`. */
function headerBits(code: number, width: number): string {
  return Array.from({ length: width }, (_, i) => ((code >> (width - 1 - i)) & 1).toString()).join(
    '',
  );
}

function KarnaughMap({
  fn,
  groups,
  onCycle,
}: {
  readonly fn: BooleanFunction;
  readonly groups: readonly Implicant[];
  readonly onCycle: (row: number) => void;
}) {
  const { t } = useLocale();
  const layout = kmapLayout(fn.variables);
  const rows = layout.cells.length;
  const columns = layout.cells[0]?.length ?? 0;
  const cell = 52;
  const header = 44;

  return (
    <div className="overflow-x-auto">
      <div
        className="relative grid font-mono text-sm"
        style={{
          gridTemplateColumns: `${header}px repeat(${columns}, ${cell}px)`,
          gridTemplateRows: `${header}px repeat(${rows}, ${cell}px)`,
        }}
      >
        <div className="flex items-end justify-start p-1 text-[0.6875rem] leading-tight text-dim">
          <span>
            {layout.rowVariables.join('') || '·'}
            <span className="text-line"> \ </span>
            {layout.columnVariables.join('')}
          </span>
        </div>
        {layout.columnCodes.map((code) => (
          <div key={`c${code}`} className="flex items-end justify-center pb-1 text-dim">
            {headerBits(code, layout.columnVariables.length)}
          </div>
        ))}
        {layout.cells.map((cells, r) => (
          <div key={`r${r}`} className="contents">
            <div className="flex items-center justify-end pr-2 text-dim">
              {layout.rowVariables.length > 0
                ? headerBits(layout.rowCodes[r] ?? 0, layout.rowVariables.length)
                : ''}
            </div>
            {cells.map((row) => {
              const value = fn.outputs[row];
              return (
                <button
                  key={row}
                  type="button"
                  aria-label={t('ui.boolean.cell', { row: String(row), value: String(value) })}
                  onClick={() => onCycle(row)}
                  className="relative flex items-center justify-center border border-line bg-inset text-base hover:border-signal"
                >
                  <span className={value === 1 ? 'text-ink' : 'text-dim'}>{value}</span>
                  <span className="absolute left-1 top-0.5 text-[0.625rem] text-dim">{row}</span>
                </button>
              );
            })}
          </div>
        ))}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{ left: header, top: header, width: columns * cell, height: rows * cell }}
          viewBox={`0 0 ${columns * cell} ${rows * cell}`}
        >
          {groups.flatMap((group, index) =>
            implicantRectangles(group, layout).map((rect, piece) => {
              const inset = 5 + (index % 3) * 4;
              return (
                <rect
                  key={`${index}-${piece}`}
                  x={rect.column * cell + inset}
                  y={rect.row * cell + inset}
                  width={rect.columns * cell - 2 * inset}
                  height={rect.rows * cell - 2 * inset}
                  rx={12}
                  fill="none"
                  stroke={`var(--color-trace-${(index % 4) + 1})`}
                  strokeWidth={2.5}
                  strokeDasharray={index >= 4 ? '6 3' : undefined}
                />
              );
            }),
          )}
        </svg>
      </div>
    </div>
  );
}

function BooleanFunctionPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const fieldId = useId();
  const { fn, source, error } = readFunction(params);
  const cover: Cover = params['cover'] === 'product' ? 'product' : 'sum';
  const count = fn.variables.length;

  const sum = minimalSum(fn);
  const product = minimalProduct(fn);
  const groups = cover === 'sum' ? sum : product;
  const sumExpression = sumOfProducts(sum, fn.variables);
  const productExpression = productOfSums(product, fn.variables);

  const set = (patch: Readonly<Record<string, string | undefined>>) => {
    const next: Record<string, string> = { ...params };
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) delete next[key];
      else next[key] = value;
    }
    onParamsChange(next);
  };

  /** A cell edit makes the table the function, over the variables it is drawn with. */
  const cycle = (row: number) => {
    const outputs = fn.outputs.map((value, index) =>
      index === row ? (NEXT[String(value)] ?? 0) : value,
    );
    set({ n: String(count), table: encode(outputs), expr: undefined });
  };

  const expressionValue =
    source === 'expression' ? (params['expr'] ?? '') : expressionText(sumExpression);
  const list = (rows: readonly number[]) => rows.join(', ');
  const minterms = mintermsOf(fn);
  const maxterms = maxtermsOf(fn);
  const dontCares = dontCaresOf(fn);
  const canonicalSum =
    `\\sum m(${list(minterms)})` + (dontCares.length > 0 ? ` + \\sum d(${list(dontCares)})` : '');
  const canonicalProduct =
    `\\prod M(${list(maxterms)})` +
    (dontCares.length > 0 ? ` \\cdot \\prod d(${list(dontCares)})` : '');

  const choice = (on: boolean) =>
    `min-h-9 rounded-sm border px-3 py-1.5 text-sm hover:border-signal ${
      on ? 'border-signal/60 text-ink' : 'border-line text-dim'
    }`;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
        <label htmlFor={fieldId} className="text-xs text-dim">
          {t('ui.boolean.expression')}
        </label>
        <input
          id={fieldId}
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={expressionValue}
          aria-invalid={error !== undefined}
          aria-describedby={`${fieldId}-hint`}
          onChange={(event) => set({ expr: event.target.value, table: undefined, n: undefined })}
          className={`w-full rounded-sm border bg-inset px-2 py-1.5 font-mono text-base text-ink ${
            error ? 'border-danger' : 'border-line'
          }`}
        />
        <p id={`${fieldId}-hint`} className={`text-xs ${error ? 'text-danger' : 'text-dim'}`}>
          {error ? t(error.messageKey, error.params) : t('ui.boolean.syntax')}
        </p>
        {source === 'table' && <p className="text-xs text-dim">{t('ui.boolean.fromTable')}</p>}

        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1 rounded-sm bg-inset px-3 py-2">
            <dt className="text-xs text-dim">{t('ui.boolean.minimalSum')}</dt>
            <dd>
              <Formula latex={`F = ${expressionLatex(sumExpression)}`} className="text-lg" />
            </dd>
          </div>
          <div className="flex flex-col gap-1 rounded-sm bg-inset px-3 py-2">
            <dt className="text-xs text-dim">{t('ui.boolean.minimalProduct')}</dt>
            <dd>
              <Formula latex={`F = ${expressionLatex(productExpression)}`} className="text-lg" />
            </dd>
          </div>
          <div className="flex flex-col gap-1 px-3">
            <dt className="text-xs text-dim">{t('ui.boolean.canonicalSum')}</dt>
            <dd className="overflow-x-auto">
              <Formula latex={`F = ${canonicalSum}`} />
            </dd>
          </div>
          <div className="flex flex-col gap-1 px-3">
            <dt className="text-xs text-dim">{t('ui.boolean.canonicalProduct')}</dt>
            <dd className="overflow-x-auto">
              <Formula latex={`F = ${canonicalProduct}`} />
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid gap-4 lg:grid-cols-[auto_minmax(0,1fr)]">
        <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.boolean.table')}
          </h2>
          <div
            role="group"
            aria-label={t('ui.boolean.variables')}
            className="flex items-center gap-1.5"
          >
            <span className="mr-1 text-xs text-dim">{t('ui.boolean.variables')}</span>
            {[2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === count}
                onClick={() =>
                  set({
                    n: String(n),
                    table: encode(Array<TruthValue>(2 ** n).fill(0)),
                    expr: undefined,
                  })
                }
                className={`${choice(n === count)} tnum w-11`}
              >
                {n}
              </button>
            ))}
          </div>
          <table className="tnum w-fit border-collapse font-mono text-sm">
            <caption className="sr-only">{t('ui.boolean.tableCaption')}</caption>
            <thead>
              <tr className="text-dim">
                <th scope="col" className="px-2 py-1 text-right font-normal">
                  m
                </th>
                {fn.variables.map((name) => (
                  <th key={name} scope="col" className="px-2 py-1 font-normal">
                    {name}
                  </th>
                ))}
                <th scope="col" className="border-l border-line px-3 py-1 font-normal">
                  F
                </th>
              </tr>
            </thead>
            <tbody>
              {fn.outputs.map((value, row) => (
                <tr key={row}>
                  <td className="px-2 text-right text-[0.6875rem] text-dim">{row}</td>
                  {rowAssignment(fn, row).map((bit, index) => (
                    <td key={fn.variables[index]} className="px-2 text-center text-dim">
                      {bit ? '1' : '0'}
                    </td>
                  ))}
                  <td className="border-l border-line px-1 py-0.5">
                    <button
                      type="button"
                      aria-label={t('ui.boolean.cell', { row: String(row), value: String(value) })}
                      onClick={() => cycle(row)}
                      className={`min-h-9 w-11 rounded-sm border border-line hover:border-signal ${
                        value === 1 ? 'text-ink' : 'text-dim'
                      }`}
                    >
                      {value}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="max-w-[32ch] text-xs text-dim">{t('ui.boolean.cycleHint')}</p>
        </section>

        <section className="flex min-w-0 flex-col gap-3 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.boolean.kmap')}
          </h2>
          <div role="group" aria-label={t('ui.boolean.groups')} className="flex flex-wrap gap-1.5">
            {(['sum', 'product'] as const).map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={cover === one}
                onClick={() => set({ cover: one })}
                className={choice(cover === one)}
              >
                {t(`ui.boolean.cover.${one}`)}
              </button>
            ))}
          </div>
          <KarnaughMap fn={fn} groups={groups} onCycle={cycle} />
          {groups.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {groups.map((group, index) => (
                <li key={`${group.value}-${group.mask}`} className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block h-0.5 w-5"
                    style={{ background: `var(--color-trace-${(index % 4) + 1})` }}
                  />
                  <Formula
                    latex={expressionLatex(
                      cover === 'sum'
                        ? sumOfProducts([group], fn.variables)
                        : productOfSums([group], fn.variables),
                    )}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-dim">{t(`ui.boolean.noGroups.${cover}`)}</p>
          )}
          <p className="text-sm text-dim">{t(`ui.boolean.coverNote.${cover}`)}</p>
        </section>
      </div>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'boolean-function',
  title: {
    da: 'Sandhedstabel, udtryk og Karnaugh-diagram',
    en: 'Truth table, expression and Karnaugh map',
  },
  blurb: {
    da: 'Skriv et udtryk eller klik i tabellen: de tre stemmer altid overens, og diagrammet viser den minimale SOP og POS.',
    en: 'Type an expression or click the table: the three always agree, and the map shows the minimal SOP and POS.',
  },
  category: 'digital',
  courses: ['02138'],
  keywords: {
    da: [
      'boolsk',
      'karnaugh',
      'k-diagram',
      'reduktion',
      'sop',
      'pos',
      'minterm',
      'maxterm',
      'don’t care',
    ],
    en: [
      'boolean',
      'karnaugh',
      'k-map',
      'simplify',
      'sop',
      'pos',
      'minterm',
      'maxterm',
      'don’t care',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  // Σm(1, 3, 7, 11, 15) + d(0, 2, 5): the don't-cares are what make the cover two terms.
  example: { n: '4', table: 'x1x10x0100010001', cover: 'sum' },
  eSeries: 'E24',
  panel: BooleanFunctionPanel,
};
