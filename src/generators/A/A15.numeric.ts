/**
 * A15 numeric templates: interest on drawings and on capital, a partner's loan when the deed is silent,
 * commission, shares of profit, guarantees, closing capital and current-account balances, and past
 * adjustments. Each `generate` builds its numbers forwards; each `verify` reads the printed figures back
 * from the prompt and recomputes the answer by another route (month-by-month products, a ledger walk).
 */
import type { Difficulty, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import { interestForMonths, splitFloat } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import {
  FIXED,
  FLUCTUATING,
  IOC_ON_CHANGES,
  IOC_ON_OPENING,
  IOC_OUT_OF_PROFITS,
  IOD_NO_DATES,
  IOD_TO_YEAR_END,
  SIGNED_CREDIT,
  TOPIC,
  amountFor,
  creditOrDebit,
  err,
  firmScenario,
  iocRate,
  iodRate,
  namesIn,
  numericBody,
  range,
  rateIn,
  ratioIn,
} from './A15.shared';
import {
  FY_END,
  MONTHS,
  WHOLE_RUPEES,
  andList,
  firstOf,
  monthIndexIn,
  months,
  near,
  ratioText,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  yearEnd,
  yearStart,
} from './partnership.shared';

const MARKS: Record<Difficulty, number> = { easy: 2, medium: 3, complex: 4 };

function meta(id: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id, topicId: TOPIC, conceptId, kind: 'numeric' as const, difficulty, version, marks: MARKS[difficulty] };
}

type Q = NumericQuestion;
const rowsOf = (q: Q, t = 0) => q.prompt.tables?.[t]?.rows ?? [];
/** The row whose first cell matches. */
const rowWhere = (q: Q, test: (first: string) => boolean, t = 0) => rowsOf(q, t).find((r) => test(r[0] ?? '')) ?? [];
/** The partner named in a phrase such as 'charged to Asha' at the end of the prompt. */
const askedIn = (text: string, lead: string) => new RegExp(`${lead} (\\w+)`).exec(text)?.[1] ?? '';

// ================================================================ c5: interest on drawings

export const iodNoDatesTemplate: Template<Q> = {
  ...meta('A15.iod-no-dates', 'c5', 'easy'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const dx = rng.step(24000, 240000, 1000);
    const dy = rng.step(24000, 240000, 1000);
    const ix = interestForMonths(dx, r, 6);
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. Their drawings for the year ended ${yearEnd(f.startYear)} are shown below; the dates of the withdrawals were not recorded. Find the interest on drawings to be charged to ${x}.`,
      `The partners of ${f.name}, ${x} and ${y}, withdrew the amounts below during the year ended ${yearEnd(f.startYear)}, on dates nobody noted. Work out the interest on drawings to be charged to ${x}.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Partner', 'Drawings during the year'], [[x, rupees(dx)], [y, rupees(dy)]])]),
      conventions: [iodRate(r), IOD_NO_DATES, FY_END, WHOLE_RUPEES],
      hints: ['When the dates are not known, the drawings are taken as spread evenly over the year.', 'On average the money was out of the business for half the year.'],
      working: [
        { title: 'Average period', text: 'Dates not known: 6 months.' },
        { title: `Interest on ${x}’s drawings`, text: `${rupees(dx)} × ${r}% × 6/12 = ${rupees(ix)}` },
      ],
      explanation: `With no dates, interest is charged on the total drawings for an average of six months: ${rupees(dx)} × ${r}% × 6/12 = ${rupees(ix)}.`,
      answer: ix,
      errors: [
        err(interestForMonths(dx, r), 'Charged interest for the whole year.', 'With the dates unknown, the drawings are taken as made evenly through the year, so on average each rupee was out for six months.', true),
        err(interestForMonths(dx, r, 6.5), 'Used six and a half months.', 'Six and a half months is the average only for equal drawings made at the start of every month; for unknown dates it is six months.'),
        err(interestForMonths(dx + dy, r, 6), 'Charged interest on both partners’ drawings.', `Only ${x}’s drawings are charged to ${x}.`),
        err(interestForMonths(dx, r, 5.5), 'Used five and a half months.', 'Five and a half months is the average only for equal drawings made at the end of every month.'),
      ],
    });
  },
  verify(q) {
    const name = askedIn(q.prompt.text, 'charged to');
    const d = readAmount(rowWhere(q, (c) => c === name)[1]);
    const r = rateIn(q.conventions, 'drawings');
    // Spread evenly: half the drawings out for the whole year is the same as all of it out for half.
    return near(q.answer, interestForMonths(d / 2, r)) && q.conventions.includes(IOD_NO_DATES);
  },
};

export const iodDatedTemplate: Template<Q> = {
  ...meta('A15.iod-dated-drawings', 'c5', 'easy'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([6, 8, 9, 10, 12]);
    const [i1, i2] = rng.shuffle(range(1, 11)).slice(0, 2).sort((a, b) => a - b) as [number, number];
    const a1 = amountFor(rng, [interestForMonths(1, r, 12 - i1)], 10000, 100000);
    const a2 = amountFor(rng, [interestForMonths(1, r, 12 - i2)], 10000, 100000);
    if (a1 === null || a2 === null) return null;
    const m1 = 12 - i1;
    const m2 = 12 - i2;
    const ans = interestForMonths(a1, r, m1) + interestForMonths(a2, r, m2);
    const d1 = firstOf(f.startYear, i1);
    const d2 = firstOf(f.startYear, i2);
    const text = rng.pick([
      `${x} is a partner in ${f.name} with ${y}. During the year ended ${yearEnd(f.startYear)}, ${x} withdrew the amounts below from the firm for personal use. Find the interest on drawings to be charged to ${x}.`,
      `${x} and ${y} run ${f.name} in partnership. ${x} made the drawings below in the year ended ${yearEnd(f.startYear)}. Calculate the interest on drawings to be charged to ${x}.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Date', 'Amount drawn'], [[d1, rupees(a1)], [d2, rupees(a2)]])]),
      conventions: [iodRate(r), IOD_TO_YEAR_END, FY_END, WHOLE_RUPEES],
      hints: ['Count the months from each drawing to 31 March.', 'Work out the interest on each drawing, then add.'],
      working: [
        { title: `Drawing of ${d1}`, text: `${rupees(a1)} × ${r}% × ${m1}/12 = ${rupees(interestForMonths(a1, r, m1))}` },
        { title: `Drawing of ${d2}`, text: `${rupees(a2)} × ${r}% × ${m2}/12 = ${rupees(interestForMonths(a2, r, m2))}` },
        { title: 'Total', text: `${rupees(interestForMonths(a1, r, m1))} + ${rupees(interestForMonths(a2, r, m2))} = ${rupees(ans)}` },
      ],
      explanation: `Each drawing bears interest only from the day it was taken to the year end: ${months(m1)} and ${months(m2)}, giving ${rupees(ans)} in all.`,
      answer: ans,
      errors: [
        err(interestForMonths(a1 + a2, r), 'Charged a full year’s interest on each drawing.', 'A drawing bears interest only from the date it is taken to the end of the year.', true),
        err(interestForMonths(a1, r, i1) + interestForMonths(a2, r, i2), 'Counted the months from 1 April up to each drawing.', 'Interest runs from the date the money left the business to 31 March, not from the start of the year.'),
        err(interestForMonths(a1 + a2, r, 6), 'Used the six-month average.', 'The six-month average is used only when the dates are not known; here each date is given.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'drawings');
    // Month by month: each drawing adds one month's interest for every month-end it is outstanding.
    let total = 0;
    for (const [date, amount] of rowsOf(q)) {
      const start = monthIndexIn(date ?? '');
      if (start < 0) return false;
      for (let m = start; m < 12; m++) total += (readAmount(amount) * r) / 1200;
    }
    return rowsOf(q).length === 2 && near(q.answer, total);
  },
};

export interface Pattern {
  key: 'month-start' | 'month-mid' | 'month-end' | 'quarter-start' | 'quarter-end';
  phrase: string;
  count: number;
  period: number;
}

export const PATTERNS: Pattern[] = [
  { key: 'month-start', phrase: 'at the beginning of every month', count: 12, period: 6.5 },
  { key: 'month-mid', phrase: 'in the middle of every month', count: 12, period: 6 },
  { key: 'month-end', phrase: 'at the end of every month', count: 12, period: 5.5 },
  { key: 'quarter-start', phrase: 'at the beginning of every quarter (1 April, 1 July, 1 October and 1 January)', count: 4, period: 7.5 },
  { key: 'quarter-end', phrase: 'at the end of every quarter (30 June, 30 September, 31 December and 31 March)', count: 4, period: 4.5 },
];

/** Months outstanding for each instalment of a pattern, counted to 31 March. */
export function outstanding(key: Pattern['key']): number[] {
  switch (key) {
    case 'month-start':
      return range(0, 11).map((i) => 12 - i);
    case 'month-mid':
      return range(0, 11).map((i) => 11.5 - i);
    case 'month-end':
      return range(0, 11).map((i) => 11 - i);
    case 'quarter-start':
      return [12, 9, 6, 3];
    case 'quarter-end':
      return [9, 6, 3, 0];
  }
}

export const iodEvenPatternTemplate: Template<Q> = {
  ...meta('A15.iod-even-pattern', 'c5', 'medium'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const p = rng.pick(PATTERNS);
    const r = rng.pick([6, 8, 9, 10, 12]);
    const a = p.count === 12 ? rng.step(5000, 30000, 1000) : rng.step(15000, 75000, 1000);
    const total = a * p.count;
    const ans = interestForMonths(total, r, p.period);
    const wrongStart = p.count === 12 ? 6.5 : 7.5;
    const wrongEnd = p.count === 12 ? 5.5 : 4.5;
    const errors = [
      err(interestForMonths(total, r, 6), 'Used the six-month average for drawings with unknown dates.', `The dates are known here: equal drawings ${p.phrase.replace(/ \(.*\)$/, '')} are out for ${p.period} months on average.`, p.period !== 6 ? true : undefined),
      err(interestForMonths(total, r), 'Charged a full year on the total drawings.', 'Each drawing is out of the business only from its own date to 31 March.', p.period === 6 ? true : undefined),
      err(interestForMonths(total, r, wrongStart), p.count === 12 ? 'Took the drawings as made at the start of each month.' : 'Took the drawings as made at the start of each quarter.', `The drawings were made ${p.phrase.replace(/ \(.*\)$/, '')}, which gives an average of ${p.period} months.`),
      err(interestForMonths(total, r, wrongEnd), p.count === 12 ? 'Took the drawings as made at the end of each month.' : 'Took the drawings as made at the end of each quarter.', `The drawings were made ${p.phrase.replace(/ \(.*\)$/, '')}, which gives an average of ${p.period} months.`),
      err(interestForMonths(a, r), 'Charged a year’s interest on one instalment only.', `There were ${p.count} instalments; interest is due on their total for the average period.`),
    ];
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. During the year ended ${yearEnd(f.startYear)}, ${x} withdrew ${rupees(a)} ${p.phrase}. Find the interest on drawings to be charged to ${x}.`,
      `In ${f.name}, a partnership of ${x} and ${y}, ${x} drew ${rupees(a)} ${p.phrase} of the year ended ${yearEnd(f.startYear)}. Calculate the interest on drawings to be charged to ${x}.`,
    ]);
    return numericBody({
      prompt: rich(text),
      conventions: [iodRate(r), 'Interest on drawings is charged from the date of each drawing to 31 March.', FY_END, WHOLE_RUPEES],
      hints: ['Add up the drawings for the year first.', 'Find the average number of months the drawings were out of the business.', 'For equal drawings, average the months of the first and the last drawing.'],
      working: [
        { title: 'Total drawings', text: `${rupees(a)} × ${p.count} = ${rupees(total)}` },
        { title: 'Average period', text: `Drawings ${p.phrase.replace(/ \(.*\)$/, '')}: ${p.period} months` },
        { title: 'Interest', text: `${rupees(total)} × ${r}% × ${p.period}/12 = ${rupees(ans)}` },
      ],
      explanation: `${p.count} equal drawings ${p.phrase.replace(/ \(.*\)$/, '')} are out for ${p.period} months on average, so the interest is ${rupees(total)} × ${r}% × ${p.period}/12 = ${rupees(ans)}.`,
      answer: ans,
      errors,
    });
  },
  verify(q) {
    const p = PATTERNS.find((x) => q.prompt.text.includes(x.phrase));
    const a = rupeesIn(q.prompt.text)[0];
    const r = rateIn(q.conventions, 'drawings');
    if (p === undefined || a === undefined) return false;
    // Product method over the instalments.
    const total = sumOf(outstanding(p.key).map((m) => interestForMonths(a, r, m)));
    return near(q.answer, total);
  },
};

