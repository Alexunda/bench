import type {
  CourseId,
  ESeriesName,
  Quantity,
  Relation,
  RelationCategory,
  ValidationRule,
  VariableId,
  VariableSpec,
} from '@bench/core';

import type { ComponentType } from 'react';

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

/** A named set of field values — an LED colour, a conductor material. */
export interface ToolPreset {
  readonly id: string;
  readonly label: LocalisedText;
  readonly values: Readonly<Record<string, string>>;
}

/**
 * A tool that is not a solver draws its own face: a colour code has bands to render, a
 * converter has no unknown to find. It still keeps its state in the URL like every other
 * tool, so the link is shareable either way.
 */
export interface ToolPanelProps {
  readonly params: Readonly<Record<string, string>>;
  readonly onParamsChange: (next: Readonly<Record<string, string>>) => void;
}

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
  /** Optional one-click starting points, such as an LED colour or a conductor material. */
  readonly presets?: readonly ToolPreset[];
  /** Set on a tool that is a lookup or a converter rather than a solver. */
  readonly panel?: ComponentType<ToolPanelProps>;
  /**
   * An extra line under one readout, for a secondary reading that is not a unit conversion —
   * the AWG equivalent of a cross-section, say. Returns a finished, localised string, so the
   * tool keeps its strings and `ToolPage` stays ignorant of what any of them mean.
   */
  readonly annotate?: (context: {
    readonly id: VariableId;
    readonly value: Quantity;
    readonly t: (key: string, params?: Readonly<Record<string, string | number>>) => string;
  }) => string | undefined;
}

/** A list variable's values travel through the URL joined by this, not by a comma —
 *  a comma is a decimal separator on a Danish keyboard. */
export const LIST_SEPARATOR = '|';
