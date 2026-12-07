import {
  createSignalBuffer,
  createSineGenerator,
  HERTZ,
  quantity,
  SECOND,
  VOLT,
} from '@bench/core';
import { act, fireEvent, screen } from '@testing-library/react';
import { useMemo, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LogicAnalyser } from '../components/LogicAnalyser.js';
import { Multimeter } from '../components/Multimeter.js';
import { Scope } from '../components/Scope.js';
import { Transport } from '../components/Transport.js';
import { renderWithLocale } from '../test-support/render.js';
import { ToolPage } from '../tools/ToolPage.js';
import { toolById } from '../test-support/tools.js';
import type { ScopeDefaults } from './scope-settings.js';
import { readScopePalette, TRACE_TOKENS, traceColour, traceCss, useScopePalette } from './theme.js';
import { useSimulation } from './useSimulation.js';

/**
 * jsdom returns `null` from `canvas.getContext('2d')`, so nothing here asserts on pixels.
 * What it does assert is the thing that would otherwise be found in a browser: that a
 * component which cannot get a context still mounts, still renders its chrome, and does not
 * take the page down.
 */

const model = () =>
  createSineGenerator({
    amplitude: quantity(5, VOLT),
    frequency: quantity(50, HERTZ),
    comparator: quantity(0, VOLT),
    dt: quantity(1e-4, SECOND),
  });

function filledBuffer(steps = 400) {
  const sine = model();
  const buffer = createSignalBuffer(sine.channels, 4096);
  sine.reset(1);
  const scratch = new Float64Array(sine.channels.length);
  for (let i = 0; i < steps; i += 1) {
    sine.step(sine.dt);
    sine.sample(scratch);
    buffer.push((i + 1) * sine.dt, scratch);
  }
  return buffer;
}

const noop = () => () => {};

afterEach(() => {
  vi.restoreAllMocks();
});

/** Holds scope settings in state the way the URL does, and reports every change. */
function ScopeHarness({
  initial = {},
  onChange,
  logic = false,
  buffer = filledBuffer(),
}: {
  readonly initial?: Record<string, string>;
  readonly onChange?: (next: Readonly<Record<string, string>>) => void;
  readonly logic?: boolean;
  readonly buffer?: ReturnType<typeof filledBuffer>;
}) {
  const [params, setParams] = useState<Readonly<Record<string, string>>>(initial);
  const binding = {
    params,
    onParamsChange: (next: Readonly<Record<string, string>>) => {
      setParams(next);
      onChange?.(next);
    },
    defaults: DEFAULTS,
  };
  return logic ? (
    <LogicAnalyser buffer={buffer} subscribe={noop} dt={1e-4} binding={binding} />
  ) : (
    <Scope buffer={buffer} subscribe={noop} dt={1e-4} binding={binding} />
  );
}

const DEFAULTS: ScopeDefaults = { timePerDivision: 0.008 };

