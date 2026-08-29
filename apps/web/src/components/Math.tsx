import katex from 'katex';
import { useMemo } from 'react';

/**
 * Renders LaTeX that core produced.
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
  const html = useMemo(
    () =>
      katex.renderToString(latex, { throwOnError: false, displayMode: display, output: 'html' }),
    [latex, display],
  );

  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
