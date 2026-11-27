'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { TopicLoadError } from '@/learning/load';

/**
 * `topicNotLoaded`: the topic's code did not arrive (the other failures are the store's); `topicId` names
 * that topic when it is known.
 */
export type RunStart<T> =
  | { status: 'loading' }
  | { status: 'error'; topicNotLoaded: boolean; topicId: string | undefined }
  | { status: 'ready'; value: T };

/**
 * Starts a run once per attempt (even when effects run twice in development) and reports how it
 * went; `retry` starts it again after a failure. `start` is read when an attempt begins: the run is
 * fixed when it starts, so later changes to what it closes over do not restart it. Nothing starts
 * while `enabled` is false. `what` names the run in the error log.
 */
export function useRunStart<T>(start: () => Promise<T>, what: string, enabled = true): { start: RunStart<T>; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RunStart<T>>({ status: 'loading' });
  const starting = useRef<{ attempt: number; promise: Promise<T> } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (starting.current?.attempt !== attempt) starting.current = { attempt, promise: start() };
    let live = true;
    starting.current.promise.then(
      (value) => live && setState({ status: 'ready', value }),
      (error: unknown) => {
        console.error(`Could not start the ${what}.`, error);
        if (live) setState({ status: 'error', topicNotLoaded: error instanceof TopicLoadError, topicId: error instanceof TopicLoadError ? error.topicId : undefined });
      },
    );
    return () => {
      live = false;
    };
    // The run is fixed when it starts (see above).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, enabled]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { start: state, retry };
}
