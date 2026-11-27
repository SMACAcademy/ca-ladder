/**
 * Q05 simple-interest templates (c1, c2, c7), the vocabulary question and the formula-reading
 * question. Each verify works back from the answer to the data in the prompt, or evaluates the
 * offered expressions, rather than repeating the generator's formula.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { compoundAmount, compoundInterest, simpleInterest, type Compounding } from '@/engine/finance/interest';
import { isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  FREQUENCY,
  LENDERS,
  NO_WITHDRAWAL,
  PERCENT,
  RUPEES,
  SIMPLE,
  TRADERS,
  YEARS,
  YEAR_DAYS,
  YEAR_MONTHS,
  answerText,
  cellsOf,
  compounded,
  count,
  err,
  frequencyIn,
  mcqMeta,
  months,
  near,
  numericMcq,
  person,
  range,
  readNumber,
  rowNumbers,
  rupees,
  shows,
  textMcq,
  twoPeople,
  yearRate,
  years,
  withRetries,
  type McqBody,
  NEAREST_RUPEE,
  pct,
  roundSafe,
} from './Q05.shared';

// ---------------------------------------------------------------- c7: interest for a stated period

type TimeKind = 'years' | 'months' | 'dates' | 'years-months';

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_MS = 86400000;
const dateText = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
/** Milliseconds for a date written like '15 March 2025'. */
function dateMs(text: string): number {
  const m = /(\d{1,2}) ([A-Za-z]+) (\d{4})/.exec(text);
  return m ? Date.UTC(Number(m[3]), MONTH_NAMES.indexOf(m[2] ?? ''), Number(m[1])) : NaN;
}
export const DAY_COUNT = 'Count the days by leaving out the day the money is lent and including the day it is repaid.';

/** Time in years from a time cell: '3 years', '18 months', '2 years 3 months' or '15 March 2025 to 24 June 2025'. */
function yearsIn(cell: string): number {
  const span = /^(.+) to (.+)$/.exec(cell);
  if (span) {
    // Count the days one by one from the day after lending up to the day of repayment.
    let days = 0;
    for (let t = dateMs(span[1] ?? '') + DAY_MS; t <= dateMs(span[2] ?? ''); t += DAY_MS) days += 1;
    return days / 365;
  }
  const ym = /^(\d+) years? (\d+) months?$/.exec(cell);
  if (ym) return Number(ym[1]) + Number(ym[2]) / 12;
  if (/month/.test(cell)) return readNumber(cell) / 12;
  return readNumber(cell);
}

