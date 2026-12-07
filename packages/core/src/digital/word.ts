/**
 * Fixed-width words: the bit patterns behind 02138's number bases.
 *
 * A word is a width and a pattern, and nothing else. Whether `1100 1000` means 200 or −56 is
 * decided by whoever reads it, so every function that turns a word into a number, or a number
 * into a word, takes the interpretation as an argument, and the word never stores one. That is
 * the lesson two's complement teaches, and a converter that remembered a sign would hide it.
 *
 * Deliberately not a relation and not a unit (ADR 0012): a word is discrete, exact and has no
 * dimension. Everything is BigInt because words run to 64 bits and a `number` stops being exact
 * at 2^53 — the 64-bit extremes are exactly the values a student wants to see.
 *
 * Failure follows ADR 0006. Text a user typed returns a `WordParseResult`, because a half-typed
 * hex field is normal. A width outside 4–64, a pattern that does not fit its width, or two words
 * of different widths handed to the adder is Bench's own mistake, and throws `RangeError`.
 *
 * The flags, stated here because textbooks differ:
 *
 * - **N** is the MSB of the result: its sign, if the result is read as signed.
 * - **Z** means every bit of the result is zero.
 * - **C** is the carry out of the adder's MSB. After an addition it is unsigned overflow.
 * - **V** is two's-complement overflow: the result's sign is not the one the operands imply.
 *
 * Subtraction runs on the same adder as a + ~b + 1, so after a subtraction C = 1 means *no
 * borrow*, i.e. a ≥ b read unsigned. That is the ARM and 6502 convention. x86 inverts it and
 * stores a borrow, so there CF = 1 after `sub` or `cmp` means a < b.
 */

export const MIN_WORD_BITS = 4;
export const MAX_WORD_BITS = 64;

export type Radix = 2 | 8 | 10 | 16;
export type Interpretation = 'unsigned' | 'signed';

export interface Word {
  /** An integer from `MIN_WORD_BITS` to `MAX_WORD_BITS`. */
  readonly bits: number;
  /** The bits read as an unsigned integer, so `0n <= pattern < 2n ** BigInt(bits)`. */
  readonly pattern: bigint;
}

export interface WordRange {
  readonly min: bigint;
  readonly max: bigint;
}

function assertBits(bits: number): void {
  if (!Number.isInteger(bits) || bits < MIN_WORD_BITS || bits > MAX_WORD_BITS) {
    throw new RangeError(
      `A word is an integer ${MIN_WORD_BITS} to ${MAX_WORD_BITS} bits wide, not ${bits}.`,
    );
  }
}

/** 2^bits: one more than the largest pattern, and the number every result wraps around. */
function modulus(bits: number): bigint {
  return 1n << BigInt(bits);
}

function msb(word: Word): boolean {
  return word.pattern >> BigInt(word.bits - 1) === 1n;
}

/**
 * The one way to make a word, so a pattern that does not fit its width can never exist.
 * Throws `RangeError` for a width outside 4–64 or a pattern outside [0, 2^bits).
 */
export function makeWord(bits: number, pattern: bigint): Word {
  assertBits(bits);
  if (pattern < 0n || pattern >= modulus(bits)) {
    throw new RangeError(
      `${String(pattern)} is not a ${bits}-bit pattern: it must lie in [0, 2^${bits}).`,
    );
  }
  return { bits, pattern };
}

/** The values a width can hold. Signed is asymmetric: there is one more negative than positive. */
export function wordRange(bits: number, interpretation: Interpretation): WordRange {
  assertBits(bits);
  if (interpretation === 'unsigned') return { min: 0n, max: modulus(bits) - 1n };
  const half = modulus(bits - 1);
  return { min: -half, max: half - 1n };
}

/**
 * The word that means `value` under `interpretation`. Throws `RangeError` when the value does
 * not fit: a value the user typed goes through `parseWord`, which reports that as a result.
 */
export function wordFromValue(bits: number, value: bigint, interpretation: Interpretation): Word {
  const { min, max } = wordRange(bits, interpretation);
  if (value < min || value > max) {
    throw new RangeError(
      `${String(value)} does not fit ${bits} bits ${interpretation}: the range is ` +
        `${String(min)} to ${String(max)}.`,
    );
  }
  // Two's complement is arithmetic modulo 2^bits, so a negative value's pattern is value + 2^bits.
  return makeWord(bits, BigInt.asUintN(bits, value));
}

