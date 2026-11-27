/**
 * Q21 range and quartile-deviation templates (c1, c2). Each verify reads the figures back from the
 * printed question and works the measure out by another route (class boundaries from the gap
 * between classes, quartiles by walking the ogive, or the coefficient rebuilt from the answer).
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, numericMcq, roundSafe, shows, withRetries, type McqBody } from '../shared/objective';
import {
  DEC1,
  DEC2,
  DP2,
  FIRMS,
  PCT2,
  PCT_DP2,
  QUARTILE_GROUPED,
  QUARTILE_RAW,
  RANGE_GROUPED,
  SCENES,
  TOWNS,
  WHOLE,
  ascending,
  cellsOf,
  dataIn,
  dataLine,
  distinctValues,
  fig,
  fixed,
  mcqMeta,
  num,
  ordinal,
  person,
  rowsOf,
  sum,
  valueAt,
} from './Q21.shared';

// ---------------------------------------------------------------- c1: coefficient of range, raw data

/** Put the largest and smallest values somewhere inside the list, never first or last. */
function extremesInside(rng: Rng, xs: number[]): number[] {
  const L = Math.max(...xs);
  const S = Math.min(...xs);
  const rest = rng.shuffle(xs.filter((x) => x !== L && x !== S));
  const out = [...rest];
  out.splice(rng.int(1, out.length - 1), 0, L);
  out.splice(rng.int(1, out.length - 1), 0, S);
  return out;
}

