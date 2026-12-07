import {
  type LocalisedText,
  type SolverFace,
  type ToolManifest,
  type ToolPreset,
  type ToolVariant,
  VARIANT_KEY,
} from './types.js';

/**
 * Which relations, rows and example a tool is showing right now.
 *
 * A plain tool has one face, itself. A tool with variants has one per variant, picked by the
 * `variant` key in the URL — so a link to the high-pass filter opens the high-pass filter — and
 * falls back to the first when the key is missing or names nothing.
 */

export interface ActiveFace extends SolverFace {
  readonly variant: ToolVariant | undefined;
}

export function activeVariant(
  tool: ToolManifest,
  params: Readonly<Record<string, string>>,
): ToolVariant | undefined {
  const variants = tool.variants;
  if (!variants || variants.length === 0) return undefined;
  return variants.find((variant) => variant.id === params[VARIANT_KEY]) ?? variants[0];
}

export function activeFace(
  tool: ToolManifest,
  params: Readonly<Record<string, string>>,
): ActiveFace {
  const variant = activeVariant(tool, params);
  if (!variant) return { ...tool, variant: undefined };
  return {
    relations: variant.relations,
    variables: variant.variables,
    example: variant.example,
    ...(variant.parameters ? { parameters: variant.parameters } : {}),
    ...(variant.presets ? { presets: variant.presets } : {}),
    variant,
  };
}

/** Every face a tool can show: what a test has to check, so no variant escapes it. */
export function facesOf(tool: ToolManifest): readonly SolverFace[] {
  return tool.variants && tool.variants.length > 0 ? tool.variants : [tool];
}

/** The worked example for a face, with its variant named so the URL reopens on it. */
export function exampleFor(face: ActiveFace): Readonly<Record<string, string>> {
  return face.variant ? { [VARIANT_KEY]: face.variant.id, ...face.example } : face.example;
}

/**
 * The parameters for switching to another variant.
 *
 * The new variant's worked example, except where the user has already typed a value for one of
 * the same inputs: switching a filter from low-pass to high-pass keeps its R, C and f, and a sine
 * turned into a square wave keeps its peak — which is the comparison worth making. Only the
 * example's own keys carry over, so the switch can never leave the new face over-determined.
 */
export function switchVariant(
  params: Readonly<Record<string, string>>,
  next: ToolVariant,
): Readonly<Record<string, string>> {
  const values: Record<string, string> = { [VARIANT_KEY]: next.id };
  for (const [id, example] of Object.entries(next.example)) {
    const typed = params[id];
    values[id] = typed !== undefined && typed.trim() !== '' ? typed : example;
  }
  return values;
}

/**
 * Presets in rows: one per group, in the order each group first appears, and one unlabelled row
 * for presets that have none — which is every preset a tool had before groups existed.
 */
export function presetGroups(presets: readonly ToolPreset[]): readonly {
  readonly group: LocalisedText | undefined;
  readonly presets: readonly ToolPreset[];
}[] {
  const rows: { group: LocalisedText | undefined; presets: ToolPreset[] }[] = [];
  for (const preset of presets) {
    const key = preset.group?.en;
    const row = rows.find((candidate) => candidate.group?.en === key);
    if (row) row.presets.push(preset);
    else rows.push({ group: preset.group, presets: [preset] });
  }
  return rows;
}