export function wordValue(word: Word, interpretation: Interpretation): bigint {
  return interpretation === 'signed' ? BigInt.asIntN(word.bits, word.pattern) : word.pattern;
}

/** MSB first, the order a word is written in, so `result[0]` is the sign bit when signed. */
export function wordBits(word: Word): readonly (0 | 1)[] {
  const bits: (0 | 1)[] = [];
  for (let index = word.bits - 1; index >= 0; index--) {
    bits.push(((word.pattern >> BigInt(index)) & 1n) === 1n ? 1 : 0);
  }
  return bits;
}

/**
 * Flips one bit. Index 0 is the LSB — the bit worth 2^0 — so an index is a place value and does
 * not move when the word is widened, unlike a position counted from the left.
 * Throws `RangeError` for an index outside [0, bits).
 */
export function toggleBit(word: Word, index: number): Word {
  if (!Number.isInteger(index) || index < 0 || index >= word.bits) {
    throw new RangeError(`A ${word.bits}-bit word has no bit ${index}.`);
  }
  return makeWord(word.bits, word.pattern ^ (1n << BigInt(index)));
}

// ---------------------------------------------------------------------------------------------
// Parsing

export type WordParseErrorCode =
  'empty' | 'invalid-digit' | 'negative-unsigned' | 'out-of-range' | 'too-wide';

export interface WordParseError {
  readonly code: WordParseErrorCode;
  readonly input: string;
  /** Locale key: `'digital.word.error.'` + the code in camelCase. */
  readonly messageKey: string;
  /**
   * Interpolation values, already strings: `invalid-digit` carries `digit` and `radix`,
   * `out-of-range` carries `min` and `max` in decimal, `too-wide` carries `bits`. The other
   * codes carry nothing.
   */
  readonly params: Readonly<Record<string, string>>;
  /** Developer-facing English. Never rendered. */
  readonly detail: string;
}

export type WordParseResult =
  | { readonly ok: true; readonly word: Word }
  | { readonly ok: false; readonly error: WordParseError };

export interface WordParseOptions {
  readonly bits: number;
  readonly radix: Radix;
  /** Only the decimal field reads it: in the other bases the text is the pattern itself. */
  readonly interpretation: Interpretation;
}

const MESSAGE_KEYS: Readonly<Record<WordParseErrorCode, string>> = {
  empty: 'digital.word.error.empty',
  'invalid-digit': 'digital.word.error.invalidDigit',
  'negative-unsigned': 'digital.word.error.negativeUnsigned',
  'out-of-range': 'digital.word.error.outOfRange',
  'too-wide': 'digital.word.error.tooWide',
};

function fail(
  code: WordParseErrorCode,
  input: string,
  params: Readonly<Record<string, string>>,
  detail: string,
): WordParseResult {
  return { ok: false, error: { code, input, messageKey: MESSAGE_KEYS[code], params, detail } };
}

type PatternRadix = Exclude<Radix, 10>;

/**
 * Binary, octal and hex are spellings of the pattern: each digit is a fixed number of bits,
 * which is what makes them worth teaching. Binary groups in fours because four bits are one hex
 * digit, so `1010 0101` and `A5` line up digit for digit.
 */
const PATTERN_RADICES: Readonly<
  Record<
    PatternRadix,
    { readonly prefix: string; readonly bitsPerDigit: number; readonly group: number }
  >
> = {
  2: { prefix: '0b', bitsPerDigit: 1, group: 4 },
  8: { prefix: '0o', bitsPerDigit: 3, group: 3 },
  16: { prefix: '0x', bitsPerDigit: 4, group: 4 },
};

const DIGITS = '0123456789abcdef';

/**
 * Digit separators from every convention a student meets: a space as written by hand and in SI,
 * `_` from Python and VHDL, `'` from C++14. `\s` also covers the no-break and narrow no-break
 * spaces a copied number carries. Removing them anywhere costs nothing, because none of them can
 * be a digit.
 */
