import { isMockLevel, isPracticeLevel } from '@/learning/practiceId';
import { closedSessions, dayKey } from '@/learning/progress';
import { XP } from '@/learning/xp';
import type { Learner, StoredEvent } from '@/storage/types';
import type { SessionAttempt } from './session';

type Started = StoredEvent<'session_started'>;

/**
 * The newest unfinished run of `levelId` (started, with no level result and not abandoned), or null.
 * This is the course's open session when the level was the last one started, and otherwise an
 * earlier run that was left part-way when another level was started after it. Always null for a
 * practice set or a mock paper: those are never resumed as levels.
 */
export function resumableSession(events: StoredEvent[], levelId: string): Started['payload'] | null {
  if (isPracticeLevel(levelId) || isMockLevel(levelId)) return null;
  const closed = closedSessions(events);
  let latest: Started | null = null;
  for (const e of events) {
    if (e.type !== 'session_started') continue;
    const started = e as Started;
    if (started.payload.levelId !== levelId || closed.has(started.payload.sessionId)) continue;
    if (latest === null || started.at >= latest.at) latest = started;
  }
  return latest ? latest.payload : null;
}

/** The stored attempts of one session, in the order they were made, ready for `createSession`. */
export function attemptsOfSession(events: StoredEvent[], sessionId: string): SessionAttempt[] {
  const attempts: SessionAttempt[] = [];
  for (const e of events) {
    if (e.type !== 'attempt') continue;
    const a = (e as StoredEvent<'attempt'>).payload;
    if (a.sessionId !== sessionId) continue;
    attempts.push({ questionId: a.questionId, response: a.response, result: a.result, hintsUsed: a.hintsUsed, ms: a.ms, at: e.at });
  }
  return attempts;
}

/**
 * The attempt number for a new run of a level: the number of finished runs, moved on past any
 * number whose session id (`learnerId:levelId:n`, see planSession) was already used, so a new run
 * never shares its id with an abandoned or unfinished one.
 */
export function nextAttemptNo(events: StoredEvent[], learnerId: string, levelId: string): number {
  const used = new Set<string>();
  let finished = 0;
  for (const e of events) {
    if (e.type === 'session_started') used.add((e as Started).payload.sessionId);
    else if (e.type === 'level_result' && (e as StoredEvent<'level_result'>).payload.levelId === levelId) finished += 1;
  }
  let n = finished;
  while (used.has(`${learnerId}:${levelId}:${n}`)) n += 1;
  return n;
}

function xpOn(events: StoredEvent[], day: string, tz: string | undefined): { amount: number; bonus: boolean } {
  let amount = 0;
  let bonus = false;
  for (const e of events) {
    if (e.type !== 'xp' || dayKey(e.at, tz) !== day) continue;
    const xp = (e as StoredEvent<'xp'>).payload;
    amount += xp.amount;
    if (xp.reason === 'daily_goal') bonus = true;
  }
  return { amount, bonus };
}

/**
 * The daily goal bonus to write with `newEvents`, or null. It is due when the xp in `newEvents`
 * takes the learner's xp for the day from below the daily goal to at or above it, and no daily goal
 * bonus has been written that day. `earlier` must hold the learner's xp events of that day.
 */
export function dailyGoalBonus(
  earlier: StoredEvent[],
  newEvents: StoredEvent[],
  learner: Learner,
  at: number,
  tz?: string,
): StoredEvent<'xp'> | null {
  const day = dayKey(at, tz);
  if (day === '') return null;
  const before = xpOn(earlier, day, tz);
  if (before.bonus || before.amount >= learner.dailyGoalXp) return null;
  const added = xpOn(newEvents, day, tz).amount;
  if (before.amount + added < learner.dailyGoalXp) return null;
  return {
    learnerId: learner.id,
    courseId: learner.courseId,
    type: 'xp',
    at,
    payload: { amount: XP.dailyGoalBonus, reason: 'daily_goal' },
  };
}

/**
 * A `since` for reading every event of the day containing `at`: local midnight, less a day's margin
 * (the day may be counted in a time zone whose midnight is earlier). `dailyGoalBonus` filters by day.
 */
export function dayReadStart(at: number): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime() - 24 * 60 * 60 * 1000;
}
