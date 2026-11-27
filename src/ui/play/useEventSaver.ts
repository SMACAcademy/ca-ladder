'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Learner, Store, StoredEvent } from '@/storage';
import { createBatchWriter } from './batchWriter';
import type { SaveStatus } from './useSessionSaver';

export interface EventSaver {
  status: SaveStatus;
  /** Queues events and saves them (after anything queued earlier). */
  save: (events: StoredEvent[]) => void;
  /** Tries the unsaved events again. */
  retry: () => void;
  /** Daily goal bonus xp written by this screen. */
  bonusXp: number;
}

/**
 * Saves the events of a lesson or cards screen as they happen (see createBatchWriter). A failed
 * write keeps its events in memory: `status` turns to 'error', `onError` is told, and `retry` (or
 * the next save) tries again. Only while a save has failed does leaving the page ask first.
 */
export function useEventSaver({
  store,
  learner,
  onError,
}: {
  store: Store;
  learner: Learner;
  onError: (retry: () => void) => void;
}): EventSaver {
  const [writer] = useState(() => createBatchWriter({ store, learner }));
  const [status, setStatus] = useState<SaveStatus>('saved');
  const [bonusXp, setBonusXp] = useState(0);
  const running = useRef(0);
  const onErrorRef = useRef(onError);
  const retryRef = useRef<() => void>(() => {});

  const retry = useCallback(() => {
    running.current += 1;
    setStatus('saving');
    void writer.flush().then((ok) => {
      running.current -= 1;
      // Flushes run in the order they were asked for, so the last one to finish has the final say.
      if (running.current > 0) return;
      setBonusXp(writer.bonusXp);
      setStatus(ok ? 'saved' : 'error');
      if (!ok) onErrorRef.current(() => retryRef.current());
    });
  }, [writer]);

  useEffect(() => {
    onErrorRef.current = onError;
    retryRef.current = retry;
  });

  const save = useCallback(
    (events: StoredEvent[]) => {
      writer.enqueue(events);
      retry();
    },
    [writer, retry],
  );

  useEffect(() => {
    if (status !== 'error') return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [status]);

  return { status, save, retry, bonusXp };
}
