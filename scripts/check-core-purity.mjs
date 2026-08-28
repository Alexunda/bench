/**
 * Guardrail for the first non-negotiable architecture rule:
 * `packages/core` is pure TypeScript with zero runtime dependencies and no React.
 *
 * Run by `pnpm check:core-purity` and by CI. If this fails, the fix is to remove the
 * dependency — not to relax the check.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const coreRoot = join(repoRoot, 'packages/core');
const failures = [];

const pkg = JSON.parse(readFileSync(join(coreRoot, 'package.json'), 'utf8'));

for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
  const names = Object.keys(pkg[field] ?? {});
  if (names.length > 0) {
    failures.push(`packages/core declares ${field}: ${names.join(', ')} — core must have none.`);
  }
}

const BANNED = [
  /from ['"]react/,
  /from ['"]react-dom/,
  /from ['"]node:/,
  /\bdocument\./,
  /\bwindow\./,
];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!full.endsWith('.ts')) continue;

    const source = readFileSync(full, 'utf8');
    for (const pattern of BANNED) {
      if (pattern.test(source)) {
        failures.push(
          `${full.replace(repoRoot, '')} matches banned pattern ${pattern} — core must stay platform-free.`,
        );
      }
    }
  }
}

walk(join(coreRoot, 'src'));

if (failures.length > 0) {
  console.error('core purity check FAILED:\n' + failures.map((f) => `  - ${f}`).join('\n'));
  process.exit(1);
}

console.log('core purity check passed: zero runtime dependencies, no platform imports.');
