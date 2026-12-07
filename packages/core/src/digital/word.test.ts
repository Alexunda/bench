import { describe, expect, it } from 'vitest';

import {
  addWords,
  type Flags,
  formatWord,
  type Interpretation,
  makeWord,
  MAX_WORD_BITS,
  MIN_WORD_BITS,
  negateWord,
  parseWord,
  type Radix,
  resizeWord,
  subtractWords,
  toggleBit,
  type Word,
  type WordParseErrorCode,
  type WordParseOptions,
  wordBits,
  wordFromValue,
  wordRange,
  wordValue,
} from './word.js';

const RADICES: readonly Radix[] = [2, 8, 10, 16];
const INTERPRETATIONS: readonly Interpretation[] = ['unsigned', 'signed'];

const TWO_63 = 2n ** 63n;
const TWO_64 = 2n ** 64n;

/** A word from its binary spelling, spaces allowed, so a vector reads like the textbook. */
function bin(bits: number, text: string): Word {
  return makeWord(bits, BigInt(`0b${text.replace(/ /g, '')}`));
}

/** A word from a value under either reading: `w(8, -1n)` and `w(8, 255n)` are the same word. */
function w(bits: number, value: bigint): Word {
  return makeWord(bits, BigInt.asUintN(bits, value));
}

/** What a result should be, worked out from plain integers rather than the adder. */
interface ArithmeticCheck {
  readonly pattern: bigint;
  readonly flags: Flags;
}

function flags(set: string): Flags {
  return { N: set.includes('N'), Z: set.includes('Z'), C: set.includes('C'), V: set.includes('V') };
}

function unsigned(bits: number, radix: Radix): WordParseOptions {
  return { bits, radix, interpretation: 'unsigned' };
}

function signed(bits: number, radix: Radix): WordParseOptions {
  return { bits, radix, interpretation: 'signed' };
}

const KEYS: Record<WordParseErrorCode, string> = {
  empty: 'digital.word.error.empty',
  'invalid-digit': 'digital.word.error.invalidDigit',
  'negative-unsigned': 'digital.word.error.negativeUnsigned',
  'out-of-range': 'digital.word.error.outOfRange',
  'too-wide': 'digital.word.error.tooWide',
};

function expectError(
  text: string,
  field: WordParseOptions,
  code: WordParseErrorCode,
  params: Record<string, string>,
): void {
  const result = parseWord(text, field);
  expect(result.ok, `"${text}" should not parse`).toBe(false);
  if (result.ok) return;
  const { detail, ...rest } = result.error;
  expect(rest).toEqual({ code, input: text, messageKey: KEYS[code], params });
  expect(detail).not.toBe('');
}

/**
 * Every pattern for narrow words, and for wide ones the edges plus a spread of draws. The draws
 * take the high bits of a 64-bit LCG, whose low bits are poor; determinism matters more here than
 * quality, so a failure always reproduces.
 */
function samplePatterns(bits: number): bigint[] {
  const modulus = 1n << BigInt(bits);
  if (bits <= 8) return Array.from({ length: Number(modulus) }, (_, index) => BigInt(index));

  const half = modulus >> 1n;
  const patterns = [0n, 1n, half - 1n, half, half + 1n, modulus - 2n, modulus - 1n];
  let state = BigInt(bits) * 0x9e3779b97f4a7c15n;
  for (let draw = 0; draw < 48; draw++) {
    state = BigInt.asUintN(64, state * 6364136223846793005n + 1442695040888963407n);
    patterns.push(state >> BigInt(64 - bits));
  }
  return patterns;
}

describe('a word', () => {
  it('spans 4 to 64 bits', () => {
    expect(MIN_WORD_BITS).toBe(4);
    expect(MAX_WORD_BITS).toBe(64);
  });

  it.each([
    { bits: 4, pattern: 0n },
    { bits: 4, pattern: 15n },
    { bits: 64, pattern: TWO_64 - 1n },
  ])('holds a $bits-bit pattern $pattern', ({ bits, pattern }) => {
    expect(makeWord(bits, pattern)).toEqual({ bits, pattern });
  });

  it.each([
    { bits: 3, pattern: 0n, why: 'narrower than four bits' },
    { bits: 65, pattern: 0n, why: 'wider than 64 bits' },
    { bits: 4.5, pattern: 0n, why: 'a fractional width' },
    { bits: Number.NaN, pattern: 0n, why: 'no width at all' },
    { bits: 4, pattern: -1n, why: 'a negative pattern' },
    { bits: 4, pattern: 16n, why: 'a pattern one past the width' },
    { bits: 64, pattern: TWO_64, why: 'a pattern one past 64 bits' },
  ])('refuses $bits bits and pattern $pattern ($why)', ({ bits, pattern }) => {
    expect(() => makeWord(bits, pattern)).toThrow(RangeError);
  });
});

