import {
  formatQuantityText,
  fromBaseValue,
  parseQuantity,
  quantity,
  SECOND,
  type SignalBuffer,
} from '@bench/core';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { useLocale } from '../i18n/locale.js';
import { acquire, type AcquisitionStatus, type Frame, triggerMidpoint } from '../sim/acquire.js';
import { type CursorReading, moveCursor, readCursor } from '../sim/cursor.js';
import {
  envelopeColumns,
  gridGeometry,
  stepScale,
  timeToX,
  valueToY,
  type Viewport,
} from '../sim/geometry.js';
import {
  patchParams,
  scaleKey,
  SCOPE_KEYS,
  type ScopeBinding,
  scopeSettingsKey,
  serialiseInUnit,
} from '../sim/scope-settings.js';
import { useScopePalette } from '../sim/theme.js';
import { useScopeSettings } from '../sim/useScopeSettings.js';

/**
 * The oscilloscope: one to four traces, a timebase, a scale per channel, a trigger and cursors.
 *
 * Everything that decides what the face shows — where the trigger fired, which slice of time
 * is on screen, what each channel's scale is — happens in `acquire`, which is pure and tested.
 * What is left here is painting a `Frame` and the controls around it.
 *
 * Canvas rather than SVG because it redraws every frame. The component tolerates a null 2D
 * context, which jsdom always returns and a real browser can when too many contexts are live.
 *
 * The canvas is also a slider: arrow keys move a cursor across time and Enter pins a second
 * one, and the slider's value text carries the reading, so the face is usable without a mouse
 * and without sight.
 */

const TRACE_WIDTH = 1.5;
const READING_INTERVAL_MS = 150;
const CURSOR_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape']);

interface CursorState {
  readonly x: number | undefined;
  readonly pinned: number | undefined;
  /** The face width the positions were taken against, so a resize keeps them in place. */
  readonly width: number;
}

