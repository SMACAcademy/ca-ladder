/**
 * Q05 compound-interest templates (c3, and the compound cases of c2). Answers come from the interest
 * engine; each verify grows the money period by period, or works back from the answer to the data.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { compoundAmount, compoundInterest, simpleInterest } from '@/engine/finance/interest';
import { isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  LENDERS,
  NEAREST_RUPEE,
  NO_WITHDRAWAL,
  PERCENT,
  RUPEES,
  TRADERS,
  YEAR_MONTHS,
  answerText,
  compounded,
  err,
  growBySteps,
  mcqMeta,
  months,
  near,
  numericMcq,
  person,
  principalFor,
  range,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  twoPeople,
  yearRate,
  years,
  withRetries,
  type McqBody,
} from './Q05.shared';

const growth = (r: number, n: number) => (1 + r / 100) ** n;

// ---------------------------------------------------------------- c3: amount, compounded annually

export const ciAmountAnnualTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-amount-annual', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
    const n = rng.pick([2, 3]);
    const p = principalFor(rng, [growth(r, n), growth(r, n - 1)]);
    if (p === null) return null;
    const amount = compoundAmount(p, r, n);
    const text = rng.pick([
      `${who} puts money in a fixed deposit with ${rng.pick(LENDERS)} on the terms below, interest compounded annually. What is the maturity amount?`,
      `${rng.pick(TRADERS)} borrows on the terms below, interest compounded annually, and repays everything at the end. How much is repaid?`,
      `Find the amount at the end of the term on the deposit below, made by ${who} with interest compounded annually.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), years(n)]])]),
      conventions: [compounded(1), NO_WITHDRAWAL],
      hints: ['Each year’s interest is added to the balance before the next year’s interest is worked out.', `Amount = P × (1 + ${r}/100)^${n}.`],
      working: [
        { title: 'Growth factor', text: `(1 + ${r}/100)^${n} = ${roundTo(growth(r, n), 6)}` },
        { title: 'Amount', text: `${rupees(p)} × ${roundTo(growth(r, n), 6)} = ${rupees(amount)}` },
      ],
      explanation: `With interest added every year, ${rupees(p)} grows to ${rupees(amount)} in ${years(n)}.`,
      answer: amount,
      errors: [
        err(p + simpleInterest(p, r, n), 'Used simple interest.', 'The interest is compounded, so each year’s interest also earns interest.', true),
        err(amount - p, 'Gave the interest instead of the amount.', 'The maturity amount includes the principal.'),
        err(compoundAmount(p, r, n - 1), `Compounded for ${years(n - 1)} only.`, `The money stays for ${years(n)}, so the factor is raised to the power ${n}.`),
        err(compoundAmount(p, r, n, 2), 'Compounded half-yearly.', 'The interest is compounded annually, once a year.'),
        err(compoundAmount(p, r, n + 1), `Compounded for ${years(n + 1)}.`, `The money stays for ${years(n)}.`),
        err(p * (1 + r / 100) * n, 'Multiplied one year’s amount by the number of years.', 'That counts the principal once for every year, and leaves out interest on interest.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p, r, n] = rowNumbers(q);
    if (p === undefined || r === undefined || n === undefined) return false;
    return shows(q, growBySteps(p, r, n));
  },
};

export const ciInterestTwoYearsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-interest-annual-2y', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
    const p = principalFor(rng, [growth(r, 2)]);
    if (p === null) return null;
    const ci = compoundInterest(p, r, 2);
    const first = (p * r) / 100;
    const text = rng.pick([
      `${who} deposits money for 2 years on the terms below, interest compounded annually. How much interest is earned?`,
      `${rng.pick(TRADERS)} borrows the sum below for 2 years, interest compounded annually. What is the total interest charged?`,
      `Find the compound interest on the deposit below, made by ${who} for 2 years with interest compounded annually.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), years(2)]])]),
      conventions: [compounded(1), NO_WITHDRAWAL],
      hints: ['Work out the first year’s interest and add it to the principal.', 'The second year’s interest is on that larger balance.'],
      working: [
        { title: 'Year 1', text: `${rupees(p)} × ${r}% = ${rupees(first)}; balance ${rupees(p + first)}` },
        { title: 'Year 2', text: `${rupees(p + first)} × ${r}% = ${rupees(((p + first) * r) / 100)}` },
        { title: 'Total interest', text: `${rupees(first)} + ${rupees(((p + first) * r) / 100)} = ${rupees(ci)}` },
      ],
      explanation: `The first year earns ${rupees(first)} and the second year earns interest on ${rupees(p + first)}, so the compound interest is ${rupees(ci)}.`,
      answer: ci,
      errors: [
        err(simpleInterest(p, r, 2), 'Used simple interest.', 'With compounding, the second year’s interest is worked out on the principal plus the first year’s interest.', true),
        err(p + ci, 'Gave the amount instead of the interest.', 'The amount includes the principal; the question asks for the interest.'),
        err(((p + first) * r) / 100, 'Gave only the second year’s interest.', 'Both years’ interest counts.'),
        err(first, 'Gave only the first year’s interest.', 'The deposit runs for 2 years, and the second year earns interest too.'),
        err((p * r * r) / 10000, 'Gave the gap between compound and simple interest.', 'That gap is only the interest on the first year’s interest.'),
        err(simpleInterest(p, r, 2) + (2 * p * r * r) / 10000, 'Counted interest on interest in both years.', 'In the first year there is no earlier interest to earn on.'),
        err(compoundInterest(p, r, 2, 2), 'Compounded half-yearly.', 'The interest is compounded annually, once a year.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p, r] = rowNumbers(q);
    if (p === undefined || r === undefined) return false;
    return shows(q, growBySteps(p, r, 2) - p);
  },
};

// ---------------------------------------------------------------- c3: monthly compounding for a year

export const ciMonthlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-amount-monthly-1y', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([6, 9, 12, 15, 18]);
    const p = rng.step(10000, 500000, 5000);
    const amount = roundSafe(compoundAmount(p, r, 1, 12), 0);
    if (amount === null) return null;
    const text = rng.pick([
      `${who} deposits the sum below for one year, interest compounded monthly. What is the amount at the end of the year?`,
      `${rng.pick(TRADERS)} borrows the sum below for one year from ${rng.pick(LENDERS)}, interest compounded monthly. How much is owed at the end of the year?`,
      `Find the amount after one year on the sum below, invested by ${who} with interest compounded monthly.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), years(1)]])]),
      conventions: [compounded(12), NEAREST_RUPEE],
      hints: [`Rate per month = ${r}% ÷ 12 = ${r / 12}%.`, 'There are 12 conversion periods in the year.'],
      working: [
        { title: 'Rate per month and periods', text: `${r}% ÷ 12 = ${r / 12}% for 12 months` },
        { title: 'Amount', text: `${rupees(p)} × (1 + ${r / 12}/100)^12 = ${rupees(amount)} (to the nearest rupee)` },
      ],
      explanation: `Monthly compounding adds ${r / 12}% twelve times, giving ${rupees(amount)}.`,
      answer: amount,
      errors: [
        err(p * (1 + r / 100), 'Added one year’s interest once, ignoring the monthly compounding.', 'Interest is added every month, so later months earn interest on earlier interest.', true),
        err(p * (1 + r / 1200), 'Compounded for one month only.', 'There are 12 monthly periods in a year.'),
        err(compoundAmount(p, r, 12), 'Did not divide the yearly rate by 12.', `Each month earns ${r}% ÷ 12, not ${r}%.`),
        err(amount - p, 'Gave the interest instead of the amount.', 'The amount includes the principal.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p, r] = rowNumbers(q);
    if (p === undefined || r === undefined) return false;
    return shows(q, growBySteps(p, r / 12, 12));
  },
};

// ---------------------------------------------------------------- c3: quarterly amount

export const ciQuarterlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-quarterly-amount', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12]);
    const p = rng.step(10000, 500000, 5000);
    const inMonths = rng.bool(0.4);
    const quarters = inMonths ? rng.pick([2, 3, 5, 6, 7]) : 4 * rng.int(1, 3);
    const yrs = quarters / 4;
    const amount = roundSafe(compoundAmount(p, r, yrs, 4), 0);
    if (amount === null) return null;
    const timeCell = inMonths ? months(quarters * 3) : years(yrs);
    const text = rng.pick([
      `${who} invests the sum below with ${rng.pick(LENDERS)}, interest compounded quarterly. What is the amount at the end?`,
      `A loan to ${rng.pick(TRADERS)} carries interest compounded quarterly, on the terms below. How much is due at the end?`,
      `Find the maturity amount of the deposit below, made by ${who}, with interest compounded quarterly.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), timeCell]])]),
      conventions: [compounded(4), NEAREST_RUPEE, ...(inMonths ? [YEAR_MONTHS] : [])],
      hints: [`Rate per quarter = ${r}% ÷ 4.`, `Number of quarters = ${inMonths ? 'months ÷ 3' : 'years × 4'}.`],
      working: [
        { title: 'Rate per quarter and periods', text: `${r}% ÷ 4 = ${r / 4}%; ${timeCell} = ${quarters} quarters` },
        { title: 'Amount', text: `${rupees(p)} × (1 + ${r / 4}/100)^${quarters} = ${rupees(amount)} (to the nearest rupee)` },
      ],
      explanation: `Interest of ${r / 4}% is added ${quarters} times, so ${rupees(p)} grows to ${rupees(amount)}.`,
      answer: amount,
      errors: [
        inMonths
          ? err(p * (1 + r / 400) ** (quarters * 3), 'Counted each month as a conversion period.', `Interest is added once a quarter: ${timeCell} is ${quarters} quarters, not ${quarters * 3}.`, true)
          : err(p * (1 + r / 400) ** yrs, 'Did not multiply the years by 4.', `There are 4 quarters in each year, so ${quarters} in all.`, true),
        err(compoundAmount(p, r, yrs, 2), 'Divided the yearly rate by 2 instead of 4.', `A quarter is a quarter of a year, so each quarter earns ${r}% ÷ 4 = ${r / 4}%.`),
        err(p + simpleInterest(p, r, yrs), 'Used simple interest.', 'The interest is compounded, so each quarter’s interest earns interest after it is added.'),
        err(amount - p, 'Gave the interest instead of the amount.', 'The amount includes the principal.'),
        ...(compoundAmount(p, r, quarters) <= 2 * amount
          ? [err(compoundAmount(p, r, quarters), 'Did not divide the yearly rate by 4.', `Each quarter earns ${r}% ÷ 4 = ${r / 4}%.`)]
          : []),
        ...(Number.isInteger(yrs) ? [err(compoundAmount(p, r, yrs), 'Compounded once a year.', 'The interest is added every quarter, four times a year.')] : []),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p, r] = rowNumbers(q);
    const cell = q.prompt.tables?.[0]?.rows[0]?.[2] ?? '';
    const t = readNumber(cell);
    const quarters = /month/.test(cell) ? t / 3 : t * 4;
    if (p === undefined || r === undefined) return false;
    return shows(q, growBySteps(p, r / 4, quarters));
  },
};

// ---------------------------------------------------------------- c3: half-yearly interest

export const ciHalfYearlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-halfyearly-interest', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([6, 7, 8, 9, 10, 12, 14]);
    const n = rng.int(1, 3);
    const p = rng.step(10000, 500000, 5000);
    const ci = roundSafe(compoundInterest(p, r, n, 2), 0);
    if (ci === null) return null;
    const text = rng.pick([
      `${who} keeps the sum below in a deposit whose interest is payable half-yearly and added to the deposit, so it is compounded half-yearly. How much interest is earned?`,
      `${rng.pick(TRADERS)} borrows the sum below, interest compounded half-yearly. What is the total interest at the end?`,
      `Find the compound interest on the sum below, deposited by ${who} with interest compounded half-yearly.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), years(n)]])]),
      conventions: [compounded(2), NEAREST_RUPEE, NO_WITHDRAWAL],
      hints: [`Rate per half-year = ${r}% ÷ 2 = ${r / 2}%.`, `Number of half-years = ${n} × 2 = ${2 * n}.`],
      working: [
        { title: 'Rate per half-year and periods', text: `${r / 2}% for ${2 * n} half-years` },
        { title: 'Amount', text: `${rupees(p)} × (1 + ${r / 2}/100)^${2 * n} = ${rupees(p + ci)} (to the nearest rupee)` },
        { title: 'Interest', text: `${rupees(p + ci)} − ${rupees(p)} = ${rupees(ci)}` },
      ],
      explanation: `Interest of ${r / 2}% is added ${2 * n} times; the compound interest is ${rupees(ci)}.`,
      answer: ci,
      errors: [
        err(compoundInterest(p, r, n), 'Compounded once a year.', 'The interest is added every half-year, twice a year.', true),
        err(p + ci, 'Gave the amount instead of the interest.', 'The question asks for the interest only.'),
        err(compoundInterest(p, r, 2 * n), 'Did not halve the yearly rate.', `Each half-year earns ${r}% ÷ 2 = ${r / 2}%.`),
        err(p * (1 + r / 200) ** n - p, 'Did not double the number of years.', `Each year has 2 half-years, so ${years(n)} make ${2 * n} half-years.`),
        err(simpleInterest(p, r, n), 'Used simple interest.', 'Each half-year’s interest is added and earns interest after that.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p, r, n] = rowNumbers(q);
    if (p === undefined || r === undefined || n === undefined) return false;
    return shows(q, growBySteps(p, r / 2, 2 * n) - p);
  },
};

// ---------------------------------------------------------------- c3: a different rate each year

export const twoSuccessiveRatesTemplate: Template<McqQuestion> = {
  ...mcqMeta('amount-two-successive-rates', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.pick([2, 2, 3]);
    const rates = rng.shuffle([5, 6, 7, 8, 9, 10, 12]).slice(0, n);
    const factor = rates.reduce((f, r) => f * (1 + r / 100), 1);
    const p = principalFor(rng, [factor]);
    if (p === null) return null;
    const amount = p * factor;
    const first = rates[0] as number;
    const last = rates[n - 1] as number;
    let balance = p;
    const steps = rates.map((r, i) => {
      const interest = (balance * r) / 100;
      const line = `Year ${i + 1}: ${rupees(balance)} × ${r}% = ${rupees(interest)}; balance ${rupees(balance + interest)}`;
      balance += interest;
      return line;
    });
    const text = rng.pick([
      `${who} deposits ${rupees(p)} with ${rng.pick(LENDERS)}. Interest is compounded annually, but the rate changes each year as shown below. What is the amount at the end of ${years(n)}?`,
      `${rng.pick(TRADERS)} borrows ${rupees(p)} for ${years(n)}. Interest is compounded annually at the rate set for each year below. How much is repaid at the end?`,
      `A sum of ${rupees(p)} is invested by ${who} for ${years(n)}, interest compounded annually at the yearly rates below. Find the final amount.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Year', 'Rate for the year'], rates.map((r, i) => [`Year ${i + 1}`, yearRate(r)]))]),
      conventions: [compounded(1), 'Each year’s interest is worked out at that year’s rate on the balance at the start of the year.', NO_WITHDRAWAL],
      hints: ['Multiply by one growth factor per year: (1 + rate/100) for that year’s rate.'],
      working: [
        { title: 'Year by year', text: steps.join('\n') },
        { title: 'Amount', text: `${rupees(p)} × ${rates.map((r) => `(1 + ${r}/100)`).join(' × ')} = ${rupees(amount)}` },
      ],
      explanation: `Each year’s growth factor is applied in turn: the amount is ${rupees(amount)}.`,
      answer: amount,
      errors: [
        err(compoundAmount(p, first, n), 'Used the first year’s rate for every year.', `The rate changes each year, so each year has its own growth factor.`, true),
        err(compoundAmount(p, last, n), 'Used the last year’s rate for every year.', 'Each year’s interest is at that year’s own rate.'),
        err(p * (1 + rates.reduce((s, r) => s + r, 0) / 100), 'Added the rates as simple interest.', 'Each year’s interest is added to the balance and earns interest the next year.'),
        err(amount / (1 + last / 100), `Stopped after ${years(n - 1)}.`, `The money stays for ${years(n)}, so the year ${n} rate applies too.`),
        err(amount * (1 + last / 100), 'Applied the last year’s rate one extra time.', `Each of the ${n} yearly rates is applied once.`),
        err(amount - p, 'Gave the interest instead of the amount.', 'The amount includes the principal.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const p = rupeesIn(q.prompt.text)[0];
    const rates = (q.prompt.tables?.[0]?.rows ?? []).map((row) => readNumber(row[1]));
    if (p === undefined || rates.length === 0) return false;
    let balance = p;
    for (const r of rates) balance = growBySteps(balance, r, 1);
    return shows(q, balance);
  },
};

// ---------------------------------------------------------------- c2: rate and principal under compounding

export const ciRateFromAmountsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-rate-from-amounts', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
    const n = rng.pick([2, 3]);
    const p = principalFor(rng, [growth(r, n)]);
    if (p === null) return null;
    const amount = compoundAmount(p, r, n);
    const text = rng.pick([
      `${who} deposited the principal below and received the amount shown, interest compounded annually. At what rate a year?`,
      `A loan to ${rng.pick(TRADERS)} grew as shown below, interest compounded annually and nothing repaid. Find the yearly rate.`,
      `The sum below, invested by ${who} with interest compounded annually, amounted to the figure shown. What was the rate of interest?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Amount', 'Time'], [[rupees(p), rupees(amount), years(n)]])]),
      conventions: [compounded(1), NO_WITHDRAWAL],
      hints: [`(1 + r/100)^${n} = amount ÷ principal.`, `Take the ${n === 2 ? 'square' : 'cube'} root of that ratio.`],
      working: [
        { title: 'Growth over the term', text: `${rupees(amount)} ÷ ${rupees(p)} = ${roundTo(amount / p, 6)}` },
        { title: `${n === 2 ? 'Square' : 'Cube'} root`, text: `${roundTo(amount / p, 6)}^(1/${n}) = ${roundTo(1 + r / 100, 4)}, so r = ${r}%` },
      ],
      explanation: `${rupees(p)} × (1 + ${r}/100)^${n} = ${rupees(amount)}, so the rate is ${r}% a year.`,
      answer: r,
      errors: [
        err(((amount - p) * 100) / (p * n), 'Treated the interest as simple interest.', 'Under compounding the yearly rate is found from the growth factor, not by dividing the interest by the years.', true),
        err(((amount - p) * 100) / p, 'Gave the total growth over the whole term.', `That growth covers ${years(n)}; the rate is per year.`),
        err(((amount - p) * 100) / (amount * n), 'Divided the interest by the amount and by the years.', 'The rate is measured on the balance at the start of each year; under compounding it comes from amount ÷ principal = (1 + r/100)^n.'),
        err(((amount - p) / p) ** (1 / n) * 100, 'Took the root of interest ÷ principal instead of amount ÷ principal.', `(1 + r/100)^${n} = amount ÷ principal; the root is taken of that growth factor.`),
        err(((amount / p) ** (1 / (n + 1)) - 1) * 100, `Took the ${n === 2 ? 'cube' : 'fourth'} root, counting one year too many.`, `The money grew for ${years(n)}, so take the ${n === 2 ? 'square' : 'cube'} root.`),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const [p, amount, n] = rowNumbers(q);
    if (p === undefined || amount === undefined || n === undefined) return false;
    // Work back: growing the principal at the shown rate must give the amount.
    return near(growBySteps(p, readNumber(answerText(q)), n), amount, 1e-6 * amount);
  },
};

export const ciPrincipalTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-principal-from-amount', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([4, 5, 6, 8, 10, 12, 15, 20]);
    const n = rng.pick([2, 3]);
    const p = principalFor(rng, [growth(r, n), growth(r, 1)]);
    if (p === null) return null;
    const amount = compoundAmount(p, r, n);
    const text = rng.pick([
      `${who} wants ${rupees(amount)} at the end of ${years(n)} from a deposit with interest compounded annually, on the terms below. How much must be deposited now?`,
      `A deposit with ${rng.pick(LENDERS)}, interest compounded annually, matured at the amount below. What was deposited?`,
      `${rng.pick(TRADERS)} repaid the amount below to clear a loan, interest compounded annually. How much was borrowed?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Amount', 'Rate', 'Time'], [[rupees(amount), yearRate(r), years(n)]])]),
      conventions: [compounded(1), NO_WITHDRAWAL],
      hints: [`Principal = amount ÷ (1 + ${r}/100)^${n}.`],
      working: [
        { title: 'Growth factor', text: `(1 + ${r}/100)^${n} = ${roundTo(growth(r, n), 6)}` },
        { title: 'Principal', text: `${rupees(amount)} ÷ ${roundTo(growth(r, n), 6)} = ${rupees(p)}` },
      ],
      explanation: `${rupees(p)} grows to ${rupees(amount)} in ${years(n)} at ${r}% compounded annually.`,
      answer: p,
      errors: [
        err(amount / (1 + (r * n) / 100), 'Worked back with simple interest.', 'The interest was compounded, so divide by the compound growth factor.', true),
        err(amount * (1 - r / 100) ** n, `Took ${r}% off the amount each year.`, `Taking ${r}% off is not the reverse of adding ${r}%; divide by (1 + ${r}/100) instead.`),
        err(amount - (amount * r * n) / 100, 'Took simple interest on the amount off the amount.', 'Interest was earned on the principal, not on the final amount.'),
        err(amount / growth(r, n - 1), `Divided by the factor for ${years(n - 1)} only.`, `The deposit ran for ${years(n)}.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [amount, r, n] = rowNumbers(q);
    if (amount === undefined || r === undefined || n === undefined) return false;
    return near(growBySteps(readNumber(answerText(q)), r, n), amount, 1e-6 * amount);
  },
};

// ---------------------------------------------------------------- c3: split a sum so the amounts are equal

/** Rates whose growth factor is a small fraction num/den. */
const FACTORS: { r: number; num: number; den: number }[] = [
  { r: 4, num: 26, den: 25 },
  { r: 5, num: 21, den: 20 },
  { r: 8, num: 27, den: 25 },
  { r: 10, num: 11, den: 10 },
  { r: 20, num: 6, den: 5 },
];

