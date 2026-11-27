import type { OptionId, Response } from '@/content/types';
import { topicOfAttempt } from '@/learning/conceptKey';
import { loadTopic, TopicLoadError, type LoadedTopic } from '@/learning/load';
import { fixesMistake } from '@/learning/mistakes';
import type { MockPlan } from '@/learning/mock';
import { mockClock, type MockClock } from '@/learning/mockClock';
import { mockStates, rebuildMockQuestions, type MockState } from '@/learning/mockState';
import { mockLevelId } from '@/learning/practiceId';
import { mark } from '@/play/marking';
import { createSession, eventsForAttempt, type SessionAttempt } from '@/play/session';
import type { Learner, MockAnswerPayload, Store, StoredEvent } from '@/storage';
import { appendWithBonus } from '@/ui/play/batchWriter';

/** What the mock actions use from outside; tests give their own. */
export interface MockDeps {
  /** Loads a topic's pack and templates (`loadTopic` unless given). */
  load?: (topicId: string) => Promise<LoadedTopic>;
  /** The clock mocks are timed by (`mockClock` unless given); see `MockClock`. */
  clock?: MockClock;
  tz?: string;
}

/**
 * One answer change as the player reports it. An option or mark left out is not changed: it is taken
 * from the stored answer (none chosen, not marked, when there is none), so a change of time alone,
 * from a tab that only viewed the question, never changes either.
 */
export type MockAnswerChange = Pick<MockAnswerPayload, 'questionId' | 'msSpent'> & Partial<Pick<MockAnswerPayload, 'option' | 'marked'>>;

/** The writes of each store queued one after another, so a check of the stored log and the write it decides never interleave in one tab. */
const queues = new WeakMap<Store, Promise<unknown>>();

interface LockManagerLike {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
}

/**
 * Runs `task` after every mock write queued before it on `store`, and, where the browser has web
 * locks, while holding the learner's mock lock, so another tab's check-then-write cannot interleave
 * with it either.
 */
function exclusive<T>(store: Store, learnerId: string, task: () => Promise<T>): Promise<T> {
  const locks = (globalThis as { navigator?: { locks?: LockManagerLike } }).navigator?.locks;
  const guarded = locks ? () => locks.request(`mock:${learnerId}`, task) : task;
  const next = (queues.get(store) ?? Promise.resolve()).then(guarded, guarded);
  queues.set(store, next.catch(() => undefined));
  return next;
}

/** The learner's whole log and the mock clock's time as of it. */
async function readLog(store: Store, learner: Learner, clock: MockClock): Promise<{ events: StoredEvent[]; now: number }> {
  const events = await store.eventsFor(learner.id);
  return { events, now: clock.now(events) };
}

/** The loaded topics of `questionIds`. A topic that is gone from the app is left out; one that fails to load throws. */
async function topicsOf(questionIds: readonly string[], load: (topicId: string) => Promise<LoadedTopic>): Promise<LoadedTopic[]> {
  const ids = [...new Set(questionIds.flatMap((id) => topicOfAttempt({ questionId: id }) ?? []))];
  const loaded = await Promise.all(
    ids.map((id) =>
      load(id).catch((error: unknown) => {
        if (error instanceof TopicLoadError) throw error;
        return null;
      }),
    ),
  );
  return loaded.flatMap((t) => (t ? [t] : []));
}

/** The questions of a mock with an option chosen, as stored now. */
const answeredIds = (state: MockState): string[] => Object.entries(state.answers).flatMap(([id, a]) => (a.option !== null ? [id] : []));

/**
 * Hands the mock in, unless the stored log (read just before the write, inside the lock) already
 * shows it handed in. One appendEvents call writes the `mock_submitted` event, then an attempt per
 * answered question that could be rebuilt (level `mock:<mockId>`, session `mockId`, time `msSpent`,
 * all at the hand-in) with its per-answer xp and any mistake-fixed xp, plus the daily goal bonus when
 * this xp reaches the goal. A mock earns no other bonus. Handing in at or after the deadline (by the
 * mock clock) is a hand-in for time, at the deadline. The log is read again once the topics are
 * loaded, so an answer stored meanwhile (by another tab) counts. Throws, writing nothing, when a
 * topic fails to load (the answers stay stored, so a later call hands it in).
 */
