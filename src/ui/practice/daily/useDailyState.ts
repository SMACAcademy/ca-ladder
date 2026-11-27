'use client';

import { useEffect, useState } from 'react';
import { dailyState } from '@/learning/daily';
import { dayKey, type Progress } from '@/learning/progress';
import { dayReadStart } from '@/play/resume';
import type { Learner, Store } from '@/storage';

export type DailyState = ReturnType<typeof dailyState>;

/** How often a visible page checks whether the local day has changed. */
export const DAY_CHECK_MS = 60_000;

/** The parts of `document` that `watchLocalDay` uses. */
export interface DayWatchTarget {
  visibilityState: string;
  addEventListener(type: 'visibilitychange', listener: () => void): void;
  removeEventListener(type: 'visibilitychange', listener: () => void): void;
}

/**
 * Calls `onDay` with the new day key whenever the local day differs from the last one seen, checked when
 * the page becomes visible and once a minute while it is visible. Returns the function that stops it.
 */
export function watchLocalDay(onDay: (day: string) => void, target: DayWatchTarget = document, now: () => number = Date.now): () => void {
  let last = dayKey(now());
  const check = () => {
    if (target.visibilityState !== 'visible') return;
    const day = dayKey(now());
    if (day !== last) {
      last = day;
      onDay(day);
    }
  };
  target.addEventListener('visibilitychange', check);
  const timer = setInterval(check, DAY_CHECK_MS);
  return () => {
    target.removeEventListener('visibilitychange', check);
    clearInterval(timer);
  };
}

/** Today's local day key; changes when an app left open passes midnight. */
export function useLocalDay(): string {
  const [day, setDay] = useState(() => dayKey(Date.now()));
  useEffect(() => watchLocalDay(setDay), []);
  return day;
}

/**
 * Where today's mission and challenge stand for the learner's paper, read from the stored log (the
 * bonuses paid today say what is done). Null until it is read; read again when `progress` changes,
 * so a set finished meanwhile shows, and when the local day changes. A log that cannot be read counts as nothing done.
 */
export function useDailyState(store: Store, learner: Pick<Learner, 'id' | 'courseId'>, progress: Progress): DailyState | null {
  const [state, setState] = useState<DailyState | null>(null);
  const day = useLocalDay();

  useEffect(() => {
    let live = true;
    const now = Date.now();
    store.eventsFor(learner.id, { courseId: learner.courseId, since: dayReadStart(now) }).then(
      (events) => {
        if (live) setState(dailyState(events, learner.courseId, dayKey(now)));
      },
      (error: unknown) => {
        console.error('Could not read the daily mission and challenge.', error);
        if (live) setState({ mission: 'todo', challenge: 'todo' });
      },
    );
    return () => {
      live = false;
    };
  }, [store, learner.id, learner.courseId, progress, day]);

  return state;
}
