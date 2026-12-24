import { describe, expect, it, vi } from 'vitest';
import { BLUEPRINT } from '@/content/blueprint';
import { SYLLABUS } from '@/content/syllabus';
import type { Difficulty, McqQuestion, TopicPack } from '@/content/types';
import type { Template } from '@/generators/api';
import { CONFIG } from '@/learning/config';
import type { LoadedTopic } from '@/learning/load';
import { createMockClock } from '@/learning/mockClock';
import { planMock, type MockPlan } from '@/learning/mock';
import { mockResult, mockStates, openMock, rebuildMockQuestions, remainingMs, type MockState } from '@/learning/mockState';
import { mockLevelId } from '@/learning/practiceId';
import { openStore, type Learner, type Store, type StoredEvent } from '@/storage';
import { stintMadeAt } from '@/ui/mock/stint';
import { answerMock, settleExpiredMocks, startMock, submitMock, type MockDeps } from '@/ui/store/mockActions';

// A live topic is a fixture (ruling R2): every generated question's right option is 'a'.
const TOPIC = BLUEPRINT.Q[0]!.topicIds[0]!;
const OTHER = BLUEPRINT.Q[1]!.topicIds[0]!;
const T0 = Date.UTC(2026, 9, 24, 4, 0, 0);
const HOUR = 60 * 60 * 1000;

function fakeTemplate(topicId: string, difficulty: Difficulty, n: number, version = 1): Template {
  return {
    id: `${topicId}.mcq-${difficulty}-${n}`,
    topicId,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty,
    version,
    marks: 1,
    generate: (rng) =>
      ({
        prompt: [{ kind: 'p', text: `Question ${rng.int(1, 1000)}` }],
        conventions: [],
        hints: [],
        working: [],
        explanation: '',
        options: [
          { id: 'a', text: '1' },
          { id: 'b', text: '2' },
          { id: 'c', text: '3' },
          { id: 'd', text: '4' },
        ],
        answer: 'a',
        errors: [],
      }) as never,
    verify: () => true,
  };
}

function fakeTopic(topicId: string, version = 1): LoadedTopic {
  const s = SYLLABUS.find((t) => t.id === topicId);
  if (!s) throw new Error(`not in the syllabus: ${topicId}`);
  const templates: Template[] = [];
  for (const d of ['easy', 'medium', 'complex'] as const) {
    for (let n = 0; n < 8; n++) templates.push(fakeTemplate(topicId, d, n, version));
  }
  const pack = {
    topic: { id: topicId, courseId: s.courseId, unitId: s.unitId, unitTitle: s.unitTitle, title: s.title, summary: '', order: 0 },
    concepts: [{ id: 'c1' }],
    lesson: [],
    cards: [],
    handwritten: [],
    ladder: [],
  } as unknown as TopicPack;
  return { pack, templates };
}

const topicPlan = (topicId = TOPIC, seed = 'seed-1'): MockPlan =>
  planMock({ kind: 'topic', courseId: 'Q', topicId, liveTopics: [fakeTopic(topicId)], seed });

/** Deps with a clock the test moves and the fixture topics. */
function testDeps(topics: LoadedTopic[] = [fakeTopic(TOPIC)]) {
  // `now` is the device clock and `mono` the monotonic one; tests move each as they need.
  const clock = { now: T0, mono: 0 };
  const deps: MockDeps = {
    clock: createMockClock(
      () => clock.now,
      () => clock.mono,
    ),
    load: async (id) => {
      const t = topics.find((x) => x.pack.topic.id === id);
      if (!t) throw new Error(`Unknown topic '${id}'`);
      return t;
    },
    tz: 'Asia/Kolkata',
  };
  return { clock, deps };
}

async function setup(): Promise<{ store: Store; learner: Learner }> {
  const store = await openStore({ forceMemory: true });
  // The learner is created before the test's clock starts (the store stamps it with the device clock).
  const spy = vi.spyOn(Date, 'now').mockReturnValue(T0 - HOUR);
  const learner = await store.createLearner({ nickname: 'Asha', courseId: 'Q', dailyGoalXp: 200, avatar: 0 });
  spy.mockRestore();
  return { store, learner };
}

const ofType = <T extends StoredEvent['type']>(events: StoredEvent[], type: T) => events.filter((e) => e.type === type) as StoredEvent<T>[];