export const siInterestTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-interest', 'c7', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const trader = rng.pick(TRADERS);
    const lender = rng.pick(LENDERS);
    const kind = rng.pick<TimeKind>(['years', 'months', 'dates', 'years-months']);
    const p = rng.step(20000, 500000, 5000);
    const conventions = [SIMPLE];
    let r: number;
    let timeCell: string;
    let t: number;
    let timeNote: string;
    /** The time as it is multiplied in the working: '3', '20/12', '73/365' or '1.75'. */
    let timeFactor: string;
    let errors: CommonError<number>[];
    if (kind === 'years') {
      r = rng.step(4, 15, 0.5);
      t = rng.int(2, 6);
      timeCell = years(t);
      timeNote = 'already in years';
      timeFactor = String(t);
      const i = (p * r * t) / 100;
      errors = [
        err(p + i, 'Gave the amount instead of the interest.', 'The amount adds the principal back; the question asks only for the interest.', true),
        err((p * r) / 100, 'Found the interest for one year only.', `Simple interest is earned in every one of the ${t} years.`),
        err((p * r * (t - 1)) / 100, 'Counted one year too few.', `The money is lent for ${years(t)}.`),
        err(compoundInterest(p, r, t), 'Worked out compound interest.', 'Nothing says the interest is compounded, so it is simple interest on the original principal.'),
      ];
    } else if (kind === 'months') {
      r = rng.step(6, 15, 0.5);
      const m = rng.pick([3, 4, 5, 6, 7, 8, 9, 15, 18, 20, 30]);
      t = m / 12;
      timeCell = months(m);
      timeNote = `${m}/12 of a year`;
      timeFactor = `${m}/12`;
      conventions.push(YEAR_MONTHS);
      const i = (p * r * m) / 1200;
      // The decimal slip: 6 months written as 0.6 years, or 18 months (1 year 6 months) as 1.6 years.
      const whole = Math.floor(m / 12);
      const rest = m % 12;
      const slipYears = whole + rest / 10;
      const keySlip =
        whole === 0
          ? err((p * r * slipYears) / 100, `Wrote ${months(m)} as ${slipYears} years.`, `A year has 12 months, so ${months(m)} is ${m}/12 of a year, not ${m}/10.`, true)
          : err(
              (p * r * slipYears) / 100,
              `Wrote ${months(m)}, which is ${years(whole)} ${months(rest)}, as ${slipYears} years.`,
              `${months(rest)} is ${rest}/12 of a year, so ${months(m)} is ${m}/12 = ${roundTo(t, 4)} years.`,
              true,
            );
      errors = [
        keySlip,
        err((p * r) / 100, 'Found the interest for a full year.', `The money is lent for ${months(m)}, not 12 months.`),
        err(p + i, 'Gave the amount instead of the interest.', 'The amount adds the principal back; the question asks only for the interest.'),
        err((p * r * 30 * m) / 36500, 'Counted each month as 30 days and divided by 365.', `The question gives the time in months, and a year has 12 months: use ${m}/12.`),
      ];
    } else if (kind === 'dates') {
      r = rng.step(5, 12, 0.5);
      const d = rng.int(40, 180);
      const start = Date.UTC(2025, rng.int(0, 6), rng.int(1, 28));
      t = d / 365;
      timeCell = `${dateText(start)} to ${dateText(start + d * DAY_MS)}`;
      timeNote = `${d} days = ${d}/365 of a year`;
      timeFactor = `${d}/365`;
      conventions.push(YEAR_DAYS, DAY_COUNT, NEAREST_RUPEE);
      errors = [
        err((p * r * d) / 36000, 'Took a year as 360 days.', 'The question says a year is 365 days.', true),
        err((p * r * (d + 1)) / 36500, 'Counted both the first and the last day.', 'The day the money is lent is left out.'),
        err((p * r * (d - 1)) / 36500, 'Left out both the first and the last day.', 'The day the money is repaid is counted.'),
        err((p * r) / 100, 'Found the interest for a full year.', `The money is lent for ${d} days, less than a year.`),
      ];
    } else {
      r = rng.step(4, 15, 0.5);
      const y = rng.int(1, 4);
      const mo = rng.pick([3, 6, 9]);
      t = y + mo / 12;
      timeCell = `${years(y)} ${months(mo)}`;
      timeNote = `${y} + ${mo}/12 = ${roundTo(t, 4)} years`;
      timeFactor = String(roundTo(t, 4));
      conventions.push(YEAR_MONTHS);
      const i = (p * r * t) / 100;
      errors = [
        err((p * r * (y + mo / 10)) / 100, `Wrote ${timeCell} as ${y}.${mo} years.`, `${months(mo)} is ${mo}/12 of a year, so the time is ${roundTo(t, 4)} years.`, true),
        err((p * r * y) / 100, `Left out the ${months(mo)}.`, `The money is lent for ${timeCell}.`),
        err((p * r * (y + mo)) / 100, 'Counted the months as years.', `${months(mo)} is ${mo}/12 of a year.`),
        err((p * r) / 100, 'Found the interest for one year only.', `The money is lent for ${timeCell}.`),
        err(p + i, 'Gave the amount instead of the interest.', 'The amount adds the principal back; the question asks only for the interest.'),
      ];
    }
    const interest = (p * r * t) / 100;
    const answer = kind === 'dates' ? roundSafe(interest, 0) : isWhole(interest) ? interest : null;
    if (answer === null) return null;
    const text = rng.pick([
      `${who} lends money to ${trader} at simple interest on the terms below. How much interest will ${who} receive?`,
      `${trader} borrows from ${lender} on the terms below, at simple interest. What interest is paid at the end of the loan?`,
      `${who} places a deposit with ${lender} that earns simple interest on the terms below. Find the interest earned.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), timeCell]])]),
      conventions,
      hints: ['Simple interest = principal × rate × time ÷ 100, with the time in years for a yearly rate.', 'Put the time in years first.'],
      working: [
        { title: 'Time in years', text: kind === 'years' ? `${timeCell}, ${timeNote}` : `${timeCell}: ${timeNote}` },
        { title: 'Interest', text: `${rupees(p)} × ${pct(r)} × ${timeFactor} = ${rupees(answer)}${kind === 'dates' ? ' (to the nearest rupee)' : ''}` },
      ],
      explanation: `Simple interest is worked out on the principal for the time the money is lent, in years: ${rupees(answer)}.`,
      answer,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const [pCell, rateCell = '', timeCell = ''] = cellsOf(q);
    const p = readNumber(pCell);
    const r = readNumber(rateCell);
    // One year's interest, scaled by the time counted from the cell (days counted one by one).
    return shows(q, ((p * r) / 100) * yearsIn(timeCell));
  },
};

// ---------------------------------------------------------------- c1: amount at simple interest

export const siAmountTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-amount', 'c1', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const p = rng.step(10000, 800000, 5000);
    const r = rng.step(4, 14, 0.5);
    const t = rng.int(2, 8);
    const interest = simpleInterest(p, r, t);
    const amount = p + interest;
    const text = rng.pick([
      `${who} opens a deposit with ${rng.pick(LENDERS)} that pays simple interest on the terms below. What will the deposit amount to at the end of the term?`,
      `${rng.pick(TRADERS)} takes a loan at simple interest on the terms below and repays it in one payment at the end. How much is repaid?`,
      `${who} lends a sum at simple interest on the terms below. Find the amount due at the end of the period.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Time'], [[rupees(p), yearRate(r), years(t)]])]),
      conventions: [SIMPLE],
      hints: ['Find the interest first: principal × rate × time ÷ 100.', 'Amount = principal + interest.'],
      working: [
        { title: 'Interest', text: `${rupees(p)} × ${r}% × ${t} = ${rupees(interest)}` },
        { title: 'Amount', text: `${rupees(p)} + ${rupees(interest)} = ${rupees(amount)}` },
      ],
      explanation: `The amount is the principal plus the simple interest: ${rupees(p)} + ${rupees(interest)} = ${rupees(amount)}.`,
      answer: amount,
      errors: [
        err(interest, 'Gave the interest instead of the amount.', 'The amount is what is repaid in all: principal plus interest.', true),
        err(compoundAmount(p, r, t), 'Compounded the interest.', 'Nothing says the interest is compounded, so it is simple interest on the original principal.'),
        err(p + (p * r) / 100, 'Added only one year’s interest.', `Simple interest is earned in each of the ${t} years.`),
        err(p + (p * r * (t - 1)) / 100, 'Counted one year too few.', `The money is lent for ${years(t)}.`),
        err(p * (1 + r / 100) * t, 'Multiplied one year’s amount by the number of years.', 'That counts the principal once for every year; it is repaid only once.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [p, r, t] = rowNumbers(q);
    if (p === undefined || r === undefined || t === undefined) return false;
    // Add the same year's interest once for every year.
    let total = p;
    for (let y = 0; y < t; y++) total += (p * r) / 100;
    return shows(q, total);
  },
};

// ---------------------------------------------------------------- c2: rate, time and principal

export const siRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-rate', 'c2', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const p = rng.step(10000, 500000, 5000);
    const r = rng.step(4, 15, 0.5);
    const t = rng.pick([2, 3, 4, 5, 6, 8]);
    const interest = simpleInterest(p, r, t);
    const amount = p + interest;
    const text = rng.pick([
      `${who} lent a sum at simple interest and received the amount below at the end. At what rate a year was the money lent?`,
      `A deposit made by ${who} with ${rng.pick(LENDERS)} grew at simple interest as shown below. Find the yearly rate of interest.`,
      `${rng.pick(TRADERS)} borrowed the sum below at simple interest and cleared the loan with one payment at the end. What rate a year was charged?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Amount at the end', 'Time'], [[rupees(p), rupees(amount), years(t)]])]),
      conventions: [SIMPLE],
      hints: ['Interest = amount − principal.', 'Rate = interest × 100 ÷ (principal × time).'],
      working: [
        { title: 'Interest', text: `${rupees(amount)} − ${rupees(p)} = ${rupees(interest)}` },
        { title: 'Rate', text: `${rupees(interest)} × 100 ÷ (${rupees(p)} × ${t}) = ${r}%` },
      ],
      explanation: `The interest is ${rupees(interest)}, which is ${r}% of ${rupees(p)} for each of ${years(t)}.`,
      answer: r,
      errors: [
        err((amount * 100) / (p * t), 'Used the amount in place of the interest.', 'The amount includes the principal; only the interest grows with the rate and time.', true),
        err(r * t, 'Did not divide by the time.', `The rate is for one year; the interest covers ${years(t)}.`),
        err((interest * 100) / (amount * t), 'Measured the interest against the amount.', 'The rate is a percentage of the principal, the sum first lent.'),
        err(r / t, 'Divided by the time twice.', 'Interest × 100 ÷ (principal × time) already gives the yearly rate.'),
        ...(t > 2 ? [err((interest * 100) / (p * (t - 1)), 'Divided by one year too few.', `The interest covers ${years(t)}, so divide by ${t}.`)] : []),
        err(((amount / p) ** (1 / t) - 1) * 100, 'Used the compound-interest formula.', 'The interest is simple, so the rate is the interest per year as a percentage of the principal.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const [p, amount, t] = rowNumbers(q);
    if (p === undefined || amount === undefined || t === undefined) return false;
    // Work back: lending the principal at the shown rate must give the stated amount.
    const r = readNumber(answerText(q));
    return near(p + (p * r * t) / 100, amount, 1e-6);
  },
};

export const siTimeTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-time', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const p = rng.step(10000, 500000, 5000);
    const r = rng.pick([4, 5, 6, 8, 10]);
    const t = rng.int(2, 10);
    const interest = simpleInterest(p, r, t);
    if (!isWhole(interest)) return null;
    const amount = p + interest;
    const text = rng.pick([
      `${who} deposits a sum at simple interest. For how long must it stay deposited to reach the amount below?`,
      `A loan taken by ${rng.pick(TRADERS)} at simple interest has grown to the amount below. For how many years has it run?`,
      `${who} lends a sum at simple interest. After how many years will the amount due be as shown below?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Principal', 'Rate', 'Amount'], [[rupees(p), yearRate(r), rupees(amount)]])]),
      conventions: [SIMPLE],
      hints: ['Interest = amount − principal.', 'Time = interest × 100 ÷ (principal × rate).'],
      working: [
        { title: 'Interest', text: `${rupees(amount)} − ${rupees(p)} = ${rupees(interest)}` },
        { title: 'One year’s interest', text: `${rupees(p)} × ${r}% = ${rupees((p * r) / 100)}` },
        { title: 'Time', text: `${rupees(interest)} ÷ ${rupees((p * r) / 100)} = ${t} years` },
      ],
      explanation: `The interest of ${rupees(interest)} is ${t} years’ interest at ${rupees((p * r) / 100)} a year.`,
      answer: t,
      errors: [
        err((amount * 100) / (p * r), 'Used the amount in place of the interest.', 'The amount includes the principal; only the interest builds up year by year.', true),
        err((interest * 100) / p, 'Did not divide by the rate.', 'Interest × 100 ÷ principal gives rate × time; divide by the rate to get the time.'),
        err((interest * 100) / (amount * r), 'Measured the interest against the amount.', 'Each year’s interest is a percentage of the principal, not of the amount.'),
        err(Math.log(amount / p) / Math.log(1 + r / 100), 'Used compound interest.', 'The interest is simple, so the same interest is added every year.'),
      ],
      format: YEARS,
    });
  }),
  verify(q) {
    const [p, r, amount] = rowNumbers(q);
    if (p === undefined || r === undefined || amount === undefined) return false;
    const t = readNumber(answerText(q));
    return near(p + (p * r * t) / 100, amount, 1e-6);
  },
};

