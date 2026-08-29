import { quantity } from '../../quantity/quantity.js';
import {
  AMPERE,
  DEGREE_CELSIUS,
  KELVIN,
  KELVIN_PER_WATT,
  OHM,
  type Unit,
  VOLT,
  WATT,
} from '../../quantity/units.js';
import type { VariableDomain, VariableId, VariableSpec } from '../types.js';

/**
 * Shared variable definitions.
 *
 * Domains serve two consumers at once: they bound what is physically admissible, and they
 * are the ranges the Phase 6 practice generator samples. Writing them twice would guarantee
 * they drift, so there is one definition. Resistances sample logarithmically because a
 * uniform draw between 1 Ω and 1 MΩ is a 100 kΩ resistor almost every time.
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
      sampleScale: domain.sampleScale ?? 'linear',
      askable: domain.askable ?? true,
    },
  };
}

const voltageDomain = {
  min: quantity(0.1, VOLT),
  max: quantity(48, VOLT),
  sampleScale: 'linear',
} as const;
const currentDomain = {
  min: quantity(1e-3, AMPERE),
  max: quantity(2, AMPERE),
  sampleScale: 'log',
} as const;
const resistanceDomain = {
  min: quantity(1, OHM),
  max: quantity(1e6, OHM),
  sampleScale: 'log',
} as const;
const powerDomain = {
  min: quantity(1e-3, WATT),
  max: quantity(10, WATT),
  sampleScale: 'log',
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
export const R2_EFFECTIVE = defineVariable('R2eff', 'R_{2\\parallel L}', OHM, {
  domain: { ...resistanceDomain, askable: false },
});
export const VOUT_LOADED = defineVariable('VoutLoaded', 'V_{out(loaded)}', VOLT, {
  domain: voltageDomain,
});

// --- Thermal -----------------------------------------------------------------------------
export const THETA_JA = defineVariable('thetaJA', '\\theta_{JA}', KELVIN_PER_WATT, {
  domain: {
    min: quantity(10, KELVIN_PER_WATT),
    max: quantity(600, KELVIN_PER_WATT),
    sampleScale: 'log',
  },
});
export const DELTA_T = defineVariable('deltaT', '\\Delta T', KELVIN, {
  domain: { min: quantity(0, KELVIN), max: quantity(200, KELVIN), sampleScale: 'linear' },
});
export const T_AMBIENT = defineVariable('Tamb', 'T_{amb}', DEGREE_CELSIUS, {
  domain: { min: quantity(-40, DEGREE_CELSIUS), max: quantity(85, DEGREE_CELSIUS), askable: false },
});
export const T_JUNCTION = defineVariable('Tj', 'T_j', DEGREE_CELSIUS, {
  domain: { min: quantity(-40, DEGREE_CELSIUS), max: quantity(200, DEGREE_CELSIUS) },
});
/** Package rating, read by the derating rule. Never solved for — it comes off a datasheet. */
export const P_RATING = defineVariable('Prating', 'P_{rated}', WATT, {
  domain: { min: quantity(0.05, WATT), max: quantity(5, WATT), sampleScale: 'log', askable: false },
});

// --- LED ---------------------------------------------------------------------------------
export const V_SUPPLY = defineVariable('Vs', 'V_s', VOLT, { domain: voltageDomain });
export const V_FORWARD = defineVariable('Vf', 'V_f', VOLT, {
  domain: { min: quantity(1.6, VOLT), max: quantity(3.6, VOLT), sampleScale: 'linear' },
});
export const I_FORWARD = defineVariable('If', 'I_f', AMPERE, {
  domain: { min: quantity(1e-3, AMPERE), max: quantity(30e-3, AMPERE), sampleScale: 'log' },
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
