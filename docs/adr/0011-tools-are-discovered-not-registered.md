# ADR 0011 — Tools are discovered from disk, and routing is a hash

**Status:** accepted; the eager glob is amended by ADR 0023 (tools load when opened)
**Date:** 2026-08-29

## Context

Architecture rule 3 says adding a tool must mean adding one file, and that if it also
requires touching routing, navigation or search then the architecture is wrong. Phase 3's
acceptance test is exactly that claim.

A hand-maintained registry array makes it two files. Locale files make it three, since a tool
needs a name in Danish and English. And a conventional router makes it four, because routes
have to be declared.

## Decision

Three choices, each removing one of those files:

1. **Tools are discovered, not registered.** `import.meta.glob('./*.tool.ts', { eager: true })`
   resolves at build time, so the registry is derived from the filesystem while staying
   statically analysable. Ordering is by a fixed category list then by id, so it is
   deterministic rather than dependent on directory order.
2. **A manifest carries its own display strings** as `{ da, en }`. Strings that _core_ emits —
   relation names, explanations, warnings — stay in the dictionaries, because they belong to
   the relation rather than to the tool. A tool built from existing relations needs no
   dictionary edit at all.
3. **Routing is the URL hash, hand-rolled.** `#/ohms-law?V=12V&I=500m` carries both the route
   and the tool's state in one place, which is also what makes a configured calculator
   shareable. No router dependency, and no server rewrite rules — this deploys as a static
   PWA, where a path-based router would need them.

A manifest may also declare `parameters`: specs for inputs that no relation solves for, such
as a package rating or an absolute maximum. They come off a datasheet and exist to be read by
a validation rule.

## Consequences

- Verified rather than asserted: adding a second tool as a single file produced a new rail
  category, a working route, a ⌘K entry and a loaded worked example, with no other edit.
- A malformed manifest fails in `registry.test.ts` — which iterates every discovered tool —
  rather than rendering a blank field in the browser.
- The glob is resolved when the dev server starts, so a newly added tool file needs a restart
  to appear. Acceptable, and the alternative costs the property above.
- Tool state in the hash means every keystroke is a `replaceState`, not a `pushState`, so
  Back leaves the tool rather than stepping through the typing.
