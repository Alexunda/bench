/**
 * Boolean functions of one to four variables, for the truth table, expression and K-map tool.
 *
 * The truth table is the model. An expression is one way of writing it down and the K-map is
 * another, so every view converts to and from `BooleanFunction` rather than translating to the
 * other views directly. That is what keeps three editable views in step without a web of
 * pairwise conversions.
 *
 * Rows and variables are plain integers and booleans, never `Quantity`: rule 4 is about physical
 * quantities, and a truth-table row has no unit to carry.
 *
 * Four variables is the ceiling because the K-map is. Past four a map stops being something a
 * student reads at a glance, and 02138 stops drawing them.
 */

export const MAX_VARIABLES = 4;

/** `'x'` is a don't-care: a row the circuit never sees, so a minimiser may use it either way. */
export type TruthValue = 0 | 1 | 'x';

export interface BooleanFunction {
  /** 1..4 distinct single upper-case letters. variables[0] is the MSB of the row index. */
  readonly variables: readonly string[];
  /** Length 2^n. outputs[i] is the row where the variables, read MSB first, spell i. */
  readonly outputs: readonly TruthValue[];
}

const VARIABLE_NAME = /^[A-Z]$/;

/** Misuse by the caller, not by the user: every path from a text field goes through the parser. */
function checkVariables(variables: readonly string[]): void {
  if (variables.length < 1 || variables.length > MAX_VARIABLES) {
    throw new RangeError(
      `A Boolean function takes 1 to ${MAX_VARIABLES} variables, not ${variables.length}.`,
    );
  }
  const seen = new Set<string>();
  for (const name of variables) {
    if (!VARIABLE_NAME.test(name)) {
      throw new RangeError(`Variable "${name}" is not a single upper-case letter.`);
    }
    if (seen.has(name)) throw new RangeError(`Variable "${name}" appears twice.`);
    seen.add(name);
  }
}

function checkRow(row: number, rowCount: number): void {
  if (!Number.isInteger(row) || row < 0 || row >= rowCount) {
    throw new RangeError(`Row ${row} is outside 0..${rowCount - 1}.`);
  }
}

export function booleanFunction(
  variables: readonly string[],
  outputs: readonly TruthValue[],
): BooleanFunction {
  checkVariables(variables);
  const rowCount = 1 << variables.length;
  if (outputs.length !== rowCount) {
    throw new RangeError(
      `${variables.length} variables need ${rowCount} rows, not ${outputs.length}.`,
    );
  }
  for (const value of outputs as readonly unknown[]) {
    if (value !== 0 && value !== 1 && value !== 'x') {
      throw new RangeError(`${JSON.stringify(value)} is not 0, 1 or 'x'.`);
    }
  }
  return { variables: [...variables], outputs: [...outputs] };
}

/**
 * The Σm(…) + d(…) notation textbooks write a function in. A row in both lists is a
 * contradiction, not a preference, so it throws rather than letting one list win.
 */
export function fromMinterms(
  variables: readonly string[],
  minterms: readonly number[],
  dontCares: readonly number[] = [],
): BooleanFunction {
  checkVariables(variables);
  const rowCount = 1 << variables.length;
  const outputs = new Array<TruthValue>(rowCount).fill(0);
  for (const row of minterms) {
    checkRow(row, rowCount);
    outputs[row] = 1;
  }
  for (const row of dontCares) {
    checkRow(row, rowCount);
    if (outputs[row] === 1) throw new RangeError(`Row ${row} is both a minterm and a don't-care.`);
    outputs[row] = 'x';
  }
  return { variables: [...variables], outputs };
}

function rowsWhere(f: BooleanFunction, wanted: TruthValue): readonly number[] {
  return f.outputs.flatMap((value, row) => (value === wanted ? [row] : []));
}

/** Rows that are 1, ascending. */
export function mintermsOf(f: BooleanFunction): readonly number[] {
  return rowsWhere(f, 1);
}

/** Rows that are 0, ascending — the terms of the product-of-sums form. */
export function maxtermsOf(f: BooleanFunction): readonly number[] {
  return rowsWhere(f, 0);
}

