import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { parseHash } from '../routing/hash.js';
import { renderWithLocale } from '../test-support/render.js';
import { presetGroups } from './faces.js';
import { LOGIC_FAMILIES, LOGIC_FAMILY_PRESETS } from './presets/logic-families.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';

/**
 * The 02138 tools, end to end through `ToolPage`, on their worked examples and on the inputs that
 * matter: the overflow the number tool exists to show, the cover the K-map draws, a family pair
 * with no margin, the counter's settling time and the link that carries it to the calculator.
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

/** The last params the page asked for. */
function lastParams(onChange: ReturnType<typeof vi.fn>): Record<string, string> {
  return onChange.mock.calls.at(-1)?.[0] as Record<string, string>;
}

/** A missing dictionary key renders as the key itself, which looks like this. */
const RAW_KEY = /\b(ui|sim|warning|category|digital|relation|variable)\.[a-zA-Z]+\.[a-zA-Z.]+/;

const DIGITAL_TOOLS = [
  'number-bases',
  'logic-gates',
  'boolean-function',
  'fan-out',
  'clock-timing',
  'flip-flops',
];

describe.each(DIGITAL_TOOLS)('%s', (id) => {
  it('belongs to 02138', () => {
    expect(toolById(id)?.courses).toEqual(['02138']);
  });

  it.each(['en', 'da'] as const)('renders its example with no untranslated key in %s', (locale) => {
    const { view } = show(id, {}, locale);
    expect(view.container.textContent ?? '').not.toMatch(RAW_KEY);
  });
});

describe('number bases', () => {
  it('shows the same bits both ways: 1001 1100 is 156 and −100', () => {
    show('number-bases');
    expect(screen.getByDisplayValue('1001 1100')).toBeDefined();
    expect(screen.getByDisplayValue('9C')).toBeDefined();
    expect(screen.getByText('156')).toBeDefined();
    expect(screen.getAllByText('-100').length).toBeGreaterThan(0);
  });

  it('sign-extends to sixteen bits without changing the value', () => {
    show('number-bases');
    expect(screen.getByText('1111 1111 1001 1100')).toBeDefined();
    expect(screen.getByText(/so -100 stays -100/)).toBeDefined();
  });

  it('overflows −100 + −100 in eight signed bits, with a carry out as well', () => {
    show('number-bases');
    expect(screen.getByText('0011 1000')).toBeDefined();
    const flag = (name: string) =>
      screen.getByText(name).parentElement?.querySelector('.font-mono.text-sm.text-ink')
        ?.textContent;
    expect(flag('V')).toBe('1');
    expect(flag('C')).toBe('1');
    expect(flag('N')).toBe('0');
    expect(screen.getByText(/Read signed, the result is wrong/)).toBeDefined();
  });

  it('flips a bit when it is pressed, writing the word back in the base it was typed in', () => {
    const { onChange } = show('number-bases');
    fireEvent.click(screen.getByRole('button', { name: 'Bit 0: 0' }));
    // 1001 1101 is −99.
    expect(lastParams(onChange)['text']).toBe('-99');
  });

  it.each([
    [{ base: '2', text: '1021' }, /“2” is not a digit in base 2/],
    [{ base: '16', text: '1FF' }, /more than 8 bits/],
    [{ base: '10', text: '200' }, /it holds -128 to 127/],
    [{ base: '10', text: '-5', sign: 'unsigned' }, /cannot be negative/],
    [{ base: '10', text: '' }, /Type a value/],
  ])('says what is wrong with %o', (overrides, message) => {
    show('number-bases', overrides);
    expect(screen.getByText(message)).toBeDefined();
  });

  it('says what is wrong in Danish too', () => {
    show('number-bases', { base: '2', text: '12' }, 'da');
    expect(screen.getByText(/er ikke et ciffer i grundtal 2/)).toBeDefined();
  });
});

describe('logic gates', () => {
  it('outputs 0 from a NAND with both inputs high, and lights that row', () => {
    const { view } = show('logic-gates');
    expect(screen.getByRole('status').textContent).toContain('0');
    const current = view.container.querySelector('tr[aria-current="true"]');
    expect(current?.textContent).toBe('110');
  });

  it('toggles an input when it is pressed', () => {
    const { onChange } = show('logic-gates');
    fireEvent.click(screen.getByRole('button', { name: 'Input A, now 1' }));
    expect(lastParams(onChange)['in']).toBe('01');
  });

  it('carries its expression to the truth table and K-map tool', () => {
    show('logic-gates');
    const anchor = screen.getByRole('link', { name: /truth table and Karnaugh map/ });
    const route = parseHash(anchor.getAttribute('href') ?? '');
    expect(route.toolId).toBe('boolean-function');
    expect(route.params['expr']).toBe("(AB)'");
  });

  it('explains multi-input XOR as parity', () => {
    show('logic-gates', { gate: 'xor', n: '3', in: '111' });
    expect(screen.getByText(/odd parity/)).toBeDefined();
    expect(screen.getByRole('status').textContent).toContain('1');
  });
});

