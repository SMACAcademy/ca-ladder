/**
 * Q07 asset templates: leasing decisions (c7) and reducing-balance depreciation in finance form (c8).
 * Lease verifies discount each rental separately; depreciation verifies step year by year or use
 * natural logs where the question prints base-10 logs.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { discountBySteps, pvBySteps } from './Q06.math';
import {
  ASSETS,
  FACTORS_GIVEN,
  FACTOR_GIVEN,
  FIRMS,
  NEAREST_RUPEE,
  ON_OPENING,
  RENT_END,
  RUPEES,
  YEARLY,
  YEARS,
  YEARS_1DP,
  annuityFactor,
  answerText,
  discountFactor,
  err,
  f4,
  mcqMeta,
  numericMcq,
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
import type { Rng } from '../rng';

// ---------------------------------------------------------------- c7: words

const LEASE_WORDS: Term[] = [
  { term: 'Lessor', definition: 'The owner of an asset who lets another party use it for a period in return for rentals.', confused: 'Lessee' },
  { term: 'Lessee', definition: 'The party that uses an asset owned by another and pays rentals for it.', confused: 'Lessor' },
  { term: 'Lease rental', definition: 'The payment made for the use of an asset under a lease.', confused: 'Lease period' },
  { term: 'Lease period', definition: 'The defined time for which an asset may be used under a lease.', confused: 'Lease rental' },
];

export const leaseTermsTemplate = termsTemplate('lease-terms', 'c7', LEASE_WORDS);

const RATES = [8, 10, 12, 14, 15];

interface LeaseCase {
  firm: string;
  asset: string;
  r: number;
  n: number;
  A: number;
  rent: number;
  cost: number;
  pv: number;
}

/** A cost and rental whose present value sits a clear margin above or below the cost. */
function leaseCase(rng: Rng): LeaseCase | null {
  const r = rng.pick(RATES);
  const n = rng.int(3, 8);
  const A = annuityFactor(r, n);
  const cost = rng.step(200000, 3000000, 10000);
  const rent = roundTo(((cost * rng.pick([0.92, 0.95, 0.97, 1.03, 1.05, 1.08])) / A) / 1000, 0) * 1000;
  const pv = roundSafe(rent * A, 0);
  if (pv === null || Math.abs(pv - cost) < 0.015 * cost) return null;
  return { firm: rng.pick(FIRMS), asset: rng.pick(ASSETS), r, n, A, rent, cost, pv };
}

const factorText = (r: number, n: number, A: number) => `Take the annuity factor at ${r}% for ${n} years as ${f4(A)}.`;
const FACTOR_RE = /annuity factor at [\d.]+% for \d+ years as (\d+\.\d+)/;
const leaseTable = (c: LeaseCase, first: string) => table([first, 'Yearly rental', 'Lease period', 'Rate'], [[rupees(c.cost), rupees(c.rent), years(c.n), yearRate(c.r)]]);

// ---------------------------------------------------------------- c7: is the lease good for the lessor?

const FAVOUR = 'Favourable to the lessor';
const NOT_FAVOUR = 'Not favourable to the lessor';
const lessorSay = (pv: number, cost: number) => `${pv > cost ? FAVOUR : NOT_FAVOUR}: present value ${rupees(roundTo(pv, 0))}`;

