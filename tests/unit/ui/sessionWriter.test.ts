import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { CONFIG } from '@/learning/config';
import type { SessionPlan } from '@/learning/ladder';
import { deriveProgress } from '@/learning/progress';
import { createSession, reduce, type SessionState } from '@/play/session';
import { openStore, type Learner, type Store, type StoredEvent } from '@/storage';
import { createSessionWriter } from '@/ui/play/sessionWriter';
import { createAndActivateLearner } from '@/ui/store/actions';

function mcq(id: string): McqQuestion {
  return {
    id,
    templateId: `t-${id}`,
    topicId: 'A09',
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'prompt' },
    conventions: [],
    hints: [],
    working: [],
    explanation: 'because',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
      { id: 'd', text: 'D' },
    ],
    answer: 'b',
    errors: [],
  };
}

const plan: SessionPlan = {
  sessionId: 's1',
  levelId: 'A09.L03',
  levelKind: 'recognition',
  seed: 's1',
  questions: [mcq('q1'), mcq('q2')],
  hintsOpen: false,
  passMark: 0.5,
};

/** A store whose appendEvents fails on the listed call numbers (1-based); everything else is the memory store. */
async function flakyStore(failOn: number[]): Promise<{ store: Store; learner: Learner; calls: () => number }> {
  const memory = await openStore({ forceMemory: true });
  const learner = await createAndActivateLearner(memory, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 200 });
  let calls = 0;
  const store: Store = {
    ...memory,
    appendEvents: async (events) => {
      calls += 1;
      if (failOn.includes(calls)) throw new Error('disk full');
      return memory.appendEvents(events);
    },
  };
  return { store, learner, calls: () => calls };
}

function play(s: SessionState, ...steps: ('right' | 'wrong' | 'next')[]): SessionState {
  let t = s.startedAt;
  for (const step of steps) {
    t += 1000;
    s = reduce(
      s,
      step === 'next' ? { type: 'next', now: t } : { type: 'answer', response: { kind: 'mcq', option: step === 'right' ? 'b' : 'a' }, now: t },
    );
  }
  return s;
}

/** The stored session events in order, as short labels. */
async function stored(store: Store, learner: Learner): Promise<string[]> {
  const events = await store.eventsFor(learner.id);
  return events
    .filter((e) => e.type !== 'learner_created')
    .map((e) =>
      e.type === 'attempt'
        ? `attempt:${(e as StoredEvent<'attempt'>).payload.questionId}`
        : e.type === 'xp'
          ? `xp:${(e as StoredEvent<'xp'>).payload.reason}`
          : e.type,
    );
}

