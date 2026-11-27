import type { FoundationDb } from './db';
import { appendInTx, omitId } from './events';
import { DEVICE_KEY, getSettings } from './settings';
import { UnknownLearnerError, type Learner, type StoredEvent } from './types';

export async function listLearners(db: FoundationDb): Promise<Learner[]> {
  const rows = await db.learners.toArray();
  return rows.sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

export async function createLearner(db: FoundationDb, input: Omit<Learner, 'id' | 'createdAt'>): Promise<Learner> {
  const learner: Learner = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
  await db.transaction('rw', db.learners, db.events, async () => {
    await db.learners.add(learner);
    await appendInTx(db, [
      { learnerId: learner.id, courseId: learner.courseId, type: 'learner_created', at: learner.createdAt, payload: learner },
    ]);
  });
  return learner;
}

export async function updateLearner(db: FoundationDb, id: string, patch: Partial<Learner>): Promise<void> {
  const change = omitId(patch);
  await db.transaction('rw', db.learners, db.events, async () => {
    const current = await db.learners.get(id);
    if (!current) throw new UnknownLearnerError(id);
    const next: Learner = { ...current, ...change };
    await db.learners.put(next);
    await appendInTx(db, [
      { learnerId: id, courseId: next.courseId, type: 'learner_updated', at: Date.now(), payload: change },
    ]);
  });
}

/**
 * Inserts learners as given (ids and createdAt kept) and appends `events` in one transaction.
 * An id already stored, or repeated in `learners`, throws and nothing is written.
 */
export async function addLearners(db: FoundationDb, learners: Learner[], events: StoredEvent[]): Promise<void> {
  const ids = learners.map((l) => l.id);
  const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repeated !== undefined) throw new Error(`Learner id repeated: ${repeated}`);
  await db.transaction('rw', db.learners, db.events, async () => {
    const found = await db.learners.bulkGet(ids);
    const clash = ids.find((_, i) => found[i] !== undefined);
    if (clash !== undefined) throw new Error(`Learner id already exists: ${clash}`);
    await db.learners.bulkAdd(learners);
    if (events.length > 0) await appendInTx(db, events);
  });
}

/**
 * Removes the learner and its events, and clears the device's active learner when it
 * points at this one. Returns false when the learner did not exist (nothing changed).
 */
export async function deleteLearner(db: FoundationDb, id: string): Promise<boolean> {
  return db.transaction('rw', db.learners, db.events, db.settings, async () => {
    if ((await db.learners.get(id)) === undefined) return false;
    await db.events.where('learnerId').equals(id).delete();
    await db.learners.delete(id);
    const settings = await getSettings(db);
    if (settings.activeLearnerId === id) {
      await db.settings.put({ key: DEVICE_KEY, value: { ...settings, activeLearnerId: null } });
    }
    return true;
  });
}
