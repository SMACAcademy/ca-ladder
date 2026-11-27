import { describe, expect, it } from 'vitest';
import type { Concept } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { conceptKey, topicOfAttempt } from '@/learning/conceptKey';
import { applyAttempt, decay, masteryLabel, topicMastery, weakConcepts, type ConceptMastery } from '@/learning/mastery';
import type { Progress } from '@/learning/progress';

function entry(key: string, value: number, attempts: number, raw = value): ConceptMastery {
  return { key, value, raw, attempts, lastAt: 0, fading: value < raw };
}

function progressOf(conceptMastery: Record<string, ConceptMastery>): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels: {},
    openSession: null,
    conceptMastery,
    answeredCorrectly: {},
    cards: {},
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

const right = { credit: 1, hintsUsed: 0 } as const;

describe('applyAttempt', () => {
  it('tapers gains and penalises misses', () => {
    expect(applyAttempt(0, { ...right, difficulty: 'easy' })).toBe(8);
    expect(applyAttempt(0, { ...right, difficulty: 'complex' })).toBe(16);
    // 12 x 0.75 hint factor x (1 - 50/200)
    expect(applyAttempt(50, { credit: 1, difficulty: 'medium', hintsUsed: 1 })).toBeCloseTo(56.75, 10);
    expect(applyAttempt(80, { ...right, difficulty: 'medium' })).toBeCloseTo(80 + 12 * 0.6, 10);
    expect(applyAttempt(100, { ...right, difficulty: 'complex' })).toBe(100);
    // Three or more hints earn nothing.
    expect(applyAttempt(50, { credit: 1, difficulty: 'medium', hintsUsed: 3 })).toBe(50);
    expect(applyAttempt(50, { credit: 1, difficulty: 'medium', hintsUsed: 7 })).toBe(50);
    // A miss costs the same whatever the difficulty, and never goes under zero.
    expect(applyAttempt(50, { credit: 0, difficulty: 'easy', hintsUsed: 0 })).toBe(40);
    expect(applyAttempt(5, { credit: 0, difficulty: 'complex', hintsUsed: 0 })).toBe(0);
  });

  it('80 % on a format gains 80 % of a full gain and loses 20 % of a full penalty', () => {
    const m = 50;
    const fullGain = applyAttempt(m, { credit: 1, difficulty: 'medium', hintsUsed: 0 }) - m;
    const fullPenalty = m - applyAttempt(m, { credit: 0, difficulty: 'medium', hintsUsed: 0 });
    expect(fullGain).toBeGreaterThan(0);
    expect(fullPenalty).toBe(CONFIG.mastery.wrongPenalty);
    const credit = 0.8;
    const got = applyAttempt(m, { credit, difficulty: 'medium', hintsUsed: 0 });
    expect(got).toBeCloseTo(m + credit * fullGain - (1 - credit) * fullPenalty, 10);
    // 12 x 0.8 x (1 - 50/200) = 7.2 gained, 10 x 0.2 = 2 lost.
    expect(got).toBeCloseTo(55.2, 10);
    // Hints scale the gain only; the penalty for the missing part stays.
    expect(applyAttempt(m, { credit, difficulty: 'medium', hintsUsed: 3 })).toBeCloseTo(m - (1 - credit) * fullPenalty, 10);
  });

  it('full and zero credit behave as before', () => {
    for (const difficulty of ['easy', 'medium', 'complex'] as const) {
      for (const hintsUsed of [0, 1, 2, 3]) {
        for (const m of [0, 33, 50, 99, 100]) {
          const gain = CONFIG.mastery.gain[difficulty] * (CONFIG.hintFactors[hintsUsed] ?? 0) * (1 - m / 200);
          expect(applyAttempt(m, { credit: 1, difficulty, hintsUsed })).toBeCloseTo(Math.min(100, m + gain), 10);
          expect(applyAttempt(m, { credit: 0, difficulty, hintsUsed })).toBe(Math.max(0, m - CONFIG.mastery.wrongPenalty));
        }
      }
    }
  });

  it('keeps a credit outside 0 to 1 within the limits', () => {
    expect(applyAttempt(50, { credit: 3, difficulty: 'medium', hintsUsed: 0 })).toBe(applyAttempt(50, { credit: 1, difficulty: 'medium', hintsUsed: 0 }));
    expect(applyAttempt(50, { credit: -1, difficulty: 'medium', hintsUsed: 0 })).toBe(applyAttempt(50, { credit: 0, difficulty: 'medium', hintsUsed: 0 }));
  });
});