export const lessorTemplate: Template<McqQuestion> = {
  ...mcqMeta('lease-favourable-to-lessor', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = leaseCase(rng);
    if (c === null) return null;
    const { firm, asset, r, n, A, rent, cost, pv } = c;
    const flipped = `${pv > cost ? NOT_FAVOUR : FAVOUR}: present value ${rupees(pv)}`;
    // On some seeds the true figure is not repeated with the decision reversed, so it cannot be spotted by its twin.
    const reversed = rng.bool();
    const errors: CommonError<string>[] = [
      ...(reversed ? [err(flipped, 'Reversed the rule.', 'The lease suits the lessor when the rentals are worth more today than the asset cost.', true)] : []),
      err(lessorSay(n * rent, cost), 'Added the rentals without discounting.', 'Later rentals are worth less today.', reversed ? undefined : true),
      err(lessorSay(rent * A * (1 + r / 100), cost), 'Treated the rentals as paid at the start of each year.', 'The rentals are paid at the end of each year.'),
      err(lessorSay((rent * A) / (1 + r / 100), cost), 'Discounted one year too many.', 'The annuity factor already brings the rentals back to today.'),
    ];
    return textMcq(rng, {
      prompt: rich(`${firm} plans to lease out ${asset} on the terms below; money can be invested at the rate shown. What is the present value of the rentals, and is the lease favourable to ${firm}? ${factorText(r, n, A)}`, [leaseTable(c, 'Cost of the asset')]),
      conventions: [RENT_END, YEARLY, 'A lease is favourable to the lessor when the present value of the rentals is more than the cost of the asset.', FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['The rentals are an ordinary annuity.', 'Compare their present value with the cost.'],
      working: [
        { title: 'Present value of the rentals', text: `${rupees(rent)} × ${f4(A)} = ${rupees(pv)} (to the nearest rupee)` },
        { title: 'Compare', text: `${rupees(pv)} is ${pv > cost ? 'more' : 'less'} than the cost of ${rupees(cost)}.` },
      ],
      explanation: `The rentals are worth ${rupees(pv)} today against a cost of ${rupees(cost)}, so the lease is ${pv > cost ? 'favourable' : 'not favourable'} to the lessor.`,
      correct: lessorSay(pv, cost),
      errors,
    });
  }),
  verify(q) {
    const [cost, rent, n, r] = rowNumbers(q);
    const A = Number(FACTOR_RE.exec(q.prompt.text)?.[1]);
    if (cost === undefined || rent === undefined || n === undefined || r === undefined) return false;
    const exact = pvBySteps(rent, r, n);
    const shown = rupeesIn(answerText(q))[0] ?? NaN;
    return answerText(q).startsWith(exact > cost ? FAVOUR : NOT_FAVOUR) && shown === roundTo(rent * A, 0) && Math.abs(shown - exact) <= rent * 0.001 + 1;
  },
};

// ---------------------------------------------------------------- c7: lease or buy?

const usePick = (pv: number, price: number) => `${pv < price ? 'Lease' : 'Buy'}: present value of the rentals ${rupees(roundTo(pv, 0))}`;

export const leaseOrBuyTemplate: Template<McqQuestion> = {
  ...mcqMeta('lease-or-buy', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = leaseCase(rng);
    if (c === null) return null;
    const { firm, asset, r, n, A, rent, cost: price, pv } = c;
    const reversed = rng.bool();
    const errors: CommonError<string>[] = [
      ...(reversed ? [err(`${pv < price ? 'Buy' : 'Lease'}: present value of the rentals ${rupees(pv)}`, 'Reversed the rule.', 'The user wants the cheaper course: lease when the rentals are worth less today than the price.', true)] : []),
      err(usePick(n * rent, price), 'Added the rentals without discounting.', 'Later rentals cost less in today’s money.', reversed ? undefined : true),
      err(usePick(rent * A * (1 + r / 100), price), 'Treated the rentals as paid at the start of each year.', 'The rentals are paid at the end of each year.'),
      err(usePick((rent * A) / (1 + r / 100), price), 'Discounted one year too many.', 'The annuity factor already brings the rentals back to today.'),
    ];
    return textMcq(rng, {
      prompt: rich(`${firm} can buy ${asset} for cash or lease it on the terms below; it can borrow at the rate shown. What is the present value of the rentals, and which course should it take? ${factorText(r, n, A)}`, [leaseTable(c, 'Cash price')]),
      conventions: [RENT_END, YEARLY, 'Lease when the present value of the rentals is less than the cash price; buy when it is more.', FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['Find what the rentals cost in today’s money.', 'Choose the cheaper course.'],
      working: [
        { title: 'Present value of the rentals', text: `${rupees(rent)} × ${f4(A)} = ${rupees(pv)} (to the nearest rupee)` },
        { title: 'Compare', text: `${rupees(pv)} is ${pv < price ? 'less' : 'more'} than the cash price of ${rupees(price)}.` },
      ],
      explanation: `In today’s money the lease costs ${rupees(pv)} against ${rupees(price)} for cash, so ${pv < price ? 'leasing' : 'buying'} is cheaper.`,
      correct: usePick(pv, price),
      errors,
    });
  }),
  verify(q) {
    const [price, rent, n, r] = rowNumbers(q);
    const A = Number(FACTOR_RE.exec(q.prompt.text)?.[1]);
    if (price === undefined || rent === undefined || n === undefined || r === undefined) return false;
    const exact = pvBySteps(rent, r, n);
    const shown = rupeesIn(answerText(q))[0] ?? NaN;
    return answerText(q).startsWith(exact < price ? 'Lease' : 'Buy') && shown === roundTo(rent * A, 0);
  },
};

