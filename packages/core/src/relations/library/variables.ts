import { ALUMINIUM_RESISTIVITY, COPPER_RESISTIVITY } from '../../conductor/awg.js';
import { quantity } from '../../quantity/quantity.js';
import {
  AMPERE,
  AMPERE_HOUR,
  COUNT,
  DEGREE,
  DEGREE_CELSIUS,
  FARAD,
  HENRY,
  HERTZ,
  HOUR,
  KELVIN,
  KELVIN_PER_WATT,
  METRE,
  OHM,
  OHM_METRE,
  PERCENT,
  RATIO,
  SECOND,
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
/*
 * A voltage across a resistor and the current through it carry a sign: a divider runs off a
 * negative rail as happily as a positive one. Only the lower bound differs from the shared
 * domain, because the non-physical-result rule reads "cannot be negative" from it (ADR 0021);
 * practice still draws these from the rails, so what it asks about is unchanged.
 */
const signedVoltage = { ...voltageDomain, min: quantity(-48, VOLT) } as const;
const signedCurrent = { ...currentDomain, min: quantity(-2, AMPERE) } as const;

const powerDomain = {
  min: quantity(1e-3, WATT),
  max: quantity(10, WATT),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;

// --- Ohm's law and the power set ---------------------------------------------------------
export const V = defineVariable('V', 'V', VOLT, { domain: signedVoltage });
export const I = defineVariable('I', 'I', AMPERE, { domain: signedCurrent });
export const R = defineVariable('R', 'R', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const P = defineVariable('P', 'P', WATT, { domain: powerDomain });

// --- Voltage divider ---------------------------------------------------------------------
export const VIN = defineVariable('Vin', 'V_{in}', VOLT, { domain: signedVoltage });
export const VOUT = defineVariable('Vout', 'V_{out}', VOLT, { domain: signedVoltage });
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
  domain: signedVoltage,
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

// --- Phase 7a: AC, first-order circuits and the bench classics --------------------------

/** E6, because that is the series capacitors and inductors are actually stocked in. */
const E6 = { kind: 'eseries', series: 'E6' } as const;

/** From mains to the top of what a breadboard circuit does honestly. */
const frequencyDomain = {
  min: quantity(0.01, HERTZ),
  max: quantity(10e6, HERTZ),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;
const timeDomain = {
  min: quantity(1e-9, SECOND),
  max: quantity(1000, SECOND),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;

export const FREQUENCY = defineVariable('f', 'f', HERTZ, { domain: frequencyDomain });
export const PERIOD = defineVariable('T', 'T', SECOND, { domain: timeDomain });

/*
 * `L` has meant a conductor's length since Phase 4, so inductance takes another id. The symbol
 * a reader sees is still `L` — only the URL and the solver ever see `Lind`.
 */
export const CAPACITANCE = defineVariable('C', 'C', FARAD, {
  isComponentValue: true,
  domain: {
    min: quantity(10e-12, FARAD),
    max: quantity(10e-3, FARAD),
    sampleScale: 'log',
    realistic: E6,
  },
});
export const INDUCTANCE = defineVariable('Lind', 'L', HENRY, {
  isComponentValue: true,
  domain: {
    min: quantity(100e-9, HENRY),
    max: quantity(10, HENRY),
    sampleScale: 'log',
    realistic: E6,
  },
});

/** A reactance is an impedance's magnitude, measured in ohms like a resistor's. */
const reactanceDomain = {
  min: quantity(0.1, OHM),
  max: quantity(10e6, OHM),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;
export const X_C = defineVariable('XC', 'X_C', OHM, { domain: reactanceDomain });
export const X_L = defineVariable('XL', 'X_L', OHM, { domain: reactanceDomain });

export const TAU = defineVariable('tau', '\\tau', SECOND, { domain: timeDomain });
export const CORNER = defineVariable('fc', 'f_c', HERTZ, { domain: frequencyDomain });

// The step response. `t` is free: battery runtime is `runtime`, written t only on the page.
export const TIME = defineVariable('t', 't', SECOND, { domain: timeDomain });
export const V_INITIAL = defineVariable('V0', 'V_0', VOLT, { domain: signedVoltage });
export const V_FINAL = defineVariable('Vinf', 'V_{\\infty}', VOLT, { domain: signedVoltage });
export const V_AT_T = defineVariable('Vt', 'v_C(t)', VOLT, {
  domain: { min: quantity(-48, VOLT), max: quantity(48, VOLT) },
});
const signedCurrentDomain = {
  min: quantity(-2, AMPERE),
  max: quantity(2, AMPERE),
  sampleScale: 'linear',
  realistic: choices([0, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1], AMPERE),
} as const;
export const I_INITIAL = defineVariable('I0', 'I_0', AMPERE, { domain: signedCurrentDomain });
export const I_FINAL = defineVariable('Iinf', 'I_{\\infty}', AMPERE, {
  domain: signedCurrentDomain,
});
export const I_AT_T = defineVariable('It', 'i_L(t)', AMPERE, {
  domain: { min: quantity(-2, AMPERE), max: quantity(2, AMPERE) },
});

// --- First-order filters -------------------------------------------------------------------
/** |H|, an amplitude ratio. The Bode plot shows it in dB; the relation keeps the ratio. */
export const GAIN = defineVariable('gain', '|H|', RATIO, {
  domain: { min: quantity(0, RATIO), max: quantity(1, RATIO) },
});
export const PHASE = defineVariable('phase', '\\varphi', DEGREE, {
  domain: {
    min: quantity(-90, DEGREE),
    max: quantity(90, DEGREE),
    // A relative tolerance has nothing to hold on to at 0°, the phase of a filter far into its
    // pass band. Half a degree is what anyone reads off a Bode plot.
    tolerance: quantity(0.5, DEGREE),
  },
});

// --- Waveforms -----------------------------------------------------------------------------
/** Mains peaks at 325 V, so the waveform range is wider than a bench rail. */
const amplitudeDomain = {
  min: quantity(0.01, VOLT),
  max: quantity(400, VOLT),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;
export const V_PEAK = defineVariable('Vp', 'V_p', VOLT, { domain: amplitudeDomain });
export const V_PEAK_TO_PEAK = defineVariable('Vpp', 'V_{pp}', VOLT, {
  domain: { ...amplitudeDomain, max: quantity(800, VOLT) },
});
export const V_RMS = defineVariable('Vrms', 'V_{rms}', VOLT, { domain: amplitudeDomain });
/** "Average" here is the rectified average — a symmetric wave's plain mean is zero. */
export const V_AVERAGE = defineVariable('Vavg', 'V_{avg}', VOLT, { domain: amplitudeDomain });

// --- Thévenin and Norton -------------------------------------------------------------------
/** The resistor between a divider's tap and the terminals. */
export const R3 = defineVariable('R3', 'R_3', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const V_THEVENIN = defineVariable('Vth', 'V_{th}', VOLT, { domain: signedVoltage });
export const R_THEVENIN = defineVariable('Rth', 'R_{th}', OHM, { domain: resistanceDomain });
export const I_NORTON = defineVariable('IN', 'I_N', AMPERE, {
  domain: { min: quantity(-2, AMPERE), max: quantity(2, AMPERE) },
});
export const P_MAX = defineVariable('Pmax', 'P_{max}', WATT, {
  domain: { min: quantity(1e-6, WATT), max: quantity(100, WATT) },
});

/*
 * Millman's two sources. `R1` and `R2` are the same ids, with the same symbols, as the
 * divider's — the textbook writes R₁ and R₂ for both — but here they are each source's own
 * resistance, so they carry their own label. A variable's id fixes its dimension everywhere;
 * its label belongs to the relation that uses it.
 */
const SOURCES = choices([-12, -5, 3.3, 5, 9, 12, 15, 24], VOLT);
export const V_SOURCE_1 = defineVariable('V1', 'V_1', VOLT, {
  domain: { ...signedVoltage, realistic: SOURCES },
});
export const V_SOURCE_2 = defineVariable('V2', 'V_2', VOLT, {
  domain: { ...signedVoltage, realistic: SOURCES },
});
export const R1_SOURCE = defineVariable('R1', 'R_1', OHM, {
  labelKey: 'variable.R1.source',
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R2_SOURCE = defineVariable('R2', 'R_2', OHM, {
  labelKey: 'variable.R2.source',
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R3_SHARED = defineVariable('R3', 'R_3', OHM, {
  labelKey: 'variable.R3.shared',
  isComponentValue: true,
  domain: resistanceDomain,
});

/*
 * The load on a Thévenin equivalent is Ohm's law's `V`, `I`, `R` and `P` — the same ids, so the
 * load's voltage and power come from `ohmsLaw` rather than from a second copy of it — written
 * with the subscript a textbook gives a load (ADR 0021).
 */
export const R_LOAD_OHM = defineVariable('R', 'R_L', OHM, {
  labelKey: 'variable.R.load',
  isComponentValue: true,
  domain: resistanceDomain,
});
export const I_LOAD_OHM = defineVariable('I', 'I_L', AMPERE, {
  labelKey: 'variable.I.load',
  domain: { min: quantity(-2, AMPERE), max: quantity(2, AMPERE) },
});
export const V_LOAD_OHM = defineVariable('V', 'V_L', VOLT, {
  labelKey: 'variable.V.load',
  domain: { min: quantity(-48, VOLT), max: quantity(48, VOLT) },
});
export const P_LOAD_OHM = defineVariable('P', 'P_L', WATT, {
  labelKey: 'variable.P.load',
  domain: { min: quantity(0, WATT), max: quantity(100, WATT) },
});

// --- Star and delta ------------------------------------------------------------------------
export const R_STAR_A = defineVariable('Ra', 'R_a', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R_STAR_B = defineVariable('Rb', 'R_b', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R_STAR_C = defineVariable('Rc', 'R_c', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R_DELTA_AB = defineVariable('Rab', 'R_{ab}', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R_DELTA_BC = defineVariable('Rbc', 'R_{bc}', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R_DELTA_CA = defineVariable('Rca', 'R_{ca}', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});

// --- 555 timer -----------------------------------------------------------------------------
/** R_A and R_B, as the TI datasheet names them. R_A also sets the monostable's pulse. */
export const R_A = defineVariable('RA', 'R_A', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const R_B = defineVariable('RB', 'R_B', OHM, {
  isComponentValue: true,
  domain: resistanceDomain,
});
export const T_HIGH = defineVariable('tH', 't_H', SECOND, { domain: timeDomain });
export const T_LOW = defineVariable('tL', 't_L', SECOND, { domain: timeDomain });
export const T_PULSE = defineVariable('tw', 't_w', SECOND, { domain: timeDomain });
export const DUTY = defineVariable('duty', 'D', PERCENT, {
  domain: { min: quantity(0, PERCENT), max: quantity(100, PERCENT) },
});

// --- Zener shunt regulator -----------------------------------------------------------------
/*
 * Drawn from two lists that never cross, so a practice regulator's worst-case input is never
 * above its best case: an unregulated 9–12 V wall adapter, a 12 V battery that charges to 13.8 V.
 */
export const V_IN_MIN = defineVariable('VinMin', 'V_{in(min)}', VOLT, {
  domain: { ...voltageDomain, realistic: choices([9, 10, 12], VOLT) },
});
export const V_IN_MAX = defineVariable('VinMax', 'V_{in(max)}', VOLT, {
  domain: { ...voltageDomain, realistic: choices([12, 13.8, 15], VOLT) },
});
export const V_ZENER = defineVariable('Vz', 'V_Z', VOLT, {
  domain: {
    min: quantity(2.4, VOLT),
    max: quantity(47, VOLT),
    // The E24-ish voltages BZX55 and 1N47xx zeners are sold at.
    realistic: choices([3.3, 4.7, 5.1, 5.6, 6.2, 6.8, 9.1, 12], VOLT),
  },
});
const zenerCurrentDomain = {
  min: quantity(0, AMPERE),
  max: quantity(1, AMPERE),
  sampleScale: 'linear',
  realistic: TWO_FIGURES,
} as const;
export const I_ZENER_MIN = defineVariable('IzMin', 'I_{Z(min)}', AMPERE, {
  domain: { ...zenerCurrentDomain, realistic: choices([0.001, 0.002, 0.005, 0.01], AMPERE) },
});
export const I_ZENER_MAX = defineVariable('IzMax', 'I_{Z(max)}', AMPERE, {
  domain: zenerCurrentDomain,
});
export const I_LOAD_MAX = defineVariable('ILmax', 'I_{L(max)}', AMPERE, {
  domain: {
    ...zenerCurrentDomain,
    realistic: choices([0.005, 0.01, 0.02, 0.05, 0.1], AMPERE),
  },
});
export const I_LOAD_MIN = defineVariable('ILmin', 'I_{L(min)}', AMPERE, {
  domain: { ...zenerCurrentDomain, realistic: choices([0, 0.001, 0.002, 0.005], AMPERE) },
});
export const P_ZENER = defineVariable('Pz', 'P_Z', WATT, {
  domain: { min: quantity(0, WATT), max: quantity(10, WATT) },
});
/** The zener's own rating, read by `zenerPowerRule`. Never solved for. */
export const P_ZENER_RATED = defineVariable('PzRated', 'P_{Z(rated)}', WATT, {
  domain: {
    min: quantity(0.2, WATT),
    max: quantity(5, WATT),
    askable: false,
    realistic: choices([0.4, 0.5, 1, 1.3, 5], WATT),
  },
});

// --- Phase 7b: logic levels, fan-out and timing (02138) ------------------------------------
/*
 * Practice draws a logic family's figures, not a uniform range: a gate's levels and currents are
 * what its datasheet guarantees, and four families' worth of them are real parts a student will
 * meet. The values are the worst-case limits over −40 to 85 °C (0 to 70 °C for 74LS), and the
 * tool's presets cite the same datasheets (`logic-families.ts`, ADR 0022).
 */
const logicVoltageDomain = {
  min: quantity(0, VOLT),
  max: quantity(6, VOLT),
  sampleScale: 'linear',
} as const;
export const V_OH = defineVariable('VOH', 'V_{OH}', VOLT, {
  domain: { ...logicVoltageDomain, realistic: choices([3.84, 2.5, 2.2], VOLT) },
});
export const V_OL = defineVariable('VOL', 'V_{OL}', VOLT, {
  domain: { ...logicVoltageDomain, realistic: choices([0.33, 0.5, 0.55], VOLT) },
});
export const V_IH = defineVariable('VIH', 'V_{IH}', VOLT, {
  domain: { ...logicVoltageDomain, realistic: choices([3.15, 2], VOLT) },
});
export const V_IL = defineVariable('VIL', 'V_{IL}', VOLT, {
  domain: { ...logicVoltageDomain, realistic: choices([1.35, 0.8], VOLT) },
});
/*
 * A noise margin is signed. A negative one is not a circuit that cannot exist — it is a 74LS
 * output driving a 74HC input, which is built every day and fails intermittently — so its domain
 * reaches below zero and the non-physical-result rule leaves it to `noiseMarginRule`.
 */
const noiseMarginDomain = {
  min: quantity(-6, VOLT),
  max: quantity(6, VOLT),
  sampleScale: 'linear',
} as const;
export const NM_HIGH = defineVariable('NMH', 'NM_H', VOLT, { domain: noiseMarginDomain });
export const NM_LOW = defineVariable('NML', 'NM_L', VOLT, { domain: noiseMarginDomain });

/* Currents as magnitudes: a datasheet prints I_OH and I_IL negative because they leave the pin. */
const logicCurrentDomain = {
  min: quantity(1e-7, AMPERE),
  max: quantity(0.1, AMPERE),
  sampleScale: 'log',
} as const;
export const I_OH = defineVariable('IOH', 'I_{OH}', AMPERE, {
  domain: { ...logicCurrentDomain, realistic: choices([4e-3, 0.4e-3, 24e-3], AMPERE) },
});
export const I_OL = defineVariable('IOL', 'I_{OL}', AMPERE, {
  domain: { ...logicCurrentDomain, realistic: choices([4e-3, 8e-3, 24e-3], AMPERE) },
});
export const I_IH = defineVariable('IIH', 'I_{IH}', AMPERE, {
  domain: { ...logicCurrentDomain, realistic: choices([1e-6, 20e-6, 5e-6], AMPERE) },
});
export const I_IL = defineVariable('IIL', 'I_{IL}', AMPERE, {
  domain: { ...logicCurrentDomain, realistic: choices([1e-6, 0.4e-3, 5e-6], AMPERE) },
});
/* Zero is a real fan-out: an output too weak to hold even one input at a valid level. */
const fanOutDomain = {
  min: quantity(0, COUNT),
  max: quantity(1e6, COUNT),
  sampleScale: 'log',
} as const;
export const FAN_OUT_HIGH = defineVariable('NH', 'N_H', COUNT, { domain: fanOutDomain });
export const FAN_OUT_LOW = defineVariable('NL', 'N_L', COUNT, { domain: fanOutDomain });
export const FAN_OUT = defineVariable('N', 'N', COUNT, { domain: fanOutDomain });
/** How many inputs the output actually drives, read by `fanOutRule`. Never solved for. */
export const LOADS = defineVariable('loads', 'n_{loads}', COUNT, {
  domain: {
    min: quantity(1, COUNT),
    max: quantity(1e6, COUNT),
    askable: false,
    realistic: choices([1, 4, 10, 20], COUNT),
  },
});

/*
 * Gate and flip-flop delays: one to a few tens of nanoseconds across these families. A clock
 * period is a few of them, and a ripple counter's settling time a few more.
 */
const gateDelayDomain = {
  min: quantity(1e-10, SECOND),
  max: quantity(1e-6, SECOND),
  sampleScale: 'log',
  realistic: TWO_FIGURES,
} as const;
const practiceDelay = { min: quantity(2e-9, SECOND), max: quantity(40e-9, SECOND) } as const;
export const T_PD_LIST = defineVariable('tpdList', 't', SECOND, {
  arity: 'list',
  domain: { ...gateDelayDomain, ...practiceDelay, askable: false },
});
export const T_LOGIC = defineVariable('tlogic', 't_{logic}', SECOND, {
  domain: { ...gateDelayDomain, ...practiceDelay },
});
export const T_CLOCK_TO_Q = defineVariable('tcq', 't_{cq}', SECOND, {
  domain: { ...gateDelayDomain, ...practiceDelay },
});
export const T_SETUP = defineVariable('tsu', 't_{su}', SECOND, {
  domain: { ...gateDelayDomain, ...practiceDelay },
});
export const T_PD_STAGE = defineVariable('tpd', 't_{pd}', SECOND, {
  domain: { ...gateDelayDomain, ...practiceDelay },
});
export const STAGES = defineVariable('n', 'n', COUNT, {
  domain: {
    min: quantity(1, COUNT),
    max: quantity(64, COUNT),
    realistic: choices([2, 3, 4, 8], COUNT),
  },
});
/*
 * The shortest clock period and the fastest clock, as the timing relations mean them. They are
 * `T` and `f` — `frequencyPeriod`'s, so `f = 1/T` is said once — with the symbols a timing
 * diagram uses; a variable's id fixes its dimension and its symbol belongs to the relation.
 */
export const T_MIN = defineVariable('T', 'T_{min}', SECOND, {
  labelKey: 'variable.Tmin',
  domain: { ...gateDelayDomain, min: quantity(1e-10, SECOND), max: quantity(1e-3, SECOND) },
});
export const F_MAX = defineVariable('f', 'f_{max}', HERTZ, {
  labelKey: 'variable.fmax',
  domain: { min: quantity(1e3, HERTZ), max: quantity(1e10, HERTZ), sampleScale: 'log' },
});
