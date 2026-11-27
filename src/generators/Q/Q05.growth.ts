/**
 * Q05 growth templates (c6): reducing-balance depreciation, the time to double or triple with
 * logarithms, and town population growth. Each verify steps year by year, or uses natural logs where
 * the question prints base-10 logs, so it never repeats the generator's route.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { compoundAmount, reducingBalanceValue, type Compounding } from '@/engine/finance/interest';
import { formatPercent, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import {
  COUNT,
  PERCENT,
  RUPEES,
  TOWNS,
  YEARS,
  answerText,
  compounded,
  count,
  err,
  frequencyIn,
  growBySteps,
  mcqMeta,
  near,
  numericMcq,
  person,
  principalFor,
  readNumber,
  roundSafe,
  rowNumbers,
  rupees,
  shows,
  yearRate,
  years,
  withRetries,
  type McqBody,
} from './Q05.shared';

/** Owners and the assets they would plausibly hold. */
const HOLDINGS: { owner: string; assets: string[] }[] = [
  { owner: 'Patil Printing Press', assets: ['a printing machine', 'a paper cutting machine', 'a diesel generator'] },
  { owner: 'Ganga Roadways', assets: ['a goods truck', 'a delivery van', 'a forklift'] },
  { owner: 'Nilgiri Bakers', assets: ['a baking oven', 'a dough mixer', 'a delivery van'] },
  { owner: 'Deccan Diagnostics', assets: ['an X-ray machine', 'an ultrasound machine', 'a set of office computers'] },
  { owner: 'Lotus Garments', assets: ['a power loom', 'an embroidery machine', 'a diesel generator'] },
  { owner: 'Thar Cold Storage', assets: ['a cold-storage unit', 'a refrigeration plant', 'a forklift'] },
  { owner: 'Shinde Farms', assets: ['a tractor', 'a water pump set', 'a power tiller'] },
  { owner: 'Kaveri Traders', assets: ['a delivery van', 'a set of office computers', 'a billing machine'] },
];

function holding(rng: Parameters<Template['generate']>[0]): { owner: string; asset: string } {
  const h = rng.pick(HOLDINGS);
  return { owner: h.owner, asset: rng.pick(h.assets) };
}

/** Decline period by period at `ratePct`: an iteration, not the closed form. */
function declineBySteps(value: number, ratePct: number, periods: number): number {
  let v = value;
  for (let i = 0; i < periods; i++) v -= (v * ratePct) / 100;
  return v;
}

const reducingConvention = (r: number) => `The value falls by ${r}% a year on the reducing balance, that is, on the value at the start of each year.`;

// ---------------------------------------------------------------- c6: value after reducing-balance depreciation