export const siPrincipalTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-principal', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const p = rng.step(10000, 500000, 5000);
    const r = rng.step(4, 15, 0.5);
    const t = rng.int(2, 8);
    const interest = simpleInterest(p, r, t);
    const fromAmount = rng.bool();
    const amount = p + interest;
    const given = fromAmount ? amount : interest;
    const text = fromAmount
      ? rng.pick([
          `A deposit made by ${who} with ${rng.pick(LENDERS)} grew at simple interest to the amount below. How much was deposited?`,
          `${rng.pick(TRADERS)} repaid the amount below in one payment to clear a loan at simple interest. How much was borrowed?`,
          `${who} received the amount below at the end of a loan given at simple interest. What sum was lent?`,
        ])
      : rng.pick([
          `${who} earned the simple interest below on a deposit with ${rng.pick(LENDERS)}. How much was deposited?`,
          `${rng.pick(TRADERS)} paid the simple interest below on a loan. What sum was borrowed?`,
          `A sum lent by ${who} at simple interest earned the interest below. Find the sum.`,
        ]);
    const errors = fromAmount
      ? [
          err((amount * 100) / (r * t), 'Treated the whole amount as interest.', 'The amount is principal plus interest; the formula P = I × 100 ÷ (R × T) needs the interest alone.', true),
          err(amount - (amount * r * t) / 100, 'Took the interest on the amount off the amount.', 'Interest is earned on the principal, which is smaller than the amount.'),
          err(amount / (1 + r / 100), 'Allowed for only one year’s interest.', `The amount includes ${years(t)} of interest.`),
          err(amount / (1 + r / 100) ** t, 'Worked back with compound interest.', 'The interest is simple, so divide by 1 + rate × time ÷ 100.'),
        ]
      : [
          err((interest * 100) / r, 'Did not divide by the time.', `The interest covers ${years(t)}, so divide by the time as well as the rate.`, true),
          err(p + interest, 'Added the interest to the principal.', 'The question asks for the sum lent, not the amount at the end.'),
          err(interest / ((1 + r / 100) ** t - 1), 'Used the compound-interest formula.', 'The interest is simple: P = I × 100 ÷ (R × T).'),
          err((interest * 100) / (r * (t - 1)), 'Divided by one year too few.', `The interest covers ${years(t)}.`),
        ];
    return numericMcq(rng, {
      prompt: rich(text, [table([fromAmount ? 'Amount' : 'Interest', 'Rate', 'Time'], [[rupees(given), yearRate(r), years(t)]])]),
      conventions: [SIMPLE],
      hints: fromAmount
        ? ['Amount = principal × (1 + rate × time ÷ 100).', 'Divide the amount by that bracket.']
        : ['Principal = interest × 100 ÷ (rate × time).'],
      working: fromAmount
        ? [
            { title: 'Growth over the period', text: `1 + ${r}% × ${t} = ${roundTo(1 + (r * t) / 100, 4)}` },
            { title: 'Principal', text: `${rupees(amount)} ÷ ${roundTo(1 + (r * t) / 100, 4)} = ${rupees(p)}` },
          ]
        : [{ title: 'Principal', text: `${rupees(interest)} × 100 ÷ (${r} × ${t}) = ${rupees(p)}` }],
      explanation: `${rupees(p)} at ${r}% for ${years(t)} earns ${rupees(interest)} of simple interest${fromAmount ? `, giving ${rupees(amount)}` : ''}.`,
      answer: p,
      errors,
      format: RUPEES,
    });
  }),
  verify(q) {
    const [given, r, t] = rowNumbers(q);
    if (given === undefined || r === undefined || t === undefined) return false;
    const p = readNumber(answerText(q));
    const interest = (p * r * t) / 100;
    const head = q.prompt.tables?.[0]?.head[0];
    return near(head === 'Amount' ? p + interest : interest, given, 1e-6);
  },
};

