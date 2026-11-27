import { CONFIG } from './config';
import { netMark, type MockResult, type MockState } from './mockState';

/**
 * The chance of being right above which a not-sure answer gains marks on average: with four options,
 * +1 for a right answer and −¼ for a wrong one, an answer right with chance p is worth
 * p − (1 − p)/4, which is above 0 when p > 0.2.
 */
export const BREAK_EVEN = 0.2;

/** The marks an answer right with chance `p` is worth on average: p − (1 − p)/4. */
export const guessValue = (p: number): number => p - (1 - p) / 4;

/**
 * The papers the coach pools with `mock`: up to `CONFIG.mock.coach.papers − 1` papers of the same
 * paper (Paper 3 or 4), handed in and started before it, the newest first. `states` is every mock
 * newest first (`mockStates`). Papers of the other paper are never pooled: the two papers ask
 * different kinds of question, so a learner's not-sure accuracy can differ between them. A `mock`
 * missing from `states` pools nothing.
 */
export function coachPool(states: readonly MockState[], mock: MockState): MockState[] {
  const at = states.findIndex((m) => m.started.mockId === mock.started.mockId);
  // A mock missing from the states has no known place among them, so nothing is known to be earlier.
  if (at === -1) return [];
  return states
    .slice(at + 1)
    .filter((m) => m.submitted && m.started.courseId === mock.started.courseId)
    .slice(0, CONFIG.mock.coach.papers - 1);
}

/** What the result's coach advises on not-sure answers, and the figures it is drawn from. */
export interface CoachAdvice {
  /** The net mark of the not-sure answers: +1 for each right, −¼ for each wrong. */
  netGainFromMarked: number;
  /** Questions marked for review and answered. */
  markedAnswered: number;
  markedRight: number;
  /** markedRight / markedAnswered; null with no marked answer. */
  markedAccuracy: number | null;
  breakEven: typeof BREAK_EVEN;
  advice: 'keep-guessing' | 'skip-more' | 'not-enough-data';
}

/**
 * Advice on answering or skipping not-sure questions, from the first `CONFIG.mock.coach.papers`
 * results given (pass the newest first), pooled. An answer marked for review is a not-sure answer;
 * a marked question left unanswered is not counted. Under `CONFIG.mock.coach.minMarked` such answers
 * there is not enough to go on; otherwise the advice follows the break-even rule (keep answering at
 * an accuracy of at least `BREAK_EVEN`).
 */
export function coachAdvice(results: readonly MockResult[]): CoachAdvice {
  const rows = results.slice(0, CONFIG.mock.coach.papers).flatMap((r) => r.perQuestion.filter((q) => q.marked && q.correct !== null));
  const markedAnswered = rows.length;
  const markedRight = rows.filter((q) => q.correct === true).length;
  const markedAccuracy = markedAnswered === 0 ? null : markedRight / markedAnswered;
  const advice =
    markedAccuracy === null || markedAnswered < CONFIG.mock.coach.minMarked
      ? 'not-enough-data'
      : markedAccuracy >= BREAK_EVEN
        ? 'keep-guessing'
        : 'skip-more';
  return { netGainFromMarked: netMark(markedRight, markedAnswered - markedRight), markedAnswered, markedRight, markedAccuracy, breakEven: BREAK_EVEN, advice };
}
