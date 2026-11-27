import type { LongQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { disposal } from '@/engine/accounting/depreciation';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { digits } from './util';

const NAMES = ['Farhan', 'Geeta', 'Hari', 'Indira', 'Jayant'] as const;

/** Worked example: a long answer scored by ticked steps; the steps carry the numbers a learner should reach. */
export const longSample: Template<LongQuestion> = {
  id: 'sample.long',
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'long',
  difficulty: 'complex',
  version: 1,
  marks: 4,
  generate(rng) {
    const name = rng.pick(NAMES);
    const life = rng.int(5, 10);
    const annual = rng.step(6000, 30000, 3000); // a multiple of 3000 keeps every month's share a whole rupee
    const residual = rng.step(0, 30000, 10000);
    const cost = residual + annual * life;
    const yearsHeld = rng.int(1, 3);
    const months = rng.int(3, 9);
    const asset = { cost, residual, lifeYears: life, purchasedMonth: 12 };
    const bookValue = disposal(asset, 'slm', yearsHeld, months, 0, true).bookValueAtSale;
    const proceeds = Math.max(bookValue + rng.step(-12000, 12000, 2000), 1000);
    const sale = disposal(asset, 'slm', yearsHeld, months, proceeds, true);
    if (sale.profitOrLoss === 0) return null; // a sale at book value teaches nothing here

    const result = `${sale.profitOrLoss > 0 ? 'Profit' : 'Loss'} on sale = ${formatRupees(Math.abs(sale.profitOrLoss))}`;
    return {
      prompt: rich(
        `${name} bought a machine at the start of Year 1 and sold it ${months} months into Year ${yearsHeld + 1}. Work out the profit or loss on sale.`,
        [
          table(
            ['Cost', 'Residual value', 'Useful life', 'Sale proceeds'],
            [[formatRupees(cost), formatRupees(residual), `${life} years`, formatRupees(proceeds)]],
          ),
        ],
      ),
      conventions: [
        'Depreciation is charged on the straight-line method.',
        'In the year of sale, depreciation is charged for the months held.',
      ],
      hints: ['Book value on the sale date is cost less all depreciation to that date.'],
      working: [
        {
          title: 'Depreciation to the sale date',
          text: `${formatRupees(annual)} x ${yearsHeld} + ${formatRupees(sale.depreciationToSale)} for ${months} months`,
        },
        { title: 'Profit or loss', text: `${formatRupees(proceeds)} - ${formatRupees(sale.bookValueAtSale)}` },
      ],
      explanation: `${result}, found by comparing the proceeds with the book value on the date of sale.`,
      steps: [
        { text: `Yearly charge = ${formatRupees(annual)}`, marks: 1 },
        { text: `Depreciation for ${months} months of the sale year = ${formatRupees(sale.depreciationToSale)}`, marks: 1 },
        { text: `Book value on the sale date = ${formatRupees(sale.bookValueAtSale)}`, marks: 1 },
        { text: result, marks: 1 },
      ],
    };
  },
  verify(q) {
    const [cost, residual, life, proceeds] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(digits);
    const found = /(\d+) months into Year (\d+)/.exec(q.prompt.text);
    if (cost === undefined || residual === undefined || life === undefined || proceeds === undefined) return false;
    if (!found) return false;
    const elapsedYears = Number(found[2]) - 1 + Number(found[1]) / 12;
    const gain = proceeds - (cost - ((cost - residual) / life) * elapsedYears); // one elapsed-time sum
    const last = q.steps.at(-1)?.text ?? '';
    return (
      last.startsWith(gain > 0 ? 'Profit' : 'Loss') &&
      last.includes(formatRupees(Math.abs(gain))) &&
      q.steps.reduce((sum, s) => sum + s.marks, 0) === q.marks
    );
  },
};