export const iodProductTemplate: Template<Q> = {
  ...meta('A15.iod-product-method', 'c5', 'complex'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([6, 8, 10, 12]);
    const n = rng.int(3, 5);
    const idx = rng.shuffle(range(0, 11)).slice(0, n).sort((a, b) => a - b);
    const draws = idx.map((i) => ({ i, a: rng.step(6000, 60000, 3000) }));
    const product = sumOf(draws.map((d) => d.a * (12 - d.i)));
    const ans = (product * r) / 1200;
    const total = sumOf(draws.map((d) => d.a));
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. ${x} made the drawings below during the year ended ${yearEnd(f.startYear)}. Using the product method, find the interest on drawings to be charged to ${x}.`,
      `The drawings of ${x}, a partner in ${f.name} with ${y}, for the year ended ${yearEnd(f.startYear)} are listed below. Calculate the interest on drawings to be charged to ${x} by the product method.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Date', 'Amount drawn'], draws.map((d) => [firstOf(f.startYear, d.i), rupees(d.a)]))]),
      conventions: [iodRate(r), IOD_TO_YEAR_END, FY_END, WHOLE_RUPEES],
      hints: ['Multiply each drawing by the months from its date to 31 March.', 'Add the products and charge one month’s interest on the total.'],
      working: [
        { title: 'Products', text: draws.map((d) => `${rupees(d.a)} × ${12 - d.i} = ${rupees(d.a * (12 - d.i))}`).join('; ') },
        { title: 'Sum of products', text: rupees(product) },
        { title: 'Interest', text: `${rupees(product)} × ${r}% × 1/12 = ${rupees(ans)}` },
      ],
      explanation: `The products add to ${rupees(product)}, which is the same as that sum outstanding for one month, so the interest is ${rupees(product)} × ${r}% ÷ 12 = ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err((sumOf(draws.map((d) => d.a * d.i)) * r) / 1200, 'Counted the months from 1 April up to each drawing.', 'Interest runs from the date of each drawing to the end of the year.', true),
        err(interestForMonths(total, r, 6), 'Used the six-month average on the total.', 'The six-month average is only for drawings whose dates are not known.'),
        err(interestForMonths(total, r), 'Charged a full year on the total drawings.', 'Each drawing bears interest only from its own date.'),
        err((sumOf(draws.map((d) => d.a * (11 - d.i))) * r) / 1200, 'Counted one month fewer for each drawing.', 'From the first of a month to 31 March includes that month: a drawing on 1 January is out for 3 months.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'drawings');
    let total = 0;
    for (const [date, amount] of rowsOf(q)) {
      const i = monthIndexIn(date ?? '');
      if (i < 0) return false;
      total += interestForMonths(readAmount(amount), r, MONTHS.length - i);
    }
    return near(q.answer, total);
  },
};

// ================================================================ c4: interest on capital

export const iocFullYearTemplate: Template<Q> = {
  ...meta('A15.ioc-full-year', 'c4', 'easy'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const cx = rng.step(200000, 1000000, 10000);
    const cy = rng.step(200000, 1000000, 10000);
    const close = (c: number) => c + rng.step(-Math.round(c / 10000) * 1000, Math.round(c / 4000) * 1000, 1000);
    const kx = close(cx);
    const ky = close(cy);
    if (kx === cx || kx <= 0 || ky <= 0) return null;
    const ans = interestForMonths(cx, r);
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. Their capital accounts showed the balances below. The partnership deed allows interest on capital. Find the interest on capital for ${x} for the year ended ${yearEnd(f.startYear)}.`,
      `The deed of ${f.name}, the firm of ${x} and ${y}, provides for interest on capital. Using the balances below, work out the interest on capital for ${x} for the year ended ${yearEnd(f.startYear)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Partner', `Capital on ${yearStart(f.startYear)}`, `Capital on ${yearEnd(f.startYear)}`], [[x, rupees(cx), rupees(kx)], [y, rupees(cy), rupees(ky)]])]),
      conventions: [iocRate(r), IOC_ON_OPENING, 'No capital was introduced or withdrawn during the year.', FY_END, WHOLE_RUPEES],
      hints: ['Which balance does the deed tell you to use?', 'The capital stayed in the business for the whole year.'],
      working: [{ title: `Interest on ${x}’s capital`, text: `${rupees(cx)} × ${r}% = ${rupees(ans)}` }],
      explanation: `Interest is allowed on the capital at the start of the year, ${rupees(cx)}, for twelve months: ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(interestForMonths(kx, r), 'Used the capital at the end of the year.', 'The closing capital already includes the year’s profit and drawings; interest is on the opening capital.', true),
        err(interestForMonths(cx + cy, r), 'Took interest on the firm’s total capital.', `Each partner gets interest on that partner’s own capital; ${x}’s is ${rupees(cx)}.`),
        err(interestForMonths((cx + kx) / 2, r), 'Used the average of the opening and closing capitals.', 'The deed allows interest on the opening capital, and no capital was brought in or taken out.'),
      ],
    });
  },
  verify(q) {
    const name = askedIn(q.prompt.text, 'interest on capital for');
    const r = rateIn(q.conventions, 'capital');
    const c = readAmount(rowWhere(q, (n) => n === name)[1]);
    return q.prompt.tables?.[0]?.head[1]?.startsWith('Capital on 1 April') === true && near(q.answer, (c * r) / 100);
  },
};

