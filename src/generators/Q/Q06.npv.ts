/**
 * Q06 net-present-value templates (c8) and the cash-or-instalments choice (c3). NPV is worked with
 * the discount factors printed in the question, as an exam table would give them; each verify
 * recomputes the NPV from the printed table on its own and, where it can, checks the printed
 * factors against discounting one year at a time.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { discount, pvAnnuity } from '@/engine/finance/annuity';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { discountBySteps, pvBySteps } from './Q06.math';
import {
  ACCEPT_RULE,
  FACTORS_GIVEN,
  FACTOR_GIVEN,
  FIRMS,
  FLOWS_AT_YEAR_END,
  NEAREST_RUPEE,
  ORDINARY,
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
  rupees,
  shows,
  textMcq,
  withRetries,
  yearRate,
  years,
  type McqBody,
} from './Q06.shared';
import type { Rng } from '../rng';

/** '₹ 12,400' or '−₹ 12,400'. */
export const signed = (n: number) => (roundTo(n, 0) < 0 ? `−${rupees(-n)}` : rupees(n));
/** The signed rupee figure in a text such as 'Reject: NPV −₹ 12,400'. */
export function signedIn(text: string): number {
  const m = /([−-])?₹ ([\d,]+)/.exec(text);
  if (!m) return NaN;
  const v = Number((m[2] ?? '').replace(/,/g, ''));
  return m[1] === undefined ? v : -v;
}
const verdict = (npv: number) => (npv > 0 ? 'Accept' : 'Reject');
const choice = (npv: number) => `${verdict(npv)}: NPV ${signed(npv)}`;

/**
 * Deals the options again, up to ten times, while the answer is the only option with its verdict
 * (the words before the colon), so a decision question cannot be answered by spotting the odd
 * verdict out. Null, so the seed is redrawn, when no deal avoids it.
 */
function sharedVerdict(deal: () => McqBody | null): McqBody | null {
  const head = (text: string) => text.split(':')[0];
  for (let k = 0; k < 10; k++) {
    const body = deal();
    if (body === null) return null;
    const answer = head(body.options.find((o) => o.id === body.answer)?.text ?? '');
    if (body.options.filter((o) => head(o.text) === answer).length > 1) return body;
  }
  return null;
}

/** Discount factors for years 1 to n at r%, rounded as printed. */
const factors = (r: number, n: number) => Array.from({ length: n }, (_, k) => r4(discount(r, k + 1)));
const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, k) => s + x * (b[k] ?? 0), 0);

/** Year-end cash flows read from a table whose first column is the year, plus the factor column. */
function flowsTable(q: McqQuestion, col: number, dfCol: number): { flows: number[]; dfs: number[]; r: number } {
  const t = q.prompt.tables?.[0];
  const r = readNumber(/at ([\d.]+)%/.exec(t?.head[dfCol] ?? '')?.[1]);
  const rows = t?.rows ?? [];
  return { flows: rows.map((row) => readNumber(row[col])), dfs: rows.map((row) => readNumber(row[dfCol])), r };
}

/** Printed factors agree with discounting one year at a time. */
const factorsOk = (dfs: number[], r: number) => dfs.every((d, k) => Math.abs(d - roundTo(discountBySteps(1, r, k + 1), 4)) < 1e-9);

/** Inflows for `n` years, in steps of ₹ 10,000. */
function inflows(rng: Rng, n: number, lo = 50000, hi = 600000): number[] {
  return Array.from({ length: n }, () => rng.step(lo, hi, 10000));
}

// ---------------------------------------------------------------- c8: NPV from the totals