export function dontCaresOf(f: BooleanFunction): readonly number[] {
  return rowsWhere(f, 'x');
}

function bitsOf(row: number, count: number): readonly boolean[] {
  return Array.from({ length: count }, (_, k) => ((row >> (count - 1 - k)) & 1) === 1);
}

/** The value of each variable on that row, in variable order. */
export function rowAssignment(f: BooleanFunction, row: number): readonly boolean[] {
  checkRow(row, f.outputs.length);
  return bitsOf(row, f.variables.length);
}

// ---------------------------------------------------------------------------------------------
// Expressions
// ---------------------------------------------------------------------------------------------

export type Expression =
  | { readonly kind: 'constant'; readonly value: boolean }
  | { readonly kind: 'variable'; readonly name: string }
  | { readonly kind: 'not'; readonly operand: Expression }
  | { readonly kind: 'and' | 'or' | 'xor'; readonly operands: readonly Expression[] };

type Operation = Extract<Expression, { readonly operands: readonly Expression[] }>;

export type ExpressionErrorCode =
  | 'empty'
  | 'unexpected-character'
  | 'unexpected-end'
  | 'unbalanced-parenthesis'
  | 'missing-operand'
  | 'too-many-variables';

export interface ExpressionError {
  readonly code: ExpressionErrorCode;
  readonly input: string;
  /** Index into `input` where the problem is. `input.length` means "at the end". */
  readonly position: number;
  /** 'digital.expression.error.' + camelCase(code). */
  readonly messageKey: string;
  readonly params: Readonly<Record<string, string>>;
  /** Developer-facing detail, English, never rendered to the user. */
  readonly detail: string;
}

export type ExpressionParseResult =
  | {
      readonly ok: true;
      readonly expression: Expression;
      /** The variables the expression mentions, sorted A→Z. */
      readonly variables: readonly string[];
    }
  | { readonly ok: false; readonly error: ExpressionError };

type ParseFailure = Extract<ExpressionParseResult, { readonly ok: false }>;

const MESSAGE_KEYS: Readonly<Record<ExpressionErrorCode, string>> = {
  empty: 'digital.expression.error.empty',
  'unexpected-character': 'digital.expression.error.unexpectedCharacter',
  'unexpected-end': 'digital.expression.error.unexpectedEnd',
  'unbalanced-parenthesis': 'digital.expression.error.unbalancedParenthesis',
  'missing-operand': 'digital.expression.error.missingOperand',
  'too-many-variables': 'digital.expression.error.tooManyVariables',
};

function expressionError(
  code: ExpressionErrorCode,
  input: string,
  position: number,
  params: Readonly<Record<string, string>>,
  detail: string,
): ExpressionError {
  return { code, input, position, messageKey: MESSAGE_KEYS[code], params, detail };
}

type TokenKind =
  | 'or'
  | 'xor'
  | 'and'
  | 'not-prefix'
  | 'not-postfix'
  | 'open'
  | 'close'
  | 'variable'
  | 'constant'
  | 'end';

interface Token {
  readonly kind: TokenKind;
  readonly position: number;
  readonly text: string;
}

/**
 * Every spelling a student meets: the course notes' `+` and `·`, the programmer's `|`, `&`,
 * `!` and `^`, and the logician's `∨`, `∧`, `¬` and `⊕`. `⋅` (U+22C5) is there because it is
 * what a copy of KaTeX's `\cdot` pastes as.
 */
const SYMBOLS: ReadonlyMap<string, TokenKind> = new Map<string, TokenKind>([
  ['+', 'or'],
  ['|', 'or'],
  ['∨', 'or'],
  ['^', 'xor'],
  ['⊕', 'xor'],
  ['·', 'and'],
  ['⋅', 'and'],
  ['*', 'and'],
  ['&', 'and'],
  ['∧', 'and'],
  ['!', 'not-prefix'],
  ['~', 'not-prefix'],
  ['¬', 'not-prefix'],
  ["'", 'not-postfix'],
  ['’', 'not-postfix'],
  ['(', 'open'],
  [')', 'close'],
]);

