/**
 * Perceived brightness: CIE 1976 L*.
 *
 * Trap 6, in code. Human brightness perception is roughly a power law, so an LED driven at
 * 10% duty does not look 10% as bright — it looks closer to 38%. A model that makes
 * brightness linear in duty cycle teaches exactly the wrong intuition, and it is the one
 * every first attempt at a PWM dimmer gets wrong.
 *
 * L* rather than a plain gamma 2.2, because L* is the standard that was built from
 * perceptual experiments rather than from display hardware: a cube root over most of the
 * range, with a short linear toe near black where a pure power law would have an infinite
 * slope. Gamma 2.2 is a property of monitors; L* is a property of eyes.
 *
 * Plain numbers, like `decibel.ts` — a perceptual scale is not a unit, and ADR 0012 already
 * settled that a nonlinear mapping lives in its own module as functions.
 */

/** (6/29)³ — where the cube root meets the linear toe. */
const EPSILON = (6 / 29) ** 3;

/** The slope of the linear toe, chosen so the two pieces meet with matching slope. */
const KAPPA = (29 / 3) ** 3;

/**
 * L* on its 0–100 scale, from relative luminance Y/Yn on 0–1.
 *
 * Values outside 0–1 are clamped: a luminance below black or above the reference white has
 * no perceived lightness to report, and returning one would be inventing it.
 */
export function lightnessFromLuminance(relativeLuminance: number): number {
  const y = Math.min(1, Math.max(0, relativeLuminance));
  return y > EPSILON ? 116 * Math.cbrt(y) - 16 : KAPPA * y;
}

/** The inverse: relative luminance 0–1 from L* on 0–100. */
export function luminanceFromLightness(lightness: number): number {
  const l = Math.min(100, Math.max(0, lightness));
  return l > KAPPA * EPSILON ? ((l + 16) / 116) ** 3 : l / KAPPA;
}
