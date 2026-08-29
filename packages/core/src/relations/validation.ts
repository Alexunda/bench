import type { Quantity } from '../quantity/quantity.js';
import type {
  Derivation,
  ValidationContext,
  ValidationRule,
  VariableId,
  Warning,
} from './types.js';

/**
 * The validation-rule engine.
 *
 * A rule reads a solved result set and returns zero or more warnings. Rules must tolerate a
 * partially-solved context, because a tool renders continuously while someone is still
 * filling the form in — a rule that throws on a missing value would break the field.
 */

export function makeValidationContext(
  values: ReadonlyMap<VariableId, Quantity>,
  lists: ReadonlyMap<VariableId, readonly Quantity[]>,
  derivations: readonly Derivation[],
): ValidationContext {
  return {
    value: (id) => values.get(id),
    list: (id) => lists.get(id),
    has: (id) => values.has(id) || lists.has(id),
    derivations,
  };
}

export function evaluateRules(
  rules: readonly ValidationRule[],
  context: ValidationContext,
): readonly Warning[] {
  const warnings: Warning[] = [];

  for (const rule of rules) {
    for (const draft of rule.evaluate(context)) {
      warnings.push({
        ruleId: rule.id,
        severity: draft.severity ?? rule.severity,
        messageKey: draft.messageKey ?? rule.messageKey,
        params: draft.params,
        variables: draft.variables,
      });
    }
  }

  return warnings;
}
