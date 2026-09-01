/**
 * @bench/core — the pure computational layer of Bench.
 *
 * Rules that this package must always satisfy (see CLAUDE.md):
 *   - zero runtime dependencies
 *   - no React, no DOM, no browser globals
 *   - importable from a plain Node script
 *   - every quantity crossing a module boundary is a `Quantity`, never a raw `number`
 *
 * Phase 2 ships the relation model, the solver, derivations and the validation engine.
 * The tool registry and every UI concern remain Phase 3.
 */

/** Package marker, used by the Phase 0 smoke test to prove the build is importable. */
export const CORE_PACKAGE = '@bench/core' as const;

export {
  type Dimension,
  DIMENSIONLESS,
  dimensionKey,
  dimensionsEqual,
  divideDimensions,
  formatDimension,
  isDimensionless,
  multiplyDimensions,
} from './quantity/dimension.js';

export {
  ALL_UNITS,
  AMPERE,
  CANONICAL_UNITS,
  canonicalUnitFor,
  COULOMB,
  DEGREE_CELSIUS,
  derivedUnit,
  describeDimension,
  FARAD,
  HENRY,
  HERTZ,
  isOffsetUnit,
  KELVIN,
  AMPERE_HOUR,
  HOUR,
  JOULE,
  KELVIN_PER_WATT,
  METRE,
  OHM,
  OHM_METRE,
  PERCENT,
  RATIO,
  SQUARE_METRE,
  SQUARE_MILLIMETRE,
  WATT_HOUR,
  resolveUnit,
  SECOND,
  type Unit,
  VOLT,
  WATT,
} from './quantity/units.js';

export {
  fromBaseValue,
  isFiniteQuantity,
  type Quantity,
  quantity,
  toBaseValue,
} from './quantity/quantity.js';

export { DimensionError, OffsetUnitError } from './quantity/errors.js';

export {
  add,
  convert,
  divide,
  multiply,
  power,
  quantitiesClose,
  scale,
  subtract,
} from './quantity/arithmetic.js';

export { quantityToLatex, unitToLatex } from './quantity/format-latex.js';

export {
  MAX_PREFIX_EXPONENT,
  MIN_PREFIX_EXPONENT,
  PARSE_PREFIXES,
  SI_PREFIXES,
  type SiPrefix,
} from './quantity/prefixes.js';

export {
  type ParseError,
  type ParseErrorCode,
  type ParseOptions,
  type ParseResult,
  parseQuantity,
} from './quantity/parse.js';

export {
  type FormattedQuantity,
  type FormatOptions,
  formatQuantity,
  formatQuantityText,
} from './quantity/format.js';

export {
  E_SERIES_NAMES,
  type ESeriesName,
  seriesDecade,
  seriesValuesAround,
} from './eseries/series.js';

export {
  errorPercent,
  type NearestStandardValues,
  nearestStandardValues,
  type StandardValueMatch,
} from './eseries/lookup.js';

export {
  type CombinationMode,
  type CombinationSearchOptions,
  findBestCombination,
  parallelResistance,
  type ResistorCombination,
  type StandardValueSuggestion,
  suggestStandardValue,
} from './eseries/combinations.js';

// --- Phase 2: relations, solving and validation -----------------------------------------

export type {
  Conflict,
  CourseId,
  Derivation,
  DerivationInput,
  DerivationStep,
  GivenValue,
  LatexRenderer,
  Relation,
  RelationCategory,
  RelationId,
  Severity,
  Solution,
  SolutionInputs,
  SolveInput,
  SolveOutcome,
  StepTemplate,
  ValidationContext,
  ValidationRule,
  VariableDomain,
  VariableId,
  VariableSpec,
  Warning,
  WarningDraft,
} from './relations/types.js';

export { solve } from './relations/solver.js';
export { evaluateRules, makeValidationContext } from './relations/validation.js';
export { makeRenderer, type RenderMode } from './relations/latex.js';

export {
  ALL_RELATIONS,
  relationById,
  relationsByCategory,
  relationsByCourse,
} from './relations/registry.js';

export {
  ALL_RULES,
  batteryDeratingRule,
  conductorDropRule,
  dividerLoadingRule,
  ledCurrentRule,
  resistorDeratingRule,
} from './relations/rules/index.js';

export { batteryRuntime } from './relations/library/battery.js';
export { conductorSizing } from './relations/library/conductor.js';
export { dividerLoaded, dividerUnloaded } from './relations/library/divider.js';
export { ledSeriesResistor } from './relations/library/led.js';
export { parallelNetwork, seriesNetwork } from './relations/library/network.js';
export { ohmsLaw } from './relations/library/ohm.js';
export { resistorTemperatureRise } from './relations/library/thermal.js';
export * as variables from './relations/library/variables.js';

// --- Phase 4: modules that are deliberately not relations --------------------------------

export {
  BAND_COLOURS,
  type BandColour,
  type BandColourSpec,
  bandColour,
  DIGIT_COLOURS,
  MULTIPLIER_COLOURS,
  TOLERANCE_COLOURS,
} from './colourcode/bands.js';
export {
  type BandCount,
  decodeBands,
  type DecodedResistor,
  encodeResistance,
} from './colourcode/code.js';

export {
  amplitudeRatioToDecibels,
  dbmToWatts,
  decibelsToAmplitudeRatio,
  decibelsToPowerRatio,
  powerRatioToDecibels,
  wattsToDbm,
} from './decibel/decibel.js';

export {
  ALUMINIUM_RESISTIVITY,
  awgToSquareMillimetres,
  COPPER_RESISTIVITY,
  formatGauge,
  type GaugeMatch,
  LARGEST_GAUGE,
  nearestGauge,
  SMALLEST_GAUGE,
} from './conductor/awg.js';
