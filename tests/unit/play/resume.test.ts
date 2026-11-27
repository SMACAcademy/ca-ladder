import { describe, expect, it } from 'vitest';
import { XP } from '@/learning/xp';
import { attemptsOfSession, dailyGoalBonus, dayReadStart, nextAttemptNo, resumableSession } from '@/play/resume';
import type { EventPayload, Learner, StoredEvent } from '@/storage/types';

const learner: Learner = { id: 'L1', nickname: 'Asha', courseId: 'A', createdAt: 0, dailyGoalXp: 50, avatar: 0 };
const TZ = 'Asia/Kolkata';
const NOON = Date.UTC(2026, 9, 18, 6, 30); // 12:00 in Kolkata

function ev<T extends StoredEvent['type']>(type: T, payload: EventPayload[T], at: number): StoredEvent<T> {
  return { learnerId: 'L1', courseId: 'A', type, at, payload };
}

function started(sessionId: string, levelId: string, at: number) {
  return ev('session_started', { sessionId, levelId, seed: sessionId, questionIds: ['q1', 'q2'] }, at);
}

function attempt(sessionId: string, questionId: string, at: number) {
  return ev(
    'attempt',
    {
      sessionId,
      levelId: 'A09.L03',
      questionId,
      templateId: 't',
      conceptId: 'c',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct: true, score: 1, maxScore: 1 },
      hintsUsed: 1,
      ms: 1200,
    },
    at,
  );
}

function result(sessionId: string, levelId: string, at: number) {
  return ev('level_result', { sessionId, levelId, score: 1, max: 2, passed: false, stars: 0, questionIds: [] }, at);
}

function xp(amount: number, at: number, reason: EventPayload['xp']['reason'] = 'answer') {
  return ev('xp', { amount, reason }, at);
}

describe('resumableSession', () => {
  it('finds the newest unfinished run of the level, even when another level was started later', () => {
    const events = [started('s1', 'A09.L03', 1), started('s2', 'A09.L03', 2), started('s3', 'A09.L04', 3)];
    expect(resumableSession(events, 'A09.L03')?.sessionId).toBe('s2');
  });

  it('skips finished and abandoned runs', () => {
    const events = [
      started('s1', 'A09.L03', 1),
      result('s1', 'A09.L03', 2),
      started('s2', 'A09.L03', 3),
      ev('session_abandoned', { sessionId: 's2' }, 4),
    ];
    expect(resumableSession(events, 'A09.L03')).toBeNull();
  });

  it('never resumes a practice set', () => {
    const events = [started('p1', 'practice:concept:A09:c1', 1)];
    expect(resumableSession(events, 'practice:concept:A09:c1')).toBeNull();
  });

  it('never resumes a mock paper as a level', () => {
    expect(resumableSession([started('m1', 'mock:m1', 1)], 'mock:m1')).toBeNull();
  });
});

describe('attemptsOfSession', () => {
  it('rebuilds the attempts of one session with their times', () => {
    const events = [attempt('s1', 'q1', 10), attempt('other', 'q9', 11), attempt('s1', 'q2', 12)];
    expect(attemptsOfSession(events, 's1')).toEqual([
      { questionId: 'q1', response: { kind: 'mcq', option: 'a' }, result: { correct: true, score: 1, maxScore: 1 }, hintsUsed: 1, ms: 1200, at: 10 },
      { questionId: 'q2', response: { kind: 'mcq', option: 'a' }, result: { correct: true, score: 1, maxScore: 1 }, hintsUsed: 1, ms: 1200, at: 12 },
    ]);
  });
});

describe('nextAttemptNo', () => {
  it('counts finished runs of the level', () => {
    const events = [started('L1:A09.L03:0', 'A09.L03', 1), result('L1:A09.L03:0', 'A09.L03', 2), result('x', 'A09.L04', 3)];
    expect(nextAttemptNo(events, 'L1', 'A09.L03')).toBe(1);
  });

  it('moves past session ids already used by unfinished or abandoned runs', () => {
    const events = [
      started('L1:A09.L03:0', 'A09.L03', 1),
      ev('session_abandoned', { sessionId: 'L1:A09.L03:0' }, 2),
      started('L1:A09.L03:1', 'A09.L03', 3),
    ];
    expect(nextAttemptNo(events, 'L1', 'A09.L03')).toBe(2);
  });
});

describe('dailyGoalBonus', () => {
  it('adds the bonus when the new xp reaches the goal', () => {
    const bonus = dailyGoalBonus([xp(40, NOON - 1000)], [xp(15, NOON)], learner, NOON, TZ);
    expect(bonus).toEqual({ learnerId: 'L1', courseId: 'A', type: 'xp', at: NOON, payload: { amount: XP.dailyGoalBonus, reason: 'daily_goal' } });
  });

  it('adds nothing while the goal is not reached', () => {
    expect(dailyGoalBonus([xp(20, NOON - 1000)], [xp(15, NOON)], learner, NOON, TZ)).toBeNull();
  });

  it('adds nothing when the goal was already reached today', () => {
    expect(dailyGoalBonus([xp(50, NOON - 1000)], [xp(15, NOON)], learner, NOON, TZ)).toBeNull();
  });

  it('adds nothing twice in a day', () => {
    const earlier = [xp(30, NOON - 2000), xp(XP.dailyGoalBonus, NOON - 1000, 'daily_goal')];
    expect(dailyGoalBonus(earlier, [xp(15, NOON)], { ...learner, dailyGoalXp: 100 }, NOON, TZ)).toBeNull();
  });

  it('ignores xp from earlier days', () => {
    const yesterday = NOON - 24 * 60 * 60 * 1000;
    expect(dailyGoalBonus([xp(45, yesterday)], [xp(15, NOON)], learner, NOON, TZ)).toBeNull();
  });

  it('reads from before local midnight', () => {
    const start = dayReadStart(NOON);
    expect(start).toBeLessThanOrEqual(NOON - 24 * 60 * 60 * 1000);
  });
});
