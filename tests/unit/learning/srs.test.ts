import { describe, expect, it } from 'vitest';
import type { Card } from '@/content/types';
import type { CardProgress, Progress } from '@/learning/progress';
import { dueCards, nextReview } from '@/learning/srs';

const NOW = Date.UTC(2026, 9, 17, 10, 0, 0);
const MIN = 60_000;
const DAY = 86_400_000;

type Prev = { state: CardProgress['state']; interval: number } | undefined;

describe('nextReview', () => {
  const table: [string, Prev, 'again' | 'good' | 'easy', CardProgress['state'], number, number][] = [
    // label, prev, grade, state, interval (days), due offset (ms)
    ['undefined + again', undefined, 'again', 'learning', 0, 10 * MIN],
    ['new + again', { state: 'new', interval: 0 }, 'again', 'learning', 0, 10 * MIN],
    ['undefined + good', undefined, 'good', 'learning', 1, DAY],
    ['new + good', { state: 'new', interval: 0 }, 'good', 'learning', 1, DAY],
    ['new + easy', { state: 'new', interval: 0 }, 'easy', 'known', 3, 3 * DAY],
    ['undefined + easy', undefined, 'easy', 'known', 3, 3 * DAY],
    ['learning + again', { state: 'learning', interval: 1 }, 'again', 'learning', 0, 10 * MIN],
    ['learning (0 d) + good', { state: 'learning', interval: 0 }, 'good', 'learning', 1, DAY],
    ['learning (1 d) + good', { state: 'learning', interval: 1 }, 'good', 'known', 3, 3 * DAY],
    ['learning (0 d) + easy', { state: 'learning', interval: 0 }, 'easy', 'known', 3, 3 * DAY],
    ['learning (1 d) + easy', { state: 'learning', interval: 1 }, 'easy', 'known', 3, 3 * DAY],
    ['known + again', { state: 'known', interval: 10 }, 'again', 'learning', 0, 10 * MIN],
    ['known (3 d) + good', { state: 'known', interval: 3 }, 'good', 'known', 7.5, 7.5 * DAY],
    ['known (10 d) + good', { state: 'known', interval: 10 }, 'good', 'known', 25, 25 * DAY],
    ['known (30 d) + good capped', { state: 'known', interval: 30 }, 'good', 'known', 60, 60 * DAY],
    ['known (3 d) + easy', { state: 'known', interval: 3 }, 'easy', 'known', 12, 12 * DAY],
    ['known (30 d) + easy capped', { state: 'known', interval: 30 }, 'easy', 'known', 60, 60 * DAY],
    ['known (60 d) + good stays at the cap', { state: 'known', interval: 60 }, 'good', 'known', 60, 60 * DAY],
  ];

  it.each(table)('srs transitions table: %s', (_label, prev, grade, state, interval, dueOffset) => {
    expect(nextReview(prev, grade, NOW)).toEqual({ state, interval, due: NOW + dueOffset });
  });
});

function card(n: number): Card {
  return { id: `c${String(n).padStart(2, '0')}`, conceptId: 'k1', front: 'f', back: 'b', example: 'e', usualMistake: 'm' };
}

function progressOf(cards: Progress['cards']): Progress {
  return {
    xpTotal: 0,
    xpToday: 0,
    streak: 0,
    streakState: { current: 0, best: 0, freezes: 1, usedFreezeDays: [], repair: null },
    xpByDay: {},
    lastActiveDay: null,
    levels: {},
    openSession: null,
    conceptMastery: {},
    answeredCorrectly: {},
    cards,
    personalBests: {},
    openMistakes: [],
    mistakesCorrected: 0,
  };
}

describe('dueCards', () => {
  const cards = Array.from({ length: 15 }, (_, i) => card(i + 1));

  it('caps new cards at 10, in pack order', () => {
    const due = dueCards(progressOf({}), cards, NOW);
    expect(due.map((c) => c.id)).toEqual(cards.slice(0, 10).map((c) => c.id));
  });

  it('puts new cards before due cards and sorts due cards by due time', () => {
    const progress = progressOf({
      c01: { state: 'learning', due: NOW - 1 * DAY, interval: 1 },
      c02: { state: 'known', due: NOW - 3 * DAY, interval: 3 },
      c03: { state: 'known', due: NOW, interval: 3 },
      c04: { state: 'known', due: NOW + 1, interval: 3 },
    });
    const few = cards.slice(0, 7); // c05, c06, c07 are new
    expect(dueCards(progress, few, NOW).map((c) => c.id)).toEqual(['c05', 'c06', 'c07', 'c02', 'c01', 'c03']);
  });

  it('excludes cards due in the future and returns nothing when nothing is due', () => {
    const progress = progressOf(Object.fromEntries(cards.map((c) => [c.id, { state: 'known' as const, due: NOW + DAY, interval: 3 }])));
    expect(dueCards(progress, cards, NOW)).toEqual([]);
  });

  it('does not count reviewed cards against the new-card cap', () => {
    const reviewed = cards.slice(0, 5).map((c) => [c.id, { state: 'known' as const, due: NOW - DAY, interval: 3 }] as const);
    const due = dueCards(progressOf(Object.fromEntries(reviewed)), cards, NOW);
    expect(due).toHaveLength(15);
    expect(due.slice(0, 10).map((c) => c.id)).toEqual(cards.slice(5, 15).map((c) => c.id));
  });
});
