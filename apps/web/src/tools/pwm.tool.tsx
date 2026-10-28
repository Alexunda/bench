import {
  AMPERE,
  analyseLedPwm,
  analyseMotorPwm,
  analyseRcFilter,
  convert,
  createPwmModel,
  evaluateRules,
  FARAD,
  formatQuantityText,
  HERTZ,
  maximum,
  mean,
  minimum,
  OHM,
  peakToPeak,
  PERCENT,
  type PwmLoad,
  type PwmLoadKind,
  type PwmModel,
  type PwmOptions,
  pwmFilterContext,
  pwmFilterRule,
  quantity,
  quantizeDuty,
  SMALL_DC_MOTOR,
  toBaseValue,
  VOLT,
} from '@bench/core';
import { useEffect, useMemo, useRef } from 'react';

import { CalculatorLink } from '../components/CalculatorLink.js';
import { LedGlyph } from '../components/LedGlyph.js';
import { Multimeter } from '../components/Multimeter.js';
import { NumericField } from '../components/NumericField.js';
import { Readout } from '../components/Readout.js';
import { Scope } from '../components/Scope.js';
import { Transport } from '../components/Transport.js';
import { WarningBanner } from '../components/WarningBanner.js';
import { useLocale } from '../i18n/locale.js';
import type { Locale } from '../i18n/types.js';
import { calculatorHref } from '../sim/links.js';
import { midway, quantityParam, wholePeriods } from '../sim/params.js';
import { patchParams, SCOPE_KEYS, scaleKey, type ScopeDefaults } from '../sim/scope-settings.js';
import { useSimulation } from '../sim/useSimulation.js';
import { LED_PRESETS, ledPreset } from './presets/led.js';
import { type ToolManifest, type ToolPanelProps, VARIANT_KEY } from './types.js';

/**
 * The PWM demo: one switch, three loads, and the three things PWM is really for.
 *
 * - Dim an LED — and discover that 10% duty does not look 10% bright. Two LEDs side by side,
 *   one lit to the CIE L* the eye perceives and one to the duty cycle a linear model predicts.
 * - Drive a motor — whose speed tracks duty only while its current never reaches zero, which
 *   depends on the load and the frequency more than most first attempts expect.
 * - Make a voltage with an RC filter — whose ripple is the ratio of its corner to the PWM
 *   frequency, measured on the scope beside the closed form that predicts it.
 *
 * Duty, supply and component values change the running model in place, so dragging the duty
 * slider shows the filter settle to its new level rather than restarting from zero.
 */

const LOADS: readonly PwmLoadKind[] = ['led', 'motor', 'rc'];

/** 131 072 samples: two seconds of a 1 kHz RC filter, enough to watch it settle. */
const CAPACITY = 1 << 17;

/** Measured readings are taken over this many whole periods, where means are exact. */
const MEASURE_PERIODS = 10;

const FALLBACK = {
  frequency: quantity(1000, HERTZ),
  duty: quantity(25, PERCENT),
  supply: quantity(5, VOLT),
  forwardVoltage: quantity(1.8, VOLT),
  seriesResistance: quantity(220, OHM),
  maximumCurrent: quantity(20e-3, AMPERE),
  resistance: quantity(10e3, OHM),
  capacitance: quantity(1e-6, FARAD),
  loadTorque: quantity(20, PERCENT),
};

function kindOf(raw: string | undefined): PwmLoadKind {
  return LOADS.find((kind) => kind === raw) ?? 'led';
}

function optionsFrom(params: Readonly<Record<string, string>>): PwmOptions {
  const kind = kindOf(params['load']);
  const load: PwmLoad =
    kind === 'led'
      ? {
          kind,
          forwardVoltage: quantityParam(params, 'vf', VOLT, FALLBACK.forwardVoltage),
          seriesResistance: quantityParam(params, 'rs', OHM, FALLBACK.seriesResistance),
        }
      : kind === 'rc'
        ? {
            kind,
            resistance: quantityParam(params, 'r', OHM, FALLBACK.resistance),
            capacitance: quantityParam(params, 'c', FARAD, FALLBACK.capacitance),
          }
        : {
            kind,
            resistance: SMALL_DC_MOTOR.resistance,
            inductance: SMALL_DC_MOTOR.inductance,
            loadTorque: quantityParam(params, 'torque', PERCENT, FALLBACK.loadTorque),
          };
  return {
    frequency: quantityParam(params, 'f', HERTZ, FALLBACK.frequency),
    duty: quantityParam(params, 'duty', PERCENT, FALLBACK.duty),
    supply: quantityParam(params, 'vs', VOLT, FALLBACK.supply),
    load,
  };
}

