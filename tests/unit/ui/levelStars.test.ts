import { describe, expect, it } from 'vitest';
import type { Progress } from '@/learning/progress';
import { levelStars, starsText } from '@/ui/ladder/levelStars';
import { topicById } from '@/ui/outline';

function progressWith(levels: Progress['levels']): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels,
    openSession: null,
    conceptMastery: {},
    answeredCorrectly: {},
    cards: {},
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

function level(levelId: string, stars: 0 | 1 | 2 | 3): Progress['levels'][string] {
  return { levelId, bestScore: 1, stars, passed: stars > 0, attempts: 1, lastAt: 1 };
}

describe('levelStars', () => {
  const a09 = topicById('A09');
  if (!a09) throw new Error('A09 missing from the outline');
  const [lesson, , question] = a09.levels;
  if (!lesson || !question) throw new Error('A09 levels missing');

  it('offers one star for a lesson or cards level and three for a question level', () => {
    expect(levelStars(lesson, progressWith({}))).toEqual({ earned: 0, max: 1 });
    expect(levelStars(question, progressWith({}))).toEqual({ earned: 0, max: 3 });
  });

  it('counts a passed lesson as one star and a question level by its best stars', () => {
    const progress = progressWith({ [lesson.id]: level(lesson.id, 1), [question.id]: level(question.id, 2) });
    expect(levelStars(lesson, progress)).toEqual({ earned: 1, max: 1 });
    expect(levelStars(question, progress)).toEqual({ earned: 2, max: 3 });
  });

  it('does not count stars on a failed level', () => {
    expect(levelStars(question, progressWith({ [question.id]: level(question.id, 0) })).earned).toBe(0);
  });

  it('words the count', () => {
    expect(starsText({ earned: 1, max: 1 })).toBe('1 of 1 star');
    expect(starsText({ earned: 6, max: 29 })).toBe('6 of 29 stars');
  });
});
