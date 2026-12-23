import { COURSE_IDS, type CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { dayKey, deriveProgress, type Progress } from '@/learning/progress';
import { addDays } from '@/learning/streak';
import type { StoredEvent } from '@/storage';

/** A record with a fresh value for every paper. */
const perCourse = <T>(make: (id: CourseId) => T): Record<CourseId, T> =>
  Object.fromEntries(COURSE_IDS.map((id) => [id, make(id)])) as Record<CourseId, T>;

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
 * The events each paper's progress is derived from, in one pass over the log: the paper's own events,
 * and the xp and level results of the other papers, which count towards the learner's xp today and
 * streak in every paper (see `deriveProgress`). Only papers with events of their own get a slice; `idle`
 * is the slice of every other paper.
 */
function slicesOf(events: readonly StoredEvent[]): { own: Map<CourseId, StoredEvent[]>; idle: StoredEvent[] } {
  const own = new Map<CourseId, StoredEvent[]>();
  for (const e of events) if (!own.has(e.courseId)) own.set(e.courseId, []);
  const idle: StoredEvent[] = [];
  for (const e of events) {
    if (e.type === 'xp' || e.type === 'level_result') {
      for (const slice of own.values()) slice.push(e);
      idle.push(e);
    } else {
      own.get(e.courseId)?.push(e);
    }
  }
  return { own, idle };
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
    seen.result = perCourse(() => ({}));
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
 * what moved. The papers without a single event all have the same progress (the learner's xp and streak,
 * nothing else), so it is derived once and shared: most of the course's 18 papers are idle at any time.
 * Events without an id (not from the store) cannot be told apart, so they are derived
 * every time. Create one per screen; `derive` is for tests.
 */
export function createProgressByCourse(derive: Derive = deriveProgress) {
  const cache = new Map<CourseId | 'idle', Cached>();
  let learnerId = '';
  const seen = { count: 0, lastId: undefined as number | undefined, tz: '', result: perCourse(() => ({})) as ForeignCounts };

  return function progressByCourse(learner: string, events: readonly StoredEvent[], readAt: number, tz: string): Record<CourseId, Progress> {
    if (learner !== learnerId) {
      cache.clear();
      seen.count = 0;
      learnerId = learner;
    }
    const { own, idle } = slicesOf(events);
    const foreign = countForeignAnswers(events, tz, seen);
    const hour = Math.floor(readAt / HOUR_MS);
    // The learner's calendar day moves xp today and the streak on at local midnight, which can fall inside an hour.
    const day = dayKey(readAt, tz);
    const by = (slot: CourseId | 'idle', courseId: CourseId, slice: StoredEvent[]): Progress => {
      const lastId = slice.at(-1)?.id;
      const key = lastId === undefined && slice.length > 0 ? null : `${tz}|${day}|${hour}|${lastId ?? 'none'}|${slice.length}|${recentKey(foreign[courseId], day)}`;
      const hit = cache.get(slot);
      if (key !== null && hit?.key === key) return hit.progress;
      const progress = derive(slice, readAt, { courseId, tz, foreignAnswers: foreign[courseId] });
      if (key === null) cache.delete(slot);
      else cache.set(slot, { key, progress });
      return progress;
    };
    let shared: Progress | null = null;
    return perCourse((courseId) => {
      const slice = own.get(courseId);
      if (slice) return by(courseId, courseId, slice);
      shared ??= by('idle', courseId, idle);
      return shared;
    });
  };
}
