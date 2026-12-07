# Design

The visual identity of Bench, and why each part of it is what it is.

> **Status: settled in Phase 3.** The tokens below are the real palette, not placeholders.
> `apps/web/src/styles/tokens.css` is the only place they are defined.

---

## The thesis

**Instrument, not dashboard.** Bench is read the way a bench multimeter is read: you want one
number, you want it large, and you want to know whether it is the number you typed or the
number the instrument worked out. Everything below follows from that.

Two consequences drive every decision:

1. **Numbers are the hero.** The brightest, largest thing on any screen is a value.
2. **Colour is data in this app.** Resistor bands are colour in Phase 4; oscilloscope traces
   are colour in Phase 5. If the interface itself were colourful, the one place colour
   carries meaning would stop being legible. So the chrome is deliberately achromatic.

## Palette

Six chrome tokens and two semantic ones. The brief asks for five or six; the two extras are
not decoration — core's `Severity` type is already `info | caution | danger`, so the palette
has to answer it.

The ground is **graphite**, the colour of an anodised instrument case. Not near-black: real
equipment never is, and a true black ground makes white numerals glare.

The signal colour is the blue-green of a **lit VFD readout** — the display technology bench
multimeters and frequency counters used for thirty years, and the reason a readout looks like
a readout.

The division between them is physical: **warm means hot.** On a bench, warm colours mean
heat, current and danger. Bench therefore reserves the entire warm end of the spectrum for
severity, and takes its interaction colour from the cool end. Nothing amber or red ever
appears as decoration — if something is warm on screen, it is telling you about a limit.

| Token             | Dark (primary) | Light     | Role                                         |
| ----------------- | -------------- | --------- | -------------------------------------------- |
| `--color-ground`  | `#12181D`      | `#F2F4F6` | Page. The instrument case.                   |
| `--color-panel`   | `#1B242C`      | `#FFFFFF` | Raised instrument face.                      |
| `--color-inset`   | `#151D24`      | `#EAEEF1` | Recessed field, the well a value sits in.    |
| `--color-line`    | `#2E3A45`      | `#D5DBE1` | Engraved hairline, borders.                  |
| `--color-ink`     | `#E9EFF4`      | `#10161B` | Silkscreen white. Numerals and primary text. |
| `--color-dim`     | `#8899A6`      | `#5A6874` | Legend grey. Labels, units, secondary text.  |
| `--color-signal`  | `#35D6C4`      | `#00786C` | Focus, derived values, active navigation.    |
| `--color-caution` | `#F0A93B`      | `#96591A` | Approaching a limit.                         |
| `--color-danger`  | `#FF5A52`      | `#C2251E` | A limit exceeded.                            |

### The four trace colours

ADR 0010 kept yellow, cyan, magenta and green free for scope channels 1–4, and this is where
they are spent. They are the only saturated colour in the app, which is the point: the chrome
is achromatic precisely so that colour on screen always means _data_.

| Token             | Dark      | Light     | Channel |
| ----------------- | --------- | --------- | ------- |
| `--color-trace-1` | `#F5D442` | `#8A6D00` | 1       |
| `--color-trace-2` | `#45B4F2` | `#0A64A8` | 2       |
| `--color-trace-3` | `#F06BC8` | `#A81F7A` | 3       |
| `--color-trace-4` | `#7BDA5A` | `#2F7D1E` | 4       |

Three things about these values are deliberate.

**The light theme is not the dark theme.** The four DSO hues are drawn to glow on a black
CRT, and on white they are close to invisible — trace yellow at `#F5D442` manages 2.0:1
against a white panel, well under the 3:1 that WCAG requires of a graphical object. The light
variants are darkened until every one clears 3:1 on both `panel` and `inset`; the tightest is
yellow at 4.2:1 on `inset`. The hue identity survives, the luminance does not, and that is the
right way round.

**The cyan is bluer than a real DSO's.** Textbook channel-2 cyan sits near 180°, which is
almost exactly where `--color-signal` lives. Pushing it to about 202° keeps a channel trace
from reading as an interactive element — the one confusion that would actually cost
something.

**Hue is not enough on its own.** These four are separated by hue, not luminance: the closest
pair differs by only 1.05:1, so anyone who cannot separate the hues cannot separate the
traces. Every trace is therefore labelled in text next to the face, and the scope prints each
channel's volts-per-division beside its own name. Colour is the fast path, never the only one.

Every ratio clears WCAG AA against its own ground. The tightest is `dim` at 6.1:1 in dark and
5.1:1 in light; `signal` on light is the next tightest at 4.9:1, which is why the light
variant is a much darker teal than the dark variant's mint.

### Why not the obvious options

- **Near-black with an acid-green accent** is the CRT-phosphor cliché and is explicitly ruled
  out by the brief. Cyan-green on graphite is a different hue family and a different
  reference — VFD, not phosphor.