function valid(options: PwmOptions): boolean {
  try {
    createPwmModel(options);
    return true;
  } catch {
    return false;
  }
}

/** The fallback configuration for a kind, for when the typed one does not describe a circuit. */
function fallbackFor(kind: PwmLoadKind): PwmOptions {
  return optionsFrom({ load: kind });
}

/**
 * The model for a load and a frequency — the two things that fix its channels and its timestep.
 * Everything else reaches a running model through `configure`, so it is taken from `current`
 * only as a starting point.
 */
function buildModel(
  kind: PwmLoadKind,
  frequencyText: string | undefined,
  current: PwmOptions,
): PwmModel {
  const start = current.load.kind === kind ? current : fallbackFor(kind);
  const frequency = quantityParam({ f: frequencyText ?? '' }, 'f', HERTZ, FALLBACK.frequency);
  try {
    return createPwmModel({ ...start, frequency });
  } catch {
    return createPwmModel(fallbackFor(kind));
  }
}

function PwmPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t, locale } = useLocale();
  const set = (key: string) => (next: string) => onParamsChange({ ...params, [key]: next });

  const kind = kindOf(params['load']);
  const { f, duty: dutyText, vs, vf, rs, r, c, torque } = params;
  const requested = useMemo(
    () =>
      optionsFrom({ load: kind, f, duty: dutyText, vs, vf, rs, r, c, torque } as Record<
        string,
        string
      >),
    [kind, f, dutyText, vs, vf, rs, r, c, torque],
  );
  const usable = useMemo(() => valid(requested), [requested]);
  const options = useMemo(
    () => (usable ? requested : fallbackFor(kind)),
    [usable, requested, kind],
  );

  // Rebuilt only when the load or the frequency changes. A duty cycle dragged across the
  // slider reaches the running model through `configure`, so the filter settles to the new
  // level instead of restarting from zero.
  const latest = useRef(options);
  latest.current = options;
  const model = useMemo(() => buildModel(kind, f, latest.current), [kind, f]);

  useEffect(() => {
    if (options.load.kind === model.loadKind) model.configure(options);
  }, [model, options]);

  const simulation = useSimulation({ model, capacity: CAPACITY, seed: 1 });

  const period = 1 / toBaseValue(options.frequency);
  const timer = quantizeDuty(options.duty);
  const preset = ledPreset(params['led']);
  const maximumCurrent = quantityParam(params, 'ifmax', AMPERE, FALLBACK.maximumCurrent);

  const scopeDefaults: ScopeDefaults =
    kind === 'rc'
      ? { timePerDivision: 2 * period }
      : {
          timePerDivision: (kind === 'motor' ? 0.4 : 0.2) * period,
          trigger: {
            channel: 0,
            slope: 'rising',
            level: midway(quantity(0, VOLT), options.supply),
            mode: 'auto',
          },
        };

  const window = wholePeriods(simulation.buffer, model.dt, period, MEASURE_PERIODS);
  const measure = <T,>(read: (from: number, to: number) => T): T | undefined =>
    window ? read(window.from, window.to) : undefined;

  const switchLoad = (next: PwmLoadKind) => {
    // A new load has new channels, so channel-specific scope settings stop meaning anything.
    const cleared: Record<string, string | undefined> = {
      load: next,
      [SCOPE_KEYS.timePerDivision]: undefined,
      [SCOPE_KEYS.triggerChannel]: undefined,
      [SCOPE_KEYS.triggerLevel]: undefined,
      [SCOPE_KEYS.triggerSlope]: undefined,
      [SCOPE_KEYS.triggerMode]: undefined,
    };
    for (let channel = 0; channel < 4; channel += 1) cleared[scaleKey(channel)] = undefined;
    onParamsChange(patchParams(params, cleared));
  };

  const dutySlider = convert(options.duty, PERCENT).value;
  const dutyLive = timer.count > 0 && timer.count < 256;

  return (
    <div className="flex flex-col gap-6" data-readout={simulation.readoutTick}>
      {!usable && <p className="text-sm text-caution">{t('ui.sim.fallback')}</p>}

      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <div role="group" aria-label={t('ui.pwm.load')} className="flex flex-wrap gap-1.5">
          {LOADS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              aria-pressed={candidate === kind}
              onClick={() => switchLoad(candidate)}
              className={`rounded-sm border px-3 py-1.5 text-sm hover:border-signal ${
                candidate === kind ? 'border-signal/60 text-ink' : 'border-line text-dim'
              }`}
            >
              {t(`ui.pwm.load.${candidate}`)}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <NumericField
            latexSymbol="f"
            label={t('ui.pwm.frequency')}
            unit={HERTZ}
            value={params['f'] ?? ''}
            onChange={set('f')}
            derived={undefined}
          />
          <NumericField
            latexSymbol="V_s"
            label={t('ui.pwm.supply')}
            unit={VOLT}
            value={params['vs'] ?? ''}
            onChange={set('vs')}
            derived={undefined}
          />
          <NumericField
            latexSymbol="D"
            label={t('ui.pwm.duty')}
            unit={PERCENT}
            value={params['duty'] ?? ''}
            onChange={set('duty')}
            derived={undefined}
          />
        </div>

        <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="pwm-duty-slider">
          {t('ui.pwm.dutySlider')}
          <input
            id="pwm-duty-slider"
            type="range"
            min={0}
            max={100}
            step={0.1}
            value={dutySlider}
            onChange={(event) => set('duty')(event.target.value)}
            className="accent-[var(--color-signal)]"
          />
        </label>
        <p className="font-mono text-xs text-dim">
          {t('ui.pwm.timer', {
            count: timer.count,
            duty: formatQuantityText(convert(timer.duty, PERCENT)),
          })}
        </p>
      </section>

      {kind === 'led' && options.load.kind === 'led' && (
        <LedSection
          options={options}
          load={options.load}
          maximumCurrent={maximumCurrent}
          preset={preset}
          measuredAverage={measure((from, to) => mean(simulation.buffer, 1, from, to))}
          params={params}
          onParamsChange={onParamsChange}
          locale={locale}
        />
      )}

      {kind === 'rc' && options.load.kind === 'rc' && (
        <RcSection
          options={options}
          load={options.load}
          measuredRipple={measure((from, to) => peakToPeak(simulation.buffer, 1, from, to + 1))}
          measuredAverage={measure((from, to) => mean(simulation.buffer, 1, from, to))}
          params={params}
          onParamsChange={onParamsChange}
        />
      )}

      {kind === 'motor' && options.load.kind === 'motor' && (
        <MotorSection
          options={options}
          load={options.load}
          measuredSpeed={measure((from, to) => mean(simulation.buffer, 2, from, to))}
          lowestCurrent={measure((from, to) => minimum(simulation.buffer, 1, from, to + 1))}
          peakCurrent={measure((from, to) => maximum(simulation.buffer, 1, from, to + 1))}
          dutyLive={dutyLive}
          params={params}
          onParamsChange={onParamsChange}
        />
      )}

      <Transport simulation={simulation} />
      <Scope
        buffer={simulation.buffer}
        subscribe={simulation.subscribe}
        dt={model.dt}
        binding={{ params, onParamsChange, defaults: scopeDefaults }}
      />
      <Multimeter
        buffer={simulation.buffer}
        channel={1}
        rows={['mean', 'rms', 'peakToPeak', 'minimum', 'maximum']}
        span={MEASURE_PERIODS * period}
        window={window}
      />
    </div>
  );
}

