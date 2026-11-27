import { CONFIG } from './config';
import type { Progress } from './progress';

/** Where a level of the paper sits: what the Next step card names. */
export interface LevelPlace {
  levelId: string;
  levelTitle: string;
  topicTitle: string;
}

/** The place the paper's ladder points at (the open run, the next unpassed level, or one to go over again); null when the paper has no topics. */
export type LadderPlace = ({ kind: 'resume' | 'start' | 'next' | 'review' } & LevelPlace) | null;

export type NextStep =
  | { kind: 'resume'; levelId: string; title: string }
  | { kind: 'mistakes'; count: number }
  | { kind: 'cards'; count: number }
  | { kind: 'mission' }
  | { kind: 'level'; levelId: string; topicTitle: string; levelTitle: string }
  | { kind: 'smart' };

/**
 * What to do next, with one reason. In order: an open run; at least `CONFIG.recommend.mistakes` open
 * mistakes; at least `CONFIG.recommend.dueCards` cards due; the daily mission when it is not done and
 * a topic is started; the next open level; and when every level is passed, smart practice. A new
 * learner has no open run, mistakes or started topic, so gets the first level, never practice.
 * It returns data, never links: the screen maps a step to a route.
 */
export function recommendNext(input: {
  progress: Pick<Progress, 'openMistakes'>;
  /** What `continueTarget` says for the paper (kept out of here so this layer needs nothing from the screens). */
  place: LadderPlace;
  /** Whether the learner has started any topic of the paper. */
  startedTopic: boolean;
  cardsDue: number;
  daily: { mission: 'todo' | 'done' };
}): NextStep {
  const { progress, place, startedTopic, cardsDue, daily } = input;
  if (place?.kind === 'resume') return { kind: 'resume', levelId: place.levelId, title: place.levelTitle };
  const mistakes = progress.openMistakes.length;
  if (mistakes >= CONFIG.recommend.mistakes) return { kind: 'mistakes', count: mistakes };
  if (cardsDue >= CONFIG.recommend.dueCards) return { kind: 'cards', count: cardsDue };
  if (daily.mission !== 'done' && startedTopic) return { kind: 'mission' };
  if (place && place.kind !== 'review') {
    return { kind: 'level', levelId: place.levelId, topicTitle: place.topicTitle, levelTitle: place.levelTitle };
  }
  return { kind: 'smart' };
}
