import type { FormatQuestion, FormatRow } from '@/content/types';
import { rich, table } from '@/content/rich';
import { schedule, type YearLine } from '@/engine/accounting/depreciation';
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { digits } from './util';

const NAMES = ['Devika', 'Harish', 'Pooja', 'Rajan', 'Sneha'] as const;

/** Worked example: a statement to complete, with row labels, accepted alternative labels and whole-rupee cells. */
export const formatSample: Template<FormatQuestion> = {
  id: 'sample.format',
  topicId: 'SAMPLE',
  conceptId: 'sample',
  kind: 'format',
  difficulty: 'medium',
  version: 1,
  marks: 3,
  generate(rng) {
    const name = rng.pick(NAMES);
    const cost = rng.step(40000, 200000, 10000);
    const rate = rng.pick([10, 20, 25]);
    const years = schedule({ cost, residual: 0, ratePct: rate, purchasedMonth: 12 }, 'wdv', 2);
    if (!years.every((y) => isWhole(y.depreciation) && isWhole(y.closing))) return null;

    const row = (label: string, pick: (y: YearLine) => number, subtotal = false): FormatRow => ({
      label,
      cells: years.map((y) => roundTo(pick(y), 0)),
      ...(subtotal ? { subtotal } : {}),
    });
    return {
      prompt: rich(`${name} buys a machine. Complete the depreciation schedule for the first two years.`, [
        table(['Cost', 'Rate (written-down value)'], [[formatRupees(cost), formatPercent(rate, 0)]]),
      ]),
      conventions: [
        'Depreciation is charged on the written-down value method.',
        'A full year of depreciation is charged in Year 1.',
      ],
      hints: ['Year 2 starts with the closing book value of Year 1.'],
      working: [
        { title: 'Year 1', text: `${formatRupees(cost)} x ${rate}% = ${formatRupees(years[0]?.depreciation ?? 0)}` },
        {
          title: 'Year 2',
          text: `${formatRupees(years[1]?.opening ?? 0)} x ${rate}% = ${formatRupees(years[1]?.depreciation ?? 0)}`,
        },
      ],
      explanation: 'Each year the rate is applied to the book value at the start of that year.',
      title: 'Depreciation schedule',
      columns: ['Year 1', 'Year 2'],
      labels: ['Opening book value', 'Depreciation', 'Closing book value', 'Accumulated depreciation'],
      answer: [
        row('Opening book value', (y) => y.opening + y.addition),
        row('Depreciation', (y) => y.depreciation),
        row('Closing book value', (y) => y.closing, true),
      ],
      alternatives: { 'Opening book value': ['Opening WDV'], 'Closing book value': ['Closing WDV'] },
      errors: [
        {
          value: 'Depreciation',
          mistake: 'Charged Year 2 on the original cost.',
          why: 'Written-down value depreciation uses the opening book value of each year.',
          key: true,
        },
      ],
    };
  },
  verify(q) {
    const [cost, rate] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(digits);
    const [opening, dep, closing] = ['Opening book value', 'Depreciation', 'Closing book value'].map(
      (label) => q.answer.find((r) => r.label === label)?.cells,
    );
    if (cost === undefined || rate === undefined || !opening || !dep || !closing) return false;
    return [1, 2].every((n) => {
      const book = cost * (1 - rate / 100) ** n; // closed form, not year by year
      const before = cost * (1 - rate / 100) ** (n - 1);
      return (
        Math.abs((closing[n - 1] ?? NaN) - book) < 1e-6 &&
        Math.abs((opening[n - 1] ?? NaN) - before) < 1e-6 &&
        Math.abs((dep[n - 1] ?? NaN) - (before - book)) < 1e-6
      );
    });
  },
};
