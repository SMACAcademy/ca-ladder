import { describe, expect, it } from 'vitest';
import { deriveProgress } from '@/learning/progress';
import { openStore, type StoreChange, type StoredEvent } from '@/storage';
import { applyChange } from '@/ui/store/applyChange';

const xp = (learnerId: string, id: number, at = id): StoredEvent<'xp'> => ({
  id,
  learnerId,
  courseId: 'A',
  type: 'xp',
  at,
  payload: { amount: 10, reason: 'answer' },
});

describe('applyChange', () => {
  it("appends only the active learner's events", () => {
    const current = [xp('a', 1)];
    const change: StoreChange = { kind: 'appended', events: [xp('a', 2), xp('a', 3), xp('b', 4)] };
    const next = applyChange(current, change, 'a');
    expect(next).toEqual([xp('a', 1), xp('a', 2), xp('a', 3)]);
    expect(current).toEqual([xp('a', 1)]);
  });

  it('returns the same array when no appended event is the active learner', () => {
    const current = [xp('a', 1)];
    expect(applyChange(current, { kind: 'appended', events: [xp('b', 2)] }, 'a')).toBe(current);
  });

  it('contiguous append applies', () => {
    const current = [xp('a', 4), xp('a', 5)];
    expect(applyChange(current, { kind: 'appended', events: [xp('a', 6), xp('a', 7)] }, 'a')).toEqual([
      ...current,
      xp('a', 6),
      xp('a', 7),
    ]);
  });

  it('gap in appended ids forces reload', () => {
    const current = [xp('a', 10)];
    // The first new id skips 11: another window wrote it.
    expect(applyChange(current, { kind: 'appended', events: [xp('a', 12)] }, 'a')).toBe('reload');
    // A gap inside the batch.
    expect(applyChange(current, { kind: 'appended', events: [xp('a', 11), xp('a', 13)] }, 'a')).toBe('reload');
  });

  it('asks for a reload when appended ids repeat or go backwards, or are missing', () => {
    const current = [xp('a', 5)];
    expect(applyChange(current, { kind: 'appended', events: [xp('a', 4)] }, 'a')).toBe('reload');
    expect(applyChange(current, { kind: 'appended', events: [xp('a', 5)] }, 'a')).toBe('reload');
    const unnumbered: StoredEvent = xp('a', 6);
    delete unnumbered.id;
    expect(applyChange(current, { kind: 'appended', events: [unnumbered] }, 'a')).toBe('reload');
  });

  it('reset forces reload', () => {
    expect(applyChange([xp('a', 1)], { kind: 'reset' }, 'a')).toBe('reload');
  });
});

describe('snapshot after incremental changes', () => {
  const t0 = Date.UTC(2026, 9, 18, 6);
  const answer = (who: string, n: number): StoredEvent[] => [
    {
      learnerId: who,
      courseId: 'A',
      type: 'card_review',
      at: t0 + n,
      payload: { cardId: `c${n}`, topicId: 'A09', grade: 'good', nextDue: t0 + n + 1, interval: 1, state: 'learning' },
    },
    { learnerId: who, courseId: 'A', type: 'xp', at: t0 + n, payload: { amount: 10, reason: 'card' } },
  ];
  const opts = { courseId: 'A' as const, tz: 'Asia/Kolkata' };
  const now = t0 + 10_000;

  /** Follows the store the way StoreProvider does: apply the change, or re-read the log. */
  async function follow(learnerId: string, store: Awaited<ReturnType<typeof openStore>>) {
    const view = { events: await store.eventsFor(learnerId), reloads: 0 };
    store.subscribe((change) => {
      const next = applyChange(view.events, change, learnerId);
      if (next !== 'reload') {
        view.events = next;
        return;
      }
      view.reloads += 1;
      void store.eventsFor(learnerId).then((fresh) => {
        view.events = fresh;
      });
    });
    return view;
  }

  it('snapshot after 3 answers equals a full re-read', async () => {
    const store = await openStore({ forceMemory: true });
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 50, avatar: 1 });
    const view = await follow(learner.id, store);
    await store.appendEvents(answer(learner.id, 1));
    await store.appendEvents(answer(learner.id, 2));
    await store.appendEvents(answer(learner.id, 3));
    const fresh = await store.eventsFor(learner.id);
    expect(fresh).toHaveLength(7);
    expect(view.reloads).toBe(0);
    expect(view.events).toEqual(fresh);
    expect(deriveProgress(view.events, now, opts)).toEqual(deriveProgress(fresh, now, opts));
  });

  it('re-reads when another learner wrote in between, and still equals a full re-read', async () => {
    const store = await openStore({ forceMemory: true });
    const learner = await store.createLearner({ nickname: 'Asha', courseId: 'A', dailyGoalXp: 50, avatar: 1 });
    const other = await store.createLearner({ nickname: 'Ravi', courseId: 'A', dailyGoalXp: 50, avatar: 2 });
    const view = await follow(learner.id, store);
    await store.appendEvents(answer(learner.id, 1));
    await store.appendEvents(answer(other.id, 1));
    await store.appendEvents(answer(learner.id, 2));
    await new Promise((r) => setTimeout(r, 0));
    const fresh = await store.eventsFor(learner.id);
    expect(view.reloads).toBeGreaterThan(0);
    expect(view.events).toEqual(fresh);
    expect(deriveProgress(view.events, now, opts)).toEqual(deriveProgress(fresh, now, opts));
  });
});
