import { ALUMINIUM_RESISTIVITY, COPPER_RESISTIVITY } from '../../conductor/awg.js';
import { quantity } from '../../quantity/quantity.js';
import {
  AMPERE,
  AMPERE_HOUR,
  DEGREE_CELSIUS,
  HOUR,
  KELVIN,
  KELVIN_PER_WATT,
  METRE,
  OHM,
  OHM_METRE,
  PERCENT,
  RATIO,
  SQUARE_MILLIMETRE,
  type Unit,
  VOLT,
  WATT,
  WATT_HOUR,
} from '../../quantity/units.js';
import type { RealisticValues, VariableDomain, VariableId, VariableSpec } from '../types.js';

/**
 * Shared variable definitions.
 *
 * Domains serve two consumers at once: they bound what is physically admissible, and they
 * are the ranges the practice generator samples. Writing them twice would guarantee they
 * drift, so there is one definition. Resistances sample logarithmically because a uniform
 * draw between 1 Ω and 1 MΩ is a 100 kΩ resistor almost every time.
 *
 * `realistic` is the other half of that: a drawn value is rounded to one that exists. A
 * resistor lands on an E12 value, a supply on a rail somebody actually builds, a cable on a
 * cross-section it is sold in. Without it the practice mode asks about 47 213 Ω.
 */

interface VariableOptions {
  readonly labelKey?: string;
  readonly arity?: 'scalar' | 'list';
  readonly isComponentValue?: boolean;
  readonly domain?: Partial<VariableDomain>;
}

export function defineVariable(
  id: VariableId,
  latexSymbol: string,
  unit: Unit,
  options: VariableOptions = {},
): VariableSpec {
  const domain = options.domain ?? {};
  return {
    id,
    latexSymbol,
    labelKey: options.labelKey ?? `variable.${id}`,
    unit,
    arity: options.arity ?? 'scalar',
    isComponentValue: options.isComponentValue ?? false,
    domain: {
      ...(domain.min ? { min: domain.min } : {}),
      ...(domain.max ? { max: domain.max } : {}),
      ...(domain.realistic ? { realistic: domain.realistic } : {}),
      ...(domain.tolerance ? { tolerance: domain.tolerance } : {}),
      sampleScale: domain.sampleScale ?? 'linear',
      askable: domain.askable ?? true,
    },
  };
}

/** Two significant figures, the default, is right for most things a meter reads. */
const TWO_FIGURES = { kind: 'figures', significantFigures: 2 } as const;

function choices(values: readonly number[], unit: Unit): RealisticValues {
  return { kind: 'choices', values: values.map((value) => quantity(value, unit)) };
}

/** The rails a first-semester circuit is actually built on. */
const RAILS = choices([1.5, 3.3, 5, 9, 12, 15, 24], VOLT);

