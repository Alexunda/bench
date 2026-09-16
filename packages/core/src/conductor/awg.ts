/**
 * American Wire Gauge.
 *
 * AWG is a lookup, not a scale factor: the relationship to area is exponential and the gauge
 * numbers run backwards, so it cannot be a `Unit` with a `toBaseFactor`. mm² is the primary
 * unit in Bench because European datasheets and DTU labs use it; this exists so an American
 * datasheet can still be read.
 *
 * The defining formula is `d = 0.127 mm × 92^((36 − n) / 39)`, with gauges 0, 00, 000 and
 * 0000 represented as 0, −1, −2 and −3.
 */

import { errorPercent } from '../quantity/arithmetic.js';

export const SMALLEST_GAUGE = 40;
export const LARGEST_GAUGE = -3;

/** Cross-sectional area of a gauge, in mm². */
export function awgToSquareMillimetres(gauge: number): number {
  if (!Number.isInteger(gauge) || gauge > SMALLEST_GAUGE || gauge < LARGEST_GAUGE) {
    throw new RangeError(`AWG ${gauge} is outside the standard range 0000 (−3) to 40.`);
  }

  const diameter = 0.127 * 92 ** ((36 - gauge) / 39);
  return Number(((Math.PI / 4) * diameter ** 2).toPrecision(12));
}

/** `0000` rather than `-3`, which is how a datasheet writes it. */
export function formatGauge(gauge: number): string {
  return gauge <= 0 ? '0'.repeat(1 - gauge) : String(gauge);
}

export interface GaugeMatch {
  readonly gauge: number;
  readonly label: string;
  readonly area: number;
  /** Signed error of the gauge's area against the requested one, in percent. */
  readonly errorPercent: number;
}

/** The gauge whose area is closest to the given mm², for reading an American datasheet. */
export function nearestGauge(squareMillimetres: number): GaugeMatch {
  if (!Number.isFinite(squareMillimetres) || squareMillimetres <= 0) {
    throw new RangeError(`No gauge exists for ${squareMillimetres} mm²: an area must be positive.`);
  }

  let best: GaugeMatch | undefined;

  for (let gauge = LARGEST_GAUGE; gauge <= SMALLEST_GAUGE; gauge += 1) {
    const area = awgToSquareMillimetres(gauge);
    const error = errorPercent(area, squareMillimetres);
    if (!best || Math.abs(error) < Math.abs(best.errorPercent)) {
      best = { gauge, label: formatGauge(gauge), area, errorPercent: error };
    }
  }

  // The loop always runs, so this is total.
  return best as GaugeMatch;
}

/** Resistivity of annealed copper at 20 °C, in Ω·m. The default conductor material. */
export const COPPER_RESISTIVITY = 1.724e-8;
/** Resistivity of aluminium at 20 °C, in Ω·m. */
export const ALUMINIUM_RESISTIVITY = 2.65e-8;