export const iocWithChangesTemplate: Template<Q> = {
  ...meta('A15.ioc-with-changes', 'c4', 'medium'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const c = rng.step(200000, 900000, 10000);
    const shape = rng.pick(['add', 'withdraw', 'both'] as const);
    const [iA, iW] = rng.shuffle(range(1, 11)).slice(0, 2) as [number, number];
    const A = shape === 'withdraw' ? 0 : amountFor(rng, [interestForMonths(1, r, 12 - iA), interestForMonths(1, r, iA)], 20000, 200000, 10000);
    const W = shape === 'add' ? 0 : amountFor(rng, [interestForMonths(1, r, 12 - iW), interestForMonths(1, r, iW)], 20000, Math.min(200000, c / 2), 10000);
    if (A === null || W === null) return null;
    const mA = 12 - iA;
    const mW = 12 - iW;
    const ans = interestForMonths(c, r) + interestForMonths(A, r, mA) - interestForMonths(W, r, mW);
    const rows = [[yearStart(f.startYear), 'Capital at the start of the year', rupees(c)]];
    if (A > 0) rows.push([firstOf(f.startYear, iA), 'Additional capital introduced', rupees(A)]);
    if (W > 0) rows.push([firstOf(f.startYear, iW), 'Capital withdrawn (not drawings)', rupees(W)]);
    rows.sort((p, q) => monthIndexIn(p[0] ?? '') - monthIndexIn(q[0] ?? ''));
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. The movements in ${x}’s capital during the year ended ${yearEnd(f.startYear)} are shown below. Find the interest on capital to be allowed to ${x} for the year.`,
      `${x}’s capital in ${f.name}, a firm owned with ${y}, changed during the year ended ${yearEnd(f.startYear)} as shown below. Calculate the interest on capital to be allowed to ${x}.`,
    ]);
    const workLines = [`${rupees(c)} × ${r}% × 12/12 = ${rupees(interestForMonths(c, r))}`];
    if (A > 0) workLines.push(`add ${rupees(A)} × ${r}% × ${mA}/12 = ${rupees(interestForMonths(A, r, mA))}`);
    if (W > 0) workLines.push(`less ${rupees(W)} × ${r}% × ${mW}/12 = ${rupees(interestForMonths(W, r, mW))}`);
    return numericBody({
      prompt: rich(text, [table(['Date', 'Particulars', 'Amount'], rows)]),
      conventions: [iocRate(r), IOC_ON_CHANGES, FY_END, WHOLE_RUPEES],
      hints: ['Start with a full year on the opening capital.', 'Capital brought in earns interest from its date to 31 March.', 'Capital taken out stops earning from the date it leaves.'],
      working: [
        { title: 'Interest on capital', text: workLines.join('; ') },
        { title: 'Total', text: rupees(ans) },
      ],
      explanation: `Each amount of capital earns interest only while it is in the business, which gives ${rupees(ans)} for the year.`,
      answer: ans,
      errors: [
        err(interestForMonths(c, r), 'Ignored the changes in capital during the year.', 'Capital introduced or withdrawn changes the amount on which interest runs for the rest of the year.', true),
        err(interestForMonths(c + A - W, r), 'Took interest on the closing capital for the whole year.', 'The new capital was not in the business for the whole year, and the withdrawn capital was there for part of it.'),
        err(interestForMonths(c, r) + interestForMonths(A, r, iA) - interestForMonths(W, r, iW), 'Counted the months from 1 April up to each change.', 'Interest on capital introduced runs from its date to 31 March; the cut for a withdrawal runs over the same remaining months.'),
        err(interestForMonths(c, r) + interestForMonths(A, r) - interestForMonths(W, r), 'Treated each change as made on 1 April.', 'The changes took place during the year, so they count only for the months after their dates.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    // Balance month by month: interest on the capital outstanding in each month.
    const events = rowsOf(q).map(([date, what, amount]) => ({
      i: monthIndexIn(date ?? ''),
      delta: (/withdrawn/.test(what ?? '') ? -1 : 1) * readAmount(amount),
    }));
    let total = 0;
    for (let m = 0; m < 12; m++) {
      const balance = sumOf(events.filter((e) => e.i <= m).map((e) => e.delta));
      total += (balance * r) / 1200;
    }
    return events.every((e) => e.i >= 0) && near(q.answer, total);
  },
};

export const iocOpeningFromClosingTemplate: Template<Q> = {
  ...meta('A15.ioc-opening-from-closing', 'c4', 'complex'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const c = rng.step(200000, 800000, 10000);
    const s = rng.step(Math.round(c / 10000) * 1000, Math.round(c / 2500) * 1000, 1000);
    const d = rng.step(Math.round(c / 20000) * 1000, Math.round(c / 3500) * 1000, 1000);
    const withAdd = rng.bool();
    const iA = rng.int(1, 11);
    const A = withAdd ? amountFor(rng, [interestForMonths(1, r, 12 - iA)], 20000, 200000, 10000) : 0;
    if (A === null) return null;
    const k = c + s + A - d;
    const mA = 12 - iA;
    const ans = interestForMonths(c, r) + interestForMonths(A, r, mA);
    const rows = [
      [`${x}’s capital on ${yearEnd(f.startYear)}`, rupees(k)],
      ['Drawings during the year', rupees(d)],
      ['Share of profit credited for the year', rupees(s)],
    ];
    if (A > 0) rows.push([`Additional capital introduced on ${firstOf(f.startYear, iA)}`, rupees(A)]);
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}, with fluctuating capitals. The figures below come from ${x}’s capital account for the year ended ${yearEnd(f.startYear)}. Interest on capital was left out and is now to be allowed. Find the interest on capital due to ${x}.`,
      `In ${f.name}, the firm of ${x} and ${y}, capitals are fluctuating. Interest on capital for the year ended ${yearEnd(f.startYear)} has not yet been allowed. From the figures below, calculate the interest on capital due to ${x}.`,
    ]);
    const opening = `${rupees(k)} + ${rupees(d)} - ${rupees(s)}${A > 0 ? ` - ${rupees(A)}` : ''} = ${rupees(c)}`;
    return numericBody({
      prompt: rich(text, [table(['Item', 'Amount'], rows)]),
      conventions: [
        iocRate(r),
        A > 0 ? IOC_ON_CHANGES : IOC_ON_OPENING,
        'The closing capital is after crediting the share of profit and debiting the drawings; no interest on capital is included in it.',
        FLUCTUATING,
        FY_END,
        WHOLE_RUPEES,
      ],
      hints: ['Work back from the closing capital to the capital on 1 April.', 'Add back what was debited during the year and take off what was credited.', ...(A > 0 ? ['The capital introduced earns interest only from its date.'] : [])],
      working: [
        { title: 'Opening capital', text: opening },
        { title: 'Interest', text: `${rupees(c)} × ${r}% = ${rupees(interestForMonths(c, r))}${A > 0 ? `; ${rupees(A)} × ${r}% × ${mA}/12 = ${rupees(interestForMonths(A, r, mA))}` : ''}; total ${rupees(ans)}` },
      ],
      explanation: `The opening capital is the closing capital with the year’s entries reversed: ${rupees(c)}. Interest on it${A > 0 ? ' and on the capital introduced for its months' : ''} gives ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(interestForMonths(k, r), 'Calculated interest on the closing capital.', 'Interest is on the capital at the start of the year; the closing figure includes the year’s profit and drawings.', true),
        err(interestForMonths(k - d + s - A, r) + interestForMonths(A, r, mA), 'Reversed the adjustments for drawings and profit.', 'To work back to the opening capital, drawings (a debit) are added back and the profit share (a credit) is taken off.'),
        err(interestForMonths(k - s - A, r) + interestForMonths(A, r, mA), 'Did not add back the drawings.', 'The drawings reduced the capital during the year, so they must be added back to find the opening figure.'),
        ...(A > 0 ? [err(interestForMonths(c + A, r), 'Charged a full year on the capital introduced.', `The additional capital came in on ${firstOf(f.startYear, iA)}, so it earns interest for ${months(mA)} only.`)] : []),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    const val = (re: RegExp) => readAmount(rowWhere(q, (c) => re.test(c))[1]);
    const add = rowWhere(q, (c) => /^Additional capital/.test(c));
    const A = add.length > 0 ? readAmount(add[1]) : 0;
    const i = add.length > 0 ? monthIndexIn(add[0] ?? '') : 0;
    // Walk the capital account forward from an unknown opening balance c: c + s + A - d = closing.
    const c = val(/’s capital on/) - val(/^Share of profit/) - A + val(/^Drawings/);
    let total = 0;
    for (let m = 0; m < 12; m++) total += ((c + (m >= i ? A : 0)) * r) / 1200;
    return c > 0 && near(q.answer, total);
  },
};

export const iocInsufficientProfitTemplate: Template<Q> = {
  ...meta('A15.ioc-insufficient-profit', 'c4', 'complex', 2),
  generate(rng) {
    const n = rng.bool() ? 2 : 3;
    const f = firmScenario(rng, n, { unequal: true });
    const r = rng.pick([6, 8, 9, 10, 12]);
    const caps = f.partners.map(() => rng.step(200000, 1000000, 10000));
    const iocs = caps.map((c) => interestForMonths(c, r));
    const total = sumOf(iocs);
    const frac = rng.pick([[1, 2], [2, 5], [3, 5], [3, 4], [4, 5], [7, 10]] as const);
    const P = (total * frac[0]) / frac[1];
    const ask = rng.int(0, n - 1);
    const who = f.partners[ask] ?? '';
    const own = iocs[ask] ?? NaN;
    const ans = (own * P) / total;
    const share = (f.ratio[ask] ?? 0) / sumOf(f.ratio);
    const text = rng.pick([
      `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. Their capitals on ${yearStart(f.startYear)} are shown below. The net profit for the year ended ${yearEnd(f.startYear)}, before interest on capital, is ${rupees(P)}. Find the amount credited to ${who} as interest on capital.`,
      `The deed of ${f.name} allows interest on capital to its partners, ${andList(f.partners)}, who share profits in the ratio ${ratioText(f.ratio)}. For the year ended ${yearEnd(f.startYear)} the net profit before interest on capital is only ${rupees(P)}. With the capitals below, how much is credited to ${who} as interest on capital?`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Partner', `Capital on ${yearStart(f.startYear)}`], f.partners.map((p, i) => [p, rupees(caps[i] ?? 0)]))]),
      conventions: [iocRate(r), IOC_ON_OPENING, IOC_OUT_OF_PROFITS, FY_END, WHOLE_RUPEES],
      hints: ['First work out the full interest due to every partner and add it up.', 'Compare that total with the profit available.', 'If the profit falls short, share the profit in the ratio of the interest due.'],
      working: [
        { title: 'Interest due', text: f.partners.map((p, i) => `${p} ${rupees(iocs[i] ?? 0)}`).join('; ') + `; total ${rupees(total)}` },
        { title: 'Profit available', text: `${rupees(P)} is less than ${rupees(total)}, so the whole profit goes as interest in the ratio of interest due.` },
        { title: `${who}’s amount`, text: `${rupees(P)} × ${rupees(own)}/${rupees(total)} = ${rupees(ans)}` },
      ],
      explanation: `Interest on capital is paid only out of profits. The profit of ${rupees(P)} does not cover the ${rupees(total)} due, so it is shared in the ratio of interest due, giving ${who} ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(own, 'Allowed the full interest even though the profit is not enough.', 'As an appropriation, interest on capital cannot exceed the profit available.', true),
        err(P * share, 'Shared the available profit in the profit-sharing ratio.', 'When profit falls short of interest on capital, it is shared in the ratio of the interest due, not the profit-sharing ratio.'),
        err(P / n, 'Shared the available profit equally.', 'The shortfall rule shares the profit in the ratio of the interest due to each partner.'),
        err(own - (total - P) * share, `Treated interest on capital as a charge and set ${who}’s share of the resulting loss against it.`, 'Here interest on capital is an appropriation, so it is limited to the profit available and no loss arises from it.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    const rows = rowsOf(q);
    const due = rows.map((row) => (readAmount(row[1]) * r) / 100);
    const who = rows.findIndex((row) => q.prompt.text.includes(`credited to ${row[0]} as interest`));
    const P = rupeesIn(q.prompt.text)[0] ?? NaN;
    const total = sumOf(due);
    return who >= 0 && P < total && near(q.answer, Math.min(1, P / total) * (due[who] ?? NaN));
  },
};

// ================================================================ c2: rules when the deed is silent

export const loanInterestDefaultTemplate: Template<Q> = {
  ...meta('A15.loan-interest-default', 'c2', 'easy'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const L = rng.step(50000, 500000, 10000);
    const i = rng.int(1, 9);
    const m = 12 - i;
    const asked = rng.pick([9, 10, 12, 15]);
    const ans = interestForMonths(L, 6, m);
    const date = firstOf(f.startYear, i);
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. Their partnership deed says nothing about interest on loans from partners. On ${date}, ${x} lent ${rupees(L)} to the firm (over and above capital) and asks for interest at ${asked}% a year. Find the interest on the loan due to ${x} for the year ended ${yearEnd(f.startYear)}.`,
      `On ${date}, ${x}, a partner in ${f.name} with ${y}, advanced a loan of ${rupees(L)} to the firm. ${x} claims interest at ${asked}% a year, but the deed is silent on interest on partners’ loans. How much interest on the loan is due to ${x} for the year ended ${yearEnd(f.startYear)}?`,
    ]);
    return numericBody({
      prompt: rich(text),
      conventions: ['The loan is still outstanding on 31 March.', 'Interest is counted in complete months from the date of the loan.', FY_END, WHOLE_RUPEES],
      hints: ['When the deed is silent, the Indian Partnership Act fixes the rate on a partner’s loan.', 'Count the months from the date of the loan to 31 March.'],
      working: [
        { title: 'Rate', text: 'Deed silent: 6% a year on a partner’s loan.' },
        { title: 'Interest', text: `${rupees(L)} × 6% × ${m}/12 = ${rupees(ans)}` },
      ],
      explanation: `Without an agreement, a partner’s loan carries interest at 6% a year. For ${months(m)} that is ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(interestForMonths(L, asked, m), `Allowed the ${asked}% the partner asked for.`, 'A rate claimed by one partner does not bind the firm; with no agreement the Act fixes 6% a year.', true),
        err(interestForMonths(L, 6), 'Charged a full year’s interest.', `The loan was made on ${date}, so it earns interest for ${months(m)} only.`),
        err(0, 'Allowed no interest because the deed is silent.', 'Silence in the deed does not take away interest on a loan; the Act gives 6% a year.'),
        err(interestForMonths(L, asked), `Allowed ${asked}% for the whole year.`, 'Both the rate and the period are wrong: the Act fixes 6%, and the loan was outstanding only from its date.'),
      ],
    });
  },
  verify(q) {
    const L = rupeesIn(q.prompt.text)[0] ?? NaN;
    const date = /On (\d+ \w+ \d{4})/.exec(q.prompt.text)?.[1] ?? '';
    const i = monthIndexIn(date);
    let total = 0;
    for (let m = i; m < 12; m++) total += (L * 0.06) / 12;
    return i > 0 && /says nothing|silent/.test(q.prompt.text) && near(q.answer, total);
  },
};

