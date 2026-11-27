'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadTopic, type LoadedTopic } from '@/learning/load';

export type TopicLoad = { status: 'loading' } | { status: 'error' } | { status: 'ready'; loaded: LoadedTopic };

/** Loads a topic's pack; `retry` tries again after a failure. */
export function useLoadedTopic(topicId: string): { load: TopicLoad; retry: () => void } {
  const [load, setLoad] = useState<TopicLoad>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    loadTopic(topicId).then(
      (loaded) => live && setLoad({ status: 'ready', loaded }),
      (error: unknown) => {
        console.error('Could not load the topic.', error);
        if (live) setLoad({ status: 'error' });
      },
    );
    return () => {
      live = false;
    };
  }, [topicId, attempt]);

  const retry = useCallback(() => {
    setLoad({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { load, retry };
}
