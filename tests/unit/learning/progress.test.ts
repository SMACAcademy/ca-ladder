import { describe, expect, it } from 'vitest';
import type { CourseId, Difficulty } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { mockLevelId } from '@/learning/practiceId';
import { dayKey, deriveProgress, topicStarted } from '@/learning/progress';
import type { StoredEvent } from '@/storage/types';

const TZ = 'Asia/Kolkata';
const L = 'learner-1';
/** 2026-10-17 10:00 UTC = 15:30 in Kolkata. */
const NOW = Date.UTC(2026, 9, 17, 10, 0, 0);

function xp(at: number, amount: number, courseId: CourseId = 'A'): StoredEvent<'xp'> {
  return { learnerId: L, courseId, type: 'xp', at, payload: { amount, reason: 'answer' } };
}

function levelResult(
  at: number,
  levelId: string,
  score: number,
  max: number,
  stars: 0 | 1 | 2 | 3,
  passed: boolean,
  courseId: CourseId = 'A',
  sessionId = `s-${levelId}-${at}`,
): StoredEvent<'level_result'> {
  return {
    learnerId: L,
    courseId,
    type: 'level_result',
    at,
    payload: { sessionId, levelId, score, max, passed, stars, questionIds: [] },
  };
}

function attempt(
  at: number,
  sessionId: string,
  difficulty: Difficulty,
  score: number,
  maxScore: number,
  conceptId = 'c1',
  courseId: CourseId = 'A',
  topicId: string | null = 'A01',
  hintsUsed = 0,
  templateId = 't1',
  questionId = `q-${at}`,
): StoredEvent<'attempt'> {
  return {
    learnerId: L,
    courseId,
    type: 'attempt',
    at,
    payload: {
      sessionId,
      levelId: 'A01-L1',
      questionId,
      templateId,
      ...(topicId === null ? {} : { topicId }),
      conceptId,
      kind: 'numeric',
      difficulty,
      response: { kind: 'numeric', text: '1' },
      result: { correct: score === maxScore, score, maxScore },
      hintsUsed,
      ms: 1000,
    },
  };
}

function started(
  at: number,
  sessionId: string,
  levelId = 'A01-L1',
  courseId: CourseId = 'A',
): StoredEvent<'session_started'> {
  return {
    learnerId: L,
    courseId,
    type: 'session_started',
    at,
    payload: { sessionId, levelId, seed: 'seed', questionIds: ['q1', 'q2', 'q3', 'q4'] },
  };
}

function review(
  at: number,
  cardId: string,
  state: 'new' | 'learning' | 'known',
  nextDue: number,
  interval: number,
): StoredEvent<'card_review'> {
  return {
    learnerId: L,
    courseId: 'A',
    type: 'card_review',
    at,
    payload: { cardId, topicId: 'A01', grade: 'good', nextDue, interval, state },
  };
}

/** A moment at 06:00 UTC (11:30 Kolkata) `n` days before the day of NOW. */
const daysAgo = (n: number) => Date.UTC(2026, 9, 17 - n, 6, 0, 0);

describe('dayKey', () => {
  it('uses the local day in the given timezone', () => {
    // 19:00 UTC on 16 Oct is 00:30 on 17 Oct in Kolkata.
    const ts = Date.UTC(2026, 9, 16, 19, 0, 0);
    expect(dayKey(ts, TZ)).toBe('2026-10-17');
    expect(dayKey(ts, 'UTC')).toBe('2026-10-16');
  });
});

describe('invalid timestamps', () => {
  it('dayKey returns an empty string instead of throwing', () => {
    expect(dayKey(Number.NaN, TZ)).toBe('');
    expect(dayKey(Infinity, TZ)).toBe('');
    expect(dayKey(9e15, TZ)).toBe('');
  });

  it('deriveProgress skips events it cannot place on a day', () => {
    const p = deriveProgress([xp(NOW - 1000, 10), xp(Number.NaN, 500), xp(9e15, 500)], NOW, { tz: TZ });
    expect(p.xpTotal).toBe(10);
    expect(p.streak).toBe(1);
  });
});

