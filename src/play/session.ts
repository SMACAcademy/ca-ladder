import type { MarkResult, Question, QuestionKind, Response } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { CONFIG } from '@/learning/config';
import type { DailyBonusReason } from '@/learning/daily';
import { starsFor, type SessionPlan } from '@/learning/ladder';
import { isMockLevel, isPracticeLevel } from '@/learning/practiceId';
import { XP, xpForAttempt } from '@/learning/xp';
import type { EventPayload, Learner, StoredEvent } from '@/storage/types';
import { mark } from './marking';

/** Seconds allowed per question in a challenge level, by question kind. `null`: never timed. */
export const TIMER_BY_KIND: Record<QuestionKind, number | null> = {
  mcq: 45,
  tf: 45,
  numeric: 90,
  entry: 150,
  format: 300,
  set: 300,
  long: null,
};

export interface SessionAttempt {
  questionId: string;
  response: Response;
  result: MarkResult;
  hintsUsed: number;
  /** Active (unpaused) time spent on the question. */
  ms: number;
  /** When the attempt was recorded. */
  at: number;
}

/** A "try a similar one" question: shown after feedback, marked, never scored or stored. */
export interface PracticeState {
  question: Question;
  response?: Response;
  result?: MarkResult;
}

export interface SessionState {
  plan: SessionPlan;
  index: number;
  phase: 'answering' | 'feedback' | 'done';
  attempts: SessionAttempt[];
  /** Hints showing for the current question. */
  hintsOpen: number;
  startedAt: number;
  questionStartedAt: number;
  /** Per-question countdown; null when the question is not timed. */
  timer: { remainingMs: number; running: boolean; startedAt: number } | null;
  timerEnabled: boolean;
  /** Active time banked on the current question, and when it last started running (null: paused). */
  activeMs: number;
  activeSince: number | null;
  practice?: PracticeState;
}

export type SessionAction =
  | { type: 'answer'; response: Response; now: number }
  | { type: 'hint'; now: number }
  | { type: 'next'; now: number }
  | { type: 'timeout'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'resume'; now: number }
  | { type: 'tick'; now: number }
  /**
   * Adds questions to the end of the plan (a marathon asks for more as the learner goes on). A session
   * that had finished restarts at the first question added, at `now` (with its whole time allowance);
   * one still answering or in feedback just has a longer plan.
   */
  | { type: 'append'; questions: Question[]; now: number }
  /**
   * Ends the run where it stands (the learner stops a marathon): the question not yet answered and any
   * ahead of it are dropped from the plan, so the result counts only what was answered.
   */
  | { type: 'stop'; now: number }
  | { type: 'try_similar'; question: Question }
  | { type: 'practice_answer'; response: Response; now: number };

const TIMEOUT: Response = { kind: 'timeout' };
const SKIP: Response = { kind: 'skip' };

function currentQuestion(s: SessionState): Question | undefined {
  return s.plan.questions[s.index];
}

/** Milliseconds allowed for a question, or null when it is not timed. */
function timerMs(plan: SessionPlan, timerEnabled: boolean, q: Question): number | null {
  if (!timerEnabled || plan.levelKind !== 'challenge') return null;
  const byKind = TIMER_BY_KIND[q.kind];
  return byKind === null ? null : (plan.timerSeconds ?? byKind) * 1000;
}

function withoutPractice(s: SessionState): SessionState {
  const next = { ...s };
  delete next.practice;
  return next;
}

/** The state at the start of question `index` (or finished, when there is none). */
function startQuestion(s: SessionState, index: number, now: number): SessionState {
  const q = s.plan.questions[index];
  const base = withoutPractice(s);
  if (!q) {
    return { ...base, index, phase: 'done', hintsOpen: 0, timer: null, activeMs: 0, activeSince: null };
  }
  const ms = timerMs(s.plan, s.timerEnabled, q);
  return {
    ...base,
    index,
    phase: 'answering',
    hintsOpen: s.plan.hintsOpen ? q.hints.length : 0,
    questionStartedAt: now,
    timer: ms === null ? null : { remainingMs: ms, running: true, startedAt: now },
    activeMs: 0,
    activeSince: now,
  };
}

export function createSession(
  plan: SessionPlan,
  timerEnabled: boolean,
  now: number,
  resumeAttempts: SessionAttempt[] = [],
): SessionState {
  const blank: SessionState = {
    plan,
    index: 0,
    phase: 'answering',
    attempts: [...resumeAttempts],
    hintsOpen: 0,
    startedAt: now,
    questionStartedAt: now,
    timer: null,
    timerEnabled,
    activeMs: 0,
    activeSince: null,
  };
  return startQuestion(blank, resumeAttempts.length, now);
}

