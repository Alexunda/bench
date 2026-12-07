import {
  characteristicTable,
  COUNT,
  COUNTER_BITS,
  counterTiming,
  createSequentialModel,
  formatQuantityText,
  formatWord,
  HERTZ,
  parsePattern,
  parseWord,
  quantity,
  SECOND,
  SEQUENTIAL_CIRCUITS,
  type SequentialCircuit,
  sequentialInputs,
  type SequentialOptions,
  type SimModel,
  type StorageKind,
  toBaseValue,
} from '@bench/core';
import { useMemo } from 'react';

import { CalculatorLink } from '../components/CalculatorLink.js';
import { LogicAnalyser } from '../components/LogicAnalyser.js';
import { NumericField } from '../components/NumericField.js';
import { Readout } from '../components/Readout.js';
import { Transport } from '../components/Transport.js';
import { useLocale } from '../i18n/locale.js';
import { calculatorHref } from '../sim/links.js';
import { quantityParam } from '../sim/params.js';
import { patchParams, SCOPE_KEYS, type ScopeDefaults } from '../sim/scope-settings.js';
import { useSimulation } from '../sim/useSimulation.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * Latches, flip-flops and counters, on the logic analyser.
 *
 * Every circuit here shows the same thing at growing size: an output changes one propagation
 * delay after whatever caused it. In a latch that is two gate delays and a race; in a flip-flop
 * the delay after the edge; in a ripple counter it is four of them in a row, and for those
 * nanoseconds the outputs spell numbers the counter never counted. Zoom onto the carry and put
 * the cursors on the clock edge and on Q3: the difference is the settling time the timing
 * calculator gives, from the same relation.
 *
 * The defaults are a 74HC74's typical 20 ns clock-to-Q at 4.5 V (SCLS094F §6.9) and a 2 MHz
 * clock, slow enough to count by eye at a microsecond a second and fast enough that the ripple is
 * a visible fraction of a period.
 */

const DEFAULT_FREQUENCY = quantity(2e6, HERTZ);
const DEFAULT_DELAY = quantity(20e-9, SECOND);

/** Enough for five whole counts at the default clock: 65 536 samples of 2 ns. */
const CAPACITY = 1 << 16;
/** Slow motion only: a megahertz clock is watched at microseconds a second. */
const SPEEDS = [1e-7, 1e-6, 1e-5, 1e-4, 1e-3];
const SCOPE_DEFAULTS: ScopeDefaults = { timePerDivision: 1e-6 };

/** Each circuit's own stimulus: every row of its table, in an order worth watching. */
const PATTERNS: Readonly<Record<string, string>> = {
  // Set, hold, reset, hold. "Both at once" below is the forbidden row.
  S: '01000000',
  R: '00010000',
  D: '01101001',
  T: '11101100',
  // Set, hold, reset, toggle, toggle, then hold.
  J: '10011000',
  K: '00111000',
};

/** Both inputs high, then both released together: the race the table can only call forbidden. */
const RACE = { S: '01110000', R: '00110000' } as const;

function readCircuit(raw: string | undefined): SequentialCircuit {
  return SEQUENTIAL_CIRCUITS.find((one) => one === raw) ?? 'ripple';
}

function build(params: Readonly<Record<string, string>>): {
  readonly options: SequentialOptions;
  readonly model: SimModel;
  readonly fellBack: boolean;
} {
  const circuit = readCircuit(params['circuit']);
  const patterns: Record<string, string> = {};
  for (const name of sequentialInputs(circuit)) {
    patterns[name] = params[name] ?? PATTERNS[name] ?? '0';
  }
  const options: SequentialOptions = {
    circuit,
    clockFrequency: quantityParam(params, 'f', HERTZ, DEFAULT_FREQUENCY),
    stageDelay: quantityParam(params, 'tpd', SECOND, DEFAULT_DELAY),
    patterns,
  };
  try {
    return { options, model: createSequentialModel(options), fellBack: false };
  } catch {
    // A zero delay or a pattern that is not bits describes no circuit. Keep the default one
    // running and say so, rather than taking the page down mid-keystroke.
    const fallback: SequentialOptions = {
      circuit,
      clockFrequency: DEFAULT_FREQUENCY,
      stageDelay: DEFAULT_DELAY,
      patterns: Object.fromEntries(
        sequentialInputs(circuit).map((name) => [name, PATTERNS[name] ?? '0']),
      ),
    };
    return { options: fallback, model: createSequentialModel(fallback), fellBack: true };
  }
}

