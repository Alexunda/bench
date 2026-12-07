# ADR 0018 — `localStorage` holds preferences and the practice log, and nothing else

**Status:** accepted
**Date:** 2026-09-16

## Context

Since Phase 3 the rule has been that `localStorage` holds theme and locale, and that
everything else about a tool lives in the URL so a configured calculator is a link. Phase 6
adds three things that fit neither: a course filter, a step-by-step toggle, and a log of which
relations get answered wrong.

The first two are preferences by nature — they follow the person rather than the tool, exactly
as the theme does. The log is different: it is the only real data the app has ever kept, and
the brief asks for it explicitly. A log that vanished on reload would answer nothing.

## Decision

`localStorage` holds **preferences and the practice log**. Preferences are theme, locale,
course filter and the step-by-step toggle — and, since Phase 8, whether the first-run tour has
been seen (ADR 0025); the log is a capped list of attempts, each carrying the relation, the
rearrangement, the target, the seed and whether it was right. The service worker's cache
(ADR 0024) is not `localStorage` and holds only the build's own files.

Both go through the same store pattern as the existing preferences, including the fallback to
memory when storage is missing or throws — a private window, an embedded webview, a browser
set to block site data. The log is capped at the most recent 500 attempts, because a study log
is interesting for a term and not for ever.

Tool state stays in the URL. The course filter is the one thing that appears in both: the
preference is what the rail and the search read, and the formula sheet and practice mode also
accept it as a URL parameter, so a link someone sends shows what they saw rather than what the
recipient happens to have selected.

## Consequences

- "Which relations do I get wrong" survives a reload, which is the only way the question can
  be answered at all.
- The log never leaves the browser. There is no account and no sync, and any future export is
  a file the user saves deliberately.
- Clearing site data clears the log. That is acceptable for a personal study tool and is why
  the clear button exists next to the table rather than being hidden.
- Tests reset both stores in `renderWithLocale`, so a stored preference or a logged attempt
  cannot leak from one test into another.