const voltageDomain = {
  min: quantity(0.1, VOLT),
  max: quantity(48, VOLT),
  sampleScale: 'linear',
  realistic: RAILS,
} as const;
const currentDomain = {
  min: quantity(1e-3, AMPERE),
  max: quantity(2, AMPERE),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;
const resistanceDomain = {
  min: quantity(1, OHM),
  max: quantity(1e6, OHM),
  sampleScale: 'log',
  // E12 rather than E24: a first-semester lab drawer holds E12, and a question about a
  // 4.7 kΩ resistor reads as a real one in a way that 5.1 kΩ does not.
  realistic: { kind: 'eseries', series: 'E12' },
} as const;
const powerDomain = {
  min: quantity(1e-3, WATT),
  max: quantity(10, WATT),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;

// --- Ohm's law and the power set ---------------------------------------------------------
export const V = defineVariable('V', 'V', VOLT, { domain: voltageDomain });
export const I = defineVariable('I', 'I', AMPERE, { domain: currentDomain });
export const R = defineVariable('R', 'R', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const P = defineVariable('P', 'P', WATT, { domain: powerDomain });

// --- Voltage divider ---------------------------------------------------------------------
export const VIN = defineVariable('Vin', 'V_{in}', VOLT, { domain: voltageDomain });
export const VOUT = defineVariable('Vout', 'V_{out}', VOLT, { domain: voltageDomain });
export const R1 = defineVariable('R1', 'R_1', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R2 = defineVariable('R2', 'R_2', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const RLOAD = defineVariable('RL', 'R_L', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
/** An intermediate, never a question: the same physics is asked by the parallel network. */
export const R2_EFFECTIVE = defineVariable('R2eff', 'R_{2\\parallel L}', OHM, {
  domain: { ...resistanceDomain, askable: false },
});
export const VOUT_LOADED = defineVariable('VoutLoaded', 'V_{out(loaded)}', VOLT, {
  domain: voltageDomain,
});

/**
 * How far the unloaded formula is from the truth for this load. Derived only — it exists so
 * a divider tool can state the error rather than leaving it to be inferred from two numbers.
 * Asked in practice, because "how wrong is the unloaded answer here" is trap 5 as a question.
 */
export const LOADING_ERROR = defineVariable('loadingError', '\\varepsilon_{load}', PERCENT, {
  domain: { min: quantity(-100, PERCENT), max: quantity(0, PERCENT) },
});

// --- Thermal -----------------------------------------------------------------------------
export const THETA_JA = defineVariable('thetaJA', '\\theta_{JA}', KELVIN_PER_WATT, {
  domain: {
    min: quantity(10, KELVIN_PER_WATT),
    max: quantity(600, KELVIN_PER_WATT),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});
export const DELTA_T = defineVariable('deltaT', '\\Delta T', KELVIN, {
  domain: {
    min: quantity(0, KELVIN),
    max: quantity(200, KELVIN),
    sampleScale: 'linear',
    realistic: TWO_FIGURES,
    // Kelvin is a ratio scale, but a rise of a fraction of a degree is still a rise: a
    // relative tolerance would demand four figures of a 0.5 K answer.
    tolerance: quantity(0.5, KELVIN),
  },
});
/*
 * Both temperatures carry a fixed tolerance because °C has an offset zero (ADR 0005): a 1%
 * comparison happens in kelvin, where 75 °C and 71 °C are within 1% of each other.
 */
export const T_AMBIENT = defineVariable('Tamb', 'T_{amb}', DEGREE_CELSIUS, {
  domain: {
    min: quantity(-40, DEGREE_CELSIUS),
    max: quantity(85, DEGREE_CELSIUS),
    askable: false,
    realistic: choices([20, 25, 40, 55, 70, 85], DEGREE_CELSIUS),
    tolerance: quantity(0.5, KELVIN),
  },
});
export const T_JUNCTION = defineVariable('Tj', 'T_j', DEGREE_CELSIUS, {
  domain: {
    min: quantity(-40, DEGREE_CELSIUS),
    max: quantity(200, DEGREE_CELSIUS),
    tolerance: quantity(0.5, KELVIN),
  },
});
/** Package rating, read by the derating rule. Never solved for — it comes off a datasheet. */
export const P_RATING = defineVariable('Prating', 'P_{rated}', WATT, {
  domain: {
    min: quantity(0.05, WATT),
    max: quantity(5, WATT),
    sampleScale: 'log',
    askable: false,
    realistic: choices([0.125, 0.25, 0.5, 1, 2], WATT),
  },
});

// --- LED ---------------------------------------------------------------------------------
export const V_SUPPLY = defineVariable('Vs', 'V_s', VOLT, { domain: voltageDomain });
export const V_FORWARD = defineVariable('Vf', 'V_f', VOLT, {
  domain: {
    min: quantity(1.6, VOLT),
    max: quantity(3.6, VOLT),
    sampleScale: 'linear',
    // The forward voltages of the colours in `presets/led.ts`, which is where these come
    // from: red through blue, as a datasheet quotes them.
    realistic: choices([1.8, 2.0, 2.1, 2.2, 3.0, 3.2, 3.4], VOLT),
  },
});
export const I_FORWARD = defineVariable('If', 'I_f', AMPERE, {
  domain: {
    min: quantity(1e-3, AMPERE),
    max: quantity(30e-3, AMPERE),
    sampleScale: 'log',
    realistic: choices([0.002, 0.005, 0.01, 0.015, 0.02, 0.025, 0.03], AMPERE),
  },
});
export const R_SERIES = defineVariable('Rs', 'R_s', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const P_SERIES = defineVariable('Ps', 'P_{R_s}', WATT, { domain: powerDomain });
/** Absolute maximum forward current from the LED datasheet. Read by the LED current rule. */
export const I_FORWARD_MAX = defineVariable('IfMax', 'I_{f(max)}', AMPERE, {
  domain: {
    min: quantity(5e-3, AMPERE),
    max: quantity(100e-3, AMPERE),
    sampleScale: 'log',
    askable: false,
    realistic: choices([0.02, 0.025, 0.03, 0.05], AMPERE),
  },
});

// --- Networks ----------------------------------------------------------------------------
export const R_LIST = defineVariable('Rlist', 'R', OHM, {
  arity: 'list',
  isComponentValue: true,
  domain: { ...resistanceDomain, askable: false },
});
export const R_TOTAL_SERIES = defineVariable('Rseries', 'R_{series}', OHM, {
  domain: resistanceDomain,
});
export const R_TOTAL_PARALLEL = defineVariable('Rparallel', 'R_{parallel}', OHM, {
  domain: resistanceDomain,
});

// --- Battery runtime ---------------------------------------------------------------------
export const Q_CAPACITY = defineVariable('Qcap', 'Q', AMPERE_HOUR, {
  domain: {
    min: quantity(0.01, AMPERE_HOUR),
    max: quantity(200, AMPERE_HOUR),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});
export const E_CAPACITY = defineVariable('Ecap', 'E', WATT_HOUR, {
  domain: {
    min: quantity(0.05, WATT_HOUR),
    max: quantity(1000, WATT_HOUR),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});
export const V_NOMINAL = defineVariable('Vnom', 'V_{nom}', VOLT, {
  domain: {
    min: quantity(1.2, VOLT),
    max: quantity(48, VOLT),
    // Cell chemistries, not rails: alkaline, lithium-ion, a 9 V block, a car battery.
    realistic: choices([1.2, 1.5, 3, 3.7, 7.4, 9, 12], VOLT),
  },
});
export const I_LOAD = defineVariable('Iload', 'I_{load}', AMPERE, {
  domain: {
    min: quantity(1e-4, AMPERE),
    max: quantity(20, AMPERE),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});
export const P_LOAD = defineVariable('Pload', 'P_{load}', WATT, {
  domain: {
    min: quantity(1e-3, WATT),
    max: quantity(500, WATT),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});
/** Fraction of nameplate capacity a real cell delivers at this load and temperature. */
export const DERATING = defineVariable('derating', 'k', RATIO, {
  domain: {
    min: quantity(0.3, RATIO),
    max: quantity(1, RATIO),
    askable: false,
    realistic: choices([0.7, 0.8, 0.85, 0.9], RATIO),
  },
});
export const RUNTIME = defineVariable('runtime', 't', HOUR, {
  domain: {
    min: quantity(0.01, HOUR),
    max: quantity(10000, HOUR),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});

// --- Conductor sizing --------------------------------------------------------------------
/** Copper or aluminium, from the one table that already holds both (ADR 0012). */
export const RESISTIVITY = defineVariable('rho', '\\rho', OHM_METRE, {
  domain: {
    min: quantity(1.5e-8, OHM_METRE),
    max: quantity(1e-7, OHM_METRE),
    askable: false,
    realistic: choices([COPPER_RESISTIVITY, ALUMINIUM_RESISTIVITY], OHM_METRE),
  },
});
export const LENGTH = defineVariable('L', 'L', METRE, {
  domain: {
    // A metre at the short end: below that the drop is not what anybody is sizing a cable for.
    min: quantity(1, METRE),
    max: quantity(500, METRE),
    sampleScale: 'log',
    realistic: TWO_FIGURES,
  },
});
export const AREA = defineVariable('A', 'A', SQUARE_MILLIMETRE, {
  isComponentValue: false,
  domain: {
    min: quantity(0.05, SQUARE_MILLIMETRE),
    max: quantity(120, SQUARE_MILLIMETRE),
    sampleScale: 'log',
    // The cross-sections cable is sold in. Nothing is made at 3.7 mm².
    realistic: choices([0.5, 0.75, 1, 1.5, 2.5, 4, 6, 10, 16, 25], SQUARE_MILLIMETRE),
  },
});
export const V_SOURCE = defineVariable('Vsource', 'V_{source}', VOLT, {
  domain: { min: quantity(1, VOLT), max: quantity(48, VOLT), realistic: RAILS },
});
/** Asked in practice: what share of the supply the cable eats is the question that matters. */
export const DROP_PERCENT = defineVariable('dropPercent', '\\Delta V_{\\%}', PERCENT, {
  domain: { min: quantity(0, PERCENT), max: quantity(100, PERCENT) },
});
