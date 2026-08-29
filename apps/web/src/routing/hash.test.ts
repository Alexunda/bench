import { describe, expect, it } from 'vitest';

import { buildHash, HOME, parseHash } from './hash.js';

describe('hash routing', () => {
  it.each([
    { hash: '', toolId: '', params: {}, why: 'no hash is the home route' },
    { hash: '#/', toolId: '', params: {}, why: 'bare slash is home' },
    { hash: '#/ohms-law', toolId: 'ohms-law', params: {}, why: 'tool with no state' },
    { hash: '#/ohms-law?V=12V', toolId: 'ohms-law', params: { V: '12V' }, why: 'one value' },
    {
      hash: '#/ohms-law?V=12V&I=500m',
      toolId: 'ohms-law',
      params: { V: '12V', I: '500m' },
      why: 'engineering notation survives the round trip',
    },
    {
      hash: '#/ohms-law?R=4k7&P=250m',
      toolId: 'ohms-law',
      params: { R: '4k7', P: '250m' },
      why: 'infix notation survives',
    },
    { hash: '#/ohms-law?V=', toolId: 'ohms-law', params: {}, why: 'empty values are dropped' },
  ])('parses $hash ($why)', ({ hash, toolId, params }) => {
    expect(parseHash(hash)).toEqual({ toolId, params });
  });

  it('round-trips a configured tool, which is what makes a link shareable', () => {
    const route = { toolId: 'ohms-law', params: { V: '12V', I: '500m' } };
    expect(parseHash(buildHash(route))).toEqual(route);
  });

  it('drops blank values when building, so an empty field does not clutter the link', () => {
    expect(buildHash({ toolId: 'ohms-law', params: { V: '12V', I: '  ' } })).toBe(
      '#/ohms-law?V=12V',
    );
  });

  it('builds the home route', () => {
    expect(buildHash(HOME)).toBe('#/');
  });

  it('survives a value that needs escaping', () => {
    const route = { toolId: 'ohms-law', params: { V: '3,3k' } };
    expect(parseHash(buildHash(route))).toEqual(route);
  });
});
