import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_CHECK_MS, watchLocalDay, type DayWatchTarget } from '@/ui/practice/daily/useDailyState';

function fakeDocument() {
  const listeners = new Set<() => void>();
  const target: DayWatchTarget = {
    visibilityState: 'visible',
    addEventListener: (_type, listener) => void listeners.add(listener),
    removeEventListener: (_type, listener) => void listeners.delete(listener),
  };
  return { target, listeners };
}

describe('watchLocalDay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('reports a new day on the next minute check, once', () => {
    vi.setSystemTime(new Date(2026, 9, 19, 23, 59, 30));
    const { target } = fakeDocument();
    const seen: string[] = [];
    const stop = watchLocalDay((d) => seen.push(d), target);
    vi.advanceTimersByTime(DAY_CHECK_MS);
    expect(seen).toEqual(['2026-10-20']);
    vi.advanceTimersByTime(DAY_CHECK_MS * 3);
    expect(seen).toHaveLength(1);
    stop();
  });

  it('checks when the page becomes visible, and not while hidden', () => {
    vi.setSystemTime(new Date(2026, 9, 19, 23, 0, 0));
    const { target, listeners } = fakeDocument();
    const seen: string[] = [];
    const stop = watchLocalDay((d) => seen.push(d), target);
    target.visibilityState = 'hidden';
    vi.setSystemTime(new Date(2026, 9, 20, 8, 0, 0));
    for (const l of listeners) l();
    vi.advanceTimersByTime(DAY_CHECK_MS);
    expect(seen).toEqual([]);
    target.visibilityState = 'visible';
    for (const l of listeners) l();
    expect(seen).toEqual(['2026-10-20']);
    stop();
    expect(listeners.size).toBe(0);
  });
});
