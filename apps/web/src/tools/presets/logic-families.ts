import type { ToolPreset } from '../types.js';

/**
 * Four logic families' guaranteed levels and currents, for the fan-out and compatibility checker.
 *
 * Every figure is the worst case a TI datasheet guarantees — over −40 to 85 °C for the CMOS
 * parts and 0 to 70 °C for 74LS — because a compatibility check that works only at room
 * temperature is the failure it exists to catch. Currents are magnitudes; the datasheets print
 * I_OH and I_IL negative because they flow out of the pin. The relations' practice values are
 * drawn from these same figures (`variables.ts`).
 *
 * - **74HC** — SN74HC00, SCLS181H (Aug 2021), §6.3 and §6.5, V_CC = 4.5 V, I_O = 4 mA.
 *   I_I is ±1000 nA over temperature at V_CC = 6 V; §6.5 prints the unit as µA, a typo the
 *   military table §6.6 shows by giving the same numbers in nA.
 * - **74HCT** — SN74HCT00, SCLS062F (Oct 2022), §5.2 and §5.4. V_OH at V_CC = 4.5 V and −4 mA;
 *   V_OL and I_I are specified only at V_CC = 5.5 V, 4 mA. TTL-level inputs: 2.0 V and 0.8 V.
 * - **74LS** — SN74LS00, SDLS025D (May 2017), §6.3 and §6.6, V_CC = 4.75 V: V_OH 2.5 V at
 *   −0.4 mA, V_OL 0.5 V at 8 mA, I_IH 20 µA, I_IL −0.4 mA. (Older revisions gave V_OH 2.7 V for
 *   the SN74LS; this one prints 2.5 V for both grades.)
 * - **LVCMOS 3.3 V** — SN74LVC00A, SCAS279U (Jul 2024), §5.4 and §5.7, V_CC = 3 V at ±24 mA:
 *   V_OH 2.2 V, V_OL 0.55 V, V_IH 2.0 V, V_IL 0.8 V, I_I ±5 µA.
 */

export interface LogicFamily {
  readonly id: string;
  readonly name: string;
  /** What the family guarantees at its output, when driving. */
  readonly output: {
    readonly VOH: string;
    readonly VOL: string;
    readonly IOH: string;
    readonly IOL: string;
  };
  /** What it needs, and draws, at its input, when driven. */
  readonly input: {
    readonly VIH: string;
    readonly VIL: string;
    readonly IIH: string;
    readonly IIL: string;
  };
}

export const LOGIC_FAMILIES: readonly LogicFamily[] = [
  {
    id: 'hc',
    name: '74HC',
    output: { VOH: '3.84V', VOL: '0.33V', IOH: '4m', IOL: '4m' },
    input: { VIH: '3.15V', VIL: '1.35V', IIH: '1u', IIL: '1u' },
  },
  {
    id: 'hct',
    name: '74HCT',
    output: { VOH: '3.84V', VOL: '0.33V', IOH: '4m', IOL: '4m' },
    input: { VIH: '2V', VIL: '0.8V', IIH: '1u', IIL: '1u' },
  },
  {
    id: 'ls',
    name: '74LS',
    output: { VOH: '2.5V', VOL: '0.5V', IOH: '0.4m', IOL: '8m' },
    input: { VIH: '2V', VIL: '0.8V', IIH: '20u', IIL: '0.4m' },
  },
  {
    id: 'lvc',
    name: 'LVCMOS 3.3 V',
    output: { VOH: '2.2V', VOL: '0.55V', IOH: '24m', IOL: '24m' },
    input: { VIH: '2V', VIL: '0.8V', IIH: '5u', IIL: '5u' },
  },
];

const DRIVER = { da: 'Driver', en: 'Driver' } as const;
const RECEIVER = { da: 'Modtager', en: 'Receiver' } as const;

/** One row of drivers and one of receivers: a family on each end of the wire, picked apart. */
export const LOGIC_FAMILY_PRESETS: readonly ToolPreset[] = [
  ...LOGIC_FAMILIES.map((family) => ({
    id: `out-${family.id}`,
    label: { da: family.name, en: family.name },
    values: family.output,
    group: DRIVER,
  })),
  ...LOGIC_FAMILIES.map((family) => ({
    id: `in-${family.id}`,
    label: { da: family.name, en: family.name },
    values: family.input,
    group: RECEIVER,
  })),
];
