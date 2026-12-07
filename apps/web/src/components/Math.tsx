import { useMemo, useSyncExternalStore } from 'react';

import { loadedKatex, subscribeKatex } from './katex-loader.js';

/**
 * Renders LaTeX that core produced.
 *
 * KaTeX is the largest thing Bench ships — more than react-dom — so it is fetched after the
 * first screen rather than with it (ADR 0023). Until it arrives, a formula keeps its place with
 * the LaTeX as its accessible name, and then renders in place; once loaded it stays loaded, and
 * the service worker has it locally from then on.
 *
 * The `dangerouslySetInnerHTML` here is safe by construction: every string reaching it comes
 * from a relation's own `latex` declaration, with values substituted by `quantityToLatex`,
 * which emits formatted numerals and unit macros and nothing else. No user text is ever
 * interpolated into a formula.
 */

export function Math({
  latex,
  display = false,
  className = '',
}: {
  readonly latex: string;
  readonly display?: boolean;
  readonly className?: string;
}) {
  const renderer = useSyncExternalStore(subscribeKatex, loadedKatex, loadedKatex);
  const html = useMemo(
    () =>
      renderer?.renderToString(latex, {
        throwOnError: false,
        displayMode: display,
        // MathML alongside the HTML, so a screen reader reads the formula rather than the
        // glyph boxes KaTeX draws it with. KaTeX's stylesheet keeps the MathML off screen.
        output: 'htmlAndMathml',
      }),
    [renderer, latex, display],
  );

  if (html === undefined) {
    return (
      <span
        className={`${className} inline-block min-h-[1.2em] ${display ? 'block' : ''}`}
        role="img"
        aria-label={latex}
        aria-busy="true"
      />
    );
  }

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
