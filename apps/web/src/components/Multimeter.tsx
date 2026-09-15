import {
  dutyCycle,
  frequency,
  maximum,
  mean,
  minimum,
  peakToPeak,
  type Quantity,
  rms,
  type SignalBuffer,
} from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import {
  ALL_MEASUREMENTS,
  channelSymbol,
  type MeasurementId,
  measurementSymbol,
} from '../sim/symbols.js';
import { Readout } from './Readout.js';

/**
 * The multimeter. Reads the same ring buffer the scope draws from — one record, several
 * instruments, exactly as on a bench where the probes sit on the same node.
 *
 * DOM rather than canvas: a handful of numbers that update a few times a second, and going
 * through `Readout` means the digits line up with every other number in the app and are
 * formatted by core's one formatter.
 *
 * **What it measures over matters.** A mean or an RMS is only exact over whole periods, so a
 * tool that knows its signal's period passes `span` as a whole number of them; without one,
 * the meter reads the entire record.
 */

type Measurement = (
  buffer: SignalBuffer,
  channel: number,
  from?: number,
  to?: number,
) => Quantity | undefined;

const MEASURE: Record<MeasurementId, Measurement> = {
  mean,
  rms,
  peakToPeak,
  minimum,
  maximum,
  frequency,
  dutyCycle,
};

export function Multimeter({
  buffer,
  channel = 0,
  rows = ALL_MEASUREMENTS,
  span,
  window,
}: {
  readonly buffer: SignalBuffer;
  readonly channel?: number;
  readonly rows?: readonly MeasurementId[];
  /** Simulated seconds to measure over, ending at the newest sample. */
  readonly span?: number;
  /**
   * An exact `[from, to)` window, which wins over `span`. A tool that shows its own measured
   * readings passes the same whole-period window here, so the meter and the readout never
   * disagree in the last digit about the same quantity.
   */
  readonly window?: { readonly from: number; readonly to: number } | undefined;
}) {
  const { t } = useLocale();
  const spec = buffer.channels[channel];
  const latest = buffer.latestTime();
  const from =
    window?.from ??
    (span === undefined || latest === undefined ? 0 : buffer.indexAtOrAfter(latest - span));
  const to = window?.to ?? buffer.length;
  const symbol = spec ? channelSymbol(spec) : 'x';

  return (
    <section className="flex flex-col gap-4 rounded-sm border border-line bg-panel p-4">
      <h2 className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.sim.multimeter')}
        {spec ? ` · ${t(spec.labelKey)}` : ''}
      </h2>
      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <Readout
            key={row}
            latexSymbol={measurementSymbol(symbol, row)}
            quantity={MEASURE[row](buffer, channel, from, to)}
            origin="derived"
            tagLabel={t(`ui.sim.measure.${row}`)}
          />
        ))}
      </div>
    </section>
  );
}
