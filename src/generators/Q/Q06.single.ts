/**
 * Q06 single-sum templates (c6): the present value of a sum due later, the discount factor, more
 * frequent compounding and two sums due at different dates. Each verify discounts one period at a
 * time instead of dividing by the printed power.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { discount, growth } from '@/engine/finance/annuity';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { discountBySteps } from './Q06.math';
import {
  ADVERB,
  FACTOR,
  FACTORS_GIVEN,
  FACTOR_GIVEN,
  FIRMS,
  NEAREST_RUPEE,
  PLURAL,
  RUPEES,
  YEARLY,
  answerText,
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
const closeTo = (shown: number, exact: number, size: number) => Math.abs(shown - exact) <= size * 0.00006 + 1;

// ---------------------------------------------------------------- c6: present value of a single sum

export const pvSingleTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-single-sum', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(2, 8);
    const fv = rng.step(50000, 2000000, 10000);
    const F = r4(growth(r, n));
    const pv = roundSafe(fv / F, 0);
    if (pv === null) return null;
    const text = rng.pick([
      `${who} will receive the sum below at the end of the stated time. What is it worth today?`,
      `${rng.pick(FIRMS)} expects to be paid the sum below at the end of the stated time. What is its present value?`,
      `How much must ${who} invest today to have the sum below at the end of the stated time?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`, [table(['Sum due', 'Rate', 'Due after'], [[rupees(fv), yearRate(r), years(n)]])]),
      conventions: [YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Present value = sum due ÷ (1 + i)^n.', 'It is the compound-interest amount formula worked backwards.'],
      working: [
        { title: 'Compound factor', text: up(r, n) },
        { title: 'Present value', text: `${rupees(fv)} ÷ ${f4(F)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `${rupees(pv)} invested today at ${r}% compounded annually grows to ${rupees(fv)} in ${years(n)}, so that is its present value.`,
      answer: pv,
      errors: [
        err(fv / (1 + n * i), 'Discounted at simple interest.', 'The rate is compounded, so divide by (1 + i)^n, not by (1 + n × i).', true),
        err(fv * (1 - n * i), `Took ${n} years’ interest on the sum off the sum.`, 'Interest is earned on the present value, not on the sum due.'),
        err(fv * F, 'Grew the sum instead of discounting it.', 'A sum due later is worth less today, not more.'),
        err(fv / growth(r, n - 1), `Discounted for ${years(n - 1)}.`, `The sum is due after ${years(n)}.`),
        err(fv - fv / F, 'Gave the discount instead of the present value.', 'The question asks what the sum is worth today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [fv, r, n] = rowNumbers(q);
    if (fv === undefined || r === undefined || n === undefined) return false;
    const F = powerValue(q.prompt.text, r, n);
    return shows(q, fv / F) && closeTo(readNumber(answerText(q)), discountBySteps(fv, r, n), fv);
  },
};

// ---------------------------------------------------------------- c6: the discount factor itself

export const discountFactorTemplate: Template<McqQuestion> = {
  ...mcqMeta('discount-factor', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([6, 8, 9, 10, 12, 14, 15]);
    const i = r / 100;
    const n = rng.int(2, 7);
    const v = roundSafe(discount(r, n), 4, 0.05);
    if (v === null) return null;
    const text = rng.pick([
      `${who} is building a table of present values of ₹ 1. What is the present value of ₹ 1 due at the end of ${years(n)} at ${yearRate(r)}?`,
      `For a project report, ${who} needs the discount factor for ${years(n)} at ${yearRate(r)}. What is it?`,
      `What is the present value factor of ₹ 1 receivable at the end of year ${n}, when money earns ${yearRate(r)}? It is needed by ${who} for a loan offer.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [YEARLY, 'Give the factor correct to four decimal places.'],
      hints: ['Discount factor = 1 ÷ (1 + i)^n.', `Divide 1 by ${dec(1 + i)}, ${n} times over.`],
      working: [
        { title: 'Compound factor', text: `${power(r, n)} = ${roundTo(growth(r, n), 6)}` },
        { title: 'Discount factor', text: `1 ÷ ${roundTo(growth(r, n), 6)} = ${f4(v)}` },
      ],
      explanation: `₹ 1 due in ${years(n)} is worth ₹ ${f4(v)} today at ${r}% compounded annually.`,
      answer: v,
      errors: [
        err((1 - i) ** n, `Multiplied by (1 − ${dec(i)}) for each year.`, `Discounting divides by (1 + ${dec(i)}) each year; taking ${r}% off each year takes off too much.`, true),
        err(1 / (1 + n * i), 'Discounted at simple interest.', 'The rate is compounded, so the divisor is (1 + i)^n.'),
        err(growth(r, n), 'Gave the compound factor instead of the discount factor.', 'A rupee due later is worth less than ₹ 1 today, so the factor is below 1.'),
        err(discount(r, n - 1), `Discounted for ${years(n - 1)}.`, `The rupee is due at the end of year ${n}.`),
        err(1 - n * i, `Took ${n} × ${r}% off ₹ 1.`, 'That is simple discount; the rate is compounded.'),
      ],
      format: FACTOR,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const n = Number(/(\d+) years?|end of year (\d+)/.exec(t)?.slice(1).find((x) => x !== undefined));
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    return shows(q, discountBySteps(1, r, n));
  },
};

// ---------------------------------------------------------------- c6: present value with more frequent compounding

export const pvSinglePeriodicTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-single-sum-periodic', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<Freq>([2, 4]);
    const r = rng.pick(m === 2 ? [6, 8, 10, 12, 14] : [4, 8, 10, 12]);
    const ip = r / m;
    const y = rng.int(2, 6);
    const N = m * y;
    const fv = rng.step(50000, 2000000, 10000);
    const F = r4(growth(ip, N));
    const pv = roundSafe(fv / F, 0);
    if (pv === null) return null;
    const text = rng.pick([
      `${who} needs the sum below at the end of the stated time and can invest now at the rate below, compounded ${ADVERB[m]}. How much must be invested now?`,
      `${rng.pick(FIRMS)} is owed the sum below, due at the end of the stated time. Money earns the rate below, compounded ${ADVERB[m]}. What is the debt worth today?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(ip, N)}.`, [table(['Sum due', 'Rate', 'Due after'], [[rupees(fv), yearRate(r), years(y)]])]),
      conventions: [`Interest is compounded ${ADVERB[m]}.`, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`Rate per period = ${r}% ÷ ${m} = ${ip}%; number of periods = ${y} × ${m} = ${N}.`, 'Present value = sum due ÷ (1 + rate per period)^periods.'],
      working: [
        { title: 'Rate per period and periods', text: `${ip}% for ${N} ${PLURAL[m]}` },
        { title: 'Present value', text: `${rupees(fv)} ÷ ${f4(F)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `Discounting at ${ip}% for each of ${N} ${PLURAL[m]} gives ${rupees(pv)}.`,
      answer: pv,
      errors: [
        err(fv / growth(r, y), 'Discounted once a year.', `Interest is compounded ${ADVERB[m]}, so there are ${N} periods at ${ip}%.`, true),
        err(fv / growth(ip, y), `Did not multiply the years by ${m}.`, `There are ${N} ${PLURAL[m]} in ${years(y)}.`),
        err(fv / growth(r, N), `Did not divide the yearly rate by ${m}.`, `Each period earns ${r}% ÷ ${m} = ${ip}%.`),
        err(fv / (1 + (r * y) / 100), 'Discounted at simple interest.', 'The interest is compounded.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [fv, r, y] = rowNumbers(q);
    const said = q.conventions.join(' ');
    const m = ([4, 2] as Freq[]).find((x) => said.includes(`compounded ${ADVERB[x]}`));
    if (fv === undefined || r === undefined || y === undefined || m === undefined) return false;
    const F = powerValue(q.prompt.text, r / m, m * y);
    return shows(q, fv / F) && closeTo(readNumber(answerText(q)), discountBySteps(fv, r / m, m * y), fv);
  },
};

// ---------------------------------------------------------------- c6: two sums due at different dates

export const pvTwoSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-two-future-sums', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const i = r / 100;
    const n1 = rng.int(2, 4);
    const n2 = n1 + rng.int(2, 4);
    const x = rng.step(50000, 1000000, 10000);
    const y = rng.step(50000, 1000000, 10000);
    const F1 = r4(growth(r, n1));
    const F2 = r4(growth(r, n2));
    const p1 = roundSafe(x / F1, 0);
    const p2 = roundSafe(y / F2, 0);
    if (p1 === null || p2 === null) return null;
    const pv = p1 + p2;
    const text = rng.pick([
      `${who} wants ${rupees(x)} at the end of ${years(n1)} for a course fee and ${rupees(y)} at the end of ${years(n2)} for a wedding. Money earns ${yearRate(r)}, compounded annually. What single sum invested today will provide both?`,
      `${rng.pick(FIRMS)} must pay ${rupees(x)} at the end of ${years(n1)} and ${rupees(y)} at the end of ${years(n2)}. At ${yearRate(r)}, compounded annually, what sum set aside today will meet both payments?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n1)} and ${up(r, n2)}.`),
      conventions: [YEARLY, 'Both times are counted from today.', FACTORS_GIVEN, 'Round each present value to the nearest rupee before adding them.'],
      hints: ['Discount each sum separately from its own date.', 'Then add the two present values.'],
      working: [
        { title: 'First sum', text: `${rupees(x)} ÷ ${f4(F1)} = ${rupees(p1)} (to the nearest rupee)` },
        { title: 'Second sum', text: `${rupees(y)} ÷ ${f4(F2)} = ${rupees(p2)} (to the nearest rupee)` },
        { title: 'Sum today', text: `${rupees(p1)} + ${rupees(p2)} = ${rupees(pv)}` },
      ],
      explanation: `Each payment is discounted from its own date; together they need ${rupees(pv)} today.`,
      answer: pv,
      errors: [
        err((x + y) / F2, `Discounted both sums for ${years(n2)}.`, `The first sum is needed after ${years(n1)}, so it is discounted for ${years(n1)} only.`, true),
        err((x + y) / F1, `Discounted both sums for ${years(n1)}.`, `The second sum is needed after ${years(n2)}.`),
        // Slips follow the stated rounding: each present value to the nearest rupee, then added.
        err(p1 + roundTo(y / (F1 * F2), 0), `Discounted the second sum for ${n1} + ${n2} years.`, 'Both times are counted from today.'),
        err(roundTo(x / (1 + n1 * i), 0) + roundTo(y / (1 + n2 * i), 0), 'Discounted at simple interest.', 'The rate is compounded annually.'),
        err(x + y, 'Added the sums without discounting them.', 'Money invested today earns interest until each sum is paid.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const sums = [...t.matchAll(/₹ ([\d,]+) at the end of (\d+) years?/g)].map((m) => ({ amount: Number((m[1] ?? '').replace(/,/g, '')), n: Number(m[2]) }));
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    if (sums.length !== 2) return false;
    const [a, b] = sums as [{ amount: number; n: number }, { amount: number; n: number }];
    const exact = discountBySteps(a.amount, r, a.n) + discountBySteps(b.amount, r, b.n);
    return shows(q, roundTo(a.amount / powerValue(t, r, a.n), 0) + roundTo(b.amount / powerValue(t, r, b.n), 0)) && closeTo(readNumber(answerText(q)), exact, a.amount + b.amount);
  },
};
