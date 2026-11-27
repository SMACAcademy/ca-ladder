import { dailyGoalBonus, dayReadStart } from '@/play/resume';
import type { Learner, Store, StoredEvent } from '@/storage';

/**
 * Appends `events` plus the daily goal bonus if they take the day's xp to the goal, in one
 * appendEvents call. Returns the bonus xp (0 when none was due).
 */
export async function appendWithBonus(
  store: Store,
  learner: Learner,
  events: StoredEvent[],
  at: number,
  tz: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
): Promise<number> {
  const earlier = await store.eventsFor(learner.id, { since: dayReadStart(at) });
  const bonus = dailyGoalBonus(earlier, events, learner, at, tz);
  await store.appendEvents(bonus ? [...events, bonus] : events);
  return bonus ? bonus.payload.amount : 0;
}

export interface BatchWriter {
  /** Queues events that belong together; each batch is written with one appendEvents call. */
  enqueue(events: StoredEvent[]): void;
  /**
   * Writes the queued batches in order. Resolves true when everything queued is stored, false when
   * a write failed (that batch and the ones after it stay queued; call again to retry). A call made
   * while another runs waits for it, then runs.
   */
  flush(): Promise<boolean>;
  /** Batches not stored yet. */
  readonly pending: number;
  /** Daily goal bonus xp written so far. */
  readonly bonusXp: number;
}

/**
 * An ordered, retrying writer for screens that save as the learner goes (lessons, cards): the same
 * guarantees as the question session writer. A failed batch is kept and retried first, so nothing
 * is lost, duplicated or written out of order.
 */
export function createBatchWriter({
  store,
  learner,
  tz,
}: {
  store: Store;
  learner: Learner;
  tz?: string;
}): BatchWriter {
  const queued: StoredEvent[][] = [];
  let bonusXp = 0;
  let queue: Promise<boolean> | null = null;

  async function run(): Promise<boolean> {
    try {
      for (let batch = queued[0]; batch; batch = queued[0]) {
        bonusXp += await appendWithBonus(store, learner, batch, batch[0]?.at ?? Date.now(), tz);
        queued.shift();
      }
      return true;
    } catch (error) {
      console.error('Could not save progress on this device.', error);
      return false;
    }
  }

  return {
    enqueue(events) {
      if (events.length > 0) queued.push(events);
    },
    flush() {
      const next = (queue ?? Promise.resolve(true)).then(run);
      queue = next;
      return next;
    },
    get pending() {
      return queued.length;
    },
    get bonusXp() {
      return bonusXp;
    },
  };
}