/** Brings the question's active time and countdown up to `now`. Does nothing while paused. */
function elapse(s: SessionState, now: number): SessionState {
  if (s.activeSince === null) return s;
  const timer = s.timer?.running
    ? {
        ...s.timer,
        remainingMs: Math.max(0, s.timer.remainingMs - Math.max(0, now - s.timer.startedAt)),
        startedAt: now,
      }
    : s.timer;
  return { ...s, activeMs: s.activeMs + Math.max(0, now - s.activeSince), activeSince: now, timer };
}

/** Records the response as the current question's attempt and moves to feedback. */
function record(s: SessionState, response: Response, now: number): SessionState {
  const q = currentQuestion(s);
  if (!q) return s;
  const settled = elapse(s, now);
  const attempt: SessionAttempt = {
    questionId: q.id,
    response,
    result: mark(q, response),
    hintsUsed: s.plan.hintsOpen ? 0 : s.hintsOpen,
    ms: settled.activeMs,
    at: now,
  };
  return {
    ...settled,
    phase: 'feedback',
    attempts: [...s.attempts, attempt],
    activeSince: null,
    timer: settled.timer ? { ...settled.timer, running: false } : null,
  };
}

function expired(s: SessionState): boolean {
  return s.timer !== null && s.timer.remainingMs <= 0;
}

export function reduce(s: SessionState, a: SessionAction): SessionState {
  switch (a.type) {
    case 'answer': {
      if (s.phase !== 'answering') return s;
      // A late answer (the tick has not fired yet) is a timeout.
      const settled = elapse(s, a.now);
      return record(settled, expired(settled) ? TIMEOUT : a.response, a.now);
    }
    case 'timeout':
      return s.phase === 'answering' ? record(s, TIMEOUT, a.now) : s;
    case 'tick': {
      if (s.phase !== 'answering' || s.activeSince === null || s.timer === null) return s;
      const settled = elapse(s, a.now);
      return expired(settled) ? record(settled, TIMEOUT, a.now) : settled;
    }
    case 'pause': {
      if (s.phase !== 'answering' || s.activeSince === null) return s;
      const settled = elapse(s, a.now);
      return { ...settled, activeSince: null, timer: settled.timer ? { ...settled.timer, running: false } : null };
    }
    case 'resume': {
      if (s.phase !== 'answering' || s.activeSince !== null) return s;
      return {
        ...s,
        activeSince: a.now,
        timer: s.timer ? { ...s.timer, running: true, startedAt: a.now } : null,
      };
    }
    case 'hint': {
      const q = currentQuestion(s);
      if (s.phase !== 'answering' || !q || s.hintsOpen >= q.hints.length) return s;
      return { ...s, hintsOpen: s.hintsOpen + 1 };
    }
    case 'next':
      return s.phase === 'feedback' ? startQuestion(s, s.index + 1, a.now) : s;
    case 'append': {
      if (a.questions.length === 0) return s;
      const grown = { ...s, plan: { ...s.plan, questions: [...s.plan.questions, ...a.questions] } };
      if (s.phase !== 'done') return grown;
      return startQuestion(grown, s.plan.questions.length, a.now);
    }
    case 'stop': {
      if (s.phase === 'done') return s;
      const stopped = { ...s, plan: { ...s.plan, questions: s.plan.questions.slice(0, s.attempts.length) } };
      return startQuestion(stopped, stopped.plan.questions.length, a.now);
    }
    case 'try_similar':
      return s.phase === 'feedback' ? { ...s, practice: { question: a.question } } : s;
    case 'practice_answer': {
      if (s.phase !== 'feedback' || !s.practice || s.practice.response) return s;
      return {
        ...s,
        practice: { ...s.practice, response: a.response, result: mark(s.practice.question, a.response) },
      };
    }
  }
}

export function summary(s: SessionState): {
  score: number;
  max: number;
  passed: boolean;
  stars: 0 | 1 | 2 | 3;
  netNegative?: number;
} {
  const score = roundTo(s.attempts.reduce((sum, a) => sum + a.result.score, 0), 2);
  const max = roundTo(s.plan.questions.reduce((sum, q) => sum + mark(q, SKIP).maxScore, 0), 2);
  const stars = starsFor(score, max, s.plan.passMark);
  // starsFor is 0 exactly when the score is under the pass mark (or there is nothing to score).
  const result: { score: number; max: number; passed: boolean; stars: 0 | 1 | 2 | 3; netNegative?: number } = {
    score,
    max,
    passed: stars > 0,
    stars,
  };
  if (s.plan.questions.length > 0 && s.plan.questions.every((q) => q.kind === 'mcq')) {
    // Skips and timeouts are unanswered, not wrong.
    const answered = s.attempts.filter((a) => a.response.kind === 'mcq');
    const correct = answered.filter((a) => a.result.correct).length;
    result.netNegative = correct - 0.25 * (answered.length - correct);
  }
  return result;
}

