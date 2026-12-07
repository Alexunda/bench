import { along, fitLinear, linearTicks } from './axes.js';

/**
 * The logic-level diagram, as geometry: a driver's guaranteed output bands beside a receiver's
 * input thresholds, on one voltage axis, with the noise margins as the gaps between them.
 *
 * Apart from the picture so it can be tested. Voltages in, pixel heights out — up is positive.
 */

export interface Levels {
  readonly VOH: number;
  readonly VOL: number;
  readonly VIH: number;
  readonly VIL: number;
}

export interface Band {
  /** Top and bottom of the band, in pixels from the top of the plot. */
  readonly top: number;
  readonly bottom: number;
}

export interface LevelGeometry {
  readonly ticks: readonly { readonly volts: number; readonly y: number }[];
  readonly y: (volts: number) => number;
  readonly output: { readonly high: Band; readonly low: Band };
  readonly input: { readonly high: Band; readonly low: Band; readonly forbidden: Band };
  /** From the driver's level to the receiver's threshold; positive when there is a margin. */
  readonly margins: {
    readonly high: Band & { readonly positive: boolean };
    readonly low: Band & { readonly positive: boolean };
  };
}

export function levelGeometry(levels: Levels, height: number, padding = 12): LevelGeometry {
  const axis = fitLinear([0, levels.VOH, levels.VIH, levels.VIL, levels.VOL, levels.VOH + 0.5], 6);
  const plot = height - 2 * padding;
  const y = (volts: number) => padding + plot - along(volts, axis, plot);
  const top = y(axis.max);
  const bottom = y(axis.min);
  const span = (a: number, b: number): Band => ({
    top: Math.min(y(a), y(b)),
    bottom: Math.max(y(a), y(b)),
  });

  const ticks = linearTicks(axis, 6).map((volts) => ({ volts, y: y(volts) }));

  return {
    ticks,
    y,
    output: { high: { top, bottom: y(levels.VOH) }, low: { top: y(levels.VOL), bottom } },
    input: {
      high: { top, bottom: y(levels.VIH) },
      low: { top: y(levels.VIL), bottom },
      forbidden: span(levels.VIH, levels.VIL),
    },
    margins: {
      high: { ...span(levels.VOH, levels.VIH), positive: levels.VOH >= levels.VIH },
      low: { ...span(levels.VIL, levels.VOL), positive: levels.VIL >= levels.VOL },
    },
  };
}
