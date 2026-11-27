/**
 * Shared pieces for the E20 templates (trade negotiations): template metadata and the wrapper that
 * gives a recognition builder of E01 its E20 id. The builders themselves (term matcher, scene
 * classifier, two-sided picker, statement bank, hand-made items, true/false bank) come from E01.
 */
import type { Difficulty, Question } from '@/content/types';
import type { Template } from '../api';

export { answerText, err, readNumber, textMcq, withRetries, type McqBody } from '../shared/objective';

export const TOPIC = 'E20';

/** Static fields of an E20 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** A template made by a recognition builder of E01, under its E20 id. */
export function own<Q extends Question>(t: Template<Q>): Template<Q> {
  return { ...t, id: t.id.replace(/^E01\./, `${TOPIC}.`), topicId: TOPIC };
}
