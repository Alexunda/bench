import { BAND_COLOURS, type BandColour, bandColour, MULTIPLIER_COLOURS } from './bands.js';

/**
 * Both directions of the colour code: bands to a value, and a value back to bands.
 *
 * Band counts are 4 and 5. A four-band part carries two significant digits, a five-band part
 * three, which is why a 4k7 is four bands and a 4.75 kΩ precision part is five.
 */

export type BandCount = 4 | 5;

export interface DecodedResistor {
  readonly resistance: number;
  readonly tolerancePercent: number;
  /** The tolerance band expressed as an absolute spread, for the readout. */
  readonly minimum: number;
  readonly maximum: number;
}

/** Returns `undefined` when the combination is not a legal code, e.g. gold as a digit. */
export function decodeBands(bands: readonly BandColour[]): DecodedResistor | undefined {
  if (bands.length !== 4 && bands.length !== 5) return undefined;

  const digitBands = bands.slice(0, bands.length - 2);
  const multiplierBand = bands[bands.length - 2];
  const toleranceBand = bands[bands.length - 1];
  if (!multiplierBand || !toleranceBand) return undefined;

  let significand = 0;
  for (const band of digitBands) {
    const digit = bandColour(band).digit;
    if (digit === undefined) return undefined;
    significand = significand * 10 + digit;
  }

  const multiplier = bandColour(multiplierBand).multiplier;
  const tolerancePercent = bandColour(toleranceBand).tolerancePercent;
  if (multiplier === undefined || tolerancePercent === undefined) return undefined;

  // Rounding cleans up 47 × 0.01, which is 0.47000000000000003 in binary floating point.
  const resistance = Number((significand * multiplier).toPrecision(12));
  const spread = (resistance * tolerancePercent) / 100;

  return {
    resistance,
    tolerancePercent,
    minimum: Number((resistance - spread).toPrecision(12)),
    maximum: Number((resistance + spread).toPrecision(12)),
  };
}

function digitColour(digit: number): BandColour | undefined {
  return BAND_COLOURS.find((spec) => spec.digit === digit)?.id;
}

function multiplierColour(multiplier: number): BandColour | undefined {
  return MULTIPLIER_COLOURS.find(
    (spec) => spec.multiplier !== undefined && Math.abs(spec.multiplier / multiplier - 1) < 1e-9,
  )?.id;
}

function toleranceColour(tolerancePercent: number): BandColour | undefined {
  return BAND_COLOURS.find(
    (spec) =>
      spec.tolerancePercent !== undefined &&
      Math.abs(spec.tolerancePercent - tolerancePercent) < 1e-9,
  )?.id;
}

/**
 * Bands for a resistance, or `undefined` when the value cannot be printed on that many bands
 * — a three-digit value on a four-band part, or a decade outside gold-to-white.
 */
export function encodeResistance(
  resistance: number,
  tolerancePercent: number,
  bandCount: BandCount,
): readonly BandColour[] | undefined {
  if (!Number.isFinite(resistance) || resistance <= 0) return undefined;

  const digits = bandCount - 2;
  const exponent = Math.floor(Math.log10(resistance)) - (digits - 1);
  const significand = Math.round(resistance / 10 ** exponent);

  // Rounding 9.99 up can carry into an extra digit, which moves the decade.
  const carried = significand >= 10 ** digits;
  const finalSignificand = carried ? significand / 10 : significand;
  const finalExponent = carried ? exponent + 1 : exponent;

  if (!Number.isInteger(finalSignificand)) return undefined;
  if (Math.abs(finalSignificand * 10 ** finalExponent - resistance) > resistance * 1e-9) {
    return undefined;
  }

  const multiplier = Number((10 ** finalExponent).toPrecision(12));
  const multiplierBand = multiplierColour(multiplier);
  const toleranceBand = toleranceColour(tolerancePercent);
  if (!multiplierBand || !toleranceBand) return undefined;

  const digitBands: BandColour[] = [];
  for (const character of String(finalSignificand).padStart(digits, '0')) {
    const colour = digitColour(Number(character));
    if (!colour) return undefined;
    digitBands.push(colour);
  }

  return [...digitBands, multiplierBand, toleranceBand];
}
