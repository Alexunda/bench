import { add, divide, multiply, subtract } from '../../quantity/arithmetic.js';
import { type Quantity, quantity, toBaseValue } from '../../quantity/quantity.js';
import { COUNT } from '../../quantity/units.js';
import type { Relation } from '../types.js';
import {
  FAN_OUT,
  FAN_OUT_HIGH,
  FAN_OUT_LOW,
  I_IH,
  I_IL,
  I_OH,
  I_OL,
  NM_HIGH,
  NM_LOW,
  V_IH,
  V_IL,
  V_OH,
  V_OL,
} from './variables.js';

/**
 * Whether one logic gate can drive another: the levels have to agree, and the current has to go
 * round.
 *
 * Both are read off two datasheets — the driver's output side and the receiver's input side — and
 * neither is a property of one part alone. A 74HC output is a perfectly good output and a 74LS
 * input a perfectly good input; a 74LS output cannot reliably drive a 74HC input high, because
 * the worst-case high it guarantees is below the lowest voltage the HC input promises to read as
 * high. That is what a negative noise margin says, and why it is allowed to be negative here.
 *
 * Currents are magnitudes. A datasheet prints `I_OH` and `I_IL` negative because they leave the
 * pin; the arithmetic of "how many inputs does this feed" only needs how much.
 */

/**
 * How many whole inputs a current feeds. Rounded down, because the inputs a driver cannot fully
 * supply are inputs it does not drive — and with a whisker of tolerance first, so `4 mA / 0.4 mA`
 * is 10 even when floating point makes it 9.999999999999998.
 */
function wholeInputs(drive: Quantity, perInput: Quantity): Quantity {
  const ratio = toBaseValue(divide(drive, perInput));
  return quantity(Math.floor(ratio * (1 + 1e-9)), COUNT);
}

export const noiseMargin: Relation = {
  id: 'logic.noiseMargin',
  nameKey: 'relation.logic.noiseMargin.name',
  courses: ['02138'],
  category: 'digital',
  noteKey: 'relation.logic.noiseMargin.note',
  variables: [V_OH, V_IH, NM_HIGH, V_IL, V_OL, NM_LOW],
  practice: { sample: ['VOH', 'VOL', 'VIH', 'VIL'] },
  solutions: [
    {
      solves: 'NMH',
      requires: ['VOH', 'VIH'],
      statement: true,
      compute: ({ scalar }) => subtract(scalar('VOH'), scalar('VIH')),
      latex: (w) => `${w('NMH')} = ${w('VOH')} - ${w('VIH')}`,
      explanationKey: 'relation.logic.noiseMargin.explain.NMH',
    },
    {
      solves: 'NML',
      requires: ['VIL', 'VOL'],
      statement: true,
      compute: ({ scalar }) => subtract(scalar('VIL'), scalar('VOL')),
      latex: (w) => `${w('NML')} = ${w('VIL')} - ${w('VOL')}`,
      explanationKey: 'relation.logic.noiseMargin.explain.NML',
    },
    {
      solves: 'VOH',
      requires: ['NMH', 'VIH'],
      compute: ({ scalar }) => add(scalar('VIH'), scalar('NMH')),
      latex: (w) => `${w('VOH')} = ${w('VIH')} + ${w('NMH')}`,
      explanationKey: 'relation.logic.noiseMargin.explain.VOH',
      steps: [{ use: 'NMH(VIH,VOH)', explanationKey: 'relation.logic.noiseMargin.step.VOH.1' }],
    },
    {
      solves: 'VIH',
      requires: ['NMH', 'VOH'],
      compute: ({ scalar }) => subtract(scalar('VOH'), scalar('NMH')),
      latex: (w) => `${w('VIH')} = ${w('VOH')} - ${w('NMH')}`,
      explanationKey: 'relation.logic.noiseMargin.explain.VIH',
      steps: [{ use: 'NMH(VIH,VOH)', explanationKey: 'relation.logic.noiseMargin.step.VIH.1' }],
    },
    {
      solves: 'VIL',
      requires: ['NML', 'VOL'],
      compute: ({ scalar }) => add(scalar('VOL'), scalar('NML')),
      latex: (w) => `${w('VIL')} = ${w('VOL')} + ${w('NML')}`,
      explanationKey: 'relation.logic.noiseMargin.explain.VIL',
      steps: [{ use: 'NML(VIL,VOL)', explanationKey: 'relation.logic.noiseMargin.step.VIL.1' }],
    },
    {
      solves: 'VOL',
      requires: ['NML', 'VIL'],
      compute: ({ scalar }) => subtract(scalar('VIL'), scalar('NML')),
      latex: (w) => `${w('VOL')} = ${w('VIL')} - ${w('NML')}`,
      explanationKey: 'relation.logic.noiseMargin.explain.VOL',
      steps: [{ use: 'NML(VIL,VOL)', explanationKey: 'relation.logic.noiseMargin.step.VOL.1' }],
    },
  ],
};