// ---------------------------------------------------------------- c1: two sums at two rates

export const siTwoSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-two-sums-two-rates', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const total = rng.step(50000, 1000000, 10000);
    const x = rng.step(10000, total - 10000, 1000);
    if (x * 2 === total) return null;
    const [r1, r2] = rng.shuffle(range(4, 15, 0.5)) as [number, number];
    const t = rng.int(1, 3);
    const interest = ((x * r1 + (total - x) * r2) * t) / 100;
    if (!isWhole(interest)) return null;
    const ignoreTime = (100 * interest - total * r2) / (r1 - r2);
    const low = Math.min(r1, r2);
    const high = Math.max(r1, r2);
    const highPart = high === r1 ? x : total - x;
    const text = rng.pick([
      `${who} lends ${rupees(total)} to two traders at simple interest: part at ${r1}% a year and the rest at ${r2}% a year. The details are below. How much was lent at ${r1}%?`,
      `${who} splits ${rupees(total)} between two deposits paying simple interest at ${r1}% and ${r2}% a year. How much went into the deposit at ${r1}%?`,
      `Out of ${rupees(total)}, ${who} lends one part at ${r1}% a year and the other at ${r2}% a year, both at simple interest. Find the part lent at ${r1}%.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [
        table(['Total sum', `Rate on part 1`, `Rate on part 2`, 'Time', 'Total interest'], [[rupees(total), yearRate(r1), yearRate(r2), years(t), rupees(interest)]]),
      ]),
      conventions: [SIMPLE],
      hints: [
        `Let the part at ${r1}% be x; the rest is ${rupees(total)} − x.`,
        `Interest: x × ${r1}% × ${t} + (${rupees(total)} − x) × ${r2}% × ${t} = ${rupees(interest)}.`,
      ],
      working: [
        { title: 'Interest per year', text: `${rupees(interest)} ÷ ${t} = ${rupees(interest / t)}` },
        { title: `If all were at ${low}%`, text: `${rupees(total)} × ${low}% = ${rupees((total * low) / 100)}` },
        {
          title: `Extra from the part at ${high}%`,
          text: `${rupees(interest / t)} − ${rupees((total * low) / 100)} = ${rupees(interest / t - (total * low) / 100)}, which is (${high}% − ${low}%) of that part: ${rupees(interest / t - (total * low) / 100)} × 100 ÷ ${roundTo(high - low, 2)} = ${rupees(highPart)}`,
        },
        ...(high === r1 ? [] : [{ title: `Part at ${r1}%`, text: `${rupees(total)} − ${rupees(highPart)} = ${rupees(x)}` }]),
      ],
      explanation: `${rupees(x)} at ${r1}% and ${rupees(total - x)} at ${r2}% give ${rupees(interest)} of interest in ${years(t)}.`,
      answer: x,
      errors: [
        err(total - x, `Gave the part lent at ${r2}%.`, `The question asks for the part at ${r1}%; the two parts add up to ${rupees(total)}.`, true),
        err(total / 2, 'Split the sum equally.', 'The interest earned decides how the sum was split; equal parts would give a different interest.'),
        err((total * r1) / (r1 + r2), 'Split the sum in the ratio of the rates.', 'The split comes from the total interest, not from the rates alone.'),
        ...(t > 1 && ignoreTime > 0 && ignoreTime < total
          ? [err(ignoreTime, 'Did not divide the total interest by the number of years.', `The interest covers ${years(t)}; one year’s interest is ${rupees(interest / t)}.`)]
          : []),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [total, r1, r2, t, interest] = rowNumbers(q);
    if ([total, r1, r2, t, interest].some((v) => v === undefined)) return false;
    const x = readNumber(answerText(q));
    // Work back: interest on the shown part and on the rest must add up to the total interest.
    return near((x * r1! * t!) / 100 + ((total! - x) * r2! * t!) / 100, interest!, 1e-6);
  },
};

// ---------------------------------------------------------------- c2: sum from two amounts

export const siSumFromTwoPeriodsTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-sum-from-two-periods', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const trader = rng.pick(TRADERS);
    const lender = rng.pick(LENDERS);
    const p = rng.step(10000, 400000, 5000);
    const r = rng.step(4, 12, 0.5);
    const t1 = rng.int(2, 4);
    // A gap equal to t1 makes several slips land on the answer or on a printed balance.
    const gap = rng.pick([2, 3].filter((g) => g !== t1));
    const t2 = t1 + gap;
    const d = (p * r) / 100;
    const a1 = p + d * t1;
    const a2 = p + d * t2;
    const askRate = rng.bool(0.4);
    const story = rng.pick([
      `${trader} took a loan from ${lender} at simple interest and has made no repayments. The balance due at two dates is shown below.`,
      `A deposit with ${lender} earns simple interest and nothing is withdrawn. Its balance at two dates is shown below.`,
      `The amount owed by ${trader} on a loan at simple interest, with no repayments, is shown below for two dates.`,
    ]);
    const tables = [table(['Time from the start', 'Balance'], [[years(t1), rupees(a1)], [years(t2), rupees(a2)]])];
    const hints = [
      `The balance rises by ${rupees(a2 - a1)} in ${years(gap)}, so one year’s interest is that difference ÷ ${gap}.`,
      `Take ${t1} years’ interest off ${rupees(a1)} to reach the principal.`,
    ];
    const working = [
      { title: 'One year’s interest', text: `(${rupees(a2)} − ${rupees(a1)}) ÷ ${gap} = ${rupees(d)}` },
      { title: 'Principal', text: `${rupees(a1)} − ${t1} × ${rupees(d)} = ${rupees(p)}` },
      ...(askRate ? [{ title: 'Rate', text: `${rupees(d)} × 100 ÷ ${rupees(p)} = ${r}%` }] : []),
    ];
    if (askRate) {
      return numericMcq(rng, {
        prompt: rich(`${story} What is the rate of interest a year?`, tables),
        conventions: [SIMPLE],
        hints,
        working,
        explanation: `One year’s interest is ${rupees(d)} on a principal of ${rupees(p)}, which is ${r}% a year.`,
        answer: r,
        errors: [
          err((d * 100) / a1, `Measured one year’s interest against the balance after ${years(t1)}.`, 'The rate is a percentage of the principal, not of a later balance.', true),
          err(((a2 - a1) * 100) / p, `Did not divide the rise by the ${gap} years between the dates.`, `${rupees(a2 - a1)} is ${years(gap)} of interest.`),
          err((d * 100) / a2, `Measured one year’s interest against the balance after ${years(t2)}.`, 'The rate is a percentage of the principal.'),
        ],
        format: PERCENT,
      });
    }
    return numericMcq(rng, {
      prompt: rich(`${story} What sum was first ${/deposit/.test(story) ? 'deposited' : 'borrowed'}?`, tables),
      conventions: [SIMPLE],
      hints,
      working,
      explanation: `The balance grows by ${rupees(d)} each year, so ${years(t1)} of interest, ${rupees(d * t1)}, sits on top of the principal of ${rupees(p)}.`,
      answer: p,
      errors: [
        err(a1 - t1 * (a2 - a1), `Took the rise of ${rupees(a2 - a1)} as one year’s interest.`, `That rise is ${years(gap)} of interest; divide it by ${gap} first.`, true),
        err(a1 - d, 'Took off only one year’s interest.', `The first balance includes ${years(t1)} of interest.`),
        err(a2 - t1 * d, 'Used the later balance with the earlier time.', `${rupees(a2)} includes ${years(t2)} of interest, not ${t1}.`),
        err(a1 - (a2 - a1), 'Took the rise off the first balance once.', `The first balance carries ${t1} years’ interest at ${rupees(d)} a year.`),
        err(a1 - t2 * d, `Took ${years(t2)} of interest off the first balance.`, `${rupees(a1)} carries only ${years(t1)} of interest.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t1 = rowNumbers(q, 0)[0];
    const a1 = rowNumbers(q, 0)[1];
    const t2 = rowNumbers(q, 1)[0];
    const a2 = rowNumbers(q, 1)[1];
    if ([t1, a1, t2, a2].some((v) => v === undefined || Number.isNaN(v))) return false;
    const shown = readNumber(answerText(q));
    if (/rate of interest/.test(q.prompt.text)) {
      // Rebuild the principal by stepping back from the later balance, then test the shown rate.
      const yearly = (a2! - a1!) / (t2! - t1!);
      const p = a2! - yearly * t2!;
      return near(p * (1 + (shown * t1!) / 100), a1!, 1e-6);
    }
    // Work back: the shown principal must reach both balances with one yearly interest.
    const yearly = (a1! - shown) / t1!;
    return yearly > 0 && near(shown + yearly * t2!, a2!, 1e-6);
  },
};