function CharacteristicTable({ kind }: { readonly kind: StorageKind }) {
  const { t } = useLocale();
  const table = characteristicTable(kind);
  return (
    <table className="tnum w-fit border-collapse font-mono text-sm">
      <caption className="mb-1 text-left font-sans text-xs text-dim">
        {t('ui.flipFlops.table')}
      </caption>
      <thead>
        <tr className="text-dim">
          {table.inputs.map((name) => (
            <th key={name} scope="col" className="px-3 py-1 font-normal">
              {name}
            </th>
          ))}
          <th scope="col" className="border-l border-line px-3 py-1 font-normal">
            Q⁺
          </th>
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <tr key={row.inputs.join('')}>
            {row.inputs.map((bit, index) => (
              <td key={table.inputs[index]} className="px-3 py-0.5 text-center text-dim">
                {bit}
              </td>
            ))}
            <td
              className={`border-l border-line px-3 py-0.5 ${
                row.next === 'forbidden' ? 'text-caution' : 'text-ink'
              }`}
            >
              {typeof row.next === 'number' ? row.next : t(`ui.flipFlops.next.${row.next}`)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function FlipFlopsPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const circuit = readCircuit(params['circuit']);
  const counter = circuit === 'ripple' || circuit === 'synchronous';
  const inputs = sequentialInputs(circuit);

  // Keyed on what fixes the channels and the run: a new circuit, clock, delay or pattern is a new
  // run; a timebase or a cursor is not.
  const { f, tpd, S, R, D, T, J, K } = params;
  const { options, model, fellBack } = useMemo(
    () => build({ circuit, f, tpd, S, R, D, T, J, K } as Record<string, string>),
    [circuit, f, tpd, S, R, D, T, J, K],
  );
  const simulation = useSimulation({ model, capacity: CAPACITY, seed: 1, speed: 1e-6 });
  const timing = useMemo(() => (counter ? counterTiming(options) : undefined), [counter, options]);

  const set = (patch: Readonly<Record<string, string | undefined>>) =>
    onParamsChange(patchParams(params, patch));
  const binding = { params, onParamsChange, defaults: SCOPE_DEFAULTS };

  // The count on the outputs right now, read the way the counter's outputs spell it: Q3 first.
  const levels = Array.from({ length: COUNTER_BITS }, (_, bit) =>
    (simulation.buffer.latest(COUNTER_BITS - bit)?.value ?? 0) >= 0.5 ? '1' : '0',
  ).join('');
  const shown = counter
    ? parseWord(levels, { bits: COUNTER_BITS, radix: 2, interpretation: 'unsigned' })
    : undefined;

  const carry = model.channels.findIndex((channel) => channel.id === `q${COUNTER_BITS - 1}`);
  const zoomOnCarry = () =>
    set({
      [SCOPE_KEYS.timePerDivision]: String(toBaseValue(options.stageDelay)),
      [SCOPE_KEYS.triggerChannel]: String(carry),
      [SCOPE_KEYS.triggerSlope]: 'rising',
      [SCOPE_KEYS.triggerLevel]: '0.5',
      [SCOPE_KEYS.triggerMode]: 'normal',
    });

  const choice = (on: boolean) =>
    `min-h-9 rounded-sm border px-3 py-1.5 text-sm hover:border-signal ${
      on ? 'border-signal/60 text-ink' : 'border-line text-dim'
    }`;

  return (
    <div className="flex flex-col gap-6" data-readout={simulation.readoutTick}>
      {fellBack && <p className="text-sm text-caution">{t('ui.sim.fallback')}</p>}

      <div role="group" aria-label={t('ui.flipFlops.circuit')} className="flex flex-wrap gap-1.5">
        {SEQUENTIAL_CIRCUITS.map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={one === circuit}
            onClick={() =>
              // A different circuit has different channels, so its scope keys start fresh.
              set({
                circuit: one,
                [SCOPE_KEYS.triggerChannel]: undefined,
                [SCOPE_KEYS.triggerLevel]: undefined,
                [SCOPE_KEYS.triggerMode]: undefined,
              })
            }
            className={choice(one === circuit)}
          >
            {t(`ui.flipFlops.circuit.${one}`)}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <NumericField
              latexSymbol={circuit === 'sr' ? 'f_{slot}' : 'f_{clk}'}
              label={t(circuit === 'sr' ? 'ui.flipFlops.slotRate' : 'ui.flipFlops.clock')}
              unit={HERTZ}
              value={params['f'] ?? ''}
              onChange={(next) => set({ f: next })}
              derived={undefined}
            />
            <NumericField
              latexSymbol="t_{pd}"
              label={t(circuit === 'sr' ? 'ui.flipFlops.gateDelay' : 'ui.flipFlops.stageDelay')}
              unit={SECOND}
              value={params['tpd'] ?? ''}
              onChange={(next) => set({ tpd: next })}
              derived={undefined}
            />
          </div>

          {inputs.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-dim">
                {t(circuit === 'sr' ? 'ui.flipFlops.patternsLatch' : 'ui.flipFlops.patterns')}
              </p>
              {inputs.map((name) => {
                const text = params[name] ?? PATTERNS[name] ?? '';
                const valid = parsePattern(text) !== undefined;
                return (
                  <label key={name} className="flex items-center gap-2">
                    <span className="w-6 font-mono text-sm text-dim">{name}</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      spellCheck={false}
                      value={text}
                      aria-invalid={!valid}
                      aria-label={t('ui.flipFlops.pattern', { name })}
                      onChange={(event) => set({ [name]: event.target.value })}
                      className={`tnum min-w-0 flex-1 rounded-sm border bg-inset px-2 py-1.5 font-mono text-base tracking-[0.3em] text-ink ${
                        valid ? 'border-line' : 'border-danger'
                      }`}
                    />
                  </label>
                );
              })}
              {circuit === 'sr' && (
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className={choice(false)} onClick={() => set(RACE)}>
                    {t('ui.flipFlops.race')}
                  </button>
                  <button
                    type="button"
                    className={choice(false)}
                    onClick={() => set({ S: PATTERNS['S'], R: PATTERNS['R'] })}
                  >
                    {t('ui.flipFlops.setReset')}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          {counter && timing && shown?.ok ? (
            <>
              <div className="flex items-baseline justify-between gap-3 rounded-sm bg-inset px-3 py-2">
                <span className="text-xs text-dim">{t('ui.flipFlops.outputsNow')}</span>
                <span className="tnum font-mono text-xl text-ink">
                  {formatWord(shown.word, 2)}{' '}
                  <span className="text-dim">= {formatWord(shown.word, 10)}</span>
                </span>
              </div>
              <Readout
                latexSymbol="t_{settle}"
                quantity={timing.settle}
                origin="derived"
                tagLabel={t('ui.flipFlops.settle')}
              />
              {timing.fastest && (
                <Readout
                  latexSymbol="f_{max}"
                  quantity={timing.fastest}
                  origin="derived"
                  tagLabel={t('ui.flipFlops.fastest')}
                />
              )}
              <p
                className={`text-sm ${toBaseValue(timing.settledFor) > 0 ? 'text-dim' : 'text-caution'}`}
              >
                {toBaseValue(timing.settledFor) > 0
                  ? t('ui.flipFlops.settledFor', { time: formatQuantityText(timing.settledFor) })
                  : t('ui.flipFlops.neverSettles')}
              </p>
              <p className="text-sm text-dim">{t(`ui.flipFlops.about.${circuit}`)}</p>
              <button type="button" className={choice(false)} onClick={zoomOnCarry}>
                {t('ui.flipFlops.zoom')}
              </button>
              <CalculatorLink
                href={calculatorHref(
                  'clock-timing',
                  [
                    ['n', timing.stages, COUNT],
                    ['tpd', options.stageDelay, SECOND],
                  ],
                  { variant: 'ripple' },
                )}
                label={t('ui.flipFlops.link')}
                note={t('ui.flipFlops.linkNote')}
              />
            </>
          ) : (
            !counter && (
              <>
                <CharacteristicTable kind={circuit} />
                <p className="text-sm text-dim">{t(`ui.flipFlops.about.${circuit}`)}</p>
              </>
            )
          )}
        </section>
      </div>

      <Transport simulation={simulation} speeds={SPEEDS} />
      <LogicAnalyser
        buffer={simulation.buffer}
        subscribe={simulation.subscribe}
        dt={model.dt}
        binding={binding}
        standalone
      />
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'flip-flops',
  title: { da: 'Flip-flops og tællere', en: 'Flip-flops and counters' },
  blurb: {
    da: 'SR-latch, D, T og JK, og en 4-bit ripple- mod en synkron tæller – med forsinkelsen, der skaber tal, tælleren aldrig talte.',
    en: 'SR latch, D, T and JK, and a 4-bit ripple counter against a synchronous one — with the delay that spells numbers the counter never counted.',
  },
  category: 'simulation',
  courses: ['02138'],
  keywords: {
    da: [
      'flip-flop',
      'latch',
      'sr',
      'jk',
      'tæller',
      'ripple',
      'synkron',
      'clock',
      'logikanalysator',
      'forsinkelse',
    ],
    en: [
      'flip-flop',
      'latch',
      'sr',
      'jk',
      'counter',
      'ripple',
      'synchronous',
      'clock',
      'logic analyser',
      'delay',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  // The 4-bit ripple counter on a 74HC74's 20 ns, clocked at 2 MHz.
  example: { circuit: 'ripple', f: '2M', tpd: '20n' },
  eSeries: 'E24',
  panel: FlipFlopsPanel,
};
