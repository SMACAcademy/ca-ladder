import type { StoredEvent } from '@/storage/types';
import { isMockLevel } from './practiceId';

/**
 * `events` (in log order) with any second hand-in of a mock paper left out. A mock's attempts are
 * written with its hand-in in one batch, so they count only when they come after the first
 * `mock_submitted` of their mock: a later `mock_submitted` of the same mock (two tabs handing it in at
 * once where the browser cannot lock), and the run of that mock's attempts and xp at that time
 * written straight after it, are dropped. A mock attempt with no hand-in before it is dropped too.
 * Everything that derives progress, stats, mistakes or readiness from the log reads it through this.
 * The attempt of a written answer comes later, after its `mock_marked`, and counts.
 * Returns `events` itself when there is nothing to drop.
 */
export function countedEvents<T extends StoredEvent>(events: readonly T[]): readonly T[] {
  if (!events.some((e) => e.type === 'mock_submitted')) {
    if (!events.some((e) => e.type === 'attempt' && isMockLevel((e as StoredEvent<'attempt'>).payload.levelId))) return events;
  }
  const handIns = new Map<string, number>();
  /** The repeated hand-in whose batch is being dropped. */
  let dropping: { mockId: string; at: number } | null = null;
  const kept: T[] = [];
  for (const e of events) {
    if (e.type === 'mock_submitted') {
      const { mockId } = (e as StoredEvent<'mock_submitted'>).payload;
      const seen = handIns.get(mockId) ?? 0;
      handIns.set(mockId, seen + 1);
      dropping = seen > 0 ? { mockId, at: e.at } : null;
      if (seen === 0) kept.push(e);
      continue;
    }
    if (e.type === 'attempt') {
      const { levelId, sessionId } = (e as StoredEvent<'attempt'>).payload;
      if (isMockLevel(levelId)) {
        if (dropping?.mockId === sessionId) continue;
        dropping = null;
        if ((handIns.get(sessionId) ?? 0) === 0) continue;
        kept.push(e);
        continue;
      }
    } else if (e.type === 'xp' && dropping && e.at === dropping.at) {
      continue;
    }
    dropping = null;
    kept.push(e);
  }
  return kept;
}
