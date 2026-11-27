import { describe, expect, it } from 'vitest';
import { calendarDayLabel, calendarWeeks, compactXp, heatLevel } from '@/ui/progress/ActivityCalendar';

// Wednesday 21 October 2026.
const TODAY = '2026-10-21';

describe('calendarWeeks', () => {
  it('gives 12 weeks of 7 days, Monday to Sunday, oldest first', () => {
    const weeks = calendarWeeks({}, [], TODAY);
    expect(weeks).toHaveLength(12);
    for (const week of weeks) expect(week).toHaveLength(7);
    expect(weeks[0]?.[0]?.day).toBe('2026-08-03');
    expect(weeks[11]?.[0]?.day).toBe('2026-10-19');
    expect(weeks[11]?.[6]?.day).toBe('2026-10-25');
    const days = weeks.flat().map((d) => d.day);
    expect([...days].sort()).toEqual(days);
    expect(new Set(days).size).toBe(84);
  });

  it('ends with the week that holds today, and marks the days after it as to come', () => {
    const last = calendarWeeks({}, [], TODAY)[11] ?? [];
    expect(last.map((d) => d.day)).toContain(TODAY);
    expect(last.map((d) => d.future)).toEqual([false, false, false, true, true, true, true]);
    expect(calendarWeeks({}, [], TODAY).slice(0, 11).flat().some((d) => d.future)).toBe(false);
  });

  it('puts a Sunday today at the end of the last week', () => {
    const last = calendarWeeks({}, [], '2026-10-25')[11] ?? [];
    expect(last[6]).toEqual({ day: '2026-10-25', xp: 0, frozen: false, future: false });
  });

  it('carries each day’s XP and marks frozen days', () => {
    const weeks = calendarWeeks({ '2026-10-19': 40, '2026-10-20': 5, '2026-01-01': 99 }, ['2026-10-18'], TODAY);
    const byDay = new Map(weeks.flat().map((d) => [d.day, d]));
    expect(byDay.get('2026-10-19')).toEqual({ day: '2026-10-19', xp: 40, frozen: false, future: false });
    expect(byDay.get('2026-10-20')?.xp).toBe(5);
    expect(byDay.get('2026-10-18')).toEqual({ day: '2026-10-18', xp: 0, frozen: true, future: false });
    expect(byDay.has('2026-01-01')).toBe(false);
  });

  it('ends the year’s last week on a Sunday today and starts the next on a Monday today', () => {
    const sunday = calendarWeeks({}, [], '2027-01-03');
    expect(sunday[11]?.[0]?.day).toBe('2026-12-28');
    expect(sunday[11]?.[6]).toEqual({ day: '2027-01-03', xp: 0, frozen: false, future: false });
    const monday = calendarWeeks({}, [], '2027-01-04');
    expect(monday[11]?.[0]).toEqual({ day: '2027-01-04', xp: 0, frozen: false, future: false });
    expect(monday[11]?.slice(1).every((d) => d.future)).toBe(true);
    expect(monday[10]?.[6]?.day).toBe('2027-01-03');
  });

  it('keeps the XP of a frozen day', () => {
    const day = calendarWeeks({ '2026-10-17': 6 }, ['2026-10-17'], TODAY).flat().find((d) => d.day === '2026-10-17');
    expect(day).toEqual({ day: '2026-10-17', xp: 6, frozen: true, future: false });
    expect(calendarDayLabel(day ?? { day: '', xp: 0, frozen: false, future: false }, TODAY)).toBe('Sat 17 Oct: 6 XP, streak frozen');
  });

  it('takes the number of weeks', () => {
    expect(calendarWeeks({}, [], TODAY, 4)).toHaveLength(4);
  });
});

describe('calendarDayLabel', () => {
  it('names the day and what was earned', () => {
    expect(calendarDayLabel({ day: '2026-10-19', xp: 40, frozen: false, future: false }, TODAY)).toBe('Mon 19 Oct: 40 XP');
    expect(calendarDayLabel({ day: '2026-10-18', xp: 0, frozen: true, future: false }, TODAY)).toBe('Sun 18 Oct: 0 XP, streak frozen');
    expect(calendarDayLabel({ day: TODAY, xp: 12, frozen: false, future: false }, TODAY)).toBe('Today, Wed 21 Oct: 12 XP');
    expect(calendarDayLabel({ day: '2026-10-22', xp: 0, frozen: false, future: true }, TODAY)).toBe('Thu 22 Oct: still to come');
  });
});

describe('compactXp', () => {
  it('shortens a thousand or more', () => {
    expect(compactXp(0)).toBe('0');
    expect(compactXp(999)).toBe('999');
    expect(compactXp(1000)).toBe('1k');
    expect(compactXp(1250)).toBe('1.2k');
    expect(compactXp(9999)).toBe('9.9k');
    expect(compactXp(12_345)).toBe('12k');
  });
});

describe('heatLevel', () => {
  it('steps by the share of the daily goal', () => {
    expect(heatLevel(0, 50)).toBe(0);
    expect(heatLevel(10, 50)).toBe(1);
    expect(heatLevel(25, 50)).toBe(2);
    expect(heatLevel(49, 50)).toBe(2);
    expect(heatLevel(50, 50)).toBe(3);
    expect(heatLevel(200, 50)).toBe(3);
  });
});