// ---------------------------------------------------------------- c7: ratio of interests in mixed time units

type Unit = 'years' | 'months' | 'days';

/** A time in sixtieths of a year, so months (x5), days in fifths of a year (x12/73) and years (x60) stay whole. */
const sixtieths = (n: number, unit: Unit) => (unit === 'years' ? n * 60 : unit === 'months' ? n * 5 : (n / 73) * 12);
const timeText = (n: number, unit: Unit) => (unit === 'years' ? years(n) : unit === 'months' ? months(n) : `${n} days`);
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const ratio = (a: number, b: number) => {
  const g = gcd(a, b);
  return `${a / g}:${b / g}`;
};

function pickTime(rng: Parameters<Template['generate']>[0], unit: Unit): number {
  if (unit === 'years') return rng.int(2, 5);
  if (unit === 'months') return rng.pick([6, 9, 15, 18, 30]);
  return rng.pick([73, 146, 219, 292]);
}

export const siRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('si-ratio-of-interests', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = twoPeople(rng);
    const [u1, u2] = rng.pick<[Unit, Unit]>([
      ['months', 'years'],
      ['years', 'months'],
      ['days', 'years'],
      ['months', 'days'],
      ['days', 'months'],
    ]);
    for (let tries = 0; tries < 30; tries++) {
      const p1 = rng.int(1, 9);
      const p2 = rng.int(1, 9);
      const r1 = rng.int(4, 15);
      const r2 = rng.int(4, 15);
      const n1 = pickTime(rng, u1);
      const n2 = pickTime(rng, u2);
      const i1 = p1 * r1 * sixtieths(n1, u1);
      const i2 = p2 * r2 * sixtieths(n2, u2);
      const g = gcd(i1, i2);
      if (i1 / g > 40 || i2 / g > 40 || i1 === i2) continue;
      const correct = ratio(i1, i2);
      const text = rng.pick([
        `${a} and ${b} each lend money at simple interest, on the terms below. Find the ratio of the interest ${a} earns to the interest ${b} earns.`,
        `Two loans at simple interest are shown below. What is the ratio of ${a}’s interest to ${b}’s interest?`,
        `${a} and ${b} lend to two shopkeepers at simple interest, as below. In what ratio are the interests they receive (${a} : ${b})?`,
      ]);
      const body = textMcq(rng, {
        prompt: rich(text, [
          table(
            ['Lender', 'Principal', 'Rate', 'Time'],
            [
              [a, rupees(p1 * 10000), yearRate(r1), timeText(n1, u1)],
              [b, rupees(p2 * 10000), yearRate(r2), timeText(n2, u2)],
            ],
          ),
        ]),
        conventions: [SIMPLE, ...([u1, u2].includes('months') ? [YEAR_MONTHS] : []), ...([u1, u2].includes('days') ? [YEAR_DAYS] : [])],
        hints: ['Put both times in years before comparing.', 'Interest is proportional to principal × rate × time.'],
        working: [
          { title: 'Times in years', text: `${timeText(n1, u1)} = ${roundTo(sixtieths(n1, u1) / 60, 4)} years; ${timeText(n2, u2)} = ${roundTo(sixtieths(n2, u2) / 60, 4)} years` },
          {
            title: 'Compare principal × rate × time',
            text: `${a}: ${p1 * 10000} × ${r1} × ${roundTo(sixtieths(n1, u1) / 60, 4)}; ${b}: ${p2 * 10000} × ${r2} × ${roundTo(sixtieths(n2, u2) / 60, 4)}; ratio ${correct}`,
          },
        ],
        explanation: `With both times in years, the interests are in the ratio ${correct}.`,
        correct,
        errors: [
          err(ratio(p1 * r1 * n1, p2 * r2 * n2), 'Compared the times as written, without putting them in years.', `${timeText(n1, u1)} and ${timeText(n2, u2)} are in different units; convert both to years first.`, true),
          err(ratio(i2, i1), 'Wrote the ratio the wrong way round.', `The question asks for ${a}’s interest to ${b}’s.`),
          err(ratio(p1, p2), 'Compared the principals only.', 'The rates and times differ too, and interest depends on all three.'),
          err(ratio(p1 * sixtieths(n1, u1), p2 * sixtieths(n2, u2)), 'Left the rates out.', 'Interest depends on the rate as well as the principal and time.'),
        ],
      });
      if (body !== null) return body;
    }
    return null;
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const interest = (row: string[] | undefined) => {
      if (!row) return NaN;
      const p = readNumber(row[1]);
      const r = readNumber(row[2]);
      const cell = row[3] ?? '';
      const n = readNumber(cell);
      const yearsOf = /days/.test(cell) ? n / 365 : /month/.test(cell) ? n / 12 : n;
      return (p * r * yearsOf) / 100;
    };
    const i1 = interest(rows[0]);
    const i2 = interest(rows[1]);
    const m = /^(\d+):(\d+)$/.exec(answerText(q));
    if (!m) return false;
    const x = Number(m[1]);
    const y = Number(m[2]);
    // Cross-multiply: x : y equals i1 : i2, and x : y is in lowest terms.
    return gcd(x, y) === 1 && Math.abs(i1 * y - i2 * x) < 1e-6 * Math.max(i1, i2);
  },
};

