import type {
  CourseId,
  ESeriesName,
  Relation,
  RelationCategory,
  ValidationRule,
  VariableId,
  VariableSpec,
} from '@bench/core';

import type { Locale } from '../i18n/types.js';

/**
 * A tool is data, not a code path.
 *
 * Architecture rule 3: adding a tool means adding one file. Nothing here is a component and
 * nothing here is a route — `ToolPage` renders any manifest, and the registry discovers
 * files on disk, so navigation, routing and search all pick a new tool up on their own.
 *
 * Display strings live on the manifest rather than in the locale files, so a new tool needs
 * no edit anywhere else. Strings that core emits — relation names, explanations, warnings —
 * stay in the dictionaries, because they belong to the relation, not the tool.
 */

export type LocalisedText = Readonly<Record<Locale, string>>;
export type LocalisedList = Readonly<Record<Locale, readonly string[]>>;

export interface ToolManifest {
  /** URL slug. `#/ohms-law`. */
  readonly id: string;
  readonly title: LocalisedText;
  readonly blurb: LocalisedText;
  /** Groups the tool in the rail. */
  readonly category: RelationCategory;
  readonly courses: readonly CourseId[];
  /** Extra search terms for ⌘K, beyond the title. */
  readonly keywords: LocalisedList;
  readonly relations: readonly Relation[];
  readonly rules: readonly ValidationRule[];
  /** Display order of the variable rows. Each row is an input until it is derived. */
  readonly variables: readonly VariableId[];
  /**
   * Specs for inputs that no relation declares, because nothing solves for them — a package
   * rating, an absolute maximum. They come off a datasheet and exist to be read by a rule.
   */
  readonly parameters?: readonly VariableSpec[];
  /**
   * A worked example, as the engineering-notation strings a user would type. Loaded on
   * first visit so no tool is ever an empty form.
   */
  readonly example: Readonly<Record<string, string>>;
  /** Which series the E-series suggestion uses for this tool's component values. */
  readonly eSeries: ESeriesName;
}
