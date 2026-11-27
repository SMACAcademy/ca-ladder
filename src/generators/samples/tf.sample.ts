import type { TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { slmAnnual } from '@/engine/accounting/depreciation';
import { formatRupees, isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { digits } from './util';

const FIRMS = ['Meena Traders', 'Kaveri Textiles', 'Anand Printers', 'Lakshmi Foods'] as const;

/** Worked example: a true/false statement that is false in a way a learner commonly slips on. */
export const tfSample: Template<TfQuestion> = {
  id: 'sample.tf',
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'tf',
  difficulty: 'easy',
  version: 1,
  marks: 2,
  generate(rng) {
    const firm = rng.pick(FIRMS);
    const residual = rng.step(10000, 50000, 5000);
    const cost = residual + rng.step(40000, 400000, 10000);
    const life = rng.pick([4, 5, 6, 8, 10]);
    const correct = slmAnnual(cost, residual, life);
    const ignoresResidual = cost / life; // the slip: residual value not deducted
    if (!isWhole(correct) || !isWhole(ignoresResidual)) return null;

    const answer = rng.bool();
    const stated = answer ? correct : ignoresResidual;
    return {
      prompt: rich(`${firm} claims the yearly straight-line depreciation is ${formatRupees(stated)}. Is the claim true or false?`, [
        table(['Cost', 'Residual value', 'Useful life'], [[formatRupees(cost), formatRupees(residual), `${life} years`]]),
      ]),
      conventions: ['Depreciation is charged on the straight-line method.'],
      hints: ['Deduct the residual value from the cost before dividing.'],
      working: [{ title: 'Compute the charge', text: `(${formatRupees(cost)} - ${formatRupees(residual)}) / ${life} = ${formatRupees(correct)}` }],
      explanation: `The straight-line charge is (cost - residual value) / life = ${formatRupees(correct)} a year.`,
      answer,
      reason: answer
        ? `The charge is ${formatRupees(correct)}, which matches the claim.`
        : `The claim ignores the residual value. The correct charge is ${formatRupees(correct)}.`,
      errors: [
        answer
          ? { value: false, mistake: 'Rejected a correct figure.', why: 'Cost less residual value, divided by life, gives exactly the claimed amount.' }
          : { value: true, mistake: 'Divided the full cost by the life.', why: 'Only the depreciable amount, cost less residual value, is spread over the life.', key: true },
      ],
    };
  },
  verify(q) {
    const [cost, residual, life] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(digits);
    const claimed = digits(/₹ [\d,]+/.exec(q.prompt.text)?.[0]);
    if (cost === undefined || residual === undefined || life === undefined) return false;
    // A different route: does the claimed yearly charge, repeated over the life, use up exactly cost less residual?
    return (Math.abs(claimed * life - (cost - residual)) < 1e-9) === q.answer;
  },
};
