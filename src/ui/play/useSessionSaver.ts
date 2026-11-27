'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Progress } from '@/learning/progress';
import type { SessionState } from '@/play/session';
import type { Learner, Store } from '@/storage';
import { createSessionWriter } from './sessionWriter';

export type SaveStatus = 'saved' | 'saving' | 'error';

export interface SessionSaver {
  status: SaveStatus;
  /** The level result is written. */
  completed: boolean;
  /** Xp written by this screen beyond the per-answer xp: daily goal bonus, pass bonus and mistakes put right. */
  bonusXp: number;
  retry: () => void;
}

/**
 * Saves the session as it is played (see createSessionWriter): every attempt as soon as it is
 * made, then the level result. A failed write leaves the answer in memory: `status` turns to
 * 'error', `onError` is told, and `retry` (or the next answer) tries again. Only while a save has
 * failed does leaving the page ask first; a normal save in progress never prompts.
 */
export function useSessionSaver({
  state,
  store,
  learner,
  alreadyPassed,
  resumed,
  progress,
  onError,
}: {
  state: SessionState;
  store: Store;
  learner: Learner;
  alreadyPassed: boolean;
  /** Attempts already stored when the session was resumed. */
  resumed: number;
  /** The screen's progress (null while there is none): its open mistakes say when a right answer may fix one. */
  progress: Progress | null;
  onError: (retry: () => void) => void;
}): SessionSaver {
  const progressRef = useRef(progress);
  // One writer for the life of the screen (the run is fixed when it starts).
  const [writer] = useState(() => createSessionWriter({ store, learner, alreadyPassed, resumed }));
  const latest = useRef(state);
  const onErrorRef = useRef(onError);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(resumed);
  const [completed, setCompleted] = useState(false);
  const [bonusXp, setBonusXp] = useState(0);
  /** Bumped to try the writes again. */
  const [retries, setRetries] = useState(0);
  const retry = useCallback(() => setRetries((n) => n + 1), []);

  useEffect(() => {
    latest.current = state;
    progressRef.current = progress;
    onErrorRef.current = onError;
  });

  // Every new attempt, the end of the session and every retry run the writer (it skips what is stored).
  useEffect(() => {
    // Without progress to go by, the stored log decides every right answer.
    const mayFixMistake = (questionId: string) => progressRef.current?.openMistakes.some((m) => m.questionId === questionId) ?? true;
    void writer.flush(() => latest.current, mayFixMistake).then((ok) => {
      setSaved(writer.saved);
      setCompleted(writer.completed);
      setBonusXp(writer.bonusXp);
      setFailed(!ok);
      if (!ok) onErrorRef.current(retry);
    });
  }, [writer, retry, state.attempts.length, state.phase, retries]);

  useEffect(() => {
    if (!failed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [failed]);

  const pending = saved < state.attempts.length || (state.phase === 'done' && !completed);
  const status: SaveStatus = failed ? 'error' : pending ? 'saving' : 'saved';
  return { status, completed, bonusXp, retry };
}
