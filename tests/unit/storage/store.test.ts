import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CourseId } from '@/content/types';
import { DEFAULT_SETTINGS, openStore } from '@/storage';
import {
  UnknownLearnerError,
  type Learner,
  type Store,
  type StoreChange,
  type StoreDump,
  type StoredEvent,
} from '@/storage/types';

let counter = 0;
const uniqueName = () => `test-db-${Date.now()}-${counter++}`;

const newLearner = (over: Partial<Omit<Learner, 'id' | 'createdAt'>> = {}) => ({
  nickname: 'Asha',
  courseId: 'A' as CourseId,
  dailyGoalXp: 50 as const,
  avatar: 3,
  ...over,
});

function xp(learnerId: string, at: number, courseId: CourseId = 'A', amount = 10): StoredEvent<'xp'> {
  return { learnerId, courseId, type: 'xp', at, payload: { amount, reason: 'answer' } };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const factories: { name: string; persistent: boolean; open: () => Promise<Store> }[] = [
  { name: 'dexie store', persistent: true, open: () => openStore({ dbName: uniqueName() }) },
  { name: 'memory store', persistent: false, open: () => openStore({ forceMemory: true }) },
];

describe.each(factories)('$name', ({ persistent, open }) => {
  it('reports whether it is persistent', async () => {
    expect((await open()).persistent).toBe(persistent);
  });

  it('appendEvents writes all or nothing', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    const before = await store.eventsFor(a.id);
    await expect(
      store.appendEvents([xp(a.id, 1), xp('no-such-learner', 2), xp(a.id, 3)]),
    ).rejects.toBeInstanceOf(UnknownLearnerError);
    expect(await store.eventsFor(a.id)).toEqual(before);
    expect(await store.eventsFor('no-such-learner')).toEqual([]);
  });

  it('appendEvents rolls back when a later event cannot be stored', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    const before = await store.eventsFor(a.id);
    const unstorable = { ...xp(a.id, 2), payload: { amount: 1, reason: () => 'answer' } } as unknown as StoredEvent;
    await expect(store.appendEvents([xp(a.id, 1), unstorable])).rejects.toBeDefined();
    expect(await store.eventsFor(a.id)).toEqual(before);
  });

  it('appendEvents with no events is a no-op that does not notify', async () => {
    const store = await open();
    const listener = vi.fn();
    store.subscribe(listener);
    await store.appendEvents([]);
    expect(listener).not.toHaveBeenCalled();
  });

  it('appendEvents assigns ids in insertion order and ignores a supplied id', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([{ ...xp(a.id, 5), id: 999 }, xp(a.id, 4)]);
    const events = await store.eventsFor(a.id);
    const ids = events.map((e) => e.id as number);
    expect(ids.every((id) => typeof id === 'number')).toBe(true);
    expect(ids).toEqual([...ids].sort((x, y) => x - y));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(999);
    expect(events.map((e) => e.at)).toEqual([a.createdAt, 5, 4]);
  });

  it('eventsFor filters by course and since', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner({ courseId: 'A' }));
    const b = await store.createLearner(newLearner({ nickname: 'Ravi', courseId: 'L' }));
    await store.appendEvents([
      xp(a.id, 100, 'A'),
      xp(a.id, 200, 'L'),
      xp(a.id, 300, 'A'),
      xp(b.id, 150, 'L'),
    ]);
    const onlyA = await store.eventsFor(a.id, { courseId: 'A' });
    expect(onlyA.filter((e) => e.type === 'xp').map((e) => e.at)).toEqual([100, 300]);
    expect(onlyA.every((e) => e.courseId === 'A')).toBe(true);

    const since = await store.eventsFor(a.id, { since: 200 });
    expect(since.filter((e) => e.type === 'xp').map((e) => e.at)).toEqual([200, 300]);
    expect(since.every((e) => e.at >= 200)).toBe(true);

    const both = await store.eventsFor(a.id, { courseId: 'A', since: 300 });
    expect(both.filter((e) => e.type === 'xp').map((e) => e.at)).toEqual([300]);

    const forB = await store.eventsFor(b.id);
    expect(forB.every((e) => e.learnerId === b.id)).toBe(true);
  });

  it('eventsFor returns events in insertion order even when timestamps are out of order', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 30)]);
    await store.appendEvents([xp(a.id, 10), xp(a.id, 20)]);
    const events = await store.eventsFor(a.id);
    expect(events.slice(1).map((e) => e.at)).toEqual([30, 10, 20]);
  });

  it('deleteLearner removes its events and leaves other learners alone', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    const b = await store.createLearner(newLearner({ nickname: 'Ravi' }));
    await store.appendEvents([xp(a.id, 1), xp(b.id, 2)]);
    await store.deleteLearner(a.id);
    expect((await store.listLearners()).map((l) => l.id)).toEqual([b.id]);
    expect(await store.eventsFor(a.id)).toEqual([]);
    expect((await store.eventsFor(b.id)).map((e) => e.type)).toEqual(['learner_created', 'xp']);
    expect((await store.dump()).events.every((e) => e.learnerId === b.id)).toBe(true);
  });

  it('deleteLearner of an unknown learner changes nothing and does not notify', async () => {
    const store = await open();
    const listener = vi.fn();
    store.subscribe(listener);
    await store.deleteLearner('nobody');
    expect(listener).not.toHaveBeenCalled();
  });

  it('deleteEventsFor removes only that learner\'s events outside keepTypes and keeps every other id', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    const b = await store.createLearner(newLearner({ nickname: 'Ravi' }));
    await store.appendEvents([xp(a.id, 1), xp(b.id, 2), xp(a.id, 3)]);
    await store.updateLearner(a.id, { avatar: 5 });
    await store.setSettings({ activeLearnerId: a.id, theme: 'dark' });
    const before = await store.dump();

    const removed = await store.deleteEventsFor(a.id, ['learner_created']);

    expect(removed).toBe(3);
    const after = await store.dump();
    const kept = before.events.filter((e) => e.learnerId !== a.id || e.type === 'learner_created');
    // Nothing is rewritten: the remaining events keep their ids and content.
    expect(after.events).toEqual(kept);
    expect(after.learners).toEqual(before.learners);
    expect(after.settings).toEqual(before.settings);
  });

  it('deleteEventsFor notifies once after commit, and not when nothing was removed', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 1), xp(a.id, 2)]);
    const seen: string[][] = [];
    store.subscribe(() => {
      // Notified after commit: the removal is already visible.
      void store.eventsFor(a.id).then((events) => seen.push(events.map((e) => e.type)));
    });
    expect(await store.deleteEventsFor(a.id, ['learner_created'])).toBe(2);
    expect(await store.deleteEventsFor(a.id, ['learner_created'])).toBe(0);
    await new Promise((r) => setTimeout(r, 20));
    expect(seen).toEqual([['learner_created']]);
  });

  it('deleteEventsFor of an unknown learner throws, removes nothing and does not notify', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 1)]);
    const before = await store.dump();
    const listener = vi.fn();
    store.subscribe(listener);
    await expect(store.deleteEventsFor('nobody', [])).rejects.toBeInstanceOf(UnknownLearnerError);
    expect(await store.dump()).toEqual(before);
    expect(listener).not.toHaveBeenCalled();
  });

  it('deleteEventsFor with no kept types removes every event of the learner, row stays', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 1)]);
    expect(await store.deleteEventsFor(a.id, [])).toBe(2);
    expect(await store.eventsFor(a.id)).toEqual([]);
    expect((await store.listLearners()).map((l) => l.id)).toEqual([a.id]);
  });

  it('addLearners keeps the given ids and data, appends the events and leaves existing rows and ids alone', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 1)]);
    await store.setSettings({ activeLearnerId: a.id, theme: 'dark' });
    const before = await store.dump();
    const listener = vi.fn();
    store.subscribe(listener);

    const other: Learner = { id: 'other', nickname: 'Other', courseId: 'L', createdAt: 5, dailyGoalXp: 20, avatar: 1 };
    await store.addLearners([other], [
      { learnerId: 'other', courseId: 'L', type: 'learner_created', at: 5, payload: other },
      { ...xp('other', 6, 'L'), id: 1 },
      xp(a.id, 7),
    ]);

    expect(listener).toHaveBeenCalledTimes(1);
    const after = await store.dump();
    expect(after.learners).toEqual([other, ...before.learners]);
    expect(after.settings).toEqual(before.settings);
    expect(after.events.slice(0, before.events.length)).toEqual(before.events);
    const added = after.events.slice(before.events.length);
    expect(added.map((e) => [e.learnerId, e.type])).toEqual([
      ['other', 'learner_created'],
      ['other', 'xp'],
      [a.id, 'xp'],
    ]);
    // New events get fresh ids from the log; a supplied id is ignored.
    const ids = after.events.map((e) => e.id as number);
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.min(...added.map((e) => e.id as number))).toBeGreaterThan(Math.max(...before.events.map((e) => e.id as number)));
  });

  it('addLearners with nothing to write is a no-op that does not notify', async () => {
    const store = await open();
    const listener = vi.fn();
    store.subscribe(listener);
    await store.addLearners([], []);
    await store.addLearners([]);
    expect(listener).not.toHaveBeenCalled();
  });

  it('createLearner writes learner and learner_created event atomically', async () => {
    const store = await open();
    const listener = vi.fn();
    store.subscribe(listener);
    const learner = await store.createLearner(newLearner());
    expect(learner.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(learner.createdAt).toBeGreaterThan(0);
    expect(learner).toMatchObject(newLearner());
    expect(await store.listLearners()).toEqual([learner]);
    const events = await store.eventsFor(learner.id);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      learnerId: learner.id,
      courseId: 'A',
      type: 'learner_created',
      at: learner.createdAt,
      payload: learner,
    });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('listLearners returns the oldest learner first', async () => {
    const store = await open();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(2000);
    const later = await store.createLearner(newLearner({ nickname: 'Later' }));
    vi.setSystemTime(1000);
    const earlier = await store.createLearner(newLearner({ nickname: 'Earlier' }));
    expect((await store.listLearners()).map((l) => l.id)).toEqual([earlier.id, later.id]);
  });

  it('updateLearner changes the row and logs a learner_updated event', async () => {
    const store = await open();
    const learner = await store.createLearner(newLearner());
    await store.updateLearner(learner.id, { nickname: 'Asha K', courseId: 'L', id: 'ignored' });
    const [row] = await store.listLearners();
    expect(row).toEqual({ ...learner, nickname: 'Asha K', courseId: 'L' });
    const events = await store.eventsFor(learner.id);
    expect(events.map((e) => e.type)).toEqual(['learner_created', 'learner_updated']);
    expect(events[1]).toMatchObject({ courseId: 'L', payload: { nickname: 'Asha K', courseId: 'L' } });
    expect(events[1]?.payload).not.toHaveProperty('id');
  });

  it('updateLearner of an unknown learner throws and writes nothing', async () => {
    const store = await open();
    const listener = vi.fn();
    store.subscribe(listener);
    await expect(store.updateLearner('nobody', { nickname: 'X' })).rejects.toBeInstanceOf(UnknownLearnerError);
    expect((await store.dump()).events).toEqual([]);
    expect(listener).not.toHaveBeenCalled();
  });

  it('settings default, persist patch and merge', async () => {
    const store = await open();
    expect(await store.getSettings()).toEqual(DEFAULT_SETTINGS);
    const first = await store.setSettings({ theme: 'dark', sound: true });
    expect(first).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark', sound: true });
    const second = await store.setSettings({ unlockAll: true });
    expect(second).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark', sound: true, unlockAll: true });
    expect(await store.getSettings()).toEqual(second);
  });

  it('dump and replaceAll round trip', async () => {
    const source = await open();
    const a = await source.createLearner(newLearner());
    const b = await source.createLearner(newLearner({ nickname: 'Ravi', courseId: 'Q' }));
    await source.appendEvents([xp(a.id, 5), xp(b.id, 6, 'Q')]);
    await source.setSettings({ theme: 'light', activeLearnerId: a.id });
    const snapshot = await source.dump();
    expect(snapshot.learners).toHaveLength(2);
    expect(snapshot.events).toHaveLength(4);
    expect(snapshot.settings.theme).toBe('light');
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);

    const target = await open();
    const stale = await target.createLearner(newLearner({ nickname: 'Stale' }));
    await target.setSettings({ sound: true });
    await target.replaceAll(snapshot);
    expect(await target.dump()).toEqual(snapshot);
    expect(await target.eventsFor(stale.id)).toEqual([]);

    await target.appendEvents([xp(a.id, 7)]);
    const maxBefore = Math.max(...snapshot.events.map((e) => e.id as number));
    const last = (await target.eventsFor(a.id)).at(-1);
    expect(last?.id).toBeGreaterThan(maxBefore);
  });

  it('dump returns copies that cannot change the store', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 5)]);
    const snapshot = await store.dump();
    snapshot.learners[0]!.nickname = 'Changed';
    snapshot.events.length = 0;
    snapshot.settings.theme = 'dark';
    const again = await store.dump();
    expect(again.learners[0]?.nickname).toBe('Asha');
    expect(again.events).toHaveLength(2);
    expect(again.settings.theme).toBe('system');
  });

  describe('failed compound writes leave the store untouched and silent', () => {
    async function seeded() {
      const store = await open();
      const a = await store.createLearner(newLearner());
      await store.appendEvents([xp(a.id, 5)]);
      await store.setSettings({ activeLearnerId: a.id, theme: 'dark' });
      const before = await store.dump();
      const listener = vi.fn();
      store.subscribe(listener);
      return { store, a, before, listener };
    }

    it('replaceAll with duplicate learner ids', async () => {
      const { store, before, listener } = await seeded();
      const other = { ...before.learners[0]!, nickname: 'Dup' };
      await expect(
        store.replaceAll({ ...before, learners: [...before.learners, other], events: [] }),
      ).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('replaceAll with duplicate event ids', async () => {
      const { store, before, listener } = await seeded();
      const id = before.learners[0]!.id;
      const events = [{ ...xp(id, 1), id: 7 }, { ...xp(id, 2), id: 7 }];
      await expect(store.replaceAll({ ...before, events })).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('replaceAll with missing lists', async () => {
      const { store, before, listener } = await seeded();
      await expect(store.replaceAll({ settings: before.settings } as unknown as StoreDump)).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('replaceAll with an event that cannot be stored', async () => {
      const { store, before, listener } = await seeded();
      const id = before.learners[0]!.id;
      const bad = { ...xp(id, 2), payload: { amount: 1, reason: () => 'answer' } } as unknown as StoredEvent;
      await expect(store.replaceAll({ ...before, events: [xp(id, 1), bad] })).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('createLearner whose id collides with an existing learner', async () => {
      const { store, a, before, listener } = await seeded();
      vi.spyOn(crypto, 'randomUUID').mockReturnValue(a.id as `${string}-${string}-${string}-${string}-${string}`);
      await expect(store.createLearner(newLearner({ nickname: 'Clash' }))).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('addLearners with an id already on the device', async () => {
      const { store, a, before, listener } = await seeded();
      const clash: Learner = { ...before.learners[0]!, nickname: 'Clash' };
      const fresh: Learner = { id: 'fresh', nickname: 'Fresh', courseId: 'A', createdAt: 9, dailyGoalXp: 50, avatar: 0 };
      await expect(store.addLearners([fresh, clash], [xp(a.id, 9)])).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('addLearners with an id repeated in the list', async () => {
      const { store, before, listener } = await seeded();
      const fresh: Learner = { id: 'fresh', nickname: 'Fresh', courseId: 'A', createdAt: 9, dailyGoalXp: 50, avatar: 0 };
      await expect(store.addLearners([fresh, { ...fresh, nickname: 'Twin' }])).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('addLearners whose event names an unknown learner keeps the new rows out too', async () => {
      const { store, before, listener } = await seeded();
      const fresh: Learner = { id: 'fresh', nickname: 'Fresh', courseId: 'A', createdAt: 9, dailyGoalXp: 50, avatar: 0 };
      await expect(store.addLearners([fresh], [xp('fresh', 9), xp('nobody', 10)])).rejects.toBeInstanceOf(
        UnknownLearnerError,
      );
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('addLearners whose event cannot be stored keeps the new rows out too', async () => {
      const { store, before, listener } = await seeded();
      const fresh: Learner = { id: 'fresh', nickname: 'Fresh', courseId: 'A', createdAt: 9, dailyGoalXp: 50, avatar: 0 };
      const bad = { ...xp('fresh', 2), payload: { amount: 1, reason: () => 'answer' } } as unknown as StoredEvent;
      await expect(store.addLearners([fresh], [xp('fresh', 1), bad])).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });

    it('updateLearner with a value that cannot be stored', async () => {
      const { store, a, before, listener } = await seeded();
      const patch = { nickname: (() => 'x') as unknown as string };
      await expect(store.updateLearner(a.id, patch)).rejects.toThrow();
      expect(await store.dump()).toEqual(before);
      expect(listener).not.toHaveBeenCalled();
    });
  });

  it('deleteLearner clears the active learner only when it was the deleted one', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    const b = await store.createLearner(newLearner({ nickname: 'Ravi' }));
    await store.setSettings({ activeLearnerId: a.id, theme: 'dark' });
    await store.deleteLearner(b.id);
    expect((await store.getSettings()).activeLearnerId).toBe(a.id);
    await store.deleteLearner(a.id);
    expect(await store.getSettings()).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark', activeLearnerId: null });
  });

  it('dump lists learners oldest first', async () => {
    const store = await open();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(2000);
    const later = await store.createLearner(newLearner({ nickname: 'Later' }));
    vi.setSystemTime(1000);
    const earlier = await store.createLearner(newLearner({ nickname: 'Earlier' }));
    expect((await store.dump()).learners.map((l) => l.id)).toEqual([earlier.id, later.id]);
  });

  it('subscribe notifies after commit and stops after unsubscribe', async () => {
    const store = await open();
    const seen: number[] = [];
    const unsubscribe = store.subscribe(() => {
      // Notified after commit: the write is already visible.
      void store.listLearners().then((l) => seen.push(l.length));
    });
    const a = await store.createLearner(newLearner());
    await store.appendEvents([xp(a.id, 1)]);
    await store.updateLearner(a.id, { avatar: 4 });
    await store.setSettings({ sound: true });
    await store.replaceAll(await store.dump());
    await store.deleteLearner(a.id);
    await new Promise((r) => setTimeout(r, 20));
    expect(seen).toHaveLength(6);
    expect(seen[0]).toBe(1);
    expect(seen.at(-1)).toBe(0);

    unsubscribe();
    unsubscribe();
    await store.createLearner(newLearner());
    await new Promise((r) => setTimeout(r, 20));
    expect(seen).toHaveLength(6);
  });

  it('appended change carries ids in commit order', async () => {
    const store = await open();
    const a = await store.createLearner(newLearner());
    const b = await store.createLearner(newLearner({ nickname: 'Ravi' }));
    const changes: StoreChange[] = [];
    store.subscribe((c) => changes.push(c));
    await store.appendEvents([xp(a.id, 1), xp(b.id, 2), xp(a.id, 3)]);
    await store.appendEvents([xp(a.id, 4)]);
    expect(changes).toHaveLength(2);
    const [first, second] = changes;
    if (first?.kind !== 'appended' || second?.kind !== 'appended') throw new Error('expected appended changes');
    expect(first.events.map((e) => e.at)).toEqual([1, 2, 3]);
    expect(second.events.map((e) => e.at)).toEqual([4]);
    const all = [...first.events, ...second.events];
    const ids = all.map((e) => e.id ?? 0);
    expect(ids.every((id) => id > 0)).toBe(true);
    expect([...ids].sort((x, y) => x - y)).toEqual(ids);
    // Exactly what the log now holds for the learner.
    const logged = (await store.eventsFor(a.id)).filter((e) => e.type === 'xp');
    expect(all.filter((e) => e.learnerId === a.id)).toEqual(logged);
  });

  it('every write other than appendEvents notifies a reset', async () => {
    const store = await open();
    const changes: StoreChange[] = [];
    store.subscribe((c) => changes.push(c));
    const a = await store.createLearner(newLearner());
    await store.updateLearner(a.id, { avatar: 4 });
    await store.setSettings({ sound: true });
    await store.addLearners([{ ...a, id: 'other', nickname: 'Other' }], [xp('other', 9)]);
    await store.deleteEventsFor(a.id, []);
    await store.replaceAll(await store.dump());
    await store.deleteLearner('other');
    expect(changes).toEqual(Array.from({ length: 7 }, () => ({ kind: 'reset' })));
  });

  it('a throwing listener does not break other listeners or the write', async () => {
    const store = await open();
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const good = vi.fn();
    store.subscribe(() => {
      throw new Error('boom');
    });
    store.subscribe(good);
    const learner = await store.createLearner(newLearner());
    expect(good).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalled();
    expect(await store.listLearners()).toEqual([learner]);
  });

  it('a failed write does not notify', async () => {
    const store = await open();
    const listener = vi.fn();
    store.subscribe(listener);
    await expect(store.appendEvents([xp('nobody', 1)])).rejects.toBeInstanceOf(UnknownLearnerError);
    expect(listener).not.toHaveBeenCalled();
  });
});

describe('openStore', () => {
  it('keeps data across reopening the same database', async () => {
    const dbName = uniqueName();
    const first = await openStore({ dbName });
    const learner = await first.createLearner(newLearner());
    await first.setSettings({ theme: 'dark' });
    const second = await openStore({ dbName });
    expect(second.persistent).toBe(true);
    expect(await second.listLearners()).toEqual([learner]);
    expect((await second.getSettings()).theme).toBe('dark');
  });

  it('keeps a cleared exam sitting cleared after reopening', async () => {
    const dbName = uniqueName();
    const first = await openStore({ dbName });
    const learner = await first.createLearner(newLearner());
    await first.updateLearner(learner.id, { examSitting: 'jan-2027' });
    const set = await openStore({ dbName });
    expect((await set.listLearners())[0]?.examSitting).toBe('jan-2027');
    await set.updateLearner(learner.id, { examSitting: undefined });
    const cleared = await openStore({ dbName });
    expect((await cleared.listLearners())[0]?.examSitting).toBeUndefined();
  });

  it('falls back to memory store when indexedDB open fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    const store = await openStore({ dbName: uniqueName() });
    expect(store.persistent).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    const learner = await store.createLearner(newLearner());
    await store.appendEvents([xp(learner.id, 1)]);
    expect(await store.eventsFor(learner.id)).toHaveLength(2);
    await store.setSettings({ sound: true });
    expect((await store.getSettings()).sound).toBe(true);
  });

  it('falls back to memory store when indexedDB does not exist', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('indexedDB', undefined);
    const store = await openStore({ dbName: uniqueName() });
    expect(store.persistent).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(await store.listLearners()).toEqual([]);
  });

  it('forceMemory never touches indexedDB', async () => {
    const open = vi.spyOn(indexedDB, 'open');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const store = await openStore({ forceMemory: true });
    expect(store.persistent).toBe(false);
    expect(open).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('asks the browser for persistent storage after a successful open and ignores a failure', async () => {
    const persist = vi.fn().mockRejectedValue(new Error('no'));
    vi.stubGlobal('navigator', { storage: { persist } });
    const store = await openStore({ dbName: uniqueName() });
    expect(store.persistent).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('does not ask for persistent storage when falling back to memory', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    vi.stubGlobal('navigator', { storage: { persist } });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new Error('blocked');
    });
    await openStore({ dbName: uniqueName() });
    expect(persist).not.toHaveBeenCalled();
  });
});
