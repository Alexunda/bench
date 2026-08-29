# ADR 0010 — The interface is achromatic because colour is data

**Status:** accepted
**Date:** 2026-08-29

## Context

Bench needs a visual identity grounded in the subject matter. The obvious moves from
electronics are all colour: resistor band colours, oscilloscope channel colours, the
green-on-black of a CRT phosphor.

Every one of them collides with something the app has to render later. Phase 4's colour-code
tool must draw real resistor bands, and chrome in those same colours would make the bands
ambiguous. Phase 5's oscilloscope needs yellow, cyan, magenta and green for channels 1–4;
spending one on the interface costs a channel. And near-black with an acid-green accent is
one of the two looks the brief explicitly rules out.

## Decision

The chrome is deliberately achromatic: five neutral steps from graphite to silkscreen white,
with **one** cool accent and **two** warm semantic colours.

The division is physical rather than aesthetic: **warm means hot.** On a bench, warm colours
mean heat, current and danger, so the entire warm end of the spectrum is reserved for
severity and nothing amber or red ever appears as decoration. The interaction colour is taken
from the cool end — the blue-green of a lit VFD readout, which is what a bench multimeter and
a frequency counter actually look like, and which sits outside the four scope-channel hues.

Eight tokens, not the six the brief suggests. The two extras are not decoration: core's
`Severity` type is already `info | caution | danger`, so the palette has to answer it.

## Consequences

- Phase 4 can draw resistor bands in their real colours with nothing to compete against.
- Phase 5 keeps all four channel colours.
- Any future urge to add a decorative accent has to justify why it is not stealing from data.
- Contrast has room to be generous, because the neutrals are doing all the structural work:
  every pair clears WCAG AA in both themes, the tightest being `dim` at 5.1:1 on light.
