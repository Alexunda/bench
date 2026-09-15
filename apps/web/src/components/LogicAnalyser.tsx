import { type SignalBuffer } from '@bench/core';
import { useEffect, useMemo, useRef } from 'react';

import { useLocale } from '../i18n/locale.js';
import { acquire, type Frame } from '../sim/acquire.js';
import { logicRuns, timeToX, type Viewport } from '../sim/geometry.js';
import { type ScopeBinding, scopeSettingsKey } from '../sim/scope-settings.js';
import { useScopePalette } from '../sim/theme.js';
import { useScopeSettings } from '../sim/useScopeSettings.js';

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
 */

const ROW_HEIGHT = 34;
const ROW_GAP = 10;
const SWING = 18;

export function LogicAnalyser({
  buffer,
  subscribe,
  dt,
  binding,
}: {
  readonly buffer: SignalBuffer;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dt: number;
  readonly binding: ScopeBinding;
}) {
  const { t } = useLocale();
  const palette = useScopePalette();
  const settings = useScopeSettings(buffer, dt, binding);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<(() => void) | undefined>(undefined);
  const frameRef = useRef<Frame | undefined>(undefined);

  const logic = useMemo(
    () => buffer.channels.flatMap((channel, index) => (channel.kind === 'logic' ? [index] : [])),
    [buffer],
  );

  const drawState = useRef({ palette, settings, buffer, logic });
  drawState.current = { palette, settings, buffer, logic };

  const height = Math.max(ROW_HEIGHT, logic.length * (ROW_HEIGHT + ROW_GAP));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;

    const draw = () => {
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

        context.strokeStyle = state.palette.traces[spec.trace] ?? state.palette.label;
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
    };

    drawRef.current = draw;
    draw();
    const unsubscribe = subscribe(draw);
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => {
      unsubscribe();
      observer.disconnect();
    };
  }, [subscribe]);

  const settingsKey = scopeSettingsKey(settings);
  useEffect(() => {
    drawRef.current?.();
  }, [palette, settingsKey, buffer]);

  if (logic.length === 0) return null;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-dim">
        {t('ui.sim.logic')}
      </figcaption>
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
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('ui.sim.logicLabel')}
          style={{ height }}
          className="min-w-0 flex-1 rounded-sm border border-line bg-inset"
        />
      </div>
    </figure>
  );
}
