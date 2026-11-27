/**
 * Q06 ordinary-annuity templates: future value (c2) and present value (c3), including payments
 * more often than yearly, deferred annuities, loan instalments and balances. Every power the learner
 * needs is printed in the prompt to four decimals and the answer is worked from that printed value;
 * each verify also builds the value one period at a time and checks the answer is within the
 * rounding of the printed factor.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { discount, growth } from '@/engine/finance/annuity';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { fvBySteps, growBySteps, loanBalanceBySteps, pvBySteps } from './Q06.math';
import {
  ADVERB,
  EVERY,
  FACTORS_GIVEN,
  FACTOR_GIVEN,
  FIRMS,
  LENDERS,
  NEAREST_RUPEE,
  ORDINARY,
  PLURAL,
  ROUND_STEPS,
  RUPEES,
  YEARLY,
  YEARS,
  answerText,
  cellsOf,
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
/** '(1.08)^5 = 1.4693' */
const up = (r: number, n: number) => `${power(r, n)} = ${f4(growth(r, n))}`;
/** '(1.08)^-5 = 0.6806' */
const down = (r: number, n: number) => `${power(r, -n)} = ${f4(discount(r, n))}`;
/** Within the effect of a four-decimal factor (scaled by `size`) plus a rupee of rounding. */
const closeTo = (shown: number, exact: number, size: number) => Math.abs(shown - exact) <= size * 0.00006 + 1;

/** The payment interval named in a question's conventions. */
function freqIn(q: McqQuestion): Freq | null {
  const said = q.conventions.join(' ');
  for (const m of [12, 4, 2, 1] as Freq[]) if (said.includes(`compounded ${ADVERB[m]}`)) return m;
  return null;
}

/** Yearly rates that divide cleanly for each payment interval. */
const RATES: Record<Freq, number[]> = { 1: [5, 6, 8, 9, 10, 12], 2: [6, 8, 10, 12, 14], 4: [4, 6, 8, 10, 12], 12: [6, 12] };

// ---------------------------------------------------------------- c2: future value, yearly

