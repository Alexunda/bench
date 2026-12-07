import { FARAD, OHM, quantity } from '@bench/core';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ESeriesChip } from '../components/ESeriesChip.js';
import { renderWithLocale } from '../test-support/render.js';
import { exampleFor, activeFace, facesOf, switchVariant } from './faces.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';
import type { ToolVariant } from './types.js';

/**
 * Phase 7a's tools, end to end through `ToolPage`: every variant on its worked example, the
 * pictures under the readouts, switching between variants, and the rule every solve now gets.
 */

const PHASE_7A = [
  'reactance',
  'transient',
  'filter',
  'waveform',
  'thevenin',
  'star-delta',
  'timer-555',
  'zener',
];

/** A missing dictionary key renders as the key itself, which looks like this. */
const RAW_KEY = /\b(ui|variable|relation|warning|category)\.[a-zA-Z0-9]+\.[a-zA-Z0-9.]+/;

function show(id: string, params: Record<string, string>, locale: 'da' | 'en' = 'en') {
  const tool = toolById(id);
  if (!tool) throw new Error(`no tool ${id}`);
  const onChange = vi.fn();
  const view = renderWithLocale(
    <ToolPage tool={tool} params={params} onParamsChange={onChange} />,
    locale,
  );
  return { tool, onChange, view };
}

/** Every face of a tool, as the URL that would open it on its worked example. */
const EVERY_FACE = PHASE_7A.flatMap((id) => {
  const tool = toolById(id);
  if (!tool) throw new Error(`no tool ${id}`);
  return facesOf(tool).map((face) => ({
    id,
    face: 'id' in face ? (face as ToolVariant).id : id,
    params: exampleFor(activeFace(tool, 'id' in face ? { variant: (face as ToolVariant).id } : {})),
  }));
});

describe.each(EVERY_FACE)('$id — $face', ({ id, params }) => {
  it.each(['en', 'da'] as const)('renders its worked example in %s with no raw key', (locale) => {
    const { view } = show(id, params, locale);
    expect(view.container.textContent ?? '').not.toMatch(RAW_KEY);
    expect(view.container.querySelectorAll('.katex').length).toBeGreaterThan(0);
  });

  it('solves its worked example without a warning that the circuit cannot exist', () => {
    const { view } = show(id, params);
    expect(view.container.textContent ?? '').not.toMatch(/no real circuit|no finite value/);
  });
});

describe('the filter tool', () => {
  it('opens on its first variant, with the variant in the URL', () => {
    const { onChange } = show('filter', {});
    expect(onChange).toHaveBeenCalledWith({ variant: 'rc-low-pass', R: '1k', C: '100n', f: '1k' });
  });

  it('opens a link that names only a variant on that variant’s example', () => {
    const { onChange } = show('filter', { variant: 'rl-high-pass' });
    expect(onChange).toHaveBeenCalledWith({
      variant: 'rl-high-pass',
      Lind: '10m',
      R: '100',
      f: '1k',
    });
  });

  it('draws a Bode plot of magnitude and phase', () => {
    show('filter', { variant: 'rc-low-pass', R: '1k', C: '100n', f: '1k' });
    expect(screen.getByRole('img', { name: /Gain in decibels against frequency/ })).toBeDefined();
    expect(screen.getByRole('img', { name: /Phase in degrees against frequency/ })).toBeDefined();
  });

  // 1/(2π · 1 kΩ · 100 nF) = 1.59 kHz. Asked at exactly the corner, both filters pass 1/√2.
  it('reads the gain in decibels as well as as a ratio', () => {
    show('filter', { variant: 'rc-high-pass', R: '1k', C: '100n', f: '1591.55' });
    expect(screen.getAllByText('-3.01 dB').length).toBeGreaterThan(0);
  });

  it('keeps R, C and f when switching from low-pass to high-pass', () => {
    const { onChange } = show('filter', { variant: 'rc-low-pass', R: '4k7', C: '22n', f: '500' });
    fireEvent.click(screen.getByRole('button', { name: 'RC high-pass' }));
    expect(onChange).toHaveBeenCalledWith({
      variant: 'rc-high-pass',
      R: '4k7',
      C: '22n',
      f: '500',
    });
  });

  it('marks the active variant as pressed', () => {
    show('filter', { variant: 'rl-high-pass', Lind: '10m', R: '100', f: '1k' });
    expect(screen.getByRole('button', { name: 'RL high-pass' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'RC low-pass' }).getAttribute('aria-pressed')).toBe(
      'false',
    );
  });

  it('keeps the variant when the form is cleared', () => {
    const { onChange } = show('filter', { variant: 'rl-low-pass', Lind: '10m', R: '100' });
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith({ variant: 'rl-low-pass' });
  });
});

