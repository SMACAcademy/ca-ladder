/**
 * Q06 sinking-fund templates (c5): the equal deposit at the end of each year that builds a known
 * sum, including a scrap value set against the sum and a replacement cost that rises each year.
 * Each verify pays the shown deposit into a fund one year at a time and checks that the fund
 * reaches the sum needed, within the rounding of the printed factor.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { growth } from '@/engine/finance/annuity';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { fvBySteps, growBySteps } from './Q06.math';
import {
  ASSETS,
  FACTORS_GIVEN,
  FACTOR_GIVEN,
  FIRMS,
  NEAREST_RUPEE,
  ORDINARY,
  ROUND_STEPS,
  RUPEES,
  YEARLY,
  answerText,
  err,
  f4,
  mcqMeta,
  numericMcq,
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
  type McqBody,
} from './Q06.shared';

const dec = (x: number) => String(roundTo(x, 6));
const up = (r: number, n: number) => `${power(r, n)} = ${f4(growth(r, n))}`;

/** True when `deposit`, paid at the end of each of n years at r%, builds `target` within the factor's rounding. */
function builds(deposit: number, r: number, n: number, target: number): boolean {
  return Math.abs(fvBySteps(deposit, r, n) - target) <= target * 0.0006 + n * 2;
}

const PURPOSES = [
  { what: 'repay debentures of', when: 'falling due' },
  { what: 'repay a term loan of', when: 'falling due' },
  { what: 'meet a payment of', when: 'due' },
] as const;

// ---------------------------------------------------------------- c5: yearly deposit for a known sum

