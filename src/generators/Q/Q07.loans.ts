/**
 * Q07 loan templates: the equated instalment on a reducing balance (c3) and what is inside each
 * instalment (c4). Every verify runs the loan one month at a time, charging interest on the balance.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { growth } from '@/engine/finance/annuity';
import { isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { loanBalanceBySteps } from './Q06.math';
import {
  FACTOR_GIVEN,
  FINAL_ROUND,
  FIRMS,
  MONTH_END,
  NEAREST_RUPEE,
  ON_BALANCE,
  ROUND_EMI,
  RUPEES,
  YEARLY,
  YEARS,
  YEARS_1DP,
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
  type McqBody,
} from './Q07.shared';
import type { Rng } from '../rng';

const YEAR_RATES = [6, 9, 12, 15, 18];
const TERMS = [24, 36, 48, 60];
const GOODS = ['a car', 'a delivery van', 'a tractor', 'a two-wheeler fleet', 'a set of shop fittings'];

const months = (n: number) => `${n} months`;
const emiOf = (loan: number, r: number, F: number) => (loan * (r / 1200)) / (1 - 1 / F);
const exactEmi = (loan: number, r: number, n: number) => emiOf(loan, r, growth(r / 12, n));
const flatEmi = (loan: number, r: number, n: number) => (loan + (loan * r * n) / 1200) / n;

const loanTable = (loan: number, r: number, n: number, emi?: number) =>
  emi === undefined
    ? table(['Loan', 'Rate', 'Term'], [[rupees(loan), yearRate(r), months(n)]])
    : table(['Loan', 'Rate', 'Term', 'Equal monthly instalment'], [[rupees(loan), yearRate(r), months(n), rupees(emi)]]);

function givenLoan(rng: Rng): { loan: number; r: number; n: number; emi: number } {
  const loan = rng.step(100000, 2000000, 10000);
  const r = rng.pick(YEAR_RATES);
  const n = rng.pick(TERMS);
  return { loan, r, n, emi: Math.round(exactEmi(loan, r, n)) };
}

/** Interest in month k of a loan, running the balance month by month. */
const interestInMonth = (loan: number, r: number, emi: number, k: number) => (loanBalanceBySteps(loan, r / 12, emi, k - 1) * r) / 1200;

const SCHEDULE = [MONTH_END, ON_BALANCE];

// ---------------------------------------------------------------- c3: the instalment

export const emiMonthlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('emi-monthly-after-down-payment', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const good = rng.pick(GOODS);
    const price = rng.step(300000, 2000000, 10000);
    const down = roundTo(price * rng.pick([0.1, 0.15, 0.2, 0.25]), -3);
    const loan = price - down;
    const r = rng.pick(YEAR_RATES);
    const n = rng.pick([12, 18, ...TERMS]);
    const ip = r / 12;
    const F = r4(growth(ip, n));
    const exact = emiOf(loan, r, F);
    const emi = roundSafe(exact, 0);
    if (emi === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${who} buys ${good} for ${rupees(price)}, paying ${rupees(down)} down and taking a bank loan for the rest at ${yearRate(r)}, to be cleared in ${n} equal monthly instalments. What is each instalment? Take ${power(ip, n)} = ${f4(F)}.`),
      conventions: [...SCHEDULE, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`The loan is ${rupees(price)} − ${rupees(down)}, and the rate per month is ${r}% ÷ 12 = ${ip}%.`, 'Instalment = L × i ÷ [1 − (1 + i)^−n].'],
      working: [
        { title: 'Loan', text: `${rupees(price)} − ${rupees(down)} = ${rupees(loan)}` },
        { title: 'Rate per month', text: `${r}% ÷ 12 = ${ip}%` },
        { title: 'Instalment', text: `${rupees(loan)} × ${roundTo(ip / 100, 6)} ÷ (1 − 1 ÷ ${f4(F)}) = ${rupees(emi)} (to the nearest rupee)` },
      ],
      explanation: `Interest is charged on the reducing balance, so ${n} instalments of ${rupees(emi)} clear the loan of ${rupees(loan)}.`,
      answer: emi,
      errors: [
        err(flatEmi(loan, r, n), 'Charged interest on the original loan for the whole term.', 'The balance falls with every instalment, and interest is charged only on the balance outstanding.', true),
        err(loan / n, 'Divided the loan by the number of instalments.', 'That repays the loan but leaves out the interest.'),
        err(emiOf(price, r, F), 'Worked on the full price.', `The loan is the price less the ${rupees(down)} paid down.`),
        err(exact / (1 + ip / 100), 'Treated the first instalment as paid on the day of the loan.', 'The first instalment is paid one month after the loan.'),
        err((loan * (r / 100)) / (1 - (1 + r / 100) ** -n), 'Used the yearly rate for each month.', `The rate per month is ${ip}%.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [price, down] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    const n = readNumber(/in (\d+) equal/.exec(t)?.[1]);
    if (price === undefined || down === undefined) return false;
    const loan = price - down;
    const shown = readNumber(answerText(q));
    return shows(q, emiOf(loan, r, powerValue(t, r / 12, n))) && Math.abs(loanBalanceBySteps(loan, r / 12, shown, n)) <= loan * 0.002 + n * 2;
  },
};

