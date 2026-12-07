import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithLocale } from '../test-support/render.js';
import { toolById } from '../test-support/tools.js';
import { ToolPage } from './ToolPage.js';

function show(id: string, params: Record<string, string>, locale: 'da' | 'en' = 'en') {
  const tool = toolById(id)!;
  const onChange = vi.fn();
  renderWithLocale(<ToolPage tool={tool} params={params} onParamsChange={onChange} />, locale);
  return { tool, onChange };
}

describe('resistor power and heating', () => {
  it('takes dissipation from Ohm’s law straight into a temperature rise', () => {
    // 50 mA through 100 Ω is exactly 250 mW; 200 K/W lifts it 50 K above a 25 °C room.
    show('resistor-power', { I: '50m', R: '100', thetaJA: '200', Tamb: '25' });

    expect(screen.getAllByText('250').length).toBeGreaterThan(0); // mW
    expect(screen.getAllByText('50').length).toBeGreaterThan(0); // K rise
    expect(screen.getByText('75')).toBeDefined(); // junction temperature
  });

  it('warns once past 80% of the package rating', () => {
    show('resistor-power', { I: '45m', R: '100', Prating: '250m' });
    expect(screen.getByText(/81% of its 250 mW rating/)).toBeDefined();
  });
});

describe('LED series resistor', () => {
  it('sizes the resistor and offers the standard value you can actually buy', () => {
    show('led-resistor', { Vs: '5V', Vf: '2.1V', If: '20m' });

    // 145 appears twice: once in the readout, once inside the rendered formula.
    expect(screen.getAllByText('145').length).toBeGreaterThan(0);
    expect(screen.getByText(/E24 · nearest 150 Ω/)).toBeDefined();
  });

  it('answers what current the standard value really gives', () => {
    // 2.9 V across 150 Ω is 19.3 mA, not the 20 mA that was asked for.
    show('led-resistor', { Vs: '5V', Vf: '2.1V', Rs: '150' });
    expect(screen.getByText('19')).toBeDefined();
    expect(screen.getByText('.3')).toBeDefined();
  });

  it('offers a forward voltage per LED colour, so nobody has to remember them', () => {
    const { tool, onChange } = show('led-resistor', { Vs: '5V' });
    expect(tool.presets?.map((preset) => preset.id)).toContain('blue');

    fireEvent.click(screen.getByRole('button', { name: 'Blue' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ Vf: '3.2V', IfMax: '20m' }));
  });

  it('warns when the current exceeds the part maximum', () => {
    show('led-resistor', { Vs: '5V', Vf: '2.1V', Rs: '100', IfMax: '20m' });
    expect(screen.getByText(/145% of its maximum/)).toBeDefined();
  });
});

describe('resistor networks', () => {
  it('gives both totals for one list of resistors', () => {
    // 100 + 220 + 470 = 790 Ω in series; in parallel 59.98 Ω, which is 60.0 at three figures.
    show('resistor-network', { Rlist: '100|220|470' });

    expect(screen.getAllByText('790').length).toBeGreaterThan(0);
    expect(screen.getAllByText('60').length).toBeGreaterThan(0);
  });

  it('collects an arbitrary number of resistors', () => {
    const { onChange } = show('resistor-network', { Rlist: '100|220' });

    expect(screen.getByLabelText('Resistors 1')).toBeDefined();
    expect(screen.getByLabelText('Resistors 2')).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: /Add another/ }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ Rlist: '100|220|' }));
  });

  it('separates list values with a pipe, because a comma is a Danish decimal point', () => {
    show('resistor-network', { Rlist: '3,3k|4,7k' });

    // Both parse as comma decimals rather than being split on the comma.
    expect(screen.getByText('8')).toBeDefined(); // 3.3k + 4.7k = 8 kΩ
  });
});

describe('battery runtime', () => {
  it('derives runtime, energy and load power from a charge rating', () => {
    // 2 Ah × 0.8 / 250 mA = 6.4 h
    show('battery-runtime', { Qcap: '2000mAh', Vnom: '3.7V', Iload: '250m', derating: '0.8' });

    expect(screen.getAllByText('6').length).toBeGreaterThan(0);
    expect(screen.getAllByText('.40').length).toBeGreaterThan(0);
    expect(screen.getAllByText('h').length).toBeGreaterThan(0);
  });

  it('says so when the estimate assumes the full nameplate capacity', () => {
    show('battery-runtime', { Qcap: '2Ah', Iload: '250m', derating: '1' });
    expect(screen.getByText(/treat this runtime as a ceiling/)).toBeDefined();
  });
});

