import type { Card } from '@/content/types';
import type { CardProgress, Progress } from '@/learning/progress';
import { dueCards, NEW_CARDS_PER_SESSION, nextReview, type CardGrade } from '@/learning/srs';

/** A card of a run, with the topic it belongs to. */
export interface RunCard {
  card: Card;
  topicId: string;
}

/** One graded card: what to store for it. */
export interface Review {
  cardId: string;
  topicId: string;
  grade: CardGrade;
  /** The schedule after this review. */
  next: CardProgress;
  at: number;
}

export interface CardsRunState {
  /** Every card of the run, by id. */
  cards: Record<string, RunCard>;
  /** Ids still to show; the first is on screen. A card graded Again goes back to the end. */
  queue: string[];
  /** Ids graded at least once in this run. */
  graded: string[];
  /** The schedule of each card as it stands now (earlier reviews, then this run's). */
  schedule: Record<string, CardProgress | undefined>;
  /** The back of the card on screen is showing. */
  flipped: boolean;
  /** Cards in the run. */
  total: number;
}

/** Starts a run over `items` in the order given. `prior` is each card's schedule before the run. */
export function startRun(items: RunCard[], prior: Record<string, CardProgress | undefined>): CardsRunState {
  const cards: Record<string, RunCard> = {};
  for (const item of items) cards[item.card.id] ??= item;
  const ids = Object.keys(cards);
  const schedule: Record<string, CardProgress | undefined> = {};
  for (const id of ids) schedule[id] = prior[id];
  return { cards, queue: ids, graded: [], schedule, flipped: false, total: ids.length };
}

/** The card on screen, or null when the run is over. */
export function currentCard(s: CardsRunState): RunCard | null {
  const id = s.queue[0];
  return id === undefined ? null : (s.cards[id] ?? null);
}

export function isFinished(s: CardsRunState): boolean {
  return s.queue.length === 0;
}

/** Turns the card on screen over (or back). Does nothing when the run is over. */
export function flip(s: CardsRunState): CardsRunState {
  return isFinished(s) ? s : { ...s, flipped: !s.flipped };
}

/**
 * Grades the card on screen (its back must be showing) and moves on. Again puts the card back at
 * the end of the run; Good and Easy retire it. Returns the review to store, or null (and the same
 * state) when there is no card or its back is not showing.
 */
export function grade(s: CardsRunState, how: CardGrade, now: number): { state: CardsRunState; review: Review | null } {
  const item = currentCard(s);
  if (!item || !s.flipped) return { state: s, review: null };
  const id = item.card.id;
  const next = nextReview(s.schedule[id], how, now);
  const rest = s.queue.slice(1);
  const state: CardsRunState = {
    ...s,
    queue: how === 'again' ? [...rest, id] : rest,
    graded: s.graded.includes(id) ? s.graded : [...s.graded, id],
    schedule: { ...s.schedule, [id]: next },
    flipped: false,
  };
  return { state, review: { cardId: id, topicId: item.topicId, grade: how, next, at: now } };
}

export interface RunPosition {
  /** 1-based number of the card on screen among the cards of the run (the last when going over Again cards). */
  position: number;
  total: number;
  /** The card on screen was graded Again earlier in this run. */
  again: boolean;
  /** Cards still to show, counting those sent back. */
  left: number;
}

export function runPosition(s: CardsRunState): RunPosition {
  const id = s.queue[0];
  const again = id !== undefined && s.graded.includes(id);
  return { position: Math.min(s.graded.length + (again ? 0 : 1), s.total), total: s.total, again, left: s.queue.length };
}

/**
 * The cards to review now across topics: unseen cards first (in topic and pack order, at most
 * NEW_CARDS_PER_SESSION altogether), then the reviewed cards that are due, earliest first.
 */
export function reviewQueue(topics: { topicId: string; cards: Card[] }[], progress: Progress, now: number): RunCard[] {
  const fresh: RunCard[] = [];
  const due: RunCard[] = [];
  for (const { topicId, cards } of topics) {
    for (const card of dueCards(progress, cards, now)) {
      (progress.cards[card.id] ? due : fresh).push({ card, topicId });
    }
  }
  const dueAt = (item: RunCard): number => progress.cards[item.card.id]?.due ?? 0;
  due.sort((a, b) => dueAt(a) - dueAt(b));
  return [...fresh.slice(0, NEW_CARDS_PER_SESSION), ...due];
}
