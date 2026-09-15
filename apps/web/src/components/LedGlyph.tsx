import type { Quantity } from '@bench/core';

import { useLocale } from '../i18n/locale.js';
import type { LedPreset } from '../tools/presets/led.js';

/**
 * An LED, lit to a brightness.
 *
 * The glow is drawn in `lch()`, whose lightness channel is CIE L* — the scale the brightness
 * model is computed in — squeezed into the part of that scale where the LED's colour survives.
 * Near L* 100 no hue survives at all, and a fully lit red LED drew as pale pink. What stays
 * exact is the comparison: a glyph given the perceived brightness is lighter than one given
 * the duty cycle by the proportion L* says, so side by side the difference trap 6 is about is
 * visible rather than asserted.
 *
 * An infrared LED gets no glow at all, and a label saying why.
 */
/** The L* range a saturated LED colour can occupy on screen and still look like its colour. */
const GLOW_DARKEST = 14;
const GLOW_LIGHTEST = 70;

export function LedGlyph({
  brightness,
  preset,
  label,
  size = 44,
}: {
  /** Perceived lightness as a percent: 0 is dark, 100 is the LED fully on. */
  readonly brightness: Quantity;
  readonly preset: LedPreset;
  readonly label: string;
  readonly size?: number;
}) {
  const { t } = useLocale();
  const level = Math.min(100, Math.max(0, brightness.value)) / 100;
  const lit = preset.hue !== undefined && level > 0;
  const lightness = GLOW_DARKEST + (GLOW_LIGHTEST - GLOW_DARKEST) * level;
  const glow = lit ? `lch(${lightness}% ${preset.chroma} ${preset.hue})` : 'transparent';

  return (
    <figure className="flex flex-col items-center gap-1.5">
      <span
        role="img"
        aria-label={label}
        className="relative inline-block rounded-full border border-line bg-inset"
        style={{ width: size, height: size }}
      >
        <span
          aria-hidden="true"
          className="absolute inset-1 rounded-full"
          style={{
            background: glow,
            boxShadow: lit ? `0 0 ${Math.round(level * size * 0.6)}px ${glow}` : 'none',
          }}
        />
      </span>
      <figcaption className="max-w-[12ch] text-center text-[0.6875rem] leading-tight text-dim">
        {label}
        {preset.hue === undefined && (
          <span className="block text-caution">{t('ui.led.invisible')}</span>
        )}
      </figcaption>
    </figure>
  );
}
