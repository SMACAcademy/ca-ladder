import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';
import { compoundInterest, simpleInterest } from '@/engine/finance/interest';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import { digits } from './util';

const NAMES = ['Anita', 'Ravi', 'Meena', 'Karthik', 'Divya', 'Suresh'] as const;

/** Worked example: a multiple-choice question whose wrong options are named common errors. */
export const mcqSample: Template<McqQuestion> = {
  id: 'sample.mcq',
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'mcq',
  difficulty: 'easy',
  version: 1,
  marks: 1,
  generate(rng) {
    const name = rng.pick(NAMES);
    const principal = rng.step(8000, 60000, 500);
    const rate = rng.step(5, 12, 0.5);
    const years = rng.int(2, 5);
    const interest = simpleInterest(principal, rate, years);
    if (!isWhole(interest)) return null; // reject awkward seeds so every answer is a whole rupee

    const wrong = (value: number, mistake: string, why: string, key?: true) => ({
      value: formatRupees(value),
      mistake,
      why,
      ...(key ? { key } : {}),
    });
    const { options, answer, errors } = mcqFromErrors(rng, formatRupees(interest), [
      wrong(interest / years, 'Found one year of interest only.', 'Simple interest grows with every year, so multiply by the number of years.', true),
      wrong(compoundInterest(principal, rate, years), 'Used compound interest.', 'Simple interest is charged on the original principal every year.'),
      wrong(principal + interest, 'Gave the amount, not the interest.', 'The amount includes the principal; interest is only the extra.'),
      wrong(roundTo(interest * 12, 0), 'Treated the rate as monthly.', 'The rate is per year, so the years are not converted to months.'),
    ]);
    return {
      prompt: rich(`${name} invests money at simple interest. How much interest does ${name} earn?`, [
        table(['Principal', 'Rate per year', 'Time'], [[formatRupees(principal), formatPercent(rate, 1), `${years} years`]]),
      ]),
      conventions: ['Simple interest is charged on the original principal.'],
      hints: ['Interest = principal x rate x time / 100.'],
      working: [{ title: 'Apply the formula', text: `${formatRupees(principal)} x ${formatPercent(rate, 1)} x ${years} / 100 = ${formatRupees(interest)}` }],
      explanation: `Simple interest = ${formatRupees(principal)} x ${formatPercent(rate, 1)} x ${years} / 100 = ${formatRupees(interest)}.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const [principal, rate, years] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(digits);
    if (principal === undefined || rate === undefined || years === undefined) return false;
    const yearly = (principal * rate) / 100; // a different route: one year's interest, then the years
    const shown = digits(q.options.find((o) => o.id === q.answer)?.text);
    return Math.abs(yearly * years - shown) < 1e-9;
  },
};
