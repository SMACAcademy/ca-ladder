import type { EntryQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { slmAnnual } from '@/engine/accounting/depreciation';
import { formatRupees, isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { digits } from './util';

const FIRMS = ['Sundaram Engineering', 'Kaveri Textiles', 'Anand Printers', 'Bharat Plastics'] as const;
const ASSETS = ['Machinery', 'Furniture', 'Computers'] as const;

/** Worked example: a journal entry marked line by line, with whole-rupee amounts. */
export const entrySample: Template<EntryQuestion> = {
  id: 'sample.entry',
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'entry',
  difficulty: 'medium',
  version: 1,
  marks: 2,
  generate(rng) {
    const firm = rng.pick(FIRMS);
    const asset = `${rng.pick(ASSETS)} A/c`;
    const residual = rng.step(10000, 40000, 10000);
    const cost = residual + rng.step(60000, 300000, 20000);
    const life = rng.pick([4, 5, 8, 10]);
    const charge = slmAnnual(cost, residual, life);
    if (!isWhole(charge)) return null;

    const line = (account: string, side: 'dr' | 'cr', amount: number) => ({ account, side, amount });
    const slip = Math.round(cost / life); // the slip: residual value not deducted
    return {
      prompt: rich(`${firm} charges a full year of depreciation at the end of the first year. Record the journal entry.`, [
        table(['Asset', 'Cost', 'Residual value', 'Useful life'], [[asset, formatRupees(cost), formatRupees(residual), `${life} years`]]),
      ]),
      conventions: ['Depreciation is charged on the straight-line method.', 'The asset account is credited directly.'],
      hints: ['Debit the expense and credit the asset.'],
      working: [{ title: 'Yearly charge', text: `(${formatRupees(cost)} - ${formatRupees(residual)}) / ${life} = ${formatRupees(charge)}` }],
      explanation: `Depreciation expense is debited and the asset is credited with ${formatRupees(charge)}.`,
      accounts: ['Depreciation A/c', asset, 'Cash A/c', 'Capital A/c'],
      answer: [line('Depreciation A/c', 'dr', charge), line(asset, 'cr', charge)],
      narration: 'Being depreciation charged for the year',
      errors: [
        { value: [line('Depreciation A/c', 'cr', charge), line(asset, 'dr', charge)], mistake: 'Reversed the debit and credit.', why: 'The expense is debited; the asset falls, so it is credited.' },
        { value: [line('Depreciation A/c', 'dr', slip), line(asset, 'cr', slip)], mistake: 'Ignored the residual value.', why: 'Only cost less residual value is written off over the life.' },
      ],
    };
  },
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows[0] ?? [];
    const [, cost, residual, life] = row.map(digits);
    if (cost === undefined || residual === undefined || life === undefined) return false;
    const debit = q.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
    const credit = q.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
    const wanted = ((1 - residual / cost) * cost) / life; // rate on cost, then back to rupees
    const debited = q.answer.filter((l) => l.side === 'dr').map((l) => l.account);
    const credited = q.answer.filter((l) => l.side === 'cr').map((l) => l.account);
    const sides = debited.join() === 'Depreciation A/c' && credited.join() === (row[0] ?? '');
    return sides && debit === credit && Math.abs(debit - wanted) < 1e-6 && q.answer.length === 2;
  },
};