const SEPARATORS = /[\s_']/g;

type Digits = { readonly value: bigint } | { readonly invalid: string };

function readDigits(body: string, radix: Radix): Digits {
  const base = BigInt(radix);
  let value = 0n;
  for (const character of body) {
    const digit = DIGITS.indexOf(character.toLowerCase());
    if (digit < 0 || digit >= radix) return { invalid: character };
    value = value * base + BigInt(digit);
  }
  return { value };
}

function invalidDigit(input: string, digit: string, radix: Radix): WordParseResult {
  return fail(
    'invalid-digit',
    input,
    { digit, radix: String(radix) },
    `"${digit}" is not a base-${radix} digit`,
  );
}

/**
 * Reads what a user typed into one field of the converter.
 *
 * In binary, octal and hex the text is the pattern, so it takes no sign: `FF` in a signed
 * 8-bit field is −1 because that is what the pattern means, not because the field said so. In
 * decimal the text is a value, which is where the interpretation and a sign come in.
 *
 * A lone prefix (`0x`) or a lone sign is `empty` rather than an error in the digits: it is what
 * the field holds halfway through typing a number, and nothing is wrong with it yet.
 *
 * Throws `RangeError` for a width outside 4–64, which is the converter's mistake, not the user's.
 */
export function parseWord(text: string, options: WordParseOptions): WordParseResult {
  const { bits, radix, interpretation } = options;
  assertBits(bits);

  // U+2212 MINUS SIGN is what a PDF or a spreadsheet pastes instead of a hyphen, as in
  // parseQuantity. Only the decimal field accepts either.
  const cleaned = text.replace(SEPARATORS, '').replace(/−/g, '-');
  if (cleaned === '') return fail('empty', text, {}, 'no digits');

  return radix === 10
    ? parseValue(text, cleaned, bits, interpretation)
    : parsePattern(text, cleaned, bits, radix);
}

function parsePattern(
  input: string,
  cleaned: string,
  bits: number,
  radix: PatternRadix,
): WordParseResult {
  const { prefix } = PATTERN_RADICES[radix];
  const body =
    cleaned.slice(0, prefix.length).toLowerCase() === prefix
      ? cleaned.slice(prefix.length)
      : cleaned;
  if (body === '') return fail('empty', input, {}, `a ${prefix} prefix with no digits`);

  const digits = readDigits(body, radix);
  if ('invalid' in digits) return invalidDigit(input, digits.invalid, radix);

  // Compared as a value, so leading zeros never count against the width.
  if (digits.value >= modulus(bits)) {
    return fail(
      'too-wide',
      input,
      { bits: String(bits) },
      `"${body}" needs more than ${bits} bits`,
    );
  }
  return { ok: true, word: makeWord(bits, digits.value) };
}

function parseValue(
  input: string,
  cleaned: string,
  bits: number,
  interpretation: Interpretation,
): WordParseResult {
  const negative = cleaned.startsWith('-');
  const body = negative || cleaned.startsWith('+') ? cleaned.slice(1) : cleaned;
  if (body === '') return fail('empty', input, {}, 'a sign with no digits');

  const digits = readDigits(body, 10);
  if ('invalid' in digits) return invalidDigit(input, digits.invalid, 10);

  // BigInt has no negative zero, so `-0` lands on 0 and passes the unsigned check below.
  const value = negative ? -digits.value : digits.value;
  if (interpretation === 'unsigned' && value < 0n) {
    return fail('negative-unsigned', input, {}, `${String(value)} read as unsigned`);
  }

  const { min, max } = wordRange(bits, interpretation);
  if (value < min || value > max) {
    return fail(
      'out-of-range',
      input,
      { min: String(min), max: String(max) },
      `${String(value)} is outside ${String(min)}..${String(max)} for ${bits} bits ${interpretation}`,
    );
  }
  return { ok: true, word: wordFromValue(bits, value, interpretation) };
}

// ---------------------------------------------------------------------------------------------
// Formatting

function groupFromRight(digits: string, size: number): string {
  const groups: string[] = [];
  for (let end = digits.length; end > 0; end -= size) {
    groups.unshift(digits.slice(Math.max(0, end - size), end));
  }
  return groups.join(' ');
}

/**
 * Groups with a space, never `.` or `,`: Danish writes 65.535 where English writes 65,535, and
 * either would read as a decimal point to someone. The space is SI and means the same to both.
 * Four digits stay whole, as SI allows, because `4096` reads better than `4 096`.
 */
function formatDecimal(value: bigint): string {
  const negative = value < 0n;
  const digits = (negative ? -value : value).toString();
  const grouped = digits.length > 4 ? groupFromRight(digits, 3) : digits;
  return negative ? `-${grouped}` : grouped;
}

/**
 * The word as it is written in one base. Binary, octal and hex show every digit the width has,
 * zero-padded, because a leading zero is a bit that is there; they ignore `interpretation`. The
 * decimal is the value under `interpretation` (unsigned unless stated).
 *
 * Every string this returns parses back to the same word with the same radix and interpretation:
 * the separators it inserts are ones `parseWord` ignores.
 */
export function formatWord(
  word: Word,
  radix: Radix,
  interpretation: Interpretation = 'unsigned',
): string {
  if (radix === 10) return formatDecimal(wordValue(word, interpretation));

  const { bitsPerDigit, group } = PATTERN_RADICES[radix];
  const digits = word.pattern
    .toString(radix)
    .toUpperCase()
    .padStart(Math.ceil(word.bits / bitsPerDigit), '0');
  return groupFromRight(digits, group);
}

// ---------------------------------------------------------------------------------------------
// Resizing

export interface Resized {
  readonly word: Word;
  /** Whether the value under the interpretation survived. Widening always preserves it. */
  readonly preserved: boolean;
}

/**
 * Sign extension and truncation are one operation: keep the value modulo 2^bits. Widening a
 * signed word copies its MSB into every new bit, which is what keeps −6 at −6; widening an
 * unsigned word fills with zeros. Narrowing keeps the low bits whatever the interpretation, and
 * `preserved` says whether they still mean the same thing — `0000 1000` cut to four bits is still
 * eight unsigned, but −8 signed.
 */
export function resizeWord(word: Word, bits: number, interpretation: Interpretation): Resized {
  assertBits(bits);
  const value = wordValue(word, interpretation);
  const resized = makeWord(bits, BigInt.asUintN(bits, value));
  return { word: resized, preserved: wordValue(resized, interpretation) === value };
}

// ---------------------------------------------------------------------------------------------
// Arithmetic

export interface Flags {
  readonly N: boolean;
  readonly Z: boolean;
  readonly C: boolean;
  readonly V: boolean;
}

export interface ArithmeticResult {
  readonly word: Word;
  readonly flags: Flags;
}

function assertSameWidth(a: Word, b: Word): void {
  if (a.bits !== b.bits) {
    throw new RangeError(
      `An adder takes two words of one width, not ${a.bits} and ${b.bits} bits.`,
    );
  }
}

/**
 * One ripple adder, which is all a CPU has: subtraction and negation feed it a complement and a
 * carry-in rather than doing arithmetic of their own, so their flags are the adder's flags.
 * V is written as the sign rule — the operands agree and the result does not — which is the same
 * signal as the carry into the MSB XOR the carry out of it, and easier to check by hand.
 */
function adder(a: Word, b: Word, carryIn: bigint): ArithmeticResult {
  const sum = a.pattern + b.pattern + carryIn;
  const word = makeWord(a.bits, BigInt.asUintN(a.bits, sum));
  return {
    word,
    flags: {
      N: msb(word),
      Z: word.pattern === 0n,
      C: sum >> BigInt(a.bits) !== 0n,
      V: msb(a) === msb(b) && msb(word) !== msb(a),
    },
  };
}

/** Throws `RangeError` if the widths differ. */
export function addWords(a: Word, b: Word): ArithmeticResult {
  assertSameWidth(a, b);
  return adder(a, b, 0n);
}

/**
 * a + ~b + 1 on the adder, so C = 1 means no borrow (ARM, 6502), the inverse of x86's CF.
 * Throws `RangeError` if the widths differ.
 */
export function subtractWords(a: Word, b: Word): ArithmeticResult {
  assertSameWidth(a, b);
  const complement = makeWord(b.bits, b.pattern ^ (modulus(b.bits) - 1n));
  return adder(a, complement, 1n);
}

/**
 * 0 − a. The most negative value has no positive twin in the same width, so negating it
 * overflows (V = 1) and returns the same pattern — the classic two's-complement surprise.
 */
export function negateWord(a: Word): ArithmeticResult {
  return subtractWords(makeWord(a.bits, 0n), a);
}
