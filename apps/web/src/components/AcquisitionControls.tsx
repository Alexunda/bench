import {
  formatQuantityText,
  parseQuantity,
  quantity,
  SECOND,
  type SignalBuffer,
} from '@bench/core';
import { useId } from 'react';

import { useLocale } from '../i18n/locale.js';
import type { AcquisitionStatus } from '../sim/acquire.js';
import {
  patchParams,
  SCOPE_KEYS,
  type ScopeBinding,
  type ScopeSettings,
  serialiseInUnit,
} from '../sim/scope-settings.js';

/**
 * The timebase and trigger strip: what an instrument shows and when.
 *
 * The scope carries it, and so does a logic analyser that stands alone — a simulator whose every
 * channel is a logic level has no scope to borrow one from. Both read and write the same URL keys,
 * so wherever the strip sits, the two instruments' windows stay on the same instants.
 *
 * A logic trigger has no level to set: a logic channel is 0 or 1, and it triggers halfway.
 */
export function AcquisitionControls({
  buffer,
  settings,
  binding,
  status,
  triggerChannels,
  midpointFor,
}: {
  readonly buffer: SignalBuffer;
  readonly settings: ScopeSettings;
  readonly binding: ScopeBinding;
  readonly status: AcquisitionStatus;
  /** The channels offered as a trigger source, by index. */
  readonly triggerChannels: readonly number[];
  /** The 50% level for a channel, as URL text, from the frame on screen. */
  readonly midpointFor: (channel: number) => string | undefined;
}) {
  const { t } = useLocale();
  const levelId = useId();

  const set = (patch: Readonly<Record<string, string | undefined>>) =>
    binding.onParamsChange(patchParams(binding.params, patch));

  const { trigger } = settings;
  const triggerSpec = trigger.channel === undefined ? undefined : buffer.channels[trigger.channel];
  const levelText =
    binding.params[SCOPE_KEYS.triggerLevel] ??
    (triggerSpec ? serialiseInUnit(trigger.level, triggerSpec.unit) : '');
  const levelInvalid =
    triggerSpec !== undefined &&
    levelText.trim() !== '' &&
    !parseQuantity(levelText, { defaultUnit: triggerSpec.unit, expectedUnit: triggerSpec.unit }).ok;
  const ladderIndex = Math.max(0, settings.ladder.indexOf(settings.timePerDivision));

  const control = 'rounded-sm border border-line bg-inset px-2 py-1.5 text-sm text-ink';
  const small = 'rounded-sm border border-line px-2 py-1 text-xs text-ink hover:border-signal';

  return (
    <div className="flex flex-wrap items-end gap-x-3 gap-y-2 text-xs text-dim">
      <label className="flex flex-col gap-1">
        {t('ui.scope.timebase')}
        <select
          value={ladderIndex}
          onChange={(event) =>
            set({
              [SCOPE_KEYS.timePerDivision]: serialiseInUnit(
                settings.ladder[Number(event.target.value)] ?? settings.timePerDivision,
                SECOND,
              ),
            })
          }
          className={`tnum ${control}`}
        >
          {settings.ladder.map((value, index) => (
            <option key={value} value={index}>
              {t('ui.scope.perDivision', { value: formatQuantityText(quantity(value, SECOND)) })}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1">
        {t('ui.scope.trigger')}
        <select
          value={trigger.channel ?? 'off'}
          onChange={(event) => {
            const value = event.target.value;
            if (value === 'off') {
              set({ [SCOPE_KEYS.triggerChannel]: 'off', [SCOPE_KEYS.triggerLevel]: undefined });
              return;
            }
            set({
              [SCOPE_KEYS.triggerChannel]: value,
              [SCOPE_KEYS.triggerLevel]: midpointFor(Number(value)),
            });
          }}
          className={control}
        >
          <option value="off">{t('ui.scope.triggerOff')}</option>
          {triggerChannels.map((index) => {
            const channel = buffer.channels[index];
            return channel ? (
              <option key={channel.id} value={index}>
                {t(channel.labelKey)}
              </option>
            ) : null;
          })}
        </select>
      </label>

      {triggerSpec && trigger.channel !== undefined && (
        <>
          <button
            type="button"
            className={`${small} self-end py-1.5`}
            onClick={() =>
              set({
                [SCOPE_KEYS.triggerSlope]: trigger.slope === 'rising' ? 'falling' : 'rising',
              })
            }
          >
            {t(`ui.scope.slope.${trigger.slope}`)}
          </button>

          {triggerSpec.kind === 'analog' && (
            <>
              <div className="flex flex-col gap-1">
                {/* The unit sits outside the label, so the field's accessible name is "Level"
                    rather than "Level V". */}
                <label htmlFor={levelId}>{t('ui.scope.level')}</label>
                <span className="flex items-center gap-1">
                  <input
                    id={levelId}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    value={levelText}
                    aria-invalid={levelInvalid}
                    onChange={(event) => set({ [SCOPE_KEYS.triggerLevel]: event.target.value })}
                    className={`tnum w-20 ${control} ${levelInvalid ? 'border-danger' : ''}`}
                  />
                  <span className="text-dim">{triggerSpec.unit.symbol}</span>
                </span>
              </div>

              <button
                type="button"
                className={`${small} self-end py-1.5`}
                onClick={() =>
                  set({ [SCOPE_KEYS.triggerLevel]: midpointFor(trigger.channel ?? 0) })
                }
              >
                {t('ui.scope.levelMiddle')}
              </button>
            </>
          )}

          <label className="flex flex-col gap-1">
            {t('ui.scope.mode')}
            <select
              value={trigger.mode}
              onChange={(event) => set({ [SCOPE_KEYS.triggerMode]: event.target.value })}
              className={control}
            >
              <option value="auto">{t('ui.scope.mode.auto')}</option>
              <option value="normal">{t('ui.scope.mode.normal')}</option>
            </select>
          </label>
        </>
      )}

      <span
        role="status"
        className={`ml-auto self-end rounded-sm border px-2 py-1 font-mono text-[0.6875rem] uppercase tracking-[0.1em] ${
          status === 'triggered' ? 'border-signal/60 text-signal' : 'border-line text-dim'
        }`}
      >
        {t(`ui.scope.status.${status}`)}
      </span>
    </div>
  );
}