function mcq(id: string, topicId = TOPIC): McqQuestion {
  return {
    id,
    templateId: `${topicId}.t`,
    topicId,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'prompt' } as never,
    conventions: [],
    hints: [],
    working: [],
    explanation: '',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
      { id: 'd', text: 'D' },
    ],
    answer: 'a',
    errors: [],
  };
}

function stateOf(questionIds: string[], answers: MockState['answers'] = {}, deadline = T0 + HOUR): MockState {
  return {
    started: { mockId: 'm', kind: 'full', courseId: 'Q', seed: 's', questionIds, startedAt: T0, deadline, isFull: false },
    answers,
    submitted: null,
    marks: {},
  };
}

describe('mockStates', () => {
  it('the latest mock_answer wins, and cleared means skipped', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const q = plan.questionIds[0]!;
    for (const [option, ms] of [['b', 1000], ['c', 2500], [null, 4000]] as const) {
      clock.now += 1000;
      await answerMock(store, learner, mockId, { questionId: q, option, marked: true, msSpent: ms }, deps);
    }
    const [state] = mockStates(await store.eventsFor(learner.id));
    expect(state?.answers[q]).toEqual({ option: null, marked: true, msSpent: 4000 });

    const { questions } = rebuildMockQuestions([fakeTopic(TOPIC)], plan.questionIds);
    const result = mockResult(state!, questions);
    expect(result.perQuestion[0]).toMatchObject({ questionId: q, correct: null, option: null, marked: true, msSpent: 4000 });
    expect(result).toMatchObject({ right: 0, wrong: 0, skipped: plan.questionIds.length, net: 0 });
  });

  it('ignores answers to unknown mocks, to questions not in the paper, after the deadline and after the hand-in', () => {
    const common = { learnerId: 'l', courseId: 'Q' as const };
    const started = stateOf(['q1', 'q2']).started;
    const events: StoredEvent[] = [
      { ...common, type: 'mock_answer', at: T0 - 1, payload: { mockId: 'm', questionId: 'q1', option: 'a', marked: false, msSpent: 1 } },
      { ...common, type: 'mock_started', at: T0, payload: started },
      { ...common, type: 'mock_answer', at: T0 + 1, payload: { mockId: 'other', questionId: 'q1', option: 'a', marked: false, msSpent: 1 } },
      { ...common, type: 'mock_answer', at: T0 + 2, payload: { mockId: 'm', questionId: 'zz', option: 'a', marked: false, msSpent: 1 } },
      { ...common, type: 'mock_answer', at: T0 + 3, payload: { mockId: 'm', questionId: 'q1', option: 'b', marked: false, msSpent: 5 } },
      { ...common, type: 'mock_answer', at: T0 + HOUR + 1, payload: { mockId: 'm', questionId: 'q2', option: 'a', marked: false, msSpent: 9 } },
      { ...common, type: 'mock_submitted', at: T0 + 10, payload: { mockId: 'm', reason: 'submit', at: T0 + 10 } },
      { ...common, type: 'mock_answer', at: T0 + 11, payload: { mockId: 'm', questionId: 'q1', option: 'a', marked: false, msSpent: 7 } },
      { ...common, type: 'mock_submitted', at: T0 + 20, payload: { mockId: 'm', reason: 'time', at: T0 + 20 } },
    ];
    const states = mockStates(events);
    expect(states).toHaveLength(1);
    expect(states[0]?.answers).toEqual({ q1: { option: 'b', marked: false, msSpent: 5 } });
    expect(states[0]?.submitted).toEqual({ reason: 'submit', at: T0 + 10 });
  });

  it('lists mocks newest first', () => {
    const common = { learnerId: 'l', courseId: 'Q' as const };
    const a = { ...stateOf(['q1']).started, mockId: 'a', startedAt: T0 };
    const b = { ...stateOf(['q1']).started, mockId: 'b', startedAt: T0 + 5 };
    const events: StoredEvent[] = [
      { ...common, type: 'mock_started', at: T0, payload: a },
      { ...common, type: 'mock_started', at: T0 + 5, payload: b },
    ];
    expect(mockStates(events).map((m) => m.started.mockId)).toEqual(['b', 'a']);
  });
});

