/**
 * What a latch or a flip-flop does next, as the characteristic table a course writes it.
 *
 * The table is the definition. `nextState` reads it rather than restating it as `J·Q̄ + K̄·Q`,
 * so the simulator, the table the tool prints and the tests are one statement of each part's
 * behaviour, not three.
 *
 * Discrete, like the rest of `digital/`: a level is a bit, not a voltage, and nothing here is a
 * `Quantity` (ADR 0022). When a level becomes a voltage — a noise margin, a fan-out — that is a
 * relation.
 */

export type StorageKind = 'sr' | 'd' | 't' | 'jk';
export type FlipFlopKind = Exclude<StorageKind, 'sr'>;

/**
 * What the output becomes: a fixed level, the level it had, the other one — or, for an SR latch
 * with both inputs asserted, nothing the part promises.
 */
export type NextState = 0 | 1 | 'hold' | 'toggle' | 'forbidden';

export interface CharacteristicRow {
  /** One bit per input, in the order `inputs` names them. */
  readonly inputs: readonly (0 | 1)[];
  readonly next: NextState;
}

export interface CharacteristicTable {
  readonly inputs: readonly string[];
  readonly rows: readonly CharacteristicRow[];
}

const TABLES: Readonly<Record<StorageKind, CharacteristicTable>> = {
  /*
   * The NOR latch. Both inputs high drives both outputs low, which is not a stored state — and
   * when both are released together the latch races and settles wherever the gates' mismatch
   * sends it. The simulator shows the race at gate level; the table can only say "forbidden".
   */
  sr: {
    inputs: ['S', 'R'],
    rows: [
      { inputs: [0, 0], next: 'hold' },
      { inputs: [0, 1], next: 0 },
      { inputs: [1, 0], next: 1 },
      { inputs: [1, 1], next: 'forbidden' },
    ],
  },
  d: {
    inputs: ['D'],
    rows: [
      { inputs: [0], next: 0 },
      { inputs: [1], next: 1 },
    ],
  },
  t: {
    inputs: ['T'],
    rows: [
      { inputs: [0], next: 'hold' },
      { inputs: [1], next: 'toggle' },
    ],
  },
  /* The JK is the SR with its forbidden row made useful: both inputs high toggles. */
  jk: {
    inputs: ['J', 'K'],
    rows: [
      { inputs: [0, 0], next: 'hold' },
      { inputs: [0, 1], next: 0 },
      { inputs: [1, 0], next: 1 },
      { inputs: [1, 1], next: 'toggle' },
    ],
  },
};

export function characteristicTable(kind: StorageKind): CharacteristicTable {
  return TABLES[kind];
}

/** The input names, in the order a table, a pattern and a channel list use them. */
export function storageInputs(kind: StorageKind): readonly string[] {
  return TABLES[kind].inputs;
}

/**
 * The state after one active clock edge, given the state before it and the inputs at the edge.
 * Throws for a wrong number of inputs, which is a programming error rather than a user's.
 */
export function nextState(kind: FlipFlopKind, q: boolean, inputs: readonly boolean[]): boolean {
  const table = TABLES[kind];
  if (inputs.length !== table.inputs.length) {
    throw new RangeError(
      `a ${kind} flip-flop takes ${table.inputs.length} inputs, got ${inputs.length}`,
    );
  }
  const row = table.rows.find((candidate) =>
    candidate.inputs.every((bit, index) => (bit === 1) === inputs[index]),
  );
  // Every combination of a flip-flop's inputs has a row; only the latch has a forbidden one.
  const next = (row as CharacteristicRow).next;
  if (next === 'hold') return q;
  if (next === 'toggle') return !q;
  return next === 1;
}