export const sinkingFundTemplate: Template<McqQuestion> = {
  ...mcqMeta('sinking-fund-deposit', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(3, 8);
    const target = rng.step(100000, 2000000, 10000);
    const F = r4(growth(r, n));
    const deposit = roundSafe((target * i) / (F - 1), 0);
    if (deposit === null) return null;
    const purpose = rng.pick(PURPOSES);
    const text = rng.pick([
      `${firm} sets up a sinking fund to ${purpose.what} ${rupees(target)} ${purpose.when} at the end of ${years(n)}. Equal deposits are made at the end of each year and invested at ${yearRate(r)}. What is each deposit?`,
      `To have ${rupees(target)} ready at the end of ${years(n)}, ${firm} will put an equal sum into a fund at the end of every year. The fund earns ${yearRate(r)}. Find the yearly sum.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`),
      conventions: [ORDINARY, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['The deposits are an ordinary annuity whose future value is the sum needed.', 'Deposit = sum needed × i ÷ [(1 + i)^n − 1].'],
      working: [
        { title: 'Future-value factor', text: `(${f4(F)} − 1) ÷ ${dec(i)} = ${roundTo((F - 1) / i, 6)}` },
        { title: 'Deposit', text: `${rupees(target)} × ${dec(i)} ÷ (${f4(F)} − 1) = ${rupees(deposit)} (to the nearest rupee)` },
      ],
      explanation: `Deposits of ${rupees(deposit)} at the end of each year grow, with interest, to ${rupees(target)} by the end of ${years(n)}.`,
      answer: deposit,
      errors: [
        err(target / n, 'Divided the sum needed by the number of years, ignoring interest.', 'The deposits earn interest, so each can be less than an equal share of the sum.', true),
        err((target * i) / ((F - 1) * (1 + i)), 'Treated the deposits as made at the start of each year.', 'The deposits are made at the end of each year, so the last earns no interest.'),
        err((target * i) / (1 - 1 / F), 'Used the present-value annuity factor, as for a loan.', 'The sum is needed at the end, so the deposits are matched to it by the future-value factor.'),
        err(target / F, 'Gave the single sum to invest today.', 'The fund is built by a deposit every year, not one sum now.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const target = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const n = Number(/end of (\d+) years/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const F = powerValue(t, r, n);
    return shows(q, (target * (r / 100)) / (F - 1)) && builds(readNumber(answerText(q)), r, n, target);
  },
};

// ---------------------------------------------------------------- c5: replacing an asset, with a scrap value

export const replacementFundTemplate: Template<McqQuestion> = {
  ...mcqMeta('sinking-fund-replacement', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const asset = rng.pick(ASSETS);
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(4, 10);
    const cost = rng.step(200000, 3000000, 10000);
    const scrap = roundTo(cost * rng.pick([0.05, 0.08, 0.1, 0.12, 0.15]), -3);
    if (scrap <= 0) return null;
    const need = cost - scrap;
    const F = r4(growth(r, n));
    const deposit = roundSafe((need * i) / (F - 1), 0);
    if (deposit === null) return null;
    const text = rng.pick([
      `${firm} will need to replace ${asset} at the end of ${years(n)}. The replacement will cost the sum below, and the old one will then fetch its scrap value. A sinking fund earning ${yearRate(r)} is built by equal deposits at the end of each year. What is each deposit?`,
      `${firm} plans to buy a new ${asset.replace(/^an? /, '')} at the end of ${years(n)}, using the scrap value of the old one and a sinking fund for the rest. The fund earns ${yearRate(r)}, with equal deposits at the end of each year. Find the yearly deposit.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(r, n)}.`, [table(['Replacement cost', 'Scrap value of the old one'], [[rupees(cost), rupees(scrap)]])]),
      conventions: [ORDINARY, YEARLY, FACTOR_GIVEN, NEAREST_RUPEE],
      hints: ['The fund must cover the replacement cost less the scrap value.', 'Deposit = sum needed × i ÷ [(1 + i)^n − 1].'],
      working: [
        { title: 'Sum needed from the fund', text: `${rupees(cost)} − ${rupees(scrap)} = ${rupees(need)}` },
        { title: 'Deposit', text: `${rupees(need)} × ${dec(i)} ÷ (${f4(F)} − 1) = ${rupees(deposit)} (to the nearest rupee)` },
      ],
      explanation: `The scrap value pays for ${rupees(scrap)} of the replacement, so the fund must build ${rupees(need)}, which takes ${rupees(deposit)} a year.`,
      answer: deposit,
      errors: [
        err((cost * i) / (F - 1), 'Left out the scrap value.', 'The scrap value is received at the time of replacement and reduces the sum the fund must build.', true),
        err(need / n, 'Divided the sum needed by the number of years, ignoring interest.', 'The deposits earn interest in the fund.'),
        err(((cost + scrap) * i) / (F - 1), 'Added the scrap value to the cost.', 'The scrap value is money received, so it is taken off.'),
        err((need * i) / ((F - 1) * (1 + i)), 'Treated the deposits as made at the start of each year.', 'The deposits are made at the end of each year.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [cost, scrap] = rowNumbers(q);
    const n = Number(/end of (\d+) years/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    if (cost === undefined || scrap === undefined) return false;
    const F = powerValue(t, r, n);
    return shows(q, ((cost - scrap) * (r / 100)) / (F - 1)) && builds(readNumber(answerText(q)), r, n, cost - scrap);
  },
};

// ---------------------------------------------------------------- c5: replacement cost that rises every year

export const risingCostFundTemplate: Template<McqQuestion> = {
  ...mcqMeta('sinking-fund-rising-cost', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const asset = rng.pick(ASSETS);
    const r = rng.pick([6, 8, 9, 10, 12]);
    const g = rng.pick([3, 4, 5, 6].filter((x) => x !== r));
    const i = r / 100;
    const n = rng.int(4, 8);
    const today = rng.step(200000, 2000000, 10000);
    const scrap = roundTo(today * rng.pick([0.05, 0.1, 0.15]), -3);
    const G = r4(growth(g, n));
    const F = r4(growth(r, n));
    const future = roundTo(today * G, 0);
    const need = future - scrap;
    const deposit = roundSafe((need * i) / (F - 1), 0);
    if (deposit === null) return null;
    const text = rng.pick([
      `${firm} owns ${asset} that will be replaced at the end of ${years(n)}. A new one costs the sum below today, and its price is expected to rise by ${g}% every year, compounded. The old one will then be sold for the scrap value below. A sinking fund earning ${yearRate(r)} is built by equal deposits at the end of each year. Find each deposit.`,
      `${firm} must replace ${asset} after ${years(n)}. Its price today is shown below and is expected to rise by ${g}% each year, compounded. The scrap value below will be received at replacement, and the rest will come from a sinking fund earning ${yearRate(r)}, built by equal deposits at the end of each year. What is the yearly deposit?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} Take ${up(g, n)} and ${up(r, n)}.`, [table(['Price today', 'Scrap value at replacement'], [[rupees(today), rupees(scrap)]])]),
      conventions: [ORDINARY, YEARLY, 'The price rises by the stated percentage of the previous year’s price each year.', FACTORS_GIVEN, ROUND_STEPS],
      hints: [`First find the price at the end of ${years(n)}: price today × ${power(g, n)}.`, 'Take off the scrap value; the fund must build the rest.'],
      working: [
        { title: 'Price at replacement', text: `${rupees(today)} × ${f4(G)} = ${rupees(future)} (to the nearest rupee)` },
        { title: 'Sum needed from the fund', text: `${rupees(future)} − ${rupees(scrap)} = ${rupees(need)}` },
        { title: 'Deposit', text: `${rupees(need)} × ${dec(i)} ÷ (${f4(F)} − 1) = ${rupees(deposit)} (to the nearest rupee)` },
      ],
      explanation: `The price will be ${rupees(future)}; less the scrap value, the fund must build ${rupees(need)}, which needs ${rupees(deposit)} a year.`,
      answer: deposit,
      errors: [
        err(((today - scrap) * i) / (F - 1), 'Used today’s price instead of the price at replacement.', `The asset is bought at the end of ${years(n)}, when its price will have risen.`, true),
        err((future * i) / (F - 1), 'Left out the scrap value.', 'The scrap value received at replacement reduces the sum the fund must build.'),
        err(need / n, 'Divided the sum needed by the number of years, ignoring interest.', 'The deposits earn interest in the fund.'),
        err(((today * (1 + (g * n) / 100) - scrap) * i) / (F - 1), 'Raised the price at simple interest.', 'The price rise is compounded: each year’s rise is on the previous year’s price.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [today, scrap] = rowNumbers(q);
    const n = Number(/(?:end of|after) (\d+) years/.exec(t)?.[1]);
    const g = Number(/rise by ([\d.]+)%/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    if (today === undefined || scrap === undefined) return false;
    const G = powerValue(t, g, n);
    const F = powerValue(t, r, n);
    const need = roundTo(today * G, 0) - scrap;
    const exactNeed = growBySteps(today, g, n) - scrap;
    const shown = readNumber(answerText(q));
    return shows(q, (need * (r / 100)) / (F - 1)) && Math.abs(fvBySteps(shown, r, n) - exactNeed) <= exactNeed * 0.0008 + n * 2;
  },
};
