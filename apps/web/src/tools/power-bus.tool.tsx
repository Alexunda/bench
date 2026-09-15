import {
  ALUMINIUM_RESISTIVITY,
  AMPERE,
  type BusConfig,
  type BusLoad,
  type BusLoadKind,
  type BusSolution,
  busSagRule,
  busValidationContext,
  COPPER_RESISTIVITY,
  createPowerBusModel,
  evaluateRules,
  formatQuantityText,
  lumpedRun,
  METRE,
  OHM,
  OHM_METRE,
  PERCENT,
  type Quantity,
  quantity,
  SECOND,
  solveBus,
  SQUARE_MILLIMETRE,
  sweepBus,
  tapLetter,
  toBaseValue,
  VOLT,
} from '@bench/core';
import { useEffect, useMemo, useRef } from 'react';

import { BusChart } from '../components/BusChart.js';
import { CalculatorLink } from '../components/CalculatorLink.js';
import { Multimeter } from '../components/Multimeter.js';
import { NumericField } from '../components/NumericField.js';
import { Scope } from '../components/Scope.js';
import { Transport } from '../components/Transport.js';
import { WarningBanner } from '../components/WarningBanner.js';
import { useLocale } from '../i18n/locale.js';
import { type PlotBounds, plotX } from '../sim/geometry.js';
import { calculatorHref } from '../sim/links.js';
import { midway, quantityParam, wholePeriods } from '../sim/params.js';
import type { ScopeDefaults } from '../sim/scope-settings.js';
import { useSimulation } from '../sim/useSimulation.js';
import type { ToolManifest, ToolPanelProps } from './types.js';

/**
 * The power bus: a source with an internal resistance, a two-wire cable, and three loads at
 * different distances along it.
 *
 * Both resistances are required, because without them this is arithmetic. With them it shows
 * what a first bench setup keeps getting wrong: the load at the end of a thin cable does not
 * see the voltage the supply's display promises, and a heavy pulse at one tap drags down every
 * tap downstream of the cable it flows through.
 *
 * The tables show the two static operating points, pulse off and pulse on. The chart scales every
 * load together until the chosen rail falls through its tolerance. The scope shows the pulses
 * arriving in time. And the link opens the conductor calculator on the same cable with every load
 * lumped at the far end — an approximation whose error is the point of this tool.
 */

const KINDS: readonly BusLoadKind[] = ['off', 'resistance', 'current', 'pulsed'];
const TAPS = [0, 1, 2] as const;

/** 131 072 samples at 50 µs: six and a half seconds of record. */
const CAPACITY = 1 << 17;

/** What a load of each kind starts as, so switching kinds never reads "24" as 24 A. */
const KIND_DEFAULTS: Record<BusLoadKind, Readonly<Record<string, string>>> = {
  off: {},
  resistance: { v: '24' },
  current: { v: '500m' },
  pulsed: { v: '2', p: '100m', u: '25' },
};

const EXAMPLE: Readonly<Record<string, string>> = {
  voc: '12V',
  rint: '50m',
  rho: String(COPPER_RESISTIVITY),
  area: '2.5',
  d1: '2',
  k1: 'resistance',
  v1: '24',
  d2: '6',
  k2: 'current',
  v2: '500m',
  d3: '10',
  k3: 'pulsed',
  v3: '2',
  p3: '100m',
  u3: '25',
  rail: 'C',
  tol: '5',
};

const FALLBACK_DISTANCES = [2, 6, 10] as const;

function kindOf(raw: string | undefined): BusLoadKind {
  return KINDS.find((kind) => kind === raw) ?? 'off';
}

function loadFrom(params: Readonly<Record<string, string>>, n: number): BusLoad {
  const kind = kindOf(params[`k${n}`]);
  switch (kind) {
    case 'off':
      return { kind };
    case 'resistance':
      return { kind, resistance: quantityParam(params, `v${n}`, OHM, quantity(24, OHM)) };
    case 'current':
      return { kind, current: quantityParam(params, `v${n}`, AMPERE, quantity(0.5, AMPERE)) };
    case 'pulsed':
      return {
        kind,
        current: quantityParam(params, `v${n}`, AMPERE, quantity(2, AMPERE)),
        period: quantityParam(params, `p${n}`, SECOND, quantity(0.1, SECOND)),
        duty: quantityParam(params, `u${n}`, PERCENT, quantity(25, PERCENT)),
      };
  }
}

