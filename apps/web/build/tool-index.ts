import { readdirSync, readFileSync } from 'node:fs';

import ts from 'typescript';
import type { Plugin } from 'vite';

/**
 * The tool index: what the rail and ⌘K need to list a tool, read from the tool files at build
 * time without running them (ADR 0023).
 *
 * A tool is still one file. What changed in Phase 8 is that a tool's code — its panel, its
 * picture, the simulator and the core modules behind them — loads when the tool is opened
 * rather than with the app, so the first screen stops growing with every tool added. The list
 * of tools still has to exist up front, and these six fields are all of it.
 *
 * They are read from the source with the TypeScript parser, so they must be written out as
 * literals: strings, arrays and objects of strings. Anything else stops the build with the file
 * and the field named, and `registry.test.ts` checks the index against every real manifest.
 */

export const TOOL_INDEX_MODULE = 'virtual:tool-index';
const RESOLVED = `\0${TOOL_INDEX_MODULE}`;

export const INDEX_FIELDS = ['id', 'title', 'blurb', 'category', 'courses', 'keywords'] as const;

type Literal = string | readonly Literal[] | { readonly [key: string]: Literal };

const TOOL_FILE = /\.tool\.tsx?$/;

export function toolIndex(toolsDir: string): Plugin {
  return {
    name: 'bench:tool-index',
    resolveId(id) {
      return id === TOOL_INDEX_MODULE ? RESOLVED : undefined;
    },
    load(id) {
      if (id !== RESOLVED) return undefined;

      const files = readdirSync(toolsDir)
        .filter((file) => TOOL_FILE.test(file))
        .sort();

      const entries = files.map((file) => {
        const path = `${toolsDir}/${file}`;
        this.addWatchFile(path);
        // The key the registry's lazy glob uses for the same file.
        return { file: `./${file}`, ...readIndexFields(readFileSync(path, 'utf8'), file) };
      });

      return `export const TOOL_INDEX = ${JSON.stringify(entries)};\n`;
    },
  };
}

/** The six index fields of `export const tool = { … }`, as plain data. */
export function readIndexFields(source: string, fileName: string): Record<string, Literal> {
  const kind = fileName.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);

  const manifest = findToolLiteral(file);
  if (!manifest) {
    throw new Error(`${fileName}: no \`export const tool = { … }\` object literal to index.`);
  }

  const fields: Record<string, Literal> = {};
  for (const field of INDEX_FIELDS) {
    const property = manifest.properties.find(
      (candidate): candidate is ts.PropertyAssignment =>
        ts.isPropertyAssignment(candidate) && propertyName(candidate.name) === field,
    );
    if (!property) {
      throw new Error(`${fileName}: tool.${field} must be written out in the manifest literal.`);
    }
    fields[field] = literalOf(property.initializer, `${fileName}: tool.${field}`);
  }
  return fields;
}

function findToolLiteral(file: ts.SourceFile): ts.ObjectLiteralExpression | undefined {
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!exported) continue;

    for (const declaration of statement.declarationList.declarations) {
      if (!ts.isIdentifier(declaration.name) || declaration.name.text !== 'tool') continue;
      const value = declaration.initializer && unwrap(declaration.initializer);
      if (value && ts.isObjectLiteralExpression(value)) return value;
    }
  }
  return undefined;
}

function unwrap(node: ts.Expression): ts.Expression {
  let current = node;
  while (
    ts.isSatisfiesExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isParenthesizedExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

function propertyName(name: ts.PropertyName): string | undefined {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  return undefined;
}

function literalOf(node: ts.Expression, where: string): Literal {
  const value = unwrap(node);

  if (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value)) return value.text;

  // A long blurb split across lines with `+` is still a literal.
  if (ts.isBinaryExpression(value) && value.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = literalOf(value.left, where);
    const right = literalOf(value.right, where);
    if (typeof left === 'string' && typeof right === 'string') return left + right;
  }

  if (ts.isArrayLiteralExpression(value)) {
    return value.elements.map((element) => literalOf(element, where));
  }

  if (ts.isObjectLiteralExpression(value)) {
    const object: Record<string, Literal> = {};
    for (const property of value.properties) {
      const key = ts.isPropertyAssignment(property) ? propertyName(property.name) : undefined;
      if (!ts.isPropertyAssignment(property) || key === undefined) {
        throw new Error(`${where} must be written out as a literal (ADR 0023).`);
      }
      object[key] = literalOf(property.initializer, where);
    }
    return object;
  }

  throw new Error(
    `${where} must be written out as a literal: the tool index reads it at build time ` +
      'without running the file (ADR 0023).',
  );
}