// ---------------------------------------------------------------- c7: the rental that recovers the cost

export const leaseRentalTemplate: Template<McqQuestion> = {
  ...mcqMeta('lease-rental-to-recover-cost', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const asset = rng.pick(ASSETS);
    const r = rng.pick(RATES);
    const n = rng.int(3, 8);
    const A = annuityFactor(r, n);
    const D = discountFactor(r, n);
    const cost = rng.step(300000, 3000000, 10000);
    const resale = roundTo(cost * rng.pick([0.1, 0.15, 0.2, 0.25]), -3);
    const saleToday = roundTo(resale * D, 0);
    const left = cost - saleToday;
    const rent = roundSafe(left / A, 0);
    if (rent === null || rent !== roundSafe((cost - resale * D) / A, 0)) return null;
    return numericMcq(rng, {
      prompt: rich(`${firm} will lease out ${asset} for ${years(n)} and sell it at the end of the lease. What is the smallest yearly rental that recovers the cost at the rate shown? Take the annuity factor at ${r}% for ${n} years as ${f4(A)} and the discount factor for year ${n} as ${f4(D)}.`, [
        table(['Cost of the asset', 'Sale value at the end', 'Rate'], [[rupees(cost), rupees(resale), yearRate(r)]]),
      ]),
      conventions: [RENT_END, YEARLY, 'The cost is recovered when the present value of the rentals and the sale value equals the cost.', FACTORS_GIVEN, NEAREST_RUPEE],
      hints: ['The sale value comes at the end, so discount it first.', 'What is left of the cost must come from the rentals.'],
      working: [
        { title: 'Sale value today', text: `${rupees(resale)} × ${f4(D)} = ${rupees(saleToday)} (to the nearest rupee)` },
        { title: 'Left for the rentals', text: `${rupees(cost)} − ${rupees(saleToday)} = ${rupees(left)}` },
        { title: 'Rental', text: `${rupees(left)} ÷ ${f4(A)} = ${rupees(rent)} (to the nearest rupee)` },
      ],
      explanation: `Rentals of ${rupees(rent)} a year and the sale at the end are together worth the cost of ${rupees(cost)} today.`,
      answer: rent,
      errors: [
        err((cost - resale) / A, 'Took the sale value off without discounting it.', `The sale value comes after ${years(n)}, so it is worth less today.`, true),
        err(cost / A, 'Left out the sale value.', 'The sale at the end recovers part of the cost.'),
        err((cost - resale) / n, 'Left out discounting altogether: (cost − sale value) ÷ years.', 'Both the rentals and the sale value are discounted, using the factors given.'),
        err((cost + resale * D) / A, 'Added the sale value to the cost.', 'The sale value is money received, so it reduces what the rentals must recover.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [cost, resale, r] = rowNumbers(q);
    const n = readNumber(/for (\d+) years and sell/.exec(q.prompt.text)?.[1]);
    if (cost === undefined || resale === undefined || r === undefined) return false;
    const rent = readNumber(answerText(q));
    return Math.abs(pvBySteps(rent, r, n) + discountBySteps(resale, r, n) - cost) <= cost * 0.0008 + n * 2;
  },
};

// ---------------------------------------------------------------- c8: reducing balance

const OWNERS = ['Patil Printing Press', 'Ganga Roadways', 'Nilgiri Bakers', 'Lotus Garments', 'Shinde Farms', 'Thar Cold Storage'];
const owner = (rng: Rng) => rng.pick(OWNERS);

function declineBySteps(value: number, d: number, n: number): number {
  let v = value;
  for (let k = 0; k < n; k++) v -= (v * d) / 100;
  return v;
}

export const scrapValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('scrap-value-at-end-of-life', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.pick([5, 8, 10, 12, 15]);
    const life = rng.int(6, 10);
    if ((life * d) / 100 >= 0.9) return null;
    const f = r4((1 - d / 100) ** life);
    const cost = rng.step(100000, 2000000, 10000);
    const scrap = roundSafe(cost * f, 0);
    if (scrap === null) return null;
    const base = roundTo(1 - d / 100, 2);
    return numericMcq(rng, {
      prompt: rich(`A machine owned by ${owner(rng)} has the cost and useful life below. What is its scrap value at the end of that life? Take (${base})^${life} = ${f4(f)}.`, [
        table(['Cost', 'Rate of depreciation', 'Useful life'], [[rupees(cost), yearRate(d), years(life)]]),
      ]),
      conventions: [ON_OPENING(d), 'The scrap value is the value left at the end of the useful life.', FACTOR_GIVEN, NEAREST_RUPEE],
      hints: [`Each year the value is multiplied by ${base}.`, `Scrap value = cost × ${base}^${life}.`],
      working: [{ title: 'Scrap value', text: `${rupees(cost)} × ${f4(f)} = ${rupees(scrap)} (to the nearest rupee)` }],
      explanation: `At ${d}% a year on the reducing balance, ${rupees(cost)} falls to ${rupees(scrap)} in ${years(life)}.`,
      answer: scrap,
      errors: [
        err(cost * (1 - (life * d) / 100), `Took ${d}% of the cost off every year.`, 'On the reducing balance each year’s charge is on the value at the start of that year.', true),
        err(cost * (1 - f), 'Gave the total depreciation.', 'The question asks for the value left.'),
        err(cost * (1 - d / 100) ** (life + 1), 'Depreciated for one year too many.', `The asset is used for ${years(life)}.`),
        err(cost * (1 - d / 100) ** (life - 1), 'Depreciated for one year too few.', `The asset is used for ${years(life)}.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [cost, d, life] = rowNumbers(q);
    if (cost === undefined || d === undefined || life === undefined) return false;
    return Math.abs(readNumber(answerText(q)) - declineBySteps(cost, d, life)) <= cost * 0.0001 + 1;
  },
};

export const chargeInYearTemplate: Template<McqQuestion> = {
  ...mcqMeta('depreciation-charge-in-a-year', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.pick([10, 15, 20, 25]);
    const k = rng.int(2, 4);
    const f = 1 - d / 100;
    const cost = rng.step(100000, 3000000, 10000);
    const opening = cost * f ** (k - 1);
    const exact = (opening * d) / 100;
    const charge = roundSafe(exact, 0);
    if (charge === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${owner(rng)} bought a machine for ${rupees(cost)} and depreciates it at ${d}% a year on the reducing balance. How much depreciation is charged in year ${k}?`),
      conventions: [ON_OPENING(d), NEAREST_RUPEE],
      hints: [`Find the value at the start of year ${k}.`, `The charge is ${d}% of that value.`],
      working: [
        { title: `Value at the start of year ${k}`, text: `${rupees(cost)} × ${roundTo(f, 2)}^${k - 1} = ${rupees(opening)}` },
        { title: 'Charge', text: `${rupees(opening)} × ${d}% = ${rupees(charge)} (to the nearest rupee)` },
      ],
      explanation: `Year ${k} opens at ${rupees(opening)}, so the charge is ${rupees(charge)}.`,
      answer: charge,
      errors: [
        err((cost * d) / 100, 'Charged on the original cost.', 'On the reducing balance the charge is on the value at the start of the year.', true),
        err(opening - exact, `Gave the value at the end of year ${k}.`, 'The question asks for the charge.'),
        err((opening * f * d) / 100, `Worked the charge for year ${k + 1}.`, `Year ${k} opens after ${years(k - 1)} of depreciation.`),
        err(cost - (opening - exact), `Gave the total depreciation over ${years(k)}.`, `The question asks for year ${k} alone.`),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const cost = rupeesIn(t)[0];
    const k = readNumber(/in year (\d+)/.exec(t)?.[1]);
    const d = readNumber(/charged at (\d+)%/.exec(q.conventions[0] ?? '')?.[1]);
    if (cost === undefined) return false;
    return shows(q, declineBySteps(cost, d, k - 1) - declineBySteps(cost, d, k));
  },
};

const LOG_RATIO: Record<number, string> = { 2: '0.3010', 2.5: '0.3979', 4: '0.6021', 5: '0.6990' };
const LOG_BASE: Record<number, string> = { 10: '0.0458', 15: '0.0706', 20: '0.0969', 25: '0.1249' };

export const lifeByLogsTemplate: Template<McqQuestion> = {
  ...mcqMeta('asset-life-by-log', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const ratio = rng.pick([2, 2.5, 4, 5]);
    const d = rng.pick([10, 15, 20, 25]);
    const cost = rng.step(100000, 2000000, 10000) * 2;
    const scrap = cost / ratio;
    const logR = LOG_RATIO[ratio] as string;
    const logB = LOG_BASE[d] as string;
    const n = Number(logR) / Number(logB);
    const answer = roundSafe(n, 1, 0.1);
    if (answer === null || answer !== roundSafe(Math.log(ratio) / -Math.log(1 - d / 100), 1, 0.1)) return null;
    const base = roundTo(1 - d / 100, 2);
    return numericMcq(rng, {
      prompt: rich(`A machine owned by ${owner(rng)} is depreciated at ${d}% a year on the reducing balance. For about how many years can it be used before its value falls to its scrap value? Use log ${ratio} = ${logR} and log ${base} = −${logB}.`, [
        table(['Cost', 'Scrap value'], [[rupees(cost), rupees(scrap)]]),
      ]),
      conventions: [ON_OPENING(d), YEARS_1DP],
      hints: [`(${base})^n = scrap value ÷ cost = 1/${ratio}.`, `Taking logs, n × ${logB} = log ${ratio}.`],
      working: [
        { title: 'Equation', text: `(${base})^n = ${rupees(scrap)} ÷ ${rupees(cost)} = 1/${ratio}` },
        { title: 'Logs', text: `n = ${logR} ÷ ${logB} = ${roundTo(n, 3)}, about ${answer.toFixed(1)} years` },
      ],
      explanation: `At ${d}% a year on the reducing balance the value reaches ${rupees(scrap)} in about ${answer.toFixed(1)} years.`,
      answer,
      errors: [
        err(((cost - scrap) * 100) / (cost * d), `Took ${d}% of the cost off every year.`, 'On the reducing balance each charge is smaller than the last, so it takes longer.', true),
        err(Number(logR) / Math.log10(1 + d / 100), 'Used (1 + r) instead of (1 − r).', `The value falls, so the yearly factor is ${base}.`),
        err((Number(logR) * 100) / d, `Divided log ${ratio} by the rate.`, `Divide by the log of the yearly factor, ${base}.`),
        err(Number(logR) / Math.abs(Math.log10(d / 100)), `Used ${roundTo(d / 100, 2)}, the rate, as the yearly factor.`, `The value kept each year is ${base} of the opening value, so the factor is ${base}.`),
      ],
      format: YEARS,
    });
  }),
  verify(q) {
    const [cost, scrap] = rowNumbers(q);
    const d = readNumber(/at (\d+)% a year/.exec(q.prompt.text)?.[1]);
    if (cost === undefined || scrap === undefined) return false;
    return shows(q, Math.log(scrap / cost) / Math.log(1 - d / 100));
  },
};
