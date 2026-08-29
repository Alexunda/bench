import { describe, expect, it } from 'vitest';

import { quantity } from '../quantity/quantity.js';
import { OHM, VOLT, WATT } from '../quantity/units.js';
import { makeRenderer } from './latex.js';
import { defineVariable } from './library/variables.js';
import { ohmsLaw } from './library/ohm.js';
import { seriesNetwork } from './library/network.js';
import { makeValidationContext } from './validation.js';

describe('makeRenderer', () => {
  it('refuses to render a variable the relation does not declare', () => {
    const render = makeRenderer(ohmsLaw, 'R', new Map(), new Map(), 'symbolic');
    expect(() => render('Vf')).toThrow(/does not declare/);
  });

  it('leaves a known-but-unsolved variable symbolic rather than printing undefined', () => {
    const render = makeRenderer(ohmsLaw, 'R', new Map(), new Map(), 'substituted');
    expect(render('V')).toBe('V');
  });

  it('falls back to indexed symbols when a list has no value yet', () => {
    const render = makeRenderer(seriesNetwork, 'Rseries', new Map(), new Map(), 'substituted');
    expect(render('Rlist')).toBe('R_1 + R_2 + \\cdots + R_n');
  });

  it('applies the term template to substituted list elements', () => {
    const lists = new Map([['Rlist', [quantity(100, OHM), quantity(220, OHM)]]]);
    const render = makeRenderer(seriesNetwork, 'Rseries', new Map(), lists, 'substituted');

    expect(render('Rlist', (element) => `\\frac{1}{${element}}`)).toBe(
      '\\frac{1}{100\\,\\Omega} + \\frac{1}{220\\,\\Omega}',
    );
  });
});

describe('defineVariable defaults', () => {
  it('derives a label key and applies sensible defaults', () => {
    const spec = defineVariable('Vtest', 'V_{test}', VOLT);

    expect(spec).toMatchObject({
      id: 'Vtest',
      labelKey: 'variable.Vtest',
      arity: 'scalar',
      isComponentValue: false,
      domain: { sampleScale: 'linear', askable: true },
    });
    expect(spec.domain.min).toBeUndefined();
    expect(spec.domain.max).toBeUndefined();
  });

  it('carries an explicit domain through', () => {
    const spec = defineVariable('Ptest', 'P_{test}', WATT, {
      labelKey: 'custom.key',
      arity: 'list',
      isComponentValue: true,
      domain: {
        min: quantity(1, WATT),
        max: quantity(5, WATT),
        sampleScale: 'log',
        askable: false,
      },
    });

    expect(spec.labelKey).toBe('custom.key');
    expect(spec.arity).toBe('list');
    expect(spec.isComponentValue).toBe(true);
    expect(spec.domain).toMatchObject({ sampleScale: 'log', askable: false });
    expect(spec.domain.min?.value).toBe(1);
  });
});

describe('validation context', () => {
  it('exposes scalars, lists and presence without throwing on a missing id', () => {
    const context = makeValidationContext(
      new Map([['V', quantity(5, VOLT)]]),
      new Map([['Rlist', [quantity(100, OHM)]]]),
      [],
    );

    expect(context.value('V')?.value).toBe(5);
    expect(context.value('nope')).toBeUndefined();
    expect(context.list('Rlist')).toHaveLength(1);
    expect(context.list('nope')).toBeUndefined();
    expect(context.has('V')).toBe(true);
    expect(context.has('Rlist')).toBe(true);
    expect(context.has('nope')).toBe(false);
    expect(context.derivations).toEqual([]);
  });
});