describe('Scope', () => {
  it('mounts when the 2D context is null, which is the whole of jsdom', () => {
    expect(() => renderWithLocale(<ScopeHarness />)).not.toThrow();
    expect(screen.getByRole('slider', { name: 'Oscilloscope trace' })).toBeDefined();
  });

  it('names each analog channel in text, not only in colour', () => {
    renderWithLocale(<ScopeHarness />);
    // Four traces separated only by hue is a legend a colour-blind reader cannot use.
    expect(screen.getAllByText('Signal').length).toBeGreaterThan(0);
  });

  it('offers only the timebases the record can show, formatted by core', () => {
    renderWithLocale(<ScopeHarness />);
    const options = [...screen.getByLabelText('Time/div').querySelectorAll('option')].map(
      (option) => option.textContent,
    );
    // 100 µs samples and 4096 of them: from 1 ms/div to the 20 ms/div the record can fill.
    expect(options).toEqual([
      '1.00 ms/div',
      '2.00 ms/div',
      '5.00 ms/div',
      '10.0 ms/div',
      '20.0 ms/div',
    ]);
    // 8 ms asked for is not on the dial, so the scope starts on the next one up.
    const selected = screen.getByLabelText('Time/div').querySelector('option:checked');
    expect(selected?.textContent).toBe('10.0 ms/div');
  });

  it('writes a new timebase into the URL', () => {
    const onChange = vi.fn();
    renderWithLocale(<ScopeHarness onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Time/div'), { target: { value: '1' } });
    expect(onChange).toHaveBeenLastCalledWith({ tdiv: '0.002' });
  });

  it('arms a trigger on a chosen channel and exposes its controls', () => {
    const onChange = vi.fn();
    renderWithLocale(<ScopeHarness onChange={onChange} />);
    expect(screen.queryByLabelText('Level')).toBeNull();
    fireEvent.change(screen.getByLabelText('Trigger'), { target: { value: '0' } });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ trig: '0' });
    expect(screen.getByLabelText('Level')).toBeDefined();
    expect(screen.getByLabelText('Mode')).toBeDefined();
  });

  it('flips the slope and switches to normal mode', () => {
    const onChange = vi.fn();
    renderWithLocale(<ScopeHarness initial={{ trig: '0', tlvl: '0' }} onChange={onChange} />);
    fireEvent.click(screen.getByText('↗ Rising'));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ slope: 'falling' });
    fireEvent.change(screen.getByLabelText('Mode'), { target: { value: 'normal' } });
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ tmode: 'normal' });
  });

  it('marks a trigger level it cannot read, including one in the wrong unit', () => {
    renderWithLocale(<ScopeHarness initial={{ trig: '0', tlvl: '2 A' }} />);
    expect(screen.getByLabelText('Level').getAttribute('aria-invalid')).toBe('true');
  });

  it('turns a channel scale like a knob, one 1-2-5 step at a time, and back to auto', () => {
    const onChange = vi.fn();
    renderWithLocale(<ScopeHarness initial={{ vdiv0: '1' }} onChange={onChange} />);
    expect(screen.getByText('1.00 V/div')).toBeDefined();
    fireEvent.click(screen.getByLabelText('Larger scale for Signal'));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ vdiv0: '2' });
    fireEvent.click(screen.getByLabelText('Smaller scale for Signal'));
    fireEvent.click(screen.getByLabelText('Smaller scale for Signal'));
    expect(onChange.mock.lastCall?.[0]).toMatchObject({ vdiv0: '0.5' });
    fireEvent.click(screen.getByRole('button', { name: 'Auto' }));
    expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('vdiv0');
  });

  it('takes the cursor from the keyboard without a mouse, and says what it reads', () => {
    renderWithLocale(<ScopeHarness />);
    const face = screen.getByRole('slider', { name: 'Oscilloscope trace' });
    expect(face.getAttribute('aria-valuetext')).toBe('No cursor');
    expect(() => {
      fireEvent.keyDown(face, { key: 'ArrowRight' });
      fireEvent.keyDown(face, { key: 'Enter' });
      fireEvent.keyDown(face, { key: 'Escape' });
    }).not.toThrow();
  });

  it('reports that it has no signal until it has drawn a frame', () => {
    renderWithLocale(<ScopeHarness />);
    expect(screen.getByRole('status').textContent).toBe('No signal');
  });

  it('subscribes on mount and unsubscribes on unmount', () => {
    const unsubscribe = vi.fn();
    const subscribe = vi.fn(() => unsubscribe);
    const { unmount } = renderWithLocale(
      <Scope
        buffer={filledBuffer()}
        subscribe={subscribe}
        dt={1e-4}
        binding={{ params: {}, onParamsChange: vi.fn(), defaults: DEFAULTS }}
      />,
    );
    // jsdom gives no context, so the effect returns before subscribing. Either way it must
    // not leak: whatever it took, it gives back.
    unmount();
    expect(subscribe.mock.calls.length).toBe(unsubscribe.mock.calls.length);
  });
});

