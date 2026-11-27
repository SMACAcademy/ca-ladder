/**
 * Shared pieces for the Q04 linear inequality templates: template metadata, the convention sentences
 * the questions state, and the option formats. The option builders and readers come from
 * `shared/objective`, so Q04 shows its options the same way as the other Paper 3 topics.
 */
import type { Difficulty } from '@/content/types';
import type { OptionFormat } from '../shared/objective';

export { PEOPLE, TRADERS, person, rupees } from './Q05.shared';
export {
  COUNT,
  RUPEES,
  answerText,
  cellsOf,
  err,
  numericMcq,
  readNumber,
  rowNumbers,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'Q04';

/** Static fields of a Q04 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

export const REAL = 'x is a real number.';
export const FIRST_QUADRANT = 'x ≥ 0 and y ≥ 0 also hold.';
export const NON_NEGATIVE_LEFT_OUT = 'x and y cannot be negative; those two conditions are left out of the options.';
export const CORNER_RULE = 'The best value of the objective function is found at a corner point of the feasible region.';
export const CIRCLES = 'A hollow circle leaves the end point out; a filled circle keeps it in.';

/** Whole hours, as '12 hours'. */
export const HOURS: OptionFormat = {
  dp: 0,
  text: (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`,
  roundingNote: 'Times in the options are rounded to the nearest hour.',
};