describe('ranges and interpretations', () => {
  it.each([
    { bits: 4, interpretation: 'unsigned', min: 0n, max: 15n },
    { bits: 4, interpretation: 'signed', min: -8n, max: 7n },
    { bits: 8, interpretation: 'unsigned', min: 0n, max: 255n },
    { bits: 8, interpretation: 'signed', min: -128n, max: 127n },
    { bits: 16, interpretation: 'signed', min: -32768n, max: 32767n },
    { bits: 64, interpretation: 'unsigned', min: 0n, max: TWO_64 - 1n },
    { bits: 64, interpretation: 'signed', min: -TWO_63, max: TWO_63 - 1n },
  ] as const)('$bits bits $interpretation: $min to $max', ({ bits, interpretation, min, max }) => {
    expect(wordRange(bits, interpretation)).toEqual({ min, max });
  });

  it('refuses a range for an impossible width', () => {
    expect(() => wordRange(65, 'signed')).toThrow(RangeError);
  });

  it.each([
    { word: bin(8, '1100 1000'), unsigned: 200n, signed: -56n, why: 'one pattern, two numbers' },
    { word: bin(8, '0111 1111'), unsigned: 127n, signed: 127n, why: 'MSB clear: they agree' },
    { word: bin(8, '1000 0000'), unsigned: 128n, signed: -128n, why: 'the most negative' },
    { word: bin(4, '1111'), unsigned: 15n, signed: -1n, why: 'all ones is −1' },
    { word: w(64, -1n), unsigned: TWO_64 - 1n, signed: -1n, why: '2^64 − 1' },
    { word: w(64, TWO_63), unsigned: TWO_63, signed: -TWO_63, why: '−2^63' },
  ])('$unsigned unsigned is $signed signed ($why)', ({ word, unsigned, signed }) => {
    expect(wordValue(word, 'unsigned')).toBe(unsigned);
    expect(wordValue(word, 'signed')).toBe(signed);
    expect(wordFromValue(word.bits, unsigned, 'unsigned')).toEqual(word);
    expect(wordFromValue(word.bits, signed, 'signed')).toEqual(word);
  });

  it('round-trips every 8-bit value under both interpretations', () => {
    for (const interpretation of INTERPRETATIONS) {
      const { min, max } = wordRange(8, interpretation);
      for (let value = min; value <= max; value++) {
        expect(wordValue(wordFromValue(8, value, interpretation), interpretation)).toBe(value);
      }
    }
  });

  it.each([
    { bits: 8, value: 256n, interpretation: 'unsigned' },
    { bits: 8, value: -1n, interpretation: 'unsigned' },
    { bits: 8, value: 128n, interpretation: 'signed' },
    { bits: 8, value: -129n, interpretation: 'signed' },
    { bits: 64, value: TWO_63, interpretation: 'signed' },
  ] as const)('throws for $value in $bits bits $interpretation', (row) => {
    expect(() => wordFromValue(row.bits, row.value, row.interpretation)).toThrow(RangeError);
  });
});

