import type {
  CourseId,
  ESeriesName,
  Quantity,
  Relation,
  RelationCategory,
  SolveOutcome,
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
  /**
   * Presets that fill different fields are separate choices: a gate's driver and its receiver are
   * two logic families, picked independently. Presets sharing a group sit in one labelled row.
   */
  readonly group?: LocalisedText;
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

/**
 * What a solver tool shows: the relations it solves, the rows it displays and the worked example
 * it opens on. A plain tool has one; a tool with variants has one per variant.
 */
export interface SolverFace {
  readonly relations: readonly Relation[];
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
  /** Optional one-click starting points, such as an LED colour or a conductor material. */
  readonly presets?: readonly ToolPreset[];
}

/**
 * One of several relation sets a single page can switch between: a low-pass or a high-pass
 * filter, an astable or a monostable 555, a sine or a square wave. They share a page because
 * they share a question — what comes out of this filter — and differ only in the circuit.
 */
export interface ToolVariant extends SolverFace {
  /** URL-safe. Travels in the URL under `variant`. */
  readonly id: string;
  readonly label: LocalisedText;
}

/**
 * What a tool's picture is drawn from. It receives the solve rather than recomputing anything,
 * so a curve drawn under a readout cannot disagree with it; anything it plots across a range it
 * gets from core's `sweep`, which solves the same relations again.
 */
export interface ToolVisualiseProps {
  readonly outcome: SolveOutcome;
  /** The active variant's id, or undefined for a tool without variants. */
  readonly variant: string | undefined;
  readonly params: Readonly<Record<string, string>>;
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
  /**
   * Switchable relation sets on one page. A tool that has them keeps everything in them: its own
   * `relations`, `variables` and `example` stay empty, so nothing is said in two places. The
   * first variant is the one a fresh visit opens on.
   */
  readonly variants?: readonly ToolVariant[];
  /** A picture under the readouts — a Bode plot, a charging curve, a schematic. */
  readonly visualise?: ComponentType<ToolVisualiseProps>;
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

/**
 * What the app knows about a tool before opening it: enough to list it in the rail and find it
 * with ⌘K. Read from the tool file at build time, without running it, so these fields are
 * written out as literals in every manifest (ADR 0023). The rest of the tool loads on demand.
 */
export interface ToolIndexEntry extends Pick<
  ToolManifest,
  'id' | 'title' | 'blurb' | 'category' | 'courses' | 'keywords'
> {
  /** The tool's file, as the registry's lazy glob names it: `./ohms-law.tool.ts`. */
  readonly file: string;
}

/** A list variable's values travel through the URL joined by this, not by a comma —
 *  a comma is a decimal separator on a Danish keyboard. */
export const LIST_SEPARATOR = '|';

/** The URL key that holds a tool's active variant. */
export const VARIANT_KEY = 'variant';