export const defaultProfitShareTemplate: Template<Q> = {
  ...meta('A15.default-profit-share', 'c2', 'medium'),
  generate(rng) {
    const n = rng.bool() ? 2 : 3;
    const f = firmScenario(rng, n);
    const caps = f.partners.map(() => rng.step(100000, 800000, 50000));
    if (new Set(caps).size === 1) return null;
    const lender = rng.int(0, n - 1);
    const L = rng.step(50000, 400000, 10000);
    const i = rng.int(0, 8);
    const m = 12 - i;
    const asked = rng.pick([9, 10, 12]);
    const li = interestForMonths(L, 6, m);
    const D = rng.step(60000, 900000, 6000);
    const P = D + li;
    const ask = rng.int(0, n - 1);
    const who = f.partners[ask] ?? '';
    const ans = D / n;
    const lenderName = f.partners[lender] ?? '';
    const text = rng.pick([
      `${andList(f.partners)} started ${f.name} without a written deed and have never agreed how to share profits. Their capitals are shown below. On ${firstOf(f.startYear, i)}, ${lenderName} lent the firm ${rupees(L)} and asks for interest at ${asked}% a year. The profit for the year ended ${yearEnd(f.startYear)}, before any interest on this loan, is ${rupees(P)}. Find ${who}’s share of the profit.`,
      `The partners of ${f.name}, ${andList(f.partners)}, have no agreement on profit sharing, interest or salaries. ${lenderName} advanced a loan of ${rupees(L)} to the firm on ${firstOf(f.startYear, i)}, asking for ${asked}% interest. Before interest on that loan, the firm earned ${rupees(P)} in the year ended ${yearEnd(f.startYear)}. With the capitals below, work out ${who}’s share of the profit.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Partner', 'Capital'], f.partners.map((p, k) => [p, rupees(caps[k] ?? 0)]))]),
      conventions: ['The Indian Partnership Act applies wherever the partners have not agreed.', 'Interest is counted in complete months from the date of the loan.', FY_END, WHOLE_RUPEES],
      hints: ['Interest on a partner’s loan is a charge: take it off before sharing the profit.', 'With no agreement, what rate does the Act give on a partner’s loan?', 'With no agreement, how is the profit shared?'],
      working: [
        { title: 'Interest on the loan', text: `${rupees(L)} × 6% × ${m}/12 = ${rupees(li)}` },
        { title: 'Profit to share', text: `${rupees(P)} - ${rupees(li)} = ${rupees(D)}` },
        { title: `${who}’s share`, text: `${rupees(D)} ÷ ${n} = ${rupees(ans)} (equal shares)` },
      ],
      explanation: `The loan earns 6% a year under the Act, ${rupees(li)}, charged before sharing. The rest, ${rupees(D)}, is shared equally whatever the capitals: ${rupees(ans)} each.`,
      answer: ans,
      errors: [
        err((D * (caps[ask] ?? 0)) / sumOf(caps), 'Shared the profit in the ratio of capitals.', 'Without an agreement, partners share profits equally, whatever capital each brought in.', true),
        err(P / n, 'Did not charge the interest on the loan first.', 'Interest on a partner’s loan is a charge against profit and comes off before the profit is shared.'),
        err((P - interestForMonths(L, asked, m)) / n, `Charged interest on the loan at ${asked}%.`, 'With no agreement on the rate, the Act allows 6% a year on a partner’s loan.'),
        ...(i > 0 ? [err((P - interestForMonths(L, 6)) / n, 'Charged a full year’s interest on the loan.', `The loan was made on ${firstOf(f.startYear, i)}, so it earns interest only from that date.`)] : []),
      ],
    });
  },
  verify(q) {
    const [L = NaN, P = NaN] = rupeesIn(q.prompt.text);
    const date = /\bon (\d+ \w+ \d{4})/i.exec(q.prompt.text)?.[1] ?? '';
    const i = monthIndexIn(date);
    const n = rowsOf(q).length;
    let li = 0;
    for (let m = i; m < 12; m++) li += (L * 6) / 1200;
    return i >= 0 && near(q.answer * n + li, P);
  },
};

// ================================================================ c6: commission and shares of profit

export const commissionTemplate: Template<Q> = {
  ...meta('A15.commission-on-profit', 'c6', 'medium'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const c = rng.pick([5, 10, 20, 25]);
    const after = rng.bool();
    const P = amountFor(rng, [c / (100 + c), c / 100], 100000, 2000000, 1000);
    if (P === null) return null;
    const ans = after ? (P * c) / (100 + c) : (P * c) / 100;
    const basis = after ? 'after charging such commission' : 'before charging the commission';
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}. The deed entitles ${x}, the working partner, to a commission of ${c}% of the net profit ${basis}. The net profit for the year ended ${yearEnd(f.startYear)}, before the commission, is ${rupees(P)}. Find ${x}’s commission.`,
      `In ${f.name}, ${x} manages the business and is allowed a commission of ${c}% of the net profit ${basis}; ${y} is a sleeping partner. The profit for the year ended ${yearEnd(f.startYear)} before this commission is ${rupees(P)}. Calculate the commission due to ${x}.`,
    ]);
    return numericBody({
      prompt: rich(text),
      conventions: [FY_END, WHOLE_RUPEES],
      hints: after
        ? ['The commission is a percentage of the profit that is left after the commission itself.', `If the profit after commission is 100, the commission is ${c} and the profit before it is ${100 + c}.`]
        : ['The commission is a percentage of the profit before the commission is taken off.'],
      working: after
        ? [
            { title: 'Relation', text: `Profit before commission = ${100 + c}; commission = ${c}` },
            { title: 'Commission', text: `${rupees(P)} × ${c}/${100 + c} = ${rupees(ans)}` },
          ]
        : [{ title: 'Commission', text: `${rupees(P)} × ${c}% = ${rupees(ans)}` }],
      explanation: after
        ? `Commission after charging itself is ${c}/${100 + c} of the profit before commission: ${rupees(ans)}, which is ${c}% of the ${rupees(P - ans)} left.`
        : `Commission before charging it is simply ${c}% of ${rupees(P)}: ${rupees(ans)}.`,
      answer: ans,
      errors: after
        ? [
            err((P * c) / 100, 'Worked out the commission on the profit before charging it.', `The deed says ${c}% of the profit after the commission, which is ${c}/${100 + c} of the profit before it.`, true),
            err((P * c) / (100 - c), `Divided by ${100 - c} instead of ${100 + c}.`, `Adding the commission to the profit after it gives the profit before it, so the base is ${100 + c}.`),
            err((P * 100) / (100 + c), 'Gave the profit left after the commission.', `${rupees((P * 100) / (100 + c))} is what remains for the partners; the commission is the difference.`),
          ]
        : [
            err((P * c) / (100 + c), 'Treated it as commission on the profit after charging it.', `The deed bases the commission on the profit before the commission, so it is ${c}% of ${rupees(P)}.`, true),
            err((P * (100 - c)) / 100, 'Gave the profit left after the commission.', 'That is what remains for the partners; the question asks for the commission.'),
            err((P * c) / (100 - c), `Divided by ${100 - c}.`, `No adjustment of the base is needed: the commission is ${c}% of the profit before it.`),
          ],
    });
  },
  verify(q) {
    const c = Number(/commission of (\d+)%/.exec(q.prompt.text)?.[1] ?? NaN);
    const P = rupeesIn(q.prompt.text)[0] ?? NaN;
    const after = /after charging such commission/.test(q.prompt.text);
    // After: commission K satisfies K = c% of (P - K).
    return after ? near(q.answer, ((P - q.answer) * c) / 100) : near(q.answer, (P * c) / 100);
  },
};