describe('bits', () => {
  it('lists them MSB first', () => {
    expect(wordBits(bin(8, '1010 0101'))).toEqual([1, 0, 1, 0, 0, 1, 0, 1]);
    expect(wordBits(bin(4, '0001'))).toEqual([0, 0, 0, 1]);
  });

  it('lists every bit of a 64-bit word', () => {
    const bits = wordBits(w(64, TWO_63 + 1n));
    expect(bits).toHaveLength(64);
    expect(bits[0]).toBe(1);
    expect(bits[63]).toBe(1);
    expect(bits.slice(1, 63).every((bit) => bit === 0)).toBe(true);
  });

  it.each([
    { word: bin(8, '0000 0000'), index: 0, after: bin(8, '0000 0001'), why: 'index 0 is the LSB' },
    { word: bin(8, '0000 0101'), index: 7, after: bin(8, '1000 0101'), why: 'index 7 is the MSB' },
    { word: bin(8, '1111 1111'), index: 4, after: bin(8, '1110 1111'), why: 'a set bit clears' },
    { word: w(64, 0n), index: 63, after: w(64, TWO_63), why: 'the top bit of 64' },
  ])('toggles bit $index ($why), and back', ({ word, index, after }) => {
    expect(toggleBit(word, index)).toEqual(after);
    expect(toggleBit(after, index)).toEqual(word);
  });

  it.each([-1, 8, 1.5, Number.NaN])('refuses to toggle bit %s of an 8-bit word', (index) => {
    expect(() => toggleBit(bin(8, '0000 0000'), index)).toThrow(RangeError);
  });
});

