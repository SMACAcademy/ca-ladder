import { describe, expect, it } from 'vitest';
import type { CourseId } from '@/content/types';
import { deriveStats } from '@/learning/stats';
import type { StoredEvent } from '@/storage/types';

const TZ = 'Asia/Kolkata';
const L = 'learner-1';
/** 2026-10-17 10:00 UTC = 15:30 in Kolkata. */
const NOW = Date.UTC(2026, 9, 17, 10, 0, 0);
const HOUR = 3_600_000;

function attempt(
  at: number,
  courseId: CourseId,
  correct: boolean,
  { sessionId = 's1', levelId = `${courseId}01.L03`, learnerId = L }: { sessionId?: string; levelId?: string; learnerId?: string } = {},
): StoredEvent<'attempt'> {
  return {
    learnerId,
    courseId,
    type: 'attempt',
    at,
    payload: {
      sessionId,
      levelId,
      questionId: `q-${at}`,
      templateId: 't1',
      conceptId: 'c1',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct, score: correct ? 1 : 0, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  };
}

function levelResult(at: number, levelId: string, courseId: CourseId = 'A', sessionId = `s-${at}`): StoredEvent<'level_result'> {
  return {
    learnerId: L,
    courseId,
    type: 'level_result',
    at,
    payload: { sessionId, levelId, score: 4, max: 5, passed: true, stars: 2, questionIds: [] },
  };
}

function xp(at: number, amount: number): StoredEvent<'xp'> {
  return { learnerId: L, courseId: 'A', type: 'xp', at, payload: { amount, reason: 'answer' } };
}

describe('deriveStats', () => {
  it('is empty with no events', () => {
    const stats = deriveStats([], L, TZ);
    expect(stats.answered).toBe(0);
    expect(stats.correct).toBe(0);
    expect(stats.accuracy).toBeNull();
    for (const id of ['A', 'L', 'Q', 'E'] as const) {
      expect(stats.byPaper[id]).toEqual({ answered: 0, correct: 0, accuracy: null });
    }
    expect(stats.activity).toEqual([]);
    expect(stats.xpByDay).toEqual({});
  });

  it('counts answers and accuracy in total and per paper', () => {
    const stats = deriveStats(
      [attempt(NOW, 'A', true), attempt(NOW + 1, 'A', true), attempt(NOW + 2, 'A', false), attempt(NOW + 3, 'Q', false)],
      L,
      TZ,
    );
    expect(stats.answered).toBe(4);
    expect(stats.correct).toBe(2);
    expect(stats.accuracy).toBe(0.5);
    expect(stats.byPaper.A.answered).toBe(3);
    expect(stats.byPaper.A.correct).toBe(2);
    expect(stats.byPaper.A.accuracy).toBeCloseTo(0.667, 3);
    expect(stats.byPaper.Q).toEqual({ answered: 1, correct: 0, accuracy: 0 });
    expect(stats.byPaper.L.accuracy).toBeNull();
    expect(stats.byPaper.E.accuracy).toBeNull();
  });

  it('lists every level result, newest first', () => {
    const stats = deriveStats(
      [levelResult(NOW, 'A06.L03'), attempt(NOW + 1, 'A', true), levelResult(NOW + 2 * HOUR, 'Q05.L04', 'Q'), levelResult(NOW + HOUR, 'A06.L04')],
      L,
      TZ,
    );
    expect(stats.activity.map((a) => a.levelId)).toEqual(['Q05.L04', 'A06.L04', 'A06.L03']);
    expect(stats.activity[0]).toEqual({
      at: NOW + 2 * HOUR,
      courseId: 'Q',
      levelId: 'Q05.L04',
      score: 4,
      max: 5,
      stars: 2,
      passed: true,
    });
  });

  it('counts only the requested learner', () => {
    const other = 'learner-2';
    const stats = deriveStats(
      [
        attempt(NOW, 'A', true),
        attempt(NOW + 1, 'A', true, { learnerId: other }),
        attempt(NOW + 2, 'Q', false, { learnerId: other }),
        { ...levelResult(NOW + 3, 'A06.L03'), learnerId: other },
        { ...xp(NOW + 4, 10), learnerId: other },
        xp(NOW + 5, 5),
      ],
      L,
      TZ,
    );
    expect(stats.answered).toBe(1);
    expect(stats.correct).toBe(1);
    expect(stats.byPaper.Q.answered).toBe(0);
    expect(stats.activity).toEqual([]);
    expect(stats.xpByDay).toEqual({ '2026-10-17': 5 });
  });

  it('counts an attempt in a paper outside the exam nowhere, so the papers add up to the totals', () => {
    const stray = { ...attempt(NOW + 1, 'A', true), courseId: 'Z' as CourseId };
    const stats = deriveStats([attempt(NOW, 'A', false), stray], L, TZ);
    expect(stats.answered).toBe(1);
    expect(stats.correct).toBe(0);
    expect(stats.byPaper.A).toEqual({ answered: 1, correct: 0, accuracy: 0 });
    expect(Object.keys(stats.byPaper)).toEqual(['A', 'L', 'Q', 'E']);
  });

  it('turns a practice session into one activity item from its attempts', () => {
    const smart = { sessionId: 'p1', levelId: 'practice:smart:A' };
    const stats = deriveStats(
      [attempt(NOW, 'A', true, smart), attempt(NOW + 1000, 'A', false, smart), attempt(NOW + 2000, 'A', true, smart)],
      L,
      TZ,
    );
    expect(stats.activity).toEqual([
      { at: NOW + 2000, courseId: 'A', levelId: 'practice:smart:A', score: 2, max: 3, stars: 0, passed: true },
    ]);
  });

  it('fails a practice session below half right', () => {
    const fresh = { sessionId: 'p1', levelId: 'practice:fresh:A' };
    const stats = deriveStats([attempt(NOW, 'A', true, fresh), attempt(NOW + 1, 'A', false, fresh), attempt(NOW + 2, 'A', false, fresh)], L, TZ);
    expect(stats.activity[0]).toMatchObject({ score: 1, max: 3, passed: false });
  });

  it('merges practice sessions and ladder levels newest first', () => {
    const smart = { sessionId: 'p1', levelId: 'practice:smart:A' };
    const marathon = { sessionId: 'p2', levelId: 'practice:marathon:Q' };
    const stats = deriveStats(
      [
        attempt(NOW, 'A', true, smart),
        attempt(NOW + 1000, 'A', true, smart),
        levelResult(NOW + HOUR, 'A06.L03'),
        attempt(NOW + 2 * HOUR, 'Q', false, marathon),
        attempt(NOW + 3 * HOUR, 'Q', true, marathon),
      ],
      L,
      TZ,
    );
    expect(stats.activity.map((a) => [a.levelId, a.at])).toEqual([
      ['practice:marathon:Q', NOW + 3 * HOUR],
      ['A06.L03', NOW + HOUR],
      ['practice:smart:A', NOW + 1000],
    ]);
    expect(stats.activity[0]).toMatchObject({ courseId: 'Q', score: 1, max: 2 });
  });

  it('gives a ladder level with attempts and a result exactly one item', () => {
    const ladder = { sessionId: 'l1', levelId: 'A06.L03' };
    const stats = deriveStats(
      [attempt(NOW, 'A', true, ladder), attempt(NOW + 1, 'A', false, ladder), levelResult(NOW + 2, 'A06.L03', 'A', 'l1')],
      L,
      TZ,
    );
    expect(stats.activity).toHaveLength(1);
    expect(stats.activity[0]).toMatchObject({ levelId: 'A06.L03', score: 4, max: 5, stars: 2 });
  });

  it('shows a handed-in mock paper as one item at its hand-in, with right answers of its questions and the net mark', () => {
    const mock = { sessionId: 'm1', levelId: 'mock:m1' };
    const started: StoredEvent<'mock_started'> = {
      learnerId: L,
      courseId: 'Q',
      type: 'mock_started',
      at: NOW,
      payload: { mockId: 'm1', kind: 'sprint', courseId: 'Q', seed: 's', questionIds: ['a', 'b', 'c', 'd', 'e'], startedAt: NOW, deadline: NOW + HOUR, isFull: false },
    };
    const open: StoredEvent<'mock_started'> = { ...started, payload: { ...started.payload, mockId: 'm2' } };
    const stats = deriveStats(
      [
        started,
        open,
        { learnerId: L, courseId: 'Q', type: 'mock_submitted', at: NOW + 600, payload: { mockId: 'm1', reason: 'submit', at: NOW + 600 } },
        attempt(NOW + 600, 'Q', true, mock),
        attempt(NOW + 600, 'Q', true, mock),
        attempt(NOW + 600, 'Q', false, mock),
      ],
      L,
      TZ,
    );
    expect(stats.byPaper.Q).toMatchObject({ answered: 3, correct: 2 });
    expect(stats.activity).toEqual([
      { at: NOW + 600, courseId: 'Q', levelId: 'mock:m1', score: 2, max: 5, stars: 0, passed: false, mock: { kind: 'sprint', isFull: false, net: 1.75 } },
    ]);
  });

  it('counts only a full or practice paper as passed, at the pass share of its questions; no other kind passes', () => {
    const mock = { sessionId: 'm1', levelId: 'mock:m1' };
    const startedAs = (kind: 'full' | 'sprint'): StoredEvent<'mock_started'> => ({
      learnerId: L,
      courseId: 'Q',
      type: 'mock_started',
      at: NOW,
      payload: { mockId: 'm1', kind, courseId: 'Q', seed: 's', questionIds: ['a', 'b', 'c', 'd', 'e'], startedAt: NOW, deadline: NOW + HOUR, isFull: false },
    });
    // 2 right of 5 is a net of 2: exactly the 40% pass line.
    const log = (kind: 'full' | 'sprint') => [
      startedAs(kind),
      { learnerId: L, courseId: 'Q', type: 'mock_submitted', at: NOW + 600, payload: { mockId: 'm1', reason: 'submit', at: NOW + 600 } } as StoredEvent,
      attempt(NOW + 600, 'Q', true, mock),
      attempt(NOW + 600, 'Q', true, mock),
    ];
    expect(deriveStats(log('full'), L, TZ).activity[0]).toMatchObject({ passed: true, mock: { kind: 'full', net: 2 } });
    expect(deriveStats(log('sprint'), L, TZ).activity[0]).toMatchObject({ passed: false, mock: { kind: 'sprint', net: 2 } });
  });

  it('sums xp per local day', () => {
    // 15:30 and 20:30 in Kolkata are the same day; 02:30 the next morning is not.
    const stats = deriveStats([xp(NOW, 10), xp(NOW + 5 * HOUR, 5), xp(NOW + 11 * HOUR, 7)], L, TZ);
    expect(stats.xpByDay).toEqual({ '2026-10-17': 15, '2026-10-18': 7 });
  });
});