describe('mockResult', () => {
  it('60 right, 20 wrong and 20 skipped give a net of 55', () => {
    const ids = Array.from({ length: 100 }, (_, i) => `q${i}`);
    const answers: MockState['answers'] = {};
    ids.forEach((id, i) => {
      if (i < 60) answers[id] = { option: 'a', marked: false, msSpent: 1000 };
      else if (i < 80) answers[id] = { option: 'b', marked: i % 2 === 0, msSpent: 1000 };
      else if (i < 90) answers[id] = { option: null, marked: true, msSpent: 500 };
    });
    const result = mockResult(stateOf(ids, answers), ids.map((id) => mcq(id)));
    expect(result).toMatchObject({ right: 60, wrong: 20, skipped: 20, net: 55, unavailable: [] });
    expect(result.byChapter).toEqual([{ chapterId: BLUEPRINT.Q[0]!.id, right: 60, wrong: 20, skipped: 20, net: 55 }]);
    expect(result.byTopic).toEqual([{ topicId: TOPIC, right: 60, wrong: 20, skipped: 20, net: 55 }]);
    expect(result.perQuestion).toHaveLength(100);
  });

  it('groups by chapter in paper order and by topic in first-seen order', () => {
    const ids = ['x1', 'x2', 'y1'];
    const questions = [mcq('x1', OTHER), mcq('x2', OTHER), mcq('y1', TOPIC)];
    const result = mockResult(stateOf(ids, { x1: { option: 'a', marked: false, msSpent: 1 }, y1: { option: 'c', marked: false, msSpent: 1 } }), questions);
    expect(result.byChapter.map((c) => c.chapterId)).toEqual([BLUEPRINT.Q[0]!.id, BLUEPRINT.Q[1]!.id]);
    expect(result.byTopic).toEqual([
      { topicId: OTHER, right: 1, wrong: 0, skipped: 1, net: 1 },
      { topicId: TOPIC, right: 0, wrong: 1, skipped: 0, net: -0.25 },
    ]);
  });
});

describe('rebuilding a stored mock', () => {
  it('a question whose template version moved on is changed, not rebuilt, and is never scored', () => {
    const plan = topicPlan();
    const bumped = fakeTopic(TOPIC, 2);
    const { questions, changed, missing } = rebuildMockQuestions([bumped], plan.questionIds);
    expect(questions).toEqual([]);
    expect(changed).toEqual(plan.questionIds);
    expect(missing).toEqual([]);

    // Only one template bumped: just its questions are changed.
    const one = fakeTopic(TOPIC);
    const firstTemplate = /^gen:(.+):\d+:\d+$/.exec(plan.questionIds[0]!)![1];
    one.templates = one.templates.map((t) => (t.id === firstTemplate ? { ...t, version: 2 } : t));
    const partial = rebuildMockQuestions([one], plan.questionIds);
    expect(partial.changed).toContain(plan.questionIds[0]);
    expect(partial.questions.map((q) => q.id)).not.toContain(plan.questionIds[0]);
    expect(partial.questions.length + partial.changed.length).toBe(plan.questionIds.length);

    const state = stateOf(plan.questionIds, { [plan.questionIds[0]!]: { option: 'a', marked: false, msSpent: 10 } });
    const result = mockResult(state, partial.questions);
    expect(result.unavailable).toEqual(partial.changed);
    expect(result.right).toBe(0);
    expect(result.right + result.wrong + result.skipped).toBe(partial.questions.length);
  });

  it('a question whose topic is not loaded is missing', () => {
    const plan = topicPlan();
    expect(rebuildMockQuestions([], plan.questionIds)).toEqual({ questions: [], cases: new Map(), changed: [], missing: plan.questionIds });
  });

  it('a changed question gets no attempt when the paper is handed in', async () => {
    const { store, learner } = await setup();
    const plan = topicPlan();
    const bumped = fakeTopic(TOPIC);
    const [first, second] = plan.questionIds as [string, string];
    const firstTemplate = /^gen:(.+):\d+:\d+$/.exec(first)![1];
    bumped.templates = bumped.templates.map((t) => (t.id === firstTemplate ? { ...t, version: 2 } : t));
    const { deps } = testDeps([bumped]);
    const mockId = await startMock(store, learner, plan, deps);
    await answerMock(store, learner, mockId, { questionId: first, option: 'a', marked: false, msSpent: 10 }, deps);
    await answerMock(store, learner, mockId, { questionId: second, option: 'a', marked: false, msSpent: 10 }, deps);
    await submitMock(store, learner, mockId, 'submit', deps);
    const attempts = ofType(await store.eventsFor(learner.id), 'attempt');
    const expected = /^gen:(.+):\d+:\d+$/.exec(second)![1] === firstTemplate ? [] : [second];
    expect(attempts.map((a) => a.payload.questionId)).toEqual(expected);
  });
});

