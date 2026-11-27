import { CONFIG } from './config';

/** What the learner did on one local day, across every paper. */
export interface DayActivity {
  /** 'YYYY-MM-DD' */
  day: string;
  xp: number;
  finishedLevel: boolean;
  /** Questions answered (attempt events). */
  answers: number;
}

export interface StreakState {
  /** Days in a row now; 0 once the freezes cannot cover the days missed. */
  current: number;
  /** The longest run the learner has had. */
  best: number;
  /** Freezes held now, less those the days missed since the last counted day will use. */
  freezes: number;
  /** Missed days a freeze has covered, oldest first. */
  usedFreezeDays: string[];
  /**
   * An offer to win back a streak that broke: `length` is the streak it would bring back, `until` the
   * last day to do it, `needed` the answers wanted in one day and `answersToday` how many are in so far.
   */
  repair: { length: number; until: string; answersToday: number; needed: number } | null;
}

const DAY_MS = 86_400_000;

function utcOf(key: string): number {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

/** The day `n` days after (or, when negative, before) a 'YYYY-MM-DD' key. Pure calendar arithmetic, so daylight saving cannot skew it. */
export function addDays(key: string, n: number): string {
  return new Date(utcOf(key) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (1 for consecutive days). */
function daysBetween(from: string, to: string): number {
  return Math.round((utcOf(to) - utcOf(from)) / DAY_MS);
}

/**
 * The streak, from what was done each day. Pure.
 *
 * A day counts with `qualifyingXp` xp or a finished level. Each missed day between two counted days
 * uses a freeze (the learner starts with some and earns one every `freezeEveryDays` days of a run, up
 * to `maxFreezes`); a gap the freezes cannot cover breaks the streak. A broken streak of at least
 * `repairMinLength` days is won back by answering `repairQuestions` questions in one day within
 * `repairWindowDays` of coming back, and then carries on as if the gap had been frozen.
 */
export function deriveStreak(days: readonly DayActivity[], today: string): StreakState {
  const rules = CONFIG.streak;
  const byDay = new Map<string, DayActivity>();
  for (const d of days) {
    if (d.day > today) continue;
    const seen = byDay.get(d.day);
    byDay.set(d.day, seen ? { day: d.day, xp: seen.xp + d.xp, finishedLevel: seen.finishedLevel || d.finishedLevel, answers: seen.answers + d.answers } : d);
  }
  const counted = [...byDay.values()].filter((d) => d.finishedLevel || d.xp >= rules.qualifyingXp).sort((a, b) => (a.day < b.day ? -1 : 1));

  let current = 0;
  let best = 0;
  let freezes = rules.startingFreezes;
  const usedFreezeDays: string[] = [];
  let last: string | null = null;
  let lost: { length: number; returnedOn: string } | null = null;

  for (const d of counted) {
    if (last === null) {
      current = 1;
    } else {
      const missed = daysBetween(last, d.day) - 1;
      if (missed <= 0) {
        current += 1;
      } else if (missed <= freezes) {
        freezes -= missed;
        for (let i = 1; i <= missed; i += 1) usedFreezeDays.push(addDays(last, i));
        current += 1;
      } else {
        // A short run that breaks leaves an earlier repair offer standing (until its window ends).
        if (current >= rules.repairMinLength) lost = { length: current, returnedOn: d.day };
        current = 1;
      }
    }
    if (current % rules.freezeEveryDays === 0 && freezes < rules.maxFreezes) freezes += 1;
    last = d.day;
    best = Math.max(best, current);
    if (lost) {
      if (daysBetween(lost.returnedOn, d.day) >= rules.repairWindowDays) {
        lost = null;
      } else if (d.answers >= rules.repairQuestions) {
        current += lost.length;
        best = Math.max(best, current);
        if (current % rules.freezeEveryDays === 0 && freezes < rules.maxFreezes) freezes += 1;
        lost = null;
      }
    }
  }

  const answersToday = byDay.get(today)?.answers ?? 0;
  const missedNow = last === null || last === today ? 0 : daysBetween(last, today) - 1;
  const broken = last !== null && missedNow > freezes;
  if (lost && daysBetween(lost.returnedOn, today) >= rules.repairWindowDays) lost = null;

  let repair: StreakState['repair'] = null;
  if (lost) {
    repair = { length: lost.length, until: addDays(lost.returnedOn, rules.repairWindowDays - 1), answersToday, needed: rules.repairQuestions };
  } else if (broken && current >= rules.repairMinLength) {
    repair = { length: current, until: addDays(today, rules.repairWindowDays - 1), answersToday, needed: rules.repairQuestions };
  }

  // Freezes the missed days since the last counted day are about to use are not saved any more.
  return { current: broken ? 0 : current, best, freezes: broken ? freezes : freezes - missedNow, usedFreezeDays, repair };
}