describe('truth table, expression and Karnaugh map', () => {
  it('draws the example’s minimal cover, two groups, each named by its term', () => {
    const { view } = show('boolean-function');
    expect(view.container.querySelectorAll('svg rect').length).toBeGreaterThanOrEqual(2);
    // The expression field shows the minimal SOP of the table.
    expect(screen.getByDisplayValue("A'B' + CD")).toBeDefined();
  });

  it('cycles a cell 0 → 1 → x → 0, making the table the function', () => {
    const { onChange } = show('boolean-function');
    fireEvent.click(screen.getAllByRole('button', { name: 'Row 4, output 0' })[0] as HTMLElement);
    expect(lastParams(onChange)['table']).toBe('x1x11x0100010001');
    expect(lastParams(onChange)['expr']).toBeUndefined();
  });

  it('takes a typed expression as the function', () => {
    show('boolean-function', { table: '', n: '', expr: 'AB + AC' });
    expect(screen.getByDisplayValue('AB + AC')).toBeDefined();
    // Three variables, A·(B + C): row 7 is 1, row 3 is not.
    expect(screen.getAllByRole('button', { name: 'Row 7, output 1' }).length).toBe(2);
    expect(screen.getAllByRole('button', { name: 'Row 3, output 0' }).length).toBe(2);
    expect(screen.queryByText(/Showing the minimal sum/)).toBeNull();
  });

  it.each([
    ['A + + B', /is not part of an expression|nothing on one side/],
    ['(A + B', /has no partner/],
    ['ABCDE', /At most 4 variables/],
    ['A +', /stops before it is finished|nothing on one side/],
  ])('says what is wrong with %j', (expr, message) => {
    show('boolean-function', { table: '', expr });
    expect(screen.getByText(message)).toBeDefined();
  });
});

describe('fan-out and logic levels', () => {
  it('lets a 74HC output drive ten 74LS inputs, limited by their low-level current', () => {
    show('fan-out');
    expect(screen.queryByRole('alert')).toBeNull();
    // N_L = 4 mA / 0.4 mA, N_H = 4 mA / 20 µA.
    expect(screen.getAllByText('10').length).toBeGreaterThan(0);
    expect(screen.getAllByText('200').length).toBeGreaterThan(0);
  });

  it('finds no high-level margin from a 74LS output into a 74HC input', () => {
    const ls = LOGIC_FAMILIES.find((family) => family.id === 'ls');
    const hc = LOGIC_FAMILIES.find((family) => family.id === 'hc');
    show('fan-out', { ...ls?.output, ...hc?.input });
    expect(screen.getByText(/No high noise margin/)).toBeDefined();
  });

  it('warns when an output drives more inputs than it can hold', () => {
    show('fan-out', { loads: '20' });
    expect(screen.getByText(/20 inputs on an output that can hold 10/)).toBeDefined();
  });

  it('groups its presets into a driver row and a receiver row', () => {
    const rows = presetGroups(LOGIC_FAMILY_PRESETS);
    expect(rows.map((row) => row.group?.en)).toEqual(['Driver', 'Receiver']);
    expect(rows.map((row) => row.presets.length)).toEqual([4, 4]);
    show('fan-out');
    expect(screen.getByRole('group', { name: 'Driver' })).toBeDefined();
    const pressed = screen
      .getAllByRole('button', { pressed: true })
      .map((button) => button.textContent);
    // 74HC and 74HCT outputs guarantee the same figures, so both read as chosen — which is true.
    expect(pressed).toEqual(['74HC', '74HCT', '74LS']);
  });
});

describe('clock timing', () => {
  it('adds three gate delays into the critical path and a clock period of 138 ns', () => {
    // A tool with variants keeps its examples on them, so the page is handed one.
    const { view } = show('clock-timing', {
      variant: 'synchronous',
      tpdList: '23n|23n|23n',
      tcq: '44n',
      tsu: '25n',
    });
    const text = view.container.textContent ?? '';
    expect(text).toMatch(/69\.0\s*ns/);
    expect(text).toMatch(/138\s*ns/);
    expect(text).toMatch(/7\.25\s*MHz/);
  });

  it('gives the ripple counter’s settling time on its own variant', () => {
    show('clock-timing', { variant: 'ripple', n: '4', tpd: '20n' });
    expect(screen.getAllByText('80').length).toBeGreaterThan(0);
  });
});

describe('flip-flops and counters', () => {
  it('runs the ripple counter on a logic analyser that carries its own controls', () => {
    show('flip-flops');
    expect(screen.getByRole('slider', { name: 'Logic timing diagram' })).toBeDefined();
    expect(screen.getByLabelText('Time/div')).toBeDefined();
    expect(screen.getAllByText('CLK').length).toBeGreaterThan(0);
  });

  it('gives the settling time the ripple relation gives, and links to it', () => {
    show('flip-flops');
    expect(screen.getAllByText('80').length).toBeGreaterThan(0);
    const anchor = screen.getByRole('link', { name: /timing calculator/ });
    const route = parseHash(anchor.getAttribute('href') ?? '');
    expect(route.toolId).toBe('clock-timing');
    expect(route.params).toMatchObject({ variant: 'ripple', n: '4', tpd: '2e-8' });
  });

  it('says when the clock is too fast for the count ever to settle', () => {
    show('flip-flops', { f: '20M' });
    expect(screen.getByText(/never show a settled count/)).toBeDefined();
  });

  it('shows a flip-flop’s characteristic table instead of the counter readouts', () => {
    show('flip-flops', { circuit: 'jk' });
    expect(screen.getByText('Characteristic table')).toBeDefined();
    expect(screen.getByText('Q̄ (toggles)')).toBeDefined();
    expect(screen.queryByRole('link', { name: /timing calculator/ })).toBeNull();
  });

  it('zooms onto the carry: twenty nanoseconds a division, triggered on Q3', () => {
    const { onChange } = show('flip-flops');
    fireEvent.click(screen.getByRole('button', { name: 'Zoom onto the carry into Q3' }));
    expect(lastParams(onChange)).toMatchObject({
      tdiv: '2e-8',
      trig: '4',
      slope: 'rising',
      tmode: 'normal',
    });
  });

  it('keeps the default running when a pattern is not bits, and says so', () => {
    show('flip-flops', { circuit: 'd', D: '01x' });
    expect(screen.getByText(/worked example/i)).toBeDefined();
  });
});