export const partnerShareTemplate: Template<Q> = {
  ...meta('A15.share-after-appropriations', 'c6', 'medium'),
  generate(rng) {
    const n = rng.bool(0.6) ? 2 : 3;
    const f = firmScenario(rng, n, { unequal: true });
    const r = rng.pick([5, 6, 8, 10, 12]);
    const caps = f.partners.map(() => rng.step(200000, 800000, 10000));
    const iocs = caps.map((c) => interestForMonths(c, r));
    const iods = f.partners.map(() => rng.step(500, 6000, 100));
    const salaried = rng.int(0, n - 1);
    const s = rng.step(5000, 25000, 1000);
    const sum = sumOf(f.ratio);
    const D = rng.step(sum * 10000, sum * 120000, sum * 1000);
    const P = D + sumOf(iocs) + 12 * s - sumOf(iods);
    const ask = rng.int(0, n - 1);
    const who = f.partners[ask] ?? '';
    const share = (f.ratio[ask] ?? 0) / sum;
    const ans = D * share;
    const sName = f.partners[salaried] ?? '';
    const text = rng.pick([
      `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. The net profit for the year ended ${yearEnd(f.startYear)}, before any appropriation, is ${rupees(P)}. The deed allows interest on capital at ${r}% a year and a salary of ${rupees(s)} a month to ${sName}; interest on drawings has been worked out as shown. Find ${who}’s share of the profit.`,
      `The Profit and Loss Account of ${f.name} for the year ended ${yearEnd(f.startYear)} shows a net profit of ${rupees(P)}. The partners, ${andList(f.partners)}, share profits in the ratio ${ratioText(f.ratio)}. ${sName} gets a salary of ${rupees(s)} a month and every partner gets interest on capital at ${r}% a year. Using the figures below, work out ${who}’s share of the remaining profit.`,
    ]);
    return numericBody({
      prompt: rich(text, [table(['Partner', `Capital on ${yearStart(f.startYear)}`, 'Interest on drawings'], f.partners.map((p, k) => [p, rupees(caps[k] ?? 0), rupees(iods[k] ?? 0)]))]),
      conventions: [iocRate(r), IOC_ON_OPENING, FY_END, WHOLE_RUPEES],
      hints: ['Start from the net profit and add the interest on drawings.', 'Take off interest on capital and the salary for the whole year.', 'Share what is left in the profit-sharing ratio.'],
      working: [
        { title: 'Interest on capital', text: `${rupees(sumOf(caps))} × ${r}% = ${rupees(sumOf(iocs))}` },
        { title: 'Divisible profit', text: `${rupees(P)} + ${rupees(sumOf(iods))} - ${rupees(sumOf(iocs))} - ${rupees(12 * s)} = ${rupees(D)}` },
        { title: `${who}’s share`, text: `${rupees(D)} × ${f.ratio[ask]}/${sum} = ${rupees(ans)}` },
      ],
      explanation: `Interest on drawings is added to the profit, interest on capital and the year’s salary are taken off, and the ${rupees(D)} left is shared ${ratioText(f.ratio)}: ${who} gets ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err((D - sumOf(iods)) * share, 'Did not add the interest on drawings to the profit.', 'Interest on drawings is income of the firm, credited to the appropriation account before sharing.', true),
        err((D - 2 * sumOf(iods)) * share, 'Took off the interest on drawings instead of adding it.', 'Partners pay interest on drawings to the firm, so it increases the profit to be shared.'),
        err((D + 11 * s) * share, 'Took off one month’s salary instead of the year’s.', `The salary is ${rupees(s)} a month: ${rupees(12 * s)} for the year.`),
        err(D / n, 'Shared the profit equally.', `The partners have agreed to share in the ratio ${ratioText(f.ratio)}.`),
        err((D + sumOf(iocs)) * share, 'Left out interest on capital.', 'The deed allows interest on capital, an appropriation made before the profit is shared.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    const ratio = ratioIn(q.prompt.text);
    const [P = NaN, s = NaN] = rupeesIn(q.prompt.text);
    const rows = rowsOf(q);
    const who = /work out (\w+)’s share|Find (\w+)’s share/.exec(q.prompt.text);
    const name = who?.[1] ?? who?.[2] ?? '';
    const at = rows.findIndex((row) => row[0] === name);
    if (ratio === null || at < 0) return false;
    // Appropriation account: credits (profit, interest on drawings) less debits (interest, salary).
    const credits = P + sumOf(rows.map((row) => readAmount(row[2])));
    const debits = sumOf(rows.map((row) => (readAmount(row[1]) * r) / 100)) + 12 * s;
    return near(q.answer, ((credits - debits) * (ratio[at] ?? 0)) / sumOf(ratio));
  },
};

// ================================================================ c7: guarantee of minimum profit

/** The guaranteed partner is the third; returns the shares after the guarantee. */
function afterGuarantee(P: number, ratio: number[], G: number, split: number[]): number[] {
  const base = splitFloat(P, ratio);
  const def = Math.max(0, G - (base[2] ?? 0));
  const cut = splitFloat(def, split);
  return [(base[0] ?? 0) - (cut[0] ?? 0), (base[1] ?? 0) - (cut[1] ?? 0), Math.max(G, base[2] ?? 0)];
}

export const guaranteeOneTemplate: Template<Q> = {
  ...meta('A15.guarantee-by-one-partner', 'c7', 'medium', 2),
  generate(rng) {
    const f = firmScenario(rng, 3, { unequal: true });
    const [x = '', y = '', z = ''] = f.partners;
    const sum = sumOf(f.ratio);
    const P = rng.step(sum * 20000, sum * 150000, sum * 1000);
    const base = splitFloat(P, f.ratio);
    const zs = base[2] ?? 0;
    const G = rng.step(Math.ceil((zs * 1.05) / 1000) * 1000, Math.floor((zs * 1.6) / 1000) * 1000, 1000);
    if (G <= zs) return null;
    const def = G - zs;
    const askX = rng.bool(0.7);
    const who = askX ? x : y;
    const own = askX ? (base[0] ?? 0) : (base[1] ?? 0);
    const ans = askX ? own - def : own;
    const [a = 0, b = 0] = f.ratio;
    const text = rng.pick([
      `${x}, ${y} and ${z} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. ${x} has guaranteed that ${z}’s share of profit will be at least ${rupees(G)} a year; any shortfall is to be borne by ${x} alone. The profit for the year ended ${yearEnd(f.startYear)} is ${rupees(P)}. Find ${who}’s final share of the profit.`,
      `In ${f.name}, ${x}, ${y} and ${z} share profits in the ratio ${ratioText(f.ratio)}. Under the deed, ${z} is guaranteed a minimum profit of ${rupees(G)}, and ${x} alone makes good any deficiency. The firm earned ${rupees(P)} in the year ended ${yearEnd(f.startYear)}. What is ${who}’s final share of the profit?`,
    ]);
    return numericBody({
      prompt: rich(text),
      conventions: [FY_END, WHOLE_RUPEES],
      hints: [`First share the profit ${ratioText(f.ratio)}.`, `Compare ${z}’s share with the guarantee.`, 'Only the partner who gave the guarantee bears the deficiency.'],
      working: [
        { title: 'Shares before the guarantee', text: `${x} ${rupees(base[0] ?? 0)}; ${y} ${rupees(base[1] ?? 0)}; ${z} ${rupees(zs)}` },
        { title: 'Deficiency', text: `${rupees(G)} - ${rupees(zs)} = ${rupees(def)}, borne by ${x}` },
        { title: `${who}’s final share`, text: askX ? `${rupees(own)} - ${rupees(def)} = ${rupees(ans)}` : `${rupees(own)}, unchanged` },
      ],
      explanation: `${z}’s share of ${rupees(zs)} is short of the ${rupees(G)} guaranteed by ${rupees(def)}, which comes out of ${x}’s share alone. ${who}’s final share is ${rupees(ans)}.`,
      answer: ans,
      errors: askX
        ? [
            err(own - (def * a) / (a + b), `Shared the deficiency between ${x} and ${y} in their profit-sharing ratio.`,`Only ${x} gave the guarantee, so ${x} bears the whole deficiency.`, true),
            err(own, 'Left out the deficiency.', `${z} must receive at least ${rupees(G)}; the shortfall comes out of ${x}’s share.`),
            err(own - (def * a) / sum, 'Shared the deficiency among all three partners.', 'The guaranteed partner never bears the deficiency; the guarantor does.'),
            err(own - G, 'Took the whole guaranteed amount out of the share.', `${z} keeps the ${rupees(zs)} earned; only the shortfall of ${rupees(def)} is made good.`),
          ]
        : [
            err(own - (def * b) / (a + b), `Shared the deficiency between ${x} and ${y} in their profit-sharing ratio.`, `Only ${x} gave the guarantee; ${y}’s share is not touched.`, true),
            err(own - (def * b) / sum, 'Shared the deficiency among all three partners.', `The deficiency falls on ${x} alone.`),
            err(own - def, `Charged the whole deficiency to ${y}.`, `${x} gave the guarantee, so ${x} bears the deficiency.`),
          ],
    });
  },
  verify(q) {
    const ratio = ratioIn(q.prompt.text);
    const names = namesIn(q.prompt.text);
    const [G = NaN, P = NaN] = rupeesIn(q.prompt.text);
    const who = /Find (\w+)’s final|is (\w+)’s final/.exec(q.prompt.text);
    const at = names.indexOf(who?.[1] ?? who?.[2] ?? '');
    if (ratio === null || at < 0 || at > 1) return false;
    return near(q.answer, afterGuarantee(P, ratio, G, [1, 0])[at] ?? NaN);
  },
};

export const guaranteeSharedTemplate: Template<Q> = {
  ...meta('A15.guarantee-shared', 'c7', 'complex'),
  generate(rng) {
    const f = firmScenario(rng, 3);
    const [x = '', y = '', z = ''] = f.partners;
    const [a = 0, b = 0] = f.ratio;
    const sum = sumOf(f.ratio);
    // When the guarantors share profits equally, only a stated (unequal) ratio tells the cases apart.
    const kind = rng.pick(a === b ? (['stated'] as const) : (['own-ratio', 'stated', 'equal'] as const));
    const stated = [[2, 1], [3, 2], [1, 2], [3, 1], [2, 3]].filter(([p = 0, q = 0]) => p * b !== q * a);
    const split = kind === 'own-ratio' ? [a, b] : kind === 'equal' ? [1, 1] : rng.pick(stated);
    const P = rng.step(sum * 20000, sum * 150000, sum * 1000);
    const base = splitFloat(P, f.ratio);
    const zs = base[2] ?? 0;
    const unit = sumOf(split) * 1000;
    const def = rng.step(unit, Math.max(unit, Math.floor((zs * 0.5) / unit) * unit), unit);
    const G = zs + def;
    const ask = rng.int(0, 1);
    const who = f.partners[ask] ?? '';
    const own = base[ask] ?? 0;
    const ans = own - (def * (split[ask] ?? 0)) / sumOf(split);
    const how =
      kind === 'own-ratio'
        ? `${x} and ${y} bear any deficiency in the ratio in which they share profits between themselves`
        : kind === 'equal'
          ? `${x} and ${y} bear any deficiency equally`
          : `${x} and ${y} bear any deficiency in the ratio ${ratioText(split)}`;
    const text = rng.pick([
      `${x}, ${y} and ${z} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. ${x} and ${y} have guaranteed ${z} a minimum share of profit of ${rupees(G)} a year; ${how}. The profit for the year ended ${yearEnd(f.startYear)} is ${rupees(P)}. Find ${who}’s final share of the profit.`,
      `${z} is a partner in ${f.name} with ${x} and ${y}; ${x}, ${y} and ${z} share profits in the ratio ${ratioText(f.ratio)}. The deed guarantees ${z} at least ${rupees(G)} a year, and ${how}. For the year ended ${yearEnd(f.startYear)} the firm’s profit is ${rupees(P)}. Work out ${who}’s final share of the profit.`,
    ]);
    const cutOf = (s: number[]) => own - (def * (s[ask] ?? 0)) / sumOf(s);
    return numericBody({
      prompt: rich(text),
      conventions: [FY_END, WHOLE_RUPEES],
      hints: [`Share the profit ${ratioText(f.ratio)} and find ${z}’s shortfall.`, 'Split the shortfall between the guarantors in the ratio the deed fixes.'],
      working: [
        { title: 'Shares before the guarantee', text: `${x} ${rupees(base[0] ?? 0)}; ${y} ${rupees(base[1] ?? 0)}; ${z} ${rupees(zs)}` },
        { title: 'Deficiency', text: `${rupees(G)} - ${rupees(zs)} = ${rupees(def)}, borne ${ratioText(split)} by ${x} and ${y}` },
        { title: `${who}’s final share`, text: `${rupees(own)} - ${rupees(def)} × ${split[ask]}/${sumOf(split)} = ${rupees(ans)}` },
      ],
      explanation: `The ${rupees(def)} shortfall on ${z}’s guarantee is borne by ${x} and ${y} ${ratioText(split)}, leaving ${who} with ${rupees(ans)}.`,
      answer: ans,
      errors: [
        kind === 'own-ratio'
          ? err(cutOf([1, 1]), 'Shared the deficiency equally.', `The guarantors bear it in their own profit-sharing ratio, ${a}:${b}.`, true)
          : err(cutOf([a, b]), `Shared the deficiency in the profit-sharing ratio ${a}:${b}.`, `The deed fixes the guarantors’ ratio as ${ratioText(split)}.`, true),
        err(own, 'Left out the deficiency.', `${z} must receive the guaranteed ${rupees(G)}.`),
        err(own - (def * (f.ratio[ask] ?? 0)) / sum, 'Shared the deficiency among all three partners.', 'The guaranteed partner does not bear any part of the deficiency.'),
        err(own - def, `Charged the whole deficiency to ${who}.`, `${x} and ${y} share it ${ratioText(split)}.`),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    // The ratio applies to the partners in the order the sentence that states it lists them.
    const listed = /(\w+), (\w+) and (\w+) (?:are partners|share profits)/.exec(t)?.slice(1) ?? [];
    const [G = NaN, P = NaN] = rupeesIn(t);
    const who = /(?:Find|Work out) (\w+)’s final/.exec(t)?.[1] ?? '';
    const stated = /deficiency in the ratio (\d+):(\d+)/.exec(t);
    const split = /deficiency equally/.test(t)
      ? [1, 1]
      : /between themselves/.test(t)
        ? (ratio ?? []).slice(0, 2)
        : stated
          ? [Number(stated[1]), Number(stated[2])]
          : [];
    const at = listed.indexOf(who);
    return ratio !== null && split.length === 2 && at >= 0 && at < 2 && near(q.answer, afterGuarantee(P, ratio, G, split)[at] ?? NaN);
  },
};

// ================================================================ c3: capital and current accounts

export const closingCapitalTemplate: Template<Q> = {
  ...meta('A15.closing-capital-fluctuating', 'c3', 'medium'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([5, 6, 8, 10, 12]);
    const c = rng.step(200000, 900000, 10000);
    const s = rng.step(4000, 20000, 1000);
    const share = rng.step(30000, 300000, 1000);
    const d = rng.step(20000, 180000, 1000);
    const iod = rng.step(500, 5000, 50);
    const ioc = interestForMonths(c, r);
    const ans = c + ioc + 12 * s + share - d - iod;
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}, with fluctuating capitals. From the details of ${x} below for the year ended ${yearEnd(f.startYear)}, find the balance of ${x}’s capital account on ${yearEnd(f.startYear)}.`,
      `Capitals in ${f.name}, the firm of ${x} and ${y}, are fluctuating. Using the details below, work out the balance of ${x}’s capital account on ${yearEnd(f.startYear)}.`,
    ]);
    return numericBody({
      prompt: rich(text, [
        table(['Item', 'Amount'], [
          [`Capital on ${yearStart(f.startYear)}`, rupees(c)],
          ['Salary (a month)', rupees(s)],
          ['Share of profit for the year', rupees(share)],
          ['Drawings during the year', rupees(d)],
          ['Interest on drawings', rupees(iod)],
        ]),
      ]),
      conventions: [iocRate(r), IOC_ON_OPENING, FLUCTUATING, FY_END, WHOLE_RUPEES],
      hints: ['Credit the capital account with everything the partner earns from the firm.', 'Debit it with drawings and the interest on them.', 'The salary is given for one month.'],
      working: [
        { title: 'Interest on capital', text: `${rupees(c)} × ${r}% = ${rupees(ioc)}` },
        { title: 'Credits', text: `${rupees(c)} + ${rupees(ioc)} + ${rupees(12 * s)} + ${rupees(share)} = ${rupees(c + ioc + 12 * s + share)}` },
        { title: 'Closing balance', text: `${rupees(c + ioc + 12 * s + share)} - ${rupees(d)} - ${rupees(iod)} = ${rupees(ans)}` },
      ],
      explanation: `Under fluctuating capitals every item goes through the capital account: credits of interest, salary and profit, debits of drawings and interest on drawings, leaving ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err(ans + 2 * iod, 'Added the interest on drawings to the capital.', 'Interest on drawings is charged to the partner, so it is debited to the capital account.', true),
        err(ans - ioc, 'Left out interest on capital.', 'Interest on capital is credited to the partner’s capital account.'),
        err(ans - 11 * s, 'Credited one month’s salary only.', `The salary is ${rupees(s)} a month, ${rupees(12 * s)} for the year.`),
        err(ans + d, 'Did not debit the drawings.', 'Under fluctuating capitals the drawings are debited to the capital account.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    const v = (re: RegExp) => readAmount(rowWhere(q, (c) => re.test(c))[1]);
    // Ledger walk: credit side less debit side.
    const cr = v(/^Capital on/) * (1 + r / 100) + 12 * v(/^Salary/) + v(/^Share of profit/);
    const dr = v(/^Drawings/) + v(/^Interest on drawings/);
    return near(q.answer, cr - dr);
  },
};

export const currentBalanceTemplate: Template<Q> = {
  ...meta('A15.current-account-balance', 'c3', 'complex'),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const r = rng.pick([5, 6, 8, 10, 12]);
    const F = rng.step(200000, 900000, 10000);
    const ioc = interestForMonths(F, r);
    const opening = rng.step(-40000, 60000, 1000);
    if (opening === 0) return null;
    const salaried = rng.bool();
    const s = salaried ? rng.step(3000, 15000, 1000) : 0;
    const share = rng.step(20000, 200000, 1000);
    const d = rng.step(30000, 250000, 1000);
    const iod = rng.step(500, 6000, 50);
    const ans = opening + ioc + 12 * s + share - d - iod;
    if (ans === 0) return null;
    const rows = [
      [`Fixed capital on ${yearStart(f.startYear)}`, rupees(F)],
      [`Current account on ${yearStart(f.startYear)}`, `${opening > 0 ? 'Credit' : 'Debit'} balance of ${rupees(Math.abs(opening))}`],
      ...(salaried ? [['Salary (a month)', rupees(s)]] : []),
      ['Share of profit for the year', rupees(share)],
      ['Drawings during the year', rupees(d)],
      ['Interest on drawings', rupees(iod)],
    ];
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}, whose capitals are fixed. From the details of ${x} below, find the balance of ${x}’s current account on ${yearEnd(f.startYear)}.`,
      `In ${f.name}, the firm of ${x} and ${y}, capitals are kept fixed. Work out the balance of ${x}’s current account on ${yearEnd(f.startYear)} from the details below.`,
    ]);
    const signed = (n: number) => creditOrDebit(n).replace(/^Credit of/, 'Credit balance of').replace(/^Debit of/, 'Debit balance of');
    return numericBody({
      prompt: rich(text, [table(['Item', 'Amount'], rows)]),
      conventions: [iocRate(r), 'Interest on capital is calculated on the fixed capital.', FIXED, SIGNED_CREDIT, FY_END, WHOLE_RUPEES],
      hints: ['The fixed capital account does not change; everything else goes to the current account.', 'A debit opening balance is a minus figure to start from.', 'If the debits are larger, the closing balance is a debit (enter it as a negative number).'],
      working: [
        { title: 'Interest on capital', text: `${rupees(F)} × ${r}% = ${rupees(ioc)}` },
        {
          title: 'Current account',
          text: `${opening >= 0 ? rupees(opening) : `-${rupees(-opening)}`} + ${rupees(ioc)}${salaried ? ` + ${rupees(12 * s)}` : ''} + ${rupees(share)} - ${rupees(d)} - ${rupees(iod)} = ${ans >= 0 ? rupees(ans) : `-${rupees(-ans)}`}`,
        },
      ],
      explanation: `The current account starts from its opening balance, takes the credits for interest${salaried ? ', salary' : ''} and profit, and the debits for drawings and interest on drawings, ending with a ${signed(ans).toLowerCase()}.`,
      answer: ans,
      display: signed(ans),
      errors: [
        err(ans + d, 'Debited the drawings to the fixed capital account.', 'With fixed capitals, drawings are debited to the current account; the capital account does not move.', true),
        ...(opening < 0 ? [err(ans - 2 * opening, 'Took the opening debit balance as a credit.', 'A debit balance means the partner owes the firm; it is the starting minus figure.')] : [err(ans - 2 * opening, 'Took the opening credit balance as a debit.', 'A credit balance is an amount due to the partner and adds to the closing figure.')]),
        err(ans + 2 * iod, 'Added the interest on drawings.', 'Interest on drawings is charged to the partner, a debit in the current account.'),
        err(ans + F, 'Added the fixed capital to the current account.', 'The fixed capital stays in its own account; only the current account balance is asked for.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    const row = (re: RegExp) => rowWhere(q, (c) => re.test(c));
    const v = (re: RegExp) => readAmount(row(re)[1]);
    const openText = row(/^Current account on/)[1] ?? '';
    const open = (/^Debit/.test(openText) ? -1 : 1) * readAmount(openText);
    const salary = row(/^Salary/).length > 0 ? 12 * v(/^Salary/) : 0;
    const expected = open + (v(/^Fixed capital/) * r) / 100 + salary + v(/^Share of profit/) - v(/^Drawings/) - v(/^Interest on drawings/);
    return near(q.answer, expected) && q.display.startsWith(expected >= 0 ? 'Credit' : 'Debit');
  },
};

// ================================================================ c8: past adjustments

export const pastAdjustmentNetTemplate: Template<Q> = {
  ...meta('A15.past-adjustment-net-effect', 'c8', 'complex'),
  generate(rng) {
    const n = rng.bool() ? 2 : 3;
    const f = firmScenario(rng, n, { unequal: true });
    const sum = sumOf(f.ratio);
    const r = rng.pick([5, 6, 8, 10, 12]);
    // Capitals in multiples of ₹ 10,000 x the ratio total, so the omitted interest shares out in whole rupees.
    const unit = 10000 * sum;
    const caps = f.partners.map(() => unit * rng.int(Math.ceil(200000 / unit), Math.floor(900000 / unit)));
    const iocs = caps.map((c) => interestForMonths(c, r));
    const withSalary = rng.bool();
    const sp = rng.int(0, n - 1);
    const s = withSalary ? (amountFor(rng, [12 / sum], 3000, 20000, 1000) ?? 0) : 0;
    const total = sumOf(iocs) + 12 * s;
    if (!isWhole(total / sum)) return null;
    const ask = rng.int(0, n - 1);
    const who = f.partners[ask] ?? '';
    const own = (iocs[ask] ?? 0) + (ask === sp ? 12 * s : 0);
    const takeBack = (total * (f.ratio[ask] ?? 0)) / sum;
    const ans = own - takeBack;
    if (ans === 0) return null;
    const sName = f.partners[sp] ?? '';
    const omitted = withSalary ? `interest on capital at ${r}% a year and ${sName}’s salary of ${rupees(s)} a month were left out` : `interest on capital at ${r}% a year was left out`;
    const text = rng.pick([
      `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}, with the fixed capitals shown below. After the accounts for the year ended ${yearEnd(f.startYear)} were closed, it was found that ${omitted}, although the deed provides for ${withSalary ? 'both' : 'it'}. Find the net adjustment to ${who}’s current account.`,
      `The accounts of ${f.name} for the year ended ${yearEnd(f.startYear)} have been closed. The partners, ${andList(f.partners)}, share profits in the ratio ${ratioText(f.ratio)} and have fixed capitals as below. It is now found that ${omitted}. Work out the net adjustment needed in ${who}’s current account.`,
    ]);
    const result = creditOrDebit(ans);
    return numericBody({
      prompt: rich(text, [table(['Partner', 'Fixed capital'], f.partners.map((p, k) => [p, rupees(caps[k] ?? 0)]))]),
      conventions: [
        'Interest on capital is calculated on the fixed capitals for the whole year.',
        'The error is corrected by one adjustment entry through the partners’ current accounts; the closed accounts are not redrawn.',
        FIXED,
        SIGNED_CREDIT,
        WHOLE_RUPEES,
      ],
      hints: ['Work out what each partner should have been credited with.', `The same total was wrongly shared as profit in the ratio ${ratioText(f.ratio)}; take each partner’s part of it back.`, 'The net of the two is the adjustment.'],
      working: [
        { title: 'Omitted amounts', text: `${f.partners.map((p, k) => `${p} ${rupees(iocs[k] ?? 0)}`).join('; ')}${withSalary ? `; salary to ${sName} ${rupees(12 * s)}` : ''}; total ${rupees(total)}` },
        { title: 'Profit to take back', text: `${rupees(total)} × ${f.ratio[ask]}/${sum} = ${rupees(takeBack)} from ${who}` },
        { title: 'Net effect', text: `${rupees(own)} - ${rupees(takeBack)}: ${result}` },
      ],
      explanation: `${who} should have received ${rupees(own)}, but ${rupees(takeBack)} of that total was given out as profit to ${who}. The adjustment is a ${result.toLowerCase()} to ${who}’s current account.`,
      answer: ans,
      display: result,
      errors: [
        err(-ans, 'Reversed the direction of the adjustment.', 'A partner who should have got more than the profit taken back is credited; one who got too much is debited.', true),
        err(own, 'Credited the omitted amounts without taking back the profit.', 'The profit already shared included the amounts now allowed, so each partner’s part of it must come back.'),
        err(-takeBack, 'Took back the profit but did not credit the omitted amounts.', 'Both halves of the correction are needed: credit what was due, debit the excess profit.'),
        err(own - total / n, 'Took the profit back equally from all partners.', `The profit was shared ${ratioText(f.ratio)}, so it comes back in that ratio.`),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const r = Number(/interest on capital at (\d+)%/.exec(t)?.[1] ?? NaN);
    const rows = rowsOf(q);
    const who = /adjustment (?:to|needed in) (\w+)’s current/.exec(t)?.[1] ?? '';
    const at = rows.findIndex((row) => row[0] === who);
    const sal = /(\w+)’s salary of ₹ ([\d,]+) a month/.exec(t);
    const salaryOf = (name: string) => (sal && sal[1] === name ? 12 * Number((sal[2] ?? '').replace(/,/g, '')) : 0);
    if (ratio === null || at < 0) return false;
    // Redo the year both ways for every partner, then take the difference for the one asked.
    const due = rows.map((row) => (readAmount(row[1]) * r) / 100 + salaryOf(row[0] ?? ''));
    const pool = sumOf(due);
    const wrong = ratio.map((x) => (pool * x) / sumOf(ratio));
    const diffs = due.map((d, k) => d - (wrong[k] ?? 0));
    return near(sumOf(diffs), 0) && near(q.answer, diffs[at] ?? NaN);
  },
};

export const numericTemplates: Template[] = [
  iodNoDatesTemplate,
  iodDatedTemplate,
  iodEvenPatternTemplate,
  iodProductTemplate,
  iocFullYearTemplate,
  iocWithChangesTemplate,
  iocOpeningFromClosingTemplate,
  iocInsufficientProfitTemplate,
  loanInterestDefaultTemplate,
  defaultProfitShareTemplate,
  commissionTemplate,
  partnerShareTemplate,
  guaranteeOneTemplate,
  guaranteeSharedTemplate,
  closingCapitalTemplate,
  currentBalanceTemplate,
  pastAdjustmentNetTemplate,
] as Template[];
