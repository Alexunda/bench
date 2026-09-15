import {
  type ChannelSpec,
  fromBaseValue,
  parseQuantity,
  SECOND,
  type TriggerSlope,
  toBaseValue,
  type Unit,
} from '@bench/core';

import { nearestTimebase, timebaseLadder } from './geometry.js';

/**
 * The oscilloscope's controls, kept in the URL like every other piece of tool state.
 *
 * A configured scope is part of a configured demo: a link to the GPIO tool zoomed onto a
 * rising edge with the trigger armed should open exactly there. So the timebase, each
 * channel's scale and the trigger are query parameters, stored as the text the user chose,
 * and parsed here into numbers the acquisition can use.
 *
 * The keys are short and distinct from any tool's own parameters. The scope and the logic
 * analyser both read them, which is what keeps their windows aligned.
 */

export type TriggerMode = 'auto' | 'normal';

export interface ScopeTrigger {
  /** Channel index, or `undefined` for a free-running display. */
  readonly channel: number | undefined;
  readonly slope: TriggerSlope;
  /** In the trigger channel's SI base unit. */
  readonly level: number;
  /**
   * Auto falls back to a free-running trace when no trigger arrives; normal holds the last
   * triggered capture. Normal is how a single rare edge is caught and kept.
   */
  readonly mode: TriggerMode;
}

export interface ScopeSettings {
  readonly timePerDivision: number;
  /** SI base units per division, per channel; `undefined` is autoranging. */
  readonly scales: readonly (number | undefined)[];
  readonly trigger: ScopeTrigger;
  /** Every timebase this record can show. */
  readonly ladder: readonly number[];
}

export interface ScopeDefaults {
  readonly timePerDivision: number;
  readonly trigger?: Partial<ScopeTrigger>;
}

export const SCOPE_KEYS = {
  timePerDivision: 'tdiv',
  triggerChannel: 'trig',
  triggerSlope: 'slope',
  triggerLevel: 'tlvl',
  triggerMode: 'tmode',
} as const;

export function scaleKey(channel: number): string {
  return `vdiv${channel}`;
}

/**
 * A base-unit number as URL text in the channel's own unit. Serialisation rather than display:
 * twelve significant figures is lossless for anything a person sets on a scope, and trims the
 * `0.30000000000000004` a round trip through floating point leaves behind.
 */
export function serialiseInUnit(base: number, unit: Unit): string {
  return String(Number(fromBaseValue(base, unit).value.toPrecision(12)));
}

function parseIn(raw: string | undefined, unit: Unit): number | undefined {
  if (raw === undefined || raw.trim() === '') return undefined;
  const parsed = parseQuantity(raw, { defaultUnit: unit, expectedUnit: unit });
  if (!parsed.ok) return undefined;
  const value = toBaseValue(parsed.quantity);
  return Number.isFinite(value) ? value : undefined;
}

export function readScopeSettings(
  params: Readonly<Record<string, string>>,
  channels: readonly ChannelSpec[],
  record: { readonly dt: number; readonly capacity: number },
  defaults: ScopeDefaults,
): ScopeSettings {
  const ladder = timebaseLadder(record.dt, record.capacity);
  const wanted = parseIn(params[SCOPE_KEYS.timePerDivision], SECOND) ?? defaults.timePerDivision;

  const channelParam = params[SCOPE_KEYS.triggerChannel];
  const fallbackChannel = defaults.trigger?.channel;
  let channel: number | undefined;
  if (channelParam === 'off') {
    channel = undefined;
  } else if (channelParam !== undefined && /^\d+$/.test(channelParam)) {
    const index = Number(channelParam);
    channel = index < channels.length ? index : fallbackChannel;
  } else {
    channel = fallbackChannel;
  }

  const triggerUnit = channel === undefined ? undefined : channels[channel]?.unit;
  const level =
    (triggerUnit ? parseIn(params[SCOPE_KEYS.triggerLevel], triggerUnit) : undefined) ??
    defaults.trigger?.level ??
    0;

  const slopeParam = params[SCOPE_KEYS.triggerSlope];
  const modeParam = params[SCOPE_KEYS.triggerMode];

  return {
    timePerDivision: nearestTimebase(ladder, wanted),
    scales: channels.map((spec, index) => {
      const scale = parseIn(params[scaleKey(index)], spec.unit);
      return scale !== undefined && scale > 0 ? scale : undefined;
    }),
    trigger: {
      channel,
      slope:
        slopeParam === 'rising' || slopeParam === 'falling'
          ? slopeParam
          : (defaults.trigger?.slope ?? 'rising'),
      level,
      mode:
        modeParam === 'auto' || modeParam === 'normal'
          ? modeParam
          : (defaults.trigger?.mode ?? 'auto'),
    },
    ladder,
  };
}

/** A stable identity for a settings object, for effects that repaint when it changes. */
export function scopeSettingsKey(settings: ScopeSettings): string {
  const { trigger } = settings;
  return [
    settings.timePerDivision,
    settings.scales.join(','),
    trigger.channel ?? 'off',
    trigger.slope,
    trigger.level,
    trigger.mode,
  ].join('|');
}

/** How a tool hands the scope its slice of the URL. */
export interface ScopeBinding {
  readonly params: Readonly<Record<string, string>>;
  readonly onParamsChange: (next: Readonly<Record<string, string>>) => void;
  readonly defaults: ScopeDefaults;
}

/** A copy of `params` with `patch` applied, where `undefined` removes a key. */
export function patchParams(
  params: Readonly<Record<string, string>>,
  patch: Readonly<Record<string, string | undefined>>,
): Record<string, string> {
  const next: Record<string, string> = { ...params };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next;
}
