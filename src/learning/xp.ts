import type { MarkResult } from '@/content/types';

export const XP = {
  answer: 10,
  firstTry: 5,
  hint: -2,
  levelPass: 50,
  challengePass: 80,
  card: 2,
  dailyGoalBonus: 25,
} as const;

/**
 * Xp for one answered question: a correct answer earns `answer` (plus `firstTry` when it was right
 * on the first go), each hint opened costs `hint`, and the total is never below zero.
 */
export function xpForAttempt(result: MarkResult, hintsUsed: number, firstTry: boolean): number {
  const earned = result.correct ? XP.answer + (firstTry ? XP.firstTry : 0) : 0;
  return Math.max(0, earned + hintsUsed * XP.hint);
}
