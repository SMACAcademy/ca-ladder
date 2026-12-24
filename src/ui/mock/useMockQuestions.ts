'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Question, SetQuestion } from '@/content/types';
import { topicOfAttempt } from '@/learning/conceptKey';
import { loadTopic, TopicLoadError, type LoadedTopic } from '@/learning/load';
import { rebuildMockQuestions } from '@/learning/mockState';

export type MockQuestions =
  | { status: 'loading' }
  | { status: 'error'; topicId: string | undefined }
  | {
      status: 'ready';
      /** The questions that could be rebuilt, by id. */
      byId: Map<string, Question>;
      /** The case of each question that stands on one, by the question's id. */
      cases: Map<string, SetQuestion>;
      /** Questions whose template changed since the paper was set: shown as changed, never scored. */
      changed: Set<string>;
    };

/**
 * The questions of a mock paper, rebuilt from their topics (see `rebuildMockQuestions`). A topic that is
 * gone from the app leaves its questions out; one that fails to load is an error that `retry` tries again.
 */
export function useMockQuestions(mockId: string, questionIds: readonly string[]): { questions: MockQuestions; retry: () => void } {
  const [questions, setQuestions] = useState<MockQuestions>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // The question list of a mock never changes, so its id stands for it.
  const [ids] = useState(questionIds);

  useEffect(() => {
    let live = true;
    const topicIds = [...new Set(ids.flatMap((id) => topicOfAttempt({ questionId: id }) ?? []))];
    Promise.all(
      topicIds.map((id) =>
        loadTopic(id).catch((error: unknown): LoadedTopic | null => {
          if (error instanceof TopicLoadError) throw error;
          return null;
        }),
      ),
    ).then(
      (loaded) => {
        if (!live) return;
        const rebuilt = rebuildMockQuestions(
          loaded.flatMap((t) => (t ? [t] : [])),
          ids,
        );
        setQuestions({ status: 'ready', byId: new Map(rebuilt.questions.map((q) => [q.id, q])), cases: rebuilt.cases, changed: new Set(rebuilt.changed) });
      },
      (error: unknown) => {
        console.error('Could not load the questions of the paper.', error);
        if (live) setQuestions({ status: 'error', topicId: error instanceof TopicLoadError ? error.topicId : undefined });
      },
    );
    return () => {
      live = false;
    };
  }, [mockId, ids, attempt]);

  const retry = useCallback(() => {
    setQuestions({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  return { questions, retry };
}