describe('remainingMs', () => {
  it('is never negative', () => {
    const state = stateOf(['q1'], {}, T0 + 1000);
    expect(remainingMs(state, T0)).toBe(1000);
    expect(remainingMs(state, T0 + 1000)).toBe(0);
    expect(remainingMs(state, T0 + 5 * HOUR)).toBe(0);
  });

  it('is never more than the paper time, whatever the device clock says', () => {
    const state = stateOf(['q1'], {}, T0 + 1000);
    expect(remainingMs(state, T0 - 2 * HOUR)).toBe(1000);
  });

  it('stops at the hand-in', () => {
    const state: MockState = { ...stateOf(['q1'], {}, T0 + 1000), submitted: { reason: 'submit', at: T0 + 400 } };
    expect(remainingMs(state, T0 + 900)).toBe(600);
  });
});

describe('mock actions', () => {
  it('startMock writes mock_started with the deadline at the paper time', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const [started] = ofType(await store.eventsFor(learner.id), 'mock_started');
    expect(started).toMatchObject({
      courseId: 'Q',
      at: T0,
      payload: {
        mockId,
        kind: 'topic',
        courseId: 'Q',
        topicId: TOPIC,
        seed: 'seed-1',
        questionIds: plan.questionIds,
        startedAt: T0,
        deadline: T0 + plan.questionIds.length * CONFIG.mock.msPerQuestion,
        isFull: false,
      },
    });
  });

  it('a paper has at most one open mock: a running one is kept, an expired one is handed in first', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const first = await startMock(store, learner, topicPlan(), deps);
    expect(await startMock(store, learner, topicPlan(TOPIC, 'seed-2'), deps)).toBe(first);
    expect(ofType(await store.eventsFor(learner.id), 'mock_started')).toHaveLength(1);

    clock.now += 2 * HOUR;
    const second = await startMock(store, learner, topicPlan(TOPIC, 'seed-2'), deps);
    expect(second).not.toBe(first);
    const events = await store.eventsFor(learner.id);
    expect(ofType(events, 'mock_submitted').map((e) => e.payload)).toMatchObject([{ mockId: first, reason: 'time' }]);
    expect(openMock(events, 'Q')?.started.mockId).toBe(second);
  });

  it('refuses a plan with no questions', async () => {
    const { store, learner } = await setup();
    await expect(startMock(store, learner, { ...topicPlan(), questionIds: [] })).rejects.toThrow();
  });

  it('answerMock writes nothing after the deadline', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    clock.now += 2 * HOUR;
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 1 }, deps);
    await answerMock(store, learner, 'unknown', { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 1 }, deps);
    expect(ofType(await store.eventsFor(learner.id), 'mock_answer')).toHaveLength(0);
  });

  it('answerMock keeps a change made by the deadline and written just after it, stamped at the deadline', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const deadline = T0 + plan.questionIds.length * CONFIG.mock.msPerQuestion;
    const [q1, q2] = plan.questionIds as [string, string];
    clock.now = deadline + 300;
    await answerMock(store, learner, mockId, { questionId: q1, option: 'a', marked: false, msSpent: 1 }, { ...deps, madeAt: deadline - 200 });
    await answerMock(store, learner, mockId, { questionId: q2, option: 'b', marked: false, msSpent: 1 }, { ...deps, madeAt: deadline + 100 });
    await answerMock(store, learner, mockId, { questionId: q2, option: 'c', marked: false, msSpent: 1 }, deps);
    const answers = ofType(await store.eventsFor(learner.id), 'mock_answer');
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({ at: deadline, payload: { questionId: q1, option: 'a' } });
    await submitMock(store, learner, mockId, 'time', deps);
    const state = mockStates(await store.eventsFor(learner.id))[0];
    expect(Object.keys(state?.answers ?? {})).toEqual([q1]);
  });

  it('a time-only change (no option or mark given) keeps the stored option and mark: a tab that only viewed a question never changes them', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const q1 = plan.questionIds[0]!;
    clock.now += 1_000;
    // Tab A chooses and marks; tab B, which only viewed the question, then stores its time.
    await answerMock(store, learner, mockId, { questionId: q1, option: 'b', marked: true, msSpent: 4_000 }, deps);
    clock.now += 1_000;
    await answerMock(store, learner, mockId, { questionId: q1, msSpent: 9_000 }, deps);
    expect(mockStates(await store.eventsFor(learner.id))[0]?.answers[q1]).toEqual({ option: 'b', marked: true, msSpent: 9_000 });
    // A question nobody answered gets no option and no mark from a time-only change.
    const q2 = plan.questionIds[1]!;
    await answerMock(store, learner, mockId, { questionId: q2, msSpent: 2_000 }, deps);
    expect(mockStates(await store.eventsFor(learner.id))[0]?.answers[q2]).toEqual({ option: null, marked: false, msSpent: 2_000 });
    // An explicit choice still wins as the later write, a cleared option and a changed mark included.
    await answerMock(store, learner, mockId, { questionId: q1, option: null, msSpent: 10_000 }, deps);
    expect(mockStates(await store.eventsFor(learner.id))[0]?.answers[q1]).toEqual({ option: null, marked: true, msSpent: 10_000 });
    await answerMock(store, learner, mockId, { questionId: q1, marked: false, msSpent: 11_000 }, deps);
    expect(mockStates(await store.eventsFor(learner.id))[0]?.answers[q1]).toEqual({ option: null, marked: false, msSpent: 11_000 });
  });

  it('the time of the last stint, ended past the deadline but begun before it, is kept at the deadline', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const deadline = T0 + plan.durationMs;
    const q1 = plan.questionIds[0]!;
    clock.now = deadline + 700;
    const madeAt = stintMadeAt(deadline - 5_000, clock.now, deadline);
    expect(madeAt).toBe(deadline);
    await answerMock(store, learner, mockId, { questionId: q1, msSpent: 5_700 }, { ...deps, madeAt });
    expect(mockStates(await store.eventsFor(learner.id))[0]?.answers[q1]).toEqual({ option: null, marked: false, msSpent: 5_700 });
  });

  it('a mock past its deadline submits at the deadline', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const [q1, q2, q3, q4] = plan.questionIds as [string, string, string, string];
    clock.now += 60_000;
    await answerMock(store, learner, mockId, { questionId: q1, option: 'a', marked: false, msSpent: 30_000 }, deps);
    await answerMock(store, learner, mockId, { questionId: q2, option: 'b', marked: true, msSpent: 20_000 }, deps);
    await answerMock(store, learner, mockId, { questionId: q3, option: 'a', marked: false, msSpent: 10_000 }, deps);
    await answerMock(store, learner, mockId, { questionId: q4, option: null, marked: true, msSpent: 5_000 }, deps);

    const deadline = T0 + plan.durationMs;
    await settleExpiredMocks(store, learner, deadline + HOUR, deps);
    const events = await store.eventsFor(learner.id);
    const submitted = ofType(events, 'mock_submitted');
    expect(submitted).toHaveLength(1);
    expect(submitted[0]).toMatchObject({ at: deadline, courseId: 'Q', payload: { mockId, reason: 'time', at: deadline } });

    const attempts = ofType(events, 'attempt');
    expect(attempts.map((a) => a.payload.questionId)).toEqual([q1, q2, q3]);
    for (const a of attempts) {
      expect(a).toMatchObject({ at: deadline, courseId: 'Q', payload: { levelId: mockLevelId(mockId), sessionId: mockId, kind: 'mcq', topicId: TOPIC, hintsUsed: 0 } });
    }
    expect(attempts.map((a) => [a.payload.ms, a.payload.result.correct])).toEqual([
      [30_000, true],
      [20_000, false],
      [10_000, true],
    ]);
    // Normal per-answer xp for the two right answers, and no bonus of any kind (the goal is not reached).
    expect(ofType(events, 'xp').map((e) => e.payload)).toEqual([
      { amount: 15, reason: 'answer' },
      { amount: 15, reason: 'answer' },
    ]);
    expect(ofType(events, 'level_result')).toHaveLength(0);
    expect(openMock(events, 'Q')).toBeNull();
  });

  it('settleExpiredMocks leaves a mock still running alone', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    await startMock(store, learner, topicPlan(), deps);
    await settleExpiredMocks(store, learner, T0 + 1000, deps);
    const events = await store.eventsFor(learner.id);
    expect(ofType(events, 'mock_submitted')).toHaveLength(0);
    expect(openMock(events, 'Q')).not.toBeNull();
  });

  it('submitting twice writes one submission', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 1 }, deps);
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[1]!, option: 'c', marked: false, msSpent: 1 }, deps);
    clock.now += 5 * 60_000;

    // Two at once (two taps, or the timer and a tap), then a settle after the deadline.
    await Promise.all([submitMock(store, learner, mockId, 'submit', deps), submitMock(store, learner, mockId, 'submit', deps)]);
    await settleExpiredMocks(store, learner, T0 + 10 * HOUR, deps);
    await submitMock(store, learner, mockId, 'time', deps);

    const events = await store.eventsFor(learner.id);
    expect(ofType(events, 'mock_submitted').map((e) => e.payload)).toEqual([{ mockId, reason: 'submit', at: T0 + 5 * 60_000 }]);
    expect(ofType(events, 'attempt')).toHaveLength(2);
    expect(ofType(events, 'xp')).toHaveLength(1);
  });

  it('submit followed by settle gives one submission', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 1 }, deps);
    clock.now = T0 + 2 * HOUR;
    await Promise.all([submitMock(store, learner, mockId, 'submit', deps), settleExpiredMocks(store, learner, clock.now, deps)]);
    const events = await store.eventsFor(learner.id);
    // Handed in after the deadline: it counts as handed in for time, at the deadline.
    expect(ofType(events, 'mock_submitted').map((e) => e.payload)).toEqual([{ mockId, reason: 'time', at: T0 + plan.durationMs }]);
    expect(ofType(events, 'attempt')).toHaveLength(1);
  });

  it('a right mock answer to an open mistake earns the mistake-fixed xp', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const plan = topicPlan();
    const q = plan.questionIds[0]!;
    await store.appendEvents([
      {
        learnerId: learner.id,
        courseId: 'Q',
        type: 'attempt',
        at: T0 - HOUR,
        payload: {
          sessionId: 'earlier',
          levelId: 'practice:topic:x',
          questionId: q,
          templateId: 't',
          topicId: TOPIC,
          conceptId: 'c1',
          kind: 'mcq',
          difficulty: 'easy',
          response: { kind: 'mcq', option: 'b' },
          result: { correct: false, score: 0, maxScore: 1 },
          hintsUsed: 0,
          ms: 1,
        },
      },
    ]);
    const mockId = await startMock(store, learner, plan, deps);
    await answerMock(store, learner, mockId, { questionId: q, option: 'a', marked: false, msSpent: 1 }, deps);
    await submitMock(store, learner, mockId, 'submit', deps);
    expect(ofType(await store.eventsFor(learner.id), 'xp').map((e) => e.payload.reason)).toEqual(['answer', 'mistake_fixed']);
  });

  it('a topic that fails to load writes nothing, so a later call hands the paper in', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 1 }, deps);
    const { TopicLoadError } = await import('@/learning/load');
    const failing: MockDeps = { ...deps, load: () => Promise.reject(new TopicLoadError('offline', { topicId: TOPIC })) };
    await expect(submitMock(store, learner, mockId, 'submit', failing)).rejects.toThrow('offline');
    expect(ofType(await store.eventsFor(learner.id), 'mock_submitted')).toHaveLength(0);
    await submitMock(store, learner, mockId, 'submit', deps);
    const events = await store.eventsFor(learner.id);
    expect(ofType(events, 'mock_submitted')).toHaveLength(1);
    expect(ofType(events, 'attempt')).toHaveLength(1);
  });
});

