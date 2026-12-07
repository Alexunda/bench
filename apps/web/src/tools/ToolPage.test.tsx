import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithLocale } from '../test-support/render.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';

const ohmsLaw = toolById('ohms-law')!;

function show(params: Record<string, string>, onChange = vi.fn()) {
  renderWithLocale(<ToolPage tool={ohmsLaw} params={params} onParamsChange={onChange} />, 'en');
  return onChange;
}

describe('ToolPage — the reference tool, end to end', () => {
  it('derives the other two values from any two, with 12 V and 500 mA', () => {
    show({ V: '12V', I: '500m' });

    // The readout splits the mantissa across slots, so the digits are separate nodes.
    expect(screen.getByText('24')).toBeDefined();
    expect(screen.getByText('6')).toBeDefined();

    // Ω and W each appear twice — once as the readout's unit, once inside the rendered
    // formula — which is exactly right, so assert presence rather than uniqueness.
    expect(screen.getAllByText('Ω').length).toBeGreaterThan(0);
    expect(screen.getAllByText('W').length).toBeGreaterThan(0);
  });

  it('shows the work: symbolic form, substituted form and a sentence', () => {
    const { container } = renderWithLocale(
      <ToolPage tool={ohmsLaw} params={{ V: '12V', I: '500m' }} onParamsChange={vi.fn()} />,
      'en',
    );

    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
    expect(
      screen.getByText('Resistance is how much voltage it takes to push one ampere through.'),
    ).toBeDefined();
  });

  it('solves in the other direction too — R and P give V and I', () => {
    show({ R: '24', P: '6' });

    expect(screen.getByText('12')).toBeDefined();
    expect(screen.getAllByText('.0').length).toBeGreaterThan(0);
  });

  it('marks typed values as given and computed ones as derived', () => {
    show({ V: '12V', I: '500m' });

    expect(screen.getAllByText('given')).toHaveLength(2);
    expect(screen.getAllByText('derived')).toHaveLength(2);
  });

  it('suggests a standard value once a resistance is not buyable', () => {
    show({ V: '5V', I: '30m' });
    expect(screen.getByText(/E24 · nearest 160 Ω/)).toBeDefined();
  });

  it('offers a two-resistor pair when one standard value misses by too much', () => {
    show({ V: '5V', I: '30m' });
    expect(screen.getByText(/∥/)).toBeDefined();
  });

  it('warns when the dissipation exceeds the package rating', () => {
    show({ V: '5V', I: '30m', Prating: '125m' });
    expect(screen.getByText(/120% of its rating/)).toBeDefined();
  });

  it('stays quiet when the part is comfortably rated', () => {
    show({ V: '5V', I: '30m', Prating: '1' });
    expect(screen.queryByText(/% of its/)).toBeNull();
  });

  it('reports a parse error on the field rather than throwing mid-keystroke', () => {
    show({ V: '12k7k' });
    expect(screen.getByText('Cannot read that as a number.')).toBeDefined();
  });

  it('refuses a unit of the wrong dimension instead of crashing the page', () => {
    // "5 A" is a perfectly good quantity — just not a voltage. Parsed with only a default unit
    // it reached the solver as amperes, which threw a DimensionError during render and took
    // every calculator down. The parser's expected unit turns it into a field error instead.
    expect(() => show({ V: '5 A', R: '10' })).not.toThrow();
    expect(screen.getByText('Wrong unit for this field.')).toBeDefined();
  });

  it('asks for more input rather than showing an empty derivation', () => {
    show({ V: '12V' });
    expect(screen.getByText('Enter any two values.')).toBeDefined();
  });

  it('pushes a typed value back up so it lands in the URL', () => {
    const onChange = show({ V: '12V', I: '500m' });
    onChange.mockClear();

    fireEvent.change(screen.getByLabelText(/Resistance/), { target: { value: '4k7' } });

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ R: '4k7' }));
  });

  it('loads the worked example when it arrives with nothing set', () => {
    const onChange = show({});
    expect(onChange).toHaveBeenCalledWith(ohmsLaw.example);
  });

  it('renders in Danish without a single English string leaking through', () => {
    renderWithLocale(
      <ToolPage tool={ohmsLaw} params={{ V: '12V', I: '500m' }} onParamsChange={vi.fn()} />,
      'da',
    );

    expect(screen.getByText('Modstand')).toBeDefined();
    expect(screen.getAllByText('udledt').length).toBe(2);
    expect(screen.queryByText('Resistance')).toBeNull();
  });
});