export const npvFromTotalsTemplate: Template<McqQuestion> = {
  ...mcqMeta('npv-from-present-values', 'c8', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([8, 10, 12, 15]);
    const outlay = rng.step(500000, 5000000, 10000);
    const positive = rng.bool();
    const pvIn = roundTo(outlay * (positive ? rng.pick([1.04, 1.06, 1.08, 1.1, 1.15]) : rng.pick([0.85, 0.9, 0.92, 0.94, 0.96])), -3);
    const total = roundTo(pvIn * rng.pick([1.25, 1.3, 1.35, 1.4]), -3);
    const npv = pvIn - outlay;
    if (npv === 0 || total <= outlay) return null;
    // On some seeds the true NPV is not repeated with the decision reversed, so it cannot be spotted by its twin.
    const reversed = rng.bool();
    const errors: CommonError<string>[] = [
      ...(reversed ? [err(`${verdict(-npv)}: NPV ${signed(npv)}`, 'Reversed the decision rule.', 'A positive NPV means the project earns more than the rate used, so it is accepted; a negative NPV means it is rejected.', true)] : []),
      err(choice(total - outlay), 'Compared the undiscounted inflows with the outlay.', 'NPV compares the outlay with the present value of the inflows, which allows for when they arrive.', reversed ? undefined : true),
      err(choice(pvIn + outlay), 'Added the outlay to the present value of the inflows.', 'The outlay is money paid out, so NPV = present value of the inflows − outlay.'),
      err(choice(pvIn), 'Left out the outlay.', 'The NPV takes the outlay off the present value of the inflows.'),
      err(choice(pvIn - total), 'Took the plain total of the inflows off their present value, in place of the outlay.', 'The undiscounted total is not needed; NPV = present value of the inflows − outlay.'),
    ];
    return sharedVerdict(() => textMcq(rng, {
      prompt: rich(`${firm} has worked out the figures below for a project, discounting at ${yearRate(r)}. What is the net present value, and should the project be accepted?`, [
        table(['Outlay now', `Present value of the inflows at ${r}%`, 'Total of the inflows, undiscounted'], [[rupees(outlay), rupees(pvIn), rupees(total)]]),
      ]),
      conventions: [ACCEPT_RULE],
      hints: ['NPV = present value of the inflows − outlay.', 'The undiscounted total is not needed.'],
      working: [
        { title: 'NPV', text: `${rupees(pvIn)} − ${rupees(outlay)} = ${signed(npv)}` },
        { title: 'Decision', text: npv > 0 ? 'The NPV is positive, so accept.' : 'The NPV is negative, so reject.' },
      ],
      explanation: `The inflows are worth ${rupees(pvIn)} today against an outlay of ${rupees(outlay)}, an NPV of ${signed(npv)}, so the project is ${npv > 0 ? 'accepted' : 'rejected'}.`,
      correct: choice(npv),
      errors,
    }));
  }),
  verify(q) {
    const [outlay, pvIn] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(readNumber);
    if (outlay === undefined || pvIn === undefined) return false;
    const text = answerText(q);
    const npv = signedIn(text);
    return npv === pvIn - outlay && text.startsWith(pvIn > outlay ? 'Accept' : 'Reject');
  },
};

// ---------------------------------------------------------------- c8: NPV over three or four years

