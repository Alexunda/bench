/**
 * KaTeX and its stylesheet, as one lazily loaded chunk (ADR 0023). Only `Math.tsx` imports
 * this, and only dynamically; a static import anywhere would put ~80 kB back on the first
 * screen, which the budget check would catch.
 */
import 'katex/dist/katex.min.css';
import '../styles/katex.css';

export { default } from 'katex';
