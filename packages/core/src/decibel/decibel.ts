/**
 * Decibels.
 *
 * These are plain numbers, not `Quantity` values, and that is deliberate. A decibel is a
 * logarithm of a ratio, so it has no dimension vector: you cannot add 3 dB to 5 V, and
 * `dB + dB` multiplies the underlying ratio rather than adding it. Forcing it into the unit
 * system would make the type system say things that are false.
 *
 * dBm is different again — it is referenced to one milliwatt, so it is an absolute power on a
 * logarithmic scale rather than a ratio. It converts to and from watts, and the caller wraps
 * the result in a `Quantity` if it wants one.
 */

/** A power ratio in decibels: 10·log₁₀. Doubling the power is +3.01 dB. */
export function powerRatioToDecibels(ratio: number): number {
  return 10 * Math.log10(ratio);
}

export function decibelsToPowerRatio(decibels: number): number {
  return 10 ** (decibels / 10);
}

/**
 * An amplitude ratio in decibels: 20·log₁₀, because power goes as the square of voltage.
 * Doubling the voltage is +6.02 dB. Using the wrong one of these two is the classic mistake.
 */
export function amplitudeRatioToDecibels(ratio: number): number {
  return 20 * Math.log10(ratio);
}

export function decibelsToAmplitudeRatio(decibels: number): number {
  return 10 ** (decibels / 20);
}

/** Absolute power referenced to one milliwatt. 1 mW is 0 dBm; 1 W is +30 dBm. */
export function wattsToDbm(watts: number): number {
  return 10 * Math.log10(watts / 1e-3);
}

export function dbmToWatts(dbm: number): number {
  return 1e-3 * 10 ** (dbm / 10);
}