export const fvOrdinaryTemplate: Template<McqQuestion> = {
  ...mcqMeta('fv-ordinary-annuity', 'c2', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES[1]);
    const i = r / 100;
    const n = rng.int(3, 7);
    const a = rng.step(5000, 100000, 1000);
    const F = r4(growth(r, n));
    const fv = roundSafe((a * (F - 1)) / i, 0);
    if (fv === null) return null;
    const text = rng.pick([
      `${who} deposits ${rupees(a)} at the end of every year with ${rng.pick(LENDERS)}, on the terms below. How much will be in the account just after the last deposit?`,
      `${rng.pick(FIRMS)} transfers ${rupees(a)} to an investment account at the end of each year, on the terms below. What will the account hold at the end of the term?`,
      `Find the future value of an annuity of ${rupees(a)} a year, paid by ${who} on the terms below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`, [table(['Payment at the end of each year', 'Rate', 'Term'], [[rupees(a), yearRate(r), years(n)]])]),
      conventions: [ORDINARY, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Future value of an ordinary annuity = A × [(1 + i)^n − 1] ÷ i, with i the rate for one period as a decimal.', 'The last payment earns no interest; the first earns interest for n − 1 years.'],
      working: [
        { title: 'Compound factor', text: up(r, n) },
        { title: 'Future value', text: `${rupees(a)} × (${f4(F)} − 1) ÷ ${dec(i)} = ${rupees(fv)} (to the nearest rupee)` },
      ],
      explanation: `Each payment grows for the years left after it is made; together the ${n} payments grow to ${rupees(fv)}.`,
      answer: fv,
      errors: [
        // Slips are worked from the printed figures and rounded once, as the answer is.
        err(((a * (F - 1)) / i) * (1 + i), 'Treated the payments as made at the start of each year.', 'The payments are made at the end of each year, so the last one earns no interest; only an annuity due grows one more year.', true),
        err(a * n, 'Added the payments and left out the interest.', 'Every payment except the last earns compound interest until the end of the term.'),
        err(a * F, 'Grew a single payment for the whole term.', `There are ${n} payments, not one.`),
        err(a * n * F, 'Gave every payment interest for the whole term.', 'A payment made at the end of year k earns interest only for the years after it.'),
        err((a * (1 - 1 / F)) / i, 'Worked out the present value instead.', 'The question asks what the payments will have grown to, not their value today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, n] = rowNumbers(q);
    if (a === undefined || r === undefined || n === undefined) return false;
    const F = powerValue(q.prompt.text, r, n);
    const exact = fvBySteps(a, r, n);
    return shows(q, (a * (F - 1)) / (r / 100)) && closeTo(readNumber(answerText(q)), exact, a / (r / 100));
  },
};

// ---------------------------------------------------------------- c3: present value, yearly

export const pvOrdinaryTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-ordinary-annuity', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES[1]);
    const i = r / 100;
    const n = rng.int(3, 8);
    const a = rng.step(5000, 100000, 1000);
    const D = r4(discount(r, n));
    const pv = roundSafe((a * (1 - D)) / i, 0);
    if (pv === null) return null;
    const text = rng.pick([
      `${who} will receive a pension of ${rupees(a)} at the end of every year, on the terms below. What is the pension worth today?`,
      `A buyer offers ${rng.pick(FIRMS)} ${rupees(a)} at the end of each year, on the terms below, for a plot of land. What is the offer worth in cash today?`,
      `Find the present value of an annuity of ${rupees(a)} a year receivable by ${who} on the terms below.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(r, n)}.`, [table(['Payment at the end of each year', 'Rate', 'Term'], [[rupees(a), yearRate(r), years(n)]])]),
      conventions: [ORDINARY, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Present value of an ordinary annuity = A × [1 − (1 + i)^−n] ÷ i.', 'Each payment is discounted from the end of its own year back to today.'],
      working: [
        { title: 'Discount factor', text: down(r, n) },
        { title: 'Present value', text: `${rupees(a)} × (1 − ${f4(D)}) ÷ ${dec(i)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `Discounting each of the ${n} payments to today and adding gives ${rupees(pv)}.`,
      answer: pv,
      errors: [
        err(((a * (1 - D)) / i) * (1 + i), 'Treated the payments as made at the start of each year.', 'The first payment is a year away, so every payment is discounted for at least one year.', true),
        err(a * n, 'Added the payments without discounting them.', 'A rupee received later is worth less today.'),
        err(a * n * D, `Discounted every payment for the full ${years(n)}.`, 'A payment at the end of year k is discounted for k years only.'),
        err((a * (1 / D - 1)) / i, 'Worked out the future value instead.', 'The question asks for the value today.'),
        err(a * D, 'Discounted only the last payment.', `There are ${n} payments to value.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, n] = rowNumbers(q);
    if (a === undefined || r === undefined || n === undefined) return false;
    const D = powerValue(q.prompt.text, r, -n);
    return shows(q, (a * (1 - D)) / (r / 100)) && closeTo(readNumber(answerText(q)), pvBySteps(a, r, n), a / (r / 100));
  },
};

// ---------------------------------------------------------------- c2: future value, payments more often than yearly

export const fvPeriodicTemplate: Template<McqQuestion> = {
  ...mcqMeta('fv-annuity-periodic', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<Freq>([2, 4, 12]);
    const r = rng.pick(RATES[m]);
    const ip = r / m;
    const y = m === 12 ? rng.int(1, 3) : rng.int(2, 6);
    const N = m * y;
    const a = m === 12 ? rng.step(1000, 20000, 500) : rng.step(2000, 50000, 1000);
    const F = r4(growth(ip, N));
    const fv = roundSafe((a * (F - 1)) / (ip / 100), 0);
    if (fv === null) return null;
    const every = EVERY[m];
    const text = rng.pick([
      `${who} saves ${rupees(a)} at the end of every ${every} in a deposit with ${rng.pick(LENDERS)}, on the terms below. How much will the deposit hold at the end of the term?`,
      `${rng.pick(FIRMS)} puts ${rupees(a)} into a fund at the end of each ${every}, on the terms below. Find the value of the fund at the end of the term.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(ip, N)}.`, [table([`Payment at the end of each ${every}`, 'Rate', 'Term'], [[rupees(a), yearRate(r), years(y)]])]),
      conventions: [ORDINARY, compoundedWithPayments(m), FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`Rate per ${every} = ${r}% ÷ ${m} = ${ip}%; number of payments = ${y} × ${m} = ${N}.`, 'Then use A × [(1 + i)^n − 1] ÷ i with the rate and the number of periods.'],
      working: [
        { title: 'Rate per period and periods', text: `${r}% ÷ ${m} = ${ip}% for ${N} ${PLURAL[m]}` },
        { title: 'Compound factor', text: up(ip, N) },
        { title: 'Future value', text: `${rupees(a)} × (${f4(F)} − 1) ÷ ${dec(ip / 100)} = ${rupees(fv)} (to the nearest rupee)` },
      ],
      explanation: `With ${ip}% added every ${every}, the ${N} payments grow to ${rupees(fv)}.`,
      answer: fv,
      errors: [
        err(a * m * (growth(r, y) - 1) / (r / 100), `Added each year’s ${PLURAL[m]} into one yearly payment.`, `Each payment starts earning interest from the ${every} after it is made, so the payments cannot be lumped at the year end.`, true),
        err((a * (growth(r, N) - 1)) / (r / 100), `Used the yearly rate for each ${every}.`, `Each ${every} earns ${r}% ÷ ${m} = ${ip}%.`),
        err((a * (growth(ip, y) - 1)) / (ip / 100), `Did not multiply the years by ${m}.`, `There is a payment every ${every}, so ${N} payments in ${years(y)}.`),
        err(((a * (F - 1)) / (ip / 100)) * (1 + ip / 100), `Treated the payments as made at the start of each ${every}.`, `The payments are made at the end of each ${every}, so the last earns no interest.`),
        err(a * N, 'Added the payments and left out the interest.', 'The payments earn compound interest.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, y] = rowNumbers(q);
    const m = freqIn(q);
    if (a === undefined || r === undefined || y === undefined || m === null) return false;
    const F = powerValue(q.prompt.text, r / m, m * y);
    return shows(q, (a * (F - 1)) / (r / m / 100)) && closeTo(readNumber(answerText(q)), fvBySteps(a, r / m, m * y), a / (r / m / 100));
  },
};

// ---------------------------------------------------------------- c2: interest earned by a series of deposits

export const interestEarnedTemplate: Template<McqQuestion> = {
  ...mcqMeta('annuity-interest-earned', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES[1]);
    const i = r / 100;
    const n = rng.int(4, 8);
    const a = rng.step(5000, 60000, 1000);
    const F = r4(growth(r, n));
    const fv = (a * (F - 1)) / i;
    const interest = roundSafe(fv - n * a, 0);
    if (interest === null) return null;
    const text = rng.pick([
      `${who} deposits ${rupees(a)} at the end of every year for ${years(n)} with ${rng.pick(LENDERS)}, at ${yearRate(r)}. How much of the final balance is interest?`,
      `${rng.pick(FIRMS)} sets aside ${rupees(a)} at the end of each year for ${years(n)} in an account paying ${yearRate(r)}. How much interest has the account earned by the end of the term?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`),
      conventions: [ORDINARY, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Find the balance at the end with the future-value formula.', `Interest = balance − the ${n} deposits.`],
      working: [
        { title: 'Balance at the end', text: `${rupees(a)} × (${f4(F)} − 1) ÷ ${dec(i)} = ${rupees(fv)} (to the nearest rupee)` },
        { title: 'Deposits', text: `${n} × ${rupees(a)} = ${rupees(n * a)}` },
        { title: 'Interest', text: `${rupees(fv)} − ${rupees(n * a)} = ${rupees(interest)}` },
      ],
      explanation: `The account ends with ${rupees(fv)}, of which ${rupees(n * a)} was deposited, so ${rupees(interest)} is interest.`,
      answer: interest,
      errors: [
        err(n * a * (F - 1), 'Gave every deposit interest for the whole term.', 'A deposit made at the end of year k earns interest only for the years after it.', true),
        err((a * i * n * (n - 1)) / 2, 'Worked out simple interest on each deposit.', 'The interest is compounded, so interest earns interest too.'),
        err(fv * (1 + i) - n * a, 'Treated the deposits as made at the start of each year.', 'The deposits are made at the end of each year, so the last one earns nothing.'),
        err(n * a * i * n, 'Worked out simple interest on all the deposits for the whole term.', 'The deposits are made one a year, and the interest is compounded.'),
        err(fv, 'Gave the final balance instead of the interest.', 'The balance includes the deposits themselves.'),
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
    const exact = fvBySteps(a, r, n) - n * a;
    return shows(q, (a * (F - 1)) / (r / 100) - n * a) && closeTo(readNumber(answerText(q)), exact, a / (r / 100));
  },
};

// ---------------------------------------------------------------- c3: present value, payments more often than yearly

export const pvPeriodicTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-annuity-periodic', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<Freq>([2, 4, 12]);
    const r = rng.pick(RATES[m]);
    const ip = r / m;
    const y = m === 12 ? rng.int(1, 3) : rng.int(2, 6);
    const N = m * y;
    const a = m === 12 ? rng.step(1000, 20000, 500) : rng.step(2000, 50000, 1000);
    const D = r4(discount(ip, N));
    const pv = roundSafe((a * (1 - D)) / (ip / 100), 0);
    if (pv === null) return null;
    const every = EVERY[m];
    const text = rng.pick([
      `${who} is to receive ${rupees(a)} at the end of every ${every}, on the terms below. What single sum today is worth the same?`,
      `${rng.pick(FIRMS)} will pay a supplier ${rupees(a)} at the end of each ${every}, on the terms below. What is the present value of these payments?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(ip, N)}.`, [table([`Payment at the end of each ${every}`, 'Rate', 'Term'], [[rupees(a), yearRate(r), years(y)]])]),
      conventions: [ORDINARY, compoundedWithPayments(m), FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`Rate per ${every} = ${r}% ÷ ${m} = ${ip}%; number of payments = ${y} × ${m} = ${N}.`, 'Then use A × [1 − (1 + i)^−n] ÷ i.'],
      working: [
        { title: 'Rate per period and periods', text: `${r}% ÷ ${m} = ${ip}% for ${N} ${PLURAL[m]}` },
        { title: 'Discount factor', text: down(ip, N) },
        { title: 'Present value', text: `${rupees(a)} × (1 − ${f4(D)}) ÷ ${dec(ip / 100)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `Discounting the ${N} payments at ${ip}% a ${every} gives ${rupees(pv)}.`,
      answer: pv,
      errors: [
        err((a * m * (1 - discount(r, y))) / (r / 100), `Added each year’s ${PLURAL[m]} into one payment at the year end.`, `The payments arrive every ${every}, earlier than the year end, so they are worth more today than one lump at the year end.`, true),
        err((a * (1 - discount(r, N))) / (r / 100), `Used the yearly rate for each ${every}.`, `Each ${every} is discounted at ${r}% ÷ ${m} = ${ip}%.`),
        err((a * (1 - discount(ip, y))) / (ip / 100), `Did not multiply the years by ${m}.`, `There are ${N} payments in ${years(y)}.`),
        err(((a * (1 - D)) / (ip / 100)) * (1 + ip / 100), `Treated the payments as made at the start of each ${every}.`, 'The first payment is one period away.'),
        err(a * N, 'Added the payments without discounting them.', 'Later payments are worth less today.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, y] = rowNumbers(q);
    const m = freqIn(q);
    if (a === undefined || r === undefined || y === undefined || m === null) return false;
    const D = powerValue(q.prompt.text, r / m, -(m * y));
    return shows(q, (a * (1 - D)) / (r / m / 100)) && closeTo(readNumber(answerText(q)), pvBySteps(a, r / m, m * y), a / (r / m / 100));
  },
};

// ---------------------------------------------------------------- c3: yearly instalment that repays a loan

export const instalmentTemplate: Template<McqQuestion> = {
  ...mcqMeta('loan-instalment-from-pv', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([6, 8, 9, 10, 12, 14]);
    const i = r / 100;
    const n = rng.int(3, 8);
    const loan = rng.step(100000, 2000000, 10000);
    const D = r4(discount(r, n));
    const inst = roundSafe((loan * i) / (1 - D), 0);
    if (inst === null) return null;
    const text = rng.pick([
      `${who} borrows ${rupees(loan)} from ${rng.pick(LENDERS)}, to be repaid by equal instalments at the end of each year, on the terms below. What is each instalment?`,
      `${rng.pick(FIRMS)} buys equipment worth ${rupees(loan)} on credit, paying equal amounts at the end of each year on the terms below. Find the yearly payment.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(r, n)}.`, [table(['Loan', 'Rate', 'Number of yearly instalments'], [[rupees(loan), yearRate(r), String(n)]])]),
      conventions: [ORDINARY, YEARLY, 'Interest is charged on the balance outstanding.', FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['The loan is the present value of the instalments.', 'Instalment = loan × i ÷ [1 − (1 + i)^−n].'],
      working: [
        { title: 'Annuity factor', text: `(1 − ${f4(D)}) ÷ ${dec(i)} = ${f4((1 - D) / i)}` },
        { title: 'Instalment', text: `${rupees(loan)} × ${dec(i)} ÷ (1 − ${f4(D)}) = ${rupees(inst)} (to the nearest rupee)` },
      ],
      explanation: `The instalments, discounted at ${r}%, must add up to the loan of ${rupees(loan)}, which gives ${rupees(inst)} a year.`,
      answer: inst,
      errors: [
        err(loan / n, 'Divided the loan by the number of instalments, ignoring interest.', 'Each instalment also pays interest on the balance still owed.', true),
        err((loan * (1 + n * i)) / n, 'Charged simple interest on the whole loan for the whole term.', 'Interest is charged only on the balance still owed, which falls as instalments are paid.'),
        err((loan * i) / (1 / D - 1), 'Used the future-value (sinking-fund) factor.', 'The loan is received today, so it equals the present value of the instalments.'),
        err((loan * i) / (1 - D) / (1 + i), 'Treated the instalments as paid at the start of each year.', 'The instalments are paid at the end of each year.'),
        err(loan / D / n, 'Grew the loan to the end of the term and divided by the number of instalments.', 'Instalments paid earlier reduce the balance and so the interest.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, n] = rowNumbers(q);
    if (loan === undefined || r === undefined || n === undefined) return false;
    const D = powerValue(q.prompt.text, r, -n);
    const shown = readNumber(answerText(q));
    // The shown instalment, paid n times, clears the loan to within the rounding of the factor.
    const left = loanBalanceBySteps(loan, r, shown, n);
    return shows(q, (loan * (r / 100)) / (1 - D)) && Math.abs(left) <= loan * 0.0006 + n * 2;
  },
};

// ---------------------------------------------------------------- c3: deferred annuity

export const deferredAnnuityTemplate: Template<McqQuestion> = {
  ...mcqMeta('pv-deferred-annuity', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([6, 8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(3, 6);
    const d = rng.int(2, 4);
    const a = rng.step(10000, 100000, 1000);
    const Dn = r4(discount(r, n));
    const Dd = r4(discount(r, d));
    // Each step is rounded to the rupee, so a step that sits on a half is not used.
    const atD = roundSafe((a * (1 - Dn)) / i, 0);
    if (atD === null) return null;
    const pv = roundSafe(atD * Dd, 0);
    if (pv === null) return null;
    const text = rng.pick([
      `${who} buys a plan that pays ${rupees(a)} a year for ${years(n)}, the first payment at the end of year ${d + 1}. What is the plan worth today?`,
      `${rng.pick(FIRMS)} will receive royalties of ${rupees(a)} a year for ${years(n)}, the first at the end of year ${d + 1}. Find their present value.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${n === d ? down(r, n) : `${down(r, n)} and ${down(r, d)}`}.`, [
        table(['Yearly payment', 'Rate', 'Number of payments', 'First payment'], [[rupees(a), yearRate(r), String(n), `End of year ${d + 1}`]]),
      ]),
      conventions: [YEARLY, 'Payments are made once a year, at the end of the year.', FACTORS_GIVEN, ROUND_STEPS],
      hints: [`Value the ${n} payments as an ordinary annuity: that value sits one year before the first payment, at the end of year ${d}.`, `Then discount it for ${years(d)}.`],
      working: [
        { title: `Value at the end of year ${d}`, text: `${rupees(a)} × (1 − ${f4(Dn)}) ÷ ${dec(i)} = ${rupees(atD)} (to the nearest rupee)` },
        { title: 'Value today', text: `${rupees(atD)} × ${f4(Dd)} = ${rupees(pv)} (to the nearest rupee)` },
      ],
      explanation: `An ordinary annuity is valued one period before its first payment, so the ${n} payments are worth ${rupees(atD)} at the end of year ${d}, and ${rupees(pv)} today.`,
      answer: pv,
      errors: [
        err(atD, 'Did not discount for the years before the payments start.', `The annuity formula gives the value at the end of year ${d}, which must be brought back to today.`, true),
        // Each slip is worked as a learner would, from the rounded figures of the working.
        err(pv / (1 + i), `Discounted for ${years(d + 1)}.`, `The ordinary annuity value already sits one year before the first payment, at the end of year ${d}.`),
        err(atD / growth(r, d - 1), `Discounted for ${years(d - 1)} only.`, `The first payment is at the end of year ${d + 1}, so the annuity value is at the end of year ${d}.`),
        err(a * n * Dd, 'Discounted the plain total of the payments.', 'Each payment must be discounted for its own date.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, r, n] = rowNumbers(q);
    const first = readNumber(cellsOf(q)[3]);
    if (a === undefined || r === undefined || n === undefined) return false;
    const d = first - 1;
    let exact = 0;
    for (let t = first; t < first + n; t++) exact += a * discount(r, t);
    const Dn = powerValue(q.prompt.text, r, -n);
    const Dd = powerValue(q.prompt.text, r, -d);
    return shows(q, roundTo((a * (1 - Dn)) / (r / 100), 0) * Dd) && closeTo(readNumber(answerText(q)), exact, (a / (r / 100)) * 2);
  },
};

// ---------------------------------------------------------------- c3: balance of a loan after some instalments

export const loanBalanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('loan-balance-after-instalments', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(5, 10);
    const k = rng.int(2, n - 2);
    const left = n - k;
    const loan = rng.step(200000, 2000000, 50000);
    const inst = roundTo((loan * i) / (1 - discount(r, n)), 0);
    const D = r4(discount(r, left));
    const balance = roundSafe((inst * (1 - D)) / i, 0);
    if (balance === null) return null;
    const text = rng.pick([
      `${who} took a loan of ${rupees(loan)} repayable by ${n} equal yearly instalments of ${rupees(inst)}, each at the end of a year. Just after paying the ${k === 2 ? 'second' : k === 3 ? 'third' : `${k}th`} instalment, ${who} wants to repay the rest at once. How much is still owed?`,
      `${rng.pick(FIRMS)} borrowed ${rupees(loan)} to be repaid by ${n} equal yearly instalments of ${rupees(inst)}, each at the end of a year. So far ${k} instalments have been paid, the last one just now. What is the balance of the loan now?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${down(r, left)}.`, [
        table(['Loan', 'Rate', 'Yearly instalment', 'Instalments in all', 'Instalments paid'], [[rupees(loan), yearRate(r), rupees(inst), String(n), String(k)]]),
      ]),
      conventions: [ORDINARY, YEARLY, 'The balance owed is the present value, at the loan rate, of the instalments still to be paid.', FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`${n} − ${k} = ${left} instalments are still to be paid.`, 'Discount those remaining instalments to today at the loan rate.'],
      working: [
        { title: 'Instalments left', text: `${n} − ${k} = ${left}` },
        { title: 'Present value of the rest', text: `${rupees(inst)} × (1 − ${f4(D)}) ÷ ${dec(i)} = ${rupees(balance)} (to the nearest rupee)` },
      ],
      explanation: `The ${left} instalments still to come are worth ${rupees(balance)} today, and that is what is owed.`,
      answer: balance,
      errors: [
        err(loan - k * inst, 'Took the instalments paid off the loan without allowing for interest.', 'Part of each instalment paid interest, so less than the full instalment reduced the loan.', true),
        err(left * inst, 'Added the remaining instalments without discounting them.', 'Paying now avoids the interest included in later instalments.'),
        err((loan * left) / n, 'Took the same share of the loan as the share of instalments left.', 'Early instalments are mostly interest, so the loan falls slowly at first.'),
        // When as many instalments are paid as are left, the printed factor is the one a learner uses.
        err(loan - (inst * (1 - (k === left ? D : discount(r, k)))) / i, 'Took the present value of the instalments paid off the loan.', 'The instalments were paid over time; the balance today is the value of those still to come.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, inst, n, k] = rowNumbers(q);
    if (loan === undefined || r === undefined || inst === undefined || n === undefined || k === undefined) return false;
    const D = powerValue(q.prompt.text, r, -(n - k));
    const stepped = loanBalanceBySteps(loan, r, inst, k);
    return shows(q, (inst * (1 - D)) / (r / 100)) && Math.abs(readNumber(answerText(q)) - stepped) <= loan * 0.0003 + 20;
  },
};

// ---------------------------------------------------------------- c2: number of payments, by logarithms

export const yearsByLogTemplate: Template<McqQuestion> = {
  ...mcqMeta('annuity-years-by-log', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(4, 10);
    const a = rng.step(10000, 100000, 5000);
    const target = roundTo((a * (growth(r, n) - 1)) / i, 0);
    const x = 1 + (target * i) / a;
    // The growth factor is printed to four decimals (a seed that sits on a half is not used), and the
    // printed logarithm is that of the printed number.
    const xShown = roundSafe(x, 4, 0.05);
    if (xShown === null) return null;
    const logX = r4(Math.log10(xShown));
    const logB = r4(Math.log10(1 + i));
    const years1 = roundSafe(logX / logB, 1, 0.1);
    if (years1 === null) return null;
    const text = rng.pick([
      `${who} deposits ${rupees(a)} at the end of every year at ${yearRate(r)}. After how many years will the balance, just after a deposit, be ${rupees(target)}?`,
      `${rng.pick(FIRMS)} puts ${rupees(a)} into a fund at the end of each year at ${yearRate(r)}. How long will the fund take to reach ${rupees(target)}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take log ${f4(x)} = ${f4(logX)} and log ${dec(1 + i)} = ${f4(logB)}.`),
      conventions: [ORDINARY, YEARLY, 'Logarithms are to base 10.', 'Give the time correct to one decimal place.'],
      hints: ['Put the target into A × [(1 + i)^n − 1] ÷ i and solve for (1 + i)^n.', `(1 + i)^n = 1 + target × i ÷ A, so n = log (1 + target × i ÷ A) ÷ log (1 + i).`],
      working: [
        { title: 'Solve for the growth factor', text: `(${dec(1 + i)})^n = 1 + ${rupees(target)} × ${dec(i)} ÷ ${rupees(a)} = ${f4(x)}` },
        { title: 'Take logarithms', text: `n = ${f4(logX)} ÷ ${f4(logB)} = ${years1.toFixed(1)}` },
      ],
      explanation: `The balance reaches ${rupees(target)} with the ${n}th deposit, after ${years1.toFixed(1)} years.`,
      answer: years1,
      errors: [
        err(target / a, 'Divided the target by the deposit, ignoring interest.', 'Interest makes the balance grow faster than the deposits alone.', true),
        // Logarithm slips use four-figure logarithms and the printed log (1 + i), as a learner would.
        err(r4(Math.log10(1 + (target * i) / (a * (1 + i)))) / logB, 'Treated the deposits as made at the start of each year.', 'The deposits are made at the end of each year.'),
        err(r4(Math.log10(target / a)) / logB, 'Took the logarithm of target ÷ deposit.', 'The equation to solve is (1 + i)^n = 1 + target × i ÷ A.'),
        err(n - 1, 'Took a year off because the last deposit earns no interest.', 'The balance is measured just after the last deposit, which counts as a year’s deposit.'),
        err(n + 1, 'Added a year for the first deposit.', 'The first deposit is made at the end of year 1.'),
      ],
      format: YEARS,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const amounts = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const [a, target] = amounts;
    if (a === undefined || target === undefined) return false;
    // Count deposits one year at a time until the balance reaches the target.
    let balance = 0;
    let years1 = 0;
    while (balance < target - 0.5 && years1 < 50) {
      balance = balance * (1 + r / 100) + a;
      years1 += 1;
    }
    return shows(q, years1) && Math.abs(balance - target) <= 1;
  },
};

// ---------------------------------------------------------------- c2: deposits, then left to grow

export const fvThenGrowTemplate: Template<McqQuestion> = {
  ...mcqMeta('fv-annuity-then-grow', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RATES[1]);
    const i = r / 100;
    const n = rng.int(3, 6);
    const k = rng.int(2, 5);
    const a = rng.step(10000, 100000, 1000);
    const Fn = r4(growth(r, n));
    const Fk = r4(growth(r, k));
    // Each step is rounded to the rupee, so a step that sits on a half is not used.
    const atN = roundSafe((a * (Fn - 1)) / i, 0);
    if (atN === null) return null;
    const final = roundSafe(atN * Fk, 0);
    if (final === null) return null;
    const text = rng.pick([
      `${who} deposits ${rupees(a)} at the end of each year for ${years(n)} at ${yearRate(r)}. No more deposits are made, and the balance is left for another ${years(k)} at the same rate. What is the final balance?`,
      `${rng.pick(FIRMS)} puts ${rupees(a)} into a reserve at the end of each year for ${years(n)}, then stops and leaves the reserve to grow for a further ${years(k)} at the same ${yearRate(r)}. Find the reserve at the end.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${n === k ? up(r, n) : `${up(r, n)} and ${up(r, k)}`}.`),
      conventions: [ORDINARY, YEARLY, FACTORS_GIVEN, ROUND_STEPS],
      hints: ['First find the balance just after the last deposit.', `Then grow that balance as a single sum for ${years(k)}.`],
      working: [
        { title: 'Balance after the deposits', text: `${rupees(a)} × (${f4(Fn)} − 1) ÷ ${dec(i)} = ${rupees(atN)} (to the nearest rupee)` },
        { title: 'Growth as a single sum', text: `${rupees(atN)} × ${f4(Fk)} = ${rupees(final)} (to the nearest rupee)` },
      ],
      explanation: `The deposits build ${rupees(atN)}, which then grows for ${years(k)} to ${rupees(final)}.`,
      answer: final,
      errors: [
        err(atN, 'Stopped at the balance just after the last deposit.', `The balance is left for another ${years(k)} and keeps earning interest.`, true),
        // (1 + i)^(n + k) as a learner finds it: the two printed factors multiplied.
        err((a * (Fn * Fk - 1)) / i, `Treated it as ${n + k} years of deposits.`, `Deposits are made for ${years(n)} only.`),
        err(atN * (1 + k * i), 'Grew the balance at simple interest in the later years.', 'Interest is compounded throughout.'),
        err(a * n * Fk, 'Left out the interest earned while the deposits were being made.', 'The deposits earn compound interest from the year after each is made.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const spans = [...t.matchAll(/(\d+) years?/g)].map((m) => Number(m[1]));
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const [n, k] = spans;
    if (n === undefined || k === undefined) return false;
    const Fn = powerValue(t, r, n);
    const Fk = powerValue(t, r, k);
    const exact = growBySteps(fvBySteps(a, r, n), r, k);
    return shows(q, roundTo((a * (Fn - 1)) / (r / 100), 0) * Fk) && closeTo(readNumber(answerText(q)), exact, (a / (r / 100)) * 3);
  },
};