describe('switching variants', () => {
  const waveform = toolById('waveform')!;
  const square = waveform.variants!.find((variant) => variant.id === 'square')!;

  it('carries over a typed peak, so the same wave can be compared across shapes', () => {
    expect(switchVariant({ variant: 'sine', Vp: '3V' }, square)).toEqual({
      variant: 'square',
      Vp: '3V',
    });
  });

  it('falls back to the example rather than leaving the new face over-determined', () => {
    // An RMS typed into the sine is not one of the square's example inputs, so it is dropped.
    expect(switchVariant({ variant: 'sine', Vrms: '7V' }, square)).toEqual({
      variant: 'square',
      Vp: '10V',
    });
  });

  it('opens the first variant for an unknown or missing variant key', () => {
    expect(activeFace(waveform, { variant: 'nope' }).variant?.id).toBe('sine');
    expect(activeFace(waveform, {}).variant?.id).toBe('sine');
  });
});

describe('the transient tool', () => {
  // 10 kΩ and 100 µF: τ = 1 s, and after 1 s the capacitor is at 5·(1 − e⁻¹) = 3.16 V.
  it('charges to 63% after one time constant, and draws the curve', () => {
    show('transient', { variant: 'rc', R: '10k', C: '100u', V0: '0', Vinf: '5V', t: '1' });
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
    expect(screen.getAllByText('.16').length).toBeGreaterThan(0);
    expect(screen.getByRole('img', { name: /Capacitor voltage against time/ })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Draw it again' })).toBeDefined();
  });

  it('says so when the voltage asked about is beyond where the curve is heading', () => {
    show('transient', { variant: 'rc', R: '10k', C: '100u', V0: '0', Vinf: '5V', Vt: '6V' });
    expect(screen.getByText(/no finite value/)).toBeDefined();
  });
});

describe('the Thévenin tool', () => {
  it('draws the network, its equivalent and the power-transfer curve', () => {
    show('thevenin', { variant: 'divider', Vin: '12V', R1: '10k', R2: '10k', R3: '1k', R: '6k' });
    expect(screen.getByRole('img', { name: /A divider of R1 and R2/ })).toBeDefined();
    expect(screen.getByRole('img', { name: /Vth behind Rth/ })).toBeDefined();
    expect(screen.getByRole('img', { name: /Power delivered to the load/ })).toBeDefined();
  });

  // 6 V behind 6 kΩ into 6 kΩ: 3 V and 1.5 mW, exactly the maximum.
  it('labels the load with the subscript a textbook uses', () => {
    const { view } = show('thevenin', {
      variant: 'divider',
      Vin: '12V',
      R1: '10k',
      R2: '10k',
      R3: '1k',
      R: '6k',
    });
    const text = view.container.textContent ?? '';
    expect(text).toMatch(/Load resistance/);
    expect(text).toMatch(/Power in the load/);
  });
});

describe('the 555 tool', () => {
  it('designs RA and RB from a frequency and a duty cycle', () => {
    const { onChange } = show('timer-555', { variant: 'astable', RA: '1k', RB: '10k', C: '10u' });
    fireEvent.click(screen.getByRole('button', { name: 'Design from f and D' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ RA: '', RB: '', C: '10n', f: '1k', duty: '60' }),
    );
  });

  it('refuses a duty cycle under 50% in so many words', () => {
    show('timer-555', { variant: 'astable', C: '10n', f: '1k', duty: '40' });
    expect(screen.getByText(/no real circuit can have/)).toBeDefined();
  });
});

describe('the rule every solve gets', () => {
  // 2 V cannot drive a 3 V LED. Before Phase 7 the tool showed Rs = −50 Ω and said nothing.
  it('flags an LED resistor that would have to be negative', () => {
    show('led-resistor', { Vs: '2V', Vf: '3V', If: '20m' });
    expect(screen.getByText(/-50.0 Ω, -20.0 mW, which no real circuit can have/)).toBeDefined();
  });

  it('says nothing about a negative rail, which is an ordinary thing to divide', () => {
    const { view } = show('voltage-divider', { Vin: '-12V', R1: '10k', R2: '10k' });
    expect(view.container.textContent ?? '').not.toMatch(/no real circuit/);
  });
});

describe('E-series pairs for a capacitor', () => {
  /*
   * The pair search combines values the way resistors do. 1.65 in E6 is 3.3 ∥ 3.3 for two
   * resistors — and two 3.3 µF capacitors make 1.65 µF in series, not in parallel.
   */
  it('labels the same pair with the connection that actually gives the value', () => {
    renderWithLocale(<ESeriesChip value={quantity(1.65e3, OHM)} series="E6" />, 'en');
    const resistor = screen.getByText(/→/).textContent ?? '';
    expect(resistor).toBe('or 3.30 kΩ ∥ 3.30 kΩ → 1.65 kΩ (0.00%)');

    renderWithLocale(<ESeriesChip value={quantity(1.65e-6, FARAD)} series="E6" />, 'en');
    const capacitor = screen.getAllByText(/→/)[1]?.textContent ?? '';
    expect(capacitor).toBe('or 3.30 µF + 3.30 µF → 1.65 µF (0.00%)');
  });
});