describe('createSessionWriter', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps a failed answer in memory and writes it exactly once on retry', async () => {
    const { store, learner } = await flakyStore([1]);
    const writer = createSessionWriter({ store, learner, alreadyPassed: false, resumed: 0 });
    const s = play(createSession(plan, false, 1000), 'right');

    expect(await writer.flush(() => s)).toBe(false);
    expect(writer.saved).toBe(0);
    expect(await stored(store, learner)).toEqual([]);

    expect(await writer.flush(() => s)).toBe(true);
    expect(writer.saved).toBe(1);
    expect(await writer.flush(() => s)).toBe(true);
    expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer']);
  });

  it('writes the level result only after every attempt, in order, each once', async () => {
    // The second attempt's write fails; the session is already done by then.
    const { store, learner } = await flakyStore([2]);
    const writer = createSessionWriter({ store, learner, alreadyPassed: false, resumed: 0 });
    const done = play(createSession(plan, false, 1000), 'right', 'next', 'right', 'next');
    expect(done.phase).toBe('done');

    expect(await writer.flush(() => done)).toBe(false);
    expect(writer.completed).toBe(false);
    expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer']);

    expect(await writer.flush(() => done)).toBe(true);
    expect(writer.completed).toBe(true);
    expect(await stored(store, learner)).toEqual([
      'attempt:q1',
      'xp:answer',
      'attempt:q2',
      'xp:answer',
      'level_result',
      'xp:level_pass',
    ]);
    expect(writer.bonusXp).toBe(50);
  });

  it('queues overlapping flushes so nothing is written twice and late attempts are not missed', async () => {
    const { store, learner, calls } = await flakyStore([]);
    const writer = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    let s = play(createSession(plan, false, 1000), 'right');
    const first = writer.flush(() => s);
    s = play(s, 'next', 'right', 'next');
    const second = writer.flush(() => s);
    expect(await Promise.all([first, second])).toEqual([true, true]);
    expect(calls()).toBe(3);
    // Already passed before: no second pass bonus.
    expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer', 'attempt:q2', 'xp:answer', 'level_result']);
  });

  it('skips attempts that were stored before the session was resumed', async () => {
    const { store, learner } = await flakyStore([]);
    const s = play(createSession(plan, false, 1000), 'right', 'next', 'right');
    const writer = createSessionWriter({ store, learner, alreadyPassed: false, resumed: 1 });
    expect(await writer.flush(() => s)).toBe(true);
    expect(await stored(store, learner)).toEqual(['attempt:q2', 'xp:answer']);
  });

  it('correct answer in a later session clears it and awards xp once', async () => {
    const { store, learner } = await flakyStore([]);
    const run = (sessionId: string, startedAt: number): SessionState =>
      createSession({ ...plan, sessionId, seed: sessionId, levelId: 'practice:mistakes:A', levelKind: 'practice', questions: [mcq('q1')] }, false, startedAt);
    const mistakesNow = async () => deriveProgress(await store.eventsFor(learner.id), Date.now(), { courseId: 'A' });
    const fixedXp = async () =>
      (await store.eventsFor(learner.id)).filter((e) => e.type === 'xp' && (e as StoredEvent<'xp'>).payload.reason === 'mistake_fixed');

    // Session 1: wrong. The mistake opens and no xp is due for it.
    const first = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    expect(await first.flush(() => play(run('s1', 10_000), 'wrong'))).toBe(true);
    expect((await mistakesNow()).openMistakes.map((m) => m.questionId)).toEqual(['q1']);

    // Session 2: right. It closes, with the mistake-fixed xp written beside the answer, once,
    // however often the writer is flushed or the screen re-created on the same stored attempts.
    const second = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    const right = play(run('s2', 20_000), 'right');
    expect(await second.flush(() => right)).toBe(true);
    expect(await second.flush(() => right)).toBe(true);
    const resumed = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 1 });
    expect(await resumed.flush(() => right)).toBe(true);
    expect(second.bonusXp).toBe(CONFIG.xp.mistakeFixed);
    expect((await fixedXp()).map((e) => (e as StoredEvent<'xp'>).payload.amount)).toEqual([CONFIG.xp.mistakeFixed]);
    const after = await mistakesNow();
    expect(after.openMistakes).toEqual([]);
    expect(after.mistakesCorrected).toBe(1);

    // Session 3: right again. Nothing is open, so no more xp.
    const third = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    expect(await third.flush(() => play(run('s3', 30_000), 'right'))).toBe(true);
    expect(third.bonusXp).toBe(0);
    expect(await fixedXp()).toHaveLength(1);
    expect((await mistakesNow()).mistakesCorrected).toBe(1);
  });

  it('a right answer in the session that opened the mistake earns no mistake xp', async () => {
    const { store, learner } = await flakyStore([]);
    // The same question twice in one session (as a retry would be): wrong, then right.
    const twice = { ...plan, questions: [mcq('q1'), { ...mcq('q1') }] };
    const writer = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    expect(await writer.flush(() => play(createSession(twice, false, 1000), 'wrong', 'next', 'right'))).toBe(true);
    expect(await stored(store, learner)).toEqual(['attempt:q1', 'attempt:q1', 'xp:answer']);
    expect(deriveProgress(await store.eventsFor(learner.id), Date.now(), { courseId: 'A' }).openMistakes).toHaveLength(1);
  });

  it('a failed write of a fixing answer leaves the mistake open and earns its xp on the retry, once', async () => {
    const { store, learner } = await flakyStore([2]);
    const one = { ...plan, levelId: 'practice:mistakes:A', levelKind: 'practice' as const, questions: [mcq('q1')] };
    const wrong = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    expect(await wrong.flush(() => play(createSession({ ...one, sessionId: 's1' }, false, 1000), 'wrong'))).toBe(true);
    const writer = createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0 });
    const right = play(createSession({ ...one, sessionId: 's2' }, false, 5000), 'right');
    expect(await writer.flush(() => right)).toBe(false);
    expect(deriveProgress(await store.eventsFor(learner.id), Date.now(), { courseId: 'A' }).openMistakes).toHaveLength(1);
    expect(await writer.flush(() => right)).toBe(true);
    expect(await stored(store, learner)).toEqual(['attempt:q1', 'attempt:q1', 'xp:answer', 'xp:mistake_fixed']);
  });

  it('a right answer with no open mistake on the screen does no extra read of the log', async () => {
    const { store, learner } = await flakyStore([]);
    const courseReads: number[] = [];
    const spied: Store = {
      ...store,
      eventsFor: async (id, opts) => {
        // The daily goal check reads the day (`since`); the mistake check reads the whole paper.
        if (opts?.courseId !== undefined) courseReads.push(1);
        return store.eventsFor(id, opts);
      },
    };
    const writer = createSessionWriter({ store: spied, learner, alreadyPassed: true, resumed: 0 });
    const s = play(createSession(plan, false, 1000), 'right', 'next', 'right');
    expect(await writer.flush(() => s, () => false)).toBe(true);
    expect(courseReads).toHaveLength(0);
    expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer', 'attempt:q2', 'xp:answer']);

    // When the screen shows an open mistake on the question, the stored log is read and decides.
    const shown = createSessionWriter({ store: spied, learner, alreadyPassed: true, resumed: 0 });
    const again = play(createSession({ ...plan, sessionId: 's2', questions: [mcq('q3')] }, false, 9000), 'right');
    expect(await shown.flush(() => again, (id) => id === 'q3')).toBe(true);
    expect(courseReads).toHaveLength(1);
    expect(shown.bonusXp).toBe(0);
  });

  describe('daily bonuses', () => {
    const TZ = 'UTC';
    const DAY_MS = 24 * 60 * 60 * 1000;
    const MORNING = Date.UTC(2026, 9, 20, 9, 0, 0);
    const mission = (sessionId: string, questions = [mcq('q1'), mcq('q2')]): SessionPlan => ({
      ...plan,
      sessionId,
      levelId: 'practice:mission:A:2026-10-20',
      levelKind: 'practice',
      questions,
      passMark: 0,
    });
    const challenge = (sessionId: string): SessionPlan => ({ ...mission(sessionId), levelId: 'practice:challenge:A:2026-10-20' });
    const writerFor = (store: Store, learner: Learner) => createSessionWriter({ store, learner, alreadyPassed: true, resumed: 0, tz: TZ });

    it('mission bonus is paid once per paper per day', async () => {
      const { store, learner } = await flakyStore([]);
      const first = writerFor(store, learner);
      expect(await first.flush(() => play(createSession(mission('s1'), false, MORNING), 'right', 'next', 'right', 'next'))).toBe(true);
      expect(first.bonusXp).toBe(CONFIG.daily.bonus.mission);
      expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer', 'attempt:q2', 'xp:answer', 'xp:mission_bonus']);

      // A second completion the same day, even a better one, pays nothing.
      const again = writerFor(store, learner);
      expect(await again.flush(() => play(createSession(mission('s2'), false, MORNING + 60_000), 'right', 'next', 'right', 'next'))).toBe(true);
      expect(again.bonusXp).toBe(0);
      expect((await stored(store, learner)).filter((e) => e === 'xp:mission_bonus')).toHaveLength(1);

      // The challenge is paid on its own.
      const other = writerFor(store, learner);
      expect(await other.flush(() => play(createSession(challenge('s3'), false, MORNING + 120_000), 'right', 'next', 'right', 'next'))).toBe(true);
      expect(other.bonusXp).toBe(CONFIG.daily.bonus.challenge);

      // The next day it is paid again.
      const tomorrow = writerFor(store, learner);
      expect(await tomorrow.flush(() => play(createSession(mission('s4'), false, MORNING + DAY_MS), 'right', 'next', 'right', 'next'))).toBe(true);
      expect(tomorrow.bonusXp).toBe(CONFIG.daily.bonus.mission);
      const paid = (await store.eventsFor(learner.id)).filter((e) => e.type === 'xp' && (e as StoredEvent<'xp'>).payload.reason === 'mission_bonus');
      expect(paid).toHaveLength(2);
    });

    it('a session that runs past midnight is paid by the day of its last answer', async () => {
      const bonusAt = (at: number, learner: Learner): StoredEvent => ({
        learnerId: learner.id,
        courseId: 'A',
        type: 'xp',
        at,
        payload: { amount: CONFIG.daily.bonus.mission, reason: 'mission_bonus' },
      });
      const lateEvening = Date.UTC(2026, 9, 20, 23, 50, 0);
      const pastMidnight = Date.UTC(2026, 9, 21, 0, 10, 0);
      const straddling = () => {
        let s = createSession(mission('s1'), false, lateEvening);
        s = reduce(s, { type: 'answer', response: { kind: 'mcq', option: 'b' }, now: lateEvening + 5 * 60_000 });
        s = reduce(s, { type: 'next', now: lateEvening + 5 * 60_000 + 1 });
        s = reduce(s, { type: 'answer', response: { kind: 'mcq', option: 'b' }, now: pastMidnight });
        return reduce(s, { type: 'next', now: pastMidnight + 1 });
      };

      // The bonus paid the evening before does not count: the new day's is still due.
      const first = await flakyStore([]);
      await first.store.appendEvents([bonusAt(lateEvening - 60 * 60_000, first.learner)]);
      const paid = writerFor(first.store, first.learner);
      expect(await paid.flush(straddling)).toBe(true);
      expect(paid.bonusXp).toBe(CONFIG.daily.bonus.mission);

      // The new day's bonus already there: the session pays nothing, though its start was the day before.
      const second = await flakyStore([]);
      await second.store.appendEvents([bonusAt(pastMidnight - 5 * 60_000, second.learner)]);
      const none = writerFor(second.store, second.learner);
      expect(await none.flush(straddling)).toBe(true);
      expect(none.bonusXp).toBe(0);
      expect((await stored(second.store, second.learner)).filter((e) => e === 'xp:mission_bonus')).toHaveLength(1);
    });

    it('no bonus under half marks', async () => {
      const { store, learner } = await flakyStore([]);
      const three = [mcq('q1'), mcq('q2'), mcq('q3')];
      const under = writerFor(store, learner);
      expect(await under.flush(() => play(createSession(mission('s1', three), false, MORNING), 'right', 'next', 'wrong', 'next', 'wrong', 'next'))).toBe(true);
      expect(under.completed).toBe(true);
      expect(under.bonusXp).toBe(0);
      expect((await stored(store, learner)).some((e) => e.endsWith('_bonus'))).toBe(false);

      // Exactly half pays, and the failed run did not use up the day.
      const half = writerFor(store, learner);
      expect(await half.flush(() => play(createSession(mission('s2'), false, MORNING + 60_000), 'right', 'next', 'wrong', 'next'))).toBe(true);
      expect(half.bonusXp).toBe(CONFIG.daily.bonus.mission);
    });

    it('a session with no attempts pays nothing', async () => {
      const { store, learner } = await flakyStore([]);
      const writer = writerFor(store, learner);
      const stopped = reduce(createSession(mission('s1'), false, MORNING), { type: 'stop', now: MORNING + 1000 });
      expect(stopped.phase).toBe('done');
      expect(await writer.flush(() => stopped)).toBe(true);
      expect(writer.completed).toBe(true);
      expect(await stored(store, learner)).toEqual([]);
    });

    it('bonus survives a failed write and retry once', async () => {
      // Calls: 1 and 2 write the answers; 3 is the completion with the bonus.
      const { store, learner } = await flakyStore([3]);
      const writer = writerFor(store, learner);
      const done = play(createSession(mission('s1'), false, MORNING), 'right', 'next', 'right', 'next');
      expect(await writer.flush(() => done)).toBe(false);
      expect(writer.completed).toBe(false);
      expect(writer.bonusXp).toBe(0);
      expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer', 'attempt:q2', 'xp:answer']);

      expect(await writer.flush(() => done)).toBe(true);
      expect(await writer.flush(() => done)).toBe(true);
      expect(writer.bonusXp).toBe(CONFIG.daily.bonus.mission);
      expect(await stored(store, learner)).toEqual(['attempt:q1', 'xp:answer', 'attempt:q2', 'xp:answer', 'xp:mission_bonus']);
    });
  });
});