describe('deriveProgress', () => {
  it('derives xp, stars and best score per level', () => {
    const events = [
      xp(NOW - 2000, 10),
      xp(NOW - 1000, 5),
      levelResult(NOW - 5000, 'A01-L1', 6, 10, 1, false),
      levelResult(NOW - 4000, 'A01-L1', 9, 10, 3, true),
      levelResult(NOW - 3000, 'A01-L1', 7, 10, 2, true),
      levelResult(NOW - 2500, 'A01-L2', 3, 5, 1, false),
    ];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.xpTotal).toBe(15);
    expect(p.xpToday).toBe(15);
    expect(p.levels['A01-L1']).toEqual({
      levelId: 'A01-L1',
      bestScore: 0.9,
      stars: 3,
      passed: true,
      attempts: 3,
      lastAt: NOW - 3000,
    });
    expect(p.levels['A01-L2']).toMatchObject({ bestScore: 0.6, stars: 1, passed: false, attempts: 1 });
    expect(p.personalBests).toEqual({ 'A01-L1': 9, 'A01-L2': 3 });
  });

  it('never reports negative xp', () => {
    const p = deriveProgress([xp(NOW - 1000, -30), xp(NOW - 500, 10)], NOW, { tz: TZ });
    expect(p.xpTotal).toBe(0);
    expect(p.xpToday).toBe(0);
  });

  it('counts only xp from today in xpToday, using the local day', () => {
    // 18:45 UTC on 16 Oct is 00:15 on 17 Oct in Kolkata (today); 18:15 UTC is 23:45 on 16 Oct (yesterday).
    const events = [xp(Date.UTC(2026, 9, 16, 18, 45), 20), xp(Date.UTC(2026, 9, 16, 18, 15), 40)];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.xpTotal).toBe(60);
    expect(p.xpToday).toBe(20);
  });

  it('streak counts consecutive local days and survives today being empty', () => {
    const events = [xp(daysAgo(1), 10), xp(daysAgo(2), 12), levelResult(daysAgo(3), 'A01-L1', 1, 5, 0, false)];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.streak).toBe(3);
    expect(p.lastActiveDay).toBe('2026-10-16');
  });

  it('streak includes today once today qualifies', () => {
    const p = deriveProgress([xp(daysAgo(1), 10), xp(NOW - 1000, 10)], NOW, { tz: TZ });
    expect(p.streak).toBe(2);
    expect(p.lastActiveDay).toBe('2026-10-17');
  });

  it('a missed day is covered by the freeze the learner starts with', () => {
    const events = [xp(daysAgo(2), 10), xp(daysAgo(3), 10), xp(daysAgo(4), 10)];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.streak).toBe(3);
    // The freeze held is being used on yesterday, so none is shown as saved.
    expect(p.streakState.freezes).toBe(0);
    expect(p.lastActiveDay).toBe('2026-10-15');
  });

  it('streak breaks after more missed days than freezes', () => {
    const events = [xp(daysAgo(3), 10), xp(daysAgo(4), 10), xp(daysAgo(5), 10)];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.streak).toBe(0);
    expect(p.streakState.repair).toMatchObject({ length: 3, needed: 15 });
    expect(p.lastActiveDay).toBe('2026-10-14');
  });

  it('xpByDay holds the last 7 days', () => {
    const events = [xp(daysAgo(0), 7), xp(daysAgo(2), 30, 'L'), xp(daysAgo(2), 5), xp(daysAgo(6), 11), xp(daysAgo(7), 99)];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(Object.keys(p.xpByDay)).toEqual([
      '2026-10-11',
      '2026-10-12',
      '2026-10-13',
      '2026-10-14',
      '2026-10-15',
      '2026-10-16',
      '2026-10-17',
    ]);
    expect(Object.values(p.xpByDay)).toEqual([11, 0, 0, 0, 35, 0, 7]);
  });

  it('answers given in the other papers (foreignAnswers) count towards a repair', () => {
    const lost = [xp(daysAgo(9), 10), xp(daysAgo(8), 10), xp(daysAgo(7), 10), xp(daysAgo(0), 10)];
    const own = deriveProgress(lost, NOW, { courseId: 'A', tz: TZ });
    expect(own.streak).toBe(1);
    expect(own.streakState.repair).toMatchObject({ length: 3, answersToday: 0 });
    const day = dayKey(daysAgo(0), TZ);
    const short = deriveProgress(lost, NOW, { courseId: 'A', tz: TZ, foreignAnswers: { [day]: 14 } });
    expect(short.streakState.repair).toMatchObject({ length: 3, answersToday: 14 });
    const p = deriveProgress(lost, NOW, { courseId: 'A', tz: TZ, foreignAnswers: { [day]: 15 } });
    expect(p.streak).toBe(4);
    expect(p.streakState.repair).toBeNull();
  });

  it('a day with under 10 xp and no level result does not qualify', () => {
    const p = deriveProgress([xp(daysAgo(1), 9), xp(daysAgo(2), 10)], NOW, { tz: TZ });
    expect(p.streak).toBe(1);
    expect(p.lastActiveDay).toBe('2026-10-15');
    expect(deriveProgress([], NOW, { tz: TZ })).toMatchObject({ streak: 0, lastActiveDay: null, xpTotal: 0 });
  });

  it('adds up several small xp events on one local day', () => {
    // 19:00 UTC on 16 Oct and 14:00 UTC on 17 Oct are both 17 Oct in Kolkata.
    const events = [xp(Date.UTC(2026, 9, 16, 19, 0), 5), xp(Date.UTC(2026, 9, 17, 4, 0), 5)];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.streak).toBe(1);
    expect(p.lastActiveDay).toBe('2026-10-17');
  });

  it('resumes an unfinished level session', () => {
    const events = [
      started(NOW - 5000, 's1'),
      attempt(NOW - 4000, 's1', 'easy', 1, 1),
      attempt(NOW - 3000, 's1', 'easy', 0, 1),
      attempt(NOW - 2000, 's1', 'easy', 1, 1),
    ];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.openSession).toEqual({
      sessionId: 's1',
      levelId: 'A01-L1',
      seed: 'seed',
      questionIds: ['q1', 'q2', 'q3', 'q4'],
      answered: 3,
      startedAt: NOW - 5000,
    });
  });

  it('openSession is cleared by a level_result', () => {
    const events = [
      started(NOW - 5000, 's1'),
      attempt(NOW - 4000, 's1', 'easy', 1, 1),
      levelResult(NOW - 3000, 'A01-L1', 1, 1, 3, true, 'A', 's1'),
    ];
    expect(deriveProgress(events, NOW, { tz: TZ }).openSession).toBeNull();
  });

  it('openSession is cleared by session_abandoned', () => {
    const events: StoredEvent[] = [
      started(NOW - 5000, 's1'),
      attempt(NOW - 4000, 's1', 'easy', 1, 1),
      { learnerId: L, courseId: 'A', type: 'session_abandoned', at: NOW - 3000, payload: { sessionId: 's1' } },
    ];
    expect(deriveProgress(events, NOW, { tz: TZ }).openSession).toBeNull();
  });

  it('openSession is the most recent unfinished session', () => {
    const events = [
      started(NOW - 9000, 's1'),
      started(NOW - 5000, 's2', 'A01-L2'),
      attempt(NOW - 4000, 's2', 'easy', 1, 1),
    ];
    const p = deriveProgress(events, NOW, { tz: TZ });
    expect(p.openSession).toMatchObject({ sessionId: 's2', levelId: 'A01-L2', answered: 1 });
  });

  it('a practice set is never the open session, even when started after a level run', () => {
    const events = [
      started(NOW - 9000, 's1'),
      started(NOW - 5000, 'p1', 'practice:concept:A01:c1'),
      attempt(NOW - 4000, 'p1', 'easy', 1, 1),
    ];
    expect(deriveProgress(events, NOW, { tz: TZ }).openSession).toMatchObject({ sessionId: 's1', levelId: 'A01-L1' });
    expect(deriveProgress(events.slice(1), NOW, { tz: TZ }).openSession).toBeNull();
  });

  it('answeredCorrectly holds the questions answered right at least once', () => {
    const events = [
      attempt(NOW - 3000, 's1', 'easy', 0, 1, 'c1', 'A', 'A01', 0, 't1', 'q-wrong'),
      attempt(NOW - 2000, 's1', 'easy', 1, 1, 'c1', 'A', 'A01', 0, 't1', 'q-right'),
      attempt(NOW - 1000, 's2', 'easy', 0, 1, 'c1', 'A', 'A01', 0, 't1', 'q-right'),
      attempt(NOW - 500, 's3', 'easy', 1, 1, 'c1', 'Q', 'Q01', 0, 't1', 'q-other-course'),
    ];
    expect(deriveProgress(events, NOW, { courseId: 'A', tz: TZ }).answeredCorrectly).toEqual({ 'q-right': true });
  });

  it('concept keys are per topic', () => {
    const events = [
      attempt(1000, 's1', 'easy', 1, 1, 'c1', 'A', 'A09'),
      attempt(2000, 's1', 'easy', 1, 1, 'c1', 'A', 'Q05'),
      attempt(3000, 's1', 'easy', 0, 1, 'c1', 'A', 'Q05'),
    ];
    const { conceptMastery } = deriveProgress(events, NOW, { tz: TZ });
    expect(Object.keys(conceptMastery).sort()).toEqual(['A09:c1', 'Q05:c1']);
    expect(conceptMastery['A09:c1']).toMatchObject({ key: 'A09:c1', attempts: 1, raw: 8, lastAt: 1000 });
    // 8 gained, then 10 lost and clamped at zero.
    expect(conceptMastery['Q05:c1']).toMatchObject({ key: 'Q05:c1', attempts: 2, raw: 0, lastAt: 3000 });
  });

  it('derives topic for legacy attempts', () => {
    const events = [
      attempt(1000, 's1', 'easy', 1, 1, 'c1', 'A', null, 0, 'A09.slm-annual'),
      attempt(2000, 's1', 'easy', 1, 1, 'c1', 'A', 'A09'),
      attempt(2500, 's1', 'easy', 1, 1, 'c9', 'A', null, 0, 'hw', 'hw:A03:12'),
      // No topic anywhere: cannot be keyed, so it is left out.
      attempt(3000, 's1', 'easy', 1, 1, 'c1', 'A', null),
    ];
    const { conceptMastery } = deriveProgress(events, NOW, { tz: TZ });
    expect(Object.keys(conceptMastery).sort()).toEqual(['A03:c9', 'A09:c1']);
    expect(conceptMastery['A03:c9']?.attempts).toBe(1);
    expect(conceptMastery['A09:c1']?.attempts).toBe(2);
  });

  it('mastery follows the attempts in time order, tapering and using hints', () => {
    const events = [
      attempt(NOW - 1000, 's1', 'medium', 1, 1, 'c1', 'A', 'A01', 1),
      attempt(NOW - 3000, 's1', 'easy', 1, 1),
      attempt(NOW - 2000, 's1', 'complex', 0, 2),
    ];
    const m = deriveProgress(events, NOW, { tz: TZ }).conceptMastery['A01:c1'];
    // 8, then 8 - 10 -> 0, then 12 x 0.75
    expect(m?.raw).toBeCloseTo(9, 10);
    expect(m?.value).toBeCloseTo(9, 10);
    expect(m?.fading).toBe(false);
    expect(m?.attempts).toBe(3);
  });

  it('value decays from the last attempt while raw stays', () => {
    const days = CONFIG.mastery.decayGraceDays + 4;
    const events = [attempt(NOW - days * 86400000, 's1', 'complex', 1, 1)];
    const m = deriveProgress(events, NOW, { tz: TZ }).conceptMastery['A01:c1'];
    expect(m?.raw).toBe(16);
    expect(m?.value).toBeCloseTo(16 - 4, 10);
    expect(m?.fading).toBe(true);
  });

  it('tracks the latest card review per card', () => {
    const p = deriveProgress(
      [
        review(1000, 'k1', 'learning', 5000, 1),
        review(2000, 'k1', 'known', 9000, 4),
        review(1500, 'k2', 'new', 3000, 0),
      ],
      NOW,
      { tz: TZ },
    );
    expect(p.cards).toEqual({
      k1: { state: 'known', due: 9000, interval: 4, topicId: 'A01' },
      k2: { state: 'new', due: 3000, interval: 0, topicId: 'A01' },
    });
  });

  it('deriveProgress separates per-course data from per-learner xp and streak', () => {
    const events = [
      xp(daysAgo(1), 30, 'A'),
      xp(NOW - 1000, 20, 'L'),
      levelResult(NOW - 3000, 'A01-L1', 5, 5, 3, true, 'A'),
      levelResult(NOW - 2000, 'L01-L1', 4, 5, 2, true, 'L'),
      attempt(NOW - 1500, 's1', 'easy', 1, 1, 'ca', 'A'),
      attempt(NOW - 1400, 's2', 'easy', 1, 1, 'cl', 'L'),
      started(NOW - 1300, 'open-l', 'L01-L2', 'L'),
    ];
    const a = deriveProgress(events, NOW, { courseId: 'A', tz: TZ });
    expect(a.xpTotal).toBe(50);
    expect(a.xpToday).toBe(20);
    expect(a.streak).toBe(2);
    expect(Object.keys(a.levels)).toEqual(['A01-L1']);
    expect(Object.keys(a.conceptMastery)).toEqual(['A01:ca']);
    expect(a.personalBests).toEqual({ 'A01-L1': 5 });
    expect(a.openSession).toBeNull();

    const l = deriveProgress(events, NOW, { courseId: 'L', tz: TZ });
    expect(l.xpTotal).toBe(50);
    expect(l.streak).toBe(2);
    expect(Object.keys(l.levels)).toEqual(['L01-L1']);
    expect(l.openSession?.sessionId).toBe('open-l');

    const all = deriveProgress(events, NOW, { tz: TZ });
    expect(Object.keys(all.levels).sort()).toEqual(['A01-L1', 'L01-L1']);
  });

  it('mock attempts never touch ladder progress', () => {
    const mock = (at: number, questionId: string, correct: boolean): StoredEvent<'attempt'> => {
      const a = attempt(at, 'm1', 'easy', correct ? 1 : 0, 1, 'c1', 'Q', 'Q06', 0, 'Q06.t1', questionId);
      return { ...a, payload: { ...a.payload, levelId: mockLevelId('m1'), kind: 'mcq', response: { kind: 'mcq', option: correct ? 'a' : 'b' } } };
    };
    const mockStarted: StoredEvent<'mock_started'> = {
      learnerId: L,
      courseId: 'Q',
      type: 'mock_started',
      at: NOW - 9000,
      payload: { mockId: 'm1', kind: 'full', courseId: 'Q', seed: 's', questionIds: ['qa', 'qb'], startedAt: NOW - 9000, deadline: NOW, isFull: false },
    };
    const events: StoredEvent[] = [
      mockStarted,
      { learnerId: L, courseId: 'Q', type: 'mock_submitted', at: NOW - 5000, payload: { mockId: 'm1', reason: 'submit', at: NOW - 5000 } },
      mock(NOW - 5000, 'qa', true),
      mock(NOW - 5000, 'qb', false),
    ];
    const p = deriveProgress(events, NOW, { courseId: 'Q', tz: TZ });
    expect(p.conceptMastery['Q06:c1']?.attempts).toBe(2);
    expect(p.answeredCorrectly).toEqual({ qa: true });
    expect(p.openMistakes.map((m) => m.questionId)).toEqual(['qb']);
    expect(p.levels).toEqual({});
    expect(Object.values(p.levels).some((l) => l.passed)).toBe(false);
    expect(p.personalBests).toEqual({});
    expect(p.openSession).toBeNull();

    // Even a session_started under a mock level (never written today) is not an open level run.
    const withStart = [...events, { ...started(NOW - 4000, 'm1'), courseId: 'Q' as const, payload: { sessionId: 'm1', levelId: mockLevelId('m1'), seed: 's', questionIds: ['qa', 'qb'] } }];
    expect(deriveProgress(withStart, NOW, { courseId: 'Q', tz: TZ }).openSession).toBeNull();
  });
});

describe('topicStarted', () => {
  it('a topic is started by a level played, a question answered or a card reviewed in it', () => {
    const fresh = deriveProgress([], NOW, { tz: TZ });
    expect(topicStarted(fresh, 'A01')).toBe(false);

    const played = deriveProgress([levelResult(NOW - 3000, 'A01.L01', 0, 5, 0, false, 'A')], NOW, { tz: TZ });
    expect(topicStarted(played, 'A01')).toBe(true);
    expect(topicStarted(played, 'A10')).toBe(false);

    const answered = deriveProgress([attempt(NOW - 1500, 's1', 'easy', 1, 1, 'c1', 'A', 'A01')], NOW, { tz: TZ });
    expect(topicStarted(answered, 'A01')).toBe(true);
    expect(topicStarted(answered, 'A02')).toBe(false);

    const reviewed = deriveProgress([review(1000, 'k1', 'learning', 5000, 1)], NOW, { tz: TZ });
    expect(topicStarted(reviewed, 'A01')).toBe(true);
    expect(topicStarted(reviewed, 'A02')).toBe(false);
  });
});
