'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadTopic, type LoadedTopic } from '@/learning/load';

export type ScopePacks = { status: 'idle' | 'loading' | 'error' } | { status: 'ready'; packs: LoadedTopic[] };

/**
 * Loads the given topics together (only those, and only while `needed`); a topic that does not load
 * is left out and the load fails only when none does. `retry` tries again after a failure.
 */
export function useScopePacks(topicIds: readonly string[], needed: boolean): { load: ScopePacks; retry: () => void } {
  const key = topicIds.join(',');
  const [attempt, setAttempt] = useState(0);
  const [done, setDone] = useState<{ key: string; attempt: number; value: ScopePacks } | null>(null);

  useEffect(() => {
    if (!needed || key === '') return;
    let live = true;
    Promise.allSettled(key.split(',').map((id) => loadTopic(id))).then((settled) => {
      const packs = settled.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
      if (packs.length === 0) console.error('Could not load the topics.', settled);
      if (live) setDone({ key, attempt, value: packs.length === 0 ? { status: 'error' } : { status: 'ready', packs } });
    });
    return () => {
      live = false;
    };
  }, [key, needed, attempt]);

  const retry = useCallback(() => {
    setDone(null);
    setAttempt((n) => n + 1);
  }, []);
  if (!needed || key === '') return { load: { status: 'idle' }, retry };
  return { load: done?.key === key && done.attempt === attempt ? done.value : { status: 'loading' }, retry };
}
