# ADR 0001 — Record architecture decisions

**Status:** accepted
**Date:** 2026-08-28

## Context

The project runs one phase per Claude Code session, with a fresh context each time. Decisions
made in one session are invisible to the next unless they are written down. `CLAUDE.md` holds
the standing conventions, but it must stay short enough to read at the start of every session,
so it cannot also hold the reasoning behind every choice.

## Decision

Every non-obvious decision gets a short ADR in `docs/adr/`, numbered sequentially, in the
format: Context, Decision, Consequences. An ADR records _why_, not _what_ — the what is in
the code.

An ADR is required when a decision is not reversible in an afternoon, when it constrains a
later phase, or when a future session would otherwise be likely to undo it without knowing
the reason. Phase 7 additionally requires an ADR if any shared file in `packages/core` had to
change, since that means an abstraction leaked.

ADRs are immutable once accepted. A decision that changes gets a new ADR that supersedes the
old one, and the old one is marked as superseded rather than edited.

## Consequences

- `CLAUDE.md` stays short; reasoning has somewhere else to live.
- A future session that disagrees with a choice can see the reasoning before overturning it.
- Small overhead per decision, which is the point — it discourages ADRs for trivia.