// ---------------------------------------------------------------- c1: vocabulary

interface Term {
  term: string;
  definition: string;
  /** The term most often confused with this one (the key slip). */
  confused: string;
  /** Words that mark this definition, for the independent check in verify. */
  marker: RegExp;
}

const TERMS: Term[] = [
  {
    term: 'Principal',
    definition: 'The sum of money first lent, borrowed or deposited, on which interest is worked out.',
    confused: 'Amount',
    marker: /first lent, borrowed or deposited/,
  },
  {
    term: 'Amount',
    definition: 'The principal together with all the interest added to it by the end of the period.',
    confused: 'Principal',
    marker: /together with all the interest/,
  },
  {
    term: 'Simple interest',
    definition: 'Interest worked out each year on the original principal only, so it is the same every year.',
    confused: 'Compound interest',
    marker: /original principal only/,
  },
  {
    term: 'Compound interest',
    definition: 'Interest added to the principal at the end of each period, so that later interest is also earned on earlier interest.',
    confused: 'Simple interest',
    marker: /earned on earlier interest/,
  },
  {
    term: 'Conversion period',
    definition: 'The interval at the end of which interest is added to the principal, such as a quarter or a half-year.',
    confused: 'Term of the loan',
    marker: /interval at the end of which/,
  },
  {
    term: 'Term of the loan',
    definition: 'The whole length of time for which the money is lent or borrowed.',
    confused: 'Conversion period',
    marker: /whole length of time/,
  },
  {
    term: 'Nominal rate',
    definition: 'The yearly rate as quoted, before allowing for how often interest is compounded in the year.',
    confused: 'Effective rate',
    marker: /as quoted, before allowing/,
  },
  {
    term: 'Effective rate',
    definition: 'The rate which, compounded once a year, gives the same interest in a year as the quoted rate with its own compounding.',
    confused: 'Nominal rate',
    marker: /compounded once a year, gives the same interest/,
  },
];

