import {
  type BandColour,
  bandColour,
  type BandCount,
  DIGIT_COLOURS,
  decodeBands,
  encodeResistance,
  formatQuantityText,
  MULTIPLIER_COLOURS,
  OHM,
  parseQuantity,
  quantity,
  TOLERANCE_COLOURS,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * The colour code, both directions.
 *
 * Not a solver: there is no unknown to find and nothing to rearrange, only a lookup and a
 * picture. Trap 8's cousin — a value without the stripes is only half the answer when you are
 * standing at a parts drawer.
 *
 * The stripes are the one place in Bench where a colour IS the data, which is exactly why the
 * rest of the interface is achromatic (ADR 0010).
 */

const DEFAULT_BANDS: readonly BandColour[] = ['yellow', 'violet', 'red', 'gold'];

function readBands(raw: string | undefined): readonly BandColour[] {
  if (!raw) return DEFAULT_BANDS;
  const parts = raw.split(',') as BandColour[];
  return parts.length === 4 || parts.length === 5 ? parts : DEFAULT_BANDS;
}

function ResistorDiagram({ bands }: { readonly bands: readonly BandColour[] }) {
  const stripeCount = bands.length - 1;

  return (
    <svg viewBox="0 0 260 72" className="h-auto w-full max-w-md" role="img" aria-hidden="true">
      <line x1="0" y1="36" x2="260" y2="36" stroke="var(--color-dim)" strokeWidth="3" />
      <rect
        x="52"
        y="12"
        width="156"
        height="48"
        rx="16"
        fill="var(--color-inset)"
        stroke="var(--color-line)"
        strokeWidth="1.5"
      />
      {bands.map((band, index) => {
        const spec = bandColour(band);
        const x = index < stripeCount ? 68 + index * 24 : 186;
        if (spec.hex === 'transparent') return null;
        return (
          <rect
            key={index}
            x={x}
            y="12"
            width="13"
            height="48"
            fill={spec.hex}
            stroke="var(--color-line)"
            strokeWidth="0.5"
          />
        );
      })}
    </svg>
  );
}

function BandSelect({
  value,
  options,
  label,
  onChange,
}: {
  readonly value: BandColour;
  readonly options: readonly { readonly id: BandColour }[];
  readonly label: string;
  readonly onChange: (next: BandColour) => void;
}) {
  const { t } = useLocale();

  return (
    <label className="flex flex-col gap-1 text-xs text-dim">
      <span>{label}</span>
      <select
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value as BandColour)}
        className="rounded-sm border border-line bg-inset px-2 py-1.5 text-sm text-ink"
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {t(`colour.${option.id}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

function ColourCodePanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const bands = readBands(params['bands']);
  const decoded = decodeBands(bands);

  const setBands = (next: readonly BandColour[]) =>
    onParamsChange({ ...params, bands: next.join(',') });

  const setBandCount = (count: BandCount) => {
    if (count === bands.length) return;
    const digits = bands.slice(0, bands.length - 2);
    const tail = bands.slice(bands.length - 2);
    const nextDigits =
      count === 5 ? [...digits, 'black' as BandColour] : digits.slice(0, digits.length - 1);
    setBands([...nextDigits, ...tail]);
  };

  // The other direction: a value the user has, turned into the stripes to look for.
  const target = params['target'] ?? '';
  const setTarget = (next: string) => {
    const parsed = parseQuantity(next, { defaultUnit: OHM, expectedUnit: OHM });
    const updated: Record<string, string> = { ...params, target: next };

    if (parsed.ok && decoded) {
      const encoded = encodeResistance(
        parsed.quantity.value,
        decoded.tolerancePercent,
        bands.length as BandCount,
      );
      if (encoded) updated['bands'] = encoded.join(',');
    }
    onParamsChange(updated);
  };

  const digitCount = bands.length - 2;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-sm border border-line bg-panel p-4">
        <ResistorDiagram bands={bands} />

        <div className="flex flex-col gap-2">
          {decoded ? (
            <>
              <p className="tnum text-3xl text-ink">
                {formatQuantityText(quantity(decoded.resistance, OHM))}
                <span className="ml-3 text-xl text-dim">±{decoded.tolerancePercent}%</span>
              </p>
              <p className="font-mono text-xs text-dim">
                {t('ui.colourCode.spread', {
                  minimum: formatQuantityText(quantity(decoded.minimum, OHM)),
                  maximum: formatQuantityText(quantity(decoded.maximum, OHM)),
                })}
              </p>
            </>
          ) : (
            <p className="text-sm text-danger">{t('ui.colourCode.invalid')}</p>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <div className="flex items-center gap-3">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.colourCode.bands')}
          </h2>
          <div className="flex gap-1.5">
            {([4, 5] as const).map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setBandCount(count)}
                aria-pressed={bands.length === count}
                className={`rounded-sm border px-2.5 py-1 text-xs ${
                  bands.length === count
                    ? 'border-signal text-ink'
                    : 'border-line text-dim hover:text-ink'
                }`}
              >
                {t('ui.colourCode.bandCount', { count })}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {bands.map((band, index) => {
            const isDigit = index < digitCount;
            const isMultiplier = index === digitCount;
            const options = isDigit
              ? DIGIT_COLOURS
              : isMultiplier
                ? MULTIPLIER_COLOURS
                : TOLERANCE_COLOURS;
            const label = isDigit
              ? t('ui.colourCode.digit', { position: index + 1 })
              : isMultiplier
                ? t('ui.colourCode.multiplier')
                : t('ui.colourCode.tolerance');

            return (
              <BandSelect
                key={index}
                value={band}
                options={options}
                label={label}
                onChange={(next) =>
                  setBands(bands.map((current, position) => (position === index ? next : current)))
                }
              />
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-sm border border-line bg-panel p-4">
        <label htmlFor="colour-target" className="text-xs text-dim">
          {t('ui.colourCode.fromValue')}
        </label>
        <input
          id="colour-target"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={target}
          placeholder="4k7"
          onChange={(event) => setTarget(event.target.value)}
          className="tnum w-full max-w-xs rounded-sm border border-line bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 focus:border-signal"
        />
        <p className="text-xs text-dim">{t('ui.colourCode.fromValueHint')}</p>
      </section>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'colour-code',
  title: { da: 'Farvekode', en: 'Resistor colour code' },
  blurb: {
    da: 'Begge veje: fra ringe til værdi, og fra værdi til ringe.',
    en: 'Both directions: bands to value, and value to bands.',
  },
  category: 'network',
  courses: ['34600'],
  keywords: {
    da: ['farvekode', 'ringe', 'bånd', 'modstand', 'aflæs', 'guld', 'sølv'],
    en: ['colour code', 'color code', 'bands', 'stripes', 'resistor', 'gold', 'silver'],
  },
  relations: [],
  rules: [],
  variables: [],
  // 4k7 ±5%: yellow, violet, red, gold.
  example: { bands: 'yellow,violet,red,gold' },
  eSeries: 'E24',
  panel: ColourCodePanel,
};