function Section({
  title,
  children,
}: {
  readonly title: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">{title}</h2>
      {children}
    </section>
  );
}

function LedSection({
  options,
  load,
  maximumCurrent,
  preset,
  measuredAverage,
  params,
  onParamsChange,
  locale,
}: {
  readonly options: PwmOptions;
  readonly load: Extract<PwmLoad, { kind: 'led' }>;
  readonly maximumCurrent: ReturnType<typeof quantity>;
  readonly preset: ReturnType<typeof ledPreset>;
  readonly measuredAverage: ReturnType<typeof mean>;
  readonly locale: Locale;
} & ToolPanelProps) {
  const { t } = useLocale();
  const set = (key: string) => (next: string) => onParamsChange({ ...params, [key]: next });
  const analysis = analyseLedPwm({
    duty: options.duty,
    supply: options.supply,
    forwardVoltage: load.forwardVoltage,
    seriesResistance: load.seriesResistance,
    maximumCurrent,
  });
  const link = calculatorHref('led-resistor', [
    ['Vs', options.supply, VOLT],
    ['Vf', load.forwardVoltage, VOLT],
    ['Rs', load.seriesResistance, OHM],
    ['IfMax', maximumCurrent, AMPERE],
  ]);

  return (
    <Section title={t('ui.pwm.load.led')}>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex gap-4">
          <LedGlyph
            brightness={analysis.perceivedBrightness}
            preset={preset}
            label={t('ui.pwm.perceived')}
          />
          <LedGlyph
            brightness={analysis.linearBrightness}
            preset={preset}
            label={t('ui.pwm.linear')}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Readout
            latexSymbol="L^*"
            quantity={analysis.perceivedBrightness}
            origin="derived"
            tagLabel={t('ui.pwm.perceived')}
          />
          <Readout
            latexSymbol="D"
            quantity={analysis.linearBrightness}
            origin="derived"
            tagLabel={t('ui.pwm.linear')}
          />
          <Readout
            latexSymbol="\overline{V}"
            quantity={analysis.averageVoltage}
            origin="derived"
            tagLabel={t('ui.pwm.averageVoltage')}
          />
          <Readout
            latexSymbol="I_{on}"
            quantity={analysis.onCurrent}
            origin="derived"
            tagLabel={t('ui.pwm.onCurrent')}
          />
          <Readout
            latexSymbol="\overline{I}"
            quantity={analysis.averageCurrent}
            origin="derived"
            tagLabel={t('ui.pwm.averageCurrent')}
          />
          <Readout
            latexSymbol="\overline{I}"
            quantity={measuredAverage}
            origin={measuredAverage ? 'derived' : 'empty'}
            tagLabel={t('ui.pwm.measured')}
          />
        </div>
      </div>
      <p className="text-sm text-dim">{t('ui.pwm.brightnessExplain')}</p>
      {toBaseValue(options.frequency) < 100 && (
        <p className="text-sm text-caution">{t('ui.pwm.flicker')}</p>
      )}
      {!analysis.conducts && <p className="text-sm text-caution">{t('ui.gpio.noConduction')}</p>}
      <WarningBanner warnings={analysis.warnings} />

      <div className="flex flex-wrap gap-1.5">
        {LED_PRESETS.map((candidate) => (
          <button
            key={candidate.id}
            type="button"
            aria-pressed={candidate.id === preset.id}
            onClick={() =>
              onParamsChange({
                ...params,
                led: candidate.id,
                vf: candidate.values['Vf'] ?? '',
                ifmax: candidate.values['IfMax'] ?? '',
              })
            }
            className={`rounded-sm border px-2.5 py-1 text-xs hover:border-signal hover:text-ink ${
              candidate.id === preset.id ? 'border-signal/60 text-ink' : 'border-line text-dim'
            }`}
          >
            {candidate.label[locale]}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <NumericField
          latexSymbol="V_f"
          label={t('ui.gpio.forwardVoltage')}
          unit={VOLT}
          value={params['vf'] ?? ''}
          onChange={set('vf')}
          derived={undefined}
        />
        <NumericField
          latexSymbol="R_s"
          label={t('ui.gpio.seriesResistor')}
          unit={OHM}
          value={params['rs'] ?? ''}
          onChange={set('rs')}
          derived={undefined}
        />
        <NumericField
          latexSymbol="I_{f(max)}"
          label={t('ui.gpio.maximumCurrent')}
          unit={AMPERE}
          value={params['ifmax'] ?? ''}
          onChange={set('ifmax')}
          derived={undefined}
        />
      </div>
      <CalculatorLink href={link} label={t('ui.pwm.ledLink')} note={t('ui.pwm.ledLinkNote')} />
    </Section>
  );
}

function RcSection({
  options,
  load,
  measuredRipple,
  measuredAverage,
  params,
  onParamsChange,
}: {
  readonly options: PwmOptions;
  readonly load: Extract<PwmLoad, { kind: 'rc' }>;
  readonly measuredRipple: ReturnType<typeof peakToPeak>;
  readonly measuredAverage: ReturnType<typeof mean>;
} & ToolPanelProps) {
  const { t } = useLocale();
  const set = (key: string) => (next: string) => onParamsChange({ ...params, [key]: next });
  const analysis = analyseRcFilter({
    frequency: options.frequency,
    duty: options.duty,
    supply: options.supply,
    resistance: load.resistance,
    capacitance: load.capacitance,
  });
  const warnings = evaluateRules([pwmFilterRule], pwmFilterContext(analysis, options.supply));
  // The filter calculator at the PWM frequency: its |H| there is how much of the fundamental —
  // the biggest part of the ripple — gets through.
  const link = calculatorHref(
    'filter',
    [
      ['R', load.resistance, OHM],
      ['C', load.capacitance, FARAD],
      ['f', options.frequency, HERTZ],
    ],
    { [VARIANT_KEY]: 'rc-low-pass' },
  );

  return (
    <Section title={t('ui.pwm.load.rc')}>
      <div className="grid gap-x-8 gap-y-2 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Readout
            latexSymbol="f_c"
            quantity={analysis.corner}
            origin="derived"
            tagLabel={t('ui.pwm.corner')}
          />
          <Readout
            latexSymbol="f/f_c"
            quantity={analysis.separation}
            origin="derived"
            tagLabel={t('ui.pwm.separation')}
          />
          <Readout
            latexSymbol="\tau"
            quantity={analysis.timeConstant}
            origin="derived"
            tagLabel={t('ui.pwm.timeConstant')}
          />
          <Readout
            latexSymbol="t_s"
            quantity={analysis.settling}
            origin="derived"
            tagLabel={t('ui.pwm.settling')}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Readout
            latexSymbol="V_{pp}"
            quantity={analysis.ripple}
            origin="derived"
            tagLabel={t('ui.pwm.predicted')}
          />
          <Readout
            latexSymbol="V_{pp}"
            quantity={measuredRipple}
            origin={measuredRipple ? 'derived' : 'empty'}
            tagLabel={t('ui.pwm.measured')}
          />
          <Readout
            latexSymbol="\overline{V}"
            quantity={analysis.average}
            origin="derived"
            tagLabel={t('ui.pwm.predicted')}
          />
          <Readout
            latexSymbol="\overline{V}"
            quantity={measuredAverage}
            origin={measuredAverage ? 'derived' : 'empty'}
            tagLabel={t('ui.pwm.measured')}
          />
        </div>
      </div>
      <p className="text-sm text-dim">{t('ui.pwm.rippleExplain')}</p>
      <WarningBanner warnings={warnings} />
      <div className="grid gap-3 sm:grid-cols-2">
        <NumericField
          latexSymbol="R"
          label={t('ui.pwm.resistance')}
          unit={OHM}
          value={params['r'] ?? ''}
          onChange={set('r')}
          derived={undefined}
        />
        <NumericField
          latexSymbol="C"
          label={t('ui.pwm.capacitance')}
          unit={FARAD}
          value={params['c'] ?? ''}
          onChange={set('c')}
          derived={undefined}
        />
      </div>
      <CalculatorLink href={link} label={t('ui.pwm.rcLink')} note={t('ui.pwm.rcLinkNote')} />
    </Section>
  );
}

function MotorSection({
  options,
  load,
  measuredSpeed,
  lowestCurrent,
  peakCurrent,
  dutyLive,
  params,
  onParamsChange,
}: {
  readonly options: PwmOptions;
  readonly load: Extract<PwmLoad, { kind: 'motor' }>;
  readonly measuredSpeed: ReturnType<typeof mean>;
  readonly lowestCurrent: ReturnType<typeof minimum>;
  readonly peakCurrent: ReturnType<typeof maximum>;
  readonly dutyLive: boolean;
} & ToolPanelProps) {
  const { t } = useLocale();
  const analysis = analyseMotorPwm({
    frequency: options.frequency,
    duty: options.duty,
    supply: options.supply,
    resistance: load.resistance,
    inductance: load.inductance,
    loadTorque: load.loadTorque,
  });
  const discontinuous =
    dutyLive &&
    lowestCurrent !== undefined &&
    peakCurrent !== undefined &&
    toBaseValue(lowestCurrent) === 0 &&
    toBaseValue(peakCurrent) > 0;
  const link = calculatorHref('ohms-law', [
    ['V', options.supply, VOLT],
    ['R', load.resistance, OHM],
  ]);

  return (
    <Section title={t('ui.pwm.load.motor')}>
      <div className="grid gap-x-8 gap-y-2 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Readout
            latexSymbol="\overline{V}"
            quantity={analysis.averageVoltage}
            origin="derived"
            tagLabel={t('ui.pwm.averageVoltage')}
          />
          <Readout
            latexSymbol="I_{stall}"
            quantity={analysis.stallCurrent}
            origin="derived"
            tagLabel={t('ui.pwm.stall')}
          />
          <Readout
            latexSymbol="L/R"
            quantity={analysis.electricalTimeConstant}
            origin="derived"
            tagLabel={t('ui.pwm.windingTau')}
          />
          <Readout
            latexSymbol="T"
            quantity={analysis.period}
            origin="derived"
            tagLabel={t('ui.pwm.period')}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Readout
            latexSymbol="n"
            quantity={analysis.expectedSpeed}
            origin="derived"
            tagLabel={t('ui.pwm.expectedSpeed')}
          />
          <Readout
            latexSymbol="n"
            quantity={measuredSpeed ? convert(measuredSpeed, PERCENT) : undefined}
            origin={measuredSpeed ? 'derived' : 'empty'}
            tagLabel={t('ui.pwm.measured')}
          />
          <Readout
            latexSymbol="I_{M,\mathrm{min}}"
            quantity={lowestCurrent}
            origin={lowestCurrent ? 'derived' : 'empty'}
            tone={discontinuous ? 'caution' : 'neutral'}
            tagLabel={t('ui.pwm.lowestCurrent')}
          />
        </div>
      </div>
      {discontinuous ? (
        <p className="text-sm text-caution" role="status">
          {t('ui.pwm.discontinuous')}
        </p>
      ) : (
        <p className="text-sm text-dim">{t('ui.pwm.continuous')}</p>
      )}
      <NumericField
        latexSymbol="T_{load}"
        label={t('ui.pwm.loadTorque')}
        unit={PERCENT}
        value={params['torque'] ?? ''}
        onChange={(next) => onParamsChange({ ...params, torque: next })}
        derived={undefined}
      />
      <CalculatorLink href={link} label={t('ui.pwm.motorLink')} note={t('ui.pwm.motorLinkNote')} />
    </Section>
  );
}

export const tool: ToolManifest = {
  id: 'pwm',
  title: { da: 'PWM', en: 'PWM' },
  blurb: {
    da: 'Én kontakt, tre belastninger: en LED, der ser lysere ud end tastforholdet, en motor og et RC-filter.',
    en: 'One switch, three loads: an LED that looks brighter than its duty cycle, a motor, and an RC filter.',
  },
  category: 'simulation',
  courses: ['34600', '02138'],
  keywords: {
    da: [
      'pwm',
      'pulsbreddemodulation',
      'tastforhold',
      'dæmpning',
      'motor',
      'rc-filter',
      'rippel',
      'lysstyrke',
    ],
    en: [
      'pwm',
      'pulse width modulation',
      'duty cycle',
      'dimming',
      'motor',
      'rc filter',
      'ripple',
      'brightness',
    ],
  },
  relations: [],
  rules: [],
  variables: [],
  // A red LED at a quarter duty from 5 V: it looks far brighter than a quarter.
  example: {
    load: 'led',
    f: '1k',
    duty: '25',
    vs: '5V',
    led: 'red',
    vf: '1.8V',
    ifmax: '20m',
    rs: '220',
    r: '10k',
    c: '1u',
    torque: '20',
  },
  eSeries: 'E24',
  panel: PwmPanel,
};
