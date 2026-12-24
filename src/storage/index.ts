import { FoundationDb } from './db';
import { assertValidDump } from './dump';
import { appendEvents, deleteEventsFor, eventsFor, withIds } from './events';
import { addLearners, createLearner, deleteLearner, listLearners, updateLearner } from './learners';
import { createMemoryStore } from './memory';
import { createNotifier } from './notifier';
import { DEVICE_KEY, getSettings, mergeSettings, setSettings } from './settings';
import type { Store } from './types';

export { DEFAULT_SETTINGS } from './settings';
export { UnknownLearnerError } from './types';
export type {
  DeviceSettings,
  EventPayload,
  EventType,
  Learner,
  MissTag,
  MockAnswerPayload,
  MockMarkedPayload,
  MockStartedPayload,
  MockSubmittedPayload,
  Skin,
  Store,
  StoreChange,
  StoreDump,
  StoredEvent,
  WrittenPaper,
} from './types';

export interface OpenStoreOptions {
  /** IndexedDB database name. Tests pass a unique name per test. */
  dbName?: string;
  /** Skip IndexedDB and return the in-memory store (test switch). */
  forceMemory?: boolean;
}

const DEFAULT_DB_NAME = 'foundation-ladder';

function createDexieStore(db: FoundationDb): Store {
  const notifier = createNotifier();
  /** Runs a write, then tells listeners once it has committed. */
  async function write<T>(run: () => Promise<T>): Promise<T> {
    const result = await run();
    notifier.notify({ kind: 'reset' });
    return result;
  }

  return {
    persistent: true,
    appendEvents: async (events) => {
      if (events.length === 0) return;
      const stored = await appendEvents(db, events);
      notifier.notify({ kind: 'appended', events: stored });
    },
    eventsFor: (learnerId, opts) => eventsFor(db, learnerId, opts),
    listLearners: () => listLearners(db),
    createLearner: (input) => write(() => createLearner(db, input)),
    updateLearner: (id, patch) => write(() => updateLearner(db, id, patch)),
    deleteLearner: async (id) => {
      const existed = await deleteLearner(db, id);
      if (existed) notifier.notify({ kind: 'reset' });
    },
    deleteEventsFor: async (learnerId, keepTypes) => {
      const removed = await deleteEventsFor(db, learnerId, keepTypes);
      if (removed > 0) notifier.notify({ kind: 'reset' });
      return removed;
    },
    addLearners: async (learners, events = []) => {
      if (learners.length === 0 && events.length === 0) return;
      await write(() => addLearners(db, learners, events));
    },
    getSettings: () => getSettings(db),
    setSettings: (patch) => write(() => setSettings(db, patch)),
    dump: () =>
      db.transaction('r', db.learners, db.events, db.settings, async () => ({
        learners: await listLearners(db),
        events: await db.events.orderBy('id').toArray(),
        settings: await getSettings(db),
      })),
    replaceAll: (d) =>
      write(async () => {
        assertValidDump(d);
        await db.transaction('rw', db.learners, db.events, db.settings, async () => {
          await Promise.all([db.learners.clear(), db.events.clear(), db.settings.clear()]);
          await db.learners.bulkAdd(d.learners);
          await db.events.bulkAdd(withIds(d.events));
          await db.settings.put({ key: DEVICE_KEY, value: mergeSettings(d.settings) });
        });
      }),
    subscribe: notifier.subscribe,
  };
}

/** Best effort: ask the browser not to evict our data. Never blocks or fails the open. */
function requestPersistence(): void {
  try {
    if (typeof navigator === 'undefined') return;
    const result = navigator.storage?.persist?.();
    void Promise.resolve(result).catch(() => undefined);
  } catch {
    // Not available here; the data is simply best-effort persistent.
  }
}

/**
 * Opens the Dexie store. If IndexedDB is missing, blocked or fails (private mode,
 * quota, security errors), returns the memory store with `persistent: false`.
 */
export async function openStore(opts: OpenStoreOptions = {}): Promise<Store> {
  if (opts.forceMemory) return createMemoryStore();
  let db: FoundationDb | undefined;
  try {
    if (typeof indexedDB === 'undefined') throw new Error('indexedDB is not available');
    db = new FoundationDb(opts.dbName ?? DEFAULT_DB_NAME);
    await db.open();
  } catch (error) {
    try {
      db?.close();
    } catch {
      // Already unusable.
    }
    console.warn('Progress cannot be saved on this device; using memory only.', error);
    return createMemoryStore();
  }
  requestPersistence();
  return createDexieStore(db);
}
