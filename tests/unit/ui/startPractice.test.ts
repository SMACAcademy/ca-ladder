import { describe, expect, it } from 'vitest';
import { isUnlocked } from '@/learning/ladder';
import { loadTopic } from '@/learning/load';
import { planConceptPractice, planFreshQuestions, planTopicPractice } from '@/learning/practice';
import { deriveProgress } from '@/learning/progress';
import { reduce, type SessionState } from '@/play/session';
import { openStore, type Learner, type Store, type StoredEvent } from '@/storage';
import { practiceTarget } from '@/ui/practice/practiceTarget';
import { NothingToPractiseError, startPractice } from '@/ui/practice/startPractice';
import { createSessionWriter } from '@/ui/play/sessionWriter';
import { createAndActivateLearner } from '@/ui/store/actions';

const LEVEL = 'practice:concept:Q05:c1';

async function setup(): Promise<{ store: Store; learner: Learner }> {
  const store = await openStore({ forceMemory: true });
  const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'Q', dailyGoalXp: 50 });
  return { store, learner };
}

async function start(store: Store, learner: Learner): Promise<SessionState> {
  const { pack, templates } = await loadTopic('Q05');
  return startPractice(store, learner, LEVEL, (progress, seed) => planConceptPractice(pack, templates, 'c1', progress, seed));
}

/** Answers every question of the set (the first option, right or wrong) and ends it. */
function playThrough(s: SessionState): SessionState {
  let state = s;
  while (state.phase !== 'done') {
    state = reduce(state, { type: 'answer', response: { kind: 'mcq', option: 'a' }, now: Date.now() });
    state = reduce(state, { type: 'next', now: Date.now() });
  }
  return state;
}

describe('startPractice', () => {
  it('writes session_started for a new run with a fresh id each time', async () => {
    const { store, learner } = await setup();
    const first = await start(store, learner);
    const second = await start(store, learner);
    expect(first.plan.sessionId).toBe(`${learner.id}:${LEVEL}:0`);
    expect(second.plan.sessionId).toBe(`${learner.id}:${LEVEL}:1`);
    const started = (await store.eventsFor(learner.id)).filter((e) => e.type === 'session_started') as StoredEvent<'session_started'>[];
    expect(started.map((e) => e.payload)).toEqual([
      { sessionId: first.plan.sessionId, levelId: LEVEL, seed: first.plan.seed, questionIds: first.plan.questions.map((q) => q.id) },
      { sessionId: second.plan.sessionId, levelId: LEVEL, seed: second.plan.seed, questionIds: second.plan.questions.map((q) => q.id) },
    ]);
  });

  it('a finished practice set saves attempts and xp, no level result, and is never the open session', async () => {
    const { store, learner } = await setup();
    const state = playThrough(await start(store, learner));
    const writer = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    expect(await writer.flush(() => state)).toBe(true);
    expect(writer.completed).toBe(true);

    const events = await store.eventsFor(learner.id);
    expect(events.filter((e) => e.type === 'attempt')).toHaveLength(state.plan.questions.length);
    expect(events.some((e) => e.type === 'level_result')).toBe(false);
    const progress = deriveProgress(events, Date.now(), { courseId: 'Q' });
    expect(progress.openSession).toBeNull();
    expect(progress.levels).toEqual({});
    expect(progress.conceptMastery['Q05:c1']?.attempts).toBe(state.plan.questions.length);
  });

  it('a practice set left part-way is not offered again', async () => {
    const { store, learner } = await setup();
    await start(store, learner);
    const progress = deriveProgress(await store.eventsFor(learner.id), Date.now(), { courseId: 'Q' });
    expect(progress.openSession).toBeNull();
  });

  it('practice attempts leave ladder progress unchanged', async () => {
    const { store, learner } = await setup();
    const q05 = await loadTopic('Q05');
    // Q05.L03 was passed with one star; the levels after it are locked.
    await store.appendEvents([
      {
        learnerId: learner.id,
        courseId: 'Q',
        type: 'level_result',
        at: Date.now() - 60_000,
        payload: { sessionId: 'seed:Q05.L03', levelId: 'Q05.L03', score: 1, max: 3, passed: true, stars: 1, questionIds: [] },
      },
    ]);
    const before = deriveProgress(await store.eventsFor(learner.id), Date.now(), { courseId: 'Q' });
    const unlocked = (p: typeof before) => q05.pack.ladder.map((l) => isUnlocked(q05.pack.ladder, l.id, p, false));

    const sets = [
      { levelId: 'practice:topic:Q05', plan: (p: typeof before, seed: string) => planTopicPractice(q05.pack, q05.templates, p, seed) },
      { levelId: 'practice:fresh:Q', plan: (p: typeof before, seed: string) => planFreshQuestions([q05], p, seed) },
      { levelId: LEVEL, plan: (p: typeof before, seed: string) => planConceptPractice(q05.pack, q05.templates, 'c1', p, seed) },
    ];
    let answered = 0;
    for (const { levelId, plan } of sets) {
      const state = playThrough(await startPractice(store, learner, levelId, plan));
      answered += state.attempts.length;
      const writer = createSessionWriter({ store, learner, alreadyPassed: false, resumed: 0 });
      expect(await writer.flush(() => state)).toBe(true);
    }

    const events = await store.eventsFor(learner.id);
    const after = deriveProgress(events, Date.now(), { courseId: 'Q' });
    expect(events.filter((e) => e.type === 'level_result')).toHaveLength(1);
    expect(after.levels).toEqual(before.levels);
    expect(after.personalBests).toEqual(before.personalBests);
    expect(unlocked(after)).toEqual(unlocked(before));
    expect(after.openSession).toBeNull();
    // The answers still count towards concept mastery.
    const attempts = Object.values(after.conceptMastery).reduce((n, m) => n + m.attempts, 0);
    expect(attempts).toBe(answered);
    expect(answered).toBe(28);
  });

  it('a mistake review opened from out-of-date progress, with every mistake since put right, writes nothing and says so', async () => {
    const store = await openStore({ forceMemory: true });
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 50 });
    const answer = (sessionId: string, correct: boolean, at: number): StoredEvent => ({
      learnerId: learner.id,
      courseId: 'A',
      type: 'attempt',
      at,
      payload: {
        sessionId,
        levelId: 'A09.L03',
        questionId: 'hw:A09:02',
        templateId: 'hw',
        topicId: 'A09',
        conceptId: 'c7',
        kind: 'mcq',
        difficulty: 'easy',
        response: { kind: 'mcq', option: 'a' },
        result: { correct, score: correct ? 1 : 0, maxScore: 1 },
        hintsUsed: 0,
        ms: 1000,
      },
    });
    const wrong = answer('s1', false, Date.now() - 2000);
    await store.appendEvents([wrong, answer('s2', true, Date.now() - 1000)]);
    // The screen still shows the mistake open; the stored log has it put right.
    const stale = deriveProgress([wrong], Date.now(), { courseId: 'A' });
    expect(stale.openMistakes).toHaveLength(1);
    const target = practiceTarget('mistakes', 'A');
    const loaded = await target?.load(stale);
    expect(loaded).toBeTruthy();
    await expect(startPractice(store, learner, target!.levelId, loaded!.planner)).rejects.toBeInstanceOf(NothingToPractiseError);
    expect((await store.eventsFor(learner.id)).some((e) => e.type === 'session_started')).toBe(false);
  });
});