export const rangeCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('range-coefficient', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.int(7, 10);
    const xs = extremesInside(rng, distinctValues(rng, n, scene.lo, scene.hi));
    const L = Math.max(...xs);
    const S = Math.min(...xs);
    const first = xs[0] as number;
    const last = xs[n - 1] as number;
    const answer = roundSafe(((L - S) / (L + S)) * 100, 2);
    if (answer === null) return null;
    const ask = rng.pick([
      'Find the coefficient of range.',
      'What is the coefficient of range of these figures?',
      'Work out the coefficient of range.',
    ]);
    return numericMcq(rng, {
      prompt: rich(`${ask}\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [PCT_DP2],
      hints: ['Find the largest value L and the smallest value S first.', 'Coefficient of range = (L − S) ÷ (L + S) × 100.'],
      working: [
        { title: 'Extremes', text: `Largest L = ${L}; smallest S = ${S}` },
        { title: 'Coefficient of range', text: `(${L} − ${S}) ÷ (${L} + ${S}) × 100 = ${fig(L - S)} ÷ ${fig(L + S)} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The range is ${fig(L)} − ${fig(S)} = ${fig(L - S)}. As a share of L + S = ${fig(L + S)}, it gives a coefficient of range of ${answer.toFixed(2)}%.`,
      answer,
      errors: [
        err((Math.abs(first - last) / (first + last)) * 100, 'Took the first and last figures in the list as the extremes.', `The range uses the largest (${L}) and smallest (${S}) values, wherever they sit in the list.`, true),
        err(((L - S) / L) * 100, 'Divided the range by the largest value only.', 'The coefficient of range divides L − S by L + S.'),
        err(((L - S) / S) * 100, 'Divided the range by the smallest value only.', 'The coefficient of range divides L − S by L + S.'),
        err(((L - S) / (L + S)) * 50, 'Halved the coefficient, as if it were a quartile deviation.', 'Only the quartile deviation halves a spread; the coefficient of range is (L − S) ÷ (L + S) × 100.'),
        err(((L - S) / (sum(xs) / n)) * 100, 'Divided the range by the mean.', 'The coefficient of range divides by L + S, not by the mean.'),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const s = ascending(dataIn(q));
    const S = s[0] as number;
    const L = s[s.length - 1] as number;
    // 1 − 2S ÷ (L + S) is the same share as (L − S) ÷ (L + S).
    return shows(q, (1 - (2 * S) / (L + S)) * 100);
  },
};

// ---------------------------------------------------------------- c1: coefficient of range, grouped (inclusive classes)

interface InclusiveScene {
  head: [string, string];
  starts: number[];
  width: number;
  text: (rng: Rng) => string;
}

const INCLUSIVE: InclusiveScene[] = [
  {
    head: ['Marks', 'Number of students'],
    starts: [10, 20, 30],
    width: 10,
    text: (rng) => `The marks of the students of a college in ${rng.pick(TOWNS)} are grouped below.`,
  },
  {
    head: ['Age (in years)', 'Number of members'],
    starts: [20, 25, 30],
    width: 5,
    text: (rng) => `The ages of the members of a walking club in ${rng.pick(TOWNS)} are grouped below.`,
  },
  {
    head: ['Units made in a day', 'Number of workers'],
    starts: [40, 50, 60],
    width: 10,
    text: (rng) => `The daily output of the workers at a garment unit in ${rng.pick(TOWNS)} is grouped below.`,
  },
];

/** '10–19' read back as [10, 19]. */
const limitsOf = (cell: string) => cell.split('–').map(num) as [number, number];

export const rangeGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('range-grouped-boundaries', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(INCLUSIVE);
    const s = rng.pick(scene.starts);
    const w = scene.width;
    const k = rng.int(5, 7);
    const fs = Array.from({ length: k }, () => rng.int(2, 30));
    const rows = fs.map((f, i) => [`${s + i * w}–${s + (i + 1) * w - 1}`, String(f)]);
    const LB = s - 0.5;
    const UB = s + k * w - 0.5;
    const answer = roundSafe(((UB - LB) / (UB + LB)) * 100, 2);
    if (answer === null) return null;
    const fMax = Math.max(...fs);
    const fMin = Math.min(...fs);
    const firstMid = s + (w - 1) / 2;
    const lastMid = s + (k - 1) * w + (w - 1) / 2;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the coefficient of range.`, [table(scene.head, rows)]),
      conventions: [RANGE_GROUPED, PCT_DP2],
      hints: ['The classes are inclusive, so each boundary is half a unit beyond its limit.', 'Coefficient of range = (L − S) ÷ (L + S) × 100, with L and S the outer class boundaries.'],
      working: [
        { title: 'Outer boundaries', text: `Lowest boundary S = ${s} − 0.5 = ${fig(LB)}; highest boundary L = ${s + k * w - 1} + 0.5 = ${fig(UB)}` },
        { title: 'Coefficient of range', text: `(${fig(UB)} − ${fig(LB)}) ÷ (${fig(UB)} + ${fig(LB)}) × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `Between the class boundaries ${fig(LB)} and ${fig(UB)} the range is ${fig(UB - LB)}, so the coefficient of range is ${answer.toFixed(2)}%.`,
      answer,
      errors: [
        err(((k * w - 1) / (UB + LB)) * 100, 'Used the class limits instead of the class boundaries.', `The range is measured between class boundaries: ${fig(LB)} and ${fig(UB)}, not ${s} and ${s + k * w - 1}.`, true),
        err(((lastMid - firstMid) / (lastMid + firstMid)) * 100, 'Used the mid-points of the first and last classes.', 'The range runs from the lowest boundary of the first class to the highest boundary of the last class.'),
        err(((UB - LB) / LB) * 100, 'Divided the range by the lowest boundary only.', 'The coefficient of range divides L − S by L + S.'),
        err(((fMax - fMin) / (fMax + fMin)) * 100, 'Worked with the largest and smallest frequencies.', 'The range is about the values of the variable, not about how often they occur.'),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const [lo1, up1] = limitsOf(rows[0]?.[0] ?? '');
    const [lo2] = limitsOf(rows[1]?.[0] ?? '');
    const [, upK] = limitsOf(rows[rows.length - 1]?.[0] ?? '');
    // Half the gap between one class's upper limit and the next class's lower limit.
    const half = (lo2 - up1) / 2;
    const S = lo1 - half;
    const L = upK + half;
    return shows(q, ((L - S) / (L + S)) * 100);
  },
};

// ---------------------------------------------------------------- c1: largest value from the coefficient of range

const RANGE_SCENES = [
  {
    lo: 120,
    hi: 600,
    text: (rng: Rng, S: number, k: number) =>
      `Over a month, the lowest closing price of a share of ${rng.pick(FIRMS)} was ₹ ${S}, and the coefficient of range of the closing prices was ${k}%. What was the highest closing price, in ₹?`,
  },
  {
    lo: 40,
    hi: 200,
    text: (rng: Rng, S: number, k: number) =>
      `${person(rng)} records the cups of tea sold each day at a stall in ${rng.pick(TOWNS)}. The smallest day’s sale was ${S} cups and the coefficient of range is ${k}%. How many cups were sold on the busiest day?`,
  },
  {
    lo: 60,
    hi: 300,
    text: (rng: Rng, S: number, k: number) =>
      `The lightest parcel booked at a courier office in ${rng.pick(TOWNS)} in a week weighed ${S} kg, and the coefficient of range of the weights was ${k}%. What did the heaviest parcel weigh, in kg?`,
  },
];

export const rangeFromCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('range-largest-from-coefficient', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(RANGE_SCENES);
    const k = rng.pick([10, 20, 25, 30, 40, 50, 60]);
    const S = rng.int(scene.lo, scene.hi);
    const L = (S * (100 + k)) / (100 - k);
    if (!isWhole(L) || L > 2000) return null;
    return numericMcq(rng, {
      prompt: rich(scene.text(rng, S, k)),
      conventions: [],
      hints: [`Write (L − ${S}) ÷ (L + ${S}) = ${k} ÷ 100 and solve for L.`, `L × (100 − ${k}) = ${S} × (100 + ${k}).`],
      working: [
        { title: 'Set up', text: `100 × (L − ${S}) = ${k} × (L + ${S})` },
        { title: 'Solve', text: `L × ${100 - k} = ${S} × ${100 + k}, so L = ${fig(S * (100 + k))} ÷ ${100 - k} = ${fig(L)}` },
      ],
      explanation: `With L = ${fig(L)} and S = ${S}, (L − S) ÷ (L + S) = ${fig(L - S)} ÷ ${fig(L + S)} = ${k}%.`,
      answer: L,
      errors: [
        err(S * (1 + k / 100), 'Read the coefficient of range as the range divided by the smallest value.', 'The coefficient divides L − S by L + S, so L + S, not S, sits below the line.', true),
        err((S * 100) / (100 - k), 'Read the coefficient of range as the range divided by the largest value.', 'The coefficient divides L − S by L + S.'),
        err(L - S, 'Gave the range instead of the largest value.', `The question asks for L itself; the range is L − S = ${fig(L - S)}.`),
        err(L + S, 'Stopped at L + S.', `L + S = ${fig(L + S)} is the denominator of the coefficient, not the largest value.`),
      ],
      format: WHOLE,
    });
  }),
  verify(q) {
    const S = num(/(?:₹ |was |weighed )(\d+)/.exec(q.prompt.text)?.[1]);
    const k = num(/coefficient of range (?:of the [a-z ]+ )?(?:was|is) (\d+)%/.exec(q.prompt.text)?.[1]);
    const L = num(answerText(q));
    // Rebuild the coefficient from the shown answer.
    return Math.abs(((L - S) / (L + S)) * 100 - k) < 1e-9;
  },
};

// ---------------------------------------------------------------- c2: quartile deviation from the quartiles

interface QuartileScene {
  text: (rng: Rng) => string;
  q1: [number, number, number];
  qd: [number, number, number];
}

const QUARTILE_SCENES: QuartileScene[] = [
  { text: (rng) => `The monthly rents (in ₹) of the shops in a market in ${rng.pick(TOWNS)} have these quartiles and median.`, q1: [3000, 6000, 100], qd: [400, 1500, 50] },
  { text: (rng) => `The daily wages (in ₹) of the workers at ${rng.pick(FIRMS)} have these quartiles and median.`, q1: [350, 500, 10], qd: [40, 120, 4] },
  { text: () => 'The marks out of 100 of the students who sat a district-level test have these quartiles and median.', q1: [28, 45, 1], qd: [6, 16, 1] },
  { text: (rng) => `The monthly electricity use (in units) of the households in a colony in ${rng.pick(TOWNS)} has these quartiles and median.`, q1: [90, 160, 2], qd: [20, 70, 2] },
];

function quartilesFor(rng: Rng, scene: QuartileScene) {
  const q1 = rng.step(...scene.q1);
  const qd = rng.step(...scene.qd);
  const q3 = q1 + 2 * qd;
  const shift = rng.int(2, Math.max(2, Math.floor(qd * 0.6))) * (rng.bool() ? 1 : -1);
  const md = q1 + qd + shift;
  return { q1, q3, qd, md };
}

const quartileTable = (q1: number, md: number, q3: number) => table(['Q1', 'Median', 'Q3'], [[fig(q1), fig(md), fig(q3)]]);

export const qdFromQuartilesTemplate: Template<McqQuestion> = {
  ...mcqMeta('qd-from-quartiles', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(QUARTILE_SCENES);
    const { q1, q3, qd, md } = quartilesFor(rng, scene);
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the quartile deviation.`, [quartileTable(q1, md, q3)]),
      conventions: [],
      hints: ['Quartile deviation = (Q3 − Q1) ÷ 2.', 'The median is not needed.'],
      working: [{ title: 'Quartile deviation', text: `(${fig(q3)} − ${fig(q1)}) ÷ 2 = ${fig(q3 - q1)} ÷ 2 = ${fig(qd)}` }],
      explanation: `The quartile deviation is half the spread of the middle half of the data: (${fig(q3)} − ${fig(q1)}) ÷ 2 = ${fig(qd)}.`,
      answer: qd,
      errors: [
        err(q3 - q1, 'Did not halve Q3 − Q1.', 'Q3 − Q1 is the interquartile range; the quartile deviation is half of it.', true),
        err(q3 - md, 'Measured only from the median up to Q3.', 'The quartile deviation uses both quartiles: (Q3 − Q1) ÷ 2.'),
        err(md - q1, 'Measured only from Q1 up to the median.', 'The quartile deviation uses both quartiles: (Q3 − Q1) ÷ 2.'),
        err((q3 - q1) / 4, 'Divided Q3 − Q1 by 4.', 'The quartile deviation is (Q3 − Q1) ÷ 2.'),
        err((q3 + q1) / 2, 'Gave the mid-quartile (Q1 + Q3) ÷ 2.', 'That is an average of the quartiles, a measure of position rather than of spread.'),
      ],
      format: WHOLE,
    });
  }),
  verify(q) {
    const [q1, md, q3] = cellsOf(q).map(num) as [number, number, number];
    // Average of the two half-spreads either side of the median.
    return shows(q, (q3 - md + (md - q1)) / 2);
  },
};

