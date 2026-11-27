'use client';

import { useEffect, useState } from 'react';
import { bestMarathonRun, isNewBestRun, marathonRuns, type MarathonRun } from '@/learning/marathon';
import type { Learner, Store } from '@/storage';

export type BestRun =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'ready';
      /** The best run stored for the level, this one included. */
      best: MarathonRun | null;
      /** The run of `sessionId` (null when it has no stored answers). */
      current: MarathonRun | null;
      /** The run of `sessionId` beat the best of the runs before it (there has to be one). */
      newBest: boolean;
    };

/**
 * The best stored run of a marathon level, read from the stored log (the stored log is the authority,
 * not the screen's snapshot) once `enabled`. With a `sessionId`, also whether that run beat the runs
 * before it. A tie on the score beats it only with fewer answers (as `bestMarathonRun` ranks runs).
 */
export function useBestRun(store: Store, learner: Pick<Learner, 'id' | 'courseId'>, levelId: string, negative: boolean, sessionId: string | null, enabled: boolean): BestRun {
  const key = `${learner.id}:${learner.courseId}:${levelId}:${negative}:${sessionId ?? ''}`;
  const [done, setDone] = useState<{ key: string; value: BestRun } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    store.eventsFor(learner.id, { courseId: learner.courseId }).then(
      (events) => {
        const runs = marathonRuns(events, levelId);
        const current = sessionId === null ? null : (runs.find((r) => r.sessionId === sessionId) ?? null);
        const best = bestMarathonRun(runs, negative);
        const newBest = sessionId !== null && isNewBestRun(runs, sessionId, negative);
        if (live) setDone({ key, value: { status: 'ready', best, current, newBest } });
      },
      (error: unknown) => {
        console.error('Could not read the best marathon run.', error);
        if (live) setDone({ key, value: { status: 'error' } });
      },
    );
    return () => {
      live = false;
    };
  }, [store, learner.id, learner.courseId, levelId, negative, sessionId, enabled, key]);

  return done?.key === key ? done.value : { status: 'loading' };
}