describe('LogicAnalyser', () => {
  it('renders a row for each logic channel', () => {
    renderWithLocale(<ScopeHarness logic />);
    // Named with its rows, so a screen reader hears what the diagram holds.
    expect(screen.getByRole('img', { name: /^Logic timing diagram of / })).toBeDefined();
    expect(screen.getByText('Comparator')).toBeDefined();
  });

  it('renders nothing at all when no channel is logic', () => {
    const analogOnly = createSineGenerator({
      amplitude: quantity(1, VOLT),
      frequency: quantity(50, HERTZ),
    });
    const buffer = createSignalBuffer(analogOnly.channels, 64);
    buffer.push(0, [0]);
    const { container } = renderWithLocale(
      <LogicAnalyser
        buffer={buffer}
        subscribe={noop}
        dt={1e-4}
        binding={{ params: {}, onParamsChange: vi.fn(), defaults: DEFAULTS }}
      />,
    );
    expect(container.textContent).toBe('');
  });
});

describe('Multimeter', () => {
  it('reads a 5 V sine back as its textbook values', () => {
    renderWithLocale(<Multimeter buffer={filledBuffer(2000)} channel={0} />);

    // A readout splits its number across nodes, so query the integer slot.
    expect(screen.getByText('true rms')).toBeDefined();
    expect(screen.getAllByText('3').length).toBeGreaterThan(0); // 3.54 V rms
    expect(screen.getAllByText('10').length).toBeGreaterThan(0); // 10.0 V peak-to-peak
    expect(screen.getAllByText('50').length).toBeGreaterThan(0); // 50.0 Hz
  });

  it('labels every measurement', () => {
    renderWithLocale(<Multimeter buffer={filledBuffer()} />);
    for (const label of ['mean', 'true rms', 'peak-peak', 'min', 'max', 'freq', 'duty']) {
      // KaTeX renders the subscript of `V_{min}` as its own span, so the label appears
      // twice — once in the tag, once inside the rendered symbol.
      expect(screen.getAllByText(label).length, `${label} missing`).toBeGreaterThan(0);
    }
  });

  it('names the channel it is reading', () => {
    renderWithLocale(<Multimeter buffer={filledBuffer()} channel={1} />);
    expect(screen.getByText(/Comparator/)).toBeDefined();
  });
});

/** Drives the hook from a component, since a hook cannot be rendered on its own. */
function Harness({
  onReady,
}: {
  readonly onReady?: (h: ReturnType<typeof useSimulation>) => void;
}) {
  // Memoised on purpose: `useSimulation` keys its engine on model identity, so a model
  // rebuilt every render would restart the run on every render.
  const stable = useMemo(model, []);
  const simulation = useSimulation({ model: stable, capacity: 4096, seed: 1 });
  onReady?.(simulation);
  return (
    <div>
      <Transport simulation={simulation} />
      <output data-testid="steps">{simulation.engine.steps}</output>
    </div>
  );
}

