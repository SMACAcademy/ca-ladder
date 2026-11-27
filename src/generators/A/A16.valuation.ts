/**
 * A16 concepts c1 to c5, the valuation templates: purchased goodwill, average profit (simple, with a loss,
 * weighted), adjusting profits, super profit, annuity and capitalisation. Each `verify` rebuilds the answer
 * from the printed prompt and tables.
 */
import type { EntryQuestion, FormatQuestion, FormatRow, NumericQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { entryBody, entryOk, err, line, numericBody, sameRows } from '../shared/accountsBody';
import { FY_END, WHOLE, WHOLE_RUPEES, firstOf, monthsLeftAfter, near, readAmount, rupees, rupeesIn, sumOf } from './partnership.shared';
import {
  ANNUITY,
  BY_BANK,
  CAPITAL_EMPLOYED_RULE,
  NORMAL_RATE,
  RATES,
  ROUND_RUPEE,
  factorText,
  TAKEN_OVER,
  YEARS_AVERAGE,
  YEARS_SUPER,
  amountAfter,
  average,
  castOf,
  drawProfits,
  meta,
  normalBasis,
  profitTable,
  profitsIn,
  rateIn,
  rising,
  tries,
  weightedAverage,
  weightsIn,
  yearLabel,
  yearsIn,
} from './A16.shared';

const keyed = (q: { errors: { key?: true }[] }) => q.errors.some((e) => e.key === true);

// ---------------------------------------------------------------- c1: purchased goodwill

const BANK = 'Bank A/c';
const ASSETS = 'Sundry Assets A/c';
const LIABILITIES = 'Sundry Liabilities A/c';
const GOODWILL = 'Goodwill A/c';

function purchase(rng: Parameters<typeof castOf>[0]) {
  const c = castOf(rng, 3);
  const a = rng.step(500000, 1500000, 10000);
  const g = rng.step(60000, 240000, 10000);
  const l = rng.step(30000, Math.max(30000, g - 20000), 10000);
  if (l >= g) return null;
  const [x = '', y = '', seller = ''] = c.names;
  return { c, a, g, l, p: a - l + g, text: `${x} and ${y} start ${c.firm} by buying the running business of ${seller}. They take over assets of ${rupees(a)} and liabilities of ${rupees(l)}, and pay ${rupees(a - l + g)} by bank.` };
}

const purchasedNumbers = (text: string) => {
  const [a = NaN, l = NaN, p = NaN] = rupeesIn(text);
  return { a, l, p };
};

export const purchasedGoodwillTemplate: Template<NumericQuestion> = {
  ...meta('A16.purchased-goodwill', 'c1', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const d = purchase(rng);
    if (d === null) return null;
    const net = d.a - d.l;
    return numericBody({
      prompt: rich(`${d.text} How much goodwill is recorded in the books of ${d.c.firm}?`),
      conventions: [TAKEN_OVER, WHOLE_RUPEES],
      hints: ['Find what the business is worth without goodwill: assets less liabilities.', 'Goodwill is whatever is paid above that.'],
      working: [
        { title: 'Net assets', text: `${rupees(d.a)} - ${rupees(d.l)} = ${rupees(net)}` },
        { title: 'Goodwill', text: `${rupees(d.p)} - ${rupees(net)} = ${rupees(d.g)}` },
      ],
      explanation: `The price of ${rupees(d.p)} is ${rupees(d.g)} above the net assets of ${rupees(net)}. That excess was paid for in money, so it is purchased goodwill and may be recorded.`,
      answer: d.g,
      errors: [
        err(d.p - d.a, 'Compared the price with total assets and ignored the liabilities.', 'The firm also takes over the liabilities, so the price buys net assets.', true),
        err(net, 'Gave the net assets as the goodwill.', 'Net assets are what the price covers before goodwill.'),
        err(d.p, 'Took the whole price as goodwill.', 'Most of the price buys the net assets.'),
      ],
    });
  }),
  verify(q) {
    const { a, l, p } = purchasedNumbers(q.prompt.text);
    return near(q.answer, p - (a - l)) && keyed(q);
  },
};

export const entryPurchasedGoodwillTemplate: Template<EntryQuestion> = {
  ...meta('A16.entry-purchased-goodwill', 'c1', 'entry', 'medium', 3),
  generate: tries((rng) => {
    const d = purchase(rng);
    if (d === null) return null;
    const answer = [line(ASSETS, 'dr', d.a), line(GOODWILL, 'dr', d.g), line(LIABILITIES, 'cr', d.l), line(BANK, 'cr', d.p)];
    return entryBody(rng, {
      prompt: rich(`${d.text} Pass the journal entry in the books of ${d.c.firm}.`),
      conventions: [TAKEN_OVER, BY_BANK, WHOLE],
      hints: ['Debit what comes in and credit what is owed and paid.', 'The extra payment has its own account.'],
      working: [{ title: 'Goodwill', text: `${rupees(d.p)} - (${rupees(d.a)} - ${rupees(d.l)}) = ${rupees(d.g)}` }],
      explanation: `The ${rupees(d.g)} paid above net assets is purchased goodwill, so a Goodwill Account is debited alongside the assets.`,
      answer,
      narration: 'Being a running business purchased, with goodwill for the amount paid above net assets.',
      distractors: ['Capital Reserve A/c', 'Premium for Goodwill A/c'],
      errors: [
        err([line(ASSETS, 'dr', d.p + d.l), line(LIABILITIES, 'cr', d.l), line(BANK, 'cr', d.p)], 'Added the extra payment to the assets.', 'The assets are taken over at the values given; the extra payment is goodwill.', true),
        err([line(GOODWILL, 'dr', d.p), line(BANK, 'cr', d.p)], 'Debited the whole price to Goodwill.', 'Most of the price buys the net assets.'),
      ],
    });
  }),
  verify(q) {
    const { a, l, p } = purchasedNumbers(q.prompt.text);
    return entryOk(q, [line(ASSETS, 'dr', a), line(GOODWILL, 'dr', p - a + l), line(LIABILITIES, 'cr', l), line(BANK, 'cr', p)]);
  },
};