/** The tokens that can begin an operand, and so continue a product by juxtaposition. */
const STARTS_OPERAND: ReadonlySet<TokenKind> = new Set<TokenKind>([
  'variable',
  'constant',
  'open',
  'not-prefix',
]);

type Lexed =
  | { readonly ok: true; readonly tokens: readonly Token[]; readonly variables: readonly string[] }
  | ParseFailure;

/**
 * Lexical problems — a character that means nothing, a fifth variable — are found here, before
 * the grammar is consulted, because they are what the student has to fix first: no
 * rearrangement of operators makes `A + 2` or `ABCDE` legal.
 *
 * Iterating by code point keeps an emoji one character in the error, not half a surrogate pair.
 */
function tokenize(input: string): Lexed {
  const tokens: Token[] = [];
  const variables = new Set<string>();
  let position = 0;
  for (const character of input) {
    const at = position;
    position += character.length;
    if (/\s/u.test(character)) continue;

    const symbol = SYMBOLS.get(character);
    if (symbol !== undefined) {
      tokens.push({ kind: symbol, position: at, text: character });
    } else if (/^[A-Za-z]$/.test(character)) {
      const name = character.toUpperCase();
      variables.add(name);
      if (variables.size > MAX_VARIABLES) {
        const max = String(MAX_VARIABLES);
        return failure('too-many-variables', input, at, { max }, `"${name}" is a fifth variable.`);
      }
      tokens.push({ kind: 'variable', position: at, text: name });
    } else if (character === '0' || character === '1') {
      tokens.push({ kind: 'constant', position: at, text: character });
    } else {
      return failure('unexpected-character', input, at, { character }, `"${character}" at ${at}.`);
    }
  }
  tokens.push({ kind: 'end', position: input.length, text: '' });
  return { ok: true, tokens, variables: [...variables].sort() };
}

function failure(
  code: ExpressionErrorCode,
  input: string,
  position: number,
  params: Readonly<Record<string, string>>,
  detail: string,
): ParseFailure {
  return { ok: false, error: expressionError(code, input, position, params, detail) };
}

/** Double negation cancels as it is built, so `A''` and `!(!A)` are simply `A`. */
function negate(operand: Expression): Expression {
  return operand.kind === 'not' ? operand.operand : { kind: 'not', operand };
}

/** One operand is itself; a same-kind child is flattened, so `A(BC)` is one product of three. */
function combine(kind: Operation['kind'], operands: readonly Expression[]): Expression {
  if (operands.length === 1) return operands[0] as Expression;
  return {
    kind,
    operands: operands.flatMap((operand) =>
      'operands' in operand && operand.kind === kind ? operand.operands : [operand],
    ),
  };
}

/**
 * Recursive descent, one method per precedence level. A failure is recorded and `undefined`
 * returned up the stack, rather than thrown, so the parser never uses exceptions for what is
 * ordinary bad input (ADR 0006).
 */
class Parser {
  failure: ExpressionError | undefined;
  private index = 0;
  private depth = 0;
  private readonly input: string;
  private readonly tokens: readonly Token[];

  constructor(input: string, tokens: readonly Token[]) {
    this.input = input;
    this.tokens = tokens;
  }

  parse(): Expression | undefined {
    const expression = this.parseOr();
    if (expression === undefined) return undefined;
    // After a complete expression only `)` or the end can remain; everything else continues it.
    const rest = this.peek();
    if (rest.kind === 'end') return expression;
    return this.fail('unbalanced-parenthesis', rest.position, { character: ')' }, 'Stray ")".');
  }

  private peek(): Token {
    // The parser never consumes `end`, so the index cannot run past it.
    return this.tokens[this.index] as Token;
  }

  private accept(kind: TokenKind): boolean {
    if (this.peek().kind !== kind) return false;
    this.index++;
    return true;
  }

  private fail(
    code: ExpressionErrorCode,
    position: number,
    params: Readonly<Record<string, string>>,
    detail: string,
  ): undefined {
    this.failure = expressionError(code, this.input, position, params, detail);
    return undefined;
  }

  private sequence(
    kind: Operation['kind'],
    operand: () => Expression | undefined,
    more: () => boolean,
  ): Expression | undefined {
    const operands: Expression[] = [];
    do {
      const next = operand();
      if (next === undefined) return undefined;
      operands.push(next);
    } while (more());
    return combine(kind, operands);
  }

