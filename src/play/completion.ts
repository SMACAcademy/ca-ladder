import { XP } from '@/learning/xp';
import type { Learner, StoredEvent } from '@/storage/types';
import type { Review } from './cards';

/**
 * The events that finish a lesson or cards level, to be written with one appendEvents call: the
 * run's `session_started` (these levels write nothing earlier, so an unfinished run never looks
 * like a question level to resume), a full-marks `level_result`, and the pass xp the first time the
 * level is passed.
 */
export function eventsForReadingLevel({
  learner,
  levelId,
  sessionId,
  alreadyPassed,
  at,
}: {
  learner: Learner;
  levelId: string;
  sessionId: string;
  alreadyPassed: boolean;
  at: number;
}): StoredEvent[] {
  const common = { learnerId: learner.id, courseId: learner.courseId, at };
  const events: StoredEvent[] = [
    { ...common, type: 'session_started', payload: { sessionId, levelId, seed: sessionId, questionIds: [] } },
    {
      ...common,
      type: 'level_result',
      payload: { sessionId, levelId, score: 1, max: 1, passed: true, stars: 3, questionIds: [] },
    },
  ];
  if (!alreadyPassed) events.push({ ...common, type: 'xp', payload: { amount: XP.levelPass, reason: 'level_pass' } });
  return events;
}

/** The `card_review` event for a graded card, with its xp. */
export function eventsForReview(learner: Learner, review: Review): StoredEvent[] {
  const common = { learnerId: learner.id, courseId: learner.courseId, at: review.at };
  return [
    {
      ...common,
      type: 'card_review',
      payload: {
        cardId: review.cardId,
        topicId: review.topicId,
        grade: review.grade,
        nextDue: review.next.due,
        interval: review.next.interval,
        state: review.next.state,
      },
    },
    { ...common, type: 'xp', payload: { amount: XP.card, reason: 'card' } },
  ];
}

/** The xp event for a lesson check answered correctly. */
export function eventForCheck(learner: Learner, at: number): StoredEvent {
  return { learnerId: learner.id, courseId: learner.courseId, type: 'xp', at, payload: { amount: XP.answer, reason: 'answer' } };
}
