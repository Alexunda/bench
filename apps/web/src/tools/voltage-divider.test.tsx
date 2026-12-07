import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithLocale } from '../test-support/render.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';

const divider = toolById('voltage-divider')!;

function show(params: Record<string, string>, locale: 'da' | 'en' = 'en') {
  const onChange = vi.fn();
  renderWithLocale(<ToolPage tool={divider} params={params} onParamsChange={onChange} />, locale);
  return onChange;
}

/** Three equal 10 kΩ resistors: unloaded says 5 V, the real tap sits at 3.33 V. */
const TEXTBOOK = { Vin: '10V', R1: '10k', R2: '10k', RL: '10k' };

describe('voltage divider — the loaded case is the point', () => {
  it('shows the unloaded tap and the loaded tap together, never the unloaded one alone', () => {
    show(TEXTBOOK);

    // "5" is the integer slot of both Vout (5.00 V) and R2eff (5.00 kΩ).
    expect(screen.getAllByText('5').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('3')).toBeDefined(); // VoutLoaded, 3.33 V
    expect(screen.getByText('.33')).toBeDefined();
  });

  it('states the error the unloaded formula introduces, as a readout rather than an inference', () => {
    show(TEXTBOOK);

    expect(screen.getByText('-33')).toBeDefined();
    expect(screen.getAllByText('%').length).toBeGreaterThan(0);
  });

  it('shows the parallel combination that causes it', () => {
    show(TEXTBOOK);

    // R2 ∥ RL = 5 kΩ, which is why the tap moved.
    const fiveK = screen.getAllByText('5');
    expect(fiveK.length).toBeGreaterThan(1);
    expect(screen.getAllByText('kΩ').length).toBeGreaterThan(0);
  });

  it('warns that the unloaded formula is misleading for this load', () => {
    show(TEXTBOOK);
    expect(screen.getByText(/only 1.0× the lower resistor/)).toBeDefined();
  });

  it('stays quiet, and reports a negligible error, for a load far above the lower leg', () => {
    show({ ...TEXTBOOK, RL: '10M' });

    // "Lower resistor" is also the R2 field label, so match the warning's own wording.
    expect(screen.queryByText(/only .+× the lower resistor/)).toBeNull();

    // A 1000× load still moves the tap, just not enough to matter: -0.05%.
    expect(screen.getByText('-0')).toBeDefined();
    expect(screen.getAllByText('%').length).toBeGreaterThan(0);
  });

  it('solves backwards: which lower resistor gives the tap I want', () => {
    show({ Vin: '10V', Vout: '2V', R1: '8k' });

    // R2 must be 2 kΩ, which shares its integer slot with the 2 V tap.
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('kΩ').length).toBeGreaterThan(0);
  });

  it('names the variable and formats both values when the input over-determines it', () => {
    show({ Vin: '10V', R1: '10k', R2: '10k', Vout: '9V' });

    expect(screen.getByText(/You entered Output voltage as 9\.00 V/)).toBeDefined();
    expect(screen.getByText(/give 5\.00 V/)).toBeDefined();
  });

  it('renders in Danish', () => {
    show(TEXTBOOK, 'da');
    expect(screen.getByText('Fejl fra belastning')).toBeDefined();
    expect(screen.getByText(/Belastningen er kun 1.0×/)).toBeDefined();
  });
});
