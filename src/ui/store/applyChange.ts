import type { StoreChange, StoredEvent } from '@/storage';

/**
 * The learner's events after `change`: the same array when it adds nothing for this learner,
 * a new array with the learner's appended events on the end, or 'reload' when the log must be
 * re-read (a reset, or appended ids that are not exactly the next ones after the snapshot's last id:
 * a gap means events were written that this snapshot never saw, e.g. from another window).
 */
export function applyChange(events: StoredEvent[], change: StoreChange, learnerId: string): StoredEvent[] | 'reload' {
  if (change.kind === 'reset') return 'reload';
  const added = change.events.filter((e) => e.learnerId === learnerId);
  if (added.length === 0) return events;
  let last = events.at(-1)?.id ?? 0;
  for (const e of added) {
    if (e.id !== last + 1) return 'reload';
    last = e.id;
  }
  return [...events, ...added];
}
