import type { CourseId, MarkResult } from '@/content/types';
import type { StoredEvent } from '@/storage/types';
import { CONFIG } from './config';
import { conceptKey, topicOfAttempt } from './conceptKey';
import { applyAttempt, DAY_MS, decay, type ConceptMastery } from './mastery';
import { deriveMistakes, type OpenMistake } from './mistakes';
import { countedEvents } from './mockLog';
import { isMockLevel, isPracticeLevel } from './practiceId';
import { addDays, deriveStreak, type DayActivity, type StreakState } from './streak';

export interface LevelProgress {
  levelId: string;
  /** Best score as a fraction of the maximum, 0 to 1. */
  bestScore: number;
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
  /** Number of finished runs of this level. */
  attempts: number;
  lastAt: number;
}

export interface OpenSession {
  sessionId: string;
  levelId: string;
  seed: string;
  questionIds: string[];
  answered: number;
  startedAt: number;
}

export interface CardProgress {
  state: 'new' | 'learning' | 'known';
  due: number;
  /** Days until the next review. */
  interval: number;
  /** The card's topic, from its latest review (absent on a schedule made during a run). */
  topicId?: string;
}

export interface Progress {
  xpTotal: number;
  xpToday: number;
  /** Days in a row now (`streakState.current`). */
  streak: number;
  streakState: StreakState;
  /** xp on each of the last 7 local days, today last, zero-filled. */
  xpByDay: Record<string, number>;
  lastActiveDay: string | null;
  levels: Record<string, LevelProgress>;
  openSession: OpenSession | null;
  /** Keyed by `conceptKey(topicId, conceptId)`; attempts whose topic cannot be told are not counted. */
  conceptMastery: Record<string, ConceptMastery>;
  /** Ids of the questions answered correctly at least once. */
  answeredCorrectly: Record<string, true>;
  cards: Record<string, CardProgress>;
  /** Best raw score per level. */
  personalBests: Record<string, number>;
  /** Questions answered wrong and not yet answered right in a later session, the oldest first. */
  openMistakes: OpenMistake[];
  /** How many times a mistake has been put right. */
  mistakesCorrected: number;
}