describe('decay', () => {
  it('waits for the grace period and stops at the floor', () => {
    expect(decay(80, 0)).toBe(80);
    expect(decay(80, CONFIG.mastery.decayGraceDays)).toBe(80);
    expect(decay(80, 14.9)).toBe(80);
    expect(decay(80, 20)).toBe(74);
    expect(decay(80, 100)).toBeCloseTo(48, 10);
    expect(decay(0, 100)).toBe(0);
  });
});

describe('masteryLabel', () => {
  it('labels by thresholds', () => {
    expect(masteryLabel(0, 0)).toBe('Not started');
    expect(masteryLabel(0, 2)).toBe('Learning');
    expect(masteryLabel(39.9, 3)).toBe('Learning');
    expect(masteryLabel(40, 3)).toBe('Familiar');
    expect(masteryLabel(69.9, 3)).toBe('Familiar');
    expect(masteryLabel(70, 3)).toBe('Proficient');
    expect(masteryLabel(89.9, 3)).toBe('Proficient');
    expect(masteryLabel(90, 3)).toBe('Mastered');
    expect(masteryLabel(100, 9)).toBe('Mastered');
  });
});

describe('conceptKey and topicOfAttempt', () => {
  it('joins topic and concept', () => {
    expect(conceptKey('A09', 'c1')).toBe('A09:c1');
    expect(conceptKey('Q05', 'c1')).not.toBe(conceptKey('A09', 'c1'));
  });

  it('derives topic for legacy attempts', () => {
    expect(topicOfAttempt({ topicId: 'A09', templateId: 'Q05.simple', questionId: 'x' })).toBe('A09');
    expect(topicOfAttempt({ templateId: 'A09.slm-annual', questionId: 'gen:A09.slm-annual:2:41' })).toBe('A09');
    expect(topicOfAttempt({ templateId: 'x', questionId: 'gen:Q05.simple:1:7' })).toBe('Q05');
    expect(topicOfAttempt({ templateId: 'x', questionId: 'hw:A03:12' })).toBe('A03');
    expect(topicOfAttempt({ templateId: 'x', questionId: 'hw:A03:12#2' })).toBe('A03');
    expect(topicOfAttempt({ templateId: 'x', questionId: 'q-17' })).toBeNull();
    expect(topicOfAttempt({ templateId: '.odd', questionId: 'q-17' })).toBeNull();
  });
});

describe('topicMastery', () => {
  const concepts: Concept[] = ['c1', 'c2', 'c3', 'c4'].map((id) => ({ id, title: id, oneLiner: id, links: [] }));

  it('averages with unattempted as zero', () => {
    const progress = progressOf({
      'A09:c1': entry('A09:c1', 80, 5),
      'A09:c2': entry('A09:c2', 41, 3),
      // Another topic's c3 does not count.
      'Q05:c3': entry('Q05:c3', 100, 9),
    });
    expect(topicMastery('A09', concepts, progress)).toBe(30); // (80 + 41 + 0 + 0) / 4 = 30.25
    expect(topicMastery('Q05', concepts, progress)).toBe(25);
    expect(topicMastery('A01', concepts, progress)).toBe(0);
    expect(topicMastery('A09', [], progress)).toBe(0);
  });
});

describe('weakConcepts', () => {
  it('needs attempts and a low value', () => {
    const progress = progressOf({
      'A:c1': entry('A:c1', 10, 2), // too few attempts
      'A:c2': entry('A:c2', 54.9, 3), // weak
      'A:c3': entry('A:c3', 55, 9), // threshold is strict
      'A:c4': entry('A:c4', 20, 3), // weakest
      'B:c1': entry('B:c1', 20, 5), // ties on value, then by key
      'B:c2': entry('B:c2', 5, 4), // not asked for
    });
    expect(weakConcepts(progress, ['A:c1', 'A:c2', 'A:c3', 'A:c4', 'B:c1', 'A:missing'])).toEqual([
      'A:c4',
      'B:c1',
      'A:c2',
    ]);
  });
});