describe('parsing', () => {
  it.each([
    { text: '1010 0101', field: unsigned(8, 2), pattern: 0xa5n, why: 'grouped as formatted' },
    { text: '0b1010_0101', field: unsigned(8, 2), pattern: 0xa5n, why: 'prefix, underscores' },
    { text: "1010'0101", field: unsigned(8, 2), pattern: 0xa5n, why: 'a C++ separator' },
    { text: '0B1010', field: unsigned(4, 2), pattern: 0xan, why: 'an upper-case prefix' },
    { text: '0000 0000 0001', field: unsigned(4, 2), pattern: 1n, why: 'leading zeros are free' },
    { text: 'dead beef', field: unsigned(32, 16), pattern: 0xdeadbeefn, why: 'lower-case hex' },
    { text: '0xDEAD_BEEF', field: unsigned(32, 16), pattern: 0xdeadbeefn, why: 'prefixed hex' },
    { text: '0Xff', field: unsigned(8, 16), pattern: 0xffn, why: 'mixed case' },
    { text: 'FF', field: signed(8, 16), pattern: 0xffn, why: 'a pattern ignores the sign' },
    { text: '0b1', field: unsigned(16, 16), pattern: 0xb1n, why: 'in hex, 0b is digits' },
    { text: '0o377', field: unsigned(8, 8), pattern: 255n, why: 'prefixed octal' },
    { text: '377', field: signed(8, 8), pattern: 255n, why: 'bare octal' },
    { text: '200', field: unsigned(8, 10), pattern: 0xc8n, why: 'decimal unsigned' },
    { text: '-56', field: signed(8, 10), pattern: 0xc8n, why: 'the same pattern, signed' },
    { text: '−56', field: signed(8, 10), pattern: 0xc8n, why: 'a pasted minus sign' },
    { text: '+127', field: signed(8, 10), pattern: 0x7fn, why: 'an explicit plus' },
    { text: '+255', field: unsigned(8, 10), pattern: 0xffn, why: 'plus is fine unsigned' },
    { text: '-128', field: signed(8, 10), pattern: 0x80n, why: 'the most negative' },
    { text: '-0', field: unsigned(8, 10), pattern: 0n, why: 'minus zero is zero' },
    { text: '007', field: signed(4, 10), pattern: 7n, why: 'leading zeros in decimal' },
    { text: '65 535', field: unsigned(16, 10), pattern: 0xffffn, why: 'grouped decimal' },
    { text: '65 535', field: unsigned(16, 10), pattern: 0xffffn, why: 'a no-break space' },
    { text: '-32 768', field: signed(16, 10), pattern: 0x8000n, why: 'grouped negative' },
    { text: '\t42\n', field: unsigned(8, 10), pattern: 42n, why: 'tabs and newlines' },
    { text: '18446744073709551615', field: unsigned(64, 10), pattern: TWO_64 - 1n, why: '2^64−1' },
    { text: '-9223372036854775808', field: signed(64, 10), pattern: TWO_63, why: '−2^63' },
    { text: 'FFFF FFFF FFFF FFFF', field: signed(64, 16), pattern: TWO_64 - 1n, why: '64 ones' },
  ])('"$text" ($why)', ({ text, field, pattern }) => {
    expect(parseWord(text, field)).toEqual({ ok: true, word: makeWord(field.bits, pattern) });
  });

  it.each([
    { text: '', field: signed(8, 10), why: 'nothing typed' },
    { text: '   ', field: unsigned(8, 2), why: 'only spaces' },
    { text: '_ _', field: unsigned(8, 16), why: 'only separators' },
    { text: '0x', field: unsigned(8, 16), why: 'a bare hex prefix' },
    { text: '0b', field: unsigned(8, 2), why: 'a bare binary prefix' },
    { text: '0O', field: unsigned(8, 8), why: 'a bare octal prefix' },
    { text: '-', field: signed(8, 10), why: 'a bare minus' },
    { text: '+', field: unsigned(8, 10), why: 'a bare plus' },
  ])('"$text" is empty ($why)', ({ text, field }) => {
    expectError(text, field, 'empty', {});
  });

  it.each([
    { text: '12G', field: unsigned(16, 16), digit: 'G', why: 'G is not hex, reported as typed' },
    { text: '2', field: unsigned(8, 2), digit: '2', why: '2 is not binary' },
    { text: '78', field: unsigned(8, 8), digit: '8', why: '8 is not octal' },
    { text: '--5', field: signed(8, 10), digit: '-', why: 'one sign at most' },
    { text: '+-5', field: signed(8, 10), digit: '-', why: 'two different signs' },
    { text: '5-', field: signed(8, 10), digit: '-', why: 'a trailing sign' },
    { text: '1.5', field: signed(8, 10), digit: '.', why: 'a word holds integers' },
    { text: '1,5', field: signed(8, 10), digit: ',', why: 'a Danish decimal comma too' },
    { text: 'a', field: unsigned(8, 10), digit: 'a', why: 'a hex digit in decimal' },
    { text: '0x10', field: unsigned(8, 10), digit: 'x', why: 'decimal takes no prefix' },
    { text: '0x1', field: unsigned(8, 2), digit: 'x', why: 'a prefix for another base' },
    { text: '0b1', field: unsigned(8, 8), digit: 'b', why: 'a binary prefix in octal' },
    { text: '-1', field: signed(8, 2), digit: '-', why: 'a pattern has no sign, even signed' },
    { text: '+F', field: unsigned(8, 16), digit: '+', why: 'nor a plus' },
    { text: '12😀', field: unsigned(8, 10), digit: '😀', why: 'an astral character is one digit' },
  ])('"$text" has an invalid digit ($why)', ({ text, field, digit }) => {
    expectError(text, field, 'invalid-digit', { digit, radix: String(field.radix) });
  });

  it.each([
    { text: '-5', why: 'unsigned has no negatives' },
    { text: '-99999', why: 'the sign is the problem, not the size' },
  ])('"$text" is negative-unsigned ($why)', ({ text }) => {
    expectError(text, unsigned(8, 10), 'negative-unsigned', {});
  });

  it.each([
    { text: '256', field: unsigned(8, 10), min: '0', max: '255' },
    { text: '128', field: signed(8, 10), min: '-128', max: '127' },
    { text: '-129', field: signed(8, 10), min: '-128', max: '127' },
    { text: '18446744073709551616', field: unsigned(64, 10), min: '0', max: `${TWO_64 - 1n}` },
    {
      text: '9223372036854775808',
      field: signed(64, 10),
      min: `${-TWO_63}`,
      max: `${TWO_63 - 1n}`,
    },
  ])('"$text" is out of range $min..$max', ({ text, field, min, max }) => {
    expectError(text, field, 'out-of-range', { min, max });
  });

  it.each([
    { text: '1 0000', field: unsigned(4, 2), why: 'five significant bits into four' },
    { text: '1FF', field: signed(8, 16), why: 'nine bits into eight' },
    { text: '400', field: unsigned(8, 8), why: 'octal 400 is 256' },
    { text: '0x1_0000_0000_0000_0000', field: unsigned(64, 16), why: '2^64 as a pattern' },
  ])('"$text" is too wide ($why)', ({ text, field }) => {
    expectError(text, field, 'too-wide', { bits: String(field.bits) });
  });

  it('throws for an impossible width, which is the caller’s mistake', () => {
    expect(() => parseWord('1', unsigned(3, 2))).toThrow(RangeError);
  });
});

