import { ALL_RELATIONS, ALL_RULES } from '@bench/core';
import { describe, expect, it } from 'vitest';

import { da } from './da.js';
import { en } from './en.js';
import { translate } from './types.js';

/**
 * Rule 5 says no hardcoded strings in components, and core holds up its end by returning
 * keys. These tests hold up the other end: a key core can emit that no dictionary defines
 * would render as the raw key in the UI, and a key present in one language but not the other
 * would silently fall back to English-looking gibberish.
 */

/** Codes the parser can return. Kept here because `ParseErrorCode` is a type, not a value. */
const PARSE_KEYS = [
  'parse.empty',
  'parse.unparseable',
  'parse.unknownUnit',
  'parse.multipleDecimalSeparators',
  'parse.notFinite',
  'parse.unitMismatch',
];

/** Keys a rule supplies per-warning rather than as its default. */
const WARNING_OVERRIDE_KEYS = [
  'warning.resistorDerating.exceeded',
  'warning.conductorDrop.excessive',
  'warning.busSag.exceeded',
  'warning.noiseMargin.low',
];

/**
 * What the digital parsers can return. Like the parser's codes these are types, not values, so
 * they are listed here — and `digital.test.tsx` renders every one of them in both languages.
 */
const DIGITAL_KEYS = [
  'digital.word.error.empty',
  'digital.word.error.invalidDigit',
  'digital.word.error.negativeUnsigned',
  'digital.word.error.outOfRange',
  'digital.word.error.tooWide',
  'digital.expression.error.empty',
  'digital.expression.error.unexpectedCharacter',
  'digital.expression.error.unexpectedEnd',
  'digital.expression.error.unbalancedParenthesis',
  'digital.expression.error.missingOperand',
  'digital.expression.error.tooManyVariables',
];

function keysCoreEmits(): readonly string[] {
  const keys = new Set<string>([...PARSE_KEYS, ...DIGITAL_KEYS]);

  for (const relation of ALL_RELATIONS) {
    keys.add(relation.nameKey);
    // The formula sheet prints the conditions, and the step-by-step toggle prints the
    // sentence beside every line of a rearrangement. Both are core's text to emit.
    keys.add(relation.noteKey);
    keys.add(`category.${relation.category}`);
    for (const variable of relation.variables) keys.add(variable.labelKey);
    for (const solution of relation.solutions) {
      keys.add(solution.explanationKey);
      for (const step of solution.steps ?? []) keys.add(step.explanationKey);
    }
  }

  for (const rule of ALL_RULES) keys.add(rule.messageKey);
  for (const key of WARNING_OVERRIDE_KEYS) keys.add(key);

  return [...keys].sort();
}

describe('dictionaries', () => {
  it.each(keysCoreEmits())('defines %s in both languages', (key) => {
    expect(en[key], `missing from en`).toBeDefined();
    expect(da[key], `missing from da`).toBeDefined();
  });

  it('has exactly the same keys in both languages', () => {
    expect(Object.keys(da).sort()).toEqual(Object.keys(en).sort());
  });

  it('has no empty strings', () => {
    for (const [key, value] of [...Object.entries(en), ...Object.entries(da)]) {
      expect(value.trim(), `${key} is blank`).not.toBe('');
    }
  });

  it('uses the same placeholders in both languages', () => {
    const placeholders = (template: string) =>
      [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();

    for (const key of Object.keys(en)) {
      expect(placeholders(da[key] ?? ''), `${key} placeholders differ`).toEqual(
        placeholders(en[key] ?? ''),
      );
    }
  });

  it('is actually translated — da and en differ wherever there is prose', () => {
    const prose = Object.keys(en).filter(
      (key) =>
        key.startsWith('relation.') ||
        key.startsWith('warning.') ||
        key.startsWith('parse.') ||
        key.startsWith('digital.'),
    );
    const identical = prose.filter((key) => da[key] === en[key]);

    expect(identical).toEqual([]);
  });
});

describe('translate', () => {
  it('fills placeholders from the params core supplies', () => {
    expect(translate({ a: 'Draws {I} through a {R} part.' }, 'a', { I: '20 mA', R: '150 Ω' })).toBe(
      'Draws 20 mA through a 150 Ω part.',
    );
  });

  it('leaves an unmatched placeholder visible rather than printing "undefined"', () => {
    expect(translate({ a: 'x {missing} y' }, 'a')).toBe('x {missing} y');
  });

  it('returns the key itself when it is not defined, which is loud in the UI', () => {
    expect(translate({}, 'nope.at.all')).toBe('nope.at.all');
  });
});