function configFrom(params: Readonly<Record<string, string>>): BusConfig {
  return {
    openCircuit: quantityParam(params, 'voc', VOLT, quantity(12, VOLT)),
    internal: quantityParam(params, 'rint', OHM, quantity(0.05, OHM)),
    resistivity: quantityParam(params, 'rho', OHM_METRE, quantity(COPPER_RESISTIVITY, OHM_METRE)),
    area: quantityParam(params, 'area', SQUARE_MILLIMETRE, quantity(2.5, SQUARE_MILLIMETRE)),
    taps: TAPS.map((index) => ({
      distance: quantityParam(
        params,
        `d${index + 1}`,
        METRE,
        quantity(FALLBACK_DISTANCES[index], METRE),
      ),
      load: loadFrom(params, index + 1),
    })),
  };
}

function railOf(raw: string | undefined): number {
  const index = ['A', 'B', 'C'].indexOf(raw ?? '');
  return index === -1 ? 2 : index;
}

function PowerBusPanel({ params, onParamsChange }: ToolPanelProps) {
  const { t } = useLocale();
  const set = (key: string) => (next: string) => onParamsChange({ ...params, [key]: next });

  const tolText = params['tol'];
  const tolerance = useMemo(() => {
    const parsed = quantityParam({ tol: tolText ?? '' }, 'tol', PERCENT, quantity(5, PERCENT));
    const ratio = toBaseValue(parsed);
    return ratio > 0 && ratio < 1 ? parsed : quantity(5, PERCENT);
  }, [tolText]);
  const rail = railOf(params['rail']);

  // Recomputed whenever the URL changes. A solve, a second solve and a sweep cost microseconds,
  // and re-configuring a bus that holds no state with an equal configuration changes nothing.
  const analysis = useMemo(() => {
    const attempt = (config: BusConfig) => {
      const on = solveBus(config, { pulses: 'on' });
      return {
        config,
        off: solveBus(config, { pulses: 'off' }),
        on,
        sweep: sweepBus(config, { rail, tolerance }),
        warnings: evaluateRules([busSagRule], busValidationContext(on, config, tolerance)),
      };
    };
    try {
      return { ...attempt(configFrom(params)), fellBack: false };
    } catch {
      // A zero-area cable or a zero-ohm load does not describe a circuit: keep showing the
      // worked example and say so, rather than taking the page down mid-keystroke.
      return { ...attempt(configFrom(EXAMPLE)), fellBack: true };
    }
  }, [params, rail, tolerance]);

  // The bus holds no state but time, so a new configuration goes straight into the running
  // model: drag a cable thinner and the traces move on the next step.
  const latest = useRef(analysis.config);
  latest.current = analysis.config;
  const model = useMemo(() => createPowerBusModel(latest.current), []);
  useEffect(() => {
    model.configure(analysis.config);
  }, [model, analysis.config]);

  const simulation = useSimulation({ model, capacity: CAPACITY, seed: 1 });

  const pulsePeriod = analysis.config.taps
    .map((tap) => (tap.load.kind === 'pulsed' ? toBaseValue(tap.load.period) : undefined))
    .find((period) => period !== undefined);

  const scopeDefaults: ScopeDefaults = {
    timePerDivision: pulsePeriod === undefined ? 0.02 : pulsePeriod / 5,
    trigger: {
      channel: 3,
      slope: 'rising',
      level: midway(analysis.off.total, analysis.on.total),
      mode: 'auto',
    },
  };

  const run = lumpedRun(analysis.config, analysis.on);
  const link = calculatorHref('conductor-drop', [
    ['rho', analysis.config.resistivity, OHM_METRE],
    ['L', run.length, METRE],
    ['A', analysis.config.area, SQUARE_MILLIMETRE],
    ['I', run.current, AMPERE],
    ['Vsource', analysis.config.openCircuit, VOLT],
  ]);

  const tapLabel = (index: number) => t('ui.bus.tap', { tap: tapLetter(index) });

  return (
    <div className="flex flex-col gap-6">
      {analysis.fellBack && <p className="text-sm text-caution">{t('ui.sim.fallback')}</p>}

      <BusRun config={analysis.config} off={analysis.off} on={analysis.on} />

      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.bus.source')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumericField
            latexSymbol="V_{oc}"
            label={t('ui.bus.openCircuit')}
            unit={VOLT}
            value={params['voc'] ?? ''}
            onChange={set('voc')}
            derived={undefined}
          />
          <NumericField
            latexSymbol="R_{int}"
            label={t('ui.bus.internal')}
            unit={OHM}
            value={params['rint'] ?? ''}
            onChange={set('rint')}
            derived={undefined}
          />
          <NumericField
            latexSymbol="A"
            label={t('ui.bus.area')}
            unit={SQUARE_MILLIMETRE}
            value={params['area'] ?? ''}
            onChange={set('area')}
            derived={undefined}
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-dim">
          {t('ui.bus.material')}
          {(
            [
              ['copper', COPPER_RESISTIVITY],
              ['aluminium', ALUMINIUM_RESISTIVITY],
            ] as const
          ).map(([id, rho]) => (
            <button
              key={id}
              type="button"
              aria-pressed={params['rho'] === String(rho)}
              onClick={() => onParamsChange({ ...params, rho: String(rho) })}
              className={`rounded-sm border px-2.5 py-1 text-xs hover:border-signal hover:text-ink ${
                params['rho'] === String(rho) ? 'border-signal/60 text-ink' : 'border-line text-dim'
              }`}
            >
              {t(`ui.bus.material.${id}`)}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {TAPS.map((index) => (
          <TapCard
            key={index}
            index={index}
            params={params}
            onParamsChange={onParamsChange}
            label={tapLabel(index)}
          />
        ))}
      </div>

      <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.bus.operatingPoints')}
        </h2>
        <div className="overflow-x-auto">
          <table className="tnum w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs text-dim">
              <tr>
                <th className="py-1 pr-4 font-normal" />
                {TAPS.map((index) => (
                  <th key={index} className="py-1 pr-4 font-normal">
                    {tapLabel(index)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <Row label={t('ui.bus.row.rest')} values={analysis.off.taps} />
              <Row label={t('ui.bus.row.pulse')} values={analysis.on.taps} />
              <Row label={t('ui.bus.row.sag')} values={analysis.on.sag} />
              <Row label={t('ui.bus.row.load')} values={analysis.on.loadCurrents} />
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto">
          <table className="tnum w-full min-w-[32rem] text-left text-sm">
            <thead className="text-xs text-dim">
              <tr>
                <th className="py-1 pr-4 font-normal">{t('ui.bus.segment')}</th>
                <th className="py-1 pr-4 font-normal">R</th>
                <th className="py-1 pr-4 font-normal">I</th>
                <th className="py-1 pr-4 font-normal">P</th>
              </tr>
            </thead>
            <tbody>
              {analysis.on.segments.map((segment) => (
                <tr key={segment.to} className="border-t border-line">
                  <td className="py-1 pr-4 text-dim">
                    {t('ui.bus.segmentRange', {
                      from:
                        segment.from === undefined
                          ? t('ui.bus.sourceShort')
                          : tapLetter(segment.from),
                      to: tapLetter(segment.to),
                    })}
                  </td>
                  <td className="py-1 pr-4">{formatQuantityText(segment.resistance)}</td>
                  <td className="py-1 pr-4">{formatQuantityText(segment.current)}</td>
                  <td className="py-1 pr-4">{formatQuantityText(segment.dissipation)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
          {(
            [
              ['delivered', analysis.on.power.delivered],
              ['sourceLoss', analysis.on.power.source],
              ['cableLoss', analysis.on.power.conductors],
              ['loads', analysis.on.power.loads],
            ] as const
          ).map(([key, value]) => (
            <div key={key} className="flex flex-col">
              <dt className="text-xs text-dim">{t(`ui.bus.power.${key}`)}</dt>
              <dd className="tnum text-ink">{formatQuantityText(value)}</dd>
            </div>
          ))}
        </dl>
        <WarningBanner warnings={analysis.warnings} />
        {analysis.on.limited.some(Boolean) && (
          <p className="text-sm text-danger">{t('ui.bus.collapsed')}</p>
        )}
      </section>

      <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
        <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
          {t('ui.bus.brownout')}
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs text-dim" htmlFor="bus-rail">
            {t('ui.bus.rail')}
            <select
              id="bus-rail"
              value={tapLetter(rail)}
              onChange={(event) => onParamsChange({ ...params, rail: event.target.value })}
              className="rounded-sm border border-line bg-inset px-2 py-2 text-sm text-ink"
            >
              {TAPS.map((index) => (
                <option key={index} value={tapLetter(index)}>
                  {tapLabel(index)}
                </option>
              ))}
            </select>
          </label>
          <div className="w-40">
            <NumericField
              latexSymbol="\Delta V_{\%}"
              label={t('ui.bus.tolerance')}
              unit={PERCENT}
              value={params['tol'] ?? ''}
              onChange={set('tol')}
              derived={undefined}
            />
          </div>
        </div>
        <BusChart sweep={analysis.sweep} railLabel={tapLabel(rail)} />
        <p className="text-sm text-ink" role="status">
          {analysis.sweep.brownout
            ? t('ui.bus.brownoutAt', {
                tap: tapLetter(rail),
                factor: formatQuantityText(analysis.sweep.brownout.load),
                current: formatQuantityText(analysis.sweep.brownout.total),
                volts: formatQuantityText(analysis.sweep.threshold),
              })
            : t('ui.bus.noBrownout')}
        </p>
        <CalculatorLink href={link} label={t('ui.bus.link')} note={t('ui.bus.linkNote')} />
      </section>

      <Transport simulation={simulation} />
      <Scope
        buffer={simulation.buffer}
        subscribe={simulation.subscribe}
        dt={model.dt}
        binding={{ params, onParamsChange, defaults: scopeDefaults }}
      />
      <div data-readout={simulation.readoutTick}>
        <Multimeter
          buffer={simulation.buffer}
          channel={3}
          rows={['mean', 'minimum', 'maximum']}
          window={
            pulsePeriod === undefined
              ? undefined
              : wholePeriods(simulation.buffer, model.dt, pulsePeriod, 5)
          }
        />
      </div>
    </div>
  );
}

function Row({ label, values }: { readonly label: string; readonly values: readonly Quantity[] }) {
  return (
    <tr className="border-t border-line">
      <td className="py-1 pr-4 text-dim">{label}</td>
      {values.map((value, index) => (
        <td key={index} className="py-1 pr-4 text-ink">
          {formatQuantityText(value)}
        </td>
      ))}
    </tr>
  );
}

function TapCard({
  index,
  params,
  onParamsChange,
  label,
}: { readonly index: number; readonly label: string } & ToolPanelProps) {
  const { t } = useLocale();
  const n = index + 1;
  const kind = kindOf(params[`k${n}`]);
  const set = (key: string) => (next: string) => onParamsChange({ ...params, [key]: next });

  return (
    <section className="flex flex-col gap-3 rounded-sm border border-line bg-panel p-4">
      <h3 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">{label}</h3>
      <NumericField
        latexSymbol="d"
        label={t('ui.bus.distance')}
        unit={METRE}
        value={params[`d${n}`] ?? ''}
        onChange={set(`d${n}`)}
        derived={undefined}
      />
      <label className="flex flex-col gap-1 text-xs text-dim" htmlFor={`bus-kind-${n}`}>
        {t('ui.bus.loadKind')}
        <select
          id={`bus-kind-${n}`}
          value={kind}
          onChange={(event) => {
            const next = kindOf(event.target.value);
            const defaults = Object.entries(KIND_DEFAULTS[next]).map(
              ([key, value]) => [`${key}${n}`, value] as const,
            );
            onParamsChange({ ...params, [`k${n}`]: next, ...Object.fromEntries(defaults) });
          }}
          className="rounded-sm border border-line bg-inset px-2 py-2 text-sm text-ink"
        >
          {KINDS.map((candidate) => (
            <option key={candidate} value={candidate}>
              {t(`ui.bus.kind.${candidate}`)}
            </option>
          ))}
        </select>
      </label>
      {kind === 'resistance' && (
        <NumericField
          latexSymbol="R_L"
          label={t('ui.bus.loadResistance')}
          unit={OHM}
          value={params[`v${n}`] ?? ''}
          onChange={set(`v${n}`)}
          derived={undefined}
        />
      )}
      {(kind === 'current' || kind === 'pulsed') && (
        <NumericField
          latexSymbol="I_L"
          label={t('ui.bus.loadCurrent')}
          unit={AMPERE}
          value={params[`v${n}`] ?? ''}
          onChange={set(`v${n}`)}
          derived={undefined}
        />
      )}
      {kind === 'pulsed' && (
        <div className="grid grid-cols-2 gap-3">
          <NumericField
            latexSymbol="T"
            label={t('ui.bus.period')}
            unit={SECOND}
            value={params[`p${n}`] ?? ''}
            onChange={set(`p${n}`)}
            derived={undefined}
          />
          <NumericField
            latexSymbol="D"
            label={t('ui.bus.duty')}
            unit={PERCENT}
            value={params[`u${n}`] ?? ''}
            onChange={set(`u${n}`)}
            derived={undefined}
          />
        </div>
      )}
    </section>
  );
}

/**
 * The run drawn to scale: the source on the left, each tap at its distance, and the voltage it
 * sees with the pulse off (upper) and on (lower). A static diagram, so SVG.
 */
function BusRun({
  config,
  off,
  on,
}: {
  readonly config: BusConfig;
  readonly off: BusSolution;
  readonly on: BusSolution;
}) {
  const { t } = useLocale();
  const box = { width: 600, height: 96 };
  const pad = { left: 70, right: 30 };
  const plot = { width: box.width - pad.left - pad.right, height: box.height };
  const farthest = Math.max(1, ...config.taps.map((tap) => toBaseValue(tap.distance)));
  const bounds: PlotBounds = { xMin: 0, xMax: farthest, yMin: 0, yMax: 1 };
  const x = (metres: number) => pad.left + plotX(metres, bounds, plot);
  const text = { fill: 'var(--color-dim)', fontSize: 11 };
  const strong = { ...text, fill: 'var(--color-ink)' };

  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-label={t('ui.bus.diagram')}
      className="w-full rounded-sm border border-line bg-inset"
    >
      <rect
        x={10}
        y={28}
        width={48}
        height={28}
        rx={3}
        style={{ fill: 'none', stroke: 'var(--color-dim)' }}
      />
      <text x={34} y={46} textAnchor="middle" className="font-mono" style={strong}>
        {formatQuantityText(config.openCircuit)}
      </text>
      <text x={34} y={72} textAnchor="middle" className="font-mono" style={text}>
        {formatQuantityText(off.terminal)}
      </text>
      <line
        x1={58}
        x2={x(farthest)}
        y1={42}
        y2={42}
        style={{ stroke: 'var(--color-dim)' }}
        strokeWidth={2}
      />
      {config.taps.map((tap, index) => {
        const at = x(toBaseValue(tap.distance));
        return (
          <g key={index}>
            <circle
              cx={at}
              cy={42}
              r={9}
              style={{ fill: 'var(--color-panel)', stroke: `var(--color-trace-${index + 1})` }}
              strokeWidth={2}
            />
            <text x={at} y={46} textAnchor="middle" className="font-mono" style={strong}>
              {tapLetter(index)}
            </text>
            <text x={at} y={18} textAnchor="middle" className="font-mono" style={text}>
              {formatQuantityText(tap.distance)}
            </text>
            <text x={at} y={72} textAnchor="middle" className="font-mono" style={strong}>
              {formatQuantityText(off.taps[index] ?? off.terminal)}
            </text>
            <text x={at} y={88} textAnchor="middle" className="font-mono" style={text}>
              {formatQuantityText(on.taps[index] ?? on.terminal)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export const tool: ToolManifest = {
  id: 'power-bus',
  title: { da: 'Forsyningsbus', en: 'Power bus' },
  blurb: {
    da: 'En kilde, et kabel og tre belastninger — og hvorfor den yderste ikke får de volt, forsyningen lover.',
    en: 'A source, a cable and three loads — and why the farthest one does not get the volts the supply promises.',
  },
  category: 'simulation',
  courses: ['34600'],
  keywords: {
    da: ['forsyning', 'bus', 'spændingsfald', 'kabel', 'indre modstand', 'brownout', 'belastning'],
    en: ['supply', 'bus', 'voltage drop', 'cable', 'internal resistance', 'brownout', 'load'],
  },
  relations: [],
  rules: [],
  variables: [],
  // A 12 V supply on 2.5 mm² copper: fine at rest, into caution when the far load pulses.
  example: EXAMPLE,
  eSeries: 'E24',
  panel: PowerBusPanel,
};