- **Resistor-code colours as UI accents** would have been thematic and wrong: the Phase 4
  colour-code tool has to render real bands, and chrome in the same colours would make them
  ambiguous.
- **Scope-trace yellow** is reserved. Phase 5 needs yellow, cyan, magenta and green for
  channels 1–4; spending one on the interface would cost a channel. Phase 5 spent them —
  see "The four trace colours" above.

## Type

**IBM Plex Sans** for interface, **IBM Plex Mono** for every numeral.

One superfamily by one designer, so the pairing is a matched set rather than a guess. Plex
was drawn for engineering and machine contexts, which is why it reads as instrument
labelling rather than as a code editor.

Both faces are **self-hosted** through `@fontsource`, not linked from a CDN, because the app
has to work offline as a PWA in a lecture hall.

Every numeral is set with `font-variant-numeric: tabular-nums slashed-zero` via the `.tnum`
class:

- **Tabular** so a value stepping from `1.99` to `2.00` does not shift the column.
- **Slashed zero** so `0` can never be misread as `O` in a component value.

## The signature element: the readout

One thing makes every screen recognisable.

Values sit on a **fixed slot grid**, so the decimal point lands at the same x-position in
every readout on screen and the mantissa is right-aligned to it. Digits do not reflow as a
value changes — the decimal moves between fixed positions, exactly as it does on a
multimeter. A value with no fractional part, like `500 mA`, right-aligns its last digit to
the decimal column, which is also what a real display does.

The rule under the digits is **provenance**:

| Rule                       | Meaning                        |
| -------------------------- | ------------------------------ |
| none                       | You typed this.                |
| signal underline           | Bench derived it.              |
| caution / danger underline | A validation rule fired on it. |

Those map one-to-one onto `DerivationInput.origin` and `Warning.severity`. The component
reads them; it never decides them.

This layout is only possible because core's formatter returns
`{ mantissa, prefix, unitSymbol, exponent }` in parts rather than as one string. That was a
Phase 1 decision made for exactly this.

One implementation note that cost a bug: the `ch` column widths must be declared on the same
element that carries the mono font and the readout size. Declared on a container in the sans
face at body size, the columns come out far too narrow and the unit lands on top of the last
digit.

## Layout

A rack. A fixed left rail lists instruments by category; the work surface holds one
instrument face.

```
┌──────────────────────────────────────────────────────────────────────┐
│ BENCH        34600 · 02138       [ ⌘K  Søg værktøj ]      da/en  ◐   │
├─────────────┬────────────────────────────────────────────────────────┤
│ DC          │ 34600 › DC                                             │
│ ▸ Ohms lov  │ Ohms lov og effekt                                     │
│ NETVÆRK     │ ┌───────────────────────┐ ┌──────────────────────────┐ │
│ ▸ Serie/par │ │ INDGANGE              │ │ AFLÆSNING                │ │
│ TERMISK     │ │  V  [ 12 V         ]  │ │   R    24.0 Ω   udledt   │ │
│ ▸ Opvarmning│ │  I  [ 500m         ]  │ │   P    6.00 W   udledt   │ │
│ HALVLEDER   │ │  R  [              ]  │ │   E24 ▸ 24 Ω  præcist    │ │
│ ▸ LED-mod.  │ └───────────────────────┘ └──────────────────────────┘ │
│             │ ┌────────────────────────────────────────────────────┐ │
│             │ │ UDLEDNING     R = V / I                            │ │
│             │ │               R = 12.0 V / 500 mA  =  24.0 Ω       │ │
│             │ └────────────────────────────────────────────────────┘ │
└─────────────┴────────────────────────────────────────────────────────┘
```

Inputs and readout sit side by side, so a change and its consequence are visible at once. The
derivation runs full width beneath them, because a formula wants line length.

Below `lg`, the rail is hidden and ⌘K becomes the navigation — one list of tools rather than
two that could disagree. Panels stack with the readout reachable without a scroll.

## Charts and schematics

Phase 7 added pictures under the readouts. They follow the same rules as the rest of the face.

- **A curve is data, so it is drawn in a trace colour** — trace 1 for the main curve, trace 2
  and 3 when a chart compares two or three — on the `inset` ground with `line` gridlines, like
  the scope. A schematic is chrome: wires and symbols in `ink`, names in `dim`, and the values
  on it in `signal`, because they are the numbers the readout derived.
- **Charts draw at their measured pixel width.** A fixed viewBox scales its text with the
  panel, which made 11 px labels 22 px on a desktop and 7 px on a phone. Tick labels are thinned
  rather than shrunk when they would collide, and go through core's formatter with as few
  figures as state the tick exactly.
- **Marker labels sit where the curve is not**: a corner, a time constant or a matched load is
  labelled at the foot of its line, and the levels on a waveform each take their own corner,
  because on a square wave all three coincide.
- **ANSI zigzag resistors**, matching the ANSI gate symbols the digital tools use.

