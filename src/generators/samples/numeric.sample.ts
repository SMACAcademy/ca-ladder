import type { NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatPercent, formatRupees, roundTo } from '@/engine/math/money';
import { ciMinusSi, compoundInterest, simpleInterest } from '@/engine/finance/interest';
import type { Template } from '../api';
import { digits } from './util';

const NAMES = ['Kavya', 'Imran', 'Lakshmi', 'Gopal', 'Nisha', 'Venkat'] as const;

/** Worked example: a numeric answer with a tolerance, a display string and numeric common errors. */
export const numericSample: Template<NumericQuestion> = {
  id: 'sample.numeric',
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'numeric',
  difficulty: 'medium',
  version: 1,
  marks: 2,
  generate(rng) {
    const name = rng.pick(NAMES);
    const principal = rng.step(10000, 100000, 10000);
    const rate = rng.int(4, 15);
    const answer = ciMinusSi(principal, rate, 2); // P (r/100)^2, a whole number for these inputs
    const si = simpleInterest(principal, rate, 2);
    const ci = compoundInterest(principal, rate, 2);
    return {
      prompt: rich(`${name} deposits money for 2 years. Find the difference between the compound interest and the simple interest.`, [
        table(['Principal', 'Rate per year'], [[formatRupees(principal), formatPercent(rate, 0)]]),
      ]),
      conventions: ['Interest is compounded yearly.', 'Give the answer in whole rupees.'],
      hints: ['Work out both interests, or use P x (r/100) squared for two years.'],
      working: [
        { title: 'Simple interest', text: `${formatRupees(principal)} x ${rate} x 2 / 100 = ${formatRupees(si)}` },
        { title: 'Compound interest', text: `Amount less principal = ${formatRupees(roundTo(ci, 0))}` },
        { title: 'Difference', text: `${formatRupees(roundTo(ci, 0))} - ${formatRupees(si)} = ${formatRupees(answer)}` },
      ],
      explanation: `Compound interest is ${formatRupees(roundTo(ci, 0))} and simple interest is ${formatRupees(si)}, so the difference is ${formatRupees(answer)}.`,
      unit: 'rupees',
      answer: roundTo(answer, 0),
      tolerance: 0,
      display: formatRupees(answer),
      errors: [
        { value: roundTo(ci, 0), mistake: 'Gave the compound interest alone.', why: 'The question asks for the difference, so the simple interest must be taken off.', key: true },
        { value: si, mistake: 'Gave the simple interest alone.', why: 'Both interests are needed to find how much more compounding earns.' },
      ],
    };
  },
  verify(q) {
    const [principal, rate] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(digits);
    if (principal === undefined || rate === undefined) return false;
    const amount = principal * (1 + rate / 100) * (1 + rate / 100); // year by year, not the closed form
    const difference = amount - principal - (principal * rate * 2) / 100;
    return Math.abs(difference - q.answer) < 1e-6 && q.display === formatRupees(q.answer);
  },
};