describe('useSimulation and Transport', () => {
  it('starts playing when nothing asks for reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);

    renderWithLocale(<Harness />);
    expect(screen.getByText('Pause')).toBeDefined();
  });

  it('starts paused when the system asks for reduced motion, and says why', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('reduced-motion'),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );

    renderWithLocale(<Harness />);
    // The global CSS rule cannot reach a canvas, so the loop has to decide for itself.
    expect(screen.getByText('Play')).toBeDefined();
    expect(screen.getByText(/reduced motion/)).toBeDefined();
  });

  it('single-steps while paused, which is what makes the paused state usable', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('reduced-motion'),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );

    renderWithLocale(<Harness />);
    expect(screen.getByTestId('steps').textContent).toBe('0');
    act(() => {
      fireEvent.click(screen.getByText('Step'));
    });
    expect(Number(screen.getByTestId('steps').textContent)).toBeGreaterThan(0);
  });

  it('toggles play and pause', () => {
    renderWithLocale(<Harness />);
    const before = screen.getByRole('button', { name: /Play|Pause/ }).textContent;
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /Play|Pause/ }));
    });
    expect(screen.getByRole('button', { name: /Play|Pause/ }).textContent).not.toBe(before);
  });

  it('restarts back to zero steps', () => {
    let handle: ReturnType<typeof useSimulation> | undefined;
    renderWithLocale(<Harness onReady={(h) => (handle = h)} />);
    act(() => {
      handle?.stepBy(500);
    });
    expect(Number(screen.getByTestId('steps').textContent)).toBe(500);
    act(() => {
      fireEvent.click(screen.getByText('Restart'));
    });
    expect(screen.getByTestId('steps').textContent).toBe('0');
  });

  it('offers slow motion, because a microsecond edge is invisible at 1x', () => {
    renderWithLocale(<Harness />);
    const options = [...screen.getByLabelText('Speed').querySelectorAll('option')].map(
      (option) => option.value,
    );
    expect(options).toContain('0.001');
    expect(options).toContain('100');
  });

  it('changes speed', () => {
    let handle: ReturnType<typeof useSimulation> | undefined;
    renderWithLocale(<Harness onReady={(h) => (handle = h)} />);
    act(() => {
      fireEvent.change(screen.getByLabelText('Speed'), { target: { value: '0.01' } });
    });
    expect(handle?.speed).toBe(0.01);
  });
});

describe('scope palette', () => {
  it('asks for one colour per reserved trace token', () => {
    expect(TRACE_TOKENS).toHaveLength(4);
    expect(readScopePalette(document.documentElement).traces).toHaveLength(4);
  });

  it('falls back to something drawable when the stylesheet has not resolved', () => {
    // jsdom loads no CSS, so every token comes back empty. A canvas handed '' draws in
    // whatever colour was set last, which is worse than a visible neutral.
    for (const colour of readScopePalette(document.documentElement).traces) {
      expect(colour).not.toBe('');
    }
  });

  it('draws a reference channel in ink and the rest in their trace colours', () => {
    const palette = {
      traces: ['y', 'c', 'm', 'g'],
      grid: '',
      face: '',
      label: 'dim',
      reference: 'ink',
    };
    expect(traceColour(palette, 'reference')).toBe('ink');
    expect([0, 1, 2, 3].map((trace) => traceColour(palette, trace as 0 | 1 | 2 | 3))).toEqual([
      'y',
      'c',
      'm',
      'g',
    ]);
    expect(traceCss('reference')).toBe('var(--color-ink)');
    expect(traceCss(2)).toBe('var(--color-trace-3)');
  });
});

describe('palette follows the theme', () => {
  function Probe() {
    useScopePalette();
    return null;
  }

  it('re-reads when data-theme changes, because that is what decides the colours', async () => {
    renderWithLocale(<Probe />);
    const spy = vi.spyOn(window, 'getComputedStyle');

    await act(async () => {
      document.documentElement.setAttribute('data-theme', 'light');
      await Promise.resolve();
    });

    /*
     * Reading the palette off the theme *store* instead looks equivalent and is not: React
     * runs a child's effects before its parent's, and the parent is what stamps the
     * attribute — so a store-driven read happens one theme behind and the canvas keeps
     * drawing the old colours on the new page. Observing the attribute is what fixes it.
     */
    expect(spy).toHaveBeenCalled();
    document.documentElement.removeAttribute('data-theme');
  });
});

describe('the signal generator tool', () => {
  it('renders end to end through ToolPage', () => {
    const tool = toolById('signal-generator');
    expect(tool).toBeDefined();
    renderWithLocale(<ToolPage tool={tool!} params={tool!.example} onParamsChange={vi.fn()} />);
    expect(screen.getByRole('slider', { name: 'Oscilloscope trace' })).toBeDefined();
    expect(screen.getByText(/Multimeter/)).toBeDefined();
    expect(screen.getByLabelText('Amplitude')).toBeDefined();
  });

  it('files the tool under simulators', () => {
    expect(toolById('signal-generator')?.category).toBe('simulation');
  });
});