// ---------------------------------------------------------------- c2: average profit

const VALUE_AVG = (firm: string, n: number, y: number, how: string) =>
  `The profits of ${firm} for the last ${n} years are shown below. Goodwill is to be valued at ${y} years’ purchase of the ${how}. Calculate the value of goodwill.`;

export const simpleAverageTemplate: Template<NumericQuestion> = {
  ...meta('A16.simple-average', 'c2', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const n = rng.int(3, 5);
    const xs = drawProfits(rng, n, { lo: 120000, hi: 450000 });
    if (xs === null) return null;
    const y = rng.pick(YEARS_AVERAGE);
    const avg = average(xs);
    return numericBody({
      prompt: rich(VALUE_AVG(c.firm, n, y, 'simple average profit'), [profitTable(c.year, xs)]),
      conventions: [FY_END, WHOLE_RUPEES],
      hints: ['Add the profits and divide by the number of years.', 'Multiply the average by the years’ purchase.'],
      working: [
        { title: 'Average profit', text: `${rupees(sumOf(xs))} ÷ ${n} = ${rupees(avg)}` },
        { title: 'Goodwill', text: `${rupees(avg)} × ${y} = ${rupees(avg * y)}` },
      ],
      explanation: `The average profit of ${rupees(avg)} at ${y} years’ purchase gives goodwill of ${rupees(avg * y)}.`,
      answer: avg * y,
      errors: [
        err(avg, 'Stopped at the average profit.', 'Goodwill is the average profit multiplied by the years’ purchase.', true),
        err(sumOf(xs) * y, 'Multiplied the total profit, not the average.', 'The years’ purchase applies to one year’s average profit.'),
        err((xs[n - 1] ?? 0) * y, 'Used the latest year’s profit.', 'The question asks for the average of all the years.'),
      ],
    });
  }),
  verify(q) {
    return near(q.answer, average(profitsIn(q.prompt.tables?.[0])) * yearsIn(q.prompt.text)) && keyed(q);
  },
};

export const averageWithLossTemplate: Template<NumericQuestion> = {
  ...meta('A16.average-with-loss', 'c2', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const n = rng.int(3, 5);
    const xs = Array.from({ length: n }, () => rng.step(150000, 420000, 1000));
    const at = rng.int(0, n - 2);
    const lossAmt = rng.step(20000, 90000, 1000);
    xs[at] = -lossAmt;
    const avg = average(xs);
    if (!Number.isInteger(avg / 500) || avg <= 0) return null;
    const y = rng.pick(YEARS_AVERAGE);
    const gains = sumOf(xs.filter((x) => x > 0));
    return numericBody({
      prompt: rich(VALUE_AVG(c.firm, n, y, 'simple average profit'), [profitTable(c.year, xs)]),
      conventions: [FY_END, 'A loss is a year’s result like any other and stays in the average.', WHOLE_RUPEES],
      hints: ['Deduct the loss from the total of the profits.', 'Still divide by the number of years.'],
      working: [
        { title: 'Net total', text: `${rupees(gains)} - ${rupees(lossAmt)} = ${rupees(sumOf(xs))}` },
        { title: 'Average', text: `${rupees(sumOf(xs))} ÷ ${n} = ${rupees(avg)}` },
        { title: 'Goodwill', text: `${rupees(avg)} × ${y} = ${rupees(avg * y)}` },
      ],
      explanation: `The loss reduces the total, so the average is ${rupees(avg)} and goodwill is ${rupees(avg * y)}.`,
      answer: avg * y,
      errors: [
        err(((gains + lossAmt) / n) * y, 'Added the loss as if it were a profit.', 'A loss reduces the total of the years’ results.', true),
        err((gains / (n - 1)) * y, 'Left the loss year out altogether.', 'The loss year is one of the years being averaged.'),
        err((gains / n) * y, 'Counted the loss year but left its loss out of the total.', 'The loss must be deducted.'),
        err(avg, 'Stopped at the average profit.', 'Goodwill is the average multiplied by the years’ purchase.'),
      ],
    });
  }),
  verify(q) {
    return near(q.answer, average(profitsIn(q.prompt.tables?.[0])) * yearsIn(q.prompt.text)) && keyed(q);
  },
};