describe('the mock clock', () => {
  it('a device clock set back 2 h gives no more time, and the paper still ends at its deadline', async () => {
    const { store, learner } = await setup();
    const { clock, deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const deadline = T0 + plan.durationMs;

    // A second later by the monotonic clock, the device clock is put back 2 h.
    clock.now = T0 - 2 * HOUR;
    clock.mono = 1000;
    const state = () => store.eventsFor(learner.id).then((events) => openMock(events, 'Q') as MockState);
    const now = deps.clock!.now(await store.eventsFor(learner.id));
    expect(now).toBe(T0 + 1000);
    expect(remainingMs(await state(), now)).toBe(plan.durationMs - 1000);
    expect(remainingMs(await state(), clock.now)).toBeLessThanOrEqual(plan.durationMs);

    // An answer made now is stamped by the mock clock, not the device clock.
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 1000 }, deps);
    expect(ofType(await store.eventsFor(learner.id), 'mock_answer')[0]?.at).toBe(T0 + 1000);

    // Real time passes the paper's time: the device clock still reads 2 h behind, the paper ends.
    clock.mono = plan.durationMs + 1;
    clock.now = T0 - 2 * HOUR + plan.durationMs + 1;
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[1]!, option: 'a', marked: false, msSpent: 1000 }, deps);
    await settleExpiredMocks(store, learner, clock.now, deps);
    const events = await store.eventsFor(learner.id);
    expect(ofType(events, 'mock_answer')).toHaveLength(1);
    expect(ofType(events, 'mock_submitted').map((e) => e.payload)).toEqual([{ mockId, reason: 'time', at: deadline }]);
    expect(ofType(events, 'attempt').map((a) => a.payload.questionId)).toEqual([plan.questionIds[0]]);
  });

  it('an event later in the log than the device clock cannot be undercut: answers are stamped after it and the deadline holds', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    const deadline = T0 + plan.durationMs;
    // Another tab (its own clock) wrote something at T0 + 5 s.
    await store.appendEvents([{ learnerId: learner.id, courseId: 'Q', type: 'xp', at: T0 + 5000, payload: { amount: 2, reason: 'card' } }]);
    const fresh = testDeps().deps;
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 10 }, fresh);
    expect(ofType(await store.eventsFor(learner.id), 'mock_answer').map((e) => e.at)).toEqual([T0 + 5000]);

    // Then something past the deadline: a device clock still at T0 cannot answer, and a settle hands the paper in.
    await store.appendEvents([{ learnerId: learner.id, courseId: 'Q', type: 'xp', at: deadline + 1, payload: { amount: 2, reason: 'card' } }]);
    const behind = testDeps().deps;
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[1]!, option: 'a', marked: false, msSpent: 10 }, behind);
    expect(ofType(await store.eventsFor(learner.id), 'mock_answer')).toHaveLength(1);
    await settleExpiredMocks(store, learner, T0, behind);
    expect(ofType(await store.eventsFor(learner.id), 'mock_submitted').map((e) => e.payload)).toEqual([{ mockId, reason: 'time', at: deadline }]);
  });
});

