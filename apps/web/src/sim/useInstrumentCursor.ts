import { type KeyboardEvent, type PointerEvent, useState } from 'react';

import { moveCursor } from './cursor.js';

/**
 * The two cursors an instrument face carries, and the pointer and keyboard handling that moves
 * them — shared by the scope and the logic analyser, which measure the same thing: how long
 * something took.
 *
 * Hover moves the live cursor; a click (or Enter) pins a second one where the first is, and the
 * difference between them is the reading. Positions are kept against the width they were taken
 * at, so a resize keeps them where they were on the face.
 */

export interface CursorState {
  readonly x: number | undefined;
  readonly pinned: number | undefined;
  /** The face width the positions were taken against. */
  readonly width: number;
}

const CURSOR_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape']);

export interface InstrumentCursor {
  readonly cursor: CursorState;
  /** Spread onto the canvas. */
  readonly handlers: {
    readonly onPointerMove: (event: PointerEvent<HTMLCanvasElement>) => void;
    readonly onPointerLeave: () => void;
    readonly onClick: () => void;
    readonly onKeyDown: (event: KeyboardEvent<HTMLCanvasElement>) => void;
  };
  /** Where the live cursor sits across the face, 0–100, for the canvas's slider semantics. */
  readonly valueNow: number;
}

export function useInstrumentCursor(): InstrumentCursor {
  const [cursor, setCursor] = useState<CursorState>({ x: undefined, pinned: undefined, width: 0 });

  return {
    cursor,
    handlers: {
      onPointerMove: (event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - rect.left;
        setCursor((current) => ({ ...current, x, width: rect.width }));
      },
      onPointerLeave: () => setCursor((current) => ({ ...current, x: undefined })),
      onClick: () =>
        setCursor((current) => ({
          ...current,
          pinned: current.pinned === undefined ? current.x : undefined,
        })),
      onKeyDown: (event) => {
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
      },
    },
    valueNow:
      cursor.x === undefined || cursor.width === 0
        ? 50
        : Math.round((cursor.x / cursor.width) * 100),
  };
}

/** The live cursor solid, the pinned one dashed, scaled to the face as it is now. */
export function paintCursors(
  context: CanvasRenderingContext2D,
  cursor: CursorState,
  viewport: { readonly width: number; readonly height: number },
  colour: string,
): void {
  const { x, pinned, width } = cursor;
  const scale = width > 0 ? viewport.width / width : 1;
  context.strokeStyle = colour;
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
}

/** The cursor positions in the face's current pixels, for reading the record under them. */
export function cursorPixels(
  cursor: CursorState,
  faceWidth: number,
): { readonly x: number | undefined; readonly pinned: number | undefined } {
  const scale = cursor.width > 0 ? faceWidth / cursor.width : 1;
  return {
    x: cursor.x === undefined ? undefined : cursor.x * scale,
    pinned: cursor.pinned === undefined ? undefined : cursor.pinned * scale,
  };
}