export const splitEqualAmountsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-split-sum-equal-amounts', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = twoPeople(rng);
    const giver = rng.pick(['A grandparent', 'A family trust', 'An uncle', 'A guardian']);
    const f = rng.pick(FACTORS);
    const gap = rng.int(1, 2);
    const n1 = rng.int(1, 4);
    const n2 = n1 + gap;
    const kn = f.num ** gap;
    const kd = f.den ** gap;
    const units = range(500, 50000, 500).filter((u) => (kn + kd) * u >= 50000 && (kn + kd) * u <= 1000000);
    if (units.length === 0) return null;
    const u = rng.pick(units);
    const total = (kn + kd) * u;
    const shorter = kn * u; // a's deposit (matures sooner, so it must be larger)
    const longer = kd * u;
    const askShorter = rng.bool();
    const answer = askShorter ? shorter : longer;
    const other = askShorter ? longer : shorter;
    const asked = askShorter ? a : b;
    const simpleShorter = (total * (1 + (n2 * f.r) / 100)) / (2 + ((n1 + n2) * f.r) / 100);
    const proportional = (total * n2) / (n1 + n2);
    const maturity = shorter * growth(f.r, n1);
    const text = `${giver} deposits a total of ${rupees(total)} at ${yearRate(f.r)}, interest compounded annually, in two deposits: one for ${a} that matures after ${years(n1)} and one for ${b} that matures after ${years(n2)}. The two maturity amounts are equal. How much is deposited for ${asked}?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [compounded(1), NO_WITHDRAWAL],
      hints: [
        `Let ${a}’s deposit be x; then x × (1.${String(f.r).padStart(2, '0')})^${n1} = (${rupees(total)} − x) × (1.${String(f.r).padStart(2, '0')})^${n2}.`,
        `Divide both sides by (1 + ${f.r}/100)^${n1}: x = (${rupees(total)} − x) × (1 + ${f.r}/100)^${gap}.`,
      ],
      working: [
        { title: 'Equal maturity amounts', text: `x = (${rupees(total)} − x) × (${f.num}/${f.den})^${gap} = (${rupees(total)} − x) × ${kn}/${kd}` },
        { title: 'Split', text: `x : (${rupees(total)} − x) = ${kn} : ${kd}, so ${a}’s deposit = ${rupees(total)} × ${kn}/${kn + kd} = ${rupees(shorter)} and ${b}’s = ${rupees(longer)}` },
        { title: 'Check', text: `Both mature at ${rupees(maturity)}${isWhole(maturity) ? '' : ' (to the nearest rupee)'}.` },
      ],
      explanation: `The deposit that runs ${years(gap)} less must be larger by the factor (1 + ${f.r}/100)^${gap}; ${asked}’s deposit is ${rupees(answer)}.`,
      answer,
      errors: [
        err(other, `Gave the deposit for ${askShorter ? b : a}.`, `The deposit that matures sooner has less time to grow, so it must be the larger one; ${asked}’s share is the ${askShorter ? 'larger' : 'smaller'} part.`, true),
        err(total / 2, 'Split the sum equally.', 'Equal deposits would mature at different amounts, because one grows for longer.'),
        err(askShorter ? simpleShorter : total - simpleShorter, 'Used simple interest to equate the amounts.', 'The interest is compounded, so each deposit grows by a power of (1 + rate/100).'),
        err(askShorter ? proportional : total - proportional, 'Split the sum in inverse proportion to the years.', 'The split depends on the growth factor for the extra years, not on the number of years.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const total = rupeesIn(t)[0];
    const r = readNumber(/at ([\d.]+)% a year/.exec(t)?.[1]);
    const terms = [...t.matchAll(/one for (\S+) that matures after (\d+) years?/g)].map((m) => ({ name: m[1] ?? '', n: Number(m[2]) }));
    const asked = /deposited for (\S+)\?$/.exec(t)?.[1];
    const mine = terms.find((x) => x.name === asked);
    const theirs = terms.find((x) => x.name !== asked);
    if (total === undefined || !mine || !theirs) return false;
    const x = readNumber(answerText(q));
    // Grow each deposit year by year; the maturity amounts must agree.
    return near(growBySteps(x, r, mine.n), growBySteps(total - x, r, theirs.n), 1e-6 * total);
  },
};

// ---------------------------------------------------------------- c3: amount from a printed factor table (Ruling R8)

export const factorTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-amount-from-factor-table', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const cols = rng.shuffle([5, 6, 7, 8, 9, 10, 12]).slice(0, 3).sort((x, y) => x - y);
    const [rA, rB] = rng.shuffle(cols) as [number, number];
    const n1 = rng.int(1, 3);
    const n2 = rng.int(1, 4 - n1 + 1);
    if (n1 + n2 > 5) return null;
    const p = rng.step(10000, 500000, 5000);
    const factor = (r: number, n: number) => roundTo(growth(r, n), 4);
    const fA = factor(rA, n1);
    const fB = factor(rB, n2);
    const amount = roundSafe(p * fA * fB, 0);
    if (amount === null) return null;
    const rows = [1, 2, 3, 4, 5].map((n) => [String(n), ...cols.map((r) => factor(r, n).toFixed(4))]);
    const text = rng.pick([
      `${who} deposits ${rupees(p)} for ${years(n1)} at ${yearRate(rA)}, interest compounded annually. At maturity the whole amount is reinvested for ${years(n2)} at ${yearRate(rB)}, interest compounded annually. Using the table of compound amount factors (1 + r/100)^n below, find the final amount.`,
      `${rng.pick(TRADERS)} keeps ${rupees(p)} for ${years(n1)} at ${yearRate(rA)}, interest compounded annually, then moves the whole balance for ${years(n2)} at ${yearRate(rB)}, interest compounded annually. Use the factors (1 + r/100)^n in the table to find the amount at the end.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Years', ...cols.map((r) => `${r}%`)], rows, 'Compound amount factors (1 + r/100)^n')]),
      conventions: [compounded(1), NEAREST_RUPEE, 'Use the factors in the table, which are rounded to four decimal places.'],
      hints: [`Read the factor for ${rA}% and ${years(n1)}, and for ${rB}% and ${years(n2)}.`, 'The second deposit starts from the first maturity amount, so multiply the factors.'],
      working: [
        { title: 'First deposit', text: `${rupees(p)} × ${fA.toFixed(4)} = ${rupees(p * fA)} (to the nearest rupee)` },
        { title: 'Second deposit', text: `${rupees(p)} × ${fA.toFixed(4)} × ${fB.toFixed(4)} = ${rupees(amount)} (to the nearest rupee)` },
      ],
      explanation: `The reinvested amount grows by the second factor, so the final amount is ${rupees(p)} × ${fA.toFixed(4)} × ${fB.toFixed(4)} = ${rupees(amount)}.`,
      answer: amount,
      errors: [
        err(p * (fA + fB - 1), 'Worked out the second period’s interest on the original sum only.', 'The whole first maturity amount is reinvested, so the second factor multiplies it.', true),
        ...(n1 + n2 <= 5 && n1 !== n2 ? [err(p * factor(rA, n2) * factor(rB, n1), 'Swapped the years between the two rates.', `${rA}% applies for ${years(n1)} and ${rB}% for ${years(n2)}.`)] : []),
        err(p * factor(rA, n1 + n2), `Used ${rA}% for the whole ${years(n1 + n2)}.`, `The rate changes to ${rB}% when the money is reinvested.`),
        err(p * fA * fB - p, 'Gave the interest instead of the amount.', 'The final amount includes the principal.'),
        err(p * (fA + fB), 'Added the two factors.', 'Factors for successive periods are multiplied, not added.'),
      ],
      format: RUPEES,
      minGap: p * 0.002,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const p = rupeesIn(t)[0];
    const legs = [...t.matchAll(/for (\d+) years? at ([\d.]+)% a year/g)].map((m) => ({ n: Number(m[1]), r: Number(m[2]) }));
    const head = q.prompt.tables?.[0]?.head ?? [];
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const read = (r: number, n: number) => readNumber(rows[n - 1]?.[head.indexOf(`${r}%`)]);
    if (p === undefined || legs.length !== 2) return false;
    const [a, b] = legs as [{ n: number; r: number }, { n: number; r: number }];
    const shown = readNumber(answerText(q));
    const exact = growBySteps(growBySteps(p, a.r, a.n), b.r, b.n);
    // The shown amount uses the printed factors, and stays within their rounding of the exact value.
    return shows(q, p * read(a.r, a.n) * read(b.r, b.n)) && Math.abs(shown - exact) <= p * 0.0005 + 1;
  },
};
