/**
 * Q01 partnership templates (c7): profit divided in the ratio of capital × time. Each verify reads
 * the capitals and dates back from the printed question and shares the profit month by month (a
 * running total of capital in the business each month) instead of using the generator's weights.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  CAPITAL_TIME,
  FIRMS,
  NO_OTHER_TERMS,
  PEOPLE,
  RUPEES,
  YEAR_12,
  answerText,
  cellsOf,
  coprime,
  err,
  listing,
  lowest,
  mcqMeta,
  numericMcq,
  people,
  ratio,
  ratiosIn,
  readNumber,
  rupees,
  rupeesIn,
  sameRatio,
  shows,
  whole,
  withRetries,
  type McqBody,
} from './Q01.shared';

/** Months of the accounting year from 1 April 2026, as '1 April 2026' ... '1 March 2027'. */
const MONTH_NAMES = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
const firstOf = (j: number) => `1 ${MONTH_NAMES[j] ?? ''} ${j < 9 ? 2026 : 2027}`;
/** Months left in the year from the first of month j (0 = April) to 31 March 2027, counted one by one. */
function monthsFrom(date: string): number {
  const j = MONTH_NAMES.findIndex((m) => date.includes(` ${m} `));
  if (j < 0) return NaN;
  let n = 0;
  for (let k = j; k < 12; k++) n += 1;
  return n;
}
const YEAR = 'The accounting year runs from 1 April 2026 to 31 March 2027; a change in capital on the first of a month counts from that month.';
const sum = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0);

// ---------------------------------------------------------------- c7: capitals for the whole year