describe('formatting', () => {
  it.each([
    { word: bin(8, '1010 0101'), radix: 2, text: '1010 0101' },
    { word: bin(6, '10 0101'), radix: 2, text: '10 0101' },
    { word: bin(5, '0 0001'), radix: 2, text: '0 0001' },
    { word: bin(4, '0000'), radix: 2, text: '0000' },
    { word: w(32, 0xdeadbeefn), radix: 16, text: 'DEAD BEEF' },
    { word: w(8, 0xa5n), radix: 16, text: 'A5' },
    { word: w(8, 0x05n), radix: 16, text: '05' },
    { word: w(6, 0x25n), radix: 16, text: '25' },
    { word: w(4, 0n), radix: 16, text: '0' },
    { word: w(20, 0xabcdn), radix: 16, text: '0 ABCD' },
    { word: w(64, -1n), radix: 16, text: 'FFFF FFFF FFFF FFFF' },
    { word: w(8, 255n), radix: 8, text: '377' },
    { word: w(8, 5n), radix: 8, text: '005' },
    { word: w(12, 0o7777n), radix: 8, text: '7 777' },
    { word: w(16, 0xffffn), radix: 8, text: '177 777' },
    { word: w(8, 255n), radix: 10, text: '255' },
    { word: w(16, 4096n), radix: 10, text: '4096' },
    { word: w(16, 10000n), radix: 10, text: '10 000' },
    { word: w(16, 65535n), radix: 10, text: '65 535' },
    { word: w(16, 32768n), radix: 10, text: '32 768' },
    { word: w(64, -1n), radix: 10, text: '18 446 744 073 709 551 615' },
  ] as const)('$text in base $radix (unsigned by default)', ({ word, radix, text }) => {
    expect(formatWord(word, radix)).toBe(text);
  });

  it.each([
    { word: w(8, -1n), text: '-1' },
    { word: w(8, 0n), text: '0' },
    { word: w(8, 127n), text: '127' },
    { word: w(16, -1000n), text: '-1000' },
    { word: w(16, -32768n), text: '-32 768' },
    { word: w(64, -TWO_63), text: '-9 223 372 036 854 775 808' },
  ])('$text in signed decimal', ({ word, text }) => {
    expect(formatWord(word, 10, 'signed')).toBe(text);
  });

  it('spells a pattern the same whatever the interpretation', () => {
    const word = bin(8, '1100 1000');
    for (const radix of [2, 8, 16] as const) {
      expect(formatWord(word, radix, 'signed')).toBe(formatWord(word, radix, 'unsigned'));
    }
  });

  it('parses every formatted string back to the same word', () => {
    const failures: string[] = [];
    let checked = 0;
    for (let bits = MIN_WORD_BITS; bits <= MAX_WORD_BITS; bits++) {
      for (const pattern of samplePatterns(bits)) {
        const word = makeWord(bits, pattern);
        for (const radix of RADICES) {
          for (const interpretation of INTERPRETATIONS) {
            const text = formatWord(word, radix, interpretation);
            const parsed = parseWord(text, { bits, radix, interpretation });
            checked++;
            if (!parsed.ok || parsed.word.pattern !== pattern || parsed.word.bits !== bits) {
              failures.push(`${bits} bits, base ${radix}, ${interpretation}: "${text}"`);
            }
          }
        }
      }
    }
    expect(failures).toEqual([]);
    // Every pattern at 4–8 bits (496), then 55 per width from 9 to 64, in 8 spellings each.
    expect(checked).toBe((496 + 56 * 55) * 8);
  });
});