const termOf = (name: string) => TERMS.find((t) => t.term === name) as Term;

export const definitionTemplate: Template<McqQuestion> = {
  ...mcqMeta('definition-mcq', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const target = rng.pick(TERMS);
    const askTerm = rng.bool();
    const others = TERMS.filter((t) => t.term !== target.term);
    const keyTerm = termOf(target.confused);
    const where = rng.pick(['a deposit leaflet', 'a loan agreement', 'a bank’s notice board', 'a revision sheet', 'a savings passbook']);
    const errors = others.map((t) =>
      err(
        askTerm ? t.term : t.definition,
        t === keyTerm ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        `${t.term}: ${t.definition.charAt(0).toLowerCase()}${t.definition.slice(1)}`,
        t === keyTerm ? true : undefined,
      ),
    );
    const text = askTerm
      ? rng.pick([
          `${who} reads this line in ${where}: “${target.definition}” Which term does it describe?`,
          `Which term matches this description, found by ${who} in ${where}?\n\n${target.definition}`,
        ])
      : rng.pick([
          `${who} meets the term “${target.term}” in ${where}. What does it mean?`,
          `In ${where}, ${who} sees the term “${target.term}”. Which description fits?`,
        ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: [askTerm ? 'Decide what the description is about: a sum of money, a kind of interest, a length of time or a rate.' : 'Think of a small example of the term with figures.'],
      working: [{ title: 'Meaning', text: `${target.term}: ${target.definition}` }],
      explanation: `${target.term} means: ${target.definition.charAt(0).toLowerCase()}${target.definition.slice(1)}`,
      correct: askTerm ? target.term : target.definition,
      errors: rng.shuffle(errors),
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    // Classify independently: find the term whose marker words appear in the definition shown.
    const byMarker = (s: string) => TERMS.find((t) => t.marker.test(s))?.term;
    const named = TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer) === named.term;
    return byMarker(q.prompt.text) === answer;
  },
};

// ---------------------------------------------------------------- c7: which expression gives the amount

type Scheme = 'simple' | Compounding;

const dec = (x: number) => String(roundTo(x, 6));
const powerExpr = (p: number, d: number, k: number) => `₹ ${count(p)} × (1 + ${dec(d)})^${k}`;
const simpleExpr = (p: number, d: number, n: number) => `₹ ${count(p)} × (1 + ${dec(d)} × ${n})`;

/** Value of one of the offered expressions, or NaN when it is not in a recognised form. */
function evaluate(expr: string): number {
  const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
  let m = /^₹ ([\d,]+) × \(1 \+ ([\d.]+)\)\^(\d+)$/.exec(expr);
  if (m) return n(m[1]) * (1 + n(m[2])) ** n(m[3]);
  m = /^₹ ([\d,]+) × \(1 \+ ([\d.]+) × (\d+)\)$/.exec(expr);
  if (m) return n(m[1]) * (1 + n(m[2]) * n(m[3]));
  m = /^₹ ([\d,]+) × \(1 \+ ([\d.]+)\) × (\d+)$/.exec(expr);
  if (m) return n(m[1]) * (1 + n(m[2])) * n(m[3]);
  m = /^₹ ([\d,]+) × ([\d.]+) × (\d+)$/.exec(expr);
  if (m) return n(m[1]) * n(m[2]) * n(m[3]);
  return NaN;
}

export const ruleIdentifyFormulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('rule-identify-formula', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const scheme = rng.pick<Scheme>(['simple', 1, 2, 4, 12]);
    const p = rng.step(10000, 200000, 5000);
    const n = rng.int(2, 5);
    const rates: Record<string, number[]> = {
      simple: range(4, 15),
      1: range(4, 15),
      2: [5, 6, 7, 8, 9, 10, 12],
      4: [4, 6, 8, 10, 12],
      12: [6, 9, 12, 15, 18],
    };
    const r = rng.pick(rates[String(scheme)] as number[]);
    const yearly = r / 100;
    let correct: string;
    let errors: CommonError<string>[];
    let basis: string;
    if (scheme === 'simple') {
      basis = SIMPLE;
      correct = simpleExpr(p, yearly, n);
      errors = [
        err(powerExpr(p, yearly, n), 'Compounded the interest although it is simple.', 'Simple interest is earned on the original principal only, so the growth is 1 + rate × time, not a power.', true),
        err(`₹ ${count(p)} × ${dec(yearly)} × ${n}`, 'Wrote the interest, not the amount.', 'The amount adds the principal back to the interest.'),
        err(`₹ ${count(p)} × (1 + ${dec(yearly)}) × ${n}`, 'Multiplied one year’s amount by the number of years.', 'That counts the principal once for every year; the principal is repaid only once.'),
        err(simpleExpr(p, r, n), 'Did not divide the rate by 100.', `${r}% is ${dec(yearly)} as a decimal.`),
      ];
    } else {
      const m = scheme;
      basis = compounded(m);
      correct = powerExpr(p, yearly / m, m * n);
      errors =
        m === 1
          ? [
              err(simpleExpr(p, yearly, n), 'Used simple interest although the interest is compounded.', 'Compound interest is earned on interest too, so the growth factor is raised to the power of the years.', true),
              err(powerExpr(p, yearly / 2, 2 * n), 'Treated the interest as compounded half-yearly.', 'The question says the interest is compounded annually, once a year.'),
              err(powerExpr(p, r, n), 'Did not divide the rate by 100.', `${r}% is ${dec(yearly)} as a decimal.`),
            ]
          : [
              err(powerExpr(p, yearly, m * n), `Did not divide the yearly rate by ${m}.`, `Interest is added every ${m === 2 ? 'half-year' : m === 4 ? 'quarter' : 'month'}, so each period earns ${r}% ÷ ${m}.`, true),
              err(powerExpr(p, yearly / m, n), `Did not multiply the years by ${m}.`, `There are ${m} conversion periods in each year, so ${m * n} in ${years(n)}.`),
              err(powerExpr(p, yearly, n), 'Ignored how often the interest is compounded.', `The interest is compounded ${FREQUENCY[m]}, not once a year.`),
              err(simpleExpr(p, yearly, n), 'Used simple interest although the interest is compounded.', 'Compound interest is earned on interest too.'),
            ];
    }
    const text = rng.pick([
      `${who} deposits ${rupees(p)} for ${years(n)} at ${yearRate(r)}. Which expression gives the amount at the end?`,
      `${rng.pick(TRADERS)} borrows ${rupees(p)} for ${years(n)} at ${yearRate(r)}. Which expression gives the amount to be repaid at the end?`,
      `A sum of ${rupees(p)} is lent by ${who} for ${years(n)} at ${yearRate(r)}. Pick the expression for the amount due at the end.`,
    ]);
    const working =
      scheme === 'simple'
        ? [{ title: 'Simple interest', text: `Amount = P × (1 + rate × time) = ${correct}` }]
        : scheme === 1
          ? [
              { title: 'Rate as a decimal', text: `${r}% = ${dec(yearly)}, added once a year for ${years(n)}` },
              { title: 'Amount', text: correct },
            ]
          : [
            { title: 'Rate per period', text: `${r}% ÷ ${scheme} = ${roundTo(r / scheme, 4)}% = ${dec(yearly / scheme)}` },
            { title: 'Number of periods', text: `${n} × ${scheme} = ${n * scheme}` },
            { title: 'Amount', text: correct },
          ];
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [basis, NO_WITHDRAWAL],
      hints: ['Is the interest simple or compounded, and how often is it added?', 'For compounding, divide the yearly rate by the periods in a year and multiply the years by them.'],
      working,
      explanation: `The amount is ${correct}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const said = [q.prompt.text, ...q.conventions].join(' ');
    const p = readNumber(/₹ [\d,]+/.exec(q.prompt.text)?.[0]);
    const n = readNumber(/for (\d+) years/.exec(q.prompt.text)?.[1]);
    const r = readNumber(/at ([\d.]+)% a year/.exec(q.prompt.text)?.[1]);
    const m = frequencyIn(said);
    const expected = /Interest is simple/.test(said) ? p + simpleInterest(p, r, n) : m === null ? NaN : compoundAmount(p, r, n, m);
    // The engine's value must match the chosen expression and no other offered expression.
    const values = q.options.map((o) => ({ id: o.id, v: evaluate(o.text) }));
    const hits = values.filter((x) => near(x.v, expected, 1e-6 * expected));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};
