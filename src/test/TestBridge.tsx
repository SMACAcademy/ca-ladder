'use client';

import { useEffect } from 'react';
import type { HigherCourseId } from '@/content/higherBlueprint';
import { useStoreStatus } from '@/ui/store/StoreProvider';
import { seedLearner, type SeedFixture } from './seed';

/** What `window.__fl.startMock` sets: a mock of `kind` drawn from the topics named (loaded first). */
export interface StartMockInput {
  courseId: 'Q' | 'E' | HigherCourseId;
  kind: 'full' | 'half' | 'sprint' | 'topic';
  topicIds: string[];
  topicId?: string;
  seed?: string;
}

declare global {
  interface Window {
    __fl?: {
      seedLearner: (fixture?: SeedFixture) => Promise<string>;
      /** Makes the store's next `replaceAll` (a backup restore in replace mode) reject, once. */
      failNextWrite: () => void;
      /** Sets a mock paper for the active learner from the topics named (the hub uses every live topic) and returns its id; e2e seeding uses it. */
      startMock: (input: StartMockInput) => Promise<string>;
      /** The right option of each question of the active learner's mock paper (a mock screen marks none in the page). */
      mockAnswerKey: (mockId: string) => Promise<Record<string, string>>;
      /** Stores one answer change of the active learner's mock paper, as another tab would. */
      answerMock: (mockId: string, change: { questionId: string; option?: string | null; marked?: boolean; msSpent: number }) => Promise<void>;
    };
  }
}

/** Test mode only: exposes `window.__fl` to end-to-end tests once the store is open. */
export function TestBridge() {
  const status = useStoreStatus();
  const store = status.status === 'ready' ? status.snapshot.store : null;
  useEffect(() => {
    if (!store) return;
    window.__fl = {
      seedLearner: (fixture) => seedLearner(store, fixture),
      failNextWrite: () => {
        const original = store.replaceAll;
        store.replaceAll = async () => {
          store.replaceAll = original;
          throw new Error('Simulated write failure (test mode)');
        };
      },
      startMock: async (input) => {
        const [{ loadTopic }, { planMock }, { planWrittenMock }, { startMock }] = await Promise.all([
          import('@/learning/load'),
          import('@/learning/mock'),
          import('@/learning/writtenMock'),
          import('@/ui/store/mockActions'),
        ]);
        const [settings, learners] = await Promise.all([store.getSettings(), store.listLearners()]);
        const learner = learners.find((l) => l.id === settings.activeLearnerId);
        if (!learner) throw new Error('startMock needs an active learner');
        const liveTopics = await Promise.all(input.topicIds.map((id) => loadTopic(id)));
        const { courseId } = input;
        const common = { kind: input.kind, ...(input.topicId !== undefined ? { topicId: input.topicId } : {}), liveTopics, seed: input.seed ?? 'e2e' };
        const plan = courseId === 'Q' || courseId === 'E' ? planMock({ ...common, courseId }) : planWrittenMock({ ...common, courseId });
        return startMock(store, learner, plan);
      },
      mockAnswerKey: async (mockId) => {
        const [{ loadTopic }, { mockStates, rebuildMockQuestions }, { topicOfAttempt }] = await Promise.all([
          import('@/learning/load'),
          import('@/learning/mockState'),
          import('@/learning/conceptKey'),
        ]);
        const settings = await store.getSettings();
        const events = settings.activeLearnerId ? await store.eventsFor(settings.activeLearnerId) : [];
        const mock = mockStates(events).find((m) => m.started.mockId === mockId);
        if (!mock) throw new Error(`No mock paper '${mockId}'`);
        const ids = mock.started.questionIds;
        const topicIds = [...new Set(ids.flatMap((id) => topicOfAttempt({ questionId: id }) ?? []))];
        const topics = await Promise.all(topicIds.map((id) => loadTopic(id)));
        const { questions } = rebuildMockQuestions(topics, ids);
        return Object.fromEntries(questions.flatMap((q) => (q.kind === 'mcq' ? [[q.id, q.answer]] : [])));
      },
      answerMock: async (mockId, change) => {
        const { answerMock } = await import('@/ui/store/mockActions');
        const [settings, learners] = await Promise.all([store.getSettings(), store.listLearners()]);
        const learner = learners.find((l) => l.id === settings.activeLearnerId);
        if (!learner) throw new Error('answerMock needs an active learner');
        await answerMock(store, learner, mockId, change);
      },
    };
  }, [store]);
  return null;
}