describe('resizing', () => {
  it.each<{ from: Word; to: Word; as: Interpretation; why: string }>([
    { from: bin(4, '1010'), to: bin(8, '1111 1010'), as: 'signed', why: 'sign extension keeps −6' },
    { from: bin(4, '1010'), to: bin(8, '0000 1010'), as: 'unsigned', why: 'zero extension: 10' },
    { from: bin(4, '0101'), to: bin(8, '0000 0101'), as: 'signed', why: 'a positive gets zeros' },
    { from: bin(4, '1000'), to: w(64, -8n), as: 'signed', why: '−8 out to 64 bits' },
    { from: bin(8, '1111 1100'), to: bin(4, '1100'), as: 'signed', why: '−4 fits four bits' },
    { from: bin(8, '0000 1111'), to: bin(4, '1111'), as: 'unsigned', why: '15 fits four bits' },
    { from: w(64, -1n), to: bin(4, '1111'), as: 'signed', why: '−1 is −1 at any width' },
    { from: bin(8, '1010 0101'), to: bin(8, '1010 0101'), as: 'signed', why: 'same width' },
  ])('$from.bits → $to.bits bits $as keeps the value ($why)', ({ from, to, as }) => {
    expect(resizeWord(from, to.bits, as)).toEqual({ word: to, preserved: true });
  });

  it.each<{ from: Word; to: Word; as: Interpretation; why: string }>([
    { from: w(8, 200n), to: bin(4, '1000'), as: 'unsigned', why: '200 does not fit four bits' },
    { from: bin(8, '0000 1111'), to: bin(4, '1111'), as: 'signed', why: '15 becomes −1' },
    { from: bin(8, '0000 1000'), to: bin(4, '1000'), as: 'signed', why: '8 becomes −8' },
    { from: bin(8, '1111 0111'), to: bin(4, '0111'), as: 'signed', why: '−9 becomes +7' },
    { from: w(64, -1n), to: bin(4, '1111'), as: 'unsigned', why: '2^64 − 1 is not 15' },
  ])('$from.bits → $to.bits bits $as loses the value ($why)', ({ from, to, as }) => {
    expect(resizeWord(from, to.bits, as)).toEqual({ word: to, preserved: false });
  });

  it('always preserves the value when widening', () => {
    for (const pattern of samplePatterns(6)) {
      const word = makeWord(6, pattern);
      for (let bits = 6; bits <= 12; bits++) {
        for (const interpretation of INTERPRETATIONS) {
          const resized = resizeWord(word, bits, interpretation);
          expect(resized.preserved).toBe(true);
          expect(wordValue(resized.word, interpretation)).toBe(wordValue(word, interpretation));
        }
      }
    }
  });

  it.each([3, 65, 7.5])('refuses to resize to %s bits', (bits) => {
    expect(() => resizeWord(bin(8, '0000 0000'), bits, 'unsigned')).toThrow(RangeError);
  });
});

