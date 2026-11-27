import type { Card } from '@/content/types';
import { CONFIG } from './config';
import type { CardProgress, Progress } from './progress';

export type CardGrade = 'again' | 'good' | 'easy';

const MINUTE = 60_000;
const DAY = 86_400_000;
const RETRY_MINUTES = 10;
const MAX_INTERVAL_DAYS = 60;
/** Most cards never seen before that one review session brings in (`CONFIG.cards.newPerSession`). */
export const NEW_CARDS_PER_SESSION = CONFIG.cards.newPerSession;

type Prev = { state: CardProgress['state']; interval: number } | undefined;

/**
 * Next state of a card after a review. Intervals are in days; `due` is a timestamp in ms.
 *
 * again (from any state)         -> learning, 0 days, due in 10 minutes
 * new/undefined + good           -> learning, 1 day
 * new/undefined + easy           -> known, 3 days
 * learning + good                -> learning, 1 day if the interval was 0, otherwise known, 3 days
 * learning + easy                -> known, 3 days
 * known + good / easy            -> interval x 2.5 / x 4, capped at 60 days (a zero interval counts as 1 day)
 */
export function nextReview(prev: Prev, grade: CardGrade, now: number): CardProgress {
  const inDays = (days: number): number => now + days * DAY;
  if (grade === 'again') return { state: 'learning', interval: 0, due: now + RETRY_MINUTES * MINUTE };

  const state = prev?.state ?? 'new';
  if (state === 'known') {
    const factor = grade === 'good' ? 2.5 : 4;
    const interval = Math.min(MAX_INTERVAL_DAYS, Math.max(prev?.interval ?? 0, 1) * factor);
    return { state: 'known', interval, due: inDays(interval) };
  }
  if (grade === 'easy') return { state: 'known', interval: 3, due: inDays(3) };
  if (state === 'learning' && (prev?.interval ?? 0) > 0) return { state: 'known', interval: 3, due: inDays(3) };
  return { state: 'learning', interval: 1, due: inDays(1) };
}

/** Cards to review now: unseen cards first (pack order, at most NEW_CARDS_PER_SESSION), then reviewed cards that are due, earliest first. */
export function dueCards(progress: Progress, cards: Card[], now: number): Card[] {
  const fresh: Card[] = [];
  const due: { card: Card; due: number }[] = [];
  for (const card of cards) {
    const entry = progress.cards[card.id];
    if (!entry) fresh.push(card);
    else if (entry.due <= now) due.push({ card, due: entry.due });
  }
  due.sort((a, b) => a.due - b.due);
  return [...fresh.slice(0, NEW_CARDS_PER_SESSION), ...due.map((d) => d.card)];
}
