import { formatQuantityText, quantity, RATIO, SECOND } from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import { useShortcut } from '../keyboard/shortcuts.js';
import type { SimulationHandle } from '../sim/useSimulation.js';

/**
 * Play, pause, single-step, speed and reset.
 *
 * The speed multiplier maps wall time onto simulated time, and it spans both directions
 * because it has to: a microsecond-scale edge is only visible in slow motion, and a battery
 * discharge is only watchable in fast forward. The labels are multipliers rather than
 * "slow" and "fast" because the number is the information.
 *
 * When the frame budget binds, the simulation runs slower than asked rather than dropping
 * frames — and this says so, because a silently slow simulator misleads about time.
 */

const SPEEDS: readonly number[] = [0.001, 0.01, 0.1, 1, 10, 100];

/**
 * Below a thousandth, a multiplier stops reading as a speed — "0.000001×" — and the honest label
 * is how much simulated time passes in a wall second: a counter clocked at megahertz is watched
 * at a microsecond a second.
 */
const SLOWEST_MULTIPLIER = 0.001;

/** One step at a time is too fine to see; a division's worth is a useful nudge. */
const STEP_BURST = 200;

export function Transport({
  simulation,
  speeds = SPEEDS,
}: {
  readonly simulation: SimulationHandle;
  /** The choices, for a model whose physics lives far from real time. */
  readonly speeds?: readonly number[];
}) {
  const { t } = useLocale();
  const { playing, setPlaying, speed, setSpeed, stepBy, reset, reducedMotion, effectiveSpeed } =
    simulation;
  // Only worth saying when it is noticeably short of what was asked for.
  const slowed = playing && effectiveSpeed !== undefined && effectiveSpeed < speed * 0.9;

  // Space and . work from anywhere on the page, as they would on an instrument's front panel.
  useShortcut('sim.run', () => setPlaying(!playing));
  useShortcut('sim.step', () => stepBy(STEP_BURST), !playing);

  const button =
    'rounded-sm border border-line px-3 py-1.5 text-sm text-ink hover:border-signal focus-visible:border-signal disabled:text-dim disabled:hover:border-line';

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-sm border border-line bg-panel p-3">
      <button type="button" className={button} onClick={() => setPlaying(!playing)}>
        {playing ? t('ui.sim.pause') : t('ui.sim.play')}
      </button>

      <button
        type="button"
        className={button}
        onClick={() => stepBy(STEP_BURST)}
        disabled={playing}
        title={t('ui.sim.stepHint')}
      >
        {t('ui.sim.step')}
      </button>

      <button type="button" className={button} onClick={reset}>
        {t('ui.sim.reset')}
      </button>

      <label className="ml-auto flex items-center gap-2 text-xs text-dim" htmlFor="sim-speed">
        {t('ui.sim.speed')}
        <select
          id="sim-speed"
          value={speed}
          onChange={(event) => setSpeed(Number(event.target.value))}
          className="tnum rounded-sm border border-line bg-inset px-2 py-1.5 text-sm text-ink"
        >
          {speeds.map((value) => (
            <option key={value} value={value}>
              {value >= SLOWEST_MULTIPLIER
                ? `${value}×`
                : t('ui.sim.perSecond', {
                    time: formatQuantityText(quantity(value, SECOND), { significantFigures: 1 }),
                  })}
            </option>
          ))}
        </select>
      </label>

      {slowed && effectiveSpeed !== undefined && (
        <p className="w-full text-xs text-caution" role="status">
          {t('ui.sim.slowed', { speed: formatQuantityText(quantity(effectiveSpeed, RATIO)) })}
        </p>
      )}

      {reducedMotion && <p className="w-full text-xs text-dim">{t('ui.sim.reducedMotion')}</p>}
    </div>
  );
}
