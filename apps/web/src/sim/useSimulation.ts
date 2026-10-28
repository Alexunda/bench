import {
  createEngine,
  createSignalBuffer,
  type Engine,
  type SignalBuffer,
  type SimModel,
  type TransportState,
} from '@bench/core';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * The render driver: the one place in the app that reads a clock.
 *
 * The kernel takes elapsed time as a parameter and never asks what time it is, which is what
 * keeps it deterministic and testable from plain Node. That has to be paid for somewhere,
 * and this is where — a `requestAnimationFrame` loop that measures how long the last frame
 * took and hands the number to `engine.advanceByWallTime`.
 *
 * **Reduced motion is honoured here, not in CSS.** The global rule in `index.css` zeroes
 * animations and transitions; it cannot touch a canvas or a rAF loop. A simulator that
 * ignored the preference would be the one thing on the page still moving. So a reduced-
 * motion visitor gets the simulator paused, with the transport and single-step fully
 * working — the information is all still reachable, it just does not move on its own.
 */

/**
 * A hard ceiling on steps per frame, for the pathological case: a tab restored after being
 * backgrounded hands back a multi-second frame, and without a cap the engine would try to
 * simulate all of it at once and lock the page.
 */
const MAX_STEPS_PER_FRAME = 200_000;

/**
 * How much of a 16.7 ms frame the simulation may spend, leaving the rest to painting.
 *
 * The acceptance test is 60 fps, and a step count cannot promise that on its own: the PWM
 * motor at 20 kHz costs about five times what the power bus does per step, and a slow laptop
 * costs more than a fast one. So the driver measures what a step actually costs and caps each
 * frame by time. A model too heavy for the speed asked of it then runs slower than asked —
 * and says so — rather than dropping frames.
 */
const FRAME_BUDGET_MS = 8;

/** How long the effective speed is averaged over before it is reported. */
const SPEED_WINDOW_MS = 500;

/**
 * How often the React tree re-renders for DOM readouts.
 *
 * Not every frame. A real bench multimeter updates two or three times a second, and a
 * readout flickering at 60 Hz is both slower and less honest than one that does not. The
 * canvas still draws every frame — it subscribes rather than re-rendering.
 */
const READOUT_INTERVAL_MS = 150;

export interface SimulationHandle {
  readonly engine: Engine;
  readonly buffer: SignalBuffer;
  readonly transport: TransportState;
  readonly playing: boolean;
  readonly speed: number;
  readonly setPlaying: (playing: boolean) => void;
  readonly setSpeed: (speed: number) => void;
  /** Advance while paused. The transport's single-step button. */
  readonly stepBy: (steps: number) => void;
  readonly reset: () => void;
  /** Bumped at `READOUT_INTERVAL_MS`, for anything rendering to the DOM. */
  readonly readoutTick: number;
  /** Called after every frame the engine advanced. For the canvases. */
  readonly subscribe: (listener: () => void) => () => void;
  readonly reducedMotion: boolean;
  /**
   * Simulated seconds per wall second actually achieved while playing, or `undefined` until
   * there is enough to measure. Below the requested speed when the frame budget binds.
   */
  readonly effectiveSpeed: number | undefined;
}

/** Shared with anything else that animates: a charging curve drawing itself, say. */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    // A browser without matchMedia is a browser that will not tell us; assume motion is fine.
    return false;
  }
}

export function useSimulation(options: {
  readonly model: SimModel;
  readonly capacity: number;
  readonly seed?: number;
  readonly speed?: number;
}): SimulationHandle {
  const { model, capacity, seed = 0 } = options;

  const reducedMotion = useMemo(prefersReducedMotion, []);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [speed, setSpeed] = useState(options.speed ?? 1);
  const [readoutTick, setReadoutTick] = useState(0);
  const [effectiveSpeed, setEffectiveSpeed] = useState<number | undefined>(undefined);

  // Rebuilt whenever the model identity changes — a new sine because the user moved the
  // frequency slider is a new run, not a continuation of the old one.
  const { engine, buffer } = useMemo(() => {
    const fresh = createSignalBuffer(model.channels, capacity);
    return { engine: createEngine({ model, buffer: fresh, seed }), buffer: fresh };
  }, [model, capacity, seed]);

  const listeners = useRef(new Set<() => void>());
  const transport = useMemo<TransportState>(() => ({ playing, speed }), [playing, speed]);
  const transportRef = useRef(transport);
  transportRef.current = transport;

  const notify = useCallback(() => {
    for (const listener of listeners.current) listener();
  }, []);

  const subscribe = useCallback((listener: () => void) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    let previous: number | undefined;
    let lastReadout = 0;
    // A guess to start from; the first measured frames replace it within a few hundred ms.
    let costPerStepMs = 1e-4;
    let simulatedWindow = 0;
    let wallWindow = 0;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);

      // The first frame has no previous timestamp to subtract, and a page that has just
      // loaded must not be handed a "frame" measured from the epoch.
      const elapsed = previous === undefined ? 0 : (now - previous) / 1000;
      previous = now;

      const budget = Math.max(
        256,
        Math.min(MAX_STEPS_PER_FRAME, Math.floor(FRAME_BUDGET_MS / costPerStepMs)),
      );
      const started = performance.now();
      const advanced = engine.advanceByWallTime(elapsed, transportRef.current, budget);
      if (advanced === 0) return;

      if (advanced >= 64) {
        const spent = performance.now() - started;
        costPerStepMs = 0.8 * costPerStepMs + 0.2 * (spent / advanced);
      }
      // A frame after the tab was hidden is not evidence of anything; leave it out.
      if (elapsed < 0.25) {
        simulatedWindow += advanced * engine.model.dt;
        wallWindow += elapsed;
        if (wallWindow * 1000 >= SPEED_WINDOW_MS) {
          const measured = simulatedWindow / wallWindow;
          setEffectiveSpeed((current) =>
            current === undefined || Math.abs(current - measured) > 0.02 * measured
              ? measured
              : current,
          );
          simulatedWindow = 0;
          wallWindow = 0;
        }
      }

      notify();
      if (now - lastReadout >= READOUT_INTERVAL_MS) {
        lastReadout = now;
        setReadoutTick((value) => value + 1);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [engine, notify]);

  const stepBy = useCallback(
    (steps: number) => {
      engine.advance(steps);
      notify();
      setReadoutTick((value) => value + 1);
    },
    [engine, notify],
  );

  const reset = useCallback(() => {
    engine.reset();
    notify();
    setReadoutTick((value) => value + 1);
  }, [engine, notify]);

  return {
    engine,
    buffer,
    transport,
    playing,
    speed,
    setPlaying,
    setSpeed,
    stepBy,
    reset,
    readoutTick,
    subscribe,
    reducedMotion,
    effectiveSpeed,
  };
}
