import type { CourseId } from '@/content/types';
import type { FoundationDb } from './db';
import { UnknownLearnerError, type EventType, type StoredEvent } from './types';

/** Must run inside a transaction that includes `learners` and `events`. */
export async function appendInTx(db: FoundationDb, events: StoredEvent[]): Promise<StoredEvent[]> {
  const ids = [...new Set(events.map((e) => e.learnerId))];
  const found = await db.learners.bulkGet(ids);
  const missing = ids.find((_, i) => found[i] === undefined);
  if (missing !== undefined) throw new UnknownLearnerError(missing);
  // Ids are always assigned by the log, so insertion order is id order.
  const keys = await db.events.bulkAdd(events.map(omitId), { allKeys: true });
  return events.map((e, i) => {
    const id = keys[i];
    if (id === undefined) throw new Error('The log gave no id for a stored event');
    return { ...structuredClone(omitId(e)), id };
  });
}

/** Returns the events as stored, with their assigned ids. */
export async function appendEvents(db: FoundationDb, events: StoredEvent[]): Promise<StoredEvent[]> {
  if (events.length === 0) return [];
  return db.transaction('rw', db.learners, db.events, () => appendInTx(db, events));
}

/**
 * Removes the learner's events whose type is not in `keepTypes` and returns how many went.
 * Throws UnknownLearnerError, removing nothing, when the learner does not exist.
 */
export async function deleteEventsFor(db: FoundationDb, learnerId: string, keepTypes: EventType[]): Promise<number> {
  const keep = new Set<EventType>(keepTypes);
  return db.transaction('rw', db.learners, db.events, async () => {
    if ((await db.learners.get(learnerId)) === undefined) throw new UnknownLearnerError(learnerId);
    return db.events
      .where('learnerId')
      .equals(learnerId)
      .filter((e) => !keep.has(e.type))
      .delete();
  });
}

export async function eventsFor(
  db: FoundationDb,
  learnerId: string,
  opts: { courseId?: CourseId; since?: number } = {},
): Promise<StoredEvent[]> {
  const { courseId, since } = opts;
  const rows =
    courseId === undefined
      ? await db.events.where('learnerId').equals(learnerId).toArray()
      : await db.events.where('[learnerId+courseId]').equals([learnerId, courseId]).toArray();
  const kept = since === undefined ? rows : rows.filter((e) => e.at >= since);
  return kept.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
}

/**
 * Restore path: keeps ids that are present, gives the rest fresh ids above the highest,
 * and returns the events in id order.
 */
export function withIds(events: StoredEvent[]): (StoredEvent & { id: number })[] {
  let next = events.reduce((max, e) => Math.max(max, e.id ?? 0), 0) + 1;
  return events.map((e) => ({ ...e, id: e.id ?? next++ })).sort((a, b) => a.id - b.id);
}

/** Copy of `value` without its `id` (the log and the learner table own their ids). */
export function omitId<T extends { id?: unknown }>(value: T): Omit<T, 'id'> {
  const rest: { id?: unknown } = { ...value };
  delete rest.id;
  return rest as Omit<T, 'id'>;
}
