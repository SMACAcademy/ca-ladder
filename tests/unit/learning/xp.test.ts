import { describe, expect, it } from 'vitest';
import type { MarkResult } from '@/content/types';
import { XP, xpForAttempt } from '@/learning/xp';

const right: MarkResult = { correct: true, score: 1, maxScore: 1 };
const wrong: MarkResult = { correct: false, score: 0, maxScore: 1 };

describe('XP', () => {
  it('has the agreed values', () => {
    expect(XP).toEqual({ answer: 10, firstTry: 5, hint: -2, levelPass: 50, challengePass: 80, card: 2, dailyGoalBonus: 25 });
  });
});

describe('xpForAttempt', () => {
  it('applies hint cost but never below 0', () => {
    expect(xpForAttempt(right, 0, true)).toBe(15);
    expect(xpForAttempt(right, 0, false)).toBe(10);
    expect(xpForAttempt(right, 1, true)).toBe(13);
    expect(xpForAttempt(right, 3, false)).toBe(4);
    expect(xpForAttempt(right, 10, false)).toBe(0);
    expect(xpForAttempt(wrong, 0, true)).toBe(0);
    expect(xpForAttempt(wrong, 2, true)).toBe(0);
    expect(xpForAttempt(wrong, 2, false)).toBe(0);
  });
});