  private parseOr(): Expression | undefined {
    return this.sequence(
      'or',
      () => this.parseXor(),
      () => this.accept('or'),
    );
  }

  private parseXor(): Expression | undefined {
    return this.sequence(
      'xor',
      () => this.parseAnd(),
      () => this.accept('xor'),
    );
  }

  /** AND is either written or implied: `AB`, `A B`, `A(B+C)` and `A'B` are all products. */
  private parseAnd(): Expression | undefined {
    return this.sequence(
      'and',
      () => this.parseUnary(),
      () => this.accept('and') || STARTS_OPERAND.has(this.peek().kind),
    );
  }

  private parseUnary(): Expression | undefined {
    if (this.accept('not-prefix')) {
      const operand = this.parseUnary();
      return operand === undefined ? undefined : negate(operand);
    }
    let expression = this.parseAtom();
    while (expression !== undefined && this.accept('not-postfix')) {
      expression = negate(expression);
    }
    return expression;
  }

  private parseAtom(): Expression | undefined {
    const token = this.peek();
    switch (token.kind) {
      case 'variable':
        this.index++;
        return { kind: 'variable', name: token.text };
      case 'constant':
        this.index++;
        return { kind: 'constant', value: token.text === '1' };
      case 'open': {
        this.index++;
        this.depth++;
        const inner = this.parseOr();
        if (inner === undefined) return undefined;
        if (!this.accept('close')) {
          // Point at the bracket that was never closed, not at the end where it was noticed.
          return this.fail(
            'unbalanced-parenthesis',
            token.position,
            { character: '(' },
            'Unclosed "(".',
          );
        }
        this.depth--;
        return inner;
      }
      case 'close':
        return this.depth === 0
          ? this.fail('unbalanced-parenthesis', token.position, { character: ')' }, 'Stray ")".')
          : this.fail('missing-operand', token.position, {}, 'Nothing before ")".');
      case 'end':
        return this.fail('unexpected-end', token.position, {}, 'The input ends mid-expression.');
      default:
        return this.fail('missing-operand', token.position, {}, `"${token.text}" has no operand.`);
    }
  }
}

/**
 * Grammar, lowest precedence first: OR (`+ | ∨`), XOR (`^ ⊕`), AND (`· * & ∧` or juxtaposition),
 * NOT (prefix `! ~ ¬`, postfix `' ’`), then a letter, `0`, `1` or a parenthesised expression.
 * Whitespace is ignored and lower-case letters are read as upper-case.
 */
export function parseExpression(text: string): ExpressionParseResult {
  if (/^\s*$/u.test(text)) return failure('empty', text, 0, {}, 'The expression is empty.');

  const lexed = tokenize(text);
  if (!lexed.ok) return lexed;

  const parser = new Parser(text, lexed.tokens);
  const expression = parser.parse();
  if (expression === undefined) return { ok: false, error: parser.failure as ExpressionError };
  return { ok: true, expression, variables: lexed.variables };
}

/**
 * Every operand is evaluated, even after a product has already gone false, so a missing
 * variable is reported whatever the other inputs happen to be.
 */
export function evaluateExpression(
  expression: Expression,
  assignment: Readonly<Record<string, boolean>>,
): boolean {
  const all = (operands: readonly Expression[]): readonly boolean[] =>
    operands.map((operand) => evaluateExpression(operand, assignment));
  switch (expression.kind) {
    case 'constant':
      return expression.value;
    case 'variable': {
      const value = assignment[expression.name];
      if (typeof value !== 'boolean') {
        throw new RangeError(`Variable "${expression.name}" has no value.`);
      }
      return value;
    }
    case 'not':
      return !evaluateExpression(expression.operand, assignment);
    case 'and':
      return all(expression.operands).every(Boolean);
    case 'or':
      return all(expression.operands).some(Boolean);
    case 'xor':
      // n-input XOR is odd parity, which is what a cascade of two-input XOR gates computes.
      return all(expression.operands).filter(Boolean).length % 2 === 1;
  }
}

