import { formatQuantityText, type SignalBuffer } from '@bench/core';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { useLocale } from '../i18n/locale.js';
import { acquire, type AcquisitionStatus, type Frame } from '../sim/acquire.js';
import { type CursorReading, readCursor } from '../sim/cursor.js';
import { logicRuns, timeToX, type Viewport } from '../sim/geometry.js';
import { type ScopeBinding, scopeSettingsKey } from '../sim/scope-settings.js';
import { traceColour, useScopePalette } from '../sim/theme.js';
import { cursorPixels, paintCursors, useInstrumentCursor } from '../sim/useInstrumentCursor.js';
import { useScopeSettings } from '../sim/useScopeSettings.js';
import { AcquisitionControls } from './AcquisitionControls.js';

/**
 * The timing diagram.
 *
 * It reads the same settings as the scope and acquires from the same record, so its window
 * sits on the same instants — trigger on a logic edge and both instruments hold still around
 * it, which is what makes an analog edge and the logic level it produces comparable at all.
 *
 * A logic trace is runs at one level or the other, not a waveform: drawn as a polyline through
 * samples it would round off the very edges a timing diagram exists to show. Canvas, like the
 * scope, and just as tolerant of a null context.
 *
 * **Standing alone.** A simulator whose every channel is a logic level — the flip-flops and
 * counters — has no scope to carry the timebase, the trigger and the cursors, so the analyser
 * carries them itself. They are the same controls on the same URL keys; only where they sit moves.
 * The cursors are what a timing diagram is read with: put one on a clock edge and the other on
 * the counter's top bit, and the difference is the ripple.
 */

const ROW_HEIGHT = 34;
const ROW_GAP = 10;
const SWING = 18;
const READING_INTERVAL_MS = 150;