export function Scope({
  buffer,
  subscribe,
  dt,
  binding,
  height = 300,
}: {
  readonly buffer: SignalBuffer;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dt: number;
  readonly binding: ScopeBinding;
  readonly height?: number;
}) {
  const { t } = useLocale();
  const palette = useScopePalette();
  const settings = useScopeSettings(buffer, dt, binding);
  const levelId = useId();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<((force?: boolean) => void) | undefined>(undefined);
  const frameRef = useRef<Frame | undefined>(undefined);

  const [status, setStatus] = useState<AcquisitionStatus>('empty');
  const [perDivision, setPerDivision] = useState<readonly (number | undefined)[]>([]);
  const [cursor, setCursor] = useState<CursorState>({ x: undefined, pinned: undefined, width: 0 });
  const [reading, setReading] = useState<CursorReading | undefined>(undefined);

  const analog = useMemo(
    () => buffer.channels.flatMap((channel, index) => (channel.kind === 'analog' ? [index] : [])),
    [buffer],
  );

  const drawState = useRef({ palette, settings, buffer, cursor, analog, dt });
  drawState.current = { palette, settings, buffer, cursor, analog, dt };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    let lastReading = 0;

    const draw = (force = false) => {
      const state = drawState.current;
      const ratio = window.devicePixelRatio || 1;
      const viewport: Viewport = { width: canvas.clientWidth, height: canvas.clientHeight };
      if (viewport.width === 0 || viewport.height === 0) return;

      const backing = {
        w: Math.round(viewport.width * ratio),
        h: Math.round(viewport.height * ratio),
      };
      if (canvas.width !== backing.w || canvas.height !== backing.h) {
        canvas.width = backing.w;
        canvas.height = backing.h;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const frame = acquire({
        buffer: state.buffer,
        settings: state.settings,
        viewport,
        channels: state.analog,
        previous: frameRef.current,
      });
      frameRef.current = frame;

      context.fillStyle = state.palette.face;
      context.fillRect(0, 0, viewport.width, viewport.height);

      const grid = gridGeometry(viewport);
      context.strokeStyle = state.palette.grid;
      context.lineWidth = 1;
      context.setLineDash([]);
      context.beginPath();
      for (const x of grid.verticals) {
        context.moveTo(Math.round(x) + 0.5, 0);
        context.lineTo(Math.round(x) + 0.5, viewport.height);
      }
      for (const y of grid.horizontals) {
        context.moveTo(0, Math.round(y) + 0.5);
        context.lineTo(viewport.width, Math.round(y) + 0.5);
      }
      context.stroke();

      // A frame held from before a resize is stretched to the new face rather than lost.
      const stretch = viewport.width / (frame.width || viewport.width);

      for (const channel of state.analog) {
        const trace = frame.traces.get(channel);
        const spec = state.buffer.channels[channel];
        if (!trace?.axis || !spec) continue;
        const columns = envelopeColumns(
          trace.envelope,
          trace.axis,
          { width: frame.placement.width, height: viewport.height },
          TRACE_WIDTH,
        );
        // One stroked path: a filled band where samples outnumber pixels, a line where they
        // do not. A rect per column leaves a row of dots in the second case.
        context.strokeStyle = state.palette.traces[spec.trace] ?? state.palette.label;
        context.lineWidth = TRACE_WIDTH;
        context.lineJoin = 'round';
        context.lineCap = 'round';
        context.beginPath();
        columns.forEach((column, position) => {
          const x = (frame.placement.startX + column.x) * stretch;
          if (position === 0) context.moveTo(x, column.bottom);
          else context.lineTo(x, column.bottom);
          context.lineTo(x, column.top);
        });
        context.stroke();
      }

      const { trigger } = state.settings;
      context.fillStyle = state.palette.label;
      if (frame.triggerTime !== undefined) {
        const x = timeToX(frame.triggerTime, frame.window, viewport) * stretch;
        context.beginPath();
        context.moveTo(x - 5, 0);
        context.lineTo(x + 5, 0);
        context.lineTo(x, 7);
        context.fill();
      }
      if (trigger.channel !== undefined) {
        const axis = frame.traces.get(trigger.channel)?.axis;
        const spec = state.buffer.channels[trigger.channel];
        if (axis && spec) {
          const y = valueToY(trigger.level, axis, viewport);
          context.fillStyle = state.palette.traces[spec.trace] ?? state.palette.label;
          context.beginPath();
          context.moveTo(viewport.width, y - 5);
          context.lineTo(viewport.width, y + 5);
          context.lineTo(viewport.width - 7, y);
          context.fill();
        }
      }

      const { x, pinned, width } = state.cursor;
      const scale = width > 0 ? viewport.width / width : 1;
      context.strokeStyle = state.palette.label;
      context.lineWidth = 1;
      if (pinned !== undefined) {
        context.setLineDash([4, 3]);
        context.beginPath();
        context.moveTo(Math.round(pinned * scale) + 0.5, 0);
        context.lineTo(Math.round(pinned * scale) + 0.5, viewport.height);
        context.stroke();
        context.setLineDash([]);
      }
      if (x !== undefined) {
        context.beginPath();
        context.moveTo(Math.round(x * scale) + 0.5, 0);
        context.lineTo(Math.round(x * scale) + 0.5, viewport.height);
        context.stroke();
      }

      setStatus((previous) => (previous === frame.status ? previous : frame.status));
      const scales = state.buffer.channels.map(
        (_, index) => frame.traces.get(index)?.axis?.perDivision,
      );
      setPerDivision((previous) =>
        previous.length === scales.length && previous.every((value, i) => value === scales[i])
          ? previous
          : scales,
      );

      const now = performance.now();
      if (x === undefined) {
        setReading(undefined);
      } else if (force || now - lastReading >= READING_INTERVAL_MS) {
        lastReading = now;
        setReading(
          readCursor({
            frame,
            buffer: state.buffer,
            dt: state.dt,
            x: x * scale,
            pinnedX: pinned === undefined ? undefined : pinned * scale,
            width: viewport.width,
            channels: state.analog,
          }),
        );
      }
    };

    drawRef.current = draw;
    draw(true);
    const unsubscribe = subscribe(() => draw());
    const observer = new ResizeObserver(() => draw(true));
    observer.observe(canvas);
    return () => {
      unsubscribe();
      observer.disconnect();
    };
  }, [subscribe]);

  // A paused scope repaints on nothing, so a change of theme, setting or cursor has to ask.
  const settingsKey = scopeSettingsKey(settings);
  useEffect(() => {
    drawRef.current?.(true);
  }, [palette, settingsKey, cursor, buffer]);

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

  const midpointFor = (channel: number): string | undefined => {
    const spec = buffer.channels[channel];
    const frame = frameRef.current;
    if (!spec || !frame) return undefined;
    const middle = triggerMidpoint(buffer, channel, frame.window);
    return middle === undefined ? undefined : serialiseInUnit(middle, spec.unit);
  };

  const control = 'rounded-sm border border-line bg-inset px-2 py-1.5 text-sm text-ink';
  const small = 'rounded-sm border border-line px-2 py-1 text-xs text-ink hover:border-signal';

  const cursorText = reading
    ? [
        `t ${formatQuantityText(reading.time)}`,
        ...analog.map((channel) => {
          const spec = buffer.channels[channel];
          const value = reading.values.get(channel);
          return `${spec ? t(spec.labelKey) : ''} ${value ? formatQuantityText(value) : '—'}`;
        }),
      ].join(', ')
    : t('ui.scope.noCursor');

  return (
    <figure className="flex flex-col gap-2">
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
            {buffer.channels.map((channel, index) => (
              <option key={channel.id} value={index}>
                {t(channel.labelKey)}
              </option>
            ))}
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
              onClick={() => set({ [SCOPE_KEYS.triggerLevel]: midpointFor(trigger.channel ?? 0) })}
            >
              {t('ui.scope.levelMiddle')}
            </button>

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

      <canvas
        ref={canvasRef}
        role="slider"
        tabIndex={0}
        aria-label={t('ui.sim.scopeLabel')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={
          cursor.x === undefined || cursor.width === 0
            ? 50
            : Math.round((cursor.x / cursor.width) * 100)
        }
        aria-valuetext={cursorText}
        style={{ height }}
        className="w-full touch-none rounded-sm border border-line bg-inset focus-visible:border-signal"
        onPointerMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = event.clientX - rect.left;
          setCursor((current) => ({ ...current, x, width: rect.width }));
        }}
        onPointerLeave={() => setCursor((current) => ({ ...current, x: undefined }))}
        onClick={() =>
          setCursor((current) => ({
            ...current,
            pinned: current.pinned === undefined ? current.x : undefined,
          }))
        }
        onKeyDown={(event) => {
          const width = event.currentTarget.clientWidth;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setCursor((current) => ({
              x: current.x ?? width / 2,
              pinned: current.pinned === undefined ? (current.x ?? width / 2) : undefined,
              width,
            }));
            return;
          }
          if (!CURSOR_KEYS.has(event.key)) return;
          event.preventDefault();
          setCursor((current) => ({
            x: moveCursor(current.x, event.key, event.shiftKey, width),
            pinned: event.key === 'Escape' ? undefined : current.pinned,
            width,
          }));
        }}
      />

      <figcaption className="flex flex-col gap-2 font-mono text-[0.6875rem] text-dim">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {analog.map((channel) => {
            const spec = buffer.channels[channel];
            if (!spec) return null;
            const manual = settings.scales[channel];
            const current = manual ?? perDivision[channel];
            const label = t(spec.labelKey);
            const stepTo = (direction: 1 | -1) => {
              if (current === undefined) return;
              set({
                [scaleKey(channel)]: serialiseInUnit(stepScale(current, direction), spec.unit),
              });
            };
            return (
              <span key={spec.id} className="flex items-center gap-1.5">
                {/* Named as well as coloured: four hues are not a legend a colour-blind reader
                    can use. */}
                <span
                  aria-hidden="true"
                  className="inline-block h-0.5 w-4"
                  style={{ background: `var(--color-trace-${spec.trace + 1})` }}
                />
                {label}
                <button
                  type="button"
                  className={small}
                  aria-label={t('ui.scope.zoomOut', { channel: label })}
                  onClick={() => stepTo(1)}
                >
                  −
                </button>
                <span className="tnum min-w-[7ch] text-center text-ink">
                  {current === undefined
                    ? '—'
                    : t('ui.scope.perDivision', {
                        value: formatQuantityText(fromBaseValue(current, spec.unit)),
                      })}
                </span>
                <button
                  type="button"
                  className={small}
                  aria-label={t('ui.scope.zoomIn', { channel: label })}
                  onClick={() => stepTo(-1)}
                >
                  +
                </button>
                <button
                  type="button"
                  className={`${small} ${manual === undefined ? 'border-signal/60 text-signal' : ''}`}
                  aria-pressed={manual === undefined}
                  onClick={() => set({ [scaleKey(channel)]: undefined })}
                >
                  {t('ui.scope.auto')}
                </button>
              </span>
            );
          })}
        </span>

        {reading ? (
          <span className="flex flex-wrap gap-x-4 gap-y-1">
            <span>
              t <span className="tnum text-ink">{formatQuantityText(reading.time)}</span>
            </span>
            {reading.delta && (
              <span>
                Δt <span className="tnum text-ink">{formatQuantityText(reading.delta)}</span>
                {reading.frequency && (
                  <>
                    {' · '}
                    <span className="tnum text-ink">{formatQuantityText(reading.frequency)}</span>
                  </>
                )}
              </span>
            )}
            {analog.map((channel) => {
              const spec = buffer.channels[channel];
              const value = reading.values.get(channel);
              return spec ? (
                <span key={spec.id}>
                  {t(spec.labelKey)}{' '}
                  <span className="tnum text-ink">{value ? formatQuantityText(value) : '—'}</span>
                </span>
              ) : null;
            })}
          </span>
        ) : (
          <span>{t('ui.scope.cursorHint')}</span>
        )}
      </figcaption>
    </figure>
  );
}
