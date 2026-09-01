import { ALL_RELATIONS } from '@bench/core';
import { describe, expect, it } from 'vitest';

import { LOCALES } from '../i18n/types.js';
import { ALL_TOOLS, populatedCategories, toolById } from './registry.js';

/**
 * The acceptance test for this phase is that adding a tool means adding exactly one file.
 * These checks are what make that safe: a malformed manifest fails here rather than rendering
 * a blank field or a missing label in the browser.
 */

describe('tool registry', () => {
  it('discovers tools from disk rather than from a hand-maintained list', () => {
    expect(ALL_TOOLS.length).toBeGreaterThan(0);
    expect(ALL_TOOLS.map((tool) => tool.id)).toContain('ohms-law');
  });

  it('has unique ids', () => {
    const ids = ALL_TOOLS.map((tool) => tool.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(ALL_TOOLS)('$id uses a url-safe id', (tool) => {
    expect(tool.id).toMatch(/^[a-z0-9-]+$/);
  });

  it.each(ALL_TOOLS)('$id has a title, blurb and keywords in every language', (tool) => {
    for (const locale of LOCALES) {
      expect(tool.title[locale]?.trim()).toBeTruthy();
      expect(tool.blurb[locale]?.trim()).toBeTruthy();
      expect(tool.keywords[locale].length).toBeGreaterThan(0);
    }
  });

  it.each(ALL_TOOLS)('$id declares a spec for every variable it displays', (tool) => {
    const declared = new Set<string>();
    for (const relation of tool.relations) {
      for (const variable of relation.variables) declared.add(variable.id);
    }
    for (const parameter of tool.parameters ?? []) declared.add(parameter.id);

    for (const id of tool.variables) {
      expect(declared, `${tool.id} shows "${id}" but nothing declares it`).toContain(id);
    }
  });

  it.each(ALL_TOOLS)('$id only uses relations that are in the core registry', (tool) => {
    const known = new Set(ALL_RELATIONS.map((relation) => relation.id));
    for (const relation of tool.relations) {
      expect(known, `${relation.id} is not registered in core`).toContain(relation.id);
    }
  });

  it.each(ALL_TOOLS)('$id has a worked example, so the form is never empty on arrival', (tool) => {
    expect(Object.keys(tool.example).length).toBeGreaterThan(0);
  });

  it.each(ALL_TOOLS.filter((tool) => !tool.panel))(
    '$id only seeds variables it actually displays',
    (tool) => {
      for (const key of Object.keys(tool.example)) {
        expect(tool.variables, `example sets "${key}", which is not displayed`).toContain(key);
      }
    },
  );

  it.each(ALL_TOOLS)('$id is either a solver or a panel, never neither', (tool) => {
    // A panel tool draws its own face and has no unknown to find, so it declares no
    // relations. A solver tool must declare at least one, or its readout is always empty.
    if (tool.panel) return;
    expect(tool.relations.length, `${tool.id} has no relations and no panel`).toBeGreaterThan(0);
    expect(tool.variables.length).toBeGreaterThan(0);
  });

  it('finds a tool by id and reports a miss', () => {
    expect(toolById('ohms-law')?.id).toBe('ohms-law');
    expect(toolById('nope')).toBeUndefined();
  });

  it('lists only categories that contain a tool', () => {
    for (const category of populatedCategories()) {
      expect(ALL_TOOLS.some((tool) => tool.category === category)).toBe(true);
    }
  });
});
