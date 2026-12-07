/**
 * The performance budget, enforced: what the first screen loads must stay under 200 kB
 * gzipped (BRIEF, Phase 8; ADR 0023).
 *
 * "The first screen" is the entry chunk, every chunk it imports statically, and their CSS —
 * everything the browser must have before Bench can draw anything. Read from Vite's build
 * manifest, so it measures what was actually emitted rather than what was intended.
 *
 * Three things load just after and are reported beside it, not counted: the opened tool's own
 * chunks, KaTeX and the one dictionary in use. The heaviest tool is reported too, so a tool
 * that grows heavy is visible before anyone opens it on a phone in a lecture hall.
 *
 * Run by `pnpm check:budget` after `pnpm build`, in `pnpm verify` and in CI. If it fails, the
 * fix is to move code off the first screen, not to raise the number.
 */
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 200;
/** The tool a bare `#/` opens on: the first in the rail (`landingTool()` in the registry). */
const LANDING_TOOL = 'src/tools/ohms-law.tool.ts';

const dist = new URL('../apps/web/dist/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('.vite/manifest.json', dist), 'utf8'));

const kB = (bytes) => (bytes / 1000).toFixed(1);
const gzipped = new Map();
function gz(file) {
  if (!gzipped.has(file)) gzipped.set(file, gzipSync(readFileSync(new URL(file, dist))).length);
  return gzipped.get(file);
}

/** Every file a set of manifest entries pulls in through static imports, CSS included. */
function closure(keys, into = new Set()) {
  for (const key of keys) {
    const chunk = manifest[key];
    if (!chunk || into.has(chunk.file)) continue;
    into.add(chunk.file);
    for (const css of chunk.css ?? []) into.add(css);
    closure(chunk.imports ?? [], into);
  }
  return into;
}

const sum = (files) => [...files].reduce((total, file) => total + gz(file), 0);
const minus = (files, already) => new Set([...files].filter((file) => !already.has(file)));

const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
if (!entryKey) {
  console.error('No entry in apps/web/dist/.vite/manifest.json. Run `pnpm build` first.');
  process.exit(1);
}

const firstScreen = closure([entryKey]);
const firstScreenBytes = sum(firstScreen);

const find = (pattern) => Object.keys(manifest).filter((key) => pattern.test(key));
const katexKeys = find(/components\/katex\.ts$/);
const dictionaryKeys = find(/src\/i18n\/(da|en)\.ts$/);
const toolKeys = find(/src\/tools\/[^/]+\.tool\.tsx?$/);

const katex = minus(closure(katexKeys), firstScreen);
const dictionary = Math.max(
  ...dictionaryKeys.map((key) => sum(minus(closure([key]), firstScreen))),
);
const toolBytes = (key) => sum(minus(closure([key]), firstScreen));

const heaviest = toolKeys
  .map((key) => ({ key, bytes: toolBytes(key) }))
  .sort((a, b) => b.bytes - a.bytes)[0];

const name = (key) => key.replace(/^.*\/([^/]+)\.tool\.tsx?$/, '$1');

console.log('First screen (counted against the budget):');
for (const file of [...firstScreen].sort((a, b) => gz(b) - gz(a))) {
  console.log(`  ${kB(gz(file)).padStart(7)} kB  ${file}`);
}
console.log(`  ${kB(firstScreenBytes).padStart(7)} kB  total, budget ${BUDGET_KB} kB`);
console.log('');
console.log('Loaded just after (reported, not counted):');
console.log(`  ${kB(dictionary).padStart(7)} kB  one dictionary`);
console.log(`  ${kB(sum(katex)).padStart(7)} kB  KaTeX`);
console.log(
  `  ${kB(toolBytes(LANDING_TOOL)).padStart(7)} kB  ${name(LANDING_TOOL)}, the landing tool`,
);
if (heaviest) {
  console.log(`  ${kB(heaviest.bytes).padStart(7)} kB  ${name(heaviest.key)}, the heaviest tool`);
}
const landingTotal = firstScreenBytes + dictionary + sum(katex) + toolBytes(LANDING_TOOL);
console.log(`  ${kB(landingTotal).padStart(7)} kB  landing page, everything included`);

if (toolKeys.length === 0 || katexKeys.length === 0 || dictionaryKeys.length !== 2) {
  console.error('\nThe manifest no longer has the lazy chunks this check expects.');
  process.exit(1);
}

if (firstScreenBytes > BUDGET_KB * 1000) {
  console.error(
    `\nThe first screen is ${kB(firstScreenBytes)} kB gzipped, over the ${BUDGET_KB} kB budget.`,
  );
  process.exit(1);
}