export const qdCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('qd-coefficient', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(QUARTILE_SCENES);
    const { q1, q3, md } = quartilesFor(rng, scene);
    const answer = roundSafe(((q3 - q1) / (q3 + q1)) * 100, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the coefficient of quartile deviation.`, [quartileTable(q1, md, q3)]),
      conventions: [PCT_DP2],
      hints: ['Coefficient of quartile deviation = (Q3 − Q1) ÷ (Q3 + Q1) × 100.'],
      working: [{ title: 'Coefficient', text: `(${fig(q3)} − ${fig(q1)}) ÷ (${fig(q3)} + ${fig(q1)}) × 100 = ${fig(q3 - q1)} ÷ ${fig(q3 + q1)} × 100 = ${answer.toFixed(2)}%` }],
      explanation: `The coefficient compares the gap between the quartiles with their sum: ${answer.toFixed(2)}%.`,
      answer,
      errors: [
        err(((q3 - q1) / 2 / (q3 + q1)) * 100, 'Put the quartile deviation, not Q3 − Q1, over Q3 + Q1.', 'The halves cancel: (Q3 − Q1) ÷ 2 over (Q3 + Q1) ÷ 2 is (Q3 − Q1) ÷ (Q3 + Q1).', true),
        err(((q3 - q1) / q3) * 100, 'Divided by Q3 only.', 'The coefficient divides Q3 − Q1 by Q3 + Q1.'),
        err(((q3 - q1) / q1) * 100, 'Divided by Q1 only.', 'The coefficient divides Q3 − Q1 by Q3 + Q1.'),
        err(((q3 - q1) / 2 / q3) * 100, 'Divided the quartile deviation by Q3.', 'The coefficient is (Q3 − Q1) ÷ (Q3 + Q1) × 100.'),
        err(((q3 - q1) / 2 / md) * 100, 'Divided the quartile deviation by the median.', 'The coefficient asked for is (Q3 − Q1) ÷ (Q3 + Q1) × 100; the median is not used.'),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const [q1, , q3] = cellsOf(q).map(num) as [number, number, number];
    // QD over the mid-quartile is the same ratio.
    return shows(q, (((q3 - q1) / 2) / ((q3 + q1) / 2)) * 100);
  },
};

// ---------------------------------------------------------------- c2: quartile deviation of raw data

export const qdRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('qd-raw-data', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.pick([7, 11, 15]);
    const xs = distinctValues(rng, n, scene.lo, scene.hi);
    const s = ascending(xs);
    const p = (n + 1) / 4;
    const q1 = s[p - 1] as number;
    const q3 = s[3 * p - 1] as number;
    const qd = (q3 - q1) / 2;
    const md = s[(n - 1) / 2] as number;
    const u1 = xs[p - 1] as number;
    const u3 = xs[3 * p - 1] as number;
    const nq1 = valueAt(s, n / 4);
    const nq3 = valueAt(s, (3 * n) / 4);
    return numericMcq(rng, {
      prompt: rich(`Find the quartile deviation of these figures.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [QUARTILE_RAW],
      hints: ['Arrange the figures in ascending order first.', `With n = ${n}, Q1 is the ${ordinal(p)} value and Q3 the ${ordinal(3 * p)} value.`],
      working: [
        { title: 'In order', text: s.join(', ') },
        { title: 'Quartiles', text: `Q1 = ${ordinal(p)} value = ${q1}; Q3 = ${ordinal(3 * p)} value = ${q3}` },
        { title: 'Quartile deviation', text: `(${q3} − ${q1}) ÷ 2 = ${fig(qd)}` },
      ],
      explanation: `Once the figures are in order, Q1 = ${q1} and Q3 = ${q3}, so the quartile deviation is ${fig(qd)}.`,
      answer: qd,
      errors: [
        err(q3 - q1, 'Did not halve Q3 − Q1.', 'Q3 − Q1 is the interquartile range; the quartile deviation is half of it.', true),
        err(Math.abs(u3 - u1) / 2, 'Read the quartiles off the list without arranging it in ascending order.', `In the list as printed, the ${ordinal(p)} and ${ordinal(3 * p)} figures are ${u1} and ${u3}; the quartiles come from the ordered list.`),
        err(((s[n - 1] as number) - (s[0] as number)) / 2, 'Took half the range.', 'The quartile deviation uses Q1 and Q3, not the extremes.'),
        err((nq3 - nq1) / 2, 'Placed the quartiles at the (n ÷ 4)th and (3n ÷ 4)th values.', `For raw data the positions are (n + 1) ÷ 4 = ${p} and 3(n + 1) ÷ 4 = ${3 * p}.`),
        err(q3 - md, 'Measured only from the median up to Q3.', 'The quartile deviation uses both quartiles: (Q3 − Q1) ÷ 2.'),
        err(md - q1, 'Measured only from Q1 up to the median.', 'The quartile deviation uses both quartiles: (Q3 − Q1) ÷ 2.'),
      ],
      format: DEC1,
    });
  }),
  verify(q) {
    const s = ascending(dataIn(q));
    const n = s.length;
    // Count how many figures lie below each quartile: (n + 1) ÷ 4 − 1 and 3(n + 1) ÷ 4 − 1.
    const below1 = (n + 1) / 4 - 1;
    const below3 = (3 * (n + 1)) / 4 - 1;
    const q1 = s.find((x) => s.filter((y) => y < x).length === below1) ?? NaN;
    const q3 = s.find((x) => s.filter((y) => y < x).length === below3) ?? NaN;
    return shows(q, (q3 - q1) / 2);
  },
};

