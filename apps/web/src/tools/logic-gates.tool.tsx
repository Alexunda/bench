import {
  evaluateGate,
  expressionLatex,
  expressionText,
  GATE_KINDS,
  gateArity,
  gateExpression,
  type GateKind,
  rowAssignment,
  truthTableOf,
} from '@bench/core';

import { CalculatorLink } from '../components/CalculatorLink.js';
import { Math as Formula } from '../components/Math.js';
import { useLocale } from '../i18n/locale.js';
import { GATE_FACE, gateGeometry } from '../plot/gates.js';
import { buildHash } from '../routing/hash.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * The logic gate playground: one gate, its inputs under your fingers, its truth table beside it.
 *
 * The row you are on is lit in the table, so pressing an input walks the table and the table is
 * never a thing to memorise. The expression underneath is core's, and the link carries it to the
 * truth table, expression and Karnaugh-map tool, where it can be built on.
 *
 * ANSI symbols, the ones 02138 and every US datasheet draw. The symbol is chrome, drawn in ink;
 * the levels on its wires are values, and are written on them in the signal colour (ADR 0010).
 */

const NAMES = ['A', 'B', 'C', 'D'] as const;

function readKind(raw: string | undefined): GateKind {
  return GATE_KINDS.find((kind) => kind === raw) ?? 'nand';
}

function readCount(raw: string | undefined, kind: GateKind): number {
  const { min, max } = gateArity(kind);
  const count = Number(raw);
  return Number.isInteger(count) ? Math.min(max, Math.max(min, count)) : min;
}

function readInputs(raw: string | undefined, count: number): readonly boolean[] {
  const bits = (raw ?? '').padEnd(count, '0').slice(0, count);
  return [...bits].map((bit) => bit === '1');
}

const encode = (inputs: readonly boolean[]) => inputs.map((one) => (one ? '1' : '0')).join('');

function GateSymbol({
  kind,
  inputs,
  output,
  label,
}: {
  readonly kind: GateKind;
  readonly inputs: readonly boolean[];
  readonly output: boolean;
  readonly label: string;
}) {
  const geometry = gateGeometry(kind, inputs.length);
  const stroke = { stroke: 'var(--color-ink)', strokeWidth: 1.8, fill: 'none' } as const;
  const level = { fill: 'var(--color-signal)', fontSize: 13, fontFamily: 'var(--font-mono)' };
  const name = { fill: 'var(--color-dim)', fontSize: 12, fontFamily: 'var(--font-mono)' };

  return (
    <svg
      viewBox={`0 0 ${GATE_FACE.width} ${GATE_FACE.height}`}
      role="img"
      aria-label={label}
      className="w-full max-w-sm rounded-sm border border-line bg-inset"
    >
      {geometry.inputs.map((wire, index) => (
        <g key={NAMES[index]}>
          <line x1={wire.x1} y1={wire.y} x2={wire.x2} y2={wire.y} style={stroke} />
          <text x={wire.x1 - 12} y={wire.y + 4} style={name}>
            {NAMES[index]}
          </text>
          <text x={wire.x1 + 6} y={wire.y - 4} style={level}>
            {inputs[index] ? '1' : '0'}
          </text>
        </g>
      ))}
      <path d={geometry.body} style={stroke} />
      {geometry.extra && <path d={geometry.extra} style={stroke} />}
      {geometry.bubble && (
        <circle
          cx={geometry.bubble.cx}
          cy={geometry.bubble.cy}
          r={geometry.bubble.r}
          style={stroke}
        />
      )}
      <line
        x1={geometry.output.x1}
        y1={geometry.output.y}
        x2={geometry.output.x2}
        y2={geometry.output.y}
        style={stroke}
      />
      <text x={geometry.output.x2 - 14} y={geometry.output.y - 6} style={level}>
        {output ? '1' : '0'}
      </text>
      <text x={geometry.output.x2 + 2} y={geometry.output.y + 4} style={name}>
        Y
      </text>
    </svg>
  );
}

function LogicGatesPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const kind = readKind(params['gate']);
  const count = readCount(params['n'], kind);
  const inputs = readInputs(params['in'], count);
  const names = NAMES.slice(0, count);
  const output = evaluateGate(kind, inputs);

  const expression = gateExpression(kind, names);
  const table = truthTableOf(expression, names);
  const current = table.outputs.findIndex((_, row) =>
    rowAssignment(table, row).every((bit, index) => bit === inputs[index]),
  );
  const { min, max } = gateArity(kind);

  const set = (patch: Readonly<Record<string, string>>) => onParamsChange({ ...params, ...patch });
  const choice = (on: boolean) =>
    `min-h-9 rounded-sm border px-3 py-1.5 text-sm hover:border-signal ${
      on ? 'border-signal/60 text-ink' : 'border-line text-dim'
    }`;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <div role="group" aria-label={t('ui.gates.kind')} className="flex flex-wrap gap-1.5">
          {GATE_KINDS.map((one) => (
            <button
              key={one}
              type="button"
              aria-pressed={one === kind}
              onClick={() => {
                const n = readCount(String(count), one);
                set({ gate: one, n: String(n), in: encode(readInputs(params['in'], n)) });
              }}
              className={`${choice(one === kind)} font-mono uppercase`}
            >
              {t(`ui.gates.kind.${one}`)}
            </button>
          ))}
        </div>

        {max > min && (
          <div role="group" aria-label={t('ui.gates.inputs')} className="flex items-center gap-1.5">
            <span className="mr-1 text-xs text-dim">{t('ui.gates.inputs')}</span>
            {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={n === count}
                onClick={() => set({ n: String(n), in: encode(readInputs(params['in'], n)) })}
                className={`${choice(n === count)} tnum w-11`}
              >
                {n}
              </button>
            ))}
          </div>
        )}

        <GateSymbol
          kind={kind}
          inputs={inputs}
          output={output}
          label={t('ui.gates.symbolLabel', {
            gate: t(`ui.gates.kind.${kind}`),
            output: output ? '1' : '0',
          })}
        />

        <div role="group" aria-label={t('ui.gates.levels')} className="flex flex-wrap gap-2">
          {names.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-pressed={inputs[index]}
              aria-label={t('ui.gates.input', { name, level: inputs[index] ? '1' : '0' })}
              onClick={() =>
                set({ in: encode(inputs.map((bit, i) => (i === index ? !bit : bit))) })
              }
              className={`flex min-h-11 min-w-16 items-center justify-center gap-2 rounded-sm border px-3 font-mono hover:border-signal ${
                inputs[index] ? 'border-signal/60' : 'border-line'
              }`}
            >
              <span className="text-dim">{name}</span>
              <span className={`tnum text-lg ${inputs[index] ? 'text-signal' : 'text-ink'}`}>
                {inputs[index] ? '1' : '0'}
              </span>
            </button>
          ))}
          <div
            role="status"
            className="ml-auto flex min-h-11 items-center gap-2 rounded-sm bg-inset px-3 font-mono"
          >
            <span className="text-dim">Y</span>
            <span className={`tnum text-2xl ${output ? 'text-signal' : 'text-ink'}`}>
              {output ? '1' : '0'}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-dim">{t('ui.gates.expression')}</span>
          <Formula latex={`Y = ${expressionLatex(expression)}`} className="text-lg" />
          {(kind === 'xor' || kind === 'xnor') && count > 2 && (
            <p className="text-xs text-dim">{t('ui.gates.parity')}</p>
          )}
        </div>

        <CalculatorLink
          href={buildHash({
            toolId: 'boolean-function',
            params: { expr: expressionText(expression) },
          })}
          label={t('ui.gates.link')}
          note={t('ui.gates.linkNote')}
        />
      </section>

      <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.gates.table')}
        </h2>
        <table className="tnum w-fit border-collapse font-mono text-sm">
          <caption className="sr-only">{t('ui.gates.tableCaption')}</caption>
          <thead>
            <tr className="text-dim">
              {names.map((name) => (
                <th key={name} scope="col" className="px-3 py-1 font-normal">
                  {name}
                </th>
              ))}
              <th scope="col" className="border-l border-line px-3 py-1 font-normal">
                Y
              </th>
            </tr>
          </thead>
          <tbody>
            {table.outputs.map((value, row) => (
              <tr
                key={row}
                aria-current={row === current ? 'true' : undefined}
                className={row === current ? 'bg-inset text-ink' : 'text-dim'}
              >
                {rowAssignment(table, row).map((bit, index) => (
                  <td key={names[index]} className="px-3 py-1 text-center">
                    {bit ? '1' : '0'}
                  </td>
                ))}
                <td
                  className={`border-l border-line px-3 py-1 text-center ${
                    row === current ? 'text-signal' : ''
                  }`}
                >
                  {value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-dim">{t(`ui.gates.about.${kind}`)}</p>
      </section>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'logic-gates',
  title: { da: 'Logiske gates', en: 'Logic gates' },
  blurb: {
    da: 'Én gate, dens indgange og dens sandhedstabel – med den række, du står på, lyst op.',
    en: 'One gate, its inputs and its truth table — with the row you are on lit up.',
  },
  category: 'digital',
  courses: ['02138'],
  keywords: {
    da: ['and', 'or', 'nand', 'nor', 'xor', 'not', 'gate', 'port', 'sandhedstabel', 'symbol'],
    en: ['and', 'or', 'nand', 'nor', 'xor', 'not', 'gate', 'truth table', 'symbol', 'ansi'],
  },
  relations: [],
  rules: [],
  variables: [],
  // NAND, the gate everything else can be built from, with both inputs high: its one 0.
  example: { gate: 'nand', n: '2', in: '11' },
  eSeries: 'E24',
  panel: LogicGatesPanel,
};
