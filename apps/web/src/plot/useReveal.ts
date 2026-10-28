import { useEffect, useState } from 'react';

import { prefersReducedMotion } from '../sim/useSimulation.js';

/**
 * 0 → 1 over `duration` milliseconds, starting again whenever `key` changes: a curve drawing
 * itself the way a capacitor charges, from the left.
 *
 * With reduced motion asked for, it is 1 at once — the curve is there, it just does not draw
 * itself. The global CSS rule cannot do this, because this is requestAnimationFrame, not CSS.
 */
export function useReveal(key: string, duration: number): readonly [number, () => void] {
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0));
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setProgress(1);
      return undefined;
    }

    let frame = 0;
    let start: number | undefined;
    setProgress(0);
    const tick = (now: number) => {
      start ??= now;
      const next = Math.min(1, (now - start) / duration);
      setProgress(next);
      if (next < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, duration, run]);

  return [progress, () => setRun((count) => count + 1)];
}
