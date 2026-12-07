import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

// Read from disk, relative to the package, which is where Vitest runs: it does not process CSS,
// so a `?raw` import of it comes back empty, and `import.meta.url` is not a file URL in jsdom.
const tokens = readFileSync('src/styles/tokens.css', 'utf8');

/**
 * The accessibility pass's contrast check, against the real tokens rather than DESIGN.md's
 * table of them: a palette edit that drops a pair below WCAG AA fails here, in both themes.
 *
 * Text needs 4.5:1 (1.4.3). A trace or a curve is a graphical object and needs 3:1 (1.4.11)
 * against the faces it is drawn on.
 */

type Tokens = Readonly<Record<string, string>>;

function block(pattern: RegExp): Tokens {
  const body = pattern.exec(tokens)?.[1];
  if (body === undefined) throw new Error(`tokens.css: no block matches ${pattern}`);
  return Object.fromEntries(
    [...body.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((match) => [
      match[1],
      match[2]?.toLowerCase(),
    ]),
  ) as Tokens;
}

const dark = block(/@theme \{([\s\S]*?)\n\}/);
const darkExplicit = block(/:root\[data-theme='dark'\] \{([\s\S]*?)\n\}/);
const light = block(/:root\[data-theme='light'\] \{([\s\S]*?)\n\}/);
const lightSystem = block(/:root:not\(\[data-theme='dark'\]\) \{([\s\S]*?)\n {2}\}/);

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5]
    .map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (high + 0.05) / (low + 0.05);
}

const GROUNDS = ['ground', 'panel', 'inset'] as const;
const TEXT = ['ink', 'dim', 'signal', 'caution', 'danger'] as const;
const TRACES = ['trace-1', 'trace-2', 'trace-3', 'trace-4'] as const;

describe.each([
  ['dark', dark],
  ['light', light],
])('%s theme contrast', (_name, theme) => {
  it.each(TEXT.flatMap((text) => GROUNDS.map((ground) => [text, ground] as const)))(
    '%s text on %s clears 4.5:1',
    (text, ground) => {
      expect(contrast(theme[text] ?? '', theme[ground] ?? '')).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(TRACES.flatMap((trace) => GROUNDS.map((ground) => [trace, ground] as const)))(
    '%s on %s clears 3:1 as a graphical object',
    (trace, ground) => {
      expect(contrast(theme[trace] ?? '', theme[ground] ?? '')).toBeGreaterThanOrEqual(3);
    },
  );
});

describe('theme blocks', () => {
  // DESIGN.md: three states resolve, so each theme is written out twice. If the copies drift,
  // one way of choosing a theme gets colours the check above never saw.
  it('states the dark theme identically for "dark" and for the default', () => {
    expect(darkExplicit).toEqual(dark);
  });

  it('states the light theme identically for "light" and for a light OS', () => {
    expect(lightSystem).toEqual(light);
  });

  it('defines every colour in both themes', () => {
    expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
  });
});

describe('contrast', () => {
  it('matches the WCAG reference values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});