describe('conductor sizing and voltage drop', () => {
  it('shows what a long thin run costs', () => {
    // 20 m of 1.5 mm² copper at 10 A drops 2.3 V — 19% of a 12 V supply.
    show('conductor-drop', { rho: '1.724e-8', L: '20', A: '1.5', I: '10', Vsource: '12V' });

    expect(screen.getByText('19')).toBeDefined();
    expect(screen.getByText(/Everything downstream is running on what is left/)).toBeDefined();
  });

  it('reads the cross-section back as a gauge, since American datasheets use one', () => {
    show('conductor-drop', { rho: '1.724e-8', L: '20', A: '1.5', I: '10', Vsource: '12V' });
    expect(screen.getByText(/closest to AWG 15/)).toBeDefined();
  });

  it('stays quiet for a run that is sized properly', () => {
    show('conductor-drop', { rho: '1.724e-8', L: '2', A: '6', I: '10', Vsource: '12V' });
    expect(screen.queryByText(/Everything downstream/)).toBeNull();
  });
});

describe('colour code', () => {
  it('reads the bands', () => {
    show('colour-code', { bands: 'yellow,violet,red,gold' });

    expect(screen.getByText(/4\.70 kΩ/)).toBeDefined();
    expect(screen.getByText(/±5%/)).toBeDefined();
    expect(screen.getByText(/4\.46 kΩ to 4\.93 kΩ/)).toBeDefined();
  });

  it('goes the other way, from a value to the stripes', () => {
    const { onChange } = show('colour-code', { bands: 'yellow,violet,red,gold' });

    fireEvent.change(screen.getByLabelText(/Find the bands for a value/), {
      target: { value: '220' },
    });

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ bands: 'red,red,brown,gold' }));
  });

  it('changes band count without losing the multiplier and tolerance', () => {
    const { onChange } = show('colour-code', { bands: 'yellow,violet,red,gold' });

    fireEvent.click(screen.getByRole('button', { name: '5 bands' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ bands: 'yellow,violet,black,red,gold' }),
    );
  });
});

describe('E-series finder', () => {
  it('brackets the target and names the closest standard value', () => {
    show('eseries-finder', { target: '173.91', series: 'E24' });

    const table = screen.getByRole('table');
    expect(within(table).getByText('160 Ω')).toBeDefined();
    // 180 Ω is both the closest and the value above, so it appears on two rows.
    expect(within(table).getAllByText('180 Ω')).toHaveLength(2);
    expect(within(table).getAllByText('3.50 %').length).toBeGreaterThan(0);
  });

  it('offers a pair when one value is not close enough', () => {
    show('eseries-finder', { target: '173.91', series: 'E24' });
    expect(screen.getByText(/off by/)).toBeDefined();
  });

  it('gets closer as the series gets finer', () => {
    show('eseries-finder', { target: '173.91', series: 'E192' });
    const table = screen.getByRole('table');
    expect(within(table).getAllByText('174 Ω').length).toBeGreaterThan(0);
  });
});

describe('unit converter', () => {
  it('walks a value up and down the prefix ladder', () => {
    show('unit-converter', { value: '4k7Ω' });

    expect(screen.getByText('kΩ')).toBeDefined();
    expect(screen.getByText('MΩ')).toBeDefined();
  });

  it('gives both decibel conventions, because using the wrong one is the classic mistake', () => {
    show('unit-converter', { value: '', ratio: '2' });

    expect(screen.getByText('3.01 dB')).toBeDefined();
    expect(screen.getByText('6.02 dB')).toBeDefined();
    expect(screen.getByText('33.01 dBm')).toBeDefined();
  });

  it('says why dB is not in the ladder above', () => {
    show('unit-converter', { value: '' });
    expect(screen.getByText(/logarithm of a ratio, not a unit/)).toBeDefined();
  });

  it('reads an American datasheet back into mm²', () => {
    show('unit-converter', { value: '', area: '1.5' });
    expect(screen.getByText(/closest to AWG 15/)).toBeDefined();
  });
});
