import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CourseId } from '@/content/types';
import { deriveProgress } from '@/learning/progress';
import { openStore, type Store, type StoredEvent } from '@/storage';
import {
  activateFirstLearnerIfNone,
  activateLearner,
  createAndActivateLearner,
  deleteLearnerAndClear,
  resetProgress,
  serialSwitcher,
  switchCourse,
} from '@/ui/store/actions';

afterEach(() => {
  vi.restoreAllMocks();
});

async function fresh(): Promise<Store> {
  return openStore({ forceMemory: true });
}

function xp(learnerId: string, amount: number): StoredEvent<'xp'> {
  return { learnerId, courseId: 'A', type: 'xp', at: 1000, payload: { amount, reason: 'answer' } };
}

function started(learnerId: string, courseId: CourseId, sessionId: string, levelId: string, at: number): StoredEvent<'session_started'> {
  return { learnerId, courseId, type: 'session_started', at, payload: { sessionId, levelId, seed: 's', questionIds: ['q1', 'q2'] } };
}

describe('createAndActivateLearner', () => {
  it('creates the learner and makes it active', async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'Q', dailyGoalXp: 50 });
    expect(learner.nickname).toBe('Asha');
    expect((await store.getSettings()).activeLearnerId).toBe(learner.id);
    expect(await store.listLearners()).toHaveLength(1);
  });
});

describe('switchCourse', () => {
  it('updates the learner and appends a course_switched event', async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    await switchCourse(store, learner, 'Q');
    const [stored] = await store.listLearners();
    expect(stored?.courseId).toBe('Q');
    const switched = (await store.eventsFor(learner.id)).filter((e) => e.type === 'course_switched');
    expect(switched).toHaveLength(1);
    expect(switched[0]).toMatchObject({ courseId: 'Q', payload: { from: 'A', to: 'Q' } });
  });

  it('does nothing when the course is unchanged', async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const before = (await store.eventsFor(learner.id)).length;
    await switchCourse(store, learner, 'A');
    expect(await store.eventsFor(learner.id)).toHaveLength(before);
  });

  it('records the stored course as the one switched from, even from an older copy of the learner', async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    await switchCourse(store, learner, 'Q');
    // `learner` still says 'A'.
    await switchCourse(store, learner, 'L');
    const switched = (await store.eventsFor(learner.id)).filter((e) => e.type === 'course_switched');
    expect(switched.map((e) => e.payload)).toEqual([
      { from: 'A', to: 'Q' },
      { from: 'Q', to: 'L' },
    ]);
    // Back to the stored course is a no-op even though the older copy differs.
    await switchCourse(store, { ...learner, courseId: 'Q' }, 'L');
    expect((await store.eventsFor(learner.id)).filter((e) => e.type === 'course_switched')).toHaveLength(2);
  });

  it('quick taps on two papers switch in order, each from the course before', async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const switchTo = serialSwitcher(store);
    // A double tap: Q then back to A, both from the same (soon stale) learner.
    await Promise.all([switchTo(learner, 'Q'), switchTo(learner, 'A')]);
    const switched = (await store.eventsFor(learner.id)).filter((e) => e.type === 'course_switched');
    expect(switched.map((e) => e.payload)).toEqual([
      { from: 'A', to: 'Q' },
      { from: 'Q', to: 'A' },
    ]);
    expect((await store.listLearners())[0]?.courseId).toBe('A');

    await Promise.all([switchTo(learner, 'Q'), switchTo(learner, 'L')]);
    const last = (await store.eventsFor(learner.id)).filter((e) => e.type === 'course_switched').at(-1);
    expect(last?.payload).toEqual({ from: 'Q', to: 'L' });
  });

  it('a failed switch does not stop the next one', async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const switchTo = serialSwitcher(store);
    const update = vi.spyOn(store, 'updateLearner').mockRejectedValueOnce(new Error('disk full'));
    const first = switchTo(learner, 'Q');
    const second = switchTo(learner, 'E');
    await expect(first).rejects.toThrow('disk full');
    await second;
    update.mockRestore();
    expect((await store.listLearners())[0]?.courseId).toBe('E');
  });

  it("switching paper keeps the other paper's open session", async () => {
    const store = await fresh();
    const learner = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    await store.appendEvents([started(learner.id, 'A', 'run-a', 'A09.L03', 2000)]);

    await switchCourse(store, learner, 'Q');
    const inQ = (await store.listLearners())[0]!;
    expect(inQ.courseId).toBe('Q');
    await store.appendEvents([started(learner.id, 'Q', 'run-q', 'Q05.L03', 3000)]);

    await switchCourse(store, inQ, 'A');
    const events = await store.eventsFor(learner.id);
    const now = 4000;
    expect(deriveProgress(events, now, { courseId: 'A', tz: 'UTC' }).openSession).toMatchObject({
      sessionId: 'run-a',
      levelId: 'A09.L03',
    });
    expect(deriveProgress(events, now, { courseId: 'Q', tz: 'UTC' }).openSession).toMatchObject({
      sessionId: 'run-q',
      levelId: 'Q05.L03',
    });
  });
});

