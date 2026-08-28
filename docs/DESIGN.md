# Design

> **Status: stub.** The visual identity is a Phase 3 deliverable. Phase 0 established only
> the token _contract_ and proved the Tailwind pipeline. Nothing below the line is decided.

## Direction (from the brief)

Ground the identity in real test equipment, not generic dashboard design. Bench instrument:
dense, legible, high-contrast, unafraid of monospace numerals, precise digit alignment, a
readout that looks like it means something. **Numbers are the hero of every screen.**

Hard requirements:

- Tabular-figure monospace for all numeric readouts, so digits do not jitter as values change
- 5–6 named palette tokens, dark theme first, light theme supported
- Visible keyboard focus everywhere; the whole app usable without a mouse
- `prefers-reduced-motion` respected — simulator animation is the only motion that matters
- Responsive down to phone width, for use in a lecture hall

Explicitly avoided: the default AI-app look. Not cream-with-serif-and-terracotta, not
near-black-with-one-acid-green-accent.

## Token contract (Phase 0)

Five names exist in `apps/web/src/styles/tokens.css`. The **names** are the contract; the
**values** are placeholders chosen only to make the pipeline visible.

| Token             | Role                             |
| ----------------- | -------------------------------- |
| `--color-surface` | Page ground                      |
| `--color-panel`   | Raised instrument panel / card   |
| `--color-fg`      | Primary text and numerals        |
| `--color-muted`   | Secondary text, labels, units    |
| `--color-accent`  | Live values, focus, active trace |

---

## To be decided in Phase 3

- [ ] Palette as named hex tokens, with the justification drawn from the subject matter
- [ ] Type pairing, including the tabular-figure monospace face for readouts
- [ ] Layout, as an ASCII wireframe, before any component is written
- [ ] The one signature element that makes the app recognisable
- [ ] Light theme, and how the two themes are switched
