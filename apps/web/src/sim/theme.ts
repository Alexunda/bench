import type { TraceColour } from '@bench/core';
import { useEffect, useState } from 'react';

/**
 * Getting the four trace colours out of CSS and into a canvas.
 *
 * A canvas cannot read a CSS custom property. `ctx.strokeStyle = 'var(--color-trace-1)'` is
 * not an error, it simply does nothing, and the trace draws in whatever colour was set
 * last. The value has to be resolved through `getComputedStyle` and handed over as a real
 * colour string — and re-resolved whenever the theme changes, or a scope drawn in the dark
 * palette stays dark on a light page.
 */

export const TRACE_TOKENS = [
  '--color-trace-1',
  '--color-trace-2',
  '--color-trace-3',
  '--color-trace-4',
] as const;

export const GRID_TOKEN = '--color-line';
export const FACE_TOKEN = '--color-inset';
export const LABEL_TOKEN = '--color-dim';
/** A reference channel — a clock — draws in the face's own ink, not in a trace colour (ADR 0022). */
export const REFERENCE_TOKEN = '--color-ink';

/**
 * Used when the stylesheet has not resolved: jsdom, where nothing is drawn anyway, and the
 * first paint before CSS arrives. Deliberately one neutral rather than four guessed hexes —
 * duplicating the palette here is how the palette starts disagreeing with itself.
 */
const UNRESOLVED = '#888888';

function readToken(root: Element, token: string): string {
  const value = getComputedStyle(root).getPropertyValue(token).trim();
  return value === '' ? UNRESOLVED : value;
}

export interface ScopePalette {
  readonly traces: readonly string[];
  readonly grid: string;
  readonly face: string;
  readonly label: string;
  readonly reference: string;
}

export function readScopePalette(root: Element): ScopePalette {
  return {
    traces: TRACE_TOKENS.map((token) => readToken(root, token)),
    grid: readToken(root, GRID_TOKEN),
    face: readToken(root, FACE_TOKEN),
    label: readToken(root, LABEL_TOKEN),
    reference: readToken(root, REFERENCE_TOKEN),
  };
}

/** The colour a channel draws in, on a canvas. */
export function traceColour(palette: ScopePalette, trace: TraceColour): string {
  if (trace === 'reference') return palette.reference;
  return palette.traces[trace] ?? palette.label;
}

/** The same, as CSS, for a legend swatch beside the face. */
export function traceCss(trace: TraceColour): string {
  return trace === 'reference' ? `var(${REFERENCE_TOKEN})` : `var(--color-trace-${trace + 1})`;
}

/**
 * The palette, re-read whenever it could have changed.
 *
 * **Watch the DOM, not the store.** The obvious implementation subscribes to the theme
 * preference and re-reads when it changes, and it is wrong: React runs a child's effects
 * before its parent's, and the parent is what stamps `data-theme` on the root element. A
 * palette read from a store update is therefore read *before* the attribute lands, so the
 * canvas keeps drawing the previous theme — a light page with a dark scope face on it.
 *
 * Observing the attribute itself removes the ordering question entirely: the palette is
 * re-read once the thing that decides it has actually changed, whoever changed it.
 *
 * The media query is watched as well, because with the theme set to `system` the attribute
 * never changes at all — only `prefers-color-scheme` does.
 */
export function useScopePalette(): ScopePalette {
  const [palette, setPalette] = useState<ScopePalette>(() =>
    readScopePalette(document.documentElement),
  );

  useEffect(() => {
    const root = document.documentElement;
    const refresh = () => setPalette(readScopePalette(root));
    refresh();

    const observer = new MutationObserver(refresh);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });

    const query = window.matchMedia?.('(prefers-color-scheme: dark)');
    query?.addEventListener('change', refresh);

    return () => {
      observer.disconnect();
      query?.removeEventListener('change', refresh);
    };
  }, []);

  return palette;
}