export const weightedAverageTemplate: Template<NumericQuestion> = {
  ...meta('A16.weighted-average', 'c2', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const n = rng.int(3, 5);
    const w = rising(n);
    const xs = drawProfits(rng, n, { lo: 120000, hi: 480000, weights: w, trend: rng.bool(0.7) ? 1 : -1 });
    if (xs === null) return null;
    const y = rng.pick(YEARS_AVERAGE);
    const avg = weightedAverage(xs, w);
    const product = avg * sumOf(w);
    return numericBody({
      prompt: rich(`The profits of ${c.firm} for the last ${n} years show a clear trend, so the weights below are agreed. Goodwill is to be valued at ${y} years’ purchase of the weighted average profit. Calculate the value of goodwill.`, [profitTable(c.year, xs, w)]),
      conventions: [FY_END, WHOLE_RUPEES],
      hints: ['Multiply each year’s profit by its weight.', 'Divide the total of the products by the total of the weights.'],
      working: [
        { title: 'Total of products', text: `${xs.map((x, i) => `${rupees(x)} × ${w[i]}`).join(' + ')} = ${rupees(product)}` },
        { title: 'Weighted average', text: `${rupees(product)} ÷ ${sumOf(w)} = ${rupees(avg)}` },
        { title: 'Goodwill', text: `${rupees(avg)} × ${y} = ${rupees(avg * y)}` },
      ],
      explanation: `With the agreed weights the average profit is ${rupees(avg)}, and ${y} years’ purchase gives ${rupees(avg * y)}.`,
      answer: avg * y,
      errors: [
        err(average(xs) * y, 'Took the simple average and ignored the weights.', 'The question fixes a weighted average.', true),
        err((product / n) * y, 'Divided the products by the number of years.', 'Divide by the total of the weights.'),
        err(weightedAverage(xs, [...w].reverse()) * y, 'Gave the highest weight to the oldest year.', 'Each year takes the weight printed beside it.'),
        err(avg, 'Stopped at the weighted average profit.', 'Goodwill is the average multiplied by the years’ purchase.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.tables?.[0];
    return near(q.answer, weightedAverage(profitsIn(t), weightsIn(t)) * yearsIn(q.prompt.text)) && keyed(q);
  },
};

// ---------------------------------------------------------------- c3: adjusting the profits

const ONE_ITEM = [
  { text: (x: string) => `The profit is after charging a loss of ${x} from a fire in the godown, which is not expected to happen again.`, add: true, name: 'abnormal loss' },
  { text: (x: string) => `The profit is after charging ${x} paid to settle a one-off claim for damages.`, add: true, name: 'abnormal loss' },
  { text: (x: string) => `The profit includes a gain of ${x} on selling a piece of land, which will not happen again.`, add: false, name: 'abnormal gain' },
  { text: (x: string) => `The profit includes ${x} of income from non-trade investments.`, add: false, name: 'non-trade income' },
] as const;

export const adjustedOneItemTemplate: Template<NumericQuestion> = {
  ...meta('A16.adjusted-one-item', 'c3', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const p = rng.step(150000, 500000, 1000);
    const x = rng.step(8000, 60000, 1000);
    const item = rng.pick(ONE_ITEM);
    const answer = item.add ? p + x : p - x;
    return numericBody({
      prompt: rich(`${c.firm} shows a profit of ${rupees(p)} for ${yearLabel(c.year - 1)}. ${item.text(rupees(x))} What profit should be taken for that year when valuing goodwill?`),
      conventions: ['Goodwill is valued on the profit the firm can expect to keep earning.', WHOLE_RUPEES],
      hints: ['Will this item come up again in a normal year?', item.add ? 'A charge that will not recur is added back.' : 'A gain that does not come from the normal trade is taken out.'],
      working: [{ title: 'Adjusted profit', text: `${rupees(p)} ${item.add ? '+' : '-'} ${rupees(x)} = ${rupees(answer)}` }],
      explanation: `Goodwill rests on the profit the trade can keep earning, so this ${item.name} is ${item.add ? 'added back' : 'taken out'}, giving ${rupees(answer)}.`,
      answer,
      errors: [
        err(item.add ? p - x : p + x, item.add ? 'Deducted the charge a second time.' : 'Added the gain a second time.', item.add ? 'The profit is already after the charge, so it is added back.' : 'The profit already includes the gain, so it is taken out.', true),
        err(p, 'Left the profit unadjusted.', 'This item is not part of the profit the trade can keep earning.'),
        err(x, 'Gave the adjustment instead of the adjusted profit.', 'The question asks for the profit after the adjustment.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [p = NaN, x = NaN] = rupeesIn(t);
    return near(q.answer, /after charging/.test(t) ? p + x : p - x) && keyed(q);
  },
};

export const remunerationInterestTemplate: Template<NumericQuestion> = {
  ...meta('A16.remuneration-interest', 'c3', 'numeric', 'medium', 4),
  generate: tries((rng) => {
    const c = castOf(rng, 3);
    const k = rng.int(2, 3);
    const n = 4;
    const xs = drawProfits(rng, n, { lo: 220000, hi: 420000 });
    if (xs === null) return null;
    const ce = rng.step(500000, 900000, 10000);
    const r = rng.pick([8, 10, 12]);
    const m = rng.step(2000, 6000, 500);
    const y = rng.pick(YEARS_AVERAGE);
    const avg = average(xs);
    const interest = (ce * r) / 100;
    const pay = 12 * m * k;
    const adj = avg - interest - pay;
    if (adj < 30000) return null;
    return numericBody({
      prompt: rich(`Goodwill of ${c.firm}, which has ${k} partners, is to be valued at ${y} years’ purchase of the average profit of the last ${n} years, after deducting interest at ${r}% a year on capital employed of ${rupees(ce)} and remuneration of ${rupees(m)} a month to each partner. The profits below are before these two charges.`, [profitTable(c.year, xs)]),
      conventions: [FY_END, WHOLE_RUPEES],
      hints: ['Find the average profit first.', `Remuneration is for ${k} partners and 12 months.`, 'Deduct both charges, then apply the years’ purchase.'],
      working: [
        { title: 'Average profit', text: `${rupees(sumOf(xs))} ÷ ${n} = ${rupees(avg)}` },
        { title: 'Interest', text: `${rupees(ce)} × ${r}% = ${rupees(interest)}` },
        { title: 'Remuneration', text: `${rupees(m)} × 12 × ${k} = ${rupees(pay)}` },
        { title: 'Adjusted profit', text: `${rupees(avg)} - ${rupees(interest)} - ${rupees(pay)} = ${rupees(adj)}` },
        { title: 'Goodwill', text: `${rupees(adj)} × ${y} = ${rupees(adj * y)}` },
      ],
      explanation: `After a fair return on capital and fair pay for the partners, the firm earns ${rupees(adj)} a year, and ${y} years’ purchase of that is ${rupees(adj * y)}.`,
      answer: adj * y,
      errors: [
        err((avg - interest - 12 * m) * y, 'Deducted remuneration for one partner only.', `Each of the ${k} partners is to be paid.`, true),
        err((avg - interest - m * k) * y, 'Deducted one month’s remuneration.', 'The rate is a month; a year has 12.'),
        err((avg - pay) * y, 'Left out the interest on capital.', 'Both charges are deducted.'),
        err(avg * y, 'Made no deductions.', 'The profits are stated before both charges.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const k = Number(/which has (\d) partners/.exec(t)?.[1]);
    const ce = amountAfter(t, 'capital employed of');
    const r = Number(/interest at (\d+)%/.exec(t)?.[1]);
    const m = amountAfter(t, 'remuneration of');
    return near(q.answer, (average(profitsIn(q.prompt.tables?.[0])) - (ce * r) / 100 - 12 * m * k) * yearsIn(t)) && keyed(q);
  },
};

export const rectifiedProfitsTemplate: Template<NumericQuestion> = {
  ...meta('A16.rectified-profits', 'c3', 'numeric', 'complex', 6),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const xs = Array.from({ length: 3 }, () => rng.step(150000, 400000, 1000));
    const start = c.year - 2; // the middle year
    const cost = rng.step(30000, 120000, 10000);
    const rate = rng.pick([10, 15, 20]);
    const when = firstOf(start, rng.pick([3, 6, 9]));
    const mths = monthsLeftAfter(when);
    const dep1 = (cost * rate * mths) / 1200;
    const dep2 = ((cost - dep1) * rate) / 100;
    if (!Number.isInteger(dep1) || !Number.isInteger(dep2)) return null;
    const stock = rng.step(6000, 30000, 1000);
    const fire = rng.step(6000, 40000, 1000);
    const y = rng.pick(YEARS_AVERAGE);
    const [a = 0, b = 0, d = 0] = xs;
    const fixed = [a + fire, b + cost - dep1 - stock, d - dep2 + stock];
    const avg = average(fixed);
    if (!Number.isInteger(avg) || !Number.isInteger(avg * y)) return null;
    const noReverse = average([a + fire, b + cost - dep1 - stock, d - dep2]);
    const noDep = average([a + fire, b + cost - stock, d + stock]);
    const fireWrong = average([a - fire, b + cost - dep1 - stock, d - dep2 + stock]);
    return numericBody({
      prompt: rich(
        `Goodwill of ${c.firm} is to be valued at ${y} years’ purchase of the simple average of the corrected profits of the three years below. On checking the books:\n(a) The profit of ${yearLabel(start - 1)} is after charging an abnormal loss by fire of ${rupees(fire)}.\n(b) Machinery costing ${rupees(cost)}, bought on ${when}, was charged to revenue. Depreciation at ${rate}% a year on the written-down value should have been charged, for the months in use.\n(c) Closing stock on 31 March ${start + 1} was overvalued by ${rupees(stock)}.`,
        [profitTable(c.year, xs)],
      ),
      conventions: [FY_END, 'Depreciation is charged for the months in use.', WHOLE_RUPEES],
      hints: ['Add back the abnormal loss.', 'The machinery is added back in the year bought, then each year bears its depreciation.', 'Closing stock of one year is the opening stock of the next, so the error turns round.'],
      working: [
        { title: 'Depreciation', text: `${rupees(cost)} × ${rate}% × ${mths}/12 = ${rupees(dep1)}; then ${rupees(cost - dep1)} × ${rate}% = ${rupees(dep2)}` },
        { title: yearLabel(start - 1), text: `${rupees(a)} + ${rupees(fire)} = ${rupees(fixed[0] ?? 0)}` },
        { title: yearLabel(start), text: `${rupees(b)} + ${rupees(cost)} - ${rupees(dep1)} - ${rupees(stock)} = ${rupees(fixed[1] ?? 0)}` },
        { title: yearLabel(start + 1), text: `${rupees(d)} - ${rupees(dep2)} + ${rupees(stock)} = ${rupees(fixed[2] ?? 0)}` },
        { title: 'Goodwill', text: `${rupees(sumOf(fixed))} ÷ 3 = ${rupees(avg)}; × ${y} = ${rupees(avg * y)}` },
      ],
      explanation: `The corrected profits average ${rupees(avg)}, so goodwill is ${rupees(avg * y)}. Overvalued closing stock overstates that year’s profit and understates the next year’s, so it is deducted in one year and added in the next.`,
      answer: avg * y,
      errors: [
        err(noReverse * y, 'Corrected the stock in one year only.', 'The overvalued closing stock is the next year’s opening stock, so the next year’s profit is understated.', true),
        err(noDep * y, 'Added back the machinery without charging depreciation.', 'An asset bears depreciation for the months in use.'),
        err(fireWrong * y, 'Deducted the abnormal loss again.', 'The profit is already after the loss, so it is added back.'),
        err(average(xs) * y, 'Used the profits as they stood.', 'Each error changes the profit of the years it touches.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [a = NaN, b = NaN, d = NaN] = profitsIn(q.prompt.tables?.[0]);
    const fire = amountAfter(t, 'abnormal loss by fire of');
    const cost = amountAfter(t, 'costing');
    const rate = Number(/Depreciation at (\d+)%/.exec(t)?.[1]);
    const date = /bought on (\d+ \w+ \d+)/.exec(t)?.[1] ?? '';
    const stock = amountAfter(t, 'overvalued by');
    const dep1 = (cost * rate * monthsLeftAfter(date)) / 1200;
    const dep2 = ((cost - dep1) * rate) / 100;
    return near(q.answer, ((a + fire + b + cost - dep1 - stock + d - dep2 + stock) / 3) * yearsIn(t)) && keyed(q);
  },
};

// ---------------------------------------------------------------- c4: super profit

export const normalProfitTemplate: Template<NumericQuestion> = {
  ...meta('A16.normal-profit', 'c4', 'numeric', 'easy', 2),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const avg = rng.step(200000, 600000, 5000);
    const b = normalBasis(rng, avg);
    if (b === null) return null;
    return numericBody({
      prompt: rich(`${c.firm} has capital employed of ${rupees(b.ce)} and earns an average profit of ${rupees(avg)}. Similar firms earn a normal rate of return of ${b.r}%. Calculate the normal profit of ${c.firm}.`),
      conventions: [NORMAL_RATE, WHOLE_RUPEES],
      hints: ['Normal profit is what capital of this size should earn in similar firms.', 'The firm’s own profit plays no part.'],
      working: [{ title: 'Normal profit', text: `${rupees(b.ce)} × ${b.r}% = ${rupees(b.normal)}` }],
      explanation: `Capital of ${rupees(b.ce)} at the normal ${b.r}% should earn ${rupees(b.normal)}.`,
      answer: b.normal,
      errors: [
        err((avg * b.r) / 100, 'Applied the rate to the average profit.', 'The normal rate applies to capital employed.', true),
        err(b.sp, 'Gave the super profit.', 'Super profit is the average profit less the normal profit.'),
        err(b.ce + b.normal, 'Added the return to the capital.', 'Normal profit is the return alone.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    return near(q.answer, (amountAfter(t, 'capital employed of') * rateIn(t)) / 100) && keyed(q);
  },
};

export const superProfitTemplate: Template<NumericQuestion> = {
  ...meta('A16.super-profit', 'c4', 'numeric', 'medium', 4),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const n = rng.int(3, 5);
    const xs = drawProfits(rng, n, { lo: 180000, hi: 480000 });
    if (xs === null) return null;
    const avg = average(xs);
    const b = normalBasis(rng, avg);
    if (b === null) return null;
    const y = rng.pick(YEARS_SUPER);
    const g = b.sp * y;
    if (g > 2.5 * avg) return null;
    return numericBody({
      prompt: rich(`The profits of ${c.firm} are shown below. Capital employed is ${rupees(b.ce)} and the normal rate of return is ${b.r}%. Goodwill is to be valued at ${y} years’ purchase of the super profit, worked on the simple average profit. Calculate the value of goodwill.`, [profitTable(c.year, xs)]),
      conventions: [FY_END, NORMAL_RATE, WHOLE_RUPEES],
      hints: ['Average the profits.', 'Deduct the normal profit to get the super profit.', 'Multiply the super profit by the years’ purchase.'],
      working: [
        { title: 'Average profit', text: `${rupees(sumOf(xs))} ÷ ${n} = ${rupees(avg)}` },
        { title: 'Normal profit', text: `${rupees(b.ce)} × ${b.r}% = ${rupees(b.normal)}` },
        { title: 'Super profit', text: `${rupees(avg)} - ${rupees(b.normal)} = ${rupees(b.sp)}` },
        { title: 'Goodwill', text: `${rupees(b.sp)} × ${y} = ${rupees(g)}` },
      ],
      explanation: `The firm earns ${rupees(b.sp)} a year above the normal profit, and ${y} years’ purchase of that is ${rupees(g)}.`,
      answer: g,
      errors: [
        err(avg * y, 'Applied the years’ purchase to the average profit.', 'This method values only the profit above normal.', true),
        err(b.sp, 'Stopped at the super profit.', 'Goodwill is the super profit multiplied by the years’ purchase.'),
        err(b.normal * y, 'Applied the years’ purchase to the normal profit.', 'Any firm earns the normal profit; goodwill rests on the excess.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    return near(q.answer, (average(profitsIn(q.prompt.tables?.[0])) - (amountAfter(t, 'Capital employed is') * rateIn(t)) / 100) * yearsIn(t)) && keyed(q);
  },
};

export const superWithRemunerationTemplate: Template<NumericQuestion> = {
  ...meta('A16.super-with-remuneration', 'c4', 'numeric', 'complex', 5),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const xs = Array.from({ length: 4 }, () => rng.step(180000, 420000, 1000));
    const lossAt = rng.int(0, 2);
    const lossAmt = rng.step(20000, 60000, 1000);
    xs[lossAt] = -lossAmt;
    const avg = average(xs);
    const m = rng.pick([8, 9, 10]);
    const p = rng.pick([2, 3, 4]);
    const r = m + p;
    const pay = rng.step(24000, 48000, 6000);
    const adj = avg - 2 * pay;
    if (!Number.isInteger(adj) || adj <= 0) return null;
    const lo = Math.ceil((adj * 0.55 * 100) / r / 10000) * 10000;
    const hi = Math.floor((adj * 0.9 * 100) / r / 10000) * 10000;
    if (lo > hi || lo <= 0) return null;
    const ce = rng.step(lo, hi, 10000);
    const normal = (ce * r) / 100;
    const sp = adj - normal;
    const y = rng.pick(YEARS_SUPER);
    const g = sp * y;
    if (!Number.isInteger(g) || g > 2.5 * adj) return null;
    return numericBody({
      prompt: rich(`Two partners run ${c.firm} on a capital of ${rupees(ce)}. The results of the last four years are shown below, before any remuneration for the partners. A fair remuneration is ${rupees(pay)} a year for each partner. Money could earn ${m}% a year in the market, and the risk of this trade calls for a further ${p}%. Goodwill is to be valued at ${y} years’ purchase of the super profit, worked on the simple average of the four years.`, [profitTable(c.year, xs)]),
      conventions: [FY_END, 'The normal rate of return is the market rate plus the rate for risk.', NORMAL_RATE, WHOLE_RUPEES],
      hints: ['A loss year is deducted, and still counts as a year.', 'Deduct the remuneration of both partners from the average.', `The normal rate is ${m}% + ${p}%.`],
      working: [
        { title: 'Average', text: `${rupees(sumOf(xs))} ÷ 4 = ${rupees(avg)}` },
        { title: 'Maintainable profit', text: `${rupees(avg)} - ${rupees(2 * pay)} = ${rupees(adj)}` },
        { title: 'Normal profit', text: `${rupees(ce)} × ${r}% = ${rupees(normal)}` },
        { title: 'Super profit', text: `${rupees(adj)} - ${rupees(normal)} = ${rupees(sp)}` },
        { title: 'Goodwill', text: `${rupees(sp)} × ${y} = ${rupees(g)}` },
      ],
      explanation: `After fair pay the firm earns ${rupees(adj)}; a ${r}% return on capital is ${rupees(normal)}; the super profit of ${rupees(sp)} at ${y} years’ purchase is ${rupees(g)}.`,
      answer: g,
      errors: [
        err((adj - (ce * m) / 100) * y, 'Used the market rate alone.', 'The owners also expect a return for the risk of the trade.', true),
        err((avg - pay - normal) * y, 'Deducted the remuneration of one partner only.', 'Both partners are paid.'),
        err((avg - normal) * y, 'Left out the partners’ remuneration.', 'The results are before remuneration, so it is deducted.'),
        err(((sumOf(xs) + 2 * lossAmt) / 4 - 2 * pay - normal) * y, 'Added the loss as if it were a profit.', 'A loss reduces the total.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const ce = amountAfter(t, 'on a capital of');
    const pay = amountAfter(t, 'fair remuneration is');
    const m = Number(/earn (\d+)% a year/.exec(t)?.[1]);
    const p = Number(/further (\d+)%/.exec(t)?.[1]);
    return near(q.answer, (average(profitsIn(q.prompt.tables?.[0])) - 2 * pay - (ce * (m + p)) / 100) * yearsIn(t)) && keyed(q);
  },
};

const TRADE_ASSETS = ['Land and Building', 'Stock', 'Sundry Debtors', 'Cash at Bank'];
const INVEST = 'Non-trade Investments';
const OUTSIDE = ['Sundry Creditors', 'Bills Payable'];

export const capitalEmployedGoodwillTemplate: Template<NumericQuestion> = {
  ...meta('A16.capital-employed-goodwill', 'c4', 'numeric', 'complex', 5),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const adj = rng.step(200000, 500000, 5000);
    const b = normalBasis(rng, adj, [10, 12, 15]);
    if (b === null) return null;
    const [cred, bills] = [rng.step(60000, 240000, 10000), rng.step(20000, 90000, 10000)];
    const [stock, debtors, cash] = [rng.step(150000, 400000, 10000), rng.step(80000, 300000, 10000), rng.step(30000, 120000, 10000)];
    const land = b.ce + cred + bills - stock - debtors - cash;
    if (land < 200000) return null;
    const inv = rng.step(50000, 200000, 10000);
    const inc = rng.step(4000, 16000, 1000);
    const printed = adj + inc;
    const y = rng.pick(YEARS_SUPER);
    const g = b.sp * y;
    if (g > 2.5 * adj) return null;
    const rate = b.r;
    const rows = [[TRADE_ASSETS[0] ?? '', rupees(land)], [TRADE_ASSETS[1] ?? '', rupees(stock)], [TRADE_ASSETS[2] ?? '', rupees(debtors)], [TRADE_ASSETS[3] ?? '', rupees(cash)], [INVEST, rupees(inv)], [OUTSIDE[0] ?? '', rupees(cred)], [OUTSIDE[1] ?? '', rupees(bills)]];
    return numericBody({
      prompt: rich(`The assets and outside liabilities of ${c.firm} are shown below. The average profit is ${rupees(printed)}, which includes ${rupees(inc)} a year of income from the non-trade investments. The normal rate of return is ${rate}%. Goodwill is to be valued at ${y} years’ purchase of the super profit.`, [table(['Item', 'Amount'], rows)]),
      conventions: [CAPITAL_EMPLOYED_RULE, NORMAL_RATE, WHOLE_RUPEES],
      hints: ['Add the trade assets and deduct the outside liabilities.', 'Take the investment income out of the average profit.', 'Then find the super profit in the usual way.'],
      working: [
        { title: 'Capital employed', text: `${rupees(land + stock + debtors + cash)} - ${rupees(cred + bills)} = ${rupees(b.ce)}` },
        { title: 'Trade profit', text: `${rupees(printed)} - ${rupees(inc)} = ${rupees(adj)}` },
        { title: 'Normal profit', text: `${rupees(b.ce)} × ${rate}% = ${rupees(b.normal)}` },
        { title: 'Super profit', text: `${rupees(adj)} - ${rupees(b.normal)} = ${rupees(b.sp)}` },
        { title: 'Goodwill', text: `${rupees(b.sp)} × ${y} = ${rupees(g)}` },
      ],
      explanation: `The investments and their income are outside the trade, so capital employed is ${rupees(b.ce)} and the trade profit ${rupees(adj)}. That leaves a super profit of ${rupees(b.sp)} and goodwill of ${rupees(g)}.`,
      answer: g,
      errors: [
        err((adj - ((b.ce + inv) * rate) / 100) * y, 'Kept the investments in capital employed.', 'Non-trade investments are not used in the trade.', true),
        err((printed - b.normal) * y, 'Left the investment income in the profit.', 'That income does not come from the trade.'),
        err((adj - ((b.ce + cred + bills) * rate) / 100) * y, 'Did not deduct the outside liabilities.', 'Capital employed is assets less outside liabilities.'),
        err(printed * y, 'Applied the years’ purchase to the average profit.', 'This method values only the super profit.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const of = (names: string[]) => sumOf(rows.filter((r) => names.includes(r[0] ?? '')).map((r) => readAmount(r[1])));
    const ce = of(TRADE_ASSETS) - of(OUTSIDE);
    const adj = amountAfter(t, 'average profit is') - amountAfter(t, 'which includes');
    return rows.length === 7 && near(q.answer, (adj - (ce * rateIn(t)) / 100) * yearsIn(t)) && keyed(q);
  },
};

const STATEMENT_LABELS = ['Total of the profits', 'Average profit', 'Normal profit', 'Super profit', 'Goodwill'];

export const formatSuperStatementTemplate: Template<FormatQuestion> = {
  ...meta('A16.format-super-statement', 'c4', 'format', 'medium', 4),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const n = rng.int(3, 5);
    const xs = drawProfits(rng, n, { lo: 180000, hi: 480000 });
    if (xs === null) return null;
    const avg = average(xs);
    const b = normalBasis(rng, avg);
    if (b === null) return null;
    const y = rng.pick(YEARS_SUPER);
    const g = b.sp * y;
    if (g > 2.5 * avg) return null;
    const answer: FormatRow[] = [
      { label: 'Total of the profits', cells: [sumOf(xs)] },
      { label: 'Average profit', cells: [avg] },
      { label: 'Normal profit', cells: [b.normal] },
      { label: 'Super profit', cells: [b.sp] },
      { label: 'Goodwill', cells: [g] },
    ];
    return {
      prompt: rich(`The profits of ${c.firm} are shown below. Capital employed is ${rupees(b.ce)} and the normal rate of return is ${b.r}%. Goodwill is to be valued at ${y} years’ purchase of the super profit, worked on the simple average profit. Fill in the statement, one row for each step.`, [profitTable(c.year, xs)]),
      conventions: [FY_END, NORMAL_RATE, WHOLE],
      hints: ['Work down the statement one step at a time.', 'Normal profit comes from capital employed, not from the profits.'],
      working: [
        { title: 'Super profit', text: `${rupees(avg)} - ${rupees(b.normal)} = ${rupees(b.sp)}` },
        { title: 'Goodwill', text: `${rupees(b.sp)} × ${y} = ${rupees(g)}` },
      ],
      explanation: `The statement runs from the total of ${rupees(sumOf(xs))} to the average of ${rupees(avg)}, less normal profit, to the super profit of ${rupees(b.sp)} and goodwill of ${rupees(g)}.`,
      title: 'Statement of goodwill',
      columns: ['₹'],
      labels: rng.shuffle([...STATEMENT_LABELS, 'Capitalised value', 'Annuity factor']),
      answer,
      alternatives: {},
      errors: [
        err('Normal profit', 'Applied the normal rate to the average profit.', 'The normal rate applies to capital employed.', true),
        err('Goodwill', 'Applied the years’ purchase to the average profit.', 'This method values only the super profit.'),
      ],
    };
  }),
  verify(q) {
    const t = q.prompt.text;
    const xs = profitsIn(q.prompt.tables?.[0]);
    const avg = average(xs);
    const normal = (amountAfter(t, 'Capital employed is') * rateIn(t)) / 100;
    const want = [sumOf(xs), avg, normal, avg - normal, (avg - normal) * yearsIn(t)];
    return sameRows(q.answer, want.map((v, i) => ({ label: STATEMENT_LABELS[i] ?? '', cells: [v] }))) && q.answer.every((r) => q.labels.includes(r.label)) && keyed(q);
  },
};

// ---------------------------------------------------------------- c5: annuity and capitalisation

export const annuityTemplate: Template<NumericQuestion> = {
  ...meta('A16.annuity', 'c5', 'numeric', 'medium', 4),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const avg = rng.step(200000, 600000, 5000);
    const b = normalBasis(rng, avg);
    if (b === null) return null;
    const n = rng.int(3, 5);
    const f = ANNUITY[b.r]?.[n] ?? NaN;
    const g = Math.round(b.sp * f);
    if (g > 2.5 * avg) return null;
    return numericBody({
      prompt: rich(`${c.firm} has capital employed of ${rupees(b.ce)} and a maintainable average profit of ${rupees(avg)}. The normal rate of return is ${b.r}%. The super profit is expected to last ${n} years, and the present value of an annuity of ₹ 1 for ${n} years at ${b.r}% is ${factorText(f)}. Calculate goodwill by the annuity method.`),
      conventions: [NORMAL_RATE, ROUND_RUPEE],
      hints: ['Find the super profit first.', 'Multiply it by the annuity factor, not by the number of years.'],
      working: [
        { title: 'Normal profit', text: `${rupees(b.ce)} × ${b.r}% = ${rupees(b.normal)}` },
        { title: 'Super profit', text: `${rupees(avg)} - ${rupees(b.normal)} = ${rupees(b.sp)}` },
        { title: 'Goodwill', text: `${rupees(b.sp)} × ${factorText(f)} = ${rupees(g)}` },
      ],
      explanation: `The super profit of ${rupees(b.sp)} comes in over ${n} years, so its present value, ${rupees(g)}, is the goodwill.`,
      answer: g,
      errors: [
        err(b.sp * n, 'Multiplied the super profit by the number of years.', 'That ignores the time value of money; the annuity factor allows for it.', true),
        err(avg * f, 'Applied the factor to the average profit.', 'The factor applies to the super profit.'),
        err((b.sp * 100) / b.r, 'Capitalised the super profit.', 'The annuity method uses the factor given.'),
        err(b.sp, 'Stopped at the super profit.', 'Goodwill is its present value.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [, n = '', r = '', f = ''] = /annuity of ₹ 1 for (\d) years at (\d+)% is (\d\.\d+)/.exec(t) ?? [];
    const exact = (1 - (1 + Number(r) / 100) ** -Number(n)) / (Number(r) / 100);
    const sp = amountAfter(t, 'average profit of') - (amountAfter(t, 'capital employed of') * rateIn(t)) / 100;
    return Math.abs(exact - Number(f)) < 0.00006 && q.answer === Math.round(sp * Number(f)) && keyed(q);
  },
};

/** Capital, a goodwill a little above a tenth of it and the average profit they imply: all whole. */
function capitalised(rng: Parameters<typeof castOf>[0]) {
  const ce = rng.step(400000, 1500000, 10000);
  const r = rng.pick(RATES);
  const lo = Math.ceil((ce * 0.1) / 10000) * 10000;
  const hi = Math.floor((ce * (r / 100 / (0.4 - r / 100)) * 0.9) / 10000) * 10000;
  if (lo > hi) return null;
  const g = rng.step(lo, Math.min(hi, Math.floor((ce * 0.45) / 10000) * 10000), 10000);
  const avg = ((ce + g) * r) / 100;
  const normal = (ce * r) / 100;
  if (g > 2.5 * avg) return null;
  return { ce, r, g, avg, normal, sp: avg - normal, value: ce + g };
}

export const capitaliseAverageTemplate: Template<NumericQuestion> = {
  ...meta('A16.capitalise-average', 'c5', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = capitalised(rng);
    if (d === null) return null;
    return numericBody({
      prompt: rich(`${c.firm} earns an average profit of ${rupees(d.avg)} on capital employed of ${rupees(d.ce)}. The normal rate of return is ${d.r}%. Calculate goodwill by capitalising the average profit.`),
      conventions: ['Capitalised value = average profit ÷ normal rate of return.', WHOLE_RUPEES],
      hints: ['Ask what capital would earn this profit at the normal rate.', 'Goodwill is that value less the capital employed.'],
      working: [
        { title: 'Capitalised value', text: `${rupees(d.avg)} ÷ ${d.r}% = ${rupees(d.value)}` },
        { title: 'Goodwill', text: `${rupees(d.value)} - ${rupees(d.ce)} = ${rupees(d.g)}` },
      ],
      explanation: `At ${d.r}%, a profit of ${rupees(d.avg)} is what a business worth ${rupees(d.value)} should earn; capital employed is ${rupees(d.ce)}, so goodwill is ${rupees(d.g)}.`,
      answer: d.g,
      errors: [
        err(d.value, 'Stopped at the capitalised value.', 'That is the value of the whole business; capital employed is deducted.', true),
        err((d.avg * d.r) / 100, 'Multiplied the profit by the rate.', 'Capitalising divides by the rate.'),
        err(d.sp, 'Stopped at the super profit.', 'Capitalising the average profit gives the value of the business.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    return near(q.answer, (amountAfter(t, 'average profit of') * 100) / rateIn(t) - amountAfter(t, 'capital employed of')) && keyed(q);
  },
};

export const capitaliseSuperTemplate: Template<NumericQuestion> = {
  ...meta('A16.capitalise-super', 'c5', 'numeric', 'medium', 3),
  generate: tries((rng) => {
    const c = castOf(rng, 2);
    const d = capitalised(rng);
    if (d === null) return null;
    return numericBody({
      prompt: rich(`${c.firm} earns an average profit of ${rupees(d.avg)} on capital employed of ${rupees(d.ce)}. The normal rate of return is ${d.r}%. Calculate goodwill by capitalising the super profit.`),
      conventions: ['Goodwill = super profit ÷ normal rate of return.', NORMAL_RATE, WHOLE_RUPEES],
      hints: ['Find the super profit.', 'Divide it by the normal rate of return.'],
      working: [
        { title: 'Normal profit', text: `${rupees(d.ce)} × ${d.r}% = ${rupees(d.normal)}` },
        { title: 'Super profit', text: `${rupees(d.avg)} - ${rupees(d.normal)} = ${rupees(d.sp)}` },
        { title: 'Goodwill', text: `${rupees(d.sp)} ÷ ${d.r}% = ${rupees(d.g)}` },
      ],
      explanation: `A super profit of ${rupees(d.sp)} is what ${rupees(d.g)} would earn at ${d.r}%, so that is the goodwill.`,
      answer: d.g,
      errors: [
        err(d.value, 'Capitalised the whole average profit.', 'Only the super profit is capitalised here.', true),
        err((d.sp * d.r) / 100, 'Multiplied the super profit by the rate.', 'Capitalising divides by the rate.'),
        err(d.sp, 'Stopped at the super profit.', 'The super profit is capitalised to give goodwill.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const r = rateIn(t);
    return near(q.answer, ((amountAfter(t, 'average profit of') - (amountAfter(t, 'capital employed of') * r) / 100) * 100) / r) && keyed(q);
  },
};

export const valuationTemplates: Template[] = [
  purchasedGoodwillTemplate,
  entryPurchasedGoodwillTemplate,
  simpleAverageTemplate,
  averageWithLossTemplate,
  weightedAverageTemplate,
  adjustedOneItemTemplate,
  remunerationInterestTemplate,
  rectifiedProfitsTemplate,
  normalProfitTemplate,
  superProfitTemplate,
  superWithRemunerationTemplate,
  capitalEmployedGoodwillTemplate,
  formatSuperStatementTemplate,
  annuityTemplate,
  capitaliseAverageTemplate,
  capitaliseSuperTemplate,
] as Template[];