describe('arithmetic', () => {
  it.each([
    { a: bin(4, '0111'), b: bin(4, '0001'), sum: bin(4, '1000'), set: 'NV', why: '7 + 1 = −8' },
    { a: bin(4, '1111'), b: bin(4, '0001'), sum: bin(4, '0000'), set: 'ZC', why: '15 + 1 carries' },
    { a: bin(4, '0011'), b: bin(4, '0010'), sum: bin(4, '0101'), set: '', why: '3 + 2, no flags' },
    { a: w(8, 127n), b: w(8, 1n), sum: w(8, -128n), set: 'NV', why: '127 + 1 is −128' },
    { a: w(8, 100n), b: w(8, 50n), sum: w(8, 150n), set: 'NV', why: '100 + 50 overflows signed' },
    { a: w(8, 255n), b: w(8, 1n), sum: w(8, 0n), set: 'ZC', why: '255 + 1 wraps; −1 + 1 is 0' },
    { a: w(8, -128n), b: w(8, -128n), sum: w(8, 0n), set: 'ZCV', why: '−128 + −128' },
    { a: w(8, -1n), b: w(8, -2n), sum: w(8, -3n), set: 'NC', why: '−1 + −2 carries, fits' },
    { a: w(64, -1n), b: w(64, 1n), sum: w(64, 0n), set: 'ZC', why: '(2^64 − 1) + 1 wraps' },
    { a: w(64, TWO_63 - 1n), b: w(64, 1n), sum: w(64, TWO_63), set: 'NV', why: '2^63 − 1 + 1' },
    { a: w(64, -TWO_63), b: w(64, -TWO_63), sum: w(64, 0n), set: 'ZCV', why: '−2^63 doubled' },
  ])('add: $why → $set', ({ a, b, sum, set }) => {
    expect(addWords(a, b)).toEqual({ word: sum, flags: flags(set) });
  });

  it.each([
    { a: w(8, 5n), b: w(8, 3n), difference: w(8, 2n), set: 'C', why: '5 − 3: no borrow' },
    { a: w(8, 3n), b: w(8, 5n), difference: w(8, -2n), set: 'N', why: '3 − 5 borrows' },
    { a: w(8, 5n), b: w(8, 5n), difference: w(8, 0n), set: 'ZC', why: 'a − a, no borrow' },
    { a: w(8, 0n), b: w(8, 0n), difference: w(8, 0n), set: 'ZC', why: '0 − 0' },
    { a: w(8, -128n), b: w(8, 1n), difference: w(8, 127n), set: 'CV', why: '−128 − 1 is 127' },
    { a: w(8, 127n), b: w(8, -1n), difference: w(8, -128n), set: 'NV', why: '127 − (−1)' },
    { a: bin(4, '0000'), b: bin(4, '0001'), difference: bin(4, '1111'), set: 'N', why: '0 − 1' },
    {
      a: w(64, -TWO_63),
      b: w(64, 1n),
      difference: w(64, TWO_63 - 1n),
      set: 'CV',
      why: '−2^63 − 1',
    },
    { a: w(64, 0n), b: w(64, -1n), difference: w(64, 1n), set: '', why: '0 − (2^64 − 1)' },
  ])('subtract: $why → $set', ({ a, b, difference, set }) => {
    expect(subtractWords(a, b)).toEqual({ word: difference, flags: flags(set) });
  });

  it.each([
    { a: w(8, 5n), negated: w(8, -5n), set: 'N', why: '5 → −5' },
    { a: w(8, -5n), negated: w(8, 5n), set: '', why: '−5 → 5' },
    { a: w(8, 0n), negated: w(8, 0n), set: 'ZC', why: 'zero is its own negative' },
    { a: w(8, -128n), negated: w(8, -128n), set: 'NV', why: '−128 has no +128' },
    { a: bin(4, '1000'), negated: bin(4, '1000'), set: 'NV', why: '−8 has no +8' },
    { a: w(64, -TWO_63), negated: w(64, -TWO_63), set: 'NV', why: '−2^63 has no +2^63' },
  ])('negate: $why → $set', ({ a, negated, set }) => {
    expect(negateWord(a)).toEqual({ word: negated, flags: flags(set) });
  });

  it('refuses words of different widths', () => {
    expect(() => addWords(bin(4, '0001'), bin(8, '0000 0001'))).toThrow(RangeError);
    expect(() => subtractWords(bin(8, '0000 0001'), bin(4, '0001'))).toThrow(RangeError);
  });

  /*
   * The flags against their definitions in plain integers, for every pair of 4-, 5- and 6-bit
   * words: C as unsigned overflow (add) or a ≥ b (subtract), V as a signed result outside the
   * range. The adder computes neither directly, so agreement is a real check, not a restatement.
   */
  it('matches the integer definitions of every flag, exhaustively', () => {
    const failures: string[] = [];
    for (const bits of [4, 5, 6]) {
      const modulus = 1n << BigInt(bits);
      const { min, max } = wordRange(bits, 'signed');
      const wrap = (value: bigint): bigint => ((value % modulus) + modulus) % modulus;
      const defined = (exact: bigint, carry: boolean, signedExact: bigint): ArithmeticCheck => ({
        pattern: wrap(exact),
        flags: {
          N: wrap(exact) >= modulus / 2n,
          Z: wrap(exact) === 0n,
          C: carry,
          V: signedExact < min || signedExact > max,
        },
      });
      const same = (actual: { word: Word; flags: Flags }, want: ArithmeticCheck): boolean =>
        actual.word.pattern === want.pattern &&
        JSON.stringify(actual.flags) === JSON.stringify(want.flags);

      for (let x = 0n; x < modulus; x++) {
        const a = makeWord(bits, x);
        const sa = wordValue(a, 'signed');
        if (!same(negateWord(a), defined(-x, x === 0n, -sa))) {
          failures.push(`${bits} bits: −${x}`);
        }
        for (let y = 0n; y < modulus; y++) {
          const b = makeWord(bits, y);
          const sb = wordValue(b, 'signed');
          if (!same(addWords(a, b), defined(x + y, x + y >= modulus, sa + sb))) {
            failures.push(`${bits} bits: ${x} + ${y}`);
          }
          if (!same(subtractWords(a, b), defined(x - y, x >= y, sa - sb))) {
            failures.push(`${bits} bits: ${x} − ${y}`);
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });
});
