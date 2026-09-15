import { AMPERE, type ChannelSpec, dimensionsEqual, VOLT } from '@bench/core';

/**
 * LaTeX symbols for readouts of a channel.
 *
 * A measurement adds its own subscript — RMS, pp, min — to the channel's symbol, and the
 * channel's symbol often already has one: `V_{pin}`. LaTeX has no double subscript, so the two
 * are merged into one: `V_{pin,\mathrm{RMS}}`.
 */

export type MeasurementId =
  'mean' | 'rms' | 'peakToPeak' | 'minimum' | 'maximum' | 'frequency' | 'dutyCycle';

/** Every measurement a meter can show, in the order a meter shows them: DC, AC, then shape. */
export const ALL_MEASUREMENTS: readonly MeasurementId[] = [
  'mean',
  'rms',
  'peakToPeak',
  'minimum',
  'maximum',
  'frequency',
  'dutyCycle',
];

export function channelSymbol(channel: ChannelSpec): string {
  if (channel.latexSymbol) return channel.latexSymbol;
  if (dimensionsEqual(channel.unit.dimension, VOLT.dimension)) return 'V';
  if (dimensionsEqual(channel.unit.dimension, AMPERE.dimension)) return 'I';
  return 'x';
}

export function subscripted(symbol: string, subscript: string): string {
  const tail = `\\mathrm{${subscript}}`;
  const braced = /^(.*)_\{(.*)\}$/.exec(symbol);
  if (braced) return `${braced[1]}_{${braced[2]},${tail}}`;
  const single = /^(.*)_(.)$/.exec(symbol);
  if (single) return `${single[1]}_{${single[2]},${tail}}`;
  return `${symbol}_{${tail}}`;
}

export function measurementSymbol(symbol: string, measurement: MeasurementId): string {
  switch (measurement) {
    case 'mean':
      return `\\overline{${symbol}}`;
    case 'rms':
      return subscripted(symbol, 'RMS');
    case 'peakToPeak':
      return subscripted(symbol, 'pp');
    case 'minimum':
      return subscripted(symbol, 'min');
    case 'maximum':
      return subscripted(symbol, 'max');
    case 'frequency':
      return 'f';
    case 'dutyCycle':
      return 'D';
  }
}
