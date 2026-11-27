import { describe, expect, it } from 'vitest';
import { correctedCount, openMistakes } from '@/learning/mistakes';
import { countedEvents } from '@/learning/mockLog';
import { mockLevelId } from '@/learning/practiceId';
import { deriveProgress } from '@/learning/progress';
import { deriveStats } from '@/learning/stats';
import type { StoredEvent } from '@/storage/types';

const L = 'learner-1';
const TZ = 'Asia/Kolkata';
const T0 = Date.UTC(2026, 9, 24, 4, 0, 0);

function attempt(at: number, sessionId: string, levelId: string, questionId: string, correct: boolean): StoredEvent<'attempt'> {
  return {
    learnerId: L,
    courseId: 'Q',
    type: 'attempt',
    at,
    payload: {
      sessionId,
      levelId,
      questionId,
      templateId: 'Q06.t',
      topicId: 'Q06',
      conceptId: 'c1',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: correct ? 'a' : 'b' },
      result: { correct, score: correct ? 1 : 0, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  };
}

const xp = (at: number, amount: number): StoredEvent<'xp'> => ({ learnerId: L, courseId: 'Q', type: 'xp', at, payload: { amount, reason: 'answer' } });
const submitted = (at: number): StoredEvent<'mock_submitted'> => ({ learnerId: L, courseId: 'Q', type: 'mock_submitted', at, payload: { mockId: 'm1', reason: 'submit', at } });

/** One mock handed in twice (two tabs, no lock): each hand-in wrote its own batch. */
function twiceHandedIn(): StoredEvent[] {
  const level = mockLevelId('m1');
  const batch = (at: number) => [submitted(at), attempt(at, 'm1', level, 'qa', true), xp(at, 15), attempt(at, 'm1', level, 'qb', false)];
  return [
    {
      learnerId: L,
      courseId: 'Q',
      type: 'mock_started',
      at: T0,
      payload: { mockId: 'm1', kind: 'sprint', courseId: 'Q', seed: 's', questionIds: ['qa', 'qb', 'qc'], startedAt: T0, deadline: T0 + 216_000, isFull: false },
    },
    ...batch(T0 + 1000),
    ...batch(T0 + 1200),
    // Practice afterwards, at the same moment as nothing above: always counted.
    attempt(T0 + 5000, 'p1', 'practice:topic:Q06', 'qx', true),
    xp(T0 + 5000, 15),
  ];
}

describe('countedEvents', () => {
  it('drops a second hand-in of a mock and the batch written with it', () => {
    const kept = countedEvents(twiceHandedIn());
    expect(kept.map((e) => [e.type, e.at])).toEqual([
      ['mock_started', T0],
      ['mock_submitted', T0 + 1000],
      ['attempt', T0 + 1000],
      ['xp', T0 + 1000],
      ['attempt', T0 + 1000],
      ['attempt', T0 + 5000],
      ['xp', T0 + 5000],
    ]);
  });

  it('returns the log itself when there is no mock', () => {
    const log = [attempt(T0, 'p1', 'practice:topic:Q06', 'qx', true)];
    expect(countedEvents(log)).toBe(log);
  });

  it('drops a mock attempt with no hand-in before it', () => {
    expect(countedEvents([attempt(T0, 'm9', mockLevelId('m9'), 'qa', true)])).toEqual([]);
  });

  it('a mock handed in twice counts once in mastery, xp, stats and mistakes', () => {
    const log = twiceHandedIn();
    const p = deriveProgress(log, T0 + 10_000, { courseId: 'Q', tz: TZ });
    expect(p.conceptMastery['Q06:c1']?.attempts).toBe(3);
    expect(p.xpTotal).toBe(30);
    expect(p.openMistakes.map((m) => m.questionId)).toEqual(['qb']);

    const stats = deriveStats(log, L, TZ);
    expect(stats.byPaper.Q).toMatchObject({ answered: 3, correct: 2 });
    expect(stats.activity.find((a) => a.levelId === mockLevelId('m1'))).toMatchObject({ score: 1, max: 3, mock: { net: 0.75 } });

    expect(openMistakes(log, 'Q').map((m) => m.questionId)).toEqual(['qb']);
    expect(correctedCount(log, 'Q')).toBe(0);
  });
});
