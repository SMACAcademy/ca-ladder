/**
 * Shared pieces for the E02 templates (basic problems and the price mechanism): template metadata,
 * the convention sentences of the two figure questions and the short form of a statement. The theory
 * banks use the recognition builders of E01 through `own`, which gives a built template its E02 id;
 * the option builders come from the shared objective-paper module.
 */
import type { Difficulty, Question } from '@/content/types';
import type { Template } from '../api';
import type { Statement } from './E01.shared';

export { answerText, count, err, numericMcq, readNumber, RUPEES, rupeesIn, shows, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export const TOPIC = 'E02';

/** Static fields of an E02 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** A name that ends in a question mark takes no further stop or colon after it. */
const tidy = (s: string) => s.replace(/\?[.:] /g, '? ');

/** A template made by a recognition builder of E01, under its E02 id, with its feedback tidied. */
export function own<Q extends Question>(t: Template<Q>): Template<Q> {
  return {
    ...t,
    id: t.id.replace(/^E01\./, `${TOPIC}.`),
    topicId: TOPIC,
    generate(rng, ctx) {
      const body = t.generate(rng, ctx);
      if (body === null) return null;
      const b = body as unknown as Pick<Question, 'explanation' | 'working'> & { errors: { why: string }[] };
      return {
        ...body,
        explanation: tidy(b.explanation),
        working: b.working.map((w) => ({ ...w, text: tidy(w.text) })),
        errors: b.errors.map((e) => ({ ...e, why: tidy(e.why) })),
      };
    },
  };
}

/** A statement whose slip is explained by its model reason. */
export const stated = (text: string, truth: boolean, reason: string, mistake: string): Statement => ({ text, truth, reason, mistake, why: reason });

export const ON_THE_CURVE = 'Every combination in the table lies on the curve: all resources are fully used and technology does not change.';
export const OC_MEANS = 'The opportunity cost of 1 more unit of a good is the amount of the other good given up to make it.';
export const SAME_JOB = 'Both techniques give the same output and quality. Labour and machine time are the only costs.';
