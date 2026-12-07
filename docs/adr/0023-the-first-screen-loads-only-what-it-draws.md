# ADR 0023 — The first screen loads only what it draws

**Status:** accepted (amends ADR 0011's eager glob)
**Date:** 2026-12-07

## Context

Phase 8's budget is an initial load under 200 kB gzipped. At the end of 7b everything shipped
as one 910 kB chunk, 268.1 kB gzipped plus 15.3 kB of CSS: KaTeX (~76 kB), react-dom (~57 kB),
both dictionaries (~17 kB each), every panel, simulator and digital module, and core behind them.

Alexander settled two questions before any code:

- **What counts.** The entry chunk, every chunk it imports statically, and their CSS: what the
  browser must have before Bench can draw anything. KaTeX, the open tool's own chunks and the
  dictionary arrive just after; they are reported beside the number, not inside it.
- **Whether to split the tools.** Yes, even though ADR 0011's eager glob was what made adding a
  tool one file, provided it stays one file.

## Decision

Three things leave the first screen.

1. **Tools load when opened.** The registry keeps two views of the same files. A build plugin,
   `apps/web/build/tool-index.ts`, reads each tool file with the TypeScript parser — without
   running it — and emits `virtual:tool-index`: the six fields the rail and ⌘K need (`id`,
   `title`, `blurb`, `category`, `courses`, `keywords`) and the file's name. The tool itself
   comes from a lazy `import.meta.glob`, one chunk per tool, with shared code split out by the
   bundler. Those six fields must therefore be written as literals; a field that is not stops
   the build naming the file and the field, and `registry.test.ts` checks every index entry
   against its real manifest. Adding a tool is still one file.
2. **KaTeX loads on demand.** `components/katex.ts` holds KaTeX and its stylesheet as one chunk,
   fetched by `katex-loader.ts` the first time a formula renders. Until it arrives a formula
   keeps its place with the LaTeX as its accessible name. Formulas render with MathML alongside
   the HTML, so a screen reader reads the formula rather than KaTeX's glyph boxes.
3. **One dictionary.** `loadDictionary` fetches the active language; `main.tsx` waits for it
   before the first render, so no key is shown raw. Switching language keeps the current one on
   screen until the other arrives.

`main.tsx` starts the dictionary and the linked tool side by side before React runs. Core is
marked `"sideEffects": false`, which is true and lets the bundler drop what a chunk never uses.

`scripts/check-budget.mjs` reads Vite's build manifest, sums the first screen gzipped, fails
above 200 kB, and prints the dictionary, KaTeX, the landing tool, the heaviest tool and the
landing page's full weight. It runs in `pnpm verify` and in CI.

A tool is shown through a plain effect rather than React's `use` and Suspense. Under Testing
Library a lazy import resolving outside `act` never re-rendered a suspended tree, and the effect
behaves identically in the browser. While the code arrives the tool's heading is already there,
from the index.

## Consequences

- **First screen: 107.3 kB gzipped** (100.0 kB JS, 7.4 kB CSS), from 283.4 kB. The landing page
  with everything it then fetches is 214.3 kB; the heaviest tool, GPIO blink, adds 21.1 kB.
- The first screen no longer grows with each tool. A new tool costs its own chunk, paid by
  whoever opens it.
- Opening a tool for the first time is a second request. The rail prefetches a tool on hover and
  focus, ⌘K prefetches the highlighted one, and once the service worker has the build (ADR 0024)
  every tool is local.
- Tests need everything at once: `test-support/tools.ts` is the eager glob, test-only, and the
  test setup loads KaTeX and both dictionaries before any test renders. If the app ever imported
  the eager list the budget check would fail.
- A tool that finishes loading after the person has already moved on still seeds its example;
  `App` ignores a parameter write for a tool the address no longer names. A regression test
  pins it.
- ESLint cannot see the virtual module's types, so it is declared loosely and narrowed once in
  `registry.ts`, where the test checks it.
- The web package has no `@types/node`; the two Node calls the build plugins make are typed by
  hand in `build/node.d.ts` rather than adding a dependency.
