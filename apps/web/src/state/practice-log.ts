import type { RelationId, SolutionKey, VariableId } from '@bench/core';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { resolveStorage } from './preferences.js';

/**
 * Which relations I get wrong.
 *
 * The brief asks for a log, and a log that vanishes on reload would answer nothing — so this
 * is the one piece of real data the app stores locally (ADR 0018). It degrades to memory the
 * same way preferences do, and it is capped, because a study log is interesting for a term
 * and not for ever.
 */

export const MAX_ATTEMPTS = 500;

export interface Attempt {
  /** Epoch milliseconds. */
  readonly at: number;
  readonly relationId: RelationId;
  /** Absent when the problem took several rearrangements. */
  readonly solutionKey: SolutionKey | undefined;
  readonly target: VariableId;
  readonly seed: number;
  readonly correct: boolean;
}

export interface RelationScore {
  readonly relationId: RelationId;
  readonly attempts: number;
  readonly correct: number;
  /** 0–1. A relation never answered correctly scores 0, not undefined. */
  readonly accuracy: number;
  readonly lastAt: number;
}

interface PracticeLogState {
  readonly attempts: readonly Attempt[];
  readonly record: (attempt: Attempt) => void;
  readonly clear: () => void;
}

export const usePracticeLog = create<PracticeLogState>()(
  persist(
    (set) => ({
      attempts: [],
      record: (attempt) =>
        set((state) => ({ attempts: [...state.attempts, attempt].slice(-MAX_ATTEMPTS) })),
      clear: () => set({ attempts: [] }),
    }),
    { name: 'bench.practice', storage: createJSONStorage(resolveStorage) },
  ),
);

/**
 * The log by relation, worst first — the order that answers "what do I keep getting wrong".
 * Ties break toward the relation attempted more often, because two wrong out of two says
 * less than eight wrong out of twenty.
 */
export function summarise(attempts: readonly Attempt[]): readonly RelationScore[] {
  const byRelation = new Map<RelationId, { attempts: number; correct: number; lastAt: number }>();

  for (const attempt of attempts) {
    const entry = byRelation.get(attempt.relationId) ?? { attempts: 0, correct: 0, lastAt: 0 };
    byRelation.set(attempt.relationId, {
      attempts: entry.attempts + 1,
      correct: entry.correct + (attempt.correct ? 1 : 0),
      lastAt: Math.max(entry.lastAt, attempt.at),
    });
  }

  return [...byRelation]
    .map(([relationId, entry]) => ({
      relationId,
      attempts: entry.attempts,
      correct: entry.correct,
      accuracy: entry.attempts === 0 ? 0 : entry.correct / entry.attempts,
      lastAt: entry.lastAt,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);
}
