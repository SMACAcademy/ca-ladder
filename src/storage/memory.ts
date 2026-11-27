import type { CourseId } from '@/content/types';
import { assertValidDump } from './dump';
import { omitId, withIds } from './events';
import { createNotifier } from './notifier';
import { DEFAULT_SETTINGS, mergeSettings } from './settings';
import {
  UnknownLearnerError,
  type DeviceSettings,
  type Learner,
  type Store,
  type StoreDump,
  type StoredEvent,
} from './types';

const copy = <T>(value: T): T => structuredClone(value);

const byAge = (a: Learner, b: Learner) => a.createdAt - b.createdAt || a.id.localeCompare(b.id);

type LoggedEvent = StoredEvent & { id: number };

/**
 * In-memory store with the same behaviour as the Dexie store. Every write first builds
 * the complete new state (anything that can throw happens here) and only then commits it,
 * so a failure leaves the store untouched. Used when IndexedDB is unavailable (data then
 * lasts only for the tab) and for the test switch.
 */
export function createMemoryStore(): Store {
  let learners: Learner[] = [];
  let events: LoggedEvent[] = [];
  let settings: DeviceSettings = { ...DEFAULT_SETTINGS };
  let nextId = 1;
  const notifier = createNotifier();

  /** Validates against `known` and returns the new log entries; changes no state. */
  function prepareAppend(batch: StoredEvent[], known: Learner[]): LoggedEvent[] {
    for (const e of batch) {
      if (!known.some((l) => l.id === e.learnerId)) throw new UnknownLearnerError(e.learnerId);
    }
    return batch.map((e, i) => ({ ...omitId(copy(e)), id: nextId + i }));
  }

  return {
    persistent: false,

    async appendEvents(batch) {
      if (batch.length === 0) return;
      const added = prepareAppend(batch, learners);
      events = [...events, ...added];
      nextId += added.length;
      notifier.notify({ kind: 'appended', events: copy(added) });
    },

    async eventsFor(learnerId: string, opts: { courseId?: CourseId; since?: number } = {}) {
      const { courseId, since } = opts;
      return copy(
        events.filter(
          (e) =>
            e.learnerId === learnerId &&
            (courseId === undefined || e.courseId === courseId) &&
            (since === undefined || e.at >= since),
        ),
      );
    },

    async listLearners() {
      return copy([...learners].sort(byAge));
    },

    async createLearner(input) {
      const learner: Learner = { ...copy(input), id: crypto.randomUUID(), createdAt: Date.now() };
      if (learners.some((l) => l.id === learner.id)) throw new Error(`Learner id already exists: ${learner.id}`);
      const nextLearners = [...learners, learner];
      const added = prepareAppend(
        [{ learnerId: learner.id, courseId: learner.courseId, type: 'learner_created', at: learner.createdAt, payload: learner }],
        nextLearners,
      );
      learners = nextLearners;
      events = [...events, ...added];
      nextId += added.length;
      notifier.notify({ kind: 'reset' });
      return copy(learner);
    },

    async updateLearner(id, patch) {
      const index = learners.findIndex((l) => l.id === id);
      const current = learners[index];
      if (!current) throw new UnknownLearnerError(id);
      const change = omitId(copy(patch));
      const next: Learner = { ...current, ...change };
      const nextLearners = learners.map((l, i) => (i === index ? next : l));
      const added = prepareAppend(
        [{ learnerId: id, courseId: next.courseId, type: 'learner_updated', at: Date.now(), payload: change }],
        nextLearners,
      );
      learners = nextLearners;
      events = [...events, ...added];
      nextId += added.length;
      notifier.notify({ kind: 'reset' });
    },

    async deleteLearner(id) {
      if (!learners.some((l) => l.id === id)) return;
      learners = learners.filter((l) => l.id !== id);
      events = events.filter((e) => e.learnerId !== id);
      if (settings.activeLearnerId === id) settings = { ...settings, activeLearnerId: null };
      notifier.notify({ kind: 'reset' });
    },

    async deleteEventsFor(learnerId, keepTypes) {
      if (!learners.some((l) => l.id === learnerId)) throw new UnknownLearnerError(learnerId);
      const keep = new Set(keepTypes);
      const nextEvents = events.filter((e) => e.learnerId !== learnerId || keep.has(e.type));
      const removed = events.length - nextEvents.length;
      if (removed === 0) return 0;
      events = nextEvents;
      notifier.notify({ kind: 'reset' });
      return removed;
    },

    async addLearners(incoming, batch = []) {
      if (incoming.length === 0 && batch.length === 0) return;
      const added = copy(incoming);
      const ids = new Set(learners.map((l) => l.id));
      for (const l of added) {
        if (ids.has(l.id)) throw new Error(`Learner id already exists or is repeated: ${l.id}`);
        ids.add(l.id);
      }
      const nextLearners = [...learners, ...added];
      const logged = prepareAppend(batch, nextLearners);
      learners = nextLearners;
      events = [...events, ...logged];
      nextId += logged.length;
      notifier.notify({ kind: 'reset' });
    },

    async getSettings() {
      return { ...settings };
    },

    async setSettings(patch) {
      settings = mergeSettings({ ...settings, ...patch });
      notifier.notify({ kind: 'reset' });
      return { ...settings };
    },

    async dump() {
      return copy({ learners: [...learners].sort(byAge), events, settings });
    },

    async replaceAll(d: StoreDump) {
      assertValidDump(d);
      const incoming = copy(d);
      const nextEvents = withIds(incoming.events);
      const nextSettings = mergeSettings(incoming.settings);
      learners = incoming.learners;
      events = nextEvents;
      nextId = nextEvents.reduce((max, e) => Math.max(max, e.id), 0) + 1;
      settings = nextSettings;
      notifier.notify({ kind: 'reset' });
    },

    subscribe: notifier.subscribe,
  };
}