export function LogicAnalyser({
  buffer,
  subscribe,
  dt,
  binding,
  standalone = false,
}: {
  readonly buffer: SignalBuffer;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dt: number;
  readonly binding: ScopeBinding;
  /** Carry the timebase, trigger and cursors, for a simulator with no scope. */
  readonly standalone?: boolean;
}) {
  const { t } = useLocale();
  const palette = useScopePalette();
  const settings = useScopeSettings(buffer, dt, binding);
  const { cursor, handlers, valueNow } = useInstrumentCursor();
  const [status, setStatus] = useState<AcquisitionStatus>('empty');
  const [reading, setReading] = useState<CursorReading | undefined>(undefined);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<((force?: boolean) => void) | undefined>(undefined);
  const frameRef = useRef<Frame | undefined>(undefined);

  const logic = useMemo(
    () => buffer.channels.flatMap((channel, index) => (channel.kind === 'logic' ? [index] : [])),
    [buffer],
  );

  const drawState = useRef({ palette, settings, buffer, logic, cursor, standalone, dt });
  drawState.current = { palette, settings, buffer, logic, cursor, standalone, dt };

  const height = Math.max(ROW_HEIGHT, logic.length * (ROW_HEIGHT + ROW_GAP));
  const hintId = useId();
  // Read out as one list by a screen reader, in the order the rows are drawn.
  const channelNames = logic
    .map((channel) => buffer.channels[channel])
    .flatMap((spec) => (spec ? [t(spec.labelKey)] : []))
    .join(t('ui.listSeparator'));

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
        channels: state.logic,
        previous: frameRef.current,
      });
      frameRef.current = frame;

      context.fillStyle = state.palette.face;
      context.fillRect(0, 0, viewport.width, viewport.height);

      const stretch = viewport.width / (frame.width || viewport.width);

      state.logic.forEach((channel, row) => {
        const trace = frame.traces.get(channel);
        const spec = state.buffer.channels[channel];
        if (!trace || !spec) return;
        const runs = logicRuns(trace.envelope, {
          width: frame.placement.width,
          height: viewport.height,
        });
        const middle = row * (ROW_HEIGHT + ROW_GAP) + ROW_HEIGHT / 2;
        const highY = middle - SWING / 2;
        const lowY = middle + SWING / 2;

        context.strokeStyle = traceColour(state.palette, spec.trace);
        context.lineWidth = 2;
        context.lineJoin = 'miter';
        context.beginPath();
        runs.forEach((run, i) => {
          const y = run.high ? highY : lowY;
          const from = (frame.placement.startX + run.fromX) * stretch;
          const to = (frame.placement.startX + run.toX) * stretch;
          // The vertical between runs is the edge itself, drawn rather than implied.
          if (i === 0) context.moveTo(from, y);
          else context.lineTo(from, y);
          context.lineTo(to, y);
        });
        context.stroke();
      });

      if (frame.triggerTime !== undefined) {
        const x = timeToX(frame.triggerTime, frame.window, viewport) * stretch;
        context.strokeStyle = state.palette.grid;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(Math.round(x) + 0.5, 0);
        context.lineTo(Math.round(x) + 0.5, viewport.height);
        context.stroke();
      }

      setStatus((previous) => (previous === frame.status ? previous : frame.status));
      if (!state.standalone) return;

      paintCursors(context, state.cursor, viewport, state.palette.label);
      const pixels = cursorPixels(state.cursor, viewport.width);
      const now = performance.now();
      if (pixels.x === undefined) {
        setReading(undefined);
      } else if (force || now - lastReading >= READING_INTERVAL_MS) {
        lastReading = now;
        setReading(
          readCursor({
            frame,
            buffer: state.buffer,
            dt: state.dt,
            x: pixels.x,
            pinnedX: pixels.pinned,
            width: viewport.width,
            channels: state.logic,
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

  const settingsKey = scopeSettingsKey(settings);
  useEffect(() => {
    drawRef.current?.(true);
  }, [palette, settingsKey, buffer, cursor]);

  if (logic.length === 0) return null;

  const midpointFor = () => '0.5';
  const summary = reading
    ? [
        `t ${formatQuantityText(reading.time)}`,
        ...(reading.delta ? [`Δt ${formatQuantityText(reading.delta)}`] : []),
        ...logic.map((channel) => {
          const spec = buffer.channels[channel];
          return `${spec ? t(spec.labelKey) : ''} ${levelText(reading.values.get(channel))}`;
        }),
      ].join(', ')
    : t('ui.scope.noCursor');

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.sim.logic')}
      </figcaption>
      {standalone && (
        <AcquisitionControls
          buffer={buffer}
          settings={settings}
          binding={binding}
          status={status}
          triggerChannels={logic}
          midpointFor={midpointFor}
        />
      )}
      <div className="flex gap-3">
        <ul className="flex flex-col justify-around py-1 font-mono text-[0.6875rem] text-dim">
          {logic.map((channel) => {
            const spec = buffer.channels[channel];
            return spec ? (
              <li key={spec.id} style={{ height: ROW_HEIGHT }} className="flex items-center">
                {t(spec.labelKey)}
              </li>
            ) : null;
          })}
        </ul>
        {standalone ? (
          <canvas
            ref={canvasRef}
            role="slider"
            tabIndex={0}
            aria-label={t('ui.sim.logicLabel')}
            aria-describedby={hintId}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={valueNow}
            aria-valuetext={summary}
            style={{ height }}
            className="min-w-0 flex-1 touch-none rounded-sm border border-line bg-inset focus-visible:border-signal"
            {...handlers}
          />
        ) : (
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={t('ui.sim.logicLabelWith', { channels: channelNames })}
            style={{ height }}
            className="min-w-0 flex-1 rounded-sm border border-line bg-inset"
          />
        )}
      </div>
      {standalone && (
        <span id={hintId} className="sr-only">
          {t('ui.scope.cursorHint')}
        </span>
      )}
      {standalone && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.6875rem] text-dim">
          {reading ? (
            <>
              <span>
                t <span className="tnum text-ink">{formatQuantityText(reading.time)}</span>
              </span>
              {reading.delta && (
                <span>
                  Δt <span className="tnum text-ink">{formatQuantityText(reading.delta)}</span>
                </span>
              )}
              {logic.map((channel) => {
                const spec = buffer.channels[channel];
                const value = reading.values.get(channel);
                return spec ? (
                  <span key={spec.id}>
                    {t(spec.labelKey)} <span className="tnum text-ink">{levelText(value)}</span>
                  </span>
                ) : null;
              })}
            </>
          ) : (
            t('ui.scope.cursorHint')
          )}
        </p>
      )}
    </figure>
  );
}

/** A logic level is a bit, not a number to format: 1, 0, or nothing recorded there. */
function levelText(value: { readonly value: number } | undefined): string {
  if (value === undefined) return '—';
  return value.value >= 0.5 ? '1' : '0';
}
