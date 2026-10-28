import { ALL_RELATIONS } from '@bench/core';
import { describe, expect, it } from 'vitest';

import { LOCALES } from '../i18n/types.js';
import { facesOf } from './faces.js';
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

  // Every check on what a tool shows runs on every face it can show: a variant is a tool's
  // worth of relations, rows and example, and a broken one would otherwise slip through.
  it.each(ALL_TOOLS)('$id declares a spec for every variable it displays', (tool) => {
    for (const face of facesOf(tool)) {
      const declared = new Set<string>();
      for (const relation of face.relations) {
        for (const variable of relation.variables) declared.add(variable.id);
      }
      for (const parameter of face.parameters ?? []) declared.add(parameter.id);

      for (const id of face.variables) {
        expect(declared, `${tool.id} shows "${id}" but nothing declares it`).toContain(id);
      }
    }
  });

  it.each(ALL_TOOLS)('$id only uses relations that are in the core registry', (tool) => {
    const known = new Set(ALL_RELATIONS.map((relation) => relation.id));
    for (const face of facesOf(tool)) {
      for (const relation of face.relations) {
        expect(known, `${relation.id} is not registered in core`).toContain(relation.id);
      }
    }
  });

  it.each(ALL_TOOLS)('$id has a worked example, so the form is never empty on arrival', (tool) => {
    for (const face of facesOf(tool)) {
      expect(Object.keys(face.example).length).toBeGreaterThan(0);
    }
  });

  it.each(ALL_TOOLS.filter((tool) => !tool.panel))(
    '$id only seeds variables it actually displays',
    (tool) => {
      for (const face of facesOf(tool)) {
        for (const key of Object.keys(face.example)) {
          expect(face.variables, `example sets "${key}", which is not displayed`).toContain(key);
        }
      }
    },
  );

  it.each(ALL_TOOLS)('$id is either a solver or a panel, never neither', (tool) => {
    // A panel tool draws its own face and has no unknown to find, so it declares no
    // relations. A solver tool must declare at least one, or its readout is always empty.
    if (tool.panel) return;
    for (const face of facesOf(tool)) {
      expect(face.relations.length, `${tool.id} has no relations and no panel`).toBeGreaterThan(0);
      expect(face.variables.length).toBeGreaterThan(0);
    }
  });

  it.each(ALL_TOOLS.filter((tool) => tool.variants))(
    '$id keeps everything in its variants, so nothing is said twice',
    (tool) => {
      expect(tool.panel).toBeUndefined();
      expect(tool.relations).toEqual([]);
      expect(tool.variables).toEqual([]);
      expect(tool.example).toEqual({});

      const ids = (tool.variants ?? []).map((variant) => variant.id);
      expect(ids.length).toBeGreaterThan(1);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
      for (const variant of tool.variants ?? []) {
        for (const locale of LOCALES) expect(variant.label[locale]?.trim()).toBeTruthy();
      }
    },
  );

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
