import type { StoreDump } from './types';

/**
 * Shape and uniqueness checks shared by both stores, run before anything is replaced.
 * Throws a plain Error; the store is left untouched.
 */
export function assertValidDump(d: StoreDump): void {
  if (!d || !Array.isArray(d.learners) || !Array.isArray(d.events)) {
    throw new Error('Invalid backup: learners and events must be lists');
  }
  const learnerIds = new Set<string>();
  for (const l of d.learners) {
    if (!l || typeof l.id !== 'string') throw new Error('Invalid backup: a learner has no id');
    if (learnerIds.has(l.id)) throw new Error(`Invalid backup: duplicate learner id ${l.id}`);
    learnerIds.add(l.id);
  }
  const eventIds = new Set<number>();
  for (const e of d.events) {
    if (!e) throw new Error('Invalid backup: an event is empty');
    if (e.id === undefined) continue;
    if (eventIds.has(e.id)) throw new Error(`Invalid backup: duplicate event id ${e.id}`);
    eventIds.add(e.id);
  }
}