export const profitByCapitalTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-by-capital', 'c7', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([2, 3, 3]);
    const terms = Array.from({ length: n }, () => rng.int(1, 9));
    if (new Set(terms).size !== n || !coprime(...terms)) return null;
    const unit = rng.step(10000, 100000, 5000);
    const caps = terms.map((t) => t * unit);
    if (Math.max(...caps) > 800000) return null;
    const part = rng.step(1000, 30000, 500);
    const profit = part * sum(terms);
    const names = people(rng, n, PEOPLE);
    const i = rng.int(0, n - 1);
    const j = (i + 1 + rng.int(0, n - 2)) % n;
    const who = names[i] ?? '';
    const share = part * (terms[i] ?? 0);
    const firm = rng.pick(FIRMS);
    const otherCaps = (profit * (terms[i] ?? 0)) / (sum(terms) - (terms[i] ?? 0));
    const text = `${listing(names)} start ${firm} with the capitals below, each kept in the business for the whole year. The profit for the year is ${rupees(profit)}. What is ${who}’s share?`;
    return numericMcq(rng, {
      prompt: rich(text, [table(['Partner', 'Capital'], names.map((p, k) => [p, rupees(caps[k] ?? 0)]))]),
      conventions: [CAPITAL_TIME, NO_OTHER_TERMS],
      hints: ['With equal times, the profit is shared in the ratio of the capitals.', `The capitals are in the ratio ${terms.join(':')}.`],
      working: [
        { title: 'Ratio of capitals', text: `${caps.map((c) => rupees(c)).join(' : ')} = ${terms.join(':')}` },
        { title: `${who}’s share`, text: `${rupees(profit)} × ${terms[i] ?? 0}/${sum(terms)} = ${rupees(share)}` },
      ],
      explanation: `All the capitals were in the business for the same 12 months, so the profit goes in the ratio ${terms.join(':')}, and ${who} gets ${rupees(share)}.`,
      answer: share,
      errors: [
        err(profit / n, 'Shared the profit equally.', 'The partners agreed to share by capital × time, and their capitals differ.', true),
        err(part * (terms[j] ?? 0), `Gave ${names[j] ?? ''}’s share.`, `${who}’s capital is ${terms[i] ?? 0} parts of the ${sum(terms)}.`),
        err(profit - share, `Gave what the ${n === 2 ? 'other partner gets' : 'other partners get together'}.`, `${who} gets ${terms[i] ?? 0} of the ${sum(terms)} parts.`),
        // Shown only while it is less than the whole profit: a share larger than the profit is not believable.
        err(otherCaps < profit ? otherCaps : NaN, 'Divided by the other capitals instead of by the total capital.', `The profit is split into ${sum(terms)} parts, one for each part of the total capital.`),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const who = /What is (\S+)’s share\?/.exec(q.prompt.text)?.[1];
    const profit = rupeesIn(q.prompt.text)[0];
    const caps = rows.map((r) => readNumber(r[1]));
    const k = rows.findIndex((r) => r[0] === who);
    if (k < 0 || profit === undefined) return false;
    // Capital-months, month by month.
    const weight = caps.map((c) => c * 12);
    return shows(q, (profit * (weight[k] ?? 0)) / sum(weight));
  },
};

// ---------------------------------------------------------------- c7: a partner who joins during the year

export const profitCapitalTimeTemplate: Template<McqQuestion> = {
  ...mcqMeta('profit-capital-time', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([2, 3]);
    const terms = Array.from({ length: n }, () => rng.int(1, 9));
    const joins = [0, ...Array.from({ length: n - 1 }, () => rng.int(1, 9))];
    const months = joins.map((j) => 12 - j);
    if (new Set(months).size === 1 || !coprime(...terms)) return null;
    const unit = rng.step(10000, 100000, 5000);
    const caps = terms.map((t) => t * unit);
    if (Math.max(...caps) > 800000) return null;
    const w = lowest(terms.map((t, k) => t * (months[k] ?? 0)));
    const part = rng.step(500, 20000, 500);
    const profit = part * sum(w);
    if (profit < 20000) return null;
    const names = people(rng, n, PEOPLE);
    const i = rng.int(1, n - 1);
    const who = names[i] ?? '';
    const share = part * (w[i] ?? 0);
    const capOnly = (profit * (terms[i] ?? 0)) / sum(terms);
    const timeOnly = (profit * (months[i] ?? 0)) / sum(months);
    const other = names[0] ?? '';
    const text = `${listing(names)} run ${rng.pick(FIRMS)}. Each brought in the capital shown on the date shown, and no capital was withdrawn. The profit for the year is ${rupees(profit)}. What is ${who}’s share?`;
    return numericMcq(rng, {
      prompt: rich(text, [table(['Partner', 'Capital', 'Brought in on'], names.map((p, k) => [p, rupees(caps[k] ?? 0), firstOf(joins[k] ?? 0)]))]),
      conventions: [CAPITAL_TIME, YEAR, NO_OTHER_TERMS],
      hints: ['Count the months each capital was in the business up to 31 March 2027.', 'Share the profit in the ratio of capital × months.'],
      working: [
        { title: 'Months', text: names.map((p, k) => `${p} ${months[k] ?? 0}`).join(', ') },
        { title: 'Capital × months', text: names.map((p, k) => `${p} ${rupees(caps[k] ?? 0)} × ${months[k] ?? 0}`).join('; ') },
        { title: 'Ratio and share', text: `${w.join(':')}; ${who} gets ${rupees(profit)} × ${w[i] ?? 0}/${sum(w)} = ${rupees(share)}` },
      ],
      explanation: `Weighting each capital by its months gives the ratio ${w.join(':')}, so ${who}’s share is ${rupees(share)}.`,
      answer: share,
      errors: [
        err(capOnly, 'Shared by capital alone and ignored the time.', `${who}’s capital was in the business for ${months[i] ?? 0} months, not the whole year.`, true),
        err(timeOnly, 'Shared by time alone and ignored the capitals.', 'Each partner’s weight is capital × months, not months alone.'),
        err(part * (w[0] ?? 0), `Gave ${other}’s share.`, `${who}’s weight is ${w[i] ?? 0} parts of the ${sum(w)}.`),
        err(profit - share, `Gave what the ${n === 2 ? 'other partner gets' : 'other partners get together'}.`, `${who} gets ${w[i] ?? 0} of the ${sum(w)} parts.`),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const who = /What is (\S+)’s share\?/.exec(q.prompt.text)?.[1];
    const profit = rupeesIn(q.prompt.text)[0];
    const k = rows.findIndex((r) => r[0] === who);
    if (k < 0 || profit === undefined) return false;
    const weight = rows.map((r) => readNumber(r[1]) * monthsFrom(r[2] ?? ''));
    return shows(q, (profit * (weight[k] ?? 0)) / sum(weight));
  },
};

// ---------------------------------------------------------------- c7: capital withdrawn or added during the year

export const capitalChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('capital-changed-midyear', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const unit = rng.step(10000, 50000, 5000);
    const c1 = rng.int(2, 9);
    const c2 = rng.int(2, 9);
    const wd = rng.int(1, 4);
    const withdraws = rng.bool();
    if (withdraws && wd >= c1) return null;
    const k = rng.int(2, 10);
    if (k === 6) return null;
    const after = withdraws ? c1 - wd : c1 + wd;
    const wA = c1 * k + after * (12 - k);
    const wB = c2 * 12;
    const [ra, rb] = lowest([wA, wB]) as [number, number];
    const part = rng.step(500, 20000, 500);
    const profit = part * (ra + rb);
    if (profit < 20000 || ra === rb) return null;
    const [A, B] = people(rng, 2, PEOPLE) as [string, string];
    const askA = rng.bool(0.7);
    const share = part * (askA ? ra : rb);
    const T = askA ? A : B;
    const fromA = (wAlt: number) => (profit * (askA ? wAlt : wB)) / (wAlt + wB);
    const text = `On 1 April 2026, ${A} and ${B} start ${rng.pick(FIRMS)} with capitals of ${rupees(c1 * unit)} and ${rupees(c2 * unit)}. On ${firstOf(k)}, ${A} ${withdraws ? 'withdraws' : 'brings in a further'} ${rupees(wd * unit)} of capital. The profit for the year to 31 March 2027 is ${rupees(profit)}. What is ${T}’s share?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [CAPITAL_TIME, YEAR, NO_OTHER_TERMS],
      hints: [`${A}’s capital was ${rupees(c1 * unit)} for ${k} months and ${rupees(after * unit)} for ${12 - k} months.`, `${B}’s capital was ${rupees(c2 * unit)} for 12 months.`],
      working: [
        { title: `${A}`, text: `${rupees(c1 * unit)} × ${k} + ${rupees(after * unit)} × ${12 - k} = ${rupees(wA * unit)}` },
        { title: `${B}`, text: `${rupees(c2 * unit)} × 12 = ${rupees(wB * unit)}` },
        { title: 'Share', text: `Ratio ${ra}:${rb}; ${T} gets ${rupees(profit)} × ${askA ? ra : rb}/${ra + rb} = ${rupees(share)}` },
      ],
      explanation: `Counting ${A}’s capital month by month gives capital-months of ${rupees(wA * unit)} against ${B}’s ${rupees(wB * unit)}, the ratio ${ra}:${rb}, so ${T} gets ${rupees(share)}.`,
      answer: share,
      errors: [
        err(fromA(c1 * 12), `Used ${A}’s opening capital for the whole year.`, `${A}’s capital changed on ${firstOf(k)}, so each part of the year is counted at its own capital.`, true),
        err(fromA(after * 12), `Used ${A}’s capital after the change for the whole year.`, `For the first ${k} months ${A}’s capital was ${rupees(c1 * unit)}.`),
        err(fromA(((c1 + after) / 2) * 12), `Averaged ${A}’s two capitals without weighting them by months.`, `The two capitals were in for ${k} and ${12 - k} months, not six months each.`),
        err(profit - share, `Gave ${askA ? B : A}’s share.`, `The question asks for ${T}’s share.`),
        err(profit / 2, 'Shared the profit equally.', 'The partners share by capital × time.'),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const t = q.prompt.text;
    const m = /start .+ with capitals of ₹ [\d,]+ and ₹ [\d,]+\. On (1 \S+ \d{4}), (\S+) (withdraws|brings in a further)/.exec(t);
    const names = /2026, (\S+) and (\S+) start/.exec(t);
    const T = /What is (\S+)’s share\?/.exec(t)?.[1];
    const [c1, c2, w, profit] = rupeesIn(t) as [number, number, number, number];
    if (!m || !names || T === undefined || profit === undefined) return false;
    const changeAt = 12 - monthsFrom(` ${m[1] ?? ''} `);
    // Running total of capital-months, one month at a time.
    let a = 0;
    let b = 0;
    for (let month = 0; month < 12; month++) {
      a += month < changeAt ? c1 : m[3] === 'withdraws' ? c1 - w : c1 + w;
      b += c2;
    }
    return shows(q, (profit * (T === names[1] ? a : b)) / (a + b));
  },
};

// ---------------------------------------------------------------- c7: a working partner's salary, then capital × time

export const salaryThenShareTemplate: Template<McqQuestion> = {
  ...mcqMeta('salary-then-capital-time', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const unit = rng.step(10000, 60000, 5000);
    const t1 = rng.int(1, 9);
    const t2 = rng.int(1, 9);
    const m2 = rng.pick([12, 12, 9, 8, 6, 4]);
    const salary = rng.step(2000, 15000, 500);
    const w = lowest([t1 * 12, t2 * m2]);
    const [w1, w2] = w as [number, number];
    if (w1 === w2) return null;
    const part = rng.step(1000, 25000, 500);
    const rest = part * (w1 + w2);
    const profit = rest + 12 * salary;
    if (rest < 12 * salary || profit > 2000000) return null;
    const [A, B] = people(rng, 2, PEOPLE) as [string, string];
    const total = 12 * salary + part * w1;
    const shareOf = (amount: number) => (amount * w1) / (w1 + w2);
    const text = `${A} and ${B} are partners in ${rng.pick(FIRMS)}. ${A} runs the shop and is paid a salary of ${rupees(salary)} a month out of the profit; what is left is shared in the ratio of capital × time. The profit for the year, before the salary, is ${rupees(profit)}. How much does ${A} receive in all from the profit?`;
    return numericMcq(rng, {
      prompt: rich(text, [table(['Partner', 'Capital', 'Months in the business'], [[A, rupees(t1 * unit), '12'], [B, rupees(t2 * unit), String(m2)]])]),
      conventions: [CAPITAL_TIME, YEAR_12, 'The salary is paid for all 12 months.'],
      hints: [`Take the year’s salary, 12 × ${rupees(salary)}, out of the profit first.`, `Share the rest in the ratio ${rupees(t1 * unit)} × 12 : ${rupees(t2 * unit)} × ${m2}.`],
      working: [
        { title: 'Salary for the year', text: `12 × ${rupees(salary)} = ${rupees(12 * salary)}` },
        { title: 'Profit left to share', text: `${rupees(profit)} − ${rupees(12 * salary)} = ${rupees(rest)}` },
        { title: 'Ratio', text: `${rupees(t1 * unit)} × 12 : ${rupees(t2 * unit)} × ${m2} = ${w1}:${w2}` },
        { title: `${A} in all`, text: `${rupees(12 * salary)} + ${rupees(rest)} × ${w1}/${w1 + w2} = ${rupees(total)}` },
      ],
      explanation: `${A} gets the salary of ${rupees(12 * salary)} and ${w1}/${w1 + w2} of the remaining ${rupees(rest)}, which is ${rupees(part * w1)}: ${rupees(total)} in all.`,
      answer: total,
      errors: [
        err(shareOf(profit), 'Left out the salary and shared the whole profit.', `${A} is paid the salary first, and only what is left is shared.`, true),
        err(12 * salary + shareOf(profit), 'Added the salary but shared the whole profit too.', 'The salary comes out of the profit, so less is left to share.'),
        err(part * w1, `Gave ${A}’s share of what is left, without the salary.`, `The question asks for everything ${A} receives from the profit.`),
        err(salary + shareOf(profit - salary), 'Took the salary for one month only.', `The salary is ${rupees(salary)} a month for 12 months.`),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const t = q.prompt.text;
    const [salary, profit] = rupeesIn(t) as [number, number];
    const r1 = cellsOf(q, 0);
    const r2 = cellsOf(q, 1);
    if (profit === undefined) return false;
    const a = readNumber(r1[1]) * readNumber(r1[2]);
    const b = readNumber(r2[1]) * readNumber(r2[2]);
    let left = profit;
    for (let m = 0; m < 12; m++) left -= salary;
    return shows(q, 12 * salary + (left * a) / (a + b));
  },
};

// ---------------------------------------------------------------- c7: a late partner's capital, from the profit ratio

export const joiningCapitalTemplate: Template<McqQuestion> = {
  ...mcqMeta('late-partner-capital', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const unit = rng.step(10000, 60000, 5000);
    const c1 = rng.int(1, 9);
    const c2 = rng.int(1, 9);
    if (c1 === c2) return null;
    const j = rng.int(2, 9);
    const t = 12 - j;
    if (j === t) return null;
    const [a, b] = lowest([12 * c1, c2 * t]) as [number, number];
    if (a === b || a > 40 || b > 40) return null;
    const C1 = c1 * unit;
    const X = c2 * unit;
    const [A, B] = people(rng, 2, PEOPLE) as [string, string];
    const text = `${A} starts ${rng.pick(FIRMS)} on 1 April 2026 with ${rupees(C1)}. On ${firstOf(j)}, ${B} joins as a partner and brings in capital. The profit for the year to 31 March 2027 is shared between ${A} and ${B} in the ratio ${a}:${b}. How much capital did ${B} bring in?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [CAPITAL_TIME, YEAR, 'No capital is withdrawn during the year.'],
      hints: [`${A}’s capital is in for 12 months; ${B}’s from ${firstOf(j)}, which is ${t} months.`, `Solve ${rupees(C1)} × 12 : X × ${t} = ${a}:${b}.`],
      working: [
        { title: 'Months', text: `${A} 12, ${B} ${t}` },
        { title: 'Equation', text: `${b} × ${rupees(C1)} × 12 = ${a} × X × ${t}` },
        { title: `${B}’s capital`, text: `X = ${rupees(b * C1 * 12)} ÷ ${a * t} = ${rupees(X)}` },
      ],
      explanation: `${rupees(C1)} × 12 : ${rupees(X)} × ${t} is ${ratio(12 * C1, X * t)}, the profit-sharing ratio, so ${B} brought in ${rupees(X)}.`,
      answer: X,
      errors: [
        err(whole((C1 * b) / a), 'Ignored the months and took the profit ratio as the ratio of capitals.', `${B}’s capital was in for only ${t} months, so it must be larger to earn the same share.`, true),
        err(whole((12 * C1 * b) / (a * j)), `Used the ${j} months before ${B} joined instead of the ${t} months after.`, `${B}’s capital counts from ${firstOf(j)} to 31 March 2027: ${t} months.`),
        err(whole((12 * C1 * a) / (b * t)), 'Read the profit ratio the wrong way round.', `${A}’s term in the ratio is ${a} and ${B}’s is ${b}.`),
        err(whole((C1 * b * t) / (12 * a)), `Swapped the months: gave ${A} ${t} months and ${B} 12.`, `${A}’s capital is in for all 12 months and ${B}’s for ${t}, so ${rupees(C1)} × 12 : X × ${t} = ${a}:${b}.`),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const t = q.prompt.text;
    const [C1] = rupeesIn(t);
    const on = /On (1 \S+ \d{4}),/.exec(t)?.[1];
    const r = ratiosIn(t)[0];
    if (C1 === undefined || on === undefined || r?.length !== 2) return false;
    const X = readNumber(answerText(q));
    return sameRatio([C1 * 12, X * monthsFrom(` ${on} `)], r);
  },
};
