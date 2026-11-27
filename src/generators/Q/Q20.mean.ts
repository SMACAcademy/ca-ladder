/**
 * Q20 arithmetic-mean templates: the mean of raw figures, discrete and grouped tables (c1), the
 * assumed-mean shortcut and the effect of a change of origin and scale (c2), combined, corrected and
 * missing figures (c3) and weighted means (c4). Each verify works from the printed figures by a
 * different route from the generator (deviations from another origin, a substitution back into the
 * data, or totals rebuilt from the answer).
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  CLASS_LIMITS,
  DISCRETE_CONTEXTS,
  DP2,
  MID_VALUES,
  PEOPLE,
  PERCENT2,
  RAW_CONTEXTS,
  RUPEES_PAISE,
  SAME_RULE,
  TOWNS,
  answerText,
  classLabel,
  discreteTable,
  err,
  exactTo,
  fig,
  groupedMean,
  groupedShape,
  groupedTable,
  humpFreqs,
  listText,
  mcqMeta,
  mean,
  midOf,
  near,
  numbersIn,
  numericMcq,
  optionNumber,
  pickWhere,
  roundSafe,
  range,
  readGrouped,
  readPairs,
  shows,
  sorted,
  sum,
  totalOf,
  uniqueMaxIndex,
  valueFormat,
  withRetries,
  type Grouped,
  type McqBody,
  type OptionFormat,
} from './Q20.shared';

// ---------------------------------------------------------------- c1: mean of raw figures

export const amRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('am-raw', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(RAW_CONTEXTS);
    const n = rng.int(5, 9);
    const xs = Array.from({ length: n - 1 }, () => rng.int(ctx.lo, ctx.hi));
    const last = pickWhere(rng, range(ctx.lo, ctx.hi), (v) => exactTo((sum(xs) + v) / n, 2));
    if (last === null) return null;
    xs.push(last);
    const data = rng.shuffle(xs);
    const total = sum(data);
    const m = total / n;
    const s = sorted(data);
    const median = n % 2 === 1 ? (s[(n - 1) / 2] as number) : ((s[n / 2 - 1] as number) + (s[n / 2] as number)) / 2;
    const lowest = s[0] as number;
    const highest = s[n - 1] as number;
    return numericMcq(rng, {
      prompt: rich(`${ctx.intro(n, rng.pick(TOWNS))}: ${listText(data)}. What is the arithmetic mean?`),
      conventions: [DP2],
      hints: ['Add all the figures.', `Divide the total by the number of figures, ${n}.`],
      working: [
        { title: 'Total', text: `${data.join(' + ')} = ${total}` },
        { title: 'Mean', text: `${total} ÷ ${n} = ${fig(m)} ${ctx.unit}` },
      ],
      explanation: `The arithmetic mean is the total of the figures divided by how many there are: ${total} ÷ ${n} = ${fig(m)} ${ctx.unit}.`,
      answer: m,
      errors: [
        err(median, 'Gave the middle figure of the ordered list.', 'The middle figure is the median; the arithmetic mean shares the total equally among all the figures.', true),
        err(total / (n - 1), 'Divided the total by one less than the number of figures.', `There are ${n} figures, so the total is divided by ${n}.`),
        err(total / (n + 1), 'Divided the total by one more than the number of figures.', `There are ${n} figures, so the total is divided by ${n}.`),
        err((lowest + highest) / 2, 'Averaged only the smallest and the largest figures.', 'The mean uses every figure, not just the two extremes.'),
      ],
      format: valueFormat(2, ctx.unit),
    });
  }),
  verify(q) {
    const data = numbersIn(/: ([\d, and]+)\. What/.exec(q.prompt.text)?.[1] ?? '');
    if (data.length < 5) return false;
    // Deviations from the first figure, then shift back.
    const origin = data[0] as number;
    return shows(q, origin + sum(data.map((x) => x - origin)) / data.length);
  },
};

// ---------------------------------------------------------------- c1: mean of a discrete table

export const amDiscreteTemplate: Template<McqQuestion> = {
  ...mcqMeta('am-discrete', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(DISCRETE_CONTEXTS);
    const k = rng.int(5, 7);
    const x0 = rng.pick(ctx.first);
    const xs = range(x0, x0 + k - 1);
    const N = rng.pick([20, 25, 40, 50]);
    const fs = humpFreqs(rng, k, N);
    const sfx = sum(xs.map((x, i) => x * (fs[i] as number)));
    const m = sfx / N;
    if (!exactTo(m, 2)) return null;
    const top = uniqueMaxIndex(fs);
    const errors: CommonError<number>[] = [
      err(sfx / k, 'Divided Σfx by the number of different values.', `The mean shares Σfx among all ${N} observations, so divide by the total frequency N = ${N}.`, true),
      err(mean(xs), 'Averaged the values without using their frequencies.', 'Each value counts as many times as it occurs, so it is weighted by its frequency.'),
      err(N / k, 'Averaged the frequencies.', 'The frequencies count how often each value occurs; the mean is of the values themselves.'),
    ];
    if (top >= 0) errors.push(err(xs[top] as number, 'Gave the value with the highest frequency.', 'The value that occurs most often is the mode, not the mean.'));
    return numericMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find ${ctx.meanOf}.`, [discreteTable(ctx, xs, fs)]),
      conventions: [DP2],
      hints: ['Multiply each value by its frequency and add the products to get Σfx.', 'Divide Σfx by the total frequency N.'],
      working: [
        { title: 'Σfx', text: `${xs.map((x, i) => `${x} × ${fs[i]}`).join(' + ')} = ${sfx}` },
        { title: 'N', text: `${fs.join(' + ')} = ${N}` },
        { title: 'Mean', text: `${sfx} ÷ ${N} = ${fig(m)}` },
      ],
      explanation: `For a frequency table the mean is Σfx ÷ N = ${sfx} ÷ ${N} = ${fig(m)}.`,
      answer: m,
      errors,
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const { x, f } = readPairs(q);
    if (x.length < 5 || x.some(Number.isNaN) || f.some(Number.isNaN)) return false;
    // Deviations from the middle value of the table.
    const origin = x[Math.floor(x.length / 2)] as number;
    const N = sum(f);
    return shows(q, origin + sum(x.map((v, i) => (v - origin) * (f[i] as number))) / N);
  },
};

// ---------------------------------------------------------------- c1: mean of a grouped table

/** A grouped table whose mean comes out to at most two decimals, or null. */
function groupedWithCleanMean(rng: Parameters<Template['generate']>[0], totals: number[], kMin = 5, kMax = 7) {
  const shape = groupedShape(rng, kMin, kMax);
  const g: Grouped = { start: shape.start, width: shape.width, freqs: humpFreqs(rng, shape.k, rng.pick(totals)) };
  const m = groupedMean(g);
  return exactTo(m, 2) ? { ...shape, g, m } : null;
}