export const reducingBalanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('reducing-balance-value', 'c6', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const { owner, asset } = holding(rng);
    const r = rng.pick([5, 8, 10, 12, 15, 20]);
    const n = rng.int(2, 4);
    const f = 1 - r / 100;
    const cost = principalFor(rng, [f ** n, f ** (n - 1)], 50000, 1000000, 1000);
    if (cost === null) return null;
    const value = reducingBalanceValue(cost, r, n);
    const text = rng.pick([
      `${owner} buys ${asset} for the cost below. Its value falls each year on the reducing balance. What is it worth after ${years(n)}?`,
      `The value of ${asset} owned by ${owner} is written down each year on the reducing balance, at the rate below. Find its value at the end of ${years(n)}.`,
      `${owner} expects ${asset} to lose value on the reducing balance, as below. What will its value be after ${years(n)}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Cost', 'Rate of fall', 'Time'], [[rupees(cost), yearRate(r), years(n)]])]),
      conventions: [reducingConvention(r)],
      hints: [`Each year the value is multiplied by (1 − ${r}/100) = ${roundTo(f, 2)}.`, `Value = cost × ${roundTo(f, 2)}^${n}.`],
      working: [
        { title: 'Factor per year', text: `1 − ${r}/100 = ${roundTo(f, 2)}` },
        { title: 'Value', text: `${rupees(cost)} × ${roundTo(f, 2)}^${n} = ${rupees(value)}` },
      ],
      explanation: `On the reducing balance, each year takes ${r}% off a smaller value: ${rupees(cost)} falls to ${rupees(value)} in ${years(n)}.`,
      answer: value,
      errors: [
        err(cost * (1 - (n * r) / 100), `Took ${r}% of the cost off every year.`, 'On the reducing balance each year’s fall is worked out on the value at the start of that year, which keeps falling.', true),
        err(compoundAmount(cost, r, n), 'Grew the value instead of reducing it.', 'Depreciation lowers the value, so the factor is (1 − r/100), not (1 + r/100).'),
        err(cost - value, 'Gave the total fall in value.', 'The question asks for the value that remains.'),
        err(reducingBalanceValue(cost, r, n - 1), `Reduced the value for ${years(n - 1)} only.`, `The value falls in each of the ${n} years.`),
        err(reducingBalanceValue(cost, r, n + 1), `Reduced the value for ${years(n + 1)}.`, `The value falls for ${years(n)}, once in each year.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [cost, r, n] = rowNumbers(q);
    if (cost === undefined || r === undefined || n === undefined) return false;
    return shows(q, declineBySteps(cost, r, n));
  },
};

// ---------------------------------------------------------------- c6: time to double or triple, with logs

const LOG_OF: Record<2 | 3, string> = { 2: '0.3010', 3: '0.4771' };

interface DoublingCase {
  k: 2 | 3;
  m: 1 | 2;
  r: number;
  /** Growth factor per period, as printed. */
  g: number;
  logG: number;
  /** Periods from the printed logs. */
  periods: number;
  /** Years to one decimal place. */
  answer: number;
}

/**
 * Every multiple, compounding and rate whose time to one decimal place comes out the same from the
 * printed four-decimal logs and from exact logs, and is not near a rounding boundary.
 */
const DOUBLING_CASES: DoublingCase[] = ([2, 3] as const).flatMap((k) =>
  ([1, 2] as const).flatMap((m) =>
    (m === 1 ? [5, 6, 8, 9, 10, 12, 15, 20] : [6, 8, 9, 10, 12]).flatMap((r) => {
      const g = roundTo(1 + r / (100 * m), 4);
      const logG = roundTo(Math.log10(g), 4);
      const periods = Number(LOG_OF[k]) / logG;
      const answer = roundSafe(periods / m, 1, 0.1);
      const exact = roundSafe(Math.log10(k) / (m * Math.log10(g)), 1, 0.1);
      return answer !== null && answer === exact ? [{ k, m, r, g, logG, periods, answer }] : [];
    }),
  ),
);

export const doublingLogTemplate: Template<McqQuestion> = {
  ...mcqMeta('ci-time-from-doubling-log', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const { k, m, r, g, logG, periods, answer } = rng.pick(DOUBLING_CASES);
    const logK = Number(LOG_OF[k]);
    const p = rng.step(10000, 500000, 5000);
    const goal = k === 2 ? 'double' : 'become three times as large';
    const text = rng.pick([
      `${who} invests ${rupees(p)} at ${yearRate(r)}, interest compounded ${m === 1 ? 'annually' : 'half-yearly'}. In how many years will the money ${goal}?`,
      `A deposit of ${rupees(p)} made by ${who} earns ${yearRate(r)}, interest compounded ${m === 1 ? 'annually' : 'half-yearly'}. How long will it take to ${goal}?`,
    ]);
    const logLine = `Use log ${k} = ${LOG_OF[k]} and log ${g} = ${logG.toFixed(4)}.`;
    const errors: CommonError<number>[] = [
      err(((k - 1) * 100) / r, 'Used simple interest.', 'The interest is compounded, so the money grows by a factor each period and logs are needed.', true),
      err(logK / (r / 100), `Divided log ${k} by the rate instead of by log ${g}.`, `The growth factor per period is ${g}, so divide by log ${g}.`),
      err((k * 100) / r, 'Used the final amount as the interest in the simple-interest formula.', `To ${goal}, the interest needed is ${k - 1} times the principal.`),
      ...(m === 2
        ? [err(periods, 'Gave the number of half-years.', 'Each year has two half-years, so divide by 2.'), err(logK / roundTo(Math.log10(1 + r / 100), 4), 'Compounded once a year.', 'The interest is compounded half-yearly.')]
        : []),
      ...(k === 3 ? [err(Number(LOG_OF[2]) / (m * logG), 'Used log 2, the doubling figure.', 'Tripling needs log 3.')] : []),
    ];
    return numericMcq(rng, {
      prompt: rich(`${text} ${logLine}`),
      conventions: [compounded(m), 'Give the answer in years, correct to one decimal place.'],
      hints: [`(${g})^n = ${k}, where n is the number of ${m === 1 ? 'years' : 'half-years'}.`, `n = log ${k} ÷ log ${g}.`],
      working: [
        { title: 'Equation', text: `${rupees(p)} × (${g})^n = ${k} × ${rupees(p)}, so (${g})^n = ${k}` },
        { title: 'Logs', text: `n = ${LOG_OF[k]} ÷ ${logG.toFixed(4)} = ${roundTo(periods, 3)} ${m === 1 ? 'years' : 'half-years'}` },
        ...(m === 2 ? [{ title: 'In years', text: `${roundTo(periods, 3)} ÷ 2 = ${roundTo(periods / 2, 3)}, about ${answer.toFixed(1)} years` }] : []),
      ],
      explanation: `The money ${k === 2 ? 'doubles' : 'triples'} in about ${answer.toFixed(1)} years.`,
      answer,
      errors,
      format: YEARS,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const k = /double/.test(t) ? 2 : 3;
    const r = readNumber(/([\d.]+)% a year/.exec(t)?.[1]);
    const m = frequencyIn(t) as Compounding | null;
    if (m === null) return false;
    // Natural logs here, base-10 logs in the question: the same time by another route.
    return shows(q, Math.log(k) / (m * Math.log(1 + r / (100 * m))));
  },
};

// ---------------------------------------------------------------- c6: population growth

export const populationTemplate: Template<McqQuestion> = {
  ...mcqMeta('population-growth', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const town = rng.pick(TOWNS);
    const r = rng.pick([2, 2.5, 3, 4, 5, 6, 8, 10]);
    const n = rng.pick([2, 3]);
    const f = 1 + r / 100;
    const past = rng.bool(0.4);
    const start = principalFor(rng, [f ** n, f ** (n - 1)], 50000, 900000, 1000);
    if (start === null) return null;
    const end = start * f ** n;
    const year = rng.int(2022, 2025);
    const answer = past ? start : end;
    const text = past
      ? `The population of ${town} is ${count(end)} in ${year} and has grown by ${formatPercent(r)} a year over the previous ${years(n)}, each year on the population at the start of that year. What was it ${years(n)} earlier, in ${year - n}?`
      : `The population of ${town} is ${count(start)} in ${year} and is expected to grow by ${formatPercent(r)} a year, each year on the population at the start of that year. What will it be ${years(n)} later, in ${year + n}?`;
    const errors: CommonError<number>[] = past
      ? [
          err(end * (1 - r / 100) ** n, `Took ${formatPercent(r)} off the present population each year.`, `Growth multiplied by (1 + ${r}/100) each year; to go back, divide by that factor.`, true),
          err(end / (1 + (n * r) / 100), 'Worked back as if the growth were the same number of people each year.', 'Each year’s growth is on a larger population, so it compounds.'),
          err(end * (1 - (n * r) / 100), `Took ${n} × ${formatPercent(r)} of the present population off.`, 'Growth was worked out on each year’s starting population, not on the present one.'),
          err(end / f ** (n - 1), `Worked back ${years(n - 1)} only.`, `The question goes back ${years(n)}.`),
        ]
      : [
          err(start * (1 + (n * r) / 100), 'Added the same number of people every year.', 'Each year’s growth is on the population at the start of that year, which keeps rising.', true),
          err(end - start, 'Gave the increase, not the population.', 'The question asks for the population.'),
          err(start * f ** (n - 1), `Grew the population for ${years(n - 1)} only.`, `${year + n} is ${years(n)} after ${year}.`),
          err(start * (1 - r / 100) ** n, 'Treated the growth as a fall.', 'The population is growing, so the factor is (1 + r/100).'),
        ];
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['The growth rate stays the same every year.'],
      hints: [past ? `Present population = earlier population × (1 + ${r}/100)^${n}.` : `Population after ${years(n)} = present population × (1 + ${r}/100)^${n}.`],
      working: [
        { title: 'Growth factor', text: `(1 + ${r}/100)^${n} = ${roundTo(f ** n, 6)}` },
        { title: past ? 'Earlier population' : 'Later population', text: past ? `${count(end)} ÷ ${roundTo(f ** n, 6)} = ${count(start)}` : `${count(start)} × ${roundTo(f ** n, 6)} = ${count(end)}` },
      ],
      explanation: past
        ? `${count(start)} growing at ${formatPercent(r)} a year for ${years(n)} reaches ${count(end)}.`
        : `${count(start)} grows to ${count(end)} in ${years(n)} at ${formatPercent(r)} a year.`,
      answer,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const known = readNumber(/is ([\d,]+) in/.exec(t)?.[1]);
    const r = readNumber(/by ([\d.]+)% a year/.exec(t)?.[1]);
    const n = readNumber(/(\d+) years?/.exec(t.slice(t.indexOf('a year')))?.[1]);
    const shown = readNumber(answerText(q));
    // Step the shown figure forward (or the known one forward) year by year.
    return /earlier/.test(t) ? near(growBySteps(shown, r, n), known, 1e-6 * known) : shows(q, growBySteps(known, r, n));
  },
};

// ---------------------------------------------------------------- c6: rate of reducing-balance depreciation

export const depreciationRateTemplate: Template<McqQuestion> = {
  ...mcqMeta('depreciation-find-rate', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const { owner, asset } = holding(rng);
    const r = rng.pick([5, 8, 10, 12, 15, 20]);
    const n = rng.pick([2, 3]);
    const f = 1 - r / 100;
    const cost = principalFor(rng, [f ** n], 50000, 1000000, 1000);
    if (cost === null) return null;
    const value = cost * f ** n;
    const text = rng.pick([
      `${owner} bought ${asset} for the cost below. After ${years(n)} it is valued as shown, the value having fallen on the reducing balance at a fixed yearly rate. What is that rate?`,
      `The value of ${asset} owned by ${owner} fell on the reducing balance, at the same rate every year, as shown below. Find the yearly rate.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Cost', 'Value later', 'Time'], [[rupees(cost), rupees(value), years(n)]])]),
      conventions: ['The value falls by the same percentage every year, on the value at the start of each year.'],
      hints: [`(1 − r/100)^${n} = value ÷ cost.`, `Take the ${n === 2 ? 'square' : 'cube'} root, then subtract from 1.`],
      working: [
        { title: 'Value ÷ cost', text: `${rupees(value)} ÷ ${rupees(cost)} = ${roundTo(value / cost, 6)}` },
        { title: `${n === 2 ? 'Square' : 'Cube'} root`, text: `${roundTo(value / cost, 6)}^(1/${n}) = ${roundTo(f, 4)}, so r = (1 − ${roundTo(f, 4)}) × 100 = ${r}%` },
      ],
      explanation: `A fall of ${r}% a year on the reducing balance takes ${rupees(cost)} to ${rupees(value)} in ${years(n)}.`,
      answer: r,
      errors: [
        err(((cost - value) * 100) / (cost * n), 'Spread the total fall evenly over the years, as a rate on cost.', 'That is a straight-line rate; on the reducing balance each year’s fall is on a smaller value.', true),
        err(((cost - value) * 100) / cost, 'Gave the total fall over the whole period.', `That covers ${years(n)}; the rate is per year.`),
        err(((cost / value) ** (1 / n) - 1) * 100, 'Treated it as growth from the later value back to the cost.', 'A fall of r% is measured on the value at the start of each year, not on the value after the fall.'),
        err(((cost - value) * 100) / (value * n), 'Spread the total fall evenly over the years, as a rate on the later value.', 'Each year’s fall is a percentage of that year’s opening value, so the rate comes from the root of value ÷ cost.'),
        err((1 - (value / cost) ** (1 / (n + 1))) * 100, `Took the ${n === 2 ? 'cube' : 'fourth'} root, counting one year too many.`, `The value fell for ${years(n)}, so take the ${n === 2 ? 'square' : 'cube'} root.`),
      ],
      format: PERCENT,
    });
  }),
  verify(q) {
    const [cost, value, n] = rowNumbers(q);
    if (cost === undefined || value === undefined || n === undefined) return false;
    return near(declineBySteps(cost, readNumber(answerText(q)), n), value, 1e-6 * cost);
  },
};

