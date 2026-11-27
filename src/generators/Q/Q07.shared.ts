/**
 * Shared pieces for the Q07 templates: template metadata, the convention sentences, the factors a
 * question prints, and a builder for "which term is this" questions. The option builders and number
 * formats come through Q06's shared file, so the finance topics show their options the same way.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { discount, pvAnnuity } from '@/engine/finance/annuity';
import type { Template } from '../api';
import { answerText, err, person, r4, textMcq, withRetries, type McqBody } from './Q06.shared';

export * from './Q06.shared';
export { COUNT, asShown, minimumGap } from '../shared/objective';

export const TOPIC = 'Q07';

/** Static fields of a Q07 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const BOND_TERMS = 'Interest is paid at the end of each year on the face value, and the face value is repaid at the end of the term.';
export const BOND_TERMS_HALF = 'Half of the yearly interest on the face value is paid at the end of each half-year, and the face value is repaid at the end of the term.';
export const BOND_VALUE = 'The value of a bond is the present value of its interest and its repayment at the required rate of return.';
export const FINAL_ROUND = 'Round only the final answer to the nearest rupee.';
export const MONTH_END = 'Each instalment is paid at the end of the month, the first one month after the loan is taken.';
export const ON_BALANCE = 'Interest for each month is charged on the balance outstanding at the start of that month, at one-twelfth of the yearly rate.';
export const ROUND_EMI = 'Round the instalment to the nearest rupee before using it further.';
export const REAL_RULE = 'Real rate of return = nominal rate of return − inflation rate.';
export const RATE_2DP = 'Give the rate correct to two decimal places.';
export const YEARS_1DP = 'Give the number of years correct to one decimal place.';
export const CAGR_RULE = 'CAGR = (end value ÷ beginning value)^(1/n) − 1, where n is the number of years between the two values.';
export const ROOT_GIVEN = 'Use the values given in the question, which are rounded to four decimal places.';
export const RENT_END = 'Each rental is paid at the end of its year.';
export const ON_OPENING = (d: number) => `Depreciation is charged at ${d}% a year on the value at the start of each year (the reducing balance).`;

// ---------------------------------------------------------------- factors printed in a question

/** Present value of ₹ 1 a period for n periods, as printed. */
export const annuityFactor = (ratePct: number, n: number) => r4(pvAnnuity(1, ratePct, n));
/** Present value of ₹ 1 due after n periods, as printed. */
export const discountFactor = (ratePct: number, n: number) => r4(discount(ratePct, n));

const SITES = ['a revision sheet', 'an investor’s notebook', 'a bank’s leaflet', 'a finance class handout', 'an annual report', 'a fund’s fact sheet'] as const;

// ---------------------------------------------------------------- terms

export interface Term {
  term: string;
  definition: string;
  /** The term a learner most often mixes this one up with. */
  confused: string;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** A term-and-meaning question over a list of terms, asked either way round. */
export function termsTemplate(name: string, conceptId: string, list: Term[]): Template<McqQuestion> {
  return {
    ...mcqMeta(name, conceptId, 'easy'),
    generate: withRetries((rng): McqBody | null => {
      const who = person(rng);
      const target = rng.pick(list);
      const askTerm = rng.bool();
      const others = list.filter((t) => t.term !== target.term);
      const errors: CommonError<string>[] = others.map((t) =>
        err(
          askTerm ? t.term : t.definition,
          `Mixed up ${lowerFirst(target.term)} with ${lowerFirst(t.term)}.`,
          `${target.term}: ${lowerFirst(target.definition)} ${t.term}: ${lowerFirst(t.definition)}`,
          t.term === target.confused ? true : undefined,
        ),
      );
      const prompt = askTerm
        ? `${who} reads this line in ${rng.pick(SITES)}: “${target.definition}” Which term does it describe?`
        : `${who} meets the term “${target.term}” in ${rng.pick(SITES)}. What does it mean?`;
      return textMcq(rng, {
        prompt: rich(prompt),
        conventions: [],
        hints: ['Say the meaning in your own words before you look at the options.'],
        working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
        explanation: `${target.term} means this: ${lowerFirst(target.definition)}`,
        correct: askTerm ? target.term : target.definition,
        errors,
      });
    }),
    verify(q) {
      const t = q.prompt.text;
      const asked = list.find((x) => t.includes(x.definition)) ?? list.find((x) => t.includes(`“${x.term}”`));
      if (asked === undefined) return false;
      return answerText(q) === (t.includes(asked.definition) ? asked.term : asked.definition);
    },
  };
}