async function submitNow(store: Store, learner: Learner, mockId: string, reason: 'submit' | 'time', deps: MockDeps): Promise<void> {
  const { load = loadTopic, clock = mockClock, tz } = deps;
  const find = (events: readonly StoredEvent[]) => mockStates(events).find((m) => m.started.mockId === mockId);
  const before = find(await store.eventsFor(learner.id));
  if (!before || before.submitted) return;
  const topics = await topicsOf(answeredIds(before), load);

  const { events, now } = await readLog(store, learner, clock);
  const state = find(events);
  if (!state || state.submitted) return;
  const answered = answeredIds(state);
  const loaded = new Set(topics.map((t) => t.pack.topic.id));
  topics.push(...(await topicsOf(answered.filter((id) => !loaded.has(topicOfAttempt({ questionId: id }) ?? '')), load)));

  const { courseId, deadline } = state.started;
  const late = reason === 'time' || now >= deadline;
  const at = late ? deadline : now;
  const { questions } = rebuildMockQuestions(topics, answered);
  const mcqs = questions.filter((q) => q.kind === 'mcq');
  const attempts: SessionAttempt[] = mcqs.map((q) => {
    const answer = state.answers[q.id] as { option: string; msSpent: number };
    const response: Response = { kind: 'mcq', option: answer.option as OptionId };
    return { questionId: q.id, response, result: mark(q, response), hintsUsed: 0, ms: answer.msSpent, at };
  });
  const session = createSession(
    { sessionId: mockId, levelId: mockLevelId(mockId), levelKind: 'practice', seed: state.started.seed, questions: mcqs, hintsOpen: false, passMark: 0 },
    false,
    at,
    attempts,
  );
  const asPaper: Learner = { ...learner, courseId };
  const written: StoredEvent[] = [
    { learnerId: learner.id, courseId, type: 'mock_submitted', at, payload: { mockId, reason: late ? 'time' : 'submit', at } },
  ];
  attempts.forEach((attempt, index) => {
    const fixes = attempt.result.correct && fixesMistake(events, courseId, { questionId: attempt.questionId, sessionId: mockId });
    written.push(...eventsForAttempt(session, asPaper, index, { fixesMistake: fixes }));
  });
  await appendWithBonus(store, asPaper, written, at, tz);
}

/**
 * Sets a mock paper from `plan` and returns its id; the deadline is now (by the mock clock) plus the
 * paper's time. A paper has at most one open mock: one already past its deadline is handed in for
 * time first, and one still running is kept, its id returned and nothing new written. Throws for a
 * plan with no questions.
 */
export function startMock(store: Store, learner: Learner, plan: MockPlan, deps: MockDeps = {}): Promise<string> {
  if (plan.questionIds.length === 0) return Promise.reject(new Error('A mock paper needs at least one question'));
  const { clock = mockClock } = deps;
  return exclusive(store, learner.id, async () => {
    const { events, now } = await readLog(store, learner, clock);
    for (const m of mockStates(events)) {
      if (m.submitted || m.started.courseId !== plan.courseId) continue;
      if (now < m.started.deadline) return m.started.mockId;
      await submitNow(store, learner, m.started.mockId, 'time', deps);
    }
    const mockId = crypto.randomUUID();
    const startedAt = clock.now();
    const started: StoredEvent<'mock_started'> = {
      learnerId: learner.id,
      courseId: plan.courseId,
      type: 'mock_started',
      at: startedAt,
      payload: {
        mockId,
        kind: plan.kind,
        courseId: plan.courseId,
        ...(plan.topicId !== undefined ? { topicId: plan.topicId } : {}),
        seed: plan.seed,
        questionIds: [...plan.questionIds],
        startedAt,
        deadline: startedAt + plan.durationMs,
        isFull: plan.isFull,
      },
    };
    await store.appendEvents([started]);
    return mockId;
  });
}

/**
 * Stores one answer change (the latest per question counts; `option: null` clears it; an option or
 * mark left out stays as stored, read inside the lock), queued with the other mock writes. Nothing is written for a mock that is not in the log or is handed in. A change
 * is stamped by the mock clock, read against the log, so it is never stamped before the latest event;
 * once the deadline has passed it is written only when `madeAt` (when the learner made it, by the mock
 * clock) was by the deadline, and then it is stamped at the deadline: a change made in time and
 * written a moment late (a save timer that ran late) still counts, and no change made after it does.
 */
export function answerMock(
  store: Store,
  learner: Learner,
  mockId: string,
  change: MockAnswerChange,
  deps: MockDeps & { madeAt?: number } = {},
): Promise<void> {
  const { clock = mockClock, madeAt } = deps;
  return exclusive(store, learner.id, async () => {
    const { events, now } = await readLog(store, learner, clock);
    const mock = mockStates(events).find((m) => m.started.mockId === mockId);
    if (!mock || mock.submitted) return;
    const { deadline } = mock.started;
    const late = now > deadline;
    if (late && (madeAt === undefined || madeAt > deadline)) return;
    const stored = mock.answers[change.questionId];
    const payload: MockAnswerPayload = {
      mockId,
      questionId: change.questionId,
      option: change.option !== undefined ? change.option : (stored?.option ?? null),
      marked: change.marked ?? stored?.marked ?? false,
      msSpent: change.msSpent,
    };
    await store.appendEvents([{ learnerId: learner.id, courseId: mock.started.courseId, type: 'mock_answer', at: late ? deadline : now, payload }]);
  });
}

/** Hands the mock in (see `submitNow`); calling it again, from this tab or another, writes nothing more. */
export function submitMock(store: Store, learner: Learner, mockId: string, reason: 'submit' | 'time', deps: MockDeps = {}): Promise<void> {
  return exclusive(store, learner.id, () => submitNow(store, learner, mockId, reason, deps));
}

/**
 * Hands in for time, at its deadline, every open mock of the learner whose deadline is before `now`
 * or before the mock clock's time, whichever is later.
 */
export function settleExpiredMocks(store: Store, learner: Learner, now: number, deps: MockDeps = {}): Promise<void> {
  const { clock = mockClock } = deps;
  return exclusive(store, learner.id, async () => {
    const log = await readLog(store, learner, clock);
    const at = Math.max(now, log.now);
    for (const m of mockStates(log.events)) {
      if (!m.submitted && m.started.deadline < at) await submitNow(store, learner, m.started.mockId, 'time', deps);
    }
  });
}
