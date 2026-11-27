import { describe, expect, it } from 'vitest';
import { addDays, deriveStreak, type DayActivity } from '@/learning/streak';

const START = '2026-09-01';
const day = (n: number) => addDays(START, n);
/** A day with enough xp to count. */
const active = (n: number, extra: Partial<DayActivity> = {}): DayActivity => ({ day: day(n), xp: 10, finishedLevel: false, answers: 3, ...extra });
/** Days `from` to `to` inclusive, each counting. */
const run = (from: number, to: number): DayActivity[] => Array.from({ length: to - from + 1 }, (_, i) => active(from + i));

describe('deriveStreak', () => {
  it('a day counts with 10 xp or a finished level', () => {
    const none = { finishedLevel: false, answers: 0 };
    expect(deriveStreak([{ day: day(0), xp: 9, ...none }], day(0)).current).toBe(0);
    expect(deriveStreak([{ day: day(0), xp: 10, ...none }], day(0)).current).toBe(1);
    expect(deriveStreak([{ day: day(0), xp: 0, finishedLevel: true, answers: 0 }], day(0)).current).toBe(1);
  });

  it('survives today being empty', () => {
    expect(deriveStreak(run(0, 2), day(3)).current).toBe(3);
  });

  it('a freeze covers one missed day', () => {
    const s = deriveStreak([...run(0, 2), ...run(4, 5)], day(5));
    expect(s.current).toBe(5);
    expect(s.freezes).toBe(0);
    expect(s.usedFreezeDays).toEqual([day(3)]);
  });

  it('the learner starts with one freeze, so a second gap breaks the streak', () => {
    const s = deriveStreak([...run(0, 2), ...run(4, 5), ...run(7, 7)], day(7));
    expect(s.current).toBe(1);
    expect(s.best).toBe(5);
  });

  it('freezes cover only the days they can', () => {
    // 14 days earns the second freeze (two held), then 10 days away is more than two freezes cover.
    const days = run(0, 13);
    expect(deriveStreak(days, day(13)).freezes).toBe(2);
    const away = deriveStreak(days, day(24));
    expect(away.current).toBe(0);
    expect(away.best).toBe(14);
    // Two missed days are still covered, three are not.
    expect(deriveStreak(days, day(15)).current).toBe(14);
    expect(deriveStreak(days, day(17)).current).toBe(0);
  });

  it('a freeze is earned every 7 days, at most 2', () => {
    expect(deriveStreak(run(0, 5), day(5)).freezes).toBe(1);
    expect(deriveStreak(run(0, 6), day(6)).freezes).toBe(2);
    expect(deriveStreak(run(0, 13), day(13)).freezes).toBe(2);
    expect(deriveStreak(run(0, 27), day(27)).freezes).toBe(2);
  });

  it('a broken streak repairs with 15 answers in the window', () => {
    const lost = run(0, 8); // 9 days
    const before = deriveStreak([...lost, active(14)], day(14));
    expect(before.current).toBe(1);
    expect(before.repair).toEqual({ length: 9, until: day(16), answersToday: 3, needed: 15 });
    // Not back yet: the offer is already there, counting today's answers.
    const waiting = deriveStreak([...lost, { day: day(14), xp: 4, finishedLevel: false, answers: 9 }], day(14));
    expect(waiting.current).toBe(0);
    expect(waiting.repair).toEqual({ length: 9, until: day(16), answersToday: 9, needed: 15 });
    // Answering 15 on the second day back repairs it: the days back join the old streak.
    const fixed = deriveStreak([...lost, active(14), active(15, { answers: 15 })], day(15));
    expect(fixed.current).toBe(11);
    expect(fixed.best).toBe(11);
    expect(fixed.repair).toBeNull();
  });

  it('repair expires after 3 days', () => {
    const lost = run(0, 8);
    const late = deriveStreak([...lost, active(14), active(15), active(16), active(17, { answers: 20 })], day(17));
    expect(late.current).toBe(4);
    expect(late.repair).toBeNull();
    expect(deriveStreak([...lost, active(14)], day(17)).repair).toBeNull();
    expect(deriveStreak([...lost, active(14)], day(16)).repair).not.toBeNull();
  });

  it('a repair that lands on a multiple of 7 earns a freeze', () => {
    // 5 days, a long gap, back on day 14, then day 15 repairs with 15 answers: 5 + 2 = 7, which earns a freeze (1 held + 1).
    const s = deriveStreak([...run(0, 4), active(14), active(15, { answers: 15 })], day(15));
    expect(s.current).toBe(7);
    expect(s.freezes).toBe(2);
    const t = deriveStreak([...run(0, 4), active(14), active(15), active(16, { answers: 15 })], day(16));
    expect(t.current).toBe(8);
  });

  it('freezes shown are net of the days missed since the last counted day', () => {
    const days = run(0, 6); // 7 days: two freezes held
    expect(deriveStreak(days, day(6)).freezes).toBe(2);
    expect(deriveStreak(days, day(7)).freezes).toBe(2);
    expect(deriveStreak(days, day(8)).freezes).toBe(1);
    expect(deriveStreak(days, day(9)).freezes).toBe(0);
    expect(deriveStreak(days, day(9)).current).toBe(7);
  });

  it('the repair offer stays while its window is open, even if the learner breaks again', () => {
    // 6 days with the starting freeze used on day 3, a long gap, back on day 14 with no freeze left.
    const earlier = [...run(0, 2), ...run(4, 6)];
    const back = [...earlier, active(14)];
    const state = deriveStreak(back, day(14));
    expect(state.freezes).toBe(0);
    expect(state.repair).toMatchObject({ length: 6, until: day(16) });
    // Day 15 skipped: nothing covers it, so the run is broken again, but the offer is still open on day 16.
    const broken = deriveStreak(back, day(16));
    expect(broken.current).toBe(0);
    expect(broken.repair).toMatchObject({ length: 6, until: day(16) });
    // Coming back on day 16 with 15 answers still repairs it (and 7 days earns a freeze).
    const fixed = deriveStreak([...back, active(16, { answers: 15 })], day(16));
    expect(fixed.current).toBe(7);
    expect(fixed.freezes).toBe(1);
    expect(fixed.repair).toBeNull();
    // After the window the offer is gone.
    expect(deriveStreak(back, day(17)).repair).toBeNull();
  });

  it('a streak under 3 days cannot be repaired', () => {
    const s = deriveStreak([...run(0, 1), active(8, { answers: 30 })], day(8));
    expect(s.current).toBe(1);
    expect(s.repair).toBeNull();
  });
});