// ---------------------------------------------------------------- c2: quartile deviation of a grouped distribution

interface GroupedScene {
  head: [string, string];
  starts: number[];
  width: number;
  text: (rng: Rng) => string;
}

export const CONTINUOUS: GroupedScene[] = [
  { head: ['Marks', 'Number of students'], starts: [0, 10, 20], width: 10, text: (rng) => `The marks of the students of a school in ${rng.pick(TOWNS)} are grouped below.` },
  { head: ['Weekly wages (in ₹)', 'Number of workers'], starts: [2000, 2500, 3000], width: 500, text: (rng) => `The weekly wages of the workers at ${rng.pick(FIRMS)} are grouped below.` },
  { head: ['Life (in hours)', 'Number of bulbs'], starts: [400, 500, 600], width: 100, text: (rng) => `A batch of bulbs made at a factory in ${rng.pick(TOWNS)} was tested; the lives of the bulbs are grouped below.` },
  { head: ['Age (in years)', 'Number of members'], starts: [10, 20], width: 10, text: (rng) => `The ages of the members of a library in ${rng.pick(TOWNS)} are grouped below.` },
];

export const EXCLUSIVE = 'Classes are exclusive: a class such as 10–20 includes 10 but not 20.';

const classLabel = (lo: number, w: number) => `${fig(lo)}–${fig(lo + w)}`;

