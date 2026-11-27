import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eventsForReadingLevel, eventsForReview } from '@/play/completion';
import { openStore, type Learner, type Store, type StoredEvent } from '@/storage';
import { createBatchWriter } from '@/ui/play/batchWriter';
import { createAndActivateLearner } from '@/ui/store/actions';

/** A store whose appendEvents fails on the listed call numbers (1-based); everything else is the memory store. */
async function flakyStore(failOn: number[], dailyGoalXp: Learner['dailyGoalXp'] = 200) {
  const memory = await openStore({ forceMemory: true });
  const learner = await createAndActivateLearner(memory, { nickname: 'Asha', courseId: 'A', dailyGoalXp });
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

async function stored(store: Store, learner: Learner): Promise<string[]> {
  const events = await store.eventsFor(learner.id);
  return events
    .filter((e) => e.type !== 'learner_created')
    .map((e) => {
      if (e.type === 'card_review') return `card:${(e as StoredEvent<'card_review'>).payload.cardId}`;
      if (e.type === 'xp') return `xp:${(e as StoredEvent<'xp'>).payload.reason}`;
      return e.type;
    });
}

const review = (learner: Learner, n: number, at: number) =>
  eventsForReview(learner, { cardId: `c${n}`, topicId: 'A09', grade: 'good', next: { state: 'learning', interval: 1, due: at + 1 }, at });

describe('createBatchWriter', () => {
  let errors: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => errors.mockRestore());

  it('writes each batch with one appendEvents call, in order', async () => {
    const { store, learner, calls } = await flakyStore([]);
    const writer = createBatchWriter({ store, learner });
    writer.enqueue(review(learner, 1, 1000));
    writer.enqueue(review(learner, 2, 2000));
    expect(writer.pending).toBe(2);
    expect(await writer.flush()).toBe(true);
    expect(calls()).toBe(2);
    expect(writer.pending).toBe(0);
    expect(await stored(store, learner)).toEqual(['card:c1', 'xp:card', 'card:c2', 'xp:card']);
  });

  it('keeps a failed batch and retries it first, without duplicates or reordering', async () => {
    const { store, learner } = await flakyStore([2]);
    const writer = createBatchWriter({ store, learner });
    writer.enqueue(review(learner, 1, 1000));
    writer.enqueue(review(learner, 2, 2000));
    expect(await writer.flush()).toBe(false);
    expect(writer.pending).toBe(1);
    expect(await stored(store, learner)).toEqual(['card:c1', 'xp:card']);

    writer.enqueue(review(learner, 3, 3000));
    expect(await writer.flush()).toBe(true);
    expect(await stored(store, learner)).toEqual(['card:c1', 'xp:card', 'card:c2', 'xp:card', 'card:c3', 'xp:card']);
  });

  it('writes a level completion as one call and adds the daily goal bonus to it', async () => {
    const { store, learner, calls } = await flakyStore([], 20);
    const writer = createBatchWriter({ store, learner });
    const at = Date.now();
    writer.enqueue(eventsForReadingLevel({ learner, levelId: 'A09.L01', sessionId: 's', alreadyPassed: false, at }));
    expect(await writer.flush()).toBe(true);
    expect(calls()).toBe(1);
    expect(await stored(store, learner)).toEqual(['session_started', 'level_result', 'xp:level_pass', 'xp:daily_goal']);
    expect(writer.bonusXp).toBe(25);
  });

  it('ignores an empty batch and lets overlapping flushes queue up', async () => {
    const { store, learner, calls } = await flakyStore([]);
    const writer = createBatchWriter({ store, learner });
    writer.enqueue([]);
    expect(writer.pending).toBe(0);
    writer.enqueue(review(learner, 1, 1000));
    const [a, b] = await Promise.all([writer.flush(), writer.flush()]);
    expect([a, b]).toEqual([true, true]);
    expect(calls()).toBe(1);
  });
});
