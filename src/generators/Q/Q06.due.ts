/**
 * Q06 annuity-due templates (c4): payments at the start of each period. The answer is worked from
 * the factor printed in the prompt; each verify values the payments one period at a time (deposit,
 * then grow; or discount each payment from its own date) and checks the answer against that.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { discount, growth } from '@/engine/finance/annuity';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { fvBySteps, pvBySteps } from './Q06.math';
import {
  ADVERB,
  DUE,
  EVERY,
  FACTOR_GIVEN,
  FIRMS,
  LENDERS,
  NEAREST_RUPEE,
  PLURAL,
  RUPEES,
  YEARLY,
  answerText,
  compoundedWithPayments,
  err,
  f4,
  mcqMeta,
  numericMcq,
  person,
  power,
  powerValue,
  r4,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  shows,
  withRetries,
  yearRate,
  years,
  type Freq,
  type McqBody,
} from './Q06.shared';

const dec = (x: number) => String(roundTo(x, 6));
const up = (r: number, n: number) => `${power(r, n)} = ${f4(growth(r, n))}`;
const down = (r: number, n: number) => `${power(r, -n)} = ${f4(discount(r, n))}`;
const closeTo = (shown: number, exact: number, size: number) => Math.abs(shown - exact) <= size * 0.00006 + 1;

const RATES = [5, 6, 8, 9, 10, 12];

// ---------------------------------------------------------------- c4: future value of an annuity due

export const fvDueTemplate: Template<McqQuestion> = {
  ...mcqMeta('fv-annuity-due', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES);
    const i = r / 100;
    const n = rng.int(3, 7);
    const a = rng.step(5000, 100000, 1000);
    const F = r4(growth(r, n));
    const ordinary = (a * (F - 1)) / i;
    const fv = roundSafe(ordinary * (1 + i), 0);
    if (fv === null) return null;
    const text = rng.pick([
      `${who} pays ${rupees(a)} into a savings plan with ${rng.pick(LENDERS)} at the beginning of every year, on the terms below. What will the plan hold at the end of the term?`,
      `${rng.pick(FIRMS)} deposits ${rupees(a)} in a fund at the start of each year, on the terms below. Find the value of the fund at the end of the term.`,
      `Find the future value, at the end of the term, of ${rupees(a)} paid by ${who} at the beginning of each year on the terms below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`, [table(['Payment at the start of each year', 'Rate', 'Term'], [[rupees(a), yearRate(r), years(n)]])]),
      conventions: [DUE, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Work out the ordinary-annuity value A × [(1 + i)^n − 1] ÷ i.', 'Each payment is made a year earlier, so multiply by (1 + i).'],
      working: [
        { title: 'Ordinary-annuity value', text: `${rupees(a)} × (${f4(F)} − 1) ÷ ${dec(i)} = ${rupees(ordinary)} (to the nearest rupee)` },
        { title: 'One more year of growth', text: `${rupees(a)} × (${f4(F)} − 1) ÷ ${dec(i)} × ${dec(1 + i)} = ${rupees(fv)} (to the nearest rupee)` },
      ],
      explanation: `Paid at the start of each year, every payment earns one more year’s interest than in an ordinary annuity, giving ${rupees(fv)}.`,
      answer: fv,
      errors: [
        err(ordinary, 'Treated the payments as made at the end of each year.', 'Each payment is made at the start of its year, so it earns one more year’s interest.', true),
        err(ordinary * (1 + i) ** 2, 'Grew the ordinary value by two extra years.', 'An annuity due is only one period ahead of an ordinary annuity.'),
        err(a * n, 'Added the payments and left out the interest.', 'Every payment earns compound interest until the end of the term.'),
        err(ordinary + a, 'Added one extra payment instead of one extra year’s growth.', 'The number of payments does not change; each payment is simply made a year earlier.'),
        err(a * n * F, 'Gave every payment interest for the whole term.', 'Only the first payment earns interest for the whole term.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, n] = rowNumbers(q);
    if (a === undefined || r === undefined || n === undefined) return false;
    const F = powerValue(q.prompt.text, r, n);
    const exact = fvBySteps(a, r, n, true);
    return shows(q, ((a * (F - 1)) / (r / 100)) * (1 + r / 100)) && closeTo(readNumber(answerText(q)), exact, (a / (r / 100)) * 1.2);
  },
};

// ---------------------------------------------------------------- c4: present value of an annuity due

export const pvDueTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-annuity-due', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES);
    const i = r / 100;
    const n = rng.int(3, 8);
    const a = rng.step(5000, 100000, 1000);
    const D = r4(discount(r, n));
    const ordinary = (a * (1 - D)) / i;
    const pv = roundSafe(ordinary * (1 + i), 0);
    if (pv === null) return null;
    const text = rng.pick([
      `${who} lets out a shop for the rent below, received at the beginning of every year. What is the rent worth today?`,
      `${rng.pick(FIRMS)} takes a machine on lease, paying the rent below at the start of each year. What is the present value of the lease payments?`,
      `Find the present value of ${rupees(a)} paid to ${who} at the beginning of each year on the terms below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(r, n)}.`, [table(['Payment at the start of each year', 'Rate', 'Term'], [[rupees(a), yearRate(r), years(n)]])]),
      conventions: [DUE, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Work out the ordinary-annuity value A × [1 − (1 + i)^−n] ÷ i.', 'The first payment is today, so every payment is one year nearer: multiply by (1 + i).'],
      working: [
        { title: 'Ordinary-annuity value', text: `${rupees(a)} × (1 − ${f4(D)}) ÷ ${dec(i)} = ${rupees(ordinary)} (to the nearest rupee)` },
        { title: 'One year nearer', text: `${rupees(a)} × (1 − ${f4(D)}) ÷ ${dec(i)} × ${dec(1 + i)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `The first payment is received today and each later one a year sooner than in an ordinary annuity, so the value is ${rupees(pv)}.`,
      answer: pv,
      errors: [
        err(ordinary, 'Treated the payments as made at the end of each year.', 'The first payment is made today and is not discounted at all.', true),
        err(a + ordinary, `Counted ${n + 1} payments: one today and ${n} more.`, `There are ${n} payments in all; the first of them is today.`),
        err(ordinary / (1 + i), 'Discounted every payment one extra year.', 'An annuity due is worth more than an ordinary annuity, not less.'),
        err(a * n, 'Added the payments without discounting them.', 'Payments after today are worth less today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, n] = rowNumbers(q);
    if (a === undefined || r === undefined || n === undefined) return false;
    const D = powerValue(q.prompt.text, r, -n);
    return shows(q, ((a * (1 - D)) / (r / 100)) * (1 + r / 100)) && closeTo(readNumber(answerText(q)), pvBySteps(a, r, n, true), (a / (r / 100)) * 1.2);
  },
};

// ---------------------------------------------------------------- c4: how much more an annuity due earns

export const dueGapTemplate: Template<McqQuestion> = {
  ...mcqMeta('fv-due-minus-ordinary', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES);
    const i = r / 100;
    const n = rng.int(4, 10);
    const a = rng.step(5000, 100000, 1000);
    const F = r4(growth(r, n));
    const gap = roundSafe(a * (F - 1), 0);
    if (gap === null) return null;
    const ordinary = (a * (F - 1)) / i;
    const text = rng.pick([
      `${who} plans to save ${rupees(a)} a year for ${years(n)} at ${yearRate(r)}. How much more will there be at the end of the term if each saving is made at the start of the year rather than at the end?`,
      `${rng.pick(FIRMS)} can pay ${rupees(a)} a year into a fund for ${years(n)}, either at the beginning or at the end of each year. The fund earns ${yearRate(r)}. By how much does paying at the beginning increase the fund at the end of the term?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`),
      conventions: [YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Future value of the annuity due = future value of the ordinary annuity × (1 + i).', 'So the difference is the ordinary value × i.'],
      working: [
        { title: 'Ordinary annuity', text: `${rupees(a)} × (${f4(F)} − 1) ÷ ${dec(i)} = ${rupees(ordinary)} (to the nearest rupee)` },
        { title: 'Difference', text: `Ordinary value × ${dec(i)} = ${rupees(a)} × (${f4(F)} − 1) = ${rupees(gap)} (to the nearest rupee)` },
      ],
      explanation: `Paying at the start gives every saving one more year of interest; in all that adds the ordinary value × i = ${rupees(gap)}.`,
      answer: gap,
      errors: [
        err(a, 'Thought an annuity due just has one more payment.', 'There are the same number of payments; each is made a year earlier and earns one more year’s interest.', true),
        err(a * i, 'Gave one year’s interest on a single payment.', 'Every payment, and the interest already on it, earns the extra year’s interest.'),
        err(a * n * i, 'Gave each payment one extra year’s interest on the payment alone.', 'The extra year’s interest is also earned on the interest each payment has built up.'),
        err(ordinary * (1 + i), 'Gave the whole value of the annuity due instead of the difference.', 'The question asks how much more there will be.'),
        err(a * F, 'Treated the annuity due as one extra payment at the start, grown to the end.', 'There is no extra payment; each payment is made a year earlier and earns one more year’s interest.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const n = Number(/for (\d+) years/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const F = powerValue(t, r, n);
    const exact = fvBySteps(a, r, n, true) - fvBySteps(a, r, n);
    return shows(q, a * (F - 1)) && closeTo(readNumber(answerText(q)), exact, a);
  },
};

// ---------------------------------------------------------------- c4: rent in advance, more often than yearly

export const pvDuePeriodicTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-annuity-due-periodic', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<Freq>([2, 4, 12]);
    const rates: Record<Freq, number[]> = { 1: RATES, 2: [6, 8, 10, 12, 14], 4: [4, 6, 8, 10, 12], 12: [6, 12] };
    const r = rng.pick(rates[m]);
    const ip = r / m;
    const y = m === 12 ? rng.int(1, 3) : rng.int(2, 5);
    const N = m * y;
    const a = m === 12 ? rng.step(5000, 50000, 500) : rng.step(10000, 200000, 5000);
    const D = r4(discount(ip, N));
    const ordinary = (a * (1 - D)) / (ip / 100);
    const pv = roundSafe(ordinary * (1 + ip / 100), 0);
    if (pv === null) return null;
    const every = EVERY[m];
    const text = rng.pick([
      `${rng.pick(FIRMS)} rents a warehouse, paying the rent below in advance at the start of every ${every}. What is the present value of the rent?`,
      `${who} leases out farmland and receives the rent below at the beginning of each ${every}. What single sum today is worth the same as the rent?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(ip, N)}.`, [table([`Rent at the start of each ${every}`, 'Rate', 'Term'], [[rupees(a), yearRate(r), years(y)]])]),
      conventions: [DUE, compoundedWithPayments(m), FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`Rate per ${every} = ${r}% ÷ ${m} = ${ip}%; number of payments = ${N}.`, 'Value as an ordinary annuity, then multiply by (1 + rate per period) because each payment is a period earlier.'],
      working: [
        { title: 'Rate per period and periods', text: `${ip}% for ${N} ${PLURAL[m]}` },
        { title: 'Ordinary-annuity value', text: `${rupees(a)} × (1 − ${f4(D)}) ÷ ${dec(ip / 100)} = ${rupees(ordinary)} (to the nearest rupee)` },
        { title: 'Paid in advance', text: `${rupees(a)} × (1 − ${f4(D)}) ÷ ${dec(ip / 100)} × ${dec(1 + ip / 100)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `Rent paid in advance is an annuity due: the ${N} payments are worth ${rupees(pv)} today.`,
      answer: pv,
      errors: [
        err(ordinary, `Treated the rent as paid at the end of each ${every}.`, 'Rent in advance is paid at the start of each period, so the first payment is not discounted.', true),
        err(((a * (1 - discount(r, N))) / (r / 100)) * (1 + r / 100), `Used the yearly rate for each ${every}.`, `Each ${every} is discounted at ${r}% ÷ ${m} = ${ip}%.`),
        err(((a * (1 - discount(ip, y))) / (ip / 100)) * (1 + ip / 100), `Did not multiply the years by ${m}.`, `There are ${N} payments in ${years(y)}.`),
        err(a * N, 'Added the payments without discounting them.', 'Later payments are worth less today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, y] = rowNumbers(q);
    const said = q.conventions.join(' ');
    const m = ([12, 4, 2] as Freq[]).find((x) => said.includes(`compounded ${ADVERB[x]}`));
    if (a === undefined || r === undefined || y === undefined || m === undefined) return false;
    const ip = r / m;
    const D = powerValue(q.prompt.text, ip, -(m * y));
    return shows(q, ((a * (1 - D)) / (ip / 100)) * (1 + ip / 100)) && closeTo(readNumber(answerText(q)), pvBySteps(a, ip, m * y, true), (a / (ip / 100)) * 1.2);
  },
};

// ---------------------------------------------------------------- c4: payment in advance equal to a cash price

export const duePaymentTemplate: Template<McqQuestion> = {
  ...mcqMeta('annuity-due-payment-from-price', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([6, 8, 9, 10, 12, 14]);
    const i = r / 100;
    const n = rng.int(3, 8);
    const price = rng.step(100000, 2000000, 10000);
    const D = r4(discount(r, n));
    const factor = ((1 - D) / i) * (1 + i);
    const pay = roundSafe(price / factor, 0);
    if (pay === null) return null;
    const ordinaryPay = (price * i) / (1 - D);
    const text = rng.pick([
      `A dealer offers ${who} a tractor for ${rupees(price)} in cash, or for ${n} equal yearly payments, the first made on delivery. At ${yearRate(r)}, what yearly payment makes the two offers equal?`,
      `${rng.pick(FIRMS)} can buy equipment for ${rupees(price)} cash or lease it for ${years(n)} with equal rents paid at the start of each year. At ${yearRate(r)}, what yearly rent has the same present value as the cash price?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(r, n)}.`),
      conventions: [DUE, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['The cash price is the present value of an annuity due.', 'Payment = price ÷ {[1 − (1 + i)^−n] ÷ i × (1 + i)}.'],
      working: [
        { title: 'Annuity-due factor', text: `(1 − ${f4(D)}) ÷ ${dec(i)} × ${dec(1 + i)} = ${roundTo(factor, 6)}` },
        { title: 'Payment', text: `${rupees(price)} ÷ ${roundTo(factor, 6)} = ${rupees(pay)} (to the nearest rupee)` },
      ],
      explanation: `Because the first payment is made at once, the payments form an annuity due; ${rupees(pay)} a year has a present value of ${rupees(price)}.`,
      answer: pay,
      errors: [
        err(ordinaryPay, 'Treated the payments as made at the end of each year.', 'The first payment is made at once, so the payments form an annuity due and each can be smaller.', true),
        err(price / n, 'Divided the price by the number of payments, ignoring interest.', 'Payments after the first are made later, so together they must cover interest as well.'),
        err(ordinaryPay * (1 + i), 'Grew the ordinary payment by a year instead of discounting it.', 'Paying a year earlier means each payment can be smaller, so divide by (1 + i).'),
        err((price * i) / (1 / D - 1), 'Used the future-value (sinking-fund) factor.', 'The cash price is paid today, so it equals the present value of the payments.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const price = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const n = Number(/for (\d+) (?:equal|years)/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const D = powerValue(t, r, -n);
    const shown = readNumber(answerText(q));
    // The shown payment, paid at the start of each year, has a present value equal to the price.
    const value = pvBySteps(shown, r, n, true);
    return shows(q, price / (((1 - D) / (r / 100)) * (1 + r / 100))) && Math.abs(value - price) <= price * 0.0006 + n * 2;
  },
};
