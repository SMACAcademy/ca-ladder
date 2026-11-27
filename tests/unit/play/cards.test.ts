import { describe, expect, it } from 'vitest';
import type { Card } from '@/content/types';
import { deriveProgress, type CardProgress } from '@/learning/progress';
import { NEW_CARDS_PER_SESSION } from '@/learning/srs';
import {
  currentCard,
  flip,
  grade,
  isFinished,
  reviewQueue,
  runPosition,
  startRun,
  type CardsRunState,
  type RunCard,
} from '@/play/cards';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 9, 18, 6, 30);

function card(id: string): Card {
  return { id, conceptId: 'c1', front: `Front ${id}`, back: `Back ${id}`, example: 'Example', usualMistake: 'Mistake' };
}

const items = (topicId: string, n: number): RunCard[] =>
  Array.from({ length: n }, (_, i) => ({ card: card(`${topicId}.card-${String(i + 1).padStart(2, '0')}`), topicId }));

/** Flips and grades the card on screen. */
function turn(s: CardsRunState, how: 'again' | 'good' | 'easy', now = NOW) {
  return grade(flip(s), how, now);
}

describe('cards run', () => {
  it('shows the cards in the order given, one at a time', () => {
    const s = startRun(items('T', 3), {});
    expect(currentCard(s)?.card.id).toBe('T.card-01');
    expect(runPosition(s)).toEqual({ position: 1, total: 3, again: false, left: 3 });
    expect(s.flipped).toBe(false);
  });

  it('does not grade a card before its back is showing', () => {
    const s = startRun(items('T', 2), {});
    const result = grade(s, 'easy', NOW);
    expect(result.review).toBeNull();
    expect(result.state).toBe(s);
  });

  it('flips back and forth', () => {
    const s = startRun(items('T', 1), {});
    expect(flip(s).flipped).toBe(true);
    expect(flip(flip(s)).flipped).toBe(false);
  });

  it('schedules a card with nextReview and moves on', () => {
    const s = startRun(items('T', 2), {});
    const { state, review } = turn(s, 'easy');
    expect(review).toEqual({
      cardId: 'T.card-01',
      topicId: 'T',
      grade: 'easy',
      next: { state: 'known', interval: 3, due: NOW + 3 * DAY },
      at: NOW,
    });
    expect(currentCard(state)?.card.id).toBe('T.card-02');
    expect(state.flipped).toBe(false);
    expect(runPosition(state).position).toBe(2);
  });

  it('builds on the schedule a card already had', () => {
    const prior: Record<string, CardProgress> = { 'T.card-01': { state: 'known', interval: 3, due: NOW } };
    const { review } = turn(startRun(items('T', 1), prior), 'good');
    expect(review?.next).toEqual({ state: 'known', interval: 7.5, due: NOW + 7.5 * DAY });
  });

  it('sends an Again card to the end and shows it again until it is graded Good or Easy', () => {
    let s = startRun(items('T', 3), {});
    s = turn(s, 'again').state;
    expect(s.queue).toEqual(['T.card-02', 'T.card-03', 'T.card-01']);
    s = turn(s, 'good').state;
    s = turn(s, 'easy').state;
    expect(currentCard(s)?.card.id).toBe('T.card-01');
    expect(runPosition(s)).toEqual({ position: 3, total: 3, again: true, left: 1 });
    expect(isFinished(s)).toBe(false);
    const last = turn(s, 'good');
    expect(isFinished(last.state)).toBe(true);
    expect(currentCard(last.state)).toBeNull();
    expect(last.state.graded).toEqual(['T.card-01', 'T.card-02', 'T.card-03']);
  });

  it('schedules the repeat of an Again card from the Again review', () => {
    let s = startRun(items('T', 1), {});
    s = turn(s, 'again', NOW).state;
    const { review } = turn(s, 'good', NOW + 60_000);
    // Learning with a zero interval, then Good: one day.
    expect(review?.next).toEqual({ state: 'learning', interval: 1, due: NOW + 60_000 + DAY });
  });

  it('finishes once every card has been graded', () => {
    let s = startRun(items('T', 2), {});
    s = turn(s, 'good').state;
    expect(isFinished(s)).toBe(false);
    s = turn(s, 'easy').state;
    expect(isFinished(s)).toBe(true);
    expect(flip(s)).toBe(s);
  });

  it('ignores a card listed twice', () => {
    const one = items('T', 1);
    expect(startRun([...one, ...one], {}).total).toBe(1);
  });
});

describe('reviewQueue', () => {
  const topics = [
    { topicId: 'A', cards: items('A', 8).map((i) => i.card) },
    { topicId: 'B', cards: items('B', 8).map((i) => i.card) },
  ];

  function progressOf(cards: Record<string, CardProgress>) {
    return { ...deriveProgress([], NOW), cards };
  }

  it('brings in at most ten new cards in all, in topic then pack order', () => {
    const queue = reviewQueue(topics, progressOf({}), NOW);
    expect(queue).toHaveLength(NEW_CARDS_PER_SESSION);
    expect(queue.map((q) => q.card.id)).toEqual([...topics[0]!.cards.map((c) => c.id), 'B.card-01', 'B.card-02']);
    expect(queue[9]?.topicId).toBe('B');
  });

  it('lists new cards first, then due cards earliest first, and leaves out cards not yet due', () => {
    const queue = reviewQueue(
      topics,
      progressOf({
        'A.card-01': { state: 'known', interval: 3, due: NOW - 1000 },
        'A.card-02': { state: 'known', interval: 3, due: NOW + DAY },
        'B.card-01': { state: 'learning', interval: 0, due: NOW - 5000 },
      }),
      NOW,
    );
    const ids = queue.map((q) => q.card.id);
    expect(ids.slice(-2)).toEqual(['B.card-01', 'A.card-01']);
    expect(ids).not.toContain('A.card-02');
    expect(ids.slice(0, -2).every((id) => !['A.card-01', 'B.card-01', 'A.card-02'].includes(id))).toBe(true);
  });

  it('is empty when every card is reviewed and not yet due', () => {
    const cards: Record<string, CardProgress> = {};
    for (const t of topics) for (const c of t.cards) cards[c.id] = { state: 'known', interval: 3, due: NOW + 3 * DAY };
    expect(reviewQueue(topics, progressOf(cards), NOW)).toEqual([]);
  });
});