/**
 * The attempt event for `s.attempts[attemptIndex]`, plus its xp event when it earned any, plus the
 * mistake-fixed xp when `fixesMistake` says this right answer puts an open mistake right (the
 * session writer works that out from the stored log just before writing; see learning/mistakes).
 */
export function eventsForAttempt(
  s: SessionState,
  learner: Learner,
  attemptIndex: number,
  { fixesMistake = false }: { fixesMistake?: boolean } = {},
): StoredEvent[] {
  const attempt = s.attempts[attemptIndex];
  if (!attempt) throw new Error(`No attempt at index ${attemptIndex}`);
  const q = s.plan.questions.find((candidate) => candidate.id === attempt.questionId);
  if (!q) throw new Error(`Attempt names question '${attempt.questionId}' which is not in the plan`);
  const common = { learnerId: learner.id, courseId: learner.courseId, at: attempt.at };
  const payload: EventPayload['attempt'] = {
    sessionId: s.plan.sessionId,
    levelId: s.plan.levelId,
    questionId: q.id,
    templateId: q.templateId,
    topicId: q.topicId,
    conceptId: q.conceptId,
    kind: q.kind,
    difficulty: q.difficulty,
    response: attempt.response,
    result: attempt.result,
    hintsUsed: attempt.hintsUsed,
    ms: attempt.ms,
  };
  const events: StoredEvent[] = [{ ...common, type: 'attempt', payload }];
  // Each scored question is attempted once, so every scored attempt is a first try.
  const amount = xpForAttempt(attempt.result, attempt.hintsUsed, true);
  if (amount > 0) events.push({ ...common, type: 'xp', payload: { amount, reason: 'answer' } });
  if (fixesMistake && attempt.result.correct) {
    events.push({ ...common, type: 'xp', payload: { amount: CONFIG.xp.mistakeFixed, reason: 'mistake_fixed' } });
  }
  return events;
}

/**
 * The level_result event, plus the pass bonus the first time the level is passed. Write these with
 * one appendEvents call. A practice set (or a mock paper) writes no result, no stars and no unlocking when it ends; its
 * only event is the daily bonus named by `dailyBonus` (the session writer says it is due), written
 * when the set was answered at least once and ended with `CONFIG.daily.bonusMinShare` of its marks.
 */
export function eventsForCompletion(
  s: SessionState,
  learner: Learner,
  alreadyPassed: boolean,
  { dailyBonus }: { dailyBonus?: DailyBonusReason | undefined } = {},
): StoredEvent[] {
  if (isPracticeLevel(s.plan.levelId) || isMockLevel(s.plan.levelId)) {
    const last = s.attempts[s.attempts.length - 1];
    const { score, max } = summary(s);
    if (!dailyBonus || !last || max <= 0 || score / max < CONFIG.daily.bonusMinShare) return [];
    const amount = dailyBonus === 'mission_bonus' ? CONFIG.daily.bonus.mission : CONFIG.daily.bonus.challenge;
    return [{ learnerId: learner.id, courseId: learner.courseId, type: 'xp', at: last.at, payload: { amount, reason: dailyBonus } }];
  }
  const result = summary(s);
  const at = s.attempts[s.attempts.length - 1]?.at ?? s.startedAt;
  const common = { learnerId: learner.id, courseId: learner.courseId, at };
  const events: StoredEvent[] = [
    {
      ...common,
      type: 'level_result',
      payload: {
        sessionId: s.plan.sessionId,
        levelId: s.plan.levelId,
        score: result.score,
        max: result.max,
        passed: result.passed,
        stars: result.stars,
        questionIds: s.plan.questions.map((q) => q.id),
      },
    },
  ];
  if (result.passed && !alreadyPassed) {
    const challenge = s.plan.levelKind === 'challenge';
    events.push({
      ...common,
      type: 'xp',
      payload: {
        amount: challenge ? XP.challengePass : XP.levelPass,
        reason: challenge ? 'challenge_pass' : 'level_pass',
      },
    });
  }
  return events;
}
