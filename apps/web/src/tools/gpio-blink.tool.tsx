import {
  AMPERE,
  createGpioModel,
  gpioEdge,
  type GpioOptions,
  gpioOperatingPoint,
  gpioProgramPosition,
  OHM,
  perceivedBrightness,
  quantity,
  SECOND,
  type SimModel,
  VOLT,
} from '@bench/core';
import { useMemo } from 'react';

import { BlinkProgram } from '../components/BlinkProgram.js';
import { CalculatorLink } from '../components/CalculatorLink.js';
import { EdgeInspector } from '../components/EdgeInspector.js';
import { LedGlyph } from '../components/LedGlyph.js';
import { LogicAnalyser } from '../components/LogicAnalyser.js';
import { NumericField } from '../components/NumericField.js';
import { Readout } from '../components/Readout.js';
import { Scope } from '../components/Scope.js';
import { Transport } from '../components/Transport.js';
import { WarningBanner } from '../components/WarningBanner.js';
import { useLocale } from '../i18n/locale.js';
import { calculatorHref } from '../sim/links.js';
import { quantityParam } from '../sim/params.js';
import type { ScopeDefaults } from '../sim/scope-settings.js';
import { useSimulation } from '../sim/useSimulation.js';
import { LED_PRESETS, ledPreset } from './presets/led.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * The GPIO blink demo: a program, a pin, an LED and its resistor.
 *
 * Three views at three timescales, because the thing being shown spans eight orders of
 * magnitude. The program listing and the LED run at the blink's pace. The scope and the logic
 * analyser show the pin over whole cycles, with what the program commanded beside what a CMOS
 * input would read back. And the edge inspector zooms into single edges, nanoseconds long, from
 * the same core function the simulation integrates.
 *
 * The LED and its resistor are the Phase 4 calculator's: the same presets, the same relation,
 * the same current rule, and a link that opens that calculator on these exact numbers.
 */

const DEFAULT: GpioOptions = {
  highTime: quantity(0.5, SECOND),
  lowTime: quantity(0.5, SECOND),
  supply: quantity(3.3, VOLT),
  riseTime: quantity(8e-9, SECOND),
  fallTime: quantity(6e-9, SECOND),
  forwardVoltage: quantity(1.8, VOLT),
  seriesResistance: quantity(150, OHM),
};

/** A 32 s record at the default 500 µs step: several blink cycles on the slowest timebase. */
const CAPACITY = 1 << 16;

/** A rolling display: at blink speed a trigger would only hold the screen back. */
const SCOPE_DEFAULTS: ScopeDefaults = { timePerDivision: 0.2 };

function build(params: Readonly<Record<string, string>>): {
  readonly options: GpioOptions;
  readonly model: SimModel;
  readonly fellBack: boolean;
} {
  const options: GpioOptions = {
    highTime: quantityParam(params, 'high', SECOND, DEFAULT.highTime),
    lowTime: quantityParam(params, 'low', SECOND, DEFAULT.lowTime),
    supply: quantityParam(params, 'vdd', VOLT, DEFAULT.supply),
    riseTime: quantityParam(params, 'rise', SECOND, DEFAULT.riseTime),
    fallTime: quantityParam(params, 'fall', SECOND, DEFAULT.fallTime),
    forwardVoltage: quantityParam(params, 'vf', VOLT, DEFAULT.forwardVoltage),
    seriesResistance: quantityParam(params, 'rs', OHM, DEFAULT.seriesResistance),
  };
  try {
    return { options, model: createGpioModel(options), fellBack: false };
  } catch {
    // A zero delay or a zero resistor does not describe a circuit. Keep running the default
    // one and say so, rather than taking the page down mid-keystroke.
    return { options: DEFAULT, model: createGpioModel(DEFAULT), fellBack: true };
  }
}

function GpioBlinkPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t, locale } = useLocale();
  const set = (key: string) => (next: string) => onParamsChange({ ...params, [key]: next });

  // Keyed on the text of each field: editing a delay re-flashes the board and restarts the run,
  // but changing the scope's timebase must not.
  const { high, low, vdd, rise, fall, vf, rs } = params;
  const { options, model, fellBack } = useMemo(
    () => build({ high, low, vdd, rise, fall, vf, rs } as Record<string, string>),
    [high, low, vdd, rise, fall, vf, rs],
  );

  const simulation = useSimulation({ model, capacity: CAPACITY, seed: 1 });
  const preset = ledPreset(params['led']);
  const ifmax = params['ifmax'];
  const maximum = useMemo(
    () => quantityParam({ ifmax: ifmax ?? '' }, 'ifmax', AMPERE, quantity(20e-3, AMPERE)),
    [ifmax],
  );
  const point = useMemo(() => gpioOperatingPoint(options, maximum), [options, maximum]);
  const rising = useMemo(() => gpioEdge(options, 'rising'), [options]);
  const falling = useMemo(() => gpioEdge(options, 'falling'), [options]);

  // Read on the readout tick, a few times a second: the blink is slow and the DOM need not
  // chase every frame.
  const latest = simulation.buffer.latestTime();
  const position =
    latest === undefined ? undefined : gpioProgramPosition(options, quantity(latest, SECOND));
  const ledCurrent = simulation.buffer.latest(1) ?? quantity(0, AMPERE);
  const brightness = perceivedBrightness(ledCurrent, point.onCurrent);

  const binding = { params, onParamsChange, defaults: SCOPE_DEFAULTS };
  const link = calculatorHref('led-resistor', [
    ['Vs', options.supply, VOLT],
    ['Vf', options.forwardVoltage, VOLT],
    ['Rs', options.seriesResistance, OHM],
    ['IfMax', maximum, AMPERE],
  ]);

  return (
    <div className="flex flex-col gap-6" data-readout={simulation.readoutTick}>
      {fellBack && <p className="text-sm text-caution">{t('ui.sim.fallback')}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <BlinkProgram
          highText={params['high'] ?? ''}
          lowText={params['low'] ?? ''}
          onHighChange={set('high')}
          onLowChange={set('low')}
          position={position}
        />

        <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
          <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
            {t('ui.gpio.led')}
          </h2>
          <div className="flex flex-wrap items-center gap-5">
            <LedGlyph brightness={brightness} preset={preset} label={t('ui.gpio.ledNow')} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Readout
                latexSymbol="I_{on}"
                quantity={point.onCurrent}
                origin="derived"
                tagLabel={t('ui.gpio.onCurrent')}
              />
              <Readout
                latexSymbol="\overline{I}"
                quantity={point.averageCurrent}
                origin="derived"
                tagLabel={t('ui.gpio.average')}
              />
              <Readout
                latexSymbol="P_{R_s}"
                quantity={point.resistorPower}
                origin="derived"
                tagLabel={t('ui.gpio.resistorPower')}
              />
            </div>
          </div>
          {!point.conducts && <p className="text-sm text-caution">{t('ui.gpio.noConduction')}</p>}
          <WarningBanner warnings={point.warnings} />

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
          <CalculatorLink href={link} label={t('ui.gpio.link')} note={t('ui.gpio.linkNote')} />
        </section>
      </div>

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

      <section className="flex flex-col gap-4">
        <div className="grid gap-3 rounded-sm border border-line bg-panel p-4 sm:grid-cols-3">
          <NumericField
            latexSymbol="V_{DD}"
            label={t('ui.gpio.supply')}
            unit={VOLT}
            value={params['vdd'] ?? ''}
            onChange={set('vdd')}
            derived={undefined}
          />
          <NumericField
            latexSymbol="t_r"
            label={t('ui.gpio.riseTime')}
            unit={SECOND}
            value={params['rise'] ?? ''}
            onChange={set('rise')}
            derived={undefined}
          />
          <NumericField
            latexSymbol="t_f"
            label={t('ui.gpio.fallTime')}
            unit={SECOND}
            value={params['fall'] ?? ''}
            onChange={set('fall')}
            derived={undefined}
          />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <EdgeInspector edge={rising} direction="rising" supply={options.supply} />
          <EdgeInspector edge={falling} direction="falling" supply={options.supply} />
        </div>
      </section>
    </div>
  );
}

export const tool: ToolManifest = {
  id: 'gpio-blink',
  title: { da: 'GPIO-blink', en: 'GPIO blink' },
  blurb: {
    da: 'Et program, et ben, en LED — og kanten, der ikke er lodret, når man zoomer ind.',
    en: 'A program, a pin, an LED — and the edge that is not vertical once you zoom in.',
  },
  category: 'simulation',
  courses: ['02138', '34600'],
  keywords: {
    da: ['gpio', 'mikrocontroller', 'blink', 'led', 'stigetid', 'faldtid', 'logik', 'timing'],
    en: ['gpio', 'microcontroller', 'blink', 'led', 'rise time', 'fall time', 'logic', 'timing'],
  },
  relations: [],
  rules: [],
  variables: [],
  // Arduino's blink, on a 3.3 V board with a red LED: 10 mA on, 5 mA on average.
  example: {
    high: '500m',
    low: '500m',
    vdd: '3.3V',
    rise: '8n',
    fall: '6n',
    led: 'red',
    vf: '1.8V',
    ifmax: '20m',
    rs: '150',
  },
  eSeries: 'E24',
  panel: GpioBlinkPanel,
};
