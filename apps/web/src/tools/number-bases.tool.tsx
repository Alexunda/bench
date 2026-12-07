import {
  addWords,
  type ArithmeticResult,
  formatWord,
  type Interpretation,
  MAX_WORD_BITS,
  MIN_WORD_BITS,
  negateWord,
  parseWord,
  type Radix,
  resizeWord,
  subtractWords,
  toggleBit,
  type Word,
  wordBits,
  type WordParseResult,
} from '@bench/core';
import { useId } from 'react';

import { useLocale } from '../i18n/locale.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * Number bases, two's complement and the flags an adder sets.
 *
 * The thing to see is that a word is bits and nothing else: 1001 1100 is 156 or −100 depending on
 * how you read it, and an addition that is right in one reading overflows in the other. So the
 * same bits are always shown both ways, the flags are shown with what each one means, and every
 * field — whichever base it is typed in — edits the one word underneath.
 *
 * Not a solver. A word is not a quantity (ADR 0022): it is BigInt bits with their own parser and
 * formatter in core's `digital/`, so the URL holds the text as typed and its base, and every other
 * view of it is derived from that.
 */

const WIDTHS = [4, 8, 12, 16, 24, 32, 64] as const;
const RADIXES: readonly Radix[] = [2, 16, 8, 10];
const OPERATIONS = ['add', 'subtract', 'negate'] as const;
type Operation = (typeof OPERATIONS)[number];

function readBits(raw: string | undefined, fallback: number): number {
  const bits = Number(raw);
  return Number.isInteger(bits) && bits >= MIN_WORD_BITS && bits <= MAX_WORD_BITS ? bits : fallback;
}

function readRadix(raw: string | undefined): Radix {
  const radix = Number(raw);
  return radix === 2 || radix === 8 || radix === 16 ? radix : 10;
}

function readInterpretation(raw: string | undefined): Interpretation {
  return raw === 'unsigned' ? 'unsigned' : 'signed';
}

function readOperation(raw: string | undefined): Operation {
  return OPERATIONS.find((one) => one === raw) ?? 'add';
}

function calculate(
  operation: Operation,
  a: Word,
  b: Word | undefined,
): ArithmeticResult | undefined {
  if (operation === 'negate') return negateWord(a);
  if (!b) return undefined;
  return operation === 'add' ? addWords(a, b) : subtractWords(a, b);
}

