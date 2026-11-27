import { describe, expect, it } from 'vitest';
import { XP } from '@/learning/xp';
import { eventForCheck, eventsForReadingLevel, eventsForReview } from '@/play/completion';
import type { Learner } from '@/storage/types';

const learner: Learner = { id: 'L1', nickname: 'Asha', courseId: 'A', createdAt: 0, dailyGoalXp: 50, avatar: 0 };
const base = { learner, levelId: 'A09.L01', sessionId: 'L1:A09.L01:0', at: 1000 };

describe('eventsForReadingLevel', () => {
  it('writes the run start, a full-marks result and the pass xp the first time', () => {
    const events = eventsForReadingLevel({ ...base, alreadyPassed: false });
    expect(events.map((e) => e.type)).toEqual(['session_started', 'level_result', 'xp']);
    expect(events[0]?.payload).toEqual({ sessionId: base.sessionId, levelId: base.levelId, seed: base.sessionId, questionIds: [] });
    expect(events[1]?.payload).toEqual({
      sessionId: base.sessionId,
      levelId: base.levelId,
      score: 1,
      max: 1,
      passed: true,
      stars: 3,
      questionIds: [],
    });
    expect(events[2]?.payload).toEqual({ amount: XP.levelPass, reason: 'level_pass' });
    expect(events.every((e) => e.learnerId === 'L1' && e.courseId === 'A' && e.at === 1000)).toBe(true);
  });

  it('gives no pass xp again once the level is passed', () => {
    const events = eventsForReadingLevel({ ...base, alreadyPassed: true });
    expect(events.map((e) => e.type)).toEqual(['session_started', 'level_result']);
  });
});

describe('eventsForReview', () => {
  it('writes the schedule and the card xp', () => {
    const events = eventsForReview(learner, {
      cardId: 'A09.card-01',
      topicId: 'A09',
      grade: 'good',
      next: { state: 'learning', interval: 1, due: 5000 },
      at: 2000,
    });
    expect(events.map((e) => e.type)).toEqual(['card_review', 'xp']);
    expect(events[0]?.payload).toEqual({ cardId: 'A09.card-01', topicId: 'A09', grade: 'good', nextDue: 5000, interval: 1, state: 'learning' });
    expect(events[1]?.payload).toEqual({ amount: XP.card, reason: 'card' });
  });
});

describe('eventForCheck', () => {
  it('is an answer xp event', () => {
    expect(eventForCheck(learner, 3000)).toMatchObject({ type: 'xp', at: 3000, payload: { amount: XP.answer, reason: 'answer' } });
  });
});
