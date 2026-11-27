import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FoundationDb } from '@/storage/db';
import { appendEvents, deleteEventsFor, eventsFor } from '@/storage/events';
import { addLearners, createLearner, deleteLearner, listLearners, updateLearner } from '@/storage/learners';
import { getSettings, setSettings } from '@/storage/settings';
import type { Learner, StoredEvent } from '@/storage/types';

let counter = 0;
async function freshDb() {
  const db = new FoundationDb(`tx-test-${Date.now()}-${counter++}`);
  await db.open();
  return db;
}

const input = { nickname: 'Asha', courseId: 'A' as const, dailyGoalXp: 50 as const, avatar: 1 };
const xp = (learnerId: string, at: number): StoredEvent<'xp'> => ({
  learnerId,
  courseId: 'A',
  type: 'xp',
  at,
  payload: { amount: 1, reason: 'answer' },
});

async function snapshot(db: FoundationDb) {
  return {
    learners: await db.learners.toArray(),
    events: await db.events.toArray(),
    settings: await db.settings.toArray(),
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

// The step after the first write is forced to fail; the first write must be rolled back.
describe('Dexie compound writes are single transactions', () => {
  it('createLearner rolls the learner row back when the event write fails', async () => {
    const db = await freshDb();
    vi.spyOn(db.events, 'bulkAdd').mockRejectedValue(new Error('disk full'));
    await expect(createLearner(db, input)).rejects.toThrow('disk full');
    expect(await snapshot(db)).toEqual({ learners: [], events: [], settings: [] });
  });

  it('updateLearner rolls the row change back when the event write fails', async () => {
    const db = await freshDb();
    const learner = await createLearner(db, input);
    const before = await snapshot(db);
    vi.spyOn(db.events, 'bulkAdd').mockRejectedValue(new Error('disk full'));
    await expect(updateLearner(db, learner.id, { nickname: 'Changed' })).rejects.toThrow('disk full');
    expect(await snapshot(db)).toEqual(before);
  });

  it('deleteLearner restores events and settings when the learner row delete fails', async () => {
    const db = await freshDb();
    const learner = await createLearner(db, input);
    await appendEvents(db, [xp(learner.id, 1)]);
    await setSettings(db, { activeLearnerId: learner.id });
    const before = await snapshot(db);
    vi.spyOn(db.learners, 'delete').mockRejectedValue(new Error('disk full'));
    await expect(deleteLearner(db, learner.id)).rejects.toThrow('disk full');
    expect(await snapshot(db)).toEqual(before);
    expect(await eventsFor(db, learner.id)).toHaveLength(2);
  });

  it('deleteLearner removes the learner, its events and the active-learner pointer together', async () => {
    const db = await freshDb();
    const learner = await createLearner(db, input);
    await appendEvents(db, [xp(learner.id, 1)]);
    await setSettings(db, { activeLearnerId: learner.id });
    expect(await deleteLearner(db, learner.id)).toBe(true);
    expect(await listLearners(db)).toEqual([]);
    expect(await db.events.count()).toBe(0);
    expect((await getSettings(db)).activeLearnerId).toBeNull();
  });

  it('addLearners rolls the new learner rows back when the event write fails', async () => {
    const db = await freshDb();
    const learner = await createLearner(db, input);
    const before = await snapshot(db);
    const other: Learner = { id: 'other', nickname: 'Other', courseId: 'L', createdAt: 5, dailyGoalXp: 20, avatar: 1 };
    vi.spyOn(db.events, 'bulkAdd').mockRejectedValue(new Error('disk full'));
    await expect(addLearners(db, [other], [xp(learner.id, 1)])).rejects.toThrow('disk full');
    expect(await snapshot(db)).toEqual(before);
  });

  it('deleteEventsFor removes nothing when the learner check passes but the delete fails', async () => {
    const db = await freshDb();
    const learner = await createLearner(db, input);
    await appendEvents(db, [xp(learner.id, 1), xp(learner.id, 2)]);
    const before = await snapshot(db);
    vi.spyOn(db.Collection.prototype, 'delete').mockRejectedValue(new Error('disk full'));
    await expect(deleteEventsFor(db, learner.id, ['learner_created'])).rejects.toThrow('disk full');
    expect(await snapshot(db)).toEqual(before);
  });
});
