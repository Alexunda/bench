import { formatQuantityText, fromBaseValue, type SignalBuffer } from '@bench/core';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { useLocale } from '../i18n/locale.js';
import { acquire, type AcquisitionStatus, type Frame, triggerMidpoint } from '../sim/acquire.js';
import { type CursorReading, readCursor } from '../sim/cursor.js';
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
  type ScopeBinding,
  scopeSettingsKey,
  serialiseInUnit,
} from '../sim/scope-settings.js';
import { traceColour, traceCss, useScopePalette } from '../sim/theme.js';
import { cursorPixels, paintCursors, useInstrumentCursor } from '../sim/useInstrumentCursor.js';
import { useScopeSettings } from '../sim/useScopeSettings.js';
import { AcquisitionControls } from './AcquisitionControls.js';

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
  const { cursor, handlers, valueNow } = useInstrumentCursor();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<((force?: boolean) => void) | undefined>(undefined);
  const frameRef = useRef<Frame | undefined>(undefined);

  const [status, setStatus] = useState<AcquisitionStatus>('empty');
  const [perDivision, setPerDivision] = useState<readonly (number | undefined)[]>([]);
  const [reading, setReading] = useState<CursorReading | undefined>(undefined);

  const analog = useMemo(
    () => buffer.channels.flatMap((channel, index) => (channel.kind === 'analog' ? [index] : [])),
    [buffer],
  );
  const triggerChannels = useMemo(() => buffer.channels.map((_, index) => index), [buffer]);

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
        context.strokeStyle = traceColour(state.palette, spec.trace);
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
          context.fillStyle = traceColour(state.palette, spec.trace);
          context.beginPath();
          context.moveTo(viewport.width, y - 5);
          context.lineTo(viewport.width, y + 5);
          context.lineTo(viewport.width - 7, y);
          context.fill();
        }
      }

      paintCursors(context, state.cursor, viewport, state.palette.label);
      const { x, pinned } = cursorPixels(state.cursor, viewport.width);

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
            x,
            pinnedX: pinned,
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

  const midpointFor = (channel: number): string | undefined => {
    const spec = buffer.channels[channel];
    const frame = frameRef.current;
    if (!spec || !frame) return undefined;
    const middle = triggerMidpoint(buffer, channel, frame.window);
    return middle === undefined ? undefined : serialiseInUnit(middle, spec.unit);
  };

  const hintId = useId();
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
      <AcquisitionControls
        buffer={buffer}
        settings={settings}
        binding={binding}
        status={status}
        triggerChannels={triggerChannels}
        midpointFor={midpointFor}
      />

      <canvas
        ref={canvasRef}
        role="slider"
        tabIndex={0}
        aria-label={t('ui.sim.scopeLabel')}
        aria-describedby={hintId}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={valueNow}
        aria-valuetext={cursorText}
        style={{ height }}
        className="w-full touch-none rounded-sm border border-line bg-inset focus-visible:border-signal"
        {...handlers}
      />

      {/* How to use the face, for a screen reader: the visible hint goes once a cursor is set. */}
      <span id={hintId} className="sr-only">
        {t('ui.scope.cursorHint')}
      </span>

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
                  style={{ background: traceCss(spec.trace) }}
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
