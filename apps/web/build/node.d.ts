/**
 * The two Node calls the build plugins make, typed by hand.
 *
 * The web package has no `@types/node`: it is browser code, and adding the package would be a
 * new dependency for two signatures. If `@types/node` is ever added, delete this file.
 */
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  export function readdirSync(path: string, options?: { readonly recursive: boolean }): string[];
}