describe('answers and the hand-in', () => {
  it('an answer stored while the topics load is counted', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const plan = topicPlan();
    const [q1, q2] = plan.questionIds as [string, string];
    const mockId = await startMock(store, learner, plan, deps);
    await answerMock(store, learner, mockId, { questionId: q1, option: 'a', marked: false, msSpent: 10 }, deps);
    let wrote = false;
    const slow: MockDeps = {
      ...deps,
      load: async (id) => {
        if (!wrote) {
          wrote = true;
          // Another tab stores an answer while this one is loading the topic.
          await store.appendEvents([
            { learnerId: learner.id, courseId: 'Q', type: 'mock_answer', at: T0 + 1, payload: { mockId, questionId: q2, option: 'b', marked: false, msSpent: 20 } },
          ]);
        }
        return deps.load!(id);
      },
    };
    await submitMock(store, learner, mockId, 'submit', slow);
    expect(ofType(await store.eventsFor(learner.id), 'attempt').map((a) => [a.payload.questionId, a.payload.result.correct])).toEqual([
      [q1, true],
      [q2, false],
    ]);
  });

  it('no answer is stored once the paper is handed in', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const plan = topicPlan();
    const mockId = await startMock(store, learner, plan, deps);
    await submitMock(store, learner, mockId, 'submit', deps);
    await answerMock(store, learner, mockId, { questionId: plan.questionIds[0]!, option: 'a', marked: false, msSpent: 10 }, deps);
    expect(ofType(await store.eventsFor(learner.id), 'mock_answer')).toHaveLength(0);
  });
});

describe('openMock', () => {
  it('returns null once the mock is submitted', async () => {
    const { store, learner } = await setup();
    const { deps } = testDeps();
    const mockId = await startMock(store, learner, topicPlan(), deps);
    expect(openMock(await store.eventsFor(learner.id), 'Q')?.started.mockId).toBe(mockId);
    expect(openMock(await store.eventsFor(learner.id), 'E')).toBeNull();
    await submitMock(store, learner, mockId, 'submit', deps);
    expect(openMock(await store.eventsFor(learner.id), 'Q')).toBeNull();
  });
});
