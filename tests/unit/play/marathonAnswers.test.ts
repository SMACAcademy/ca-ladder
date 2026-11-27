import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import { CONFIG } from '@/learning/config';
import type { SessionPlan } from '@/learning/ladder';
import { conceptWeight } from '@/learning/marathon';
import { marathonAnswers } from '@/play/marathonAnswers';
import { createSession, reduce, TIMER_BY_KIND, type SessionAction, type SessionState } from '@/play/session';

function mcq(id: string, conceptId: string): McqQuestion {
  return {
    id,
    templateId: `t-${id}`,
    topicId: 'Q05',
    conceptId,
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'prompt' },
    conventions: [],
    hints: [],
    working: [],
    explanation: 'because',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
      { id: 'c', text: 'C' },
      { id: 'd', text: 'D' },
    ],
    answer: 'b',
    errors: [],
  };
}

/** One marathon batch of two questions on concepts c1 and c2. */
const PLAN: SessionPlan = {
  sessionId: 's1',
  levelId: 'practice:marathon:Q05',
  levelKind: 'practice',
  seed: 's1',
  questions: [mcq('q1', 'c1'), mcq('q2', 'c2')],
  hintsOpen: false,
  passMark: 0,
};

const run = (s: SessionState, ...actions: SessionAction[]) => actions.reduce(reduce, s);
const C2 = conceptKey('Q05', 'c2');

describe('marathonAnswers', () => {
  it('a skip on the last question of a batch is unanswered, so the next batch gives its concept no miss boost', () => {
    const first = run(createSession(PLAN, false, 0), { type: 'answer', response: { kind: 'mcq', option: 'b' }, now: 10 }, { type: 'next', now: 11 });
    // What the player hands to the next batch: the state after the last answer, as the reducer records it.
    const last = reduce(first, { type: 'answer', response: { kind: 'skip' }, now: 20 });
    const answers = marathonAnswers(last.attempts, PLAN.questions);
    expect(answers).toEqual([
      { questionId: 'q1', conceptKey: conceptKey('Q05', 'c1'), correct: true, unanswered: false },
      { questionId: 'q2', conceptKey: C2, correct: false, unanswered: true },
    ]);
    expect(conceptWeight(C2, 40, answers)).toBe(101 - 40);
    // A wrong answer there would have boosted it.
    const wrong = marathonAnswers(reduce(first, { type: 'answer', response: { kind: 'mcq', option: 'a' }, now: 20 }).attempts, PLAN.questions);
    expect(conceptWeight(C2, 40, wrong)).toBe(101 - 40 + CONFIG.marathon.weight.missBoost);
  });

  it('a right answer given after the time ran out is recorded as a timeout, and the next batch sees it as unanswered, not right', () => {
    // Only challenge levels are timed today; the helper reads whatever the reducer recorded.
    const timed = createSession({ ...PLAN, levelKind: 'challenge' }, true, 0);
    const late = (TIMER_BY_KIND.mcq as number) * 1000 + 1;
    const after = reduce(timed, { type: 'answer', response: { kind: 'mcq', option: 'b' }, now: late });
    const [answer] = marathonAnswers(after.attempts, PLAN.questions);
    expect(answer).toEqual({ questionId: 'q1', conceptKey: conceptKey('Q05', 'c1'), correct: false, unanswered: true });
  });

  it('leaves out attempts on questions it was not given', () => {
    const after = reduce(createSession(PLAN, false, 0), { type: 'answer', response: { kind: 'mcq', option: 'b' }, now: 5 });
    expect(marathonAnswers(after.attempts, [])).toEqual([]);
  });
});