export interface DeriveOptions {
  /** Limits levels, session, concept mastery, questions answered, cards, personal bests and mistakes to one course. */
  courseId?: CourseId;
  /** IANA timezone for day boundaries; defaults to the runtime's. */
  tz?: string;
  /** With `courseId`: how many questions were answered in the other papers on each day ('YYYY-MM-DD'), which the events passed leave out. */
  foreignAnswers?: Record<string, number>;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(tz: string | undefined): Intl.DateTimeFormat {
  const key = tz ?? '';
  let format = formatters.get(key);
  if (!format) {
    // en-CA prints YYYY-MM-DD.
    format = new Intl.DateTimeFormat('en-CA', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    formatters.set(key, format);
  }
  return format;
}

/** The calendar day of `ts` as 'YYYY-MM-DD' in `tz` (the runtime's timezone when omitted); '' if `ts` is not a valid time. */
export function dayKey(ts: number, tz?: string): string {
  if (!Number.isFinite(ts) || Math.abs(ts) > 8.64e15) return '';
  return formatterFor(tz).format(ts);
}

/** The share of the marks an answer earned, 0 to 1 (right or wrong when it carries no marks). */
function creditOf({ correct, score, maxScore }: MarkResult): number {
  return maxScore > 0 && Number.isFinite(score) ? Math.min(1, Math.max(0, score / maxScore)) : correct ? 1 : 0;
}

/** True once the learner has done anything in the topic: played a level, answered a question or reviewed a card. */
export function topicStarted(progress: Progress, topicId: string): boolean {
  const level = `${topicId}.L`;
  const concept = `${topicId}:`;
  return (
    Object.keys(progress.levels).some((id) => id.startsWith(level)) ||
    Object.keys(progress.conceptMastery).some((key) => key.startsWith(concept)) ||
    Object.values(progress.cards).some((card) => card.topicId === topicId)
  );
}

/** Ids of sessions that ended, by a level result or by being abandoned. */
export function closedSessions(events: StoredEvent[]): Set<string> {
  const closed = new Set<string>();
  for (const e of events) {
    if (e.type === 'level_result') closed.add((e as StoredEvent<'level_result'>).payload.sessionId);
    else if (e.type === 'session_abandoned') closed.add((e as StoredEvent<'session_abandoned'>).payload.sessionId);
  }
  return closed;
}

/** The newest unfinished level run. Practice sets and mock papers are never resumed as levels, so they are never the open session. */
function deriveOpenSession(events: StoredEvent[]): OpenSession | null {
  const closed = closedSessions(events);
  const answered = new Map<string, number>();
  let latest: StoredEvent<'session_started'> | null = null;
  for (const e of events) {
    if (e.type === 'attempt') {
      const id = (e as StoredEvent<'attempt'>).payload.sessionId;
      answered.set(id, (answered.get(id) ?? 0) + 1);
    }
  }
  for (const e of events) {
    if (e.type !== 'session_started') continue;
    const started = e as StoredEvent<'session_started'>;
    const { levelId } = started.payload;
    if (closed.has(started.payload.sessionId) || isPracticeLevel(levelId) || isMockLevel(levelId)) continue;
    if (latest === null || started.at >= latest.at) latest = started;
  }
  if (latest === null) return null;
  const { sessionId, levelId, seed, questionIds } = latest.payload;
  return { sessionId, levelId, seed, questionIds: [...questionIds], answered: answered.get(sessionId) ?? 0, startedAt: latest.at };
}

/**
 * Derives everything the app shows from the event log. Pure.
 *
 * xp, streak and the active day look at every event passed (they belong to the learner);
 * levels, the open session, concept mastery, questions answered, cards, personal bests and mistakes look only at
 * `opts.courseId` when it is given.
 */
export function deriveProgress(allEvents: StoredEvent[], now: number, opts: DeriveOptions = {}): Progress {
  const { courseId, tz, foreignAnswers = {} } = opts;
  const today = dayKey(now, tz);

  let xpTotal = 0;
  let xpToday = 0;
  const xpPerDay = new Map<string, number>();
  const resultDays = new Set<string>();
  const answersPerDay = new Map<string, number>(Object.entries(foreignAnswers));

  // Events with an unusable timestamp cannot be placed on a day, so they are left out; so is a mock's repeated hand-in.
  const valid = countedEvents(allEvents).filter((e) => dayKey(e.at, tz) !== '');
  const inCourse = courseId === undefined ? valid : valid.filter((e) => e.courseId === courseId);
  const levels: Record<string, LevelProgress> = {};
  const personalBests: Record<string, number> = {};
  const rawMastery = new Map<string, { raw: number; attempts: number; lastAt: number }>();
  const answeredCorrectly: Record<string, true> = {};
  const cards: Record<string, CardProgress> = {};
  const cardAt = new Map<string, number>();

  for (const e of valid) {
    const day = dayKey(e.at, tz);
    if (e.type === 'xp') {
      const amount = (e as StoredEvent<'xp'>).payload.amount;
      xpTotal += amount;
      if (day === today) xpToday += amount;
      xpPerDay.set(day, (xpPerDay.get(day) ?? 0) + amount);
    } else if (e.type === 'level_result') {
      resultDays.add(day);
    } else if (e.type === 'attempt') {
      answersPerDay.set(day, (answersPerDay.get(day) ?? 0) + 1);
    }
  }

  // Mastery builds up attempt by attempt, so the order of attempts matters (Array.sort is stable).
  const inOrder = [...inCourse].sort((x, y) => x.at - y.at);
  for (const e of inOrder) {
    if (e.type === 'level_result') {
      const r = (e as StoredEvent<'level_result'>).payload;
      const fraction = r.max > 0 ? r.score / r.max : 0;
      const current = levels[r.levelId];
      levels[r.levelId] = {
        levelId: r.levelId,
        bestScore: Math.max(current?.bestScore ?? 0, fraction),
        stars: Math.max(current?.stars ?? 0, r.stars) as 0 | 1 | 2 | 3,
        passed: (current?.passed ?? false) || r.passed,
        attempts: (current?.attempts ?? 0) + 1,
        lastAt: Math.max(current?.lastAt ?? e.at, e.at),
      };
      personalBests[r.levelId] = Math.max(personalBests[r.levelId] ?? r.score, r.score);
    } else if (e.type === 'attempt') {
      const a = (e as StoredEvent<'attempt'>).payload;
      if (a.result.correct) answeredCorrectly[a.questionId] = true;
      const topicId = topicOfAttempt(a);
      if (topicId === null) continue;
      const key = conceptKey(topicId, a.conceptId);
      const current = rawMastery.get(key);
      rawMastery.set(key, {
        raw: applyAttempt(current?.raw ?? 0, {
          credit: creditOf(a.result),
          difficulty: a.difficulty,
          hintsUsed: a.hintsUsed,
        }),
        attempts: (current?.attempts ?? 0) + 1,
        lastAt: Math.max(current?.lastAt ?? e.at, e.at),
      });
    } else if (e.type === 'card_review') {
      const c = (e as StoredEvent<'card_review'>).payload;
      if (e.at >= (cardAt.get(c.cardId) ?? -Infinity)) {
        cardAt.set(c.cardId, e.at);
        cards[c.cardId] = { state: c.state, due: c.nextDue, interval: c.interval, topicId: c.topicId };
      }
    }
  }

  const conceptMastery: Record<string, ConceptMastery> = {};
  for (const [key, m] of rawMastery) {
    const value = decay(m.raw, Math.max(0, (now - m.lastAt) / DAY_MS));
    conceptMastery[key] = { key, value, raw: m.raw, attempts: m.attempts, lastAt: m.lastAt, fading: value < m.raw };
  }

  const active = new Set([...xpPerDay.keys(), ...resultDays, ...answersPerDay.keys()]);
  const activity: DayActivity[] = [...active].map((day) => ({
    day,
    xp: xpPerDay.get(day) ?? 0,
    finishedLevel: resultDays.has(day),
    answers: answersPerDay.get(day) ?? 0,
  }));
  const streakState = deriveStreak(activity, today);
  const lastActiveDay =
    activity
      .filter((d) => d.finishedLevel || d.xp >= CONFIG.streak.qualifyingXp)
      .map((d) => d.day)
      .sort()
      .at(-1) ?? null;
  const xpByDay: Record<string, number> = {};
  for (let back = 6; back >= 0; back -= 1) {
    const day = addDays(today, -back);
    xpByDay[day] = Math.max(0, xpPerDay.get(day) ?? 0);
  }
  const mistakes = deriveMistakes(inOrder);

  return {
    xpTotal: Math.max(0, xpTotal),
    xpToday: Math.max(0, xpToday),
    streak: streakState.current,
    streakState,
    xpByDay,
    lastActiveDay,
    levels,
    openSession: deriveOpenSession(inCourse),
    conceptMastery,
    answeredCorrectly,
    cards,
    personalBests,
    openMistakes: mistakes.open,
    mistakesCorrected: mistakes.corrected,
  };
}
