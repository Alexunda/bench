import { formatQuantity, quantity, type Unit } from '@bench/core';

/**
 * Tick labels, through core's formatter like every other number on screen.
 *
 * The only decision made here is how many figures a tick needs: the fewest that state it
 * exactly, up to the readout's three. Gridlines sit on round values, so that is one for `1 kHz`,
 * two for `1.5 V` or `-45°` — where a fixed three would print `1.00 kHz` on every line.
 *
 * Tick values are in `unit` itself — degrees for a phase axis, not the radians underneath.
 * `suffix` is for a scale that is not a unit — decibels (ADR 0012) — and is appended as written.
 */
export function tickFormatter(unit: Unit, suffix?: string): (value: number) => string {
  return (value) => {
    if (value === 0) return suffix ? `0 ${suffix}` : '0';
    const parts = formatQuantity(quantity(value, unit), { significantFigures: figuresFor(value) });
    const symbol = `${parts.prefix}${parts.unitSymbol}`;
    const text =
      symbol === ''
        ? parts.mantissa
        : parts.unitSymbol === '°'
          ? `${parts.mantissa}°`
          : `${parts.mantissa} ${symbol}`;
    return suffix ? `${text} ${suffix}` : text;
  };
}

function figuresFor(value: number): number {
  for (let figures = 1; figures < 3; figures += 1) {
    const rounded = Number(value.toPrecision(figures));
    if (Math.abs(rounded - value) <= Math.abs(value) * 1e-9) return figures;
  }
  return 3;
}
