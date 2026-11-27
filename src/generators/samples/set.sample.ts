import type { NumericQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { schedule, slmAnnual } from '@/engine/accounting/depreciation';
import { formatRupees, isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { digits } from './util';

const NAMES = ['Arjun', 'Bhavna', 'Chandra', 'Deepak', 'Esha'] as const;
const ID = 'sample.set';
const VERSION = 1;

/** Worked example: one shared scenario with two numeric parts; the set carries the hints and working. */
export const setSample: Template<SetQuestion> = {
  id: ID,
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'set',
  difficulty: 'medium',
  version: VERSION,
  marks: 2,
  generate(rng, ctx) {
    const name = rng.pick(NAMES);
    const residual = rng.step(10000, 50000, 5000);
    const cost = residual + rng.step(50000, 300000, 10000);
    const life = rng.pick([4, 5, 8, 10]);
    const annual = slmAnnual(cost, residual, life);
    const years = schedule({ cost, residual, lifeYears: life, purchasedMonth: 12 }, 'slm', 2);
    const bookValue = years.at(-1)?.closing ?? NaN;
    if (!isWhole(annual) || !isWhole(bookValue)) return null;

    const part = (n: number, text: string, answer: number): NumericQuestion => ({
      id: `gen:${ID}:${VERSION}:${ctx.seed}#${n}`,
      templateId: ID,
      topicId: 'SAMPLE',
      conceptId: 'sample',
      kind: 'numeric',
      difficulty: 'medium',
      marks: 1,
      prompt: rich(text),
      conventions: ['Straight-line method, with a full year of depreciation each year.'],
      hints: [],
      working: [],
      explanation: `The answer is ${formatRupees(answer)}.`,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: formatRupees(answer),
      errors: [],
    });
    return {
      prompt: rich(`${name} runs a workshop and buys a machine. Answer both parts.`, [
        table(
          ['Cost', 'Residual value', 'Useful life'],
          [[formatRupees(cost), formatRupees(residual), `${life} years`]],
        ),
      ]),
      conventions: ['Depreciation is charged on the straight-line method.'],
      hints: ['Part (b) needs the yearly charge from part (a).'],
      working: [
        { title: 'Part (a)', text: `(${formatRupees(cost)} - ${formatRupees(residual)}) / ${life} = ${formatRupees(annual)}` },
        { title: 'Part (b)', text: `${formatRupees(cost)} - 2 x ${formatRupees(annual)} = ${formatRupees(bookValue)}` },
      ],
      explanation:
        'The yearly charge is cost less residual value over life; the book value falls by that charge each year.',
      items: [
        part(1, 'Find the yearly depreciation.', annual),
        part(2, 'Find the book value at the end of Year 2.', bookValue),
      ],
    };
  },
  verify(q) {
    const [cost, residual, life] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(digits);
    if (cost === undefined || residual === undefined || life === undefined) return false;
    const rate = (cost - residual) / cost / life; // yearly charge as a fraction of cost
    const [first, second] = q.items;
    if (q.items.length !== 2 || first?.kind !== 'numeric' || second?.kind !== 'numeric') return false;
    return (
      Math.abs(first.answer - rate * cost) < 1e-6 &&
      Math.abs(second.answer - cost * (1 - 2 * rate)) < 1e-6 &&
      q.items.reduce((sum, item) => sum + item.marks, 0) === q.marks
    );
  },
};
