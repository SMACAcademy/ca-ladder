import type { Concept, Difficulty } from '@/content/types';
import { CONFIG } from './config';
import { conceptKey } from './conceptKey';
import type { Progress } from './progress';

export const DAY_MS = 86400000;

export type MasteryLabel = 'Not started' | 'Learning' | 'Familiar' | 'Proficient' | 'Mastered';

/** Mastery of one concept: `raw` as earned, `value` after fading from lack of practice. */
export interface ConceptMastery {
  /** `<topicId>:<conceptId>`. */
  key: string;
  value: number;
  raw: number;
  attempts: number;
  lastAt: number;
  /** True when `value` has dropped below `raw`. */
  fading: boolean;
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

const hintFactor = (hintsUsed: number): number => CONFIG.hintFactors[hintsUsed] ?? 0;

/**
 * Mastery (0 to 100) after one more answer. `credit` is the share of the marks earned, 0 to 1
 * (`score / maxScore`): the gain is the full gain for the difficulty and hints, tapered as mastery
 * grows, times `credit`; the penalty is the full penalty times what was missed (`1 - credit`). So a
 * right answer (1) gains in full, a wrong one (0) costs in full, and 80 % on a format does 80 % of
 * the one and 20 % of the other.
 */
export function applyAttempt(m: number, a: { credit: number; difficulty: Difficulty; hintsUsed: number }): number {
  const credit = Math.min(1, Math.max(0, a.credit));
  const gain = CONFIG.mastery.gain[a.difficulty] * hintFactor(a.hintsUsed) * (1 - m / 200) * credit;
  const penalty = CONFIG.mastery.wrongPenalty * (1 - credit);
  return clamp(m + gain - penalty);
}

/** Mastery after `daysSince` days without practice: nothing during the grace period, then a steady fade down to the floor. */
export function decay(m: number, daysSince: number): number {
  const { decayGraceDays, decayPerDay, decayFloorRatio } = CONFIG.mastery;
  const lost = Math.max(0, Math.floor(daysSince) - decayGraceDays) * decayPerDay;
  return Math.max(m * decayFloorRatio, m - lost);
}

export function masteryLabel(value: number, attempts: number): MasteryLabel {
  if (attempts <= 0) return 'Not started';
  const { learning, familiar, proficient } = CONFIG.labels;
  if (value < learning) return 'Learning';
  if (value < familiar) return 'Familiar';
  if (value < proficient) return 'Proficient';
  return 'Mastered';
}

/** Mean mastery of a topic's concepts as a whole number; concepts not yet attempted count as zero. */
export function topicMastery(topicId: string, concepts: readonly Pick<Concept, 'id'>[], progress: Progress): number {
  if (concepts.length === 0) return 0;
  const total = concepts.reduce((sum, c) => sum + (progress.conceptMastery[conceptKey(topicId, c.id)]?.value ?? 0), 0);
  return Math.round(total / concepts.length);
}

/** Of `keys`, those attempted enough times whose mastery is still low, weakest first (ties by key). */
export function weakConcepts(progress: Progress, keys: string[]): string[] {
  const { minAttempts, below } = CONFIG.weak;
  return keys
    .flatMap((key) => {
      const m = progress.conceptMastery[key];
      return m && m.attempts >= minAttempts && m.value < below ? [m] : [];
    })
    .sort((a, b) => a.value - b.value || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map((m) => m.key);
}
