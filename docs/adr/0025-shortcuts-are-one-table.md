# ADR 0025 — Shortcuts are one table, and their handlers belong to what they act on

**Status:** accepted
**Date:** 2026-12-07

## Context

Phase 8 asks for keyboard shortcuts across the app, documented on a `?` overlay. Two failure
modes are common: an overlay that lists a key that does nothing, or a key that works and is
never listed. Shortcuts also act on very different owners — the shell owns search and theme, a
simulator's transport owns run and step — and only some of them are on screen at a time.

## Decision

- **`keyboard/shortcuts.ts` holds `SHORTCUTS`**, one entry per shortcut: its id, group, key and
  the key caps to print. The `?` overlay prints this table, and the one window key listener
  matches against it. Neither has a list of its own.
- **Handlers are registered by their owner** with `useShortcut(id, handler, enabled)` while it is
  mounted. The latest registration wins, so an open dialog's Escape beats nothing else's.
- **Single-key shortcuts pause in a text field.** ⌘K or Ctrl K and Escape always work. Space is
  left to a focused button, link or slider, which it already presses.
- **P and N step through tools, not `[` and `]`.** On a Danish Mac keyboard the brackets need
  Option, and on Windows AltGr, which arrives as Ctrl+Alt. A Ctrl+Alt press therefore counts as
  typing a character, not as the command modifier.
- **The set:** `?` this list, ⌘K or `/` search, Esc close, P and N previous and next tool inside
  the course filter, S steps, T theme (system, dark, light), L language, Space run or pause, and
  `.` step while paused.
- **Dialogs share one component**, `Dialog`: focus moves in, Tab cycles inside, Escape or a click
  outside closes, and focus returns to what opened it. The search, the shortcut list and the
  first-run tour all use it. The search is a combobox with `aria-activedescendant`.
- **The first-run tour is a preference** (`tourSeen`, ADR 0018): four cards, not a spotlight,
  because the rail it would point at does not exist at phone width. It can be reopened from the
  `?` overlay.

## Consequences

- A shortcut added to the table without a description in both dictionaries fails
  `shortcuts.test.ts`, and the table is checked for duplicate keys.
- The skip link is a button that focuses `main`, not an `#main` link: the hash is the route,
  and `#main` would open a tool called "main".
