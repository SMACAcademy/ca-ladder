/**
 * Shared pieces for the E22 templates (international capital movements): template metadata and the
 * line between direct and portfolio investment. That line is set by rules, so it is a dated fact; it
 * is read here once and printed with its date. Current sectoral caps and yearly flows are not taught.
 * The theory banks use the recognition builders of E01 through `own`, which gives a built template
 * its E22 id.
 */
import { factEntry } from '@/content/facts';
import type { Difficulty, Question } from '@/content/types';
import type { Template } from '../api';
import { isoWords } from '../L/L20.shared';

export { answerText, count, err, numericMcq, readNumber, shows, textMcq, withRetries, PERCENT, type McqBody, type OptionFormat } from '../shared/objective';

export const TOPIC = 'E22';

/** Static fields of an E22 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** A template made by a recognition builder of E01, under its E22 id. */
export function own<Q extends Question>(t: Template<Q>): Template<Q> {
  return { ...t, id: t.id.replace(/^E01\./, `${TOPIC}.`), topicId: TOPIC };
}

export const FACTS_ON = '2026-10-30';

const line = factEntry('fdiListedStakeMinPct', FACTS_ON);

/** The stake in a listed Indian company at which foreign investment counts as direct, in percent. */
export const STAKE_LINE = line.value;
export const STAKE_LINE_FROM = isoWords(line.from);

export const FDI = 'foreign direct investment';
export const FPI = 'foreign portfolio investment';

/** The rule as a sentence, with the date it took effect. */
export const LINE_RULE = `Under the rules in force from ${STAKE_LINE_FROM}, a person resident outside India who takes ${STAKE_LINE}% or more of the post-issue paid-up equity capital, on a fully diluted basis, of a listed Indian company makes ${FDI}; a stake below ${STAKE_LINE}% is ${FPI}.`;
