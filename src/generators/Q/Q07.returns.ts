/**
 * Q07 return templates: why interest is charged and the three rates (c5), and CAGR (c6). Real rates
 * use nominal − inflation throughout, the rule the course teaches and every question prints. Roots
 * that a plain calculator cannot take are printed; square roots are left to the calculator.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { effectiveRate } from '@/engine/finance/interest';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  CAGR_RULE,
  COUNT,
  count,
  FIRMS,
  PERCENT,
  RATE_2DP,
  REAL_RULE,
  ROOT_GIVEN,
  answerText,
  err,
  f4,
  mcqMeta,
  near,
  numericMcq,
  person,
  r4,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  rupeesIn,
  shows,
  termsTemplate,
  textMcq,
  withRetries,
  yearRate,
  years,
  type McqBody,
  type Term,
} from './Q07.shared';
import { principalFor } from './Q05.shared';
import { growBySteps } from './Q06.math';
import type { Rng } from '../rng';

const p2 = (x: number) => `${roundTo(x, 2).toFixed(2)}%`;

// ---------------------------------------------------------------- c5: words

const REASONS: Term[] = [
  { term: 'Time value of money', definition: 'Money in hand today can do more than the same sum promised later, so a lender who waits asks to be paid for waiting.', confused: 'Opportunity cost' },
  { term: 'Opportunity cost', definition: 'Money lent to one borrower cannot earn a return elsewhere, so the lender gives up the other uses of it.', confused: 'Time value of money' },
  { term: 'Inflation', definition: 'Prices rise while the loan runs, so the money repaid buys less than the money lent.', confused: 'Risk factor' },
  { term: 'Liquidity preference', definition: 'Cash in hand is valued above assets that are slow or costly to sell, so a lender asks to be paid for giving it up.', confused: 'Opportunity cost' },
  { term: 'Risk factor', definition: 'A borrower may default on the loan, so the lender asks for a higher rate for taking that chance.', confused: 'Inflation' },
];

export const reasonsTemplate = termsTemplate('why-interest-is-charged', 'c5', REASONS);

const RATE_WORDS: Term[] = [
  { term: 'Nominal rate', definition: 'The stated rate of interest on a bond, loan or deposit, before allowing for inflation or compounding.', confused: 'Effective rate' },
  { term: 'Real rate', definition: 'The rate an investor gets after inflation is taken into account.', confused: 'Nominal rate' },
  { term: 'Effective rate', definition: 'The true yearly rate once interest added several times within the year has been counted.', confused: 'Nominal rate' },
  { term: 'Compound annual growth rate', definition: 'The smoothed yearly rate that would take a beginning value to an end value over a period.', confused: 'Effective rate' },
];

export const rateWordsTemplate = termsTemplate('rate-words', 'c5', RATE_WORDS);

// ---------------------------------------------------------------- c5: real, nominal and inflation

export const realRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-rate', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const mode = rng.pick(['real', 'nominal', 'inflation'] as const);
    const inf = rng.pick([2, 2.5, 3, 3.5, 4, 4.5]);
    const real = rng.pick([4.5, 5, 5.5, 6, 6.5]);
    const nom = roundTo(real + inf, 2);
    const facts = {
      real: `A deposit offers ${who} a nominal rate of ${nom}% a year while inflation runs at ${inf}% a year. What is the real rate of return?`,
      nominal: `${who} wants a real return of ${real}% a year, and inflation is expected at ${inf}% a year. What nominal rate must a deposit pay?`,
      inflation: `A bond pays ${who} a nominal rate of ${nom}% a year, and the real rate works out at ${real}% a year. What is the inflation rate?`,
    }[mode];
    const answer = mode === 'real' ? real : mode === 'nominal' ? nom : inf;
    const errors: CommonError<number>[] =
      mode === 'real'
        ? [
            err(nom + inf, 'Added inflation to the nominal rate.', 'Inflation lowers what the return can buy, so it is taken off.', true),
            err(nom, 'Gave the nominal rate.', 'The real rate allows for inflation.'),
            err(inf, 'Gave the inflation rate.', 'The real rate is what is left after inflation.'),
            err(nom * (1 - inf / 100), 'Took inflation as a percentage of the nominal rate.', 'Inflation is taken off in percentage points.'),
          ]
        : mode === 'nominal'
          ? [
              err(real - inf, 'Took inflation off the real rate.', 'The nominal rate must cover inflation as well as the real return, so it is added.', true),
              err(real, 'Gave the real rate.', 'The nominal rate must also cover inflation.'),
              err(inf, 'Gave the inflation rate.', 'The nominal rate must also give the real return.'),
              err(real * (1 + inf / 100), 'Took inflation as a percentage of the real rate.', 'Inflation is added in percentage points.'),
            ]
          : [
              err(nom + real, 'Added the two rates.', 'Inflation is the gap between the nominal and the real rate.', true),
              err(nom, 'Gave the nominal rate.', 'Inflation is the gap between the two rates.'),
              err(real, 'Gave the real rate.', 'Inflation is the gap between the two rates.'),
              err(inf / 2, 'Halved the gap between the two rates.', 'Inflation is the whole gap between the nominal and the real rate.'),
            ];
    return numericMcq(rng, {
      prompt: rich(facts),
      conventions: [REAL_RULE, RATE_2DP],
      hints: ['Nominal rate = real rate + inflation.', 'Rearrange for the rate asked.'],
      working: [{ title: 'Rule', text: `${nom}% = ${real}% + ${inf}%, so the rate asked is ${p2(answer)}` }],
      explanation: `Nominal ${nom}% = real ${real}% + inflation ${inf}%.`,
      answer,
      errors,
      format: PERCENT,
    });
  }),
  verify(q) {
    const rates = [...q.prompt.text.matchAll(/([\d.]+)% a year/g)].map((m) => Number(m[1]));
    const [a, b] = rates;
    if (a === undefined || b === undefined) return false;
    return shows(q, /What nominal rate/.test(q.prompt.text) ? a + b : a - b);
  },
};

export const effectiveRealTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-rate-from-effective', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.pick<2 | 4>([2, 4]);
    const r = rng.pick([6, 7, 8, 9, 10, 12]);
    const inf = rng.pick([2, 2.5, 3, 3.5, 4]);
    const e = roundSafe(effectiveRate(r, m), 2);
    if (e === null) return null;
    const answer = roundTo(e - inf, 2);
    const word = m === 2 ? 'half-yearly' : 'quarterly';
    return numericMcq(rng, {
      prompt: rich(`A deposit pays ${who} ${yearRate(r)}, compounded ${word}, while inflation is ${inf}% a year. What is the real return a year, taking the effective rate as the return?`),
      conventions: ['Real rate of return = effective yearly rate − inflation rate.', 'Round the effective rate to two decimal places before taking off inflation.'],
      hints: ['First find the effective rate: (1 + i/m)^m − 1.', 'Then take off inflation.'],
      working: [
        { title: 'Effective rate', text: `(1 + ${roundTo(r / m / 100, 6)})^${m} − 1 = ${p2(e)}` },
        { title: 'Real return', text: `${p2(e)} − ${inf}% = ${p2(answer)}` },
      ],
      explanation: `Compounding lifts ${r}% to ${p2(e)}; inflation takes that down to ${p2(answer)}.`,
      answer,
      errors: [
        err(r - inf, 'Used the quoted rate as the return.', 'The return here is the effective rate, which allows for compounding within the year.', true),
        err(e, 'Left out inflation.', 'The real return is what is left after inflation.'),
        err(e + inf, 'Added inflation.', 'Inflation is taken off.'),
        err(effectiveRate(r - inf, m), 'Took inflation off before compounding.', 'Work out the effective rate on the quoted rate first.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const r = readNumber(/([\d.]+)% a year, compounded/.exec(t)?.[1]);
    const inf = readNumber(/inflation is ([\d.]+)%/.exec(t)?.[1]);
    const m = /half-yearly/.test(t) ? 2 : 4;
    return shows(q, roundTo(growBySteps(100, r / m, m) - 100, 2) - inf);
  },
};

/** Pairs of a higher quoted rate compounded rarely and a lower one compounded often. */
function depositPairs(lowerWins: boolean, steps: number[]) {
  const out: { hi: number; mHi: 1 | 2; lo: number; mLo: 4 | 12 }[] = [];
  for (let lo = 6; lo <= 10; lo += 0.25) {
    for (const s of steps) {
      for (const mHi of [1, 2] as const) {
        for (const mLo of [4, 12] as const) {
          const gap = roundTo(effectiveRate(lo + s, mHi), 2) - roundTo(effectiveRate(lo, mLo), 2);
          if (lowerWins ? gap <= -0.05 : gap >= 0.05) out.push({ hi: lo + s, mHi, lo, mLo });
        }
      }
    }
  }
  return out;
}
const LOWER_WINS = depositPairs(true, [0.25, 0.5]);
const HIGHER_WINS = depositPairs(false, [0.75, 1]);
const WORD = { 1: 'annually', 2: 'half-yearly', 4: 'quarterly', 12: 'monthly' } as const;
const DEP_RE = /Deposit ([XY]) pays ([\d.]+)% a year compounded (annually|half-yearly|quarterly|monthly)/g;

