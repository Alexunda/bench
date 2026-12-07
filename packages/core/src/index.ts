/**
 * @bench/core — the pure computational layer of Bench.
 *
 * Rules that this package must always satisfy (see CLAUDE.md):
 *   - zero runtime dependencies
 *   - no React, no DOM, no browser globals
 *   - importable from a plain Node script
 *   - every quantity crossing a module boundary is a `Quantity`, never a raw `number`
 *
 * Phase 2 shipped the relation model, the solver, derivations and the validation engine;
 * Phase 4 added the modules that are deliberately neither a unit nor a relation; Phase 5
 * adds the simulation kernel. Every UI concern lives in `apps/web` and always has.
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
  COUNT,
  DEGREE,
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
  errorPercent,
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
  PracticeSpec,
  RealisticValues,
  Relation,
  RelationCategory,
  RelationId,
  Severity,
  Solution,
  SolutionInputs,
  SolutionKey,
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

export { requireSolved, solve } from './relations/solver.js';
export {
  findSolution,
  isStatement,
  solutionKey,
  solutionSteps,
  statementsOf,
} from './relations/solutions.js';
export { evaluateRules, makeValidationContext } from './relations/validation.js';
export { makeRenderer, type RenderMode } from './relations/latex.js';
export { sweep, type SweepOptions, type SweepPoint, type SweepScale } from './relations/sweep.js';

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
  fanOutRule,
  ledCurrentRule,
  noiseMarginRule,
  nonPhysicalResultRule,
  resistorDeratingRule,
  zenerPowerRule,
} from './relations/rules/index.js';

export { batteryRuntime } from './relations/library/battery.js';
export { conductorSizing } from './relations/library/conductor.js';
export { dividerLoaded, dividerUnloaded } from './relations/library/divider.js';
export { ledSeriesResistor } from './relations/library/led.js';
export { parallelNetwork, seriesNetwork } from './relations/library/network.js';
export { ohmsLaw } from './relations/library/ohm.js';
export { resistorTemperatureRise } from './relations/library/thermal.js';
// Phase 7a
export { highPassFilter, lowPassFilter } from './relations/library/filter.js';
export { frequencyPeriod } from './relations/library/period.js';
export { capacitiveReactance, inductiveReactance } from './relations/library/reactance.js';
export { deltaToStar, starToDelta } from './relations/library/star-delta.js';
export { theveninDivider, theveninLoad, theveninMillman } from './relations/library/thevenin.js';
export {
  TIMER555_THRESHOLD,
  TIMER555_TRIGGER,
  timer555Astable,
  timer555Monostable,
} from './relations/library/timer555.js';
export {
  capacitorStep,
  cornerFrequency,
  inductorStep,
  rcTimeConstant,
  rlTimeConstant,
} from './relations/library/transient.js';
export {
  sineWave,
  squareWave,
  triangularWave,
  waveformPeakToPeak,
} from './relations/library/waveform.js';
export { zenerShuntRegulator } from './relations/library/zener.js';
// Phase 7b
export { fanOut, noiseMargin } from './relations/library/logic.js';
export { criticalPath, rippleCounter, synchronousTiming } from './relations/library/timing.js';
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

// --- Phase 5: the simulation kernel ------------------------------------------------------

export type { ChannelSpec, SimModel, SimSeconds, TraceColour, TraceIndex } from './sim/types.js';
export { createRng, type Rng } from './sim/rng.js';
export { createSignalBuffer, type SignalBuffer, type TraceEnvelope } from './sim/buffer.js';
export { createEngine, DEFAULT_TRANSPORT, type Engine, type TransportState } from './sim/engine.js';
export { findTrigger, type TriggerSlope, type TriggerSpec } from './sim/trigger.js';
export { dutyCycle, frequency, maximum, mean, minimum, peakToPeak, rms } from './sim/measure.js';
export {
  createSineGenerator,
  DEFAULT_SAMPLES_PER_PERIOD,
  type SineOptions,
} from './sim/models/sine.js';

export {
  LN9,
  nextSquareEdge,
  relax,
  relaxAverage,
  riseTimeToTau,
  settlingTime,
  type SquareProgram,
  squareLevelAt,
  switchedAverage,
  tauToRiseTime,
} from './sim/first-order.js';

export { lightnessFromLuminance, luminanceFromLightness } from './perception/lightness.js';

export {
  type BusConfig,
  type BusLoad,
  type BusLoadKind,
  type BusSegment,
  type BusSolution,
  type BusSweep,
  type BusSweepPoint,
  type BusTap,
  busSag,
  busValidationContext,
  CURRENT_SINK_COMPLIANCE,
  lumpedRun,
  MAX_BUS_TAPS,
  solveBus,
  sweepBus,
  tapLetter,
  totalConductorResistance,
} from './sim/bus/bus.js';
export { busSagRule, pwmFilterRule } from './relations/rules/index.js';
export { createPowerBusModel, POWER_BUS_DT, type PowerBusModel } from './sim/models/power-bus.js';
export {
  CMOS_INPUT_HIGH,
  CMOS_INPUT_LOW,
  createGpioModel,
  type EdgeDirection,
  gpioEdge,
  type GpioEdge,
  type GpioOperatingPoint,
  gpioOperatingPoint,
  type GpioOptions,
  gpioProgramPosition,
  gpioTimestep,
  type ProgramPosition,
} from './sim/models/gpio.js';
// --- Phase 6: the learning layer ---------------------------------------------------------

export {
  type FormulaSheet,
  formulaSheet,
  sheetEntry,
  type SheetEntry,
  type SheetFormula,
  type SheetSection,
  type SheetVariable,
} from './learning/sheet.js';

export {
  ANSWER_TOLERANCE_PERCENT,
  answerTolerance,
  checkAnswer,
  GIVEN_FIGURES,
  generateProblem,
  type PracticeCheck,
  type PracticeDepth,
  practiceDomain,
  type PracticeGiven,
  type PracticeOptions,
  type PracticeProblem,
  practiceRelations,
} from './learning/practice.js';

export {
  analyseLedPwm,
  analyseMotorPwm,
  analyseRcFilter,
  createPwmModel,
  type LedPwmAnalysis,
  type MotorPwmAnalysis,
  type PwmLoad,
  type PwmLoadKind,
  type PwmModel,
  type PwmOptions,
  perceivedBrightness,
  PWM_RESOLUTION,
  pwmFilterContext,
  pwmTimestep,
  quantizeDuty,
  type RcFilterAnalysis,
  SMALL_DC_MOTOR,
} from './sim/models/pwm.js';

// --- Phase 7b: digital (02138) ------------------------------------------------------------
// Discrete values are not quantities: a word, a Boolean function and a flip-flop's next state
// are plain functions over their own types (ADR 0022).

export {
  type ArithmeticResult,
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
  type Resized,
  resizeWord,
  subtractWords,
  toggleBit,
  type Word,
  wordBits,
  wordFromValue,
  type WordParseError,
  type WordParseErrorCode,
  type WordParseOptions,
  type WordParseResult,
  type WordRange,
  wordRange,
  wordValue,
} from './digital/word.js';

export {
  type BooleanFunction,
  booleanFunction,
  dontCaresOf,
  evaluateExpression,
  type Expression,
  type ExpressionError,
  type ExpressionErrorCode,
  expressionLatex,
  type ExpressionParseResult,
  expressionText,
  fromMinterms,
  MAX_VARIABLES,
  maxtermsOf,
  mintermsOf,
  parseExpression,
  rowAssignment,
  truthTableOf,
  type TruthValue,
} from './digital/boolean.js';

export {
  type Implicant,
  implicantCovers,
  type Literal,
  minimalProduct,
  minimalSum,
  primeImplicants,
  productLiterals,
  productOfSums,
  sumLiterals,
  sumOfProducts,
} from './digital/minimise.js';

export {
  grayCode,
  implicantRectangles,
  type KmapLayout,
  kmapLayout,
  type KmapRectangle,
} from './digital/kmap.js';

export {
  evaluateGate,
  GATE_KINDS,
  gateArity,
  gateExpression,
  type GateKind,
} from './digital/gates.js';

export {
  type CharacteristicRow,
  type CharacteristicTable,
  characteristicTable,
  type FlipFlopKind,
  type NextState,
  nextState,
  type StorageKind,
  storageInputs,
} from './digital/flipflop.js';

export {
  COUNTER_BITS,
  type CounterTiming,
  counterTiming,
  createSequentialModel,
  parsePattern,
  SEQUENTIAL_CIRCUITS,
  type SequentialCircuit,
  sequentialInputs,
  type SequentialOptions,
  sequentialTimestep,
} from './sim/models/sequential.js';