describe('resetProgress', () => {
  it("removes the learner's events except learner_created and keeps everyone else's", async () => {
    const store = await fresh();
    const a = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const b = await store.createLearner({ nickname: 'Ravi', courseId: 'A', dailyGoalXp: 50, avatar: 1 });
    await store.appendEvents([xp(a.id, 5), xp(b.id, 7), xp(a.id, 3)]);

    await resetProgress(store, a.id);

    const left = await store.eventsFor(a.id);
    expect(left.map((e) => e.type)).toEqual(['learner_created']);
    expect((await store.eventsFor(b.id)).map((e) => e.type)).toEqual(['learner_created', 'xp']);
    expect(await store.listLearners()).toHaveLength(2);
    expect((await store.getSettings()).activeLearnerId).toBe(a.id);
  });
});

describe('resetProgress writes without reading and writing back', () => {
  it('keeps the other events and their ids, and never replaces the store', async () => {
    const store = await fresh();
    const a = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const b = await store.createLearner({ nickname: 'Ravi', courseId: 'A', dailyGoalXp: 50, avatar: 1 });
    await store.appendEvents([xp(a.id, 5), xp(b.id, 7)]);
    const before = await store.dump();
    const replaceAll = vi.spyOn(store, 'replaceAll');
    const dump = vi.spyOn(store, 'dump');

    await resetProgress(store, a.id);

    expect(replaceAll).not.toHaveBeenCalled();
    expect(dump).not.toHaveBeenCalled();
    dump.mockRestore();
    const after = await store.dump();
    expect(after.events).toEqual(before.events.filter((e) => e.learnerId !== a.id || e.type === 'learner_created'));
    expect(after.settings).toEqual(before.settings);
  });
});

describe('deleteLearnerAndClear', () => {
  it('deletes the active learner and activates the next one', async () => {
    const store = await fresh();
    const a = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const b = await store.createLearner({ nickname: 'Ravi', courseId: 'Q', dailyGoalXp: 50, avatar: 1 });
    const next = await deleteLearnerAndClear(store, a.id);
    expect(next?.id).toBe(b.id);
    expect((await store.getSettings()).activeLearnerId).toBe(b.id);
    expect(await store.eventsFor(a.id)).toEqual([]);
  });

  it('leaves no active learner when the last one is deleted', async () => {
    const store = await fresh();
    const a = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    expect(await deleteLearnerAndClear(store, a.id)).toBeNull();
    expect((await store.getSettings()).activeLearnerId).toBeNull();
  });

  it('keeps the active learner when another learner is deleted', async () => {
    const store = await fresh();
    const a = await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const b = await store.createLearner({ nickname: 'Ravi', courseId: 'Q', dailyGoalXp: 50, avatar: 1 });
    const next = await deleteLearnerAndClear(store, b.id);
    expect(next?.id).toBe(a.id);
    expect((await store.getSettings()).activeLearnerId).toBe(a.id);
  });
});

describe('activateLearner', () => {
  it('sets the active learner', async () => {
    const store = await fresh();
    await createAndActivateLearner(store, { nickname: 'Asha', courseId: 'A', dailyGoalXp: 20 });
    const b = await store.createLearner({ nickname: 'Ravi', courseId: 'Q', dailyGoalXp: 50, avatar: 1 });
    await activateLearner(store, b.id);
    expect((await store.getSettings()).activeLearnerId).toBe(b.id);
  });
});

describe('activateFirstLearnerIfNone', () => {
  it('activates the oldest learner when none is active', async () => {
    const store = await fresh();
    await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 20, avatar: 0 });
    await store.createLearner({ nickname: 'Ravi', courseId: 'Q', dailyGoalXp: 50, avatar: 1 });
    await activateFirstLearnerIfNone(store);
    // listLearners is oldest first (ties on createdAt broken by id).
    const [oldest] = await store.listLearners();
    expect((await store.getSettings()).activeLearnerId).toBe(oldest?.id);
  });

  it('keeps an active learner and does nothing without learners', async () => {
    const store = await fresh();
    await activateFirstLearnerIfNone(store);
    expect((await store.getSettings()).activeLearnerId).toBeNull();
    await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 20, avatar: 0 });
    const b = await store.createLearner({ nickname: 'Ravi', courseId: 'Q', dailyGoalXp: 50, avatar: 1 });
    await activateLearner(store, b.id);
    await activateFirstLearnerIfNone(store);
    expect((await store.getSettings()).activeLearnerId).toBe(b.id);
  });
});
