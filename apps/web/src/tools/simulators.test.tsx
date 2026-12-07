import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { parseHash } from '../routing/hash.js';
import { renderWithLocale } from '../test-support/render.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';

/**
 * The three simulators, end to end through `ToolPage`, on their worked examples.
 *
 * jsdom cannot draw, so these assert on everything around the canvas: the static readouts
 * each simulator is compared against, the link to the calculator computing the same quantity,
 * and that nonsense input falls back rather than taking the page down.
 */

function show(id: string, overrides: Record<string, string> = {}, locale: 'da' | 'en' = 'en') {
  const tool = toolById(id);
  if (!tool) throw new Error(`no tool ${id}`);
  const onChange = vi.fn();
  const view = renderWithLocale(
    <ToolPage tool={tool} params={{ ...tool.example, ...overrides }} onParamsChange={onChange} />,
    locale,
  );
  return { onChange, view, tool };
}

function linkTo(toolId: string) {
  const anchor = screen
    .getAllByRole('link')
    .find((element) => element.getAttribute('href')?.startsWith(`#/${toolId}`));
  if (!anchor) throw new Error(`no link to ${toolId}`);
  return parseHash(anchor.getAttribute('href') ?? '');
}

/** A missing dictionary key renders as the key itself, which looks like this. */
const RAW_KEY = /\b(ui|sim|warning|category)\.[a-zA-Z]+\.[a-zA-Z.]+/;

describe.each(['gpio-blink', 'pwm', 'power-bus'])('%s', (id) => {
  it('is filed under simulators', () => {
    expect(toolById(id)?.category).toBe('simulation');
  });

  it('renders its worked example with an oscilloscope', () => {
    expect(() => show(id)).not.toThrow();
    expect(screen.getByRole('slider', { name: 'Oscilloscope trace' })).toBeDefined();
  });

  it.each(['en', 'da'] as const)('leaves no untranslated key on the page in %s', (locale) => {
    const { view } = show(id, {}, locale);
    expect(view.container.textContent ?? '').not.toMatch(RAW_KEY);
  });
});