export const compareRealTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-return-compare-deposits', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const lowerWins = rng.bool(0.6);
    const { hi, mHi, lo, mLo } = rng.pick(lowerWins ? LOWER_WINS : HIGHER_WINS);
    const inf = rng.pick([3, 3.5, 4, 4.5, 5]);
    const [xHi, xLo] = rng.shuffle(['X', 'Y']) as [string, string];
    const eHi = roundTo(effectiveRate(hi, mHi), 2);
    const eLo = roundTo(effectiveRate(lo, mLo), 2);
    const [w, l, eW, eL, nomW] = lowerWins ? [xLo, xHi, eLo, eHi, lo] : [xHi, xLo, eHi, eLo, hi];
    const say = (d: string, x: number) => `Deposit ${d}, ${p2(x)}`;
    const lines = rng.shuffle([`Deposit ${xHi} pays ${hi}% a year compounded ${WORD[mHi]}`, `Deposit ${xLo} pays ${lo}% a year compounded ${WORD[mLo]}`]);
    const errors: CommonError<string>[] = [
      err(
        say(l, eL - inf),
        lowerWins ? 'Compared the quoted rates.' : 'Assumed the deposit compounded more often always gives more.',
        `Effective rates decide: Deposit ${w} gives ${p2(eW)} and Deposit ${l} gives ${p2(eL)}.`,
        true,
      ),
      err(say(w, eW), 'Picked the right deposit but left out inflation.', 'The real return is what is left after inflation.'),
      err(say(w, nomW - inf), 'Picked the right deposit but used its quoted rate.', 'The return here is the effective rate.'),
      err(say(l, eL), 'Picked the wrong deposit and left out inflation.', `Effective rates decide, and inflation of ${inf}% comes off.`),
    ];
    return textMcq(rng, {
      prompt: rich(`${who} has two one-year deposits to choose from, while inflation is ${inf}% a year. ${lines[0]}. ${lines[1]}. Which deposit gives the higher real return, and what is that return?`),
      conventions: ['Real rate of return = effective yearly rate − inflation rate.', 'Round each effective rate to two decimal places before taking off inflation.'],
      hints: ['Quoted rates with different compounding cannot be compared directly.', 'Find each effective rate, then take off inflation.'],
      working: [
        { title: `Deposit ${xHi}`, text: `Effective rate ${p2(eHi)}; real return ${p2(eHi - inf)}` },
        { title: `Deposit ${xLo}`, text: `Effective rate ${p2(eLo)}; real return ${p2(eLo - inf)}` },
      ],
      explanation: `Deposit ${w} gives ${p2(eW - inf)} after inflation, more than Deposit ${l}’s ${p2(eL - inf)}.`,
      correct: say(w, eW - inf),
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const inf = readNumber(/inflation is ([\d.]+)%/.exec(t)?.[1]);
    const freq = { annually: 1, 'half-yearly': 2, quarterly: 4, monthly: 12 };
    const offers = [...t.matchAll(DEP_RE)].map((m) => {
      const f = freq[m[3] as keyof typeof freq];
      return { d: m[1] ?? '', e: roundTo(growBySteps(100, Number(m[2]) / f, f) - 100, 2) };
    });
    if (offers.length !== 2) return false;
    const best = offers.reduce((a, b) => (b.e > a.e ? b : a));
    return answerText(q) === `Deposit ${best.d}, ${p2(best.e - inf)}`;
  },
};