## Digital faces

Phase 7b added the 02138 tools. They follow the same split between chrome and data.

- **Gate symbols are ANSI**, matching the zigzag resistors: a flat-backed AND, a curved OR, XOR's
  second back curve and a generous inversion bubble, because the bubble is the whole difference
  between AND and NAND. The symbol is chrome, in `ink`; the level on each wire is a value, written
  on it in `signal`.
- **A K-map's groups are data**, one term each, so they are drawn in the trace colours, inset from
  one another so overlapping groups stay distinct and dashed past the fourth. Every group is also
  listed by its term beside the map, so a colour is never the only way to tell two apart.
- **The level diagram** puts a driver's guaranteed output bands beside a receiver's thresholds on
  one voltage axis, hatches the band where the receiver promises nothing in `line`, and draws each
  noise margin in `signal` when there is one and in `danger` when there is not — warm means a
  limit, as everywhere else.
- **A logic level is a bit, not a number to format.** A cursor over the logic analyser reads `1`
  or `0`, never `1.00`.
- **The logic analyser can carry its own controls**: the timebase and trigger strip and the two
  cursors, the same components the scope uses, for a simulator with no analog channel.
- **The clock is drawn in ink.** A counter and its clock are five rows, and there are four trace
  colours. The clock is the reference every edge is measured from — chrome in the sense the
  trigger line is chrome — so it takes `ink` and the data keeps the four colours: Q0–Q3 on a
  counter, the inputs then Q and Q̄ on a flip-flop, with Q and Q̄ the same two colours in every
  circuit. A channel says `trace: 'reference'` to be drawn this way (ADR 0022). The rows are
  labelled in text as well, as every trace is.

## Dialogs, states and the icon

Phase 8 added the surfaces around the tools. They use the same tokens and no new ones.

- **A dialog is a panel on a dimmed ground**: `panel` on `ground` at 80%, a `line` border, no
  shadow and no animation. The search, the `?` shortcut list and the first-run tour are the same
  component, so they open, trap focus and close the same way.
- **A state is a panel with a caution rule on its left edge** and the `△` mark — the warning
  vocabulary, because a tool that did not load is a limit reached, not decoration. It always
  keeps the tool's heading above it, so it is clear which tool it is about, and it always offers
  one useful action: try again, reload, load the worked example, or search.
- **Loading is a sentence, not a spinner.** The heading is already there from the index; the
  line under it says the tool is opening. The only motion stays the live rule.
- **The corner notice** (saved for offline, a new version ready) is a panel with a `signal` rule
  — information, not a warning — and it never acts on its own.
- **The tour is four cards**, not a spotlight: the rail it would point at does not exist at phone
  width. Its primary button carries the `signal` border, as the active choice does elsewhere.
- **Key caps** are `kbd` in mono on `inset` with a `line` border; the modifier prints as ⌘ on a
  Mac and Ctrl elsewhere.
- **The app icon is a slashed zero over a rule**, in `signal` on graphite: the readout's own
  numeral, and its mark for "Bench derived this". `scripts/make-icons.mjs` draws it, as SVG and
  as every PNG installability needs, from one geometry.

Contrast is now a test (`styles/contrast.test.ts`) against `tokens.css` itself: every text
token on every ground clears 4.5:1 and every trace 3:1, in both themes. `line` does not, and is
not meant to: it is an engraved hairline, and no state is told by a line alone. A field is told
by its `inset` well and its label.

## Motion and access

- The **only** motion in the calculators is a 150 ms fade on the live rule when a derived value
  changes, and the charging curve drawing itself from the left once, at the pace of the
  charge — the one place where motion says something a still picture cannot. Everything else
  is instant. Under `prefers-reduced-motion` the curve is simply there, and every transition
  is dropped.
- Focus is a 2 px signal ring at 2 px offset, on every interactive element, never removed.
- Severity is never colour alone: each warning carries a mark (`›` `△` `▲`) and a sentence,
  so the three states survive a colour-vision difference and a black-and-white print.
- The whole app is operable from the keyboard. Every shortcut is listed on the `?` overlay,
  printed from the same table the key handler reads (ADR 0025); a skip button jumps to the tool.
- A readout is read aloud as one value — `24.0 Ω derived` — not as its slots, and formulas carry
  MathML for screen readers.

## Themes

Three states have to resolve, not two. An explicit choice stamps `data-theme` on the root
element; the default "system" setting stamps nothing and is separated only by
`prefers-color-scheme`. `tokens.css` therefore defines the dark set on bare `:root`, the
light set under both `@media (prefers-color-scheme: light)` and `:root[data-theme='light']`,
and the dark set again under `:root[data-theme='dark']` so an explicit dark choice beats a
light OS.

No colour is ever declared only inside a media query or a `[data-theme]` block. That is the
bug that renders one theme's text on the other theme's ground.
