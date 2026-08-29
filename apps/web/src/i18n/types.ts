/**
 * Locale scaffolding.
 *
 * Architecture rule 5: no hardcoded strings in components. Core makes that possible by
 * returning keys rather than sentences — `explanationKey`, `messageKey` — so a dictionary is
 * the only place English or Danish exists.
 *
 * `da` is the default. The courses are taught in Danish.
 */

export type Locale = 'da' | 'en';

export const LOCALES: readonly Locale[] = ['da', 'en'];

/** Flat key → template. `{name}` placeholders are filled from the params core supplies. */
export type Dictionary = Readonly<Record<string, string>>;

export type TranslateParams = Readonly<Record<string, string | number>>;

/**
 * Fills `{placeholders}`. A missing key returns the key itself, which is loud in the UI and
 * caught by the dictionary-completeness test rather than silently rendering nothing.
 */
export function translate(
  dictionary: Dictionary,
  key: string,
  params: TranslateParams = {},
): string {
  const template = dictionary[key];
  if (template === undefined) return key;

  return template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    return value === undefined ? whole : String(value);
  });
}
