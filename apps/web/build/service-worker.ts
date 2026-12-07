import { readdirSync, readFileSync } from 'node:fs';

import type { Plugin } from 'vite';

/**
 * Writes `dist/sw.js` from `sw-template.js`: the template with this build's file list and a
 * version derived from it (ADR 0024). No Workbox, no runtime caching rules — the app is static,
 * every file is content-hashed, and the route lives in the hash.
 */

/**
 * What is not worth keeping offline: the build manifest, font formats every supported browser
 * skips in favour of woff2, and Plex subsets for scripts Bench never writes in. Greek stays —
 * Ω, τ and φ are in it.
 */
const SKIP: readonly RegExp[] = [
  /^\.vite\//,
  /\.map$/,
  /\.woff$/,
  /\.ttf$/,
  /-(cyrillic|cyrillic-ext|vietnamese)-/,
  /^sw\.js$/,
];

export function precacheList(files: readonly string[]): readonly string[] {
  const kept = files.filter((file) => !SKIP.some((pattern) => pattern.test(file))).sort();
  // `./` is how the app is opened; `./index.html` is what a navigation is answered with.
  return ['./', ...kept.map((file) => `./${file}`)];
}

/** FNV-1a: enough to tell two builds apart, and no dependency. */
export function buildVersion(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function fillTemplate(template: string, version: string, files: readonly string[]): string {
  const filled = template
    .replace("'__BENCH_VERSION__'", JSON.stringify(version))
    .replace('self.__BENCH_PRECACHE__', JSON.stringify(files));
  if (filled.includes('__BENCH_')) throw new Error('sw-template.js: a placeholder was not filled.');
  return filled;
}

export function serviceWorker(templatePath: string): Plugin {
  let publicDir = '';
  return {
    name: 'bench:service-worker',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    generateBundle(_options, bundle) {
      // Files under public/ are copied, not bundled, so they are listed from disk. Directories
      // are the entries without an extension.
      const publicFiles = publicDir
        ? readdirSync(publicDir, { recursive: true }).filter((file) => /\.\w+$/.test(file))
        : [];
      const files = precacheList([...Object.keys(bundle), ...publicFiles]);

      // Bundled files carry content hashes in their names; public files do not, so their
      // contents go into the version too, or a new icon would never reach an installed app.
      const publicContents = publicFiles.map((file) =>
        readFileSync(`${publicDir}/${file}`, 'utf8'),
      );
      const indexHtml = bundle['index.html'];
      const indexSource = indexHtml?.type === 'asset' ? String(indexHtml.source) : '';
      const version = buildVersion([...files, indexSource, ...publicContents].join('\n'));

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: fillTemplate(readFileSync(templatePath, 'utf8'), version, files),
      });
    },
  };
}
