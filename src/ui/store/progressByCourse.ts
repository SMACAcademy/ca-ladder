import type { CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { dayKey, deriveProgress, type Progress } from '@/learning/progress';
import { addDays } from '@/learning/streak';
import type { StoredEvent } from '@/storage';

const COURSE_IDS: readonly CourseId[] = ['A', 'L', 'Q', 'E'];

/**
 * What a derived paper depends on besides its events: the read time (xp today, the streak and the
 * fade of mastery move on with it) is taken a whole hour at a time, together with the learner's calendar
 * day, so a snapshot read a moment later does not derive again.
 */
const HOUR_MS = 3_600_000;

type Derive = (events: StoredEvent[], now: number, opts: { courseId: CourseId; tz: string; foreignAnswers?: Record<string, number> }) => Progress;

/** Days back from today whose answers can still matter to a streak repair (the repair window and the day before). */
const ANSWER_DAYS_BACK = CONFIG.streak.repairWindowDays + 1;

/**
 * The events a paper's progress is derived from, for every paper in one pass over the log: the
 * paper's own events, and the xp and level results of the other papers, which count towards the
 * learner's xp today and streak in every paper (see `deriveProgress`).
 */
function slicesOf(events: readonly StoredEvent[]): Record<CourseId, StoredEvent[]> {
  const slices: Record<CourseId, StoredEvent[]> = { A: [], L: [], Q: [], E: [] };
  for (const e of events) {
    if (e.type === 'xp' || e.type === 'level_result') {
      for (const id of COURSE_IDS) slices[id].push(e);
    } else {
      slices[e.courseId]?.push(e);
    }
  }
  return slices;
}

type ForeignCounts = Record<CourseId, Record<string, number>>;

/**
 * For each paper, how many questions the learner answered in the other papers on each day: they count
 * as answers when a streak is repaired. Every day counts (a repair made long ago still shapes the
 * streak), so the log is read once and then only its new tail: the log only grows, and `seen` says
 * how far it was read and where it ended.
 */
function countForeignAnswers(events: readonly StoredEvent[], tz: string, seen: { count: number; lastId: number | undefined; tz: string; result: ForeignCounts }): ForeignCounts {
  const last = seen.count > 0 ? events[seen.count - 1] : undefined;
  const continues = seen.count > 0 && seen.tz === tz && last !== undefined && last.id !== undefined && last.id === seen.lastId;
  if (!continues) {
    seen.result = { A: {}, L: {}, Q: {}, E: {} };
    seen.count = 0;
  }
  for (let i = seen.count; i < events.length; i += 1) {
    const e = events[i];
    if (e?.type !== 'attempt') continue;
    const day = dayKey(e.at, tz);
    if (day === '') continue;
    for (const id of COURSE_IDS) if (id !== e.courseId) seen.result[id][day] = (seen.result[id][day] ?? 0) + 1;
  }
  seen.count = events.length;
  seen.lastId = events.at(-1)?.id;
  seen.tz = tz;
  return seen.result;
}

/** The answers of the days that can still change a repair, as the part of a cache key: older days are already settled. */
function recentKey(answers: Record<string, number>, today: string): string {
  const from = addDays(today, -ANSWER_DAYS_BACK);
  return JSON.stringify(Object.entries(answers).filter(([day]) => day >= from).sort());
}

interface Cached {
  key: string;
  progress: Progress;
}

/**
 * Derives the progress of every paper from the log, remembering each paper's result: a paper whose
 * slice of the log did not change (same learner, same last event id and count, same timezone, same
 * hour) is not derived again, so a write in one paper, or a read after switching paper, derives only
 * what moved. Events without an id (not from the store) cannot be told apart, so they are derived
 * every time. Create one per screen; `derive` is for tests.
 */
export function createProgressByCourse(derive: Derive = deriveProgress) {
  const cache = new Map<CourseId, Cached>();
  let learnerId = '';
  const seen = { count: 0, lastId: undefined as number | undefined, tz: '', result: { A: {}, L: {}, Q: {}, E: {} } as ForeignCounts };

  return function progressByCourse(learner: string, events: readonly StoredEvent[], readAt: number, tz: string): Record<CourseId, Progress> {
    if (learner !== learnerId) {
      cache.clear();
      seen.count = 0;
      learnerId = learner;
    }
    const slices = slicesOf(events);
    const foreign = countForeignAnswers(events, tz, seen);
    const hour = Math.floor(readAt / HOUR_MS);
    // The learner's calendar day moves xp today and the streak on at local midnight, which can fall inside an hour.
    const day = dayKey(readAt, tz);
    const by = (courseId: CourseId): Progress => {
      const slice = slices[courseId];
      const lastId = slice.at(-1)?.id;
      const key = lastId === undefined && slice.length > 0 ? null : `${tz}|${day}|${hour}|${lastId ?? 'none'}|${slice.length}|${recentKey(foreign[courseId], day)}`;
      const hit = cache.get(courseId);
      if (key !== null && hit?.key === key) return hit.progress;
      const progress = derive(slice, readAt, { courseId, tz, foreignAnswers: foreign[courseId] });
      if (key === null) cache.delete(courseId);
      else cache.set(courseId, { key, progress });
      return progress;
    };
    return { A: by('A'), L: by('L'), Q: by('Q'), E: by('E') };
  };
}
