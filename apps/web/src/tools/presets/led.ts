import type { ToolPreset } from '../types.js';

/**
 * LED presets, shared by the LED resistor calculator and the two simulators that drive LEDs.
 *
 * The brief asks for the GPIO demo's LED to be "pulled from the Phase 4 tool", and copying the
 * forward voltages into each simulator would be the same numbers in three places. They live
 * here instead, next to the tools rather than as one — the registry only discovers
 * `*.tool.ts` files at the top of `tools/`, so this module is never mistaken for a tool.
 *
 * `hue` is how the LED's light is drawn: an LCh hue angle, because LCh's lightness is CIE L*,
 * the same scale the perceived-brightness model uses. Infrared has none: its light is real
 * and entirely invisible, which is worth being told.
 */

export interface LedPreset extends ToolPreset {
  readonly hue: number | undefined;
  readonly chroma: number;
}

export const LED_PRESETS: readonly LedPreset[] = [
  {
    id: 'red',
    label: { da: 'Rød', en: 'Red' },
    values: { Vf: '1.8V', IfMax: '20m' },
    hue: 32,
    chroma: 90,
  },
  {
    id: 'amber',
    label: { da: 'Ravgul', en: 'Amber' },
    values: { Vf: '2.0V', IfMax: '20m' },
    hue: 62,
    chroma: 85,
  },
  {
    id: 'yellow',
    label: { da: 'Gul', en: 'Yellow' },
    values: { Vf: '2.1V', IfMax: '20m' },
    hue: 92,
    chroma: 85,
  },
  {
    id: 'green',
    label: { da: 'Grøn', en: 'Green' },
    values: { Vf: '2.2V', IfMax: '20m' },
    hue: 140,
    chroma: 80,
  },
  {
    id: 'blue',
    label: { da: 'Blå', en: 'Blue' },
    values: { Vf: '3.2V', IfMax: '20m' },
    hue: 265,
    chroma: 85,
  },
  {
    id: 'white',
    label: { da: 'Hvid', en: 'White' },
    values: { Vf: '3.2V', IfMax: '20m' },
    hue: 260,
    chroma: 4,
  },
  {
    id: 'infrared',
    label: { da: 'Infrarød', en: 'Infrared' },
    values: { Vf: '1.4V', IfMax: '50m' },
    hue: undefined,
    chroma: 0,
  },
];

export function ledPreset(id: string | undefined): LedPreset {
  return LED_PRESETS.find((preset) => preset.id === id) ?? (LED_PRESETS[0] as LedPreset);
}