// ---------------------------------------------------------------- c6: CAGR

const WHOLE_RATES = [5, 6, 8, 10, 12, 15, 20, 25];

const rootText = (ratio: number, n: number) => `(${roundTo(ratio, 6)})^(1/${n}) = ${f4(ratio ** (1 / n))}`;
const fromRoot = (ratio: number, n: number) => (r4(ratio ** (1 / n)) - 1) * 100;

function endYear(rng: Rng): number {
  return rng.int(2023, 2025);
}

export const cagrTwoYearsTemplate: Template<McqQuestion> = {
  ...mcqMeta('cagr-two-years', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const g = rng.pick(WHOLE_RATES);
    const f = 1 + g / 100;
    const start = principalFor(rng, [f * f], 200000, 5000000, 10000);
    if (start === null) return null;
    const end = start * f * f;
    const last = endYear(rng);
    const growth = (end - start) / start;
    return numericMcq(rng, {
      prompt: rich(`The sales of ${firm} grew from ${rupees(start)} at the end of ${last - 2} to ${rupees(end)} at the end of ${last}. What is the compound annual growth rate?`),
      conventions: [CAGR_RULE, RATE_2DP],
      hints: ['End value ÷ beginning value, then the square root, because there are 2 years between the values.', 'Take off 1 and write as a percentage.'],
      working: [
        { title: 'Ratio', text: `${rupees(end)} ÷ ${rupees(start)} = ${roundTo(end / start, 6)}` },
        { title: 'CAGR', text: `√${roundTo(end / start, 6)} − 1 = ${roundTo(f - 1, 4)}, which is ${p2(g)}` },
      ],
      explanation: `Growing at ${g}% a year for 2 years takes ${rupees(start)} to ${rupees(end)}.`,
      answer: g,
      errors: [
        err((growth * 100) / 2, 'Halved the total growth.', 'That ignores compounding: the second year’s growth is on a larger figure.', true),
        err(growth * 100, 'Gave the growth over the whole period.', 'CAGR is a yearly rate.'),
        err((growth * 100) / 3, `Spread the growth evenly over 3 years, one for each of ${last - 2}, ${last - 1} and ${last}.`, `From the end of ${last - 2} to the end of ${last} is 2 years, and the growth compounds.`),
        err(((end - start) * 100) / (2 * end), 'Halved the total growth, measured on the end value.', 'Growth is measured from the beginning value, and it compounds.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const [start, end] = rupeesIn(q.prompt.text);
    if (start === undefined || end === undefined) return false;
    return near(growBySteps(start, readNumber(answerText(q)), 2), end, end * 1e-6);
  },
};

export const cagrInvestmentTemplate: Template<McqQuestion> = {
  ...mcqMeta('cagr-investment', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.pick([3, 5, 6, 7]);
    const ratio = rng.pick([1.4, 1.5, 1.6, 1.75, 1.8, 2, 2.25, 2.4, 2.5, 3]);
    const start = rng.step(50000, 2000000, 10000);
    const end = start * ratio;
    const answer = fromRoot(ratio, n);
    return numericMcq(rng, {
      prompt: rich(`${who} put ${rupees(start)} into a fund, and ${years(n)} later the holding was worth ${rupees(end)}, with nothing paid in or taken out. What is the compound annual growth rate? Take ${rootText(ratio, n)}.`),
      conventions: [CAGR_RULE, ROOT_GIVEN, RATE_2DP],
      hints: ['Ratio = end value ÷ beginning value.', `Take the root for ${years(n)}, then take off 1.`],
      working: [
        { title: 'Ratio', text: `${rupees(end)} ÷ ${rupees(start)} = ${ratio}` },
        { title: 'CAGR', text: `${rootText(ratio, n)}; ${f4(ratio ** (1 / n))} − 1 = ${roundTo(answer / 100, 4)}, which is ${p2(answer)}` },
      ],
      explanation: `The holding grew as if by ${p2(answer)} every year for ${years(n)}.`,
      answer,
      errors: [
        err(((ratio - 1) * 100) / n, 'Spread the total growth evenly over the years.', 'That ignores compounding: each year’s growth is on a larger figure.', true),
        err((ratio - 1) * 100, 'Gave the growth over the whole period.', 'CAGR is a yearly rate.'),
        err(((ratio - 1) * 100) / (n * ratio), 'Spread the growth over the years and measured it on the end value.', 'Growth is measured from the beginning value, with compounding.'),
        err((ratio ** (1 / (n - 1)) - 1) * 100, 'Counted one year too few.', `The holding ran for ${years(n)}.`),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [start, end] = rupeesIn(t);
    const n = readNumber(/and (\d+) years later/.exec(t)?.[1]);
    if (start === undefined || end === undefined) return false;
    return Math.abs(growBySteps(start, readNumber(answerText(q)), n) - end) <= end * 0.0006 * n;
  },
};

export const cagrTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('cagr-from-yearly-figures', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const n = rng.pick([3, 4, 5]);
    const ratio = rng.pick([1.4, 1.5, 1.6, 1.75, 1.8, 2, 2.2, 2.4, 2.5, 3]);
    const start = rng.step(500000, 5000000, 100000);
    const end = start * ratio;
    const first = 2025 - n - rng.int(0, 2);
    const path = [start];
    for (let k = 1; k < n; k++) {
      const trend = start * ratio ** (k / n);
      path.push(roundTo((trend * rng.pick([0.94, 0.97, 1, 1.03, 1.06])) / 10000, 0) * 10000);
    }
    path.push(end);
    for (let k = 1; k <= n; k++) if ((path[k] as number) <= (path[k - 1] as number)) return null;
    const steps = path.slice(1).map((v, k) => (v / (path[k] as number) - 1) * 100);
    const average = steps.reduce((s, x) => s + x, 0) / n;
    const answer = fromRoot(ratio, n);
    return numericMcq(rng, {
      prompt: rich(`The table shows the revenue of ${firm} at each year end. What is the compound annual growth rate from the first figure to the last? Take ${rootText(ratio, n)} and ${rootText(ratio, n + 1)}.`, [
        table(['Year end', 'Revenue'], path.map((v, k) => [String(first + k), rupees(v)])),
      ]),
      conventions: [CAGR_RULE, ROOT_GIVEN, RATE_2DP],
      hints: ['Count the gaps between the year ends, not the figures.', 'Only the first and last figures are needed.'],
      working: [
        { title: 'Number of years', text: `${first + n} − ${first} = ${n}` },
        { title: 'Ratio', text: `${rupees(end)} ÷ ${rupees(start)} = ${ratio}` },
        { title: 'CAGR', text: `${rootText(ratio, n)}, so CAGR = ${p2(answer)}` },
      ],
      explanation: `There are ${n + 1} figures but only ${n} years of growth between them, so the CAGR is ${p2(answer)}.`,
      answer,
      errors: [
        err(fromRoot(ratio, n + 1), `Counted ${n + 1} years, one for each figure.`, `${n + 1} year-end figures have ${n} yearly gaps.`, true),
        err(average, 'Averaged the yearly growth rates.', 'An average of yearly rates ignores compounding and overstates the steady rate.'),
        err(((ratio - 1) * 100) / n, 'Spread the total growth evenly over the years.', 'That ignores compounding.'),
        err(((ratio - 1) * 100) / (n + 1), `Spread the total growth evenly over ${n + 1} years.`, `${n + 1} year-end figures have ${n} yearly gaps, and the growth compounds.`),
        err((ratio - 1) * 100, 'Gave the growth over the whole period.', 'CAGR is a yearly rate.'),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const start = readNumber(rows[0]?.[1]);
    const end = readNumber(rows.at(-1)?.[1]);
    const n = rows.length - 1;
    return Math.abs(growBySteps(start, readNumber(answerText(q)), n) - end) <= end * 0.0006 * n;
  },
};

export const cagrForecastTemplate: Template<McqQuestion> = {
  ...mcqMeta('cagr-forecast', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const g = rng.pick([5, 10, 12, 15, 20, 25]);
    const f = 1 + g / 100;
    const k = rng.pick([1, 2]);
    const start = principalFor(rng, [f * f, f ** (2 + k), f ** k], 100000, 5000000, 10000);
    if (start === null) return null;
    const now = start * f * f;
    const answer = now * f ** k;
    const rise = (now - start) / 2;
    return numericMcq(rng, {
      prompt: rich(`The yearly sales of ${firm} rose from ${count(start)} units to ${count(now)} units in the last 2 years. If the same compound annual growth rate continues, what will its yearly sales be ${years(k)} from now, in units?`),
      conventions: [CAGR_RULE, 'The growth rate stays the same in the years ahead.'],
      hints: ['First find the CAGR with the square root.', `Then grow the present figure for ${years(k)}.`],
      working: [
        { title: 'CAGR', text: `√(${roundTo(now / start, 6)}) − 1 = ${g}%` },
        { title: 'Forecast', text: `${count(now)} × (${roundTo(f, 2)})^${k} = ${count(answer)}` },
      ],
      explanation: `At ${g}% a year, yearly sales reach ${count(answer)} units in ${years(k)}.`,
      answer,
      errors: [
        err(now + k * rise, 'Added the same number of units every year.', 'A compound rate grows on a larger figure each year.', true),
        err(now * (1 + (k * g) / 100), `Took ${k} × ${g}% of the present figure.`, 'Each year’s growth is on that year’s opening figure, so the growth compounds.'),
        err(start * f ** k, 'Grew the old figure instead of the present one.', 'The forecast starts from the latest figure.'),
        err(now * f ** (k + 1), 'Grew the present figure for one year too many.', `The forecast is ${years(k)} ahead.`),
        err(now + k * start * (g / 100), 'Took the yearly rise on the old figure.', 'Each year’s growth is on that year’s opening figure.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const nums = [...q.prompt.text.matchAll(/(\d[\d,]*) units to (\d[\d,]*) units/g)][0];
    const a = readNumber(nums?.[1]);
    const b = readNumber(nums?.[2]);
    const k = readNumber(/be (\d+) years? from now/.exec(q.prompt.text)?.[1]);
    return shows(q, b * Math.sqrt(b / a) ** k);
  },
};

export const cagrAgainstAverageTemplate: Template<McqQuestion> = {
  ...mcqMeta('cagr-against-average', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.pick([2, 3]);
    const up = rng.pick([20, 25, 30, 40, 50, 60]);
    const down = rng.pick([5, 10, 15, 20, 25]);
    const third = rng.pick([10, 15, 20, 30]);
    const yearly = n === 2 ? [up, -down] : [up, -down, third];
    const ratio = roundTo(yearly.reduce((v, x) => v * (1 + x / 100), 1), 6);
    if (ratio < 1.03) return null;
    const answer = fromRoot(ratio, n);
    const sum = yearly.reduce((s, x) => s + x, 0);
    const start = rng.step(50000, 1000000, 10000);
    const label = (x: number) => (x >= 0 ? `+${x}%` : `−${-x}%`);
    return numericMcq(rng, {
      prompt: rich(`${who} put ${rupees(start)} in a fund whose yearly returns are shown below, each year’s return on the value at the start of that year. What is the compound annual growth rate over the ${years(n)}?${n === 3 ? ` Take ${rootText(ratio, 3)}.` : ''}`, [
        table(['Year', ...yearly.map((_, k) => String(k + 1))], [['Return', ...yearly.map(label)]]),
      ]),
      conventions: [CAGR_RULE, ...(n === 3 ? [ROOT_GIVEN] : []), RATE_2DP],
      hints: ['Multiply the yearly growth factors to get end value ÷ beginning value.', n === 2 ? 'Take the square root, then take off 1.' : 'Take the cube root, then take off 1.'],
      working: [
        { title: 'Ratio', text: `${yearly.map((x) => roundTo(1 + x / 100, 2)).join(' × ')} = ${ratio}` },
        { title: 'CAGR', text: `${ratio}^(1/${n}) − 1 = ${roundTo(answer / 100, 4)}, which is ${p2(answer)}` },
      ],
      explanation: `The plain average of the returns is ${p2(sum / n)}, but the money actually grew at ${p2(answer)} a year, because a fall works on a larger sum than the rise before it.`,
      answer,
      errors: [
        err(sum / n, 'Averaged the yearly returns.', 'A plain average ignores compounding; it overstates the growth when returns swing.', true),
        err((ratio - 1) * 100, 'Gave the growth over the whole period.', 'CAGR is a yearly rate.'),
        err(((ratio - 1) * 100) / n, 'Spread the total growth evenly over the years.', 'That ignores compounding.'),
        err(sum, 'Added the yearly returns.', 'Returns compound; they do not add.'),
        err((ratio ** (1 / (n + 1)) - 1) * 100, 'Counted one year too many.', `The fund ran for ${years(n)}.`),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const row = rowNumbers(q);
    const cells = q.prompt.tables?.[0]?.rows[0] ?? [];
    let v = 1;
    for (const c of cells.slice(1)) v *= 1 + (c.startsWith('−') ? -readNumber(c) : readNumber(c)) / 100;
    const n = row.length - 1;
    return Math.abs((1 + readNumber(answerText(q)) / 100) ** n - v) < 0.001 * n;
  },
};
