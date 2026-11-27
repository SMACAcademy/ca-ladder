'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadTopic, TopicLoadError, type LoadedTopic } from '@/learning/load';
import type { TopicFailure } from './mistakeViews';

/** `failed`: the topics that did not load and why (their mistakes are listed without their question). */
export type MistakeTopics =
  | { status: 'loading' }
  | { status: 'ready'; topics: Map<string, LoadedTopic>; failed: Map<string, TopicFailure> };

/**
 * Loads the topics of the open mistakes (only those). A topic that does not load is left out and
 * named in `failed`, even when none loads; `retry` tries again.
 */
export function useMistakeTopics(topicIds: readonly string[]): { load: MistakeTopics; retry: () => void } {
  // Joined into a string so the effect reruns only when the set of topics changes.
  const key = topicIds.join(' ');
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; attempt: number; load: MistakeTopics }>({ key, attempt, load: { status: 'loading' } });

  useEffect(() => {
    let live = true;
    const ids = key ? key.split(' ') : [];
    void Promise.allSettled(ids.map((id) => loadTopic(id))).then((settled) => {
      if (!live) return;
      const topics = new Map<string, LoadedTopic>();
      const failed = new Map<string, TopicFailure>();
      settled.forEach((r, i) => {
        const id = ids[i] as string;
        if (r.status === 'fulfilled') {
          topics.set(id, r.value);
        } else {
          console.error('Could not load a topic of your mistakes.', r.reason);
          failed.set(id, r.reason instanceof TopicLoadError ? 'not_on_device' : 'unavailable');
        }
      });
      setState({ key, attempt, load: { status: 'ready', topics, failed } });
    });
    return () => {
      live = false;
    };
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { load: state.key === key && state.attempt === attempt ? state.load : { status: 'loading' }, retry };
}
