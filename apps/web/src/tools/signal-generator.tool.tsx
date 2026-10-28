import {
  createSineGenerator,
  DEFAULT_SAMPLES_PER_PERIOD,
  toBaseValue,
  HERTZ,
  parseQuantity,
  quantity,
  VOLT,
  type Quantity,
} from '@bench/core';
import { useMemo } from 'react';

import { CalculatorLink } from '../components/CalculatorLink.js';
import { LogicAnalyser } from '../components/LogicAnalyser.js';
import { Multimeter } from '../components/Multimeter.js';
import { Scope } from '../components/Scope.js';
import { Transport } from '../components/Transport.js';
import { useLocale } from '../i18n/locale.js';
import { HORIZONTAL_DIVISIONS } from '../sim/geometry.js';
import { calculatorHref } from '../sim/links.js';
import { wholePeriods } from '../sim/params.js';
import type { ScopeDefaults } from '../sim/scope-settings.js';
import { useSimulation } from '../sim/useSimulation.js';
import { type ToolManifest, type ToolPanelProps, VARIANT_KEY } from './types.js';

/**
 * The signal generator: one sine into a scope, a multimeter and a comparator.
 *
 * This is the phase's proof gate rather than one of the three simulators. The brief asks
 * for the kernel and the oscilloscope to be proven with a single sine generator before any
 * simulator is built, and a sine is the right instrument to prove them with: its RMS, mean,
 * peak-to-peak and frequency are all known exactly from a textbook, so a wrong reading is
 * obviously wrong rather than plausibly wrong.
 *
 * It also earns its place as a tool. Peak, peak-to-peak and RMS are a first-year exam
 * question, and the fastest way to stop confusing them is to watch all three at once while
 * moving the amplitude.
 */

/** Ten divisions of screen showing about four periods reads as a waveform, not a blur. */
const PERIODS_ON_SCREEN = 4;

/** Two seconds of the fastest signal the tool offers, at 64 samples a period. */
const BUFFER_CAPACITY = 1 << 15;

const DEFAULTS = {
  amplitude: quantity(5, VOLT),
  frequency: quantity(50, HERTZ),
  offset: quantity(0, VOLT),
  noise: quantity(0, VOLT),
  threshold: quantity(0, VOLT),
} as const;

function parseOr(raw: string | undefined, fallback: Quantity, unit = fallback.unit): Quantity {
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = parseQuantity(raw, { defaultUnit: unit, expectedUnit: unit });
  return parsed.ok ? parsed.quantity : fallback;
}

/**
 * The generator, or the default one if the settings do not describe a generator.
 *
 * `createSineGenerator` throws on a frequency of zero and on an amplitude and an offset in
 * different dimensions — both of which are two keystrokes away in a text field. A half-typed
 * value is not an error worth taking the page down for, so it falls back and the user sees
 * the last good waveform rather than a white screen.
 */
function safeGenerator(settings: {
  readonly amplitude: Quantity;
  readonly frequency: Quantity;
  readonly offset: Quantity;
  readonly noise: Quantity;
  readonly threshold: Quantity;
}) {
  try {
    return createSineGenerator({
      amplitude: settings.amplitude,
      frequency: settings.frequency,
      offset: settings.offset,
      noise: settings.noise,
      comparator: settings.threshold,
    });
  } catch {
    return createSineGenerator({ ...DEFAULTS, comparator: DEFAULTS.threshold });
  }
}

function SignalGeneratorPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();

  // Keyed on the raw strings rather than on the parsed quantities: parsing produces a new
  // object every render, and a model rebuilt every render would restart the run every render.
  const rawAmplitude = params['amplitude'];
  const rawFrequency = params['frequency'];
  const rawOffset = params['offset'];
  const rawNoise = params['noise'];
  const rawThreshold = params['threshold'];
  const seed = Number(params['seed'] ?? 1) || 0;

  // A new model is a new run. That is the honest behaviour: turning the frequency knob on a
  // generator restarts the waveform, it does not splice a new one onto the old.
  const model = useMemo(
    () =>
      safeGenerator({
        amplitude: parseOr(rawAmplitude, DEFAULTS.amplitude),
        frequency: parseOr(rawFrequency, DEFAULTS.frequency, HERTZ),
        offset: parseOr(rawOffset, DEFAULTS.offset),
        noise: parseOr(rawNoise, DEFAULTS.noise),
        threshold: parseOr(rawThreshold, DEFAULTS.threshold),
      }),
    [rawAmplitude, rawFrequency, rawOffset, rawNoise, rawThreshold],
  );

  const simulation = useSimulation({ model, capacity: BUFFER_CAPACITY, seed });

  // Read back off the model, so the timebase follows the generator that is actually running
  // rather than the text in the field — which matters when a half-typed value made it fall
  // back. The tool never overrides `dt`, so a period is exactly the default sample count.
  const period = model.dt * DEFAULT_SAMPLES_PER_PERIOD;

  // Triggered on the sine's own midpoint, so it stands still the moment the page opens.
  const scopeDefaults: ScopeDefaults = {
    timePerDivision: (PERIODS_ON_SCREEN * period) / HORIZONTAL_DIVISIONS,
    trigger: {
      channel: 0,
      slope: 'rising',
      level: toBaseValue(parseOr(rawOffset, DEFAULTS.offset)),
      mode: 'auto',
    },
  };
  const binding = { params, onParamsChange, defaults: scopeDefaults };

  // The same sine in the waveform calculator, so the meter's true RMS has a number to match.
  const rmsLink = calculatorHref(
    'waveform',
    [['Vp', parseOr(rawAmplitude, DEFAULTS.amplitude), VOLT]],
    { [VARIANT_KEY]: 'sine' },
  );

  const set = (key: string) => (event: { target: { value: string } }) =>
    onParamsChange({ ...params, [key]: event.target.value });

  const field = (key: string, labelKey: string, placeholder: string) => (
    <label className="flex flex-col gap-1 text-xs text-dim" htmlFor={`sig-${key}`}>
      {t(labelKey)}
      <input
        id={`sig-${key}`}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={params[key] ?? ''}
        placeholder={placeholder}
        onChange={set(key)}
        className="tnum w-full rounded-sm border border-line bg-inset px-3 py-2 text-lg text-ink placeholder:text-dim/60 focus:border-signal"
      />
    </label>
  );

  return (
    <div className="flex flex-col gap-6">
      <Transport simulation={simulation} />

      <Scope
        buffer={simulation.buffer}
        subscribe={simulation.subscribe}
        dt={model.dt}
        binding={binding}
      />

      <LogicAnalyser
        buffer={simulation.buffer}
        subscribe={simulation.subscribe}
        dt={model.dt}
        binding={binding}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.sim.generator')}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {field('amplitude', 'ui.sim.amplitude', '5V')}
            {field('frequency', 'ui.sim.frequency', '50')}
            {field('offset', 'ui.sim.offset', '0V')}
            {field('noise', 'ui.sim.noise', '0V')}
            {field('threshold', 'ui.sim.threshold', '0V')}
            {field('seed', 'ui.sim.seed', '1')}
          </div>
          <p className="text-xs text-dim">{t('ui.sim.seedHint')}</p>
          <CalculatorLink
            href={rmsLink}
            label={t('ui.sim.rmsLink')}
            note={t('ui.sim.rmsLinkNote')}
          />
        </section>

        {/* The readout key updates only as often as the readout tick, not every frame. */}
        <Multimeter
          buffer={simulation.buffer}
          channel={0}
          span={10 * period}
          window={wholePeriods(simulation.buffer, model.dt, period, 10)}
        />
      </div>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'signal-generator',
  title: { da: 'Signalgenerator', en: 'Signal generator' },
  blurb: {
    da: 'En sinus på skop og multimeter — hvor top, top-til-top og RMS er tre forskellige tal.',
    en: 'One sine on a scope and a meter — where peak, peak-to-peak and RMS are three different numbers.',
  },
  category: 'simulation',
  courses: ['34600'],
  keywords: {
    da: ['sinus', 'skop', 'oscilloskop', 'rms', 'multimeter', 'frekvens', 'komparator', 'støj'],
    en: ['sine', 'scope', 'oscilloscope', 'rms', 'multimeter', 'frequency', 'comparator', 'noise'],
  },
  relations: [],
  rules: [],
  variables: [],
  // Mains frequency at a bench-supply amplitude, with the comparator on the zero crossing.
  example: {
    amplitude: '5V',
    frequency: '50',
    offset: '0V',
    noise: '0V',
    threshold: '0V',
    seed: '1',
  },
  eSeries: 'E24',
  panel: SignalGeneratorPanel,
};