/** The value at a cumulative position `t` (not necessarily N × p), by interpolation within its class. */
function groupedAt(lowers: readonly number[], w: number, fs: readonly number[], t: number, divideByCumulative = false): number {
  let cf = 0;
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i] as number;
    if (cf + f >= t) return (lowers[i] as number) + ((t - cf) / (divideByCumulative ? cf + f : f)) * w;
    cf += f;
  }
  return NaN;
}

export const qdGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('qd-grouped', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(CONTINUOUS);
    const s = rng.pick(scene.starts);
    const w = scene.width;
    const k = 6;
    const fs = Array.from({ length: k - 1 }, () => rng.int(3, 24));
    const fits = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((f) => (sum(fs) + f) % 4 === 0);
    fs.push(rng.pick(fits));
    const N = sum(fs);
    const lowers = fs.map((_, i) => s + i * w);
    const q1 = groupedAt(lowers, w, fs, N / 4);
    const q3 = groupedAt(lowers, w, fs, (3 * N) / 4);
    const md = groupedAt(lowers, w, fs, N / 2);
    const answer = roundSafe((q3 - q1) / 2, 2);
    if (answer === null) return null;
    const cum: number[] = [];
    let running = 0;
    for (const f of fs) {
      running += f;
      cum.push(running);
    }
    const i1 = cum.findIndex((c) => c >= N / 4);
    const i3 = cum.findIndex((c) => c >= (3 * N) / 4);
    const cf1 = i1 === 0 ? 0 : (cum[i1 - 1] as number);
    const cf3 = i3 === 0 ? 0 : (cum[i3 - 1] as number);
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the quartile deviation.`, [
        table(scene.head, fs.map((f, i) => [classLabel(lowers[i] as number, w), String(f)])),
      ]),
      conventions: [EXCLUSIVE, QUARTILE_GROUPED, DP2],
      hints: ['Build the cumulative frequencies and find the classes holding the (N ÷ 4)th and (3N ÷ 4)th values.', 'Quartile = l + (position − cf) ÷ f × c, where cf is the cumulative frequency before the class.'],
      working: [
        { title: 'Cumulative frequencies', text: `${cum.join(', ')}; N = ${N}` },
        { title: 'Q1', text: `N ÷ 4 = ${fig(N / 4)}, in class ${classLabel(lowers[i1] as number, w)}: ${fig(lowers[i1] as number)} + (${fig(N / 4)} − ${cf1}) ÷ ${fs[i1]} × ${fig(w)} = ${fig(q1, 4)}` },
        { title: 'Q3', text: `3N ÷ 4 = ${fig((3 * N) / 4)}, in class ${classLabel(lowers[i3] as number, w)}: ${fig(lowers[i3] as number)} + (${fig((3 * N) / 4)} − ${cf3}) ÷ ${fs[i3]} × ${fig(w)} = ${fig(q3, 4)}` },
        { title: 'Quartile deviation', text: `(${fig(q3, 4)} − ${fig(q1, 4)}) ÷ 2 = ${fixed(answer, 2)}` },
      ],
      explanation: `Interpolating within the quartile classes gives Q1 = ${fig(q1, 4)} and Q3 = ${fig(q3, 4)}, so the quartile deviation is ${fixed(answer, 2)}.`,
      answer,
      errors: [
        err(q3 - q1, 'Did not halve Q3 − Q1.', 'Q3 − Q1 is the interquartile range; the quartile deviation is half of it.', true),
        err((groupedAt(lowers, w, fs, (3 * (N + 1)) / 4) - groupedAt(lowers, w, fs, (N + 1) / 4)) / 2, 'Placed the quartiles at (N + 1) ÷ 4 and 3(N + 1) ÷ 4, as for raw data.', 'For a grouped distribution the quartiles are at N ÷ 4 and 3N ÷ 4.'),
        err((groupedAt(lowers, w, fs, (3 * N) / 4, true) - groupedAt(lowers, w, fs, N / 4, true)) / 2, 'Divided by the cumulative frequency instead of the class frequency.', 'In l + (position − cf) ÷ f × c, f is the frequency of the quartile class itself.'),
        err((k * w) / 2, 'Took half the range of the distribution.', 'The quartile deviation uses Q1 and Q3, not the ends of the distribution.'),
        err(q3 - md, 'Measured only from the median up to Q3.', 'The quartile deviation uses both quartiles: (Q3 − Q1) ÷ 2.'),
        err(md - q1, 'Measured only from Q1 up to the median.', 'The quartile deviation uses both quartiles: (Q3 − Q1) ÷ 2.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const classes = rows.map((r) => (r[0] ?? '').split('–').map(num) as [number, number]);
    const fs = rows.map((r) => num(r[1]));
    const N = sum(fs);
    // Walk the ogive: straight lines between (upper boundary, cumulative frequency) points.
    const at = (t: number) => {
      let before = 0;
      for (let i = 0; i < fs.length; i++) {
        const after = before + (fs[i] as number);
        const [lo, up] = classes[i] as [number, number];
        if (after >= t) return lo + ((up - lo) * (t - before)) / (after - before);
        before = after;
      }
      return NaN;
    };
    return shows(q, (at((3 * N) / 4) - at(N / 4)) / 2);
  },
};

// ---------------------------------------------------------------- c2: a quartile from the quartile deviation and its coefficient

export const qdFromCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('qd-quartile-from-coefficient', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([10, 20, 25, 40]);
    const r = 100 / k;
    const what = rng.pick([
      { thing: 'the daily wages (in ₹) of the workers at a brick kiln', min: 250, max: 1000, step: 10 },
      { thing: 'the marks out of 100 of the candidates in an entrance test', min: 10, max: 100, step: 1 },
      { thing: 'the weekly sales (in litres) of the outlets of a dairy cooperative', min: 60, max: 2000, step: 5 },
    ]);
    const choices: number[] = [];
    for (let qd = what.step; qd * (r + 1) <= what.max; qd += what.step) {
      if (qd * (r - 1) >= what.min && Number.isInteger(qd * (r - 1)) && (k !== 40 || qd % 2 === 0)) choices.push(qd);
    }
    if (choices.length === 0) return null;
    const QD = rng.pick(choices);
    const [Q1, Q3] = [QD * (r - 1), QD * (r + 1)];
    const askQ3 = rng.bool();
    const answer = askQ3 ? Q3 : Q1;
    const text = `For ${what.thing}, the quartile deviation is ${fig(QD)} and the coefficient of quartile deviation is ${k}%. Find ${askQ3 ? 'the upper quartile Q3' : 'the lower quartile Q1'}.`;
    const errors = askQ3
      ? [
          err(Q3 / 2, 'Took Q3 − Q1 to be equal to the quartile deviation.', `Q3 − Q1 is twice the quartile deviation: ${fig(2 * QD)}.`, true),
          err(Q1, 'Gave Q1 instead of Q3.', 'The question asks for the upper quartile.'),
          err((Q1 + Q3) / 2, 'Gave the mid-quartile (Q1 + Q3) ÷ 2.', 'Q3 is the mid-quartile plus the quartile deviation.'),
          err(Q1 + Q3, 'Stopped at Q3 + Q1.', `Q3 + Q1 = ${fig(Q1 + Q3)}; with Q3 − Q1 = ${fig(2 * QD)}, Q3 is half their total.`),
        ]
      : [
          err(Q1 / 2, 'Took Q3 − Q1 to be equal to the quartile deviation.', `Q3 − Q1 is twice the quartile deviation: ${fig(2 * QD)}.`, true),
          err(Q3, 'Gave Q3 instead of Q1.', 'The question asks for the lower quartile.'),
          err((Q1 + Q3) / 2, 'Gave the mid-quartile (Q1 + Q3) ÷ 2.', 'Q1 is the mid-quartile minus the quartile deviation.'),
          err(Q1 + Q3, 'Stopped at Q3 + Q1.', `Q3 + Q1 = ${fig(Q1 + Q3)}; with Q3 − Q1 = ${fig(2 * QD)}, Q1 is half their difference.`),
        ];
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: [`Q3 − Q1 = 2 × ${fig(QD)} = ${fig(2 * QD)}.`, `Then Q3 + Q1 = (Q3 − Q1) × 100 ÷ ${k}.`],
      working: [
        { title: 'Difference', text: `Q3 − Q1 = 2 × ${fig(QD)} = ${fig(2 * QD)}` },
        { title: 'Sum', text: `Q3 + Q1 = ${fig(2 * QD)} × 100 ÷ ${k} = ${fig(Q1 + Q3)}` },
        { title: askQ3 ? 'Q3' : 'Q1', text: askQ3 ? `(${fig(Q1 + Q3)} + ${fig(2 * QD)}) ÷ 2 = ${fig(Q3)}` : `(${fig(Q1 + Q3)} − ${fig(2 * QD)}) ÷ 2 = ${fig(Q1)}` },
      ],
      explanation: `The quartiles are Q1 = ${fig(Q1)} and Q3 = ${fig(Q3)}: their gap ${fig(2 * QD)} is ${k}% of their sum ${fig(Q1 + Q3)}.`,
      answer,
      errors,
      format: WHOLE,
    });
  }),
  verify(q) {
    const QD = num(/quartile deviation is ([\d,]+)/.exec(q.prompt.text)?.[1]);
    const k = num(/coefficient of quartile deviation is (\d+)%/.exec(q.prompt.text)?.[1]);
    const a = num(answerText(q));
    const askQ3 = /upper quartile/.test(q.prompt.text);
    const [q1, q3] = askQ3 ? [a - 2 * QD, a] : [a, a + 2 * QD];
    return q1 > 0 && Math.abs(((q3 - q1) / (q3 + q1)) * 100 - k) < 1e-9 && Math.abs((q3 - q1) / 2 - QD) < 1e-9;
  },
};