function collectVariables(expression: Expression, into: Set<string>): void {
  switch (expression.kind) {
    case 'constant':
      return;
    case 'variable':
      into.add(expression.name);
      return;
    case 'not':
      collectVariables(expression.operand, into);
      return;
    default:
      for (const operand of expression.operands) collectVariables(operand, into);
  }
}

/**
 * Variables default to the expression's own, sorted; an expression with none uses ['A'], so a
 * constant still has a two-row table to show rather than a table with no rows.
 */
export function truthTableOf(
  expression: Expression,
  variables?: readonly string[],
): BooleanFunction {
  const own = new Set<string>();
  collectVariables(expression, own);
  const names = variables ?? (own.size === 0 ? ['A'] : [...own].sort());
  checkVariables(names);

  const outputs: TruthValue[] = [];
  for (let row = 0; row < 1 << names.length; row++) {
    const bits = bitsOf(row, names.length);
    const assignment = Object.fromEntries(names.map((name, k) => [name, bits[k] === true]));
    outputs.push(evaluateExpression(expression, assignment) ? 1 : 0);
  }
  return { variables: [...names], outputs };
}

/** A constant, or a negated one: written next to another factor it would read as a number. */
function isConstantLike(expression: Expression): boolean {
  return (
    expression.kind === 'constant' ||
    (expression.kind === 'not' && isConstantLike(expression.operand))
  );
}

function joinFactors(
  factors: readonly Expression[],
  render: (factor: Expression) => string,
  between: (left: Expression, right: Expression) => string,
): string {
  return factors
    .map((factor, i) => {
      const previous = factors[i - 1];
      return (previous === undefined ? '' : between(previous, factor)) + render(factor);
    })
    .join('');
}

/**
 * KaTeX source. An overline already groups its contents, so nothing inside one is
 * parenthesised. Two overlined factors side by side get a thin space: drawn touching, `A̅B̅`
 * reads as one long bar, which is the NAND it is not.
 */
export function expressionLatex(expression: Expression): string {
  switch (expression.kind) {
    case 'constant':
      return expression.value ? '1' : '0';
    case 'variable':
      return expression.name;
    case 'not':
      return `\\overline{${expressionLatex(expression.operand)}}`;
    case 'or':
      return expression.operands.map(expressionLatex).join(' + ');
    case 'xor':
      return expression.operands
        .map((operand) =>
          operand.kind === 'or' ? `(${expressionLatex(operand)})` : expressionLatex(operand),
        )
        .join(' \\oplus ');
    case 'and':
      return joinFactors(
        expression.operands,
        (factor) =>
          factor.kind === 'or' || factor.kind === 'xor'
            ? `(${expressionLatex(factor)})`
            : expressionLatex(factor),
        (left, right) => {
          if (isConstantLike(left) || isConstantLike(right)) return ' \\cdot ';
          return left.kind === 'not' && right.kind === 'not' ? '\\,' : '';
        },
      );
  }
}

/**
 * Plain ASCII that `parseExpression` reads back to an equivalent expression: postfix `'`,
 * juxtaposition for AND, ` + ` and ` ^ `. A constant in a product gets an explicit `*`, because
 * `A1` or `10` would read as a name or a number.
 */
export function expressionText(expression: Expression): string {
  switch (expression.kind) {
    case 'constant':
      return expression.value ? '1' : '0';
    case 'variable':
      return expression.name;
    case 'not': {
      const inner = expressionText(expression.operand);
      return 'operands' in expression.operand ? `(${inner})'` : `${inner}'`;
    }
    case 'or':
      return expression.operands.map(expressionText).join(' + ');
    case 'xor':
      return expression.operands
        .map((operand) =>
          operand.kind === 'or' ? `(${expressionText(operand)})` : expressionText(operand),
        )
        .join(' ^ ');
    case 'and':
      return joinFactors(
        expression.operands,
        (factor) =>
          factor.kind === 'or' || factor.kind === 'xor'
            ? `(${expressionText(factor)})`
            : expressionText(factor),
        (left, right) => (isConstantLike(left) || isConstantLike(right) ? '*' : ''),
      );
  }
}