export const emiTotalInterestTemplate: Template<McqQuestion> = {
  ...mcqMeta('emi-total-interest', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const loan = rng.step(100000, 2000000, 10000);
    const r = rng.pick(YEAR_RATES);
    const n = rng.pick(TERMS);
    const ip = r / 12;
    const F = r4(growth(ip, n));
    const emi = roundSafe(emiOf(loan, r, F), 0);
    if (emi === null) return null;
    const total = n * emi;
    const interest = total - loan;
    const flat = (loan * r * n) / 1200;
    return numericMcq(rng, {
      prompt: rich(`${who} takes the loan below, repayable in equal monthly instalments. How much interest is paid in all over the term? Take ${power(ip, n)} = ${f4(F)}.`, [loanTable(loan, r, n)]),
      conventions: [...SCHEDULE, FACTOR_GIVEN, ROUND_EMI],
      hints: ['First find the instalment.', 'Total interest = all the instalments − the loan.'],
      working: [
        { title: 'Instalment', text: `${rupees(loan)} × ${roundTo(ip / 100, 6)} ÷ (1 − 1 ÷ ${f4(F)}) = ${rupees(emi)} (to the nearest rupee)` },
        { title: 'All the instalments', text: `${n} × ${rupees(emi)} = ${rupees(total)}` },
        { title: 'Interest', text: `${rupees(total)} − ${rupees(loan)} = ${rupees(interest)}` },
      ],
      explanation: `${n} instalments of ${rupees(emi)} repay ${rupees(total)} on a loan of ${rupees(loan)}, so ${rupees(interest)} is interest.`,
      answer: interest,
      errors: [
        err(flat, 'Charged interest on the original loan for the whole term.', 'The balance falls with every instalment, so the interest is much less.', true),
        err(flat / 2, 'Charged interest on half the loan for the whole term.', 'That is only a rough estimate; the exact interest comes from the instalments.'),
        err(interest + emi, 'Counted one instalment too many.', `There are ${n} instalments.`),
        err(interest - emi, 'Counted one instalment too few.', `There are ${n} instalments.`),
        err(total, 'Gave all the instalments, not the interest.', 'The instalments include the loan itself.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, n] = rowNumbers(q);
    if (loan === undefined || r === undefined || n === undefined) return false;
    const emi = Math.round(emiOf(loan, r, powerValue(q.prompt.text, r / 12, n)));
    let paid = 0;
    for (let k = 0; k < n; k++) paid += emi;
    return shows(q, paid - loan);
  },
};

/** Whole-number cases for clearing a loan by logs: instalment = yearly interest ÷ share. */
const CLEAR_LOGS: { ratio: number; log: string }[] = [
  { ratio: 2, log: '0.3010' },
  { ratio: 2.5, log: '0.3979' },
  { ratio: 4, log: '0.6021' },
  { ratio: 5, log: '0.6990' },
];
const SHARE: Record<number, number> = { 2: 0.5, 2.5: 0.6, 4: 0.75, 5: 0.8 };

export const yearsToClearTemplate: Template<McqQuestion> = {
  ...mcqMeta('loan-years-to-clear-by-log', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const i = r / 100;
    const { ratio, log } = rng.pick(CLEAR_LOGS);
    const loan = rng.step(100000, 2000000, 10000);
    const pay = (loan * i) / (SHARE[ratio] as number);
    if (!isWhole(pay) || (r === 5 && ratio === 2)) return null;
    const logBase = r4(Math.log10(1 + i));
    const n = Number(log) / logBase;
    const answer = roundSafe(n, 1, 0.1);
    if (answer === null || answer !== roundSafe(Math.log(ratio) / Math.log(1 + i), 1, 0.1)) return null;
    const base = roundTo(1 + i, 2);
    return numericMcq(rng, {
      prompt: rich(`${firm} borrows ${rupees(loan)} at ${yearRate(r)}, compounded annually, and repays ${rupees(pay)} at the end of each year. In about how many years will the debt be cleared? Use log ${ratio} = ${log} and log ${base} = ${logBase.toFixed(4)}.`),
      conventions: [YEARLY, 'The instalment and the number of years satisfy loan = instalment × [1 − (1 + i)^−n] ÷ i.', YEARS_1DP],
      hints: [`Year 1’s interest is ${rupees(loan * i)}. Rearrange the formula: (1 + i)^n = instalment ÷ (instalment − loan × i).`, `n = log ${ratio} ÷ log ${base}.`],
      working: [
        { title: 'Equation', text: `(${base})^n = ${rupees(pay)} ÷ (${rupees(pay)} − ${rupees(loan * i)}) = ${ratio}` },
        { title: 'Logs', text: `n = ${log} ÷ ${logBase.toFixed(4)} = ${roundTo(n, 3)}, about ${answer.toFixed(1)} years` },
      ],
      explanation: `Repaying ${rupees(pay)} a year clears the debt in about ${answer.toFixed(1)} years.`,
      answer,
      errors: [
        err(loan / pay, 'Divided the loan by the instalment.', 'That leaves out the interest added every year.', true),
        err(loan / (pay - loan * i), 'Took the first year’s interest off every instalment.', 'The balance falls, so the interest falls and more of each instalment repays the loan.'),
        err(Number(log) / i, `Divided log ${ratio} by the rate instead of log ${base}.`, `The growth factor per year is ${base}, so divide by log ${base}.`),
        err(Math.log10(loan / pay) / logBase, 'Took (1 + i)^n as loan ÷ instalment.', 'The power comes from instalment ÷ (instalment − loan × i).'),
      ],
      format: YEARS,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [loan, pay] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    if (loan === undefined || pay === undefined) return false;
    return shows(q, Math.log(pay / (pay - (loan * r) / 100)) / Math.log(1 + r / 100));
  },
};

// ---------------------------------------------------------------- c4: inside an instalment

export const firstInterestTemplate: Template<McqQuestion> = {
  ...mcqMeta('emi-interest-in-first-instalment', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const { loan, r, n, emi } = givenLoan(rng);
    const interest = (loan * r) / 1200;
    return numericMcq(rng, {
      prompt: rich(`${who} repays the loan below in equal monthly instalments. How much of the first instalment is interest?`, [loanTable(loan, r, n, emi)]),
      conventions: [...SCHEDULE, NEAREST_RUPEE],
      hints: ['In month 1 the balance is the whole loan.', `The rate per month is ${r}% ÷ 12.`],
      working: [{ title: 'Interest in month 1', text: `${rupees(loan)} × ${r}% ÷ 12 = ${rupees(interest)}` }],
      explanation: `The first month’s interest is on the whole loan; the other ${rupees(emi - interest)} of the instalment repays the loan.`,
      answer: interest,
      errors: [
        err((n * emi - loan) / n, 'Spread the total interest evenly over the instalments.', 'Interest is highest in the first month, when the balance is highest.', true),
        err(emi - interest, 'Gave the part that repays the loan.', 'The question asks for the interest part.'),
        err(((loan - emi) * r) / 1200, 'Took the instalment off before charging interest.', 'The instalment is paid at the end of the month, after a full month’s interest on the whole loan.'),
        err(loan / n, 'Took the loan divided by the number of instalments.', 'That is a share of the loan, not the interest on it.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, , emi] = rowNumbers(q);
    if (loan === undefined || r === undefined || emi === undefined) return false;
    return shows(q, interestInMonth(loan, r, emi, 1));
  },
};

export const firstPrincipalTemplate: Template<McqQuestion> = {
  ...mcqMeta('emi-principal-in-first-instalment', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const { loan, r, n, emi } = givenLoan(rng);
    const interest = (loan * r) / 1200;
    return numericMcq(rng, {
      prompt: rich(`${who} repays the loan below in equal monthly instalments. By how much does the first instalment reduce the loan?`, [loanTable(loan, r, n, emi)]),
      conventions: [...SCHEDULE, NEAREST_RUPEE],
      hints: ['An instalment first pays the month’s interest.', 'What is left repays the loan.'],
      working: [
        { title: 'Interest in month 1', text: `${rupees(loan)} × ${r}% ÷ 12 = ${rupees(interest)}` },
        { title: 'Principal repaid', text: `${rupees(emi)} − ${rupees(interest)} = ${rupees(emi - interest)}` },
      ],
      explanation: `Only ${rupees(emi - interest)} of the first instalment of ${rupees(emi)} repays the loan; the rest is interest.`,
      answer: emi - interest,
      errors: [
        err(interest, 'Gave the interest part.', 'The loan falls only by what is left after the interest.', true),
        err(loan / n, 'Took the loan divided by the number of instalments.', 'The principal repaid starts small and grows; it is not the same every month.'),
        err(emi, 'Took the whole instalment off the loan.', 'Part of each instalment pays that month’s interest.'),
        err(emi * (1 - r / 1200), 'Worked the interest on the instalment.', 'Interest is charged on the balance of the loan, not on the instalment.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, , emi] = rowNumbers(q);
    if (loan === undefined || r === undefined || emi === undefined) return false;
    return shows(q, loan - loanBalanceBySteps(loan, r / 12, emi, 1));
  },
};

export const secondInterestTemplate: Template<McqQuestion> = {
  ...mcqMeta('emi-interest-in-second-instalment', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const { loan, r, n, emi } = givenLoan(rng);
    const i = r / 1200;
    const first = loan * i;
    const balance = loan - (emi - first);
    const interest = roundSafe(balance * i, 0);
    if (interest === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${who} repays the loan below in equal monthly instalments. How much interest is in the second instalment?`, [loanTable(loan, r, n, emi)]),
      conventions: [...SCHEDULE, NEAREST_RUPEE],
      hints: ['Find how much the first instalment repaid.', 'Month 2’s interest is on the balance after that.'],
      working: [
        { title: 'Interest in month 1', text: `${rupees(loan)} × ${r}% ÷ 12 = ${rupees(first)}` },
        { title: 'Balance after month 1', text: `${rupees(loan)} − (${rupees(emi)} − ${rupees(first)}) = ${rupees(balance)}` },
        { title: 'Interest in month 2', text: `${rupees(balance)} × ${r}% ÷ 12 = ${rupees(interest)} (to the nearest rupee)` },
      ],
      explanation: `The balance has fallen to ${rupees(balance)}, so the second instalment carries ${rupees(interest)} of interest, a little less than the first.`,
      answer: interest,
      errors: [
        err(first, 'Charged interest on the original loan.', 'After the first instalment the balance is lower, so the interest is lower.', true),
        err((loan - emi) * i, 'Took the whole first instalment off the loan.', 'Only the part left after interest reduces the loan.'),
        err((loan - loan / n) * i, 'Reduced the loan by an equal share.', 'The first instalment repaid the instalment less the interest, not the loan divided by the number of months.'),
        err(emi - balance * i, 'Gave the part that repays the loan.', 'The question asks for the interest part.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, , emi] = rowNumbers(q);
    if (loan === undefined || r === undefined || emi === undefined) return false;
    return shows(q, interestInMonth(loan, r, emi, 2));
  },
};

export const thirdPrincipalTemplate: Template<McqQuestion> = {
  ...mcqMeta('emi-principal-in-third-instalment', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const { loan, r, n, emi } = givenLoan(rng);
    const i = r / 1200;
    const b1 = loan * (1 + i) - emi;
    const b2 = b1 * (1 + i) - emi;
    const part = roundSafe(emi - b2 * i, 0);
    if (part === null) return null;
    const errors: CommonError<number>[] = [
      err(emi - loan * i, 'Used the first month’s split.', 'The interest falls each month as the balance falls, so more of the instalment repays the loan.', true),
      err(emi - b1 * i, 'Stopped at the second month.', 'The third instalment’s interest is on the balance after two instalments.'),
      err(b2 * i, 'Gave the interest part.', 'The question asks how much repays the loan.'),
      err(loan / n, 'Took the loan divided by the number of instalments.', 'The principal repaid grows month by month.'),
      err(emi - (loan - 2 * emi) * i, 'Took two whole instalments off the loan.', 'Only the part left after interest reduces the loan.'),
    ];
    return numericMcq(rng, {
      prompt: rich(`${who} repays the loan below in equal monthly instalments. How much of the third instalment goes to repaying the loan?`, [loanTable(loan, r, n, emi)]),
      conventions: [...SCHEDULE, FINAL_ROUND],
      hints: ['Run the balance forward: add the month’s interest, take off the instalment.', 'Do it twice, then split the third instalment.'],
      working: [
        { title: 'Balance after month 1', text: `${rupees(loan)} + ${rupees(loan * i)} − ${rupees(emi)} = ${rupees(b1)} (to the nearest rupee)` },
        { title: 'Balance after month 2', text: `${rupees(b1)} + ${rupees(b1 * i)} − ${rupees(emi)} = ${rupees(b2)} (to the nearest rupee)` },
        { title: 'Month 3', text: `Interest ${rupees(b2 * i)}; principal ${rupees(emi)} − ${rupees(b2 * i)} = ${rupees(part)} (worked before rounding)` },
      ],
      explanation: `By the third month the interest has fallen to ${rupees(b2 * i)}, so ${rupees(part)} of the instalment repays the loan.`,
      answer: part,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const [loan, r, , emi] = rowNumbers(q);
    if (loan === undefined || r === undefined || emi === undefined) return false;
    return shows(q, loanBalanceBySteps(loan, r / 12, emi, 2) - loanBalanceBySteps(loan, r / 12, emi, 3));
  },
};