export const amGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('am-grouped', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const made = groupedWithCleanMean(rng, [20, 25, 40, 50, 80, 100]);
    if (made === null) return null;
    const { ctx, g, m } = made;
    const N = totalOf(g);
    const k = g.freqs.length;
    const mids = g.freqs.map((_, i) => midOf(g, i));
    const sfm = sum(mids.map((x, i) => x * (g.freqs[i] as number)));
    const c = g.width;
    return numericMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find the arithmetic mean ${ctx.name}.`, [groupedTable(ctx, g)]),
      conventions: [CLASS_LIMITS, MID_VALUES, DP2],
      hints: ['Find the mid-value m of each class.', 'Mean = Σfm ÷ N.'],
      working: [
        { title: 'Mid-values', text: mids.map((x) => fig(x)).join(', ') },
        { title: 'Σfm', text: `${mids.map((x, i) => `${fig(x)} × ${g.freqs[i]}`).join(' + ')} = ${fig(sfm)}` },
        { title: 'Mean', text: `${fig(sfm)} ÷ ${N} = ${fig(m)}` },
      ],
      explanation: `Each class stands at its mid-value, so the mean is Σfm ÷ N = ${fig(sfm)} ÷ ${N} = ${fig(m)}.`,
      answer: m,
      errors: [
        err(m - c / 2, 'Used the lower class limits instead of the mid-values.', 'A class is represented by its mid-value, which is half a class width above the lower limit.', true),
        err(m + c / 2, 'Used the upper class limits instead of the mid-values.', 'A class is represented by its mid-value, which is half a class width below the upper limit.'),
        err(sfm / k, 'Divided Σfm by the number of classes.', `Σfm is shared among all ${N} observations, so divide by N = ${N}.`),
        err(mean(mids), 'Averaged the mid-values without using the frequencies.', 'Each mid-value counts as many times as its class frequency.'),
      ],
      format: ctx.format(2),
    });
  }),
  verify(q) {
    const { lo, hi, f } = readGrouped(q);
    if (lo.length < 5 || [...lo, ...hi, ...f].some(Number.isNaN)) return false;
    // Step deviations from the mid-value of the first class.
    const c = (hi[0] as number) - (lo[0] as number);
    const A = ((lo[0] as number) + (hi[0] as number)) / 2;
    const u = lo.map((l, i) => ((l + (hi[i] as number)) / 2 - A) / c);
    return shows(q, A + (c * sum(u.map((x, i) => x * (f[i] as number)))) / sum(f));
  },
};

// ---------------------------------------------------------------- c2: change of origin and scale

type Rule = { kind: 'linear'; a: number; b: number } | { kind: 'coded'; a: number; h: number } | { kind: 'words'; a: number; b: number };

const MEASURES = ['mean', 'median', 'mode'] as const;

function ruleText(r: Rule): string {
  if (r.kind === 'linear') return `y = ${r.a} + ${r.b}x`;
  if (r.kind === 'coded') return `y = (x − ${r.a}) ÷ ${r.h}`;
  return `each observation is increased by ${r.a} and the result is multiplied by ${r.b}`;
}

function applyRule(r: Rule, x: number): number {
  if (r.kind === 'linear') return r.a + r.b * x;
  if (r.kind === 'coded') return (x - r.a) / r.h;
  return (x + r.a) * r.b;
}

export const originScaleMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('origin-scale-mean', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const measure = rng.pick(MEASURES);
    const kind = rng.pick(['linear', 'coded', 'words'] as const);
    let r: Rule;
    let M: number;
    let errors: CommonError<number>[];
    if (kind === 'linear') {
      r = { kind, a: rng.int(2, 30), b: rng.int(2, 5) };
      M = rng.int(12, 60);
      errors = [
        err(r.b * M, 'Applied the multiplier but left out the added constant.', `A change of origin moves the ${measure} too: add ${r.a} after multiplying.`, true),
        err(M + r.a, 'Added the constant but left out the multiplier.', `A change of scale multiplies the ${measure} too: multiply by ${r.b}.`),
        err(r.b * (M + r.a), 'Added the constant before multiplying.', `y = ${r.a} + ${r.b}x multiplies x first and then adds ${r.a}.`),
        err(M, `Assumed the ${measure} does not change.`, `The ${measure} follows the same rule as every observation.`),
      ];
    } else if (kind === 'coded') {
      const h = rng.pick([2, 4, 5, 10]);
      const a = rng.step(10, 60, 5);
      M = a + h * rng.int(2, 12) + rng.pick([0, h / 2]);
      r = { kind, a, h };
      errors = [
        err(M / h, 'Divided by the scale but did not subtract the origin.', `Subtract ${a} from the ${measure} first, then divide by ${h}.`, true),
        err(M - a, 'Subtracted the origin but did not divide by the scale.', `Every observation is divided by ${h}, so the ${measure} is too.`),
        err((M + a) / h, 'Added the origin instead of subtracting it.', `The rule subtracts ${a} from each observation.`),
        err(M, `Assumed the ${measure} does not change.`, `The ${measure} follows the same rule as every observation.`),
      ];
    } else {
      r = { kind, a: rng.int(2, 15), b: rng.int(2, 4) };
      M = rng.int(12, 60);
      errors = [
        err(r.b * M + r.a, 'Multiplied first and added the constant afterwards.', `Each observation is increased by ${r.a} first, so the ${measure} becomes (${M} + ${r.a}) × ${r.b}.`, true),
        err(M + r.a, 'Added the constant but left out the multiplier.', `The increased values are multiplied by ${r.b}, and so is the ${measure}.`),
        err(r.b * M, 'Multiplied but left out the increase.', `Each observation is first increased by ${r.a}.`),
        err(M, `Assumed the ${measure} does not change.`, `The ${measure} follows the same rule as every observation.`),
      ];
    }
    const answer = applyRule(r, M);
    if (!exactTo(answer, 2)) return null;
    const lead = rng.pick([
      `The ${measure} of a set of observations x is ${fig(M)}.`,
      `For the daily sales x of a shop in ${rng.pick(TOWNS)}, the ${measure} is ${fig(M)}.`,
      `The ${measure} of the scores x of a group of candidates is ${fig(M)}.`,
    ]);
    const change = r.kind === 'words' ? `Now ${ruleText(r)}.` : `Each observation is changed to ${ruleText(r)}.`;
    return numericMcq(rng, {
      prompt: rich(`${lead} ${change} What is the ${measure} of the new values?`),
      conventions: [SAME_RULE, DP2],
      hints: [`The ${measure} changes by the same rule as each observation.`, 'Apply the rule to the given figure in the same order of steps.'],
      working: [{ title: `New ${measure}`, text: r.kind === 'linear' ? `${r.a} + ${r.b} × ${fig(M)} = ${fig(answer)}` : r.kind === 'coded' ? `(${fig(M)} − ${r.a}) ÷ ${r.h} = ${fig(answer)}` : `(${fig(M)} + ${r.a}) × ${r.b} = ${fig(answer)}` }],
      explanation: `The mean, median and mode all follow a change of origin and scale exactly as each observation does, so the new ${measure} is ${fig(answer)}.`,
      answer,
      errors,
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const M = Number(/ is ([\d.]+)\./.exec(t)?.[1]);
    const linear = /y = (\d+) \+ (\d+)x/.exec(t);
    const coded = /y = \(x − (\d+)\) ÷ (\d+)/.exec(t);
    const words = /increased by (\d+) and the result is multiplied by (\d+)/.exec(t);
    const rule: ((x: number) => number) | null = linear
      ? (x) => Number(linear[1]) + Number(linear[2]) * x
      : coded
        ? (x) => (x - Number(coded[1])) / Number(coded[2])
        : words
          ? (x) => (x + Number(words[1])) * Number(words[2])
          : null;
    if (rule === null || Number.isNaN(M)) return false;
    // A linear rule maps the average of two points equally spaced about M to the new measure.
    return shows(q, (rule(M - 7) + rule(M + 7)) / 2);
  },
};

// ---------------------------------------------------------------- c2: assumed mean and step deviations

export const amStepDeviationTemplate: Template<McqQuestion> = {
  ...mcqMeta('am-step-deviation', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const made = groupedWithCleanMean(rng, [40, 50, 60, 80, 100], 6, 7);
    if (made === null) return null;
    const { ctx, g, m } = made;
    const k = g.freqs.length;
    const N = totalOf(g);
    const c = g.width;
    const aIndex = rng.int(2, k - 3);
    const A = midOf(g, aIndex);
    const u = g.freqs.map((_, i) => i - aIndex);
    const sfu = sum(u.map((x, i) => x * (g.freqs[i] as number)));
    if (sfu === 0) return null;
    return numericMcq(rng, {
      prompt: rich(
        `The table shows the ${ctx.about}. Taking the assumed mean A = ${fig(A)} and step deviations u = (m − ${fig(A)}) ÷ ${c}, where m is the mid-value of a class, find the arithmetic mean ${ctx.name}.`,
        [groupedTable(ctx, g)],
      ),
      conventions: [CLASS_LIMITS, MID_VALUES, DP2],
      hints: [`u runs …, −1, 0, 1, … with 0 at the class whose mid-value is ${fig(A)}.`, 'Mean = A + (Σfu ÷ N) × c.'],
      working: [
        { title: 'Step deviations', text: `u = ${u.join(', ')}` },
        { title: 'Σfu', text: `${u.map((x, i) => `(${x} × ${g.freqs[i]})`).join(' + ')} = ${sfu}` },
        { title: 'Mean', text: `${fig(A)} + (${sfu} ÷ ${N}) × ${c} = ${fig(m)}` },
      ],
      explanation: `The step deviations shrink the arithmetic; multiplying Σfu ÷ N by the class width ${c} turns it back into the units of the data: mean = ${fig(m)}.`,
      answer: m,
      errors: [
        err(A + sfu / N, 'Did not multiply Σfu ÷ N by the class width.', `The deviations were divided by ${c}, so the correction must be multiplied by ${c}.`, true),
        err(A - (sfu / N) * c, 'Subtracted the correction from A instead of adding it.', 'Mean = A + (Σfu ÷ N) × c; the sign of Σfu already says which way to move.'),
        err(A + (sfu / k) * c, 'Divided Σfu by the number of classes.', `Σfu is shared among all ${N} observations, so divide by N = ${N}.`),
        err(m - c / 2, 'Used the lower class limits instead of the mid-values.', 'The step deviations are measured from mid-values.'),
      ],
      format: ctx.format(2),
    });
  }),
  verify(q) {
    const { lo, hi, f } = readGrouped(q);
    if (lo.length < 5 || [...lo, ...hi, ...f].some(Number.isNaN)) return false;
    // Direct method: Σfm ÷ N.
    return shows(q, sum(lo.map((l, i) => ((l + (hi[i] as number)) / 2) * (f[i] as number))) / sum(f));
  },
};

// ---------------------------------------------------------------- c2: a linear relation between two variables

export const originScaleRelationTemplate: Template<McqQuestion> = {
  ...mcqMeta('origin-scale-relation', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const measure = rng.pick(MEASURES);
    const [a, b] = rng.shuffle([2, 3, 4, 5]) as [number, number];
    const M = rng.int(10, 40);
    const y = rng.int(6, 45) + (b % 2 === 0 ? rng.pick([0, 0.5]) : 0);
    const c = a * M + b * y;
    const answer = (c - a * M) / b;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `Two variables x and y are related by ${a}x + ${b}y = ${fig(c)}. The ${measure} of x is ${M}. Find the ${measure} of y.`,
          `For every observation, ${a}x + ${b}y = ${fig(c)}. If the ${measure} of x is ${M}, what is the ${measure} of y?`,
        ]),
      ),
      conventions: [SAME_RULE, DP2],
      hints: [`Write y in terms of x: y = (${fig(c)} − ${a}x) ÷ ${b}.`, `The ${measure} of y follows the same rule.`],
      working: [
        { title: 'y in terms of x', text: `y = (${fig(c)} − ${a}x) ÷ ${b}` },
        { title: `${measure.charAt(0).toUpperCase()}${measure.slice(1)} of y`, text: `(${fig(c)} − ${a} × ${M}) ÷ ${b} = ${fig(answer)}` },
      ],
      explanation: `Since y = (${fig(c)} − ${a}x) ÷ ${b} for every observation, the ${measure} of y is (${fig(c)} − ${a} × ${M}) ÷ ${b} = ${fig(answer)}.`,
      answer,
      errors: [
        err((c + a * M) / b, `Added ${a}x instead of subtracting it when making y the subject.`, `${a}x moves to the other side as −${a}x: y = (${fig(c)} − ${a}x) ÷ ${b}.`, true),
        err(c - a * M, `Did not divide by ${b}.`, `The relation gives ${b}y, so divide by ${b} to get y.`),
        err((c - b * M) / a, 'Swapped the coefficients of x and y.', `x carries ${a} and y carries ${b}.`),
        err((c - M) / b, `Did not multiply the ${measure} of x by ${a}.`, `Every x is multiplied by ${a} in the relation.`),
        err(M, `Assumed y has the same ${measure} as x.`, `y is tied to x by the relation, so its ${measure} follows from it.`),
      ],
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const m = /(\d)x \+ (\d)y = ([\d,.]+)\D.*?of x is (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const [a, b, c, M] = [m[1], m[2], m[3], m[4]].map((s) => Number((s ?? '').replace(/,/g, ''))) as [number, number, number, number];
    // Substitute back: a × M + b × answer must give c.
    return near(a * M + b * optionNumber(answerText(q)), c, 1e-6);
  },
};

// ---------------------------------------------------------------- c3: combined mean of two groups

interface GroupContext {
  groups: [string, string];
  /** Column head for the group means, e.g. 'Mean mark'. */
  head: string;
  /** 'a mean mark of 56', 'a mean daily wage of ₹ 560'. */
  phrase: (x: number) => string;
  /** 'mean mark', for the question. */
  noun: string;
  /** A figure of the variable as written in a sentence: '64.5', '₹ 645.16', '64.5 kg'. */
  show: (x: number) => string;
  /** Members of a group: 'students', 'workers'. */
  members: string;
  lo: number;
  hi: number;
  format: OptionFormat;
}

const GROUP_CONTEXTS: GroupContext[] = [
  { groups: ['Section A', 'Section B'], head: 'Mean mark', phrase: (x) => `a mean mark of ${fig(x)}`, noun: 'mean mark', show: (x) => fig(x), members: 'students', lo: 38, hi: 82, format: valueFormat(2, 'marks') },
  { groups: ['the morning shift', 'the evening shift'], head: 'Mean daily wage (₹)', phrase: (x) => `a mean daily wage of ₹ ${fig(x)}`, noun: 'mean daily wage', show: (x) => `₹ ${fig(x)}`, members: 'workers', lo: 420, hi: 780, format: RUPEES_PAISE },
  { groups: ['the first batch', 'the second batch'], head: 'Mean weight (kg)', phrase: (x) => `a mean weight of ${fig(x)} kg`, noun: 'mean weight', show: (x) => `${fig(x)} kg`, members: 'trainees', lo: 45, hi: 78, format: valueFormat(2, 'kg') },
  { groups: ['the girls’ hostel', 'the boys’ hostel'], head: 'Mean monthly mess bill (₹)', phrase: (x) => `a mean monthly mess bill of ₹ ${fig(x)}`, noun: 'mean monthly mess bill', show: (x) => `₹ ${fig(x)}`, members: 'residents', lo: 2400, hi: 3600, format: RUPEES_PAISE },
  { groups: ['the Pune depot', 'the Nagpur depot'], head: 'Mean daily distance (km)', phrase: (x) => `a mean daily distance of ${fig(x)} km`, noun: 'mean daily distance', show: (x) => `${fig(x)} km`, members: 'drivers', lo: 140, hi: 320, format: valueFormat(2, 'km') },
];

/** Two group sizes whose total is one of `totals`, so a combined mean comes out to few decimals. */
function twoSizes(rng: Parameters<Template['generate']>[0], totals: number[]): [number, number] {
  const total = rng.pick(totals);
  const n1 = rng.int(Math.round(total * 0.25), Math.round(total * 0.75));
  return [n1, total - n1];
}

const capitalise = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;

const groupTable = (ctx: GroupContext, rows: [string, string, string][]) =>
  table(['Group', `Number of ${ctx.members}`, ctx.head], rows.map((r) => [...r]));

export const combinedMeanTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('combined-mean-two', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(GROUP_CONTEXTS);
    const [n1, n2] = twoSizes(rng, [25, 50, 75, 100, 40, 80]);
    if (n1 === n2) return null;
    const x1 = rng.int(ctx.lo, ctx.hi);
    const x2 = rng.int(ctx.lo, ctx.hi);
    if (Math.abs(x1 - x2) < 4) return null;
    const combined = (n1 * x1 + n2 * x2) / (n1 + n2);
    if (!exactTo(combined, 2)) return null;
    const [g1, g2] = ctx.groups.map(capitalise) as [string, string];
    return numericMcq(rng, {
      prompt: rich(`The table gives the size and ${ctx.noun} of two groups. Find the ${ctx.noun} of the two groups taken together.`, [
        groupTable(ctx, [
          [g1, String(n1), fig(x1)],
          [g2, String(n2), fig(x2)],
        ]),
      ]),
      conventions: [DP2],
      hints: ['Each group’s total is its size × its mean.', 'Combined mean = (n₁x̄₁ + n₂x̄₂) ÷ (n₁ + n₂).'],
      working: [
        { title: 'Totals', text: `${n1} × ${fig(x1)} = ${fig(n1 * x1)}; ${n2} × ${fig(x2)} = ${fig(n2 * x2)}` },
        { title: 'Combined mean', text: `(${fig(n1 * x1)} + ${fig(n2 * x2)}) ÷ ${n1 + n2} = ${fig(combined)}` },
      ],
      explanation: `The combined mean is the grand total divided by the combined size: ${fig(n1 * x1 + n2 * x2)} ÷ ${n1 + n2} = ${fig(combined)}. It lies nearer the mean of the larger group.`,
      answer: combined,
      errors: [
        err((x1 + x2) / 2, 'Took the simple average of the two means.', 'The groups are of different sizes, so each mean is weighted by its group size.', true),
        err((n2 * x1 + n1 * x2) / (n1 + n2), 'Weighted each mean by the other group’s size.', `${g1} has ${n1} members and ${g2} has ${n2}.`),
        err(x1 + x2, 'Added the two means.', 'Means cannot be added; add the group totals and divide by the combined size.'),
      ],
      format: ctx.format,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [n1, x1] = [optionNumber(rows[0]?.[1] ?? ''), optionNumber(rows[0]?.[2] ?? '')];
    const [n2, x2] = [optionNumber(rows[1]?.[1] ?? ''), optionNumber(rows[1]?.[2] ?? '')];
    // Start from the first mean and move towards the second by the second group's share.
    return shows(q, x1 + ((x2 - x1) * n2) / (n1 + n2));
  },
};

export const combinedFindOtherTemplate: Template<McqQuestion> = {
  ...mcqMeta('combined-find-other', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(GROUP_CONTEXTS);
    const [n1, n2] = twoSizes(rng, [25, 50, 75, 100, 40, 80]);
    if (n1 === n2) return null;
    const x1 = rng.int(ctx.lo, ctx.hi);
    const x2 = rng.int(ctx.lo, ctx.hi);
    if (Math.abs(x1 - x2) < 4) return null;
    const N = n1 + n2;
    const M = (n1 * x1 + n2 * x2) / N;
    if (!exactTo(M, 2)) return null;
    const [g1, g2] = ctx.groups;
    return numericMcq(rng, {
      prompt: rich(
        `${g1.charAt(0).toUpperCase()}${g1.slice(1)} has ${n1} ${ctx.members} with ${ctx.phrase(x1)}. Taken together with the ${n2} ${ctx.members} of ${g2}, the ${ctx.noun} is ${ctx.show(M)}. What is the ${ctx.noun} of ${g2}?`,
      ),
      conventions: [DP2],
      hints: ['The combined total = combined size × combined mean.', `Take ${g1}’s total away and divide by the size of ${g2}.`],
      working: [
        { title: 'Combined total', text: `${N} × ${fig(M)} = ${fig(N * M)}` },
        { title: `Total of ${g1}`, text: `${n1} × ${fig(x1)} = ${fig(n1 * x1)}` },
        { title: `Mean of ${g2}`, text: `(${fig(N * M)} − ${fig(n1 * x1)}) ÷ ${n2} = ${fig(x2)}` },
      ],
      explanation: `${g2.charAt(0).toUpperCase()}${g2.slice(1)} accounts for ${fig(N * M)} − ${fig(n1 * x1)} = ${fig(n2 * x2)} of the total, shared among ${n2} members: a mean of ${fig(x2)}.`,
      answer: x2,
      errors: [
        err(2 * M - x1, 'Treated the combined mean as the simple average of the two means.', 'The groups differ in size, so the combined mean is weighted by the sizes.', true),
        err((N * M - n1 * x1) / N, `Divided the remaining total by the combined size ${N}.`, `The remaining total belongs to the ${n2} members of ${g2} only.`),
        err((N * M - n1 * x1) / n1, `Divided the remaining total by the size of ${g1}.`, `The remaining total belongs to the ${n2} members of ${g2}.`),
      ],
      format: ctx.format,
    });
  }),
  verify(q) {
    const nums = numbersIn(q.prompt.text);
    const [n1, x1, n2, M] = [nums[0], nums[1], nums[2], nums[3]] as [number, number, number, number];
    // Rebuild the combined mean from the chosen answer.
    const x2 = optionNumber(answerText(q));
    return near((n1 * x1 + n2 * x2) / (n1 + n2), M, 0.006);
  },
};

// ---------------------------------------------------------------- c3: a missing figure

export const missingValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('missing-value', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(RAW_CONTEXTS);
    const n = rng.int(5, 8);
    const shown = Array.from({ length: n - 1 }, () => rng.int(ctx.lo, ctx.hi));
    const S = sum(shown);
    const missing = pickWhere(rng, range(ctx.lo, ctx.hi), (v) => (S + v) % n === 0 && v - (S + v) / n >= Math.max(3, v / 8));
    if (missing === null) return null;
    const m = (S + missing) / n;
    const opening = ctx.intro(n, rng.pick(TOWNS));
    const intro = opening.replace(/ (are|is)$/, '');
    const verb = / is$/.test(opening) ? 'has' : 'have';
    return numericMcq(rng, {
      prompt: rich(`${intro} ${verb} an arithmetic mean of ${m} ${ctx.unit}. One figure has been lost; the other ${n - 1} are ${listText(shown)}. Find the lost figure.`),
      conventions: [],
      hints: [`All ${n} figures add up to ${n} × ${m}.`, 'Take away the total of the figures you know.'],
      working: [
        { title: 'Total of all figures', text: `${n} × ${m} = ${n * m}` },
        { title: 'Total of the known figures', text: `${shown.join(' + ')} = ${S}` },
        { title: 'Lost figure', text: `${n * m} − ${S} = ${missing}` },
      ],
      explanation: `The mean fixes the total: ${n} × ${m} = ${n * m}. The known figures make ${S}, so the lost figure is ${missing} ${ctx.unit}.`,
      answer: missing,
      errors: [
        err((n - 1) * m - S, `Multiplied the mean by the ${n - 1} figures shown.`, `The mean ${m} is of all ${n} figures, so the total is ${n} × ${m}.`, true),
        err(n * m, 'Did not take away the known figures.', `${n * m} is the total of all ${n} figures.`),
        err(S / (n - 1), 'Gave the mean of the figures shown.', 'The question asks for the lost figure, not an average.'),
        err(m, 'Took the lost figure to be the mean.', 'Only if the other figures averaged the same would that be so.'),
      ],
      format: valueFormat(0, ctx.unit),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = Number(/mean of (\d+)/.exec(t)?.[1]);
    const shown = numbersIn(/ are ([\d, and]+)\. Find/.exec(t)?.[1] ?? '');
    if (shown.length < 4 || Number.isNaN(m)) return false;
    // Adding the chosen figure back must restore the stated mean.
    return near(mean([...shown, optionNumber(answerText(q))]), m, 1e-9);
  },
};

// ---------------------------------------------------------------- c3: correcting a mean

export const correctedMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('corrected-mean', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = rng.pick(PEOPLE);
    const misread = rng.bool(0.6);
    const m = rng.int(30, 75);
    if (misread) {
      const n = rng.pick([20, 25, 40, 50]);
      const a = rng.int(20, 95);
      const b = rng.int(20, 95);
      const flip = (v: number) => (v % 10) * 10 + Math.floor(v / 10);
      const a2 = flip(a);
      const b2 = rng.bool() ? flip(b) : b + rng.pick([-10, 10, 20]);
      if (a2 === a || b2 === b || b2 <= 0 || a2 < 10) return null;
      const delta = a + b - a2 - b2;
      const answer = m + delta / n;
      if (delta === 0 || !exactTo(answer, 2)) return null;
      return numericMcq(rng, {
        prompt: rich(
          `${who} found the mean of ${n} observations to be ${m}. Later it was noticed that ${a} had been copied as ${a2} and ${b} as ${b2}. What is the correct mean?`,
        ),
        conventions: [DP2],
        hints: ['Rebuild the wrong total from the wrong mean.', 'Take out the wrongly copied figures, put in the right ones, and divide again.'],
        working: [
          { title: 'Wrong total', text: `${n} × ${m} = ${fig(n * m)}` },
          { title: 'Correct total', text: `${fig(n * m)} − ${a2} − ${b2} + ${a} + ${b} = ${fig(n * m + delta)}` },
          { title: 'Correct mean', text: `${fig(n * m + delta)} ÷ ${n} = ${fig(answer)}` },
        ],
        explanation: `Correcting the total by ${delta > 0 ? '+' : '−'}${Math.abs(delta)} changes the mean by ${fig(delta / n)}, giving ${fig(answer)}.`,
        answer,
        errors: [
          err(m - delta / n, 'Applied the correction the wrong way round.', `Take out the wrong figures ${a2} and ${b2} and put back the right ones ${a} and ${b}.`, true),
          err(m + delta, 'Did not divide the net correction by the number of observations.', `A change of ${Math.abs(delta)} in the total moves the mean by ${Math.abs(delta)} ÷ ${n}.`),
          err(m + (a - a2) / n, 'Corrected only the first wrongly copied figure.', `${b} was also copied wrongly, as ${b2}.`),
        ],
        format: valueFormat(2),
      });
    }
    const n = rng.pick([21, 26, 41, 51]);
    const x = rng.int(10, 120);
    if (Math.abs(x - m) < 6) return null;
    const answer = (n * m - x) / (n - 1);
    if (!exactTo(answer, 2)) return null;
    return numericMcq(rng, {
      prompt: rich(`The mean of ${n} observations recorded by ${who} is ${m}. One observation, ${x}, was entered by mistake and has to be removed. Find the mean of the remaining observations.`),
      conventions: [DP2],
      hints: ['Rebuild the total from the mean.', `Remove ${x} and divide by the new number of observations.`],
      working: [
        { title: 'Total', text: `${n} × ${m} = ${fig(n * m)}` },
        { title: 'After removal', text: `${fig(n * m)} − ${x} = ${fig(n * m - x)}, shared among ${n - 1} observations` },
        { title: 'Mean', text: `${fig(n * m - x)} ÷ ${n - 1} = ${fig(answer)}` },
      ],
      explanation: `Removing ${x} leaves a total of ${fig(n * m - x)} over ${n - 1} observations, a mean of ${fig(answer)}.`,
      answer,
      errors: [
        err((n * m - x) / n, `Divided by ${n} after removing the observation.`, `Only ${n - 1} observations remain.`, true),
        err((n * m + x) / (n - 1), `Added ${x} instead of taking it away.`, `${x} was wrongly included, so it is taken out of the total.`),
        err(m - (m - x) / (n - 1), 'Moved the mean the wrong way.', `Removing a value ${x > m ? 'above' : 'below'} the mean ${x > m ? 'lowers' : 'raises'} the mean.`),
      ],
      format: valueFormat(2),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const nums = numbersIn(t);
    const ans = optionNumber(answerText(q));
    const copied = [...t.matchAll(/(\d+) (?:had been copied )?as (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
    if (copied.length === 2) {
      const [n, m] = [nums[0], nums[1]] as [number, number];
      // Correct each observation one at a time, then average.
      let total = n * m;
      for (const [right, wrong] of copied) total += right - wrong;
      return shows(q, total / n) && Number.isFinite(ans);
    }
    const [n, m, x] = [nums[0], nums[1], nums[2]] as [number, number, number];
    // Put the removed value back: the remaining mean and the value must rebuild the old total.
    return near(ans * (n - 1) + x, n * m, 0.006 * (n - 1));
  },
};

export const correctedCombinedTemplate: Template<McqQuestion> = {
  ...mcqMeta('corrected-combined-mean', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const ctx = GROUP_CONTEXTS[0] as GroupContext;
    const [n1, n2] = twoSizes(rng, [50, 75, 100, 40, 80]);
    if (n1 === n2) return null;
    const x1 = rng.int(45, 75);
    const x2 = rng.int(45, 75);
    const right = rng.int(30, 95);
    const wrong = (right % 10) * 10 + Math.floor(right / 10);
    if (wrong === right || wrong < 10) return null;
    const N = n1 + n2;
    const fixed1 = n1 * x1 - wrong + right;
    const answer = (fixed1 + n2 * x2) / N;
    const unfixed = (n1 * x1 + n2 * x2) / N;
    if (!exactTo(answer, 2)) return null;
    const who = rng.pick(PEOPLE);
    return numericMcq(rng, {
      prompt: rich(
        `Section A has ${n1} students with a mean mark of ${x1}; Section B has ${n2} students with a mean mark of ${x2}. ${who} then finds that one Section A student’s mark of ${right} was entered as ${wrong}. What is the correct mean mark of all ${N} students?`,
      ),
      conventions: [DP2],
      hints: ['Correct Section A’s total first.', 'Then add Section B’s total and divide by the combined number of students.'],
      working: [
        { title: 'Section A total', text: `${n1} × ${x1} − ${wrong} + ${right} = ${fig(fixed1)}` },
        { title: 'Section B total', text: `${n2} × ${x2} = ${fig(n2 * x2)}` },
        { title: 'Combined mean', text: `(${fig(fixed1)} + ${fig(n2 * x2)}) ÷ ${N} = ${fig(answer)}` },
      ],
      explanation: `With Section A’s total corrected to ${fig(fixed1)}, the grand total is ${fig(fixed1 + n2 * x2)} over ${N} students: ${fig(answer)} marks.`,
      answer,
      errors: [
        err(unfixed, 'Combined the two means without correcting the wrong entry.', `Section A’s total must first change by ${right} − ${wrong}.`, true),
        err((n1 * x1 + wrong - right + n2 * x2) / N, 'Applied the correction the wrong way round.', `Take out ${wrong} and put in ${right}.`),
        err((fixed1 / n1 + x2) / 2, 'Averaged the two section means after correcting.', 'The sections differ in size, so weight each mean by its size.'),
        err(fixed1 / n1, 'Gave only Section A’s corrected mean.', 'The question asks for the mean of both sections together.'),
      ],
      format: ctx.format,
    });
  }),
  verify(q) {
    const nums = numbersIn(q.prompt.text);
    const [n1, x1, n2, x2, right, wrong] = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]] as number[] as [number, number, number, number, number, number];
    // Both sections' totals, the second corrected by the difference, then one division.
    const totals = [n1 * x1 + (right - wrong), n2 * x2];
    return shows(q, sum(totals) / (n1 + n2));
  },
};

// ---------------------------------------------------------------- c3: two missing frequencies

export const missingTwoFrequenciesTemplate: Template<McqQuestion> = {
  ...mcqMeta('missing-two-frequencies', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const shape = groupedShape(rng, 5, 5);
    const N = rng.pick([40, 50, 60, 80, 100]);
    const g: Grouped = { start: shape.start, width: shape.width, freqs: humpFreqs(rng, 5, N, 2) };
    const m = groupedMean(g);
    if (!exactTo(m, 2)) return null;
    const [i, j] = (sorted(rng.shuffle([0, 1, 2, 3, 4]).slice(0, 2)) as [number, number]);
    const fi = g.freqs[i] as number;
    const fj = g.freqs[j] as number;
    if (fi === fj) return null;
    const askFirst = rng.bool();
    const answer = askFirst ? fi : fj;
    const other = askFirst ? fj : fi;
    const S = fi + fj;
    const mi = midOf(g, i);
    const mj = midOf(g, j);
    const known = g.freqs.map((f, x) => (x === i || x === j ? 0 : f));
    const N0 = sum(known);
    const sum0 = sum(known.map((f, x) => f * midOf(g, x)));
    const T = m * N - sum0;
    const solve = (t: number) => (askFirst ? (mj * S - t) / (mj - mi) : (t - mi * S) / (mj - mi));
    const lowerLimits = solve(T + (N * g.width) / 2);
    const knownOnly = solve(m * N0 - sum0);
    const label = askFirst ? 'f₁' : 'f₂';
    const { ctx } = shape;
    return numericMcq(rng, {
      prompt: rich(
        `The table shows the ${ctx.about}. The total frequency is ${N} and the arithmetic mean is ${fig(m)}. Two frequencies, f₁ and f₂, are missing. Find ${label}.`,
        [groupedTable(ctx, g, { [i]: 'f₁', [j]: 'f₂' })],
      ),
      conventions: [CLASS_LIMITS, MID_VALUES],
      hints: [`The frequencies add up to ${N}, so f₁ + f₂ = ${N} − ${N0} = ${S}.`, `Σfm = ${fig(m)} × ${N}; write it with f₁ and f₂ and solve the two equations together.`],
      working: [
        { title: 'From the total', text: `f₁ + f₂ = ${N} − ${N0} = ${S}` },
        { title: 'From the mean', text: `${fig(sum0)} + ${fig(mi)}f₁ + ${fig(mj)}f₂ = ${fig(m)} × ${N} = ${fig(m * N)}, so ${fig(mi)}f₁ + ${fig(mj)}f₂ = ${fig(T)}` },
        { title: 'Solve', text: `f₁ = ${fi} and f₂ = ${fj}, so ${label} = ${answer}` },
      ],
      explanation: `The total frequency gives f₁ + f₂ = ${S} and the mean gives ${fig(mi)}f₁ + ${fig(mj)}f₂ = ${fig(T)}; together they give f₁ = ${fi} and f₂ = ${fj}.`,
      answer,
      errors: [
        err(other, 'Solved the equations but swapped the two unknowns.', `f₁ belongs to the class ${classLabel(g, i)} and f₂ to the class ${classLabel(g, j)}.`, true),
        err(S / 2, 'Split the missing total equally between the two classes.', 'The mean decides how the missing total is divided; the two frequencies need not be equal.'),
        err(S, 'Stopped at f₁ + f₂ and gave the total of the two missing frequencies.', `f₁ + f₂ = ${S} is only the first equation; the mean gives the second.`),
        ...[
          err(lowerLimits, 'Used the lower class limits instead of the mid-values.', 'Each class is represented by its mid-value.'),
          err(knownOnly, 'Multiplied the mean by the known frequencies only.', `Σfm = mean × N, with N = ${N} including the missing frequencies.`),
        ].filter((e) => e.value < S),
      ],
      format: valueFormat(0),
    });
  }),
  verify(q) {
    const { lo, hi, f } = readGrouped(q);
    const N = Number(/total frequency is (\d+)/.exec(q.prompt.text)?.[1]);
    const m = Number(/mean is ([\d.,]+)\./.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    const askFirst = /Find f₁/.test(q.prompt.text);
    const gaps = f.map((x, i) => (Number.isNaN(x) ? i : -1)).filter((i) => i >= 0);
    if (gaps.length !== 2) return false;
    const ans = optionNumber(answerText(q));
    const rest = N - sum(f.filter((x) => !Number.isNaN(x))) - ans;
    // Fill both gaps and recompute the mean from the mid-values.
    const filled = f.map((x, i) => (i === gaps[askFirst ? 0 : 1] ? ans : i === gaps[askFirst ? 1 : 0] ? rest : x));
    const mids = lo.map((l, i) => (l + (hi[i] as number)) / 2);
    return rest >= 0 && near(sum(filled.map((x, i) => x * (mids[i] as number))) / N, m, 1e-6);
  },
};

// ---------------------------------------------------------------- c4: weighted means

interface WeightContext {
  intro: string;
  itemHead: string;
  valueHead: string;
  weightHead: string;
  items: string[];
  lo: number;
  hi: number;
  wLo: number;
  wHi: number;
  format: OptionFormat;
  what: string;
}

const WEIGHT_CONTEXTS: WeightContext[] = [
  {
    intro: 'A college gives each paper a number of credits, and a student’s overall score is the mean of the paper marks weighted by the credits.',
    itemHead: 'Paper',
    valueHead: 'Marks',
    weightHead: 'Credits',
    items: ['Accounts', 'Economics', 'Law', 'Statistics', 'English'],
    lo: 42,
    hi: 96,
    wLo: 1,
    wHi: 5,
    format: valueFormat(2, 'marks'),
    what: 'the student’s weighted mean mark',
  },
  {
    intro: 'A hotel buys vegetables in the quantities and at the prices below.',
    itemHead: 'Vegetable',
    valueHead: 'Price per kg (₹)',
    weightHead: 'Quantity (kg)',
    items: ['Onions', 'Potatoes', 'Tomatoes', 'Cabbage', 'Carrots'],
    lo: 18,
    hi: 64,
    wLo: 10,
    wHi: 60,
    format: RUPEES_PAISE,
    what: 'the average price per kilogram',
  },
  {
    intro: 'A course grade combines the parts of the assessment with the weights shown.',
    itemHead: 'Part',
    valueHead: 'Score out of 100',
    weightHead: 'Weight',
    items: ['Class test', 'Assignment', 'Project', 'Final exam'],
    lo: 40,
    hi: 98,
    wLo: 1,
    wHi: 6,
    format: valueFormat(2),
    what: 'the weighted mean score',
  },
];

export const weightedMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('weighted-mean', 'c4', 'easy', 3),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(WEIGHT_CONTEXTS);
    const k = rng.int(3, Math.min(4, ctx.items.length));
    const items = rng.shuffle(ctx.items).slice(0, k);
    const xs = items.map(() => rng.int(ctx.lo, ctx.hi));
    const ws = items.map(() => (ctx.wHi > 10 ? rng.step(ctx.wLo, ctx.wHi, 5) : rng.int(ctx.wLo, ctx.wHi)));
    if (new Set(ws).size < 2) return null;
    const W = sum(ws);
    const swx = sum(xs.map((x, i) => x * (ws[i] as number)));
    const answer = swx / W;
    if (!exactTo(answer, 2)) return null;
    const reversed = [...ws].reverse();
    // With quantities as weights, Σwx ÷ k is a total bill, not a price, so it is no trap; the price of
    // the item bought in the largest quantity is.
    const heaviest = ws.indexOf(Math.max(...ws));
    const byQuantity = ctx.weightHead.startsWith('Quantity') && ws.lastIndexOf(Math.max(...ws)) === heaviest;
    return numericMcq(rng, {
      prompt: rich(`${ctx.intro} Find ${ctx.what}.`, [
        table([ctx.itemHead, ctx.valueHead, ctx.weightHead], items.map((it, i) => [it, String(xs[i]), String(ws[i])])),
      ]),
      conventions: [DP2],
      hints: ['Multiply each figure by its weight and add the products.', 'Divide by the total of the weights.'],
      working: [
        { title: 'Σwx', text: `${xs.map((x, i) => `${x} × ${ws[i]}`).join(' + ')} = ${fig(swx)}` },
        { title: 'Σw', text: `${ws.join(' + ')} = ${W}` },
        { title: 'Weighted mean', text: `${fig(swx)} ÷ ${W} = ${fig(answer)}` },
      ],
      explanation: `The weighted mean is Σwx ÷ Σw = ${fig(swx)} ÷ ${W} = ${fig(answer)}.`,
      answer,
      errors: [
        err(mean(xs), 'Took the simple mean of the figures, ignoring the weights.', 'Items with larger weights must count for more.', true),
        err(swx / k, 'Divided Σwx by the number of items.', `Divide by the total weight Σw = ${W}.`),
        err(sum(xs.map((x, i) => x * (reversed[i] as number))) / W, 'Paired the weights with the wrong figures.', 'Each figure is multiplied by the weight in its own row.'),
        ...(byQuantity
          ? [err(xs[heaviest] as number, `Gave the price of ${(items[heaviest] as string).toLowerCase()}, the item bought in the largest quantity.`, 'Every item’s price counts, each in proportion to its quantity.')]
          : []),
      ],
      format: ctx.format,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const xs = rows.map((r) => Number(r[1]));
    const ws = rows.map((r) => Number(r[2]));
    // Deviations from the first figure, weighted.
    const origin = xs[0] as number;
    return shows(q, origin + sum(xs.map((x, i) => (x - origin) * (ws[i] as number))) / sum(ws));
  },
};

const COLLEGES = ['Ahilya College', 'Bhagat Singh College', 'Chanakya College', 'Durgavati College', 'Eknath College', 'Fatima Sheikh College'];

export const weightedPassPercentTemplate: Template<McqQuestion> = {
  ...mcqMeta('weighted-pass-percent', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(3, 4);
    const names = rng.shuffle(COLLEGES).slice(0, k);
    const ns = names.map(() => rng.step(80, 480, 20));
    const ps = names.map(() => rng.step(55, 95, 5));
    if (new Set(ns).size < k || new Set(ps).size < k) return null;
    const passed = ns.map((n, i) => (n * (ps[i] as number)) / 100);
    const total = sum(ns);
    const answer = roundSafe((sum(passed) * 100) / total, 2);
    if (answer === null) return null;
    const rev = [...ps].reverse();
    const mid = sorted(ps);
    const median = k % 2 === 1 ? (mid[(k - 1) / 2] as number) : ((mid[k / 2 - 1] as number) + (mid[k / 2] as number)) / 2;
    return numericMcq(rng, {
      prompt: rich(`The table shows how many candidates each college sent for a university examination and the percentage of them who passed. What percentage of all the candidates passed?`, [
        table(['College', 'Candidates', 'Pass percentage'], names.map((c, i) => [c, String(ns[i]), `${ps[i]}%`])),
      ]),
      conventions: [DP2],
      hints: ['Turn each percentage into a number of candidates who passed.', 'Divide the total who passed by the total who sat.'],
      working: [
        { title: 'Passed', text: names.map((c, i) => `${ps[i]}% of ${ns[i]} = ${passed[i]}`).join('; ') },
        { title: 'Overall', text: `${fig(sum(passed))} ÷ ${fig(total)} × 100 = ${fig(answer)}%` },
      ],
      explanation: `The overall pass percentage is a mean of the college percentages weighted by the number of candidates: ${fig(sum(passed))} of ${fig(total)} passed, which is ${fig(answer)}%.`,
      answer,
      errors: [
        err(mean(ps), 'Took the simple average of the percentages.', 'The colleges sent different numbers of candidates, so each percentage is weighted by its number of candidates.', true),
        err(sum(ns.map((n, i) => n * (rev[i] as number))) / total, 'Paired the percentages with the wrong colleges.', 'Each percentage applies to its own college’s candidates.'),
        err(median, 'Took the middle percentage.', 'A middle value is not an average weighted by the candidates.'),
      ],
      format: PERCENT2,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    // Count the candidates who failed, then the pass share is what is left.
    const failed = sum(rows.map((r) => (Number(r[1]) * (100 - optionNumber(r[2] ?? ''))) / 100));
    const total = sum(rows.map((r) => Number(r[1])));
    return shows(q, 100 - (failed * 100) / total);
  },
};

const GROCERS = ['Annapurna Kirana', 'Sai Krupa Stores', 'Lakshmi Provision Stores', 'Kaveri Traders', 'Noor General Stores', 'Patel Wholesale Mart'];

const BLENDS = [
  { item: 'tea', unit: 'kg', units: 'kg', lo: 180, hi: 520, step: 10 },
  { item: 'rice', unit: 'kg', units: 'kg', lo: 40, hi: 120, step: 2 },
  { item: 'groundnut oil', unit: 'litre', units: 'litres', lo: 140, hi: 260, step: 5 },
  { item: 'coffee powder', unit: 'kg', units: 'kg', lo: 360, hi: 900, step: 20 },
];

export const weightedMixQuantityTemplate: Template<McqQuestion> = {
  ...mcqMeta('weighted-mix-quantity', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick(BLENDS);
    const [p1, p2] = sorted([rng.step(b.lo, b.hi, b.step), rng.step(b.lo, b.hi, b.step)]) as [number, number];
    if (p2 - p1 < 4 * b.step) return null;
    const w1 = rng.step(10, 60, 5);
    const w2 = rng.step(10, 80, 5);
    if (w1 === w2) return null;
    const m = (w1 * p1 + w2 * p2) / (w1 + w2);
    if (!Number.isInteger(m)) return null;
    const trader = rng.pick(GROCERS);
    const unitPrice = `₹ ${fig(p1)} a ${b.unit}`;
    return numericMcq(rng, {
      prompt: rich(
        `${trader} has ${w1} ${b.units} of ${b.item} costing ${unitPrice}. How many ${b.units} of a second grade of ${b.item} costing ₹ ${fig(p2)} a ${b.unit} must be mixed with it so that the mixture costs ₹ ${fig(m)} a ${b.unit} on average?`,
      ),
      conventions: ['The average price of the mixture is the mean of the two prices weighted by the quantities.'],
      hints: [`Let the second quantity be w. Then (${w1} × ${p1} + w × ${p2}) ÷ (${w1} + w) = ${m}.`, 'Gather the w terms on one side.'],
      working: [
        { title: 'Equation', text: `${w1} × ${p1} + ${p2}w = ${m}(${w1} + w)` },
        { title: 'Rearranged', text: `(${p2} − ${m})w = ${w1} × (${m} − ${p1})` },
        { title: 'Quantity', text: `w = ${w1} × ${m - p1} ÷ ${p2 - m} = ${w2}` },
      ],
      explanation: `The cheaper ${b.item} is ₹ ${m - p1} below the target and the dearer one ₹ ${p2 - m} above it, so the quantities must be in the ratio ${p2 - m} : ${m - p1}: w = ${w2} ${b.units}.`,
      answer: w2,
      errors: [
        err((w1 * (p2 - m)) / (m - p1), 'Turned the ratio of the quantities upside down.', `The gaps cross over: the quantity of the dearer ${b.item} is proportional to the gap of the cheaper one, ₹ ${m - p1}.`, true),
        err((w1 * (m - p1)) / (p2 - p1), 'Divided by the gap between the two prices.', `The second quantity balances the gap between its own price and the target, ₹ ${p2 - m}.`),
        err(w1, 'Assumed equal quantities give the target price.', `Equal quantities give the simple average ₹ ${fig((p1 + p2) / 2)}, not ₹ ${m}.`),
      ],
      format: valueFormat(0, b.units),
    });
  }),
  verify(q) {
    const nums = numbersIn(q.prompt.text);
    const [w1, p1, p2, m] = [nums[0], nums[1], nums[2], nums[3]] as [number, number, number, number];
    const w2 = optionNumber(answerText(q));
    // The weighted mean of the two prices at the chosen quantity must be the target.
    return near((w1 * p1 + w2 * p2) / (w1 + w2), m, 1e-9);
  },
};