/**
 * DC fan-out: how many inputs one output can hold at a valid level, high and low.
 *
 * Each side is a whole number of inputs, rounded down, and the fan-out is the smaller side —
 * an output that can hold 400 inputs high but only 10 low drives 10. The rearrangements answer
 * the design question the other way round: the most each input may draw, or the least drive
 * that serves a given number of them. They are bounds rather than inverses of the floor, and say
 * so where they are explained.
 */
export const fanOut: Relation = {
  id: 'logic.fanOut',
  nameKey: 'relation.logic.fanOut.name',
  courses: ['02138'],
  category: 'digital',
  noteKey: 'relation.logic.fanOut.note',
  variables: [I_OH, I_IH, FAN_OUT_HIGH, I_OL, I_IL, FAN_OUT_LOW, FAN_OUT],
  practice: { sample: ['IOH', 'IOL', 'IIH', 'IIL'] },
  solutions: [
    {
      solves: 'NH',
      requires: ['IOH', 'IIH'],
      statement: true,
      compute: ({ scalar }) => wholeInputs(scalar('IOH'), scalar('IIH')),
      latex: (w) => `${w('NH')} = \\left\\lfloor \\frac{${w('IOH')}}{${w('IIH')}} \\right\\rfloor`,
      explanationKey: 'relation.logic.fanOut.explain.NH',
    },
    {
      solves: 'NL',
      requires: ['IOL', 'IIL'],
      statement: true,
      compute: ({ scalar }) => wholeInputs(scalar('IOL'), scalar('IIL')),
      latex: (w) => `${w('NL')} = \\left\\lfloor \\frac{${w('IOL')}}{${w('IIL')}} \\right\\rfloor`,
      explanationKey: 'relation.logic.fanOut.explain.NL',
    },
    {
      solves: 'N',
      requires: ['NH', 'NL'],
      statement: true,
      compute: ({ scalar }) => {
        const high = scalar('NH');
        const low = scalar('NL');
        return toBaseValue(high) <= toBaseValue(low) ? high : low;
      },
      latex: (w) => `${w('N')} = \\min\\left(${w('NH')},\\ ${w('NL')}\\right)`,
      explanationKey: 'relation.logic.fanOut.explain.N',
    },
    {
      solves: 'IIH',
      requires: ['IOH', 'NH'],
      compute: ({ scalar }) => divide(scalar('IOH'), scalar('NH')),
      latex: (w) => `${w('IIH')} = \\frac{${w('IOH')}}{${w('NH')}}`,
      explanationKey: 'relation.logic.fanOut.explain.IIH',
      steps: [{ use: 'NH(IIH,IOH)', explanationKey: 'relation.logic.fanOut.step.IIH.1' }],
    },
    {
      solves: 'IOH',
      requires: ['IIH', 'NH'],
      compute: ({ scalar }) => multiply(scalar('NH'), scalar('IIH')),
      latex: (w) => `${w('IOH')} = ${w('NH')} \\cdot ${w('IIH')}`,
      explanationKey: 'relation.logic.fanOut.explain.IOH',
      steps: [{ use: 'NH(IIH,IOH)', explanationKey: 'relation.logic.fanOut.step.IOH.1' }],
    },
    {
      solves: 'IIL',
      requires: ['IOL', 'NL'],
      compute: ({ scalar }) => divide(scalar('IOL'), scalar('NL')),
      latex: (w) => `${w('IIL')} = \\frac{${w('IOL')}}{${w('NL')}}`,
      explanationKey: 'relation.logic.fanOut.explain.IIL',
      steps: [{ use: 'NL(IIL,IOL)', explanationKey: 'relation.logic.fanOut.step.IIL.1' }],
    },
    {
      solves: 'IOL',
      requires: ['IIL', 'NL'],
      compute: ({ scalar }) => multiply(scalar('NL'), scalar('IIL')),
      latex: (w) => `${w('IOL')} = ${w('NL')} \\cdot ${w('IIL')}`,
      explanationKey: 'relation.logic.fanOut.explain.IOL',
      steps: [{ use: 'NL(IIL,IOL)', explanationKey: 'relation.logic.fanOut.step.IOL.1' }],
    },
  ],
};