function WordField({
  radix,
  value,
  error,
  onChange,
}: {
  readonly radix: Radix;
  readonly value: string;
  readonly error: string | undefined;
  readonly onChange: (next: string) => void;
}) {
  const { t } = useLocale();
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-dim">
        {t(`ui.bases.radix.${radix}`)}
      </label>
      <input
        id={id}
        type="text"
        inputMode={radix === 10 ? 'numeric' : 'text'}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={value}
        aria-invalid={error !== undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => onChange(event.target.value)}
        className={`tnum w-full rounded-sm border bg-inset px-2 py-1.5 font-mono text-base text-ink ${
          error ? 'border-danger' : 'border-line'
        }`}
      />
      {error && (
        <p id={`${id}-error`} className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function BitGrid({
  word,
  interpretation,
  onToggle,
}: {
  readonly word: Word;
  readonly interpretation: Interpretation;
  readonly onToggle: (index: number) => void;
}) {
  const { t } = useLocale();
  const bits = wordBits(word);
  return (
    <div
      role="group"
      aria-label={t('ui.bases.bitsLabel')}
      className="grid grid-cols-8 gap-1 sm:grid-cols-16"
    >
      {bits.map((bit, position) => {
        const index = bits.length - 1 - position;
        const sign = interpretation === 'signed' && index === bits.length - 1;
        return (
          <button
            key={index}
            type="button"
            aria-pressed={bit === 1}
            aria-label={t('ui.bases.bit', { index: String(index), value: String(bit) })}
            onClick={() => onToggle(index)}
            className={`flex min-h-11 flex-col items-center justify-center rounded-sm border font-mono hover:border-signal ${
              bit === 1 ? 'border-signal/60 text-ink' : 'border-line text-dim'
            } ${
              // A nibble boundary, so long words read in fours like the binary field does.
              index % 4 === 0 && index !== 0 ? 'mr-1' : ''
            }`}
          >
            <span className="tnum text-base">{bit}</span>
            <span className={`text-[0.625rem] ${sign ? 'text-signal' : 'text-dim'}`}>
              {sign ? t('ui.bases.signBit') : index}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Flag({ name, on, explanation }: { name: string; on: boolean; explanation: string }) {
  return (
    <li className="flex items-baseline gap-2">
      <span
        className={`tnum inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border font-mono text-sm ${
          on ? 'border-signal/60 text-signal' : 'border-line text-dim'
        }`}
      >
        {name}
      </span>
      <span className="tnum font-mono text-sm text-ink">{on ? 1 : 0}</span>
      <span className="text-sm text-dim">{explanation}</span>
    </li>
  );
}

function NumberBasesPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const bits = readBits(params['bits'], 8);
  const interpretation = readInterpretation(params['sign']);
  const base = readRadix(params['base']);
  const text = params['text'] ?? '';
  const target = readBits(params['to'], 16);
  const operation = readOperation(params['op']);
  const bBase = readRadix(params['bbase']);
  const bText = params['b'] ?? '';

  const set = (patch: Readonly<Record<string, string>>) => onParamsChange({ ...params, ...patch });
  const message = (result: WordParseResult) =>
    result.ok ? undefined : t(result.error.messageKey, result.error.params);

  const parsed = parseWord(text, { bits, radix: base, interpretation });
  const word = parsed.ok ? parsed.word : undefined;
  const parsedB = parseWord(bText, { bits, radix: bBase, interpretation });
  const b = parsedB.ok ? parsedB.word : undefined;

  /** Every view of the word, written back in the base it was last typed in. */
  const setWord = (next: Word, patch: Readonly<Record<string, string>> = {}) =>
    set({ text: formatWord(next, base, interpretation), ...patch });

  const display = (radix: Radix): string =>
    radix === base ? text : word ? formatWord(word, radix, interpretation) : '';

  const resized = word ? resizeWord(word, target, interpretation) : undefined;
  const result = word ? calculate(operation, word, b) : undefined;
  const control = 'rounded-sm border border-line bg-inset px-2 py-1.5 text-sm text-ink';

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.bases.word')}
        </h2>
        <div className="flex flex-wrap items-end gap-3 text-xs text-dim">
          <label className="flex flex-col gap-1">
            {t('ui.bases.width')}
            <select
              value={bits}
              onChange={(event) => {
                const next = Number(event.target.value);
                if (!word) return set({ bits: String(next) });
                // A wider word is sign- or zero-extended and a narrower one truncated, so the
                // bits change the way hardware would change them.
                const kept = resizeWord(word, next, interpretation).word;
                return set({ bits: String(next), text: formatWord(kept, base, interpretation) });
              }}
              className={`tnum ${control}`}
            >
              {WIDTHS.map((width) => (
                <option key={width} value={width}>
                  {t('ui.bases.bits', { bits: String(width) })}
                </option>
              ))}
            </select>
          </label>
          <div role="group" aria-label={t('ui.bases.reading')} className="flex gap-1.5">
            {(['signed', 'unsigned'] as const).map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={interpretation === one}
                onClick={() => {
                  // The same bits, read the other way: only the decimal text changes.
                  if (!word) return set({ sign: one });
                  return set({ sign: one, text: formatWord(word, base, one) });
                }}
                className={`min-h-9 rounded-sm border px-3 py-1.5 text-sm hover:border-signal ${
                  interpretation === one ? 'border-signal/60 text-ink' : 'border-line text-dim'
                }`}
              >
                {t(`ui.bases.${one}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {RADIXES.map((radix) => (
            <WordField
              key={radix}
              radix={radix}
              value={display(radix)}
              error={radix === base ? message(parsed) : undefined}
              onChange={(next) => set({ base: String(radix), text: next })}
            />
          ))}
        </div>

        {word && (
          <>
            <BitGrid
              word={word}
              interpretation={interpretation}
              onToggle={(index) => setWord(toggleBit(word, index))}
            />
            <dl className="grid gap-2 sm:grid-cols-2">
              {(['unsigned', 'signed'] as const).map((one) => (
                <div
                  key={one}
                  className="flex items-baseline justify-between gap-3 rounded-sm bg-inset px-3 py-2"
                >
                  <dt className="text-xs text-dim">{t(`ui.bases.as.${one}`)}</dt>
                  <dd className="tnum font-mono text-xl text-ink">{formatWord(word, 10, one)}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-dim">
              {t(interpretation === 'signed' ? 'ui.bases.signedNote' : 'ui.bases.unsignedNote', {
                bits: String(bits - 1),
              })}
            </p>
          </>
        )}
      </section>

      {word && resized && (
        <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.bases.resize')}
          </h2>
          <label className="flex flex-col gap-1 text-xs text-dim">
            {t('ui.bases.resizeTo')}
            <select
              value={target}
              onChange={(event) => set({ to: event.target.value })}
              className={`tnum w-fit ${control}`}
            >
              {WIDTHS.map((width) => (
                <option key={width} value={width}>
                  {t('ui.bases.bits', { bits: String(width) })}
                </option>
              ))}
            </select>
          </label>
          <p className="tnum break-all font-mono text-base text-ink">
            {formatWord(resized.word, 2, interpretation)}
          </p>
          <p className={`text-sm ${resized.preserved ? 'text-dim' : 'text-caution'}`}>
            {t(
              target > bits
                ? interpretation === 'signed'
                  ? 'ui.bases.signExtended'
                  : 'ui.bases.zeroExtended'
                : target === bits
                  ? 'ui.bases.sameWidth'
                  : resized.preserved
                    ? 'ui.bases.truncatedKept'
                    : 'ui.bases.truncatedLost',
              {
                from: formatWord(word, 10, interpretation),
                to: formatWord(resized.word, 10, interpretation),
              },
            )}
          </p>
        </section>
      )}

      {word && (
        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.bases.arithmetic')}
          </h2>
          <div className="flex flex-wrap items-end gap-3">
            <div role="group" aria-label={t('ui.bases.operation')} className="flex gap-1.5">
              {OPERATIONS.map((one) => (
                <button
                  key={one}
                  type="button"
                  aria-pressed={operation === one}
                  onClick={() => set({ op: one })}
                  className={`min-h-9 rounded-sm border px-3 py-1.5 text-sm hover:border-signal ${
                    operation === one ? 'border-signal/60 text-ink' : 'border-line text-dim'
                  }`}
                >
                  {t(`ui.bases.op.${one}`)}
                </button>
              ))}
            </div>
          </div>

          {operation !== 'negate' && (
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <WordField
                radix={bBase}
                value={bText}
                error={message(parsedB)}
                onChange={(next) => set({ b: next })}
              />
              <label className="flex flex-col gap-1 text-xs text-dim">
                {t('ui.bases.base')}
                <select
                  value={bBase}
                  onChange={(event) => {
                    const radix = Number(event.target.value) as Radix;
                    set({
                      bbase: String(radix),
                      ...(b ? { b: formatWord(b, radix, interpretation) } : {}),
                    });
                  }}
                  className={control}
                >
                  {RADIXES.map((radix) => (
                    <option key={radix} value={radix}>
                      {t(`ui.bases.radix.${radix}`)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {result && (
            <>
              <div className="tnum overflow-x-auto rounded-sm bg-inset px-3 py-2 font-mono text-sm text-ink">
                <table className="ml-auto border-separate border-spacing-x-2 text-right">
                  <tbody>
                    {operation !== 'negate' && (
                      <tr>
                        <td />
                        <td className="whitespace-nowrap">{formatWord(word, 2)}</td>
                        <td className="text-dim">{formatWord(word, 10, interpretation)}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="text-dim">{operation === 'add' ? '+' : '−'}</td>
                      <td className="whitespace-nowrap">
                        {formatWord(operation === 'negate' ? word : (b ?? word), 2)}
                      </td>
                      <td className="text-dim">
                        {formatWord(
                          operation === 'negate' ? word : (b ?? word),
                          10,
                          interpretation,
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-dim">=</td>
                      <td className="whitespace-nowrap border-t border-line pt-1">
                        {formatWord(result.word, 2)}
                      </td>
                      <td className="border-t border-line pt-1">
                        {formatWord(result.word, 10, interpretation)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <ul className="flex flex-col gap-2">
                <Flag name="N" on={result.flags.N} explanation={t('ui.bases.flag.N')} />
                <Flag name="Z" on={result.flags.Z} explanation={t('ui.bases.flag.Z')} />
                <Flag
                  name="C"
                  on={result.flags.C}
                  explanation={t(operation === 'add' ? 'ui.bases.flag.C' : 'ui.bases.flag.Cborrow')}
                />
                <Flag name="V" on={result.flags.V} explanation={t('ui.bases.flag.V')} />
              </ul>
              <p className="text-sm text-dim">
                {t(
                  interpretation === 'signed'
                    ? result.flags.V
                      ? 'ui.bases.verdict.signedWrong'
                      : 'ui.bases.verdict.signedRight'
                    : result.flags.C === (operation === 'add')
                      ? 'ui.bases.verdict.unsignedWrong'
                      : 'ui.bases.verdict.unsignedRight',
                )}
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'number-bases',
  title: { da: 'Talsystemer og to’s komplement', en: 'Number bases and two’s complement' },
  blurb: {
    da: 'Binært, hex, oktalt og decimalt på samme ord – med og uden fortegn, fortegnsudvidelse og flagene N, Z, C og V.',
    en: 'Binary, hex, octal and decimal on one word — signed and unsigned, sign extension, and the N, Z, C and V flags.',
  },
  category: 'digital',
  courses: ['02138'],
  keywords: {
    da: [
      'binær',
      'hex',
      'hexadecimal',
      'oktal',
      'to’s komplement',
      'fortegn',
      'overflow',
      'flag',
      'mente',
    ],
    en: [
      'binary',
      'hex',
      'hexadecimal',
      'octal',
      'two’s complement',
      'signed',
      'overflow',
      'flags',
      'carry',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  // −100 in eight bits: 1001 1100, which unsigned is 156. Added to itself it overflows both ways.
  example: {
    bits: '8',
    sign: 'signed',
    base: '10',
    text: '-100',
    to: '16',
    op: 'add',
    bbase: '10',
    b: '-100',
  },
  eSeries: 'E24',
  panel: NumberBasesPanel,
};