describe('GPIO blink', () => {
  it('lists the four-line program', () => {
    show('gpio-blink');
    expect(screen.getByText('Set pin high')).toBeDefined();
    expect(screen.getByText('Set pin low')).toBeDefined();
    expect(screen.getAllByText('Wait')).toHaveLength(2);
  });

  it('writes an edited delay into the URL', () => {
    const { onChange } = show('gpio-blink');
    fireEvent.change(screen.getByLabelText('Time high'), { target: { value: '250m' } });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ high: '250m' });
  });

  it('draws the calculator’s on-current: (3.3 − 1.8) / 150 is 10 mA', () => {
    show('gpio-blink');
    expect(screen.getAllByText('10').length).toBeGreaterThan(0);
  });

  it('opens the LED resistor calculator on exactly these numbers', () => {
    show('gpio-blink');
    expect(linkTo('led-resistor')).toEqual({
      toolId: 'led-resistor',
      params: { Vs: '3.3', Vf: '1.8', Rs: '150', IfMax: '0.02' },
    });
  });

  it('shares its LED colours with the calculator', () => {
    const { onChange } = show('gpio-blink');
    fireEvent.click(screen.getByRole('button', { name: 'Blue' }));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ led: 'blue', vf: '3.2V', ifmax: '20m' });
  });

  it('zooms into both edges', () => {
    show('gpio-blink');
    expect(screen.getByRole('img', { name: 'Rising edge' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Falling edge' })).toBeDefined();
  });

  it('warns with the calculator’s own rule when the LED is overdriven', () => {
    show('gpio-blink', { ifmax: '5m' });
    // The readout says it to a screen reader as well; the warning is the one on screen.
    const visible = screen
      .getAllByText(/10.0 mA/)
      .filter((element) => !element.classList.contains('sr-only'));
    expect(visible).toHaveLength(1);
  });

  it('keeps running on the worked example when a delay is zero, and says so', () => {
    expect(() => show('gpio-blink', { high: '0' })).not.toThrow();
    expect(screen.getByText(/do not describe a circuit/)).toBeDefined();
  });
});

describe('PWM', () => {
  it('shows what the eye sees next to what a linear model claims', () => {
    show('pwm');
    expect(screen.getAllByText('what the eye sees').length).toBeGreaterThan(0);
    expect(screen.getAllByText('a linear model').length).toBeGreaterThan(0);
  });

  it('says what an 8-bit timer can actually do with the duty cycle asked for', () => {
    show('pwm', { duty: '10' });
    expect(screen.getByText('An 8-bit timer can do 26/256 of a period: 10.2 %.')).toBeDefined();
  });

  it('links the LED to the resistor calculator', () => {
    show('pwm');
    expect(linkTo('led-resistor').params).toEqual({ Vs: '5', Vf: '1.8', Rs: '220', IfMax: '0.02' });
  });

  it('links the motor to Ohm’s law for its stall current', () => {
    show('pwm', { load: 'motor' });
    expect(linkTo('ohms-law').params).toEqual({ V: '5', R: '2' });
    expect(screen.getAllByText('2').length).toBeGreaterThan(0); // 2.50 A at stall
  });

  /*
   * The link Phase 5 left out on purpose, because RC filters were Phase 7: the filter
   * calculator, on the low-pass variant, with the demo's R and C and asked about the PWM
   * frequency itself.
   */
  it('links its RC filter to the filter calculator, at the PWM frequency', () => {
    show('pwm', { load: 'rc' });
    expect(linkTo('filter')).toEqual({
      toolId: 'filter',
      params: { variant: 'rc-low-pass', R: '10000', C: '0.000001', f: '1000' },
    });
  });

  it('warns when the filter corner is not far enough below the PWM frequency', () => {
    // 10 kΩ and 10 nF: τ = 100 µs, a corner of 1.6 kHz — above a 1 kHz PWM.
    show('pwm', { load: 'rc', c: '10n' });
    expect(screen.getByText(/The corner is only/)).toBeDefined();
  });

  it('clears channel-specific scope settings when the load changes', () => {
    const { onChange } = show('pwm', { tdiv: '0.002', trig: '1', tlvl: '0.5', vdiv1: '0.01' });
    fireEvent.click(screen.getByRole('button', { name: 'RC filter' }));
    const next = onChange.mock.lastCall?.[0] as Record<string, string>;
    expect(next['load']).toBe('rc');
    for (const key of ['tdiv', 'trig', 'tlvl', 'vdiv1']) expect(next).not.toHaveProperty(key);
    // The circuit itself is untouched.
    expect(next['f']).toBe('1k');
  });

  it('keeps running when the duty cycle is impossible, and says so', () => {
    expect(() => show('pwm', { duty: '150' })).not.toThrow();
    expect(screen.getByText(/do not describe a circuit/)).toBeDefined();
  });
});

describe('Power bus', () => {
  it('has a card for each of its three taps', () => {
    show('power-bus');
    expect(screen.getAllByRole('heading', { name: /Tap [ABC]/ })).toHaveLength(3);
  });

  it('warns that the far tap sags into caution when the pulse fires', () => {
    // The worked example: 4.0% at tap C against a 5% tolerance.
    show('power-bus');
    expect(screen.getByText(/Tap C is at .*, 4.0% below the supply/)).toBeDefined();
  });

  it('finds the brownout point', () => {
    show('power-bus');
    expect(screen.getByText(/Tap C browns out at 1.25× the configured load/)).toBeDefined();
  });

  it('opens the conductor calculator on the same cable, with every load lumped at the far end', () => {
    show('power-bus');
    const { params } = linkTo('conductor-drop');
    expect(params['L']).toBe('20');
    expect(params['A']).toBe('2.5');
    expect(params['Vsource']).toBe('12');
    expect(Number(params['I'])).toBeCloseTo(2.99, 2);
  });

  it('gives a load sensible values of its new kind, so "24 Ω" never becomes 24 A', () => {
    const { onChange } = show('power-bus');
    fireEvent.change(screen.getAllByLabelText('Load')[0] as HTMLElement, {
      target: { value: 'current' },
    });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ k1: 'current', v1: '500m' });
  });

  it('swaps the conductor material', () => {
    const { onChange } = show('power-bus');
    fireEvent.click(screen.getByRole('button', { name: 'Aluminium' }));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ rho: '2.65e-8' });
  });

  it('keeps showing the worked example when the cable has no cross-section', () => {
    expect(() => show('power-bus', { area: '0' })).not.toThrow();
    expect(screen.getByText(/do not describe a circuit/)).toBeDefined();
  });
});

describe('signal generator', () => {
  it('links its sine to the waveform calculator, with the same peak', () => {
    show('signal-generator', { amplitude: '5V' });
    expect(linkTo('waveform')).toEqual({
      toolId: 'waveform',
      params: { variant: 'sine', Vp: '5' },
    });
  });
});