export const npvTemplate: Template<McqQuestion> = {
  ...mcqMeta('npv-yearly-flows', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([8, 10, 12, 15]);
    const n = rng.int(3, 4);
    const flows = inflows(rng, n);
    const dfs = factors(r, n);
    const pvIn = dot(flows, dfs);
    const outlay = Math.floor((pvIn * rng.pick([0.72, 0.76, 0.8, 0.84, 0.88])) / 10000) * 10000;
    const npv = roundSafe(pvIn - outlay, 0);
    if (npv === null || npv <= 0) return null;
    const sum = flows.reduce((s, x) => s + x, 0);
    const text = rng.pick([
      `${firm} is considering a project that costs ${rupees(outlay)} now and returns the cash inflows below. Using the discount factors at ${yearRate(r)}, what is the net present value?`,
      `A new product line for ${firm} needs ${rupees(outlay)} now and is expected to bring in the cash below over ${years(n)}. Find its NPV at ${yearRate(r)}, using the factors given.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Year', 'Cash inflow', `Discount factor at ${r}%`], flows.map((cf, k) => [String(k + 1), rupees(cf), f4(dfs[k] ?? 0)]))]),
      conventions: [FLOWS_AT_YEAR_END, FACTORS_GIVEN, NEAREST_RUPEE],
      hints: ['Multiply each year’s inflow by that year’s discount factor and add.', 'Then take off the outlay, which is already in today’s money.'],
      working: [
        ...flows.map((cf, k) => ({ title: `Year ${k + 1}`, text: `${rupees(cf)} × ${f4(dfs[k] ?? 0)} = ${rupees(cf * (dfs[k] ?? 0))}` })),
        { title: 'NPV', text: `Present value of the inflows ${rupees(pvIn)} − outlay ${rupees(outlay)} = ${rupees(npv)}` },
      ],
      explanation: `The inflows are worth ${rupees(pvIn)} today; less the outlay of ${rupees(outlay)}, the NPV is ${rupees(npv)}.`,
      answer: npv,
      errors: [
        err(sum - outlay, 'Did not discount the inflows.', 'An inflow received later is worth less today, so each is multiplied by its discount factor.', true),
        err(pvIn, 'Left out the outlay.', 'NPV takes the outlay off the present value of the inflows.'),
        err(pvIn - outlay * (dfs[0] ?? 0), 'Discounted the outlay as well.', 'The outlay is paid now, so it is already a present value.'),
        err(sum * (dfs[n - 1] ?? 0) - outlay, `Used the year ${n} factor for every inflow.`, 'Each inflow takes the factor for its own year.'),
        err(dot(flows, dfs.map((d) => 1 / d)) - outlay, 'Multiplied by compound factors instead of discount factors.', 'Bringing a later sum back to today divides by (1 + i)^t.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const { flows, dfs, r } = flowsTable(q, 1, 2);
    const outlay = Number((/₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    const pv = flows.reduce((s, cf, k) => s + discountBySteps(cf, r, k + 1), 0);
    return factorsOk(dfs, r) && shows(q, dot(flows, dfs) - outlay) && Math.abs(readNumber(answerText(q)) - (pv - outlay)) <= pv * 0.0002 + 1;
  },
};

// ---------------------------------------------------------------- c8: accept or reject

export const npvDecisionTemplate: Template<McqQuestion> = {
  ...mcqMeta('npv-accept-or-reject', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([10, 12, 15, 18]);
    const n = rng.int(3, 4);
    const flows = inflows(rng, n, 100000, 800000);
    const dfs = factors(r, n);
    const pvIn = roundTo(dot(flows, dfs), 0);
    const positive = rng.bool();
    const outlay = Math.round((pvIn * (positive ? rng.pick([0.9, 0.93, 0.96]) : rng.pick([1.04, 1.07, 1.1]))) / 10000) * 10000;
    const npv = pvIn - outlay;
    const sum = flows.reduce((s, x) => s + x, 0);
    if (npv === 0 || sum <= outlay) return null;
    // On some seeds the true NPV is not repeated with the decision reversed, so it cannot be spotted by its twin.
    const reversed = rng.bool();
    const slips = [
      err(choice(sum - outlay), 'Did not discount the inflows.', 'Inflows that arrive later are worth less today, so they are discounted before the outlay is taken off.', reversed ? undefined : true),
      err(choice(pvIn), 'Left out the outlay.', 'The outlay is taken off the present value of the inflows.'),
      err(choice(sum * (dfs[n - 1] ?? 0) - outlay), `Used the year ${n} factor for every inflow.`, 'Each inflow takes the discount factor for its own year.'),
      err(choice(pvIn - outlay * (dfs[0] ?? 0)), 'Discounted the outlay as well.', 'The outlay is paid now, so it is already a present value.'),
    ];
    // No slip may land on the true figure, or on nothing at all.
    if (slips.some((e) => [0, Math.abs(npv)].includes(Math.abs(signedIn(e.value))))) return null;
    return sharedVerdict(() => textMcq(rng, {
      prompt: rich(`${firm} can invest ${rupees(outlay)} now in a project with the cash inflows below. Its cost of capital is ${yearRate(r)}. Using the discount factors given, what is the NPV, and should the project go ahead?`, [
        table(['Year', 'Cash inflow', `Discount factor at ${r}%`], flows.map((cf, k) => [String(k + 1), rupees(cf), f4(dfs[k] ?? 0)])),
      ]),
      conventions: [FLOWS_AT_YEAR_END, FACTORS_GIVEN, 'Round the present value of the inflows to the nearest rupee.', ACCEPT_RULE],
      hints: ['Discount each inflow with its own factor and add.', 'Take off the outlay; accept only if the result is positive.'],
      working: [
        { title: 'Present value of the inflows', text: `${flows.map((cf, k) => `${rupees(cf)} × ${f4(dfs[k] ?? 0)}`).join(' + ')} = ${rupees(pvIn)}` },
        { title: 'NPV', text: `${rupees(pvIn)} − ${rupees(outlay)} = ${signed(npv)}` },
        { title: 'Decision', text: npv > 0 ? 'Positive NPV: accept.' : 'Negative NPV: reject.' },
      ],
      explanation:
        npv > 0
          ? `The inflows are worth ${rupees(pvIn)} today, more than the outlay, so the NPV of ${signed(npv)} says accept.`
          : `Although the inflows add up to ${rupees(sum)}, they are worth only ${rupees(pvIn)} today, less than the outlay, so the NPV of ${signed(npv)} says reject.`,
      correct: choice(npv),
      errors: [
        ...(reversed ? [err(`${verdict(-npv)}: NPV ${signed(npv)}`, 'Reversed the decision rule.', 'Accept when the NPV is positive; reject when it is negative.', true)] : []),
        ...slips,
      ],
    }));
  }),
  verify(q) {
    const { flows, dfs, r } = flowsTable(q, 1, 2);
    const outlay = Number((/₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    const npv = roundTo(flows.reduce((s, cf, k) => s + cf * (dfs[k] ?? 0), 0), 0) - outlay;
    const text = answerText(q);
    return factorsOk(dfs, r) && signedIn(text) === npv && text.startsWith(npv > 0 ? 'Accept' : 'Reject');
  },
};

// ---------------------------------------------------------------- c8: choosing between two projects

export const npvCompareTemplate: Template<McqQuestion> = {
  ...mcqMeta('npv-compare-projects', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([10, 12, 15]);
    const dfs = factors(r, 3);
    // One project pays early; the other pays the same sums in reverse order, with a little extra in the last year.
    const early = [rng.step(400000, 900000, 10000), rng.step(200000, 500000, 10000), rng.step(50000, 250000, 10000)];
    const [e1 = 0, e2 = 0, e3 = 0] = early;
    const [d1 = 0, , d3 = 0] = dfs;
    // Extra in year 3 that still leaves the early project ahead once discounted.
    const bound = ((e1 - e3) * (d1 - d3)) / d3;
    const extra = Math.floor((bound * rng.pick([0.3, 0.4, 0.5, 0.6])) / 10000) * 10000;
    if (extra < 10000) return null;
    const late = [e3, e2, e1 + extra];
    const total = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
    const pvE = roundTo(dot(early, dfs), 0);
    const outlay = Math.floor((pvE * rng.pick([0.75, 0.8, 0.85, 0.9])) / 50000) * 50000;
    const npvE = pvE - outlay;
    const npvL = roundTo(dot(late, dfs), 0) - outlay;
    if (!(total(late) > total(early) && npvE > npvL && npvE > 0)) return null;
    if (npvE - npvL < 0.01 * outlay) return null;
    const earlyIsA = rng.bool();
    const [A, B] = earlyIsA ? [early, late] : [late, early];
    const nameE = earlyIsA ? 'Project A' : 'Project B';
    const nameL = earlyIsA ? 'Project B' : 'Project A';
    const opt = (name: string, v: number) => `${name}, with NPV ${signed(v)}`;
    return textMcq(rng, {
      prompt: rich(`${firm} has ${rupees(outlay)} to invest now in one of two projects with the cash inflows below. The cost of capital is ${yearRate(r)}. Which project should be chosen, and what is its NPV?`, [
        table(['Year', 'Project A', 'Project B', `Discount factor at ${r}%`], [0, 1, 2].map((k) => [String(k + 1), rupees(A[k] ?? 0), rupees(B[k] ?? 0), f4(dfs[k] ?? 0)])),
      ]),
      conventions: [FLOWS_AT_YEAR_END, 'Each project needs the same outlay.', FACTORS_GIVEN, 'Choose the project with the higher positive NPV.'],
      hints: ['Work out the present value of each project’s inflows with the factors given.', 'Take off the outlay and compare the NPVs, not the totals.'],
      working: [
        { title: nameE, text: `${early.map((cf, k) => `${rupees(cf)} × ${f4(dfs[k] ?? 0)}`).join(' + ')} − ${rupees(outlay)} = ${signed(npvE)}` },
        { title: nameL, text: `${late.map((cf, k) => `${rupees(cf)} × ${f4(dfs[k] ?? 0)}`).join(' + ')} − ${rupees(outlay)} = ${signed(npvL)}` },
      ],
      explanation: `${nameL} brings in more in total, but later; discounted, ${nameE} is worth more, with an NPV of ${signed(npvE)} against ${signed(npvL)}.`,
      correct: opt(nameE, npvE),
      errors: [
        err(opt(nameL, total(late) - outlay), 'Compared the projects by their undiscounted totals.', 'Money received sooner is worth more; the comparison is by NPV.', true),
        err(opt(nameL, npvL), 'Chose the project with the larger total inflow.', `${nameL}’s NPV is lower because more of its cash comes late.`),
        err(opt(nameE, total(early) - outlay), 'Chose the right project but did not discount its inflows.', 'The NPV uses the present value of the inflows.'),
        err(opt(nameE, npvE + outlay), 'Left out the outlay.', 'NPV takes the outlay off the present value of the inflows.'),
      ],
    });
  }),
  verify(q) {
    const a = flowsTable(q, 1, 3);
    const b = flowsTable(q, 2, 3);
    const outlay = Number((/₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
    const npvA = roundTo(dot(a.flows, a.dfs), 0) - outlay;
    const npvB = roundTo(dot(b.flows, b.dfs), 0) - outlay;
    const best = npvA > npvB ? { name: 'Project A', v: npvA } : { name: 'Project B', v: npvB };
    const text = answerText(q);
    return factorsOk(a.dfs, a.r) && best.v > 0 && text.startsWith(best.name) && signedIn(text) === best.v;
  },
};

// ---------------------------------------------------------------- c8: equal inflows and a salvage value

export const npvSalvageTemplate: Template<McqQuestion> = {
  ...mcqMeta('npv-annuity-and-salvage', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const firm = rng.pick(FIRMS);
    const r = rng.pick([8, 10, 12, 15]);
    const n = rng.int(4, 8);
    const a = rng.step(100000, 1000000, 10000);
    const salvage = rng.step(50000, 500000, 10000);
    const af = r4(pvAnnuity(1, r, n));
    const df = r4(discount(r, n));
    const pvIn = a * af + salvage * df;
    const outlay = Math.floor((pvIn * rng.pick([0.75, 0.8, 0.85, 0.9])) / 10000) * 10000;
    const npv = roundSafe(pvIn - outlay, 0);
    if (npv === null || npv <= 0) return null;
    const text = rng.pick([
      `${firm} can buy a machine for ${rupees(outlay)} that will save ${rupees(a)} a year for ${years(n)}, the savings arising at the end of each year, and fetch ${rupees(salvage)} when sold at the end of year ${n}. At ${yearRate(r)}, what is the NPV of buying it?`,
      `A project of ${firm} costs ${rupees(outlay)} now, brings in ${rupees(a)} at the end of each year for ${years(n)}, and its equipment can be sold for ${rupees(salvage)} at the end of year ${n}. Find the NPV at ${yearRate(r)}.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`${text} The annuity factor for ${years(n)} at ${r}% is ${f4(af)} and the discount factor for year ${n} is ${f4(df)}.`),
      conventions: [ORDINARY, YEARLY, FACTORS_GIVEN, NEAREST_RUPEE],
      hints: ['The equal yearly inflows are an ordinary annuity: inflow × annuity factor.', `The sale proceeds come once, at the end of year ${n}: proceeds × discount factor.`],
      working: [
        { title: 'Yearly inflows', text: `${rupees(a)} × ${f4(af)} = ${rupees(a * af)} (to the nearest rupee)` },
        { title: 'Sale proceeds', text: `${rupees(salvage)} × ${f4(df)} = ${rupees(salvage * df)} (to the nearest rupee)` },
        { title: 'NPV', text: `${rupees(a)} × ${f4(af)} + ${rupees(salvage)} × ${f4(df)} − ${rupees(outlay)} = ${rupees(npv)} (to the nearest rupee)` },
      ],
      explanation: `The savings and the sale proceeds are together worth ${rupees(pvIn)} today; less the outlay, the NPV is ${rupees(npv)}.`,
      answer: npv,
      errors: [
        err(a * af + salvage - outlay, 'Did not discount the sale proceeds.', `The proceeds arrive at the end of year ${n}, so they are multiplied by that year’s discount factor.`, true),
        err(a * af - outlay, 'Left out the sale proceeds.', 'The money from selling the machine at the end is a cash inflow too.'),
        err(n * a + salvage - outlay, 'Did not discount any of the inflows.', 'Every later inflow is worth less today.'),
        err(pvIn, 'Left out the outlay.', 'NPV takes the outlay off the present value of the inflows.'),
        err((n * a + salvage) * df - outlay, `Used the year ${n} factor for every inflow.`, 'Equal yearly inflows take the annuity factor, not the last year’s factor.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [outlay, a, salvage] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const n = Number(/for (\d+) years/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const af = Number(/annuity factor for \d+ years at [\d.]+% is (\d+\.\d+)/.exec(t)?.[1]);
    const df = Number(/discount factor for year \d+ is (\d+\.\d+)/.exec(t)?.[1]);
    if (outlay === undefined || a === undefined || salvage === undefined) return false;
    const exact = pvBySteps(a, r, n) + discountBySteps(salvage, r, n) - outlay;
    return (
      Math.abs(af - roundTo(pvBySteps(1, r, n), 4)) < 1e-9 &&
      shows(q, a * af + salvage * df - outlay) &&
      Math.abs(readNumber(answerText(q)) - exact) <= (a + salvage) * 0.0004 + 1
    );
  },
};

// ---------------------------------------------------------------- c3: cash down or instalments

export const cashOrInstalmentsTemplate: Template<McqQuestion> = {
  ...mcqMeta('cash-or-instalments', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick([8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(3, 7);
    const price = rng.step(500000, 5000000, 10000);
    const down = roundTo(price * rng.pick([0.1, 0.2, 0.25, 0.3]), -4);
    const D = r4(discount(r, n));
    const af = (1 - D) / i;
    const w = rng.pick([0.9, 0.93, 0.95, 1.05, 1.07, 1.1]);
    const inst = roundTo(((price - down) * w) / af, -2);
    const pvPlan = roundSafe(down + inst * af, 0);
    if (pvPlan === null || pvPlan === price) return null;
    const label = (cheaperCash: boolean, gap: number) => `${cheaperCash ? 'Pay cash' : 'Pay by instalments'}: cheaper by ${rupees(Math.abs(gap))}`;
    const pick = (planValue: number) => label(planValue > price, planValue - price);
    const asDue = down + inst * af * (1 + i);
    const noDown = inst * af;
    const plain = down + n * inst;
    const correct = pick(pvPlan);
    // On some seeds the true gap is not repeated with the choice reversed, so it cannot be spotted by its twin.
    const reversed = rng.bool();
    const slips = [
      err(pick(plain), 'Compared the plain total of the payments with the cash price.', 'Instalments paid later are worth less today, so they are compared at their present value.', reversed ? undefined : true),
      err(pick(asDue), 'Treated the instalments as paid at the start of each year.', 'The instalments fall at the end of each year.'),
      err(pick(noDown), 'Left out the down payment.', 'The down payment is part of the cost of the instalment plan.'),
    ];
    // No slip may land on the true gap, or on no gap at all.
    const gapOf = (text: string) => readNumber(text.slice(text.lastIndexOf('cheaper by ')));
    if (slips.some((e) => [0, Math.abs(pvPlan - price)].includes(gapOf(e.value)))) return null;
    const errors = [
      ...(reversed ? [err(label(!(pvPlan > price), pvPlan - price), 'Chose the dearer option.', 'The cheaper option is the one with the lower present value.', true)] : []),
      ...slips,
    ];
    const item = rng.pick(['a flat', 'a shop', 'a delivery van', 'a plot of land', 'a tractor']);
    return sharedVerdict(() => textMcq(rng, {
      prompt: rich(
        `${who} can buy ${item} for ${rupees(price)} in cash, or pay ${rupees(down)} now and ${rupees(inst)} at the end of each year for ${years(n)}. Money is worth ${yearRate(r)}. Which is cheaper, and by how much in today’s money? Take ${power(r, -n)} = ${f4(D)}.`,
      ),
      conventions: [ORDINARY, YEARLY, FACTOR_GIVEN, 'Compare the two choices by their present values, rounded to the nearest rupee.'],
      hints: ['Value the instalment plan today: down payment + instalment × [1 − (1 + i)^−n] ÷ i.', 'Compare that with the cash price.'],
      working: [
        { title: 'Instalments today', text: `${rupees(inst)} × (1 − ${f4(D)}) ÷ ${String(roundTo(i, 6))} = ${rupees(inst * af)} (to the nearest rupee)` },
        { title: 'Plan today', text: `${rupees(down)} + ${rupees(inst)} × (1 − ${f4(D)}) ÷ ${String(roundTo(i, 6))} = ${rupees(pvPlan)} (to the nearest rupee)` },
        { title: 'Compare', text: `${rupees(pvPlan)} against ${rupees(price)}: a difference of ${rupees(Math.abs(pvPlan - price))}` },
      ],
      explanation: `In today’s money the instalment plan costs ${rupees(pvPlan)} against ${rupees(price)} in cash, so ${pvPlan > price ? 'paying cash' : 'the instalment plan'} is cheaper by ${rupees(Math.abs(pvPlan - price))}.`,
      correct,
      errors,
    }));
  }),
  verify(q) {
    const t = q.prompt.text;
    const [price, down, inst] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const n = Number(/for (\d+) years/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    if (price === undefined || down === undefined || inst === undefined) return false;
    const D = powerValue(t, r, -n);
    const plan = roundTo(down + (inst * (1 - D)) / (r / 100), 0);
    const exact = down + pvBySteps(inst, r, n);
    const text = answerText(q);
    const gap = readNumber(text.slice(text.lastIndexOf('cheaper by ')));
    return Math.abs(plan - exact) <= inst * 0.0007 + 1 && text.startsWith(plan > price ? 'Pay cash' : 'Pay by instalments') && gap === Math.abs(plan - price);
  },
};
