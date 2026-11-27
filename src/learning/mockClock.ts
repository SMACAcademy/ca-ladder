import type { StoredEvent } from '@/storage/types';

/**
 * The time a mock paper is timed by. Setting the device clock back must not give a paper more time,
 * so it never goes back: it is the latest of the device clock, the latest time in the log passed,
 * and the latest time it has given before carried forward by the monotonic clock (which a change
 * to the device clock does not move).
 */
export interface MockClock {
  now(events?: readonly StoredEvent[]): number;
}

const monotonic = () => (globalThis as { performance?: { now(): number } }).performance?.now() ?? 0;

export function createMockClock(raw: () => number = Date.now, mono: () => number = monotonic): MockClock {
  let high = -Infinity;
  let highMono = 0;
  return {
    now(events = []) {
      const latest = events.reduce((max, e) => (Number.isFinite(e.at) ? Math.max(max, e.at) : max), -Infinity);
      const atMono = mono();
      const t = Math.max(raw(), high + (atMono - highMono), latest);
      high = t;
      highMono = atMono;
      return t;
    },
  };
}

/** The page's mock clock: the player's timer and the mock actions read this one. */
export const mockClock: MockClock = createMockClock();
