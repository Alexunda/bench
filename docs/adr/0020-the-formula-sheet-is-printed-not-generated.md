# ADR 0020 — The formula sheet is printed, not generated as a PDF

**Status:** accepted
**Date:** 2026-09-16

## Context

The brief asks for "PDF export of the formula sheet, A4 portrait with wide margins, since I
read and annotate on a reMarkable". There are two ways to produce one.

A PDF library in the bundle — `jsPDF` with `html2canvas`, or `pdfmake` — gives a button that
downloads a file with no dialog. It also adds dependencies to a project whose budget is
already tight, and neither renders KaTeX as text: the maths arrives as a raster image, which
blurs at the zoom levels a reMarkable actually uses, and cannot be searched or selected.

The browser's own print pipeline renders the page it already has. Text and maths stay vectors,
the fonts are the ones the app self-hosts, and `@page` controls the paper.

## Decision

**A print stylesheet, and the browser's Save as PDF.** `@page` sets A4 portrait with 25 mm
vertical and 30 mm horizontal margins — the margin is where the annotations go. A print-only
palette makes the page white and the ink black whatever the screen theme is; the app's chrome
carries `print:hidden`, because paper cannot be navigated; each relation is
`break-inside-avoid`, because a formula split across a page break is one you have to turn the
page to read; and the sheet prints a heading that says what it is once it has left the browser.

The Export button calls `window.print()`. The one extra click in the print dialog is the whole
cost, and no dependency is added.

## Consequences

- The maths on paper is the same vector text as on screen, at any zoom, and stays selectable
  in the PDF.
- What is on the sheet is what is printed, including the rearrangements toggle: there is no
  second rendering path that could disagree with the first.
- Page headers and footers are the browser's to control, and the user unticks them in the
  print dialog if they do not want the URL and date.
- If a real download button is ever wanted, it needs a dependency and this decision gets
  revisited — with the rasterisation problem still unsolved.
