/**
 * Q20 positional-average templates: the median and partition values of raw figures, discrete and
 * grouped tables (c5), and the mode with the empirical relation (c6). Grouped answers are checked in
 * `verify` by walking the "less than" cumulative curve (the ogive) and interpolating along it, rather
 * than by the class formula the generator uses; raw-data answers are checked by counting.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  CLASS_LIMITS,
  DISCRETE_CONTEXTS,
  DP1,
  DP2,
  EMPIRICAL,
  GROUPED_MEDIAN,
  GROUPED_MODE,
  MEDIAN_DISCRETE,
  MEDIAN_RAW,
  QUARTILE_RAW,
  RAW_CONTEXTS,
  SAME_RULE,
  TOWNS,
  answerText,
  classLabel,
  cumulative,
  discreteTable,
  err,
  exactTo,
  fig,
  groupedAt,
  groupedShape,
  groupedTable,
  humpFreqs,
  listText,
  lowerOf,
  mcqMeta,
  mean,
  near,
  numbersIn,
  numericMcq,
  optionNumber,
  range,
  readGrouped,
  readPairs,
  roundSafe,
  shows,
  sorted,
  sum,
  textMcq,
  uniqueMaxIndex,
  valueFormat,
  withRetries,
  type Grouped,
  type McqBody,
} from './Q20.shared';

// ---------------------------------------------------------------- readers for verify

/**
 * The value at cumulative position `pos` read off the "less than" ogive of a printed grouped table:
 * the curve joins (lower limit of the first class, 0) to (upper limit of each class, cumulative
 * frequency), and the value is found by interpolating along the segment that reaches `pos`.
 */
function ogiveAt(q: McqQuestion, pos: number, freqs?: number[]): number {
  const { lo, hi, f } = readGrouped(q);
  const fs = freqs ?? f;
  let x0 = lo[0] as number;
  let c0 = 0;
  for (let i = 0; i < fs.length; i++) {
    const x1 = hi[i] as number;
    const c1 = c0 + (fs[i] as number);
    if (c1 >= pos && c1 > c0) return x0 + ((pos - c0) * (x1 - x0)) / (c1 - c0);
    x0 = x1;
    c0 = c1;
  }
  return NaN;
}

/** Distinct whole numbers from lo to hi, n of them, in random order. */
function distinctValues(rng: Rng, n: number, lo: number, hi: number): number[] {
  return rng.shuffle(range(lo, hi)).slice(0, n);
}

/** Value at a 1-based position of an ordered list, interpolating for a fractional position. */
function valueAt(xs: readonly number[], pos: number): number {
  const whole = Math.floor(pos);
  const frac = pos - whole;
  const below = xs[whole - 1] as number;
  return frac === 0 ? below : below + frac * ((xs[whole] as number) - below);
}

/** 1st, 2nd, 3rd, 4th, …, 11th, 12th, 13th, 21st. */
function nth(k: number): string {
  const tens = k % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th';
  return `${k}${suffix}`;
}

/** Subscript digits for a label such as P₂₀ or D₇. */
const sub = (k: number) => String(k).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'.charAt(Number(d)));

const capitalise = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;

/**
 * Options for a value read from a discrete table, where neighbouring values differ by one: shown as
 * whole numbers without the minimum-gap rule of `numericMcq`. A slip is kept only when it is a whole
 * number above zero that differs from the answer; null when the key slip is lost or fewer than three
 * slips remain.
 */
function wholeValueMcq(
  rng: Rng,
  p: Omit<Parameters<typeof textMcq>[1], 'correct' | 'errors'> & { answer: number; errors: CommonError<number>[] },
): McqBody | null {
  const keep = p.errors.filter((e) => Number.isInteger(e.value) && e.value > 0 && e.value !== p.answer);
  if (!keep.some((e) => e.key === true)) return null;
  const { answer, errors, ...rest } = p;
  void errors;
  return textMcq(rng, { ...rest, correct: fig(answer), errors: keep.map((e) => ({ ...e, value: fig(e.value) })) });
}

// ---------------------------------------------------------------- c5: median of raw figures

export const medianRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('median-raw', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(RAW_CONTEXTS);
    const n = rng.int(7, 12);
    const data = distinctValues(rng, n, ctx.lo, ctx.hi);
    const s = sorted(data);
    const odd = n % 2 === 1;
    const median = odd ? (s[(n - 1) / 2] as number) : ((s[n / 2 - 1] as number) + (s[n / 2] as number)) / 2;
    const unsortedMiddle = odd ? (data[(n - 1) / 2] as number) : ((data[n / 2 - 1] as number) + (data[n / 2] as number)) / 2;
    const errors: CommonError<number>[] = [
      err(unsortedMiddle, 'Took the middle figure without first arranging the figures in order.', 'The median is the middle figure only after the figures are arranged from smallest to largest.', true),
      err(mean(data), 'Worked out the arithmetic mean.', 'The median is the middle figure of the ordered list, not the total shared equally.'),
    ];
    if (odd) {
      errors.push(err(s[(n - 1) / 2 - 1] as number, `Took the ((n − 1)/2)-th figure, the ${nth((n - 1) / 2)}.`, `With ${n} figures the middle one is the ((${n} + 1)/2)-th = ${nth((n + 1) / 2)}.`));
      errors.push(err(s[(n + 1) / 2] as number, `Took the ((n + 3)/2)-th figure, one past the middle.`, `With ${n} figures the middle one is the ${nth((n + 1) / 2)}.`));
    } else {
      errors.push(err(s[n / 2 - 1] as number, `Took only the ${nth(n / 2)} figure.`, `With an even number of figures the median is the mean of the ${nth(n / 2)} and ${nth(n / 2 + 1)} figures.`));
      errors.push(err(s[n / 2] as number, `Took only the ${nth(n / 2 + 1)} figure.`, `With an even number of figures the median is the mean of the ${nth(n / 2)} and ${nth(n / 2 + 1)} figures.`));
    }
    return numericMcq(rng, {
      prompt: rich(`${ctx.intro(n, rng.pick(TOWNS))}: ${listText(data)}. Find the median.`),
      conventions: odd ? [MEDIAN_RAW] : [MEDIAN_RAW, DP1],
      hints: ['Arrange the figures from smallest to largest first.', odd ? `With ${n} figures, the median is the ${nth((n + 1) / 2)}.` : `With ${n} figures, average the ${nth(n / 2)} and ${nth(n / 2 + 1)}.`],
      working: [
        { title: 'In order', text: s.join(', ') },
        { title: 'Median', text: odd ? `The ${nth((n + 1) / 2)} figure is ${fig(median)}.` : `(${s[n / 2 - 1]} + ${s[n / 2]}) ÷ 2 = ${fig(median)}` },
      ],
      explanation: `Arranged in order, the middle of the ${n} figures is ${fig(median)} ${ctx.unit}${odd ? '' : ' (the mean of the two middle figures)'}.`,
      answer: median,
      errors,
      format: valueFormat(odd ? 0 : 1, ctx.unit),
    });
  }),
  verify(q) {
    const data = numbersIn(/: ([\d, and]+)\. Find/.exec(q.prompt.text)?.[1] ?? '');
    const n = data.length;
    const m = optionNumber(answerText(q));
    if (n < 7) return false;
    // Count: no more than half lie on either side, and for an even count m sits midway between its neighbours.
    const below = data.filter((x) => x < m);
    const above = data.filter((x) => x > m);
    if (n % 2 === 1) return data.includes(m) && below.length === (n - 1) / 2 && above.length === (n - 1) / 2;
    return below.length === n / 2 && above.length === n / 2 && near(m, (Math.max(...below) + Math.min(...above)) / 2, 1e-9);
  },
};

// ---------------------------------------------------------------- c5: median of a discrete table

export const medianDiscreteTemplate: Template<McqQuestion> = {
  ...mcqMeta('median-discrete', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(DISCRETE_CONTEXTS);
    const k = rng.int(5, 7);
    const x0 = rng.pick(ctx.first);
    const xs = range(x0, x0 + k - 1);
    const N = rng.pick(range(15, 29, 2));
    const fs = humpFreqs(rng, k, N);
    const cf = cumulative(fs);
    const pos = (N + 1) / 2;
    const at = cf.findIndex((c) => c >= pos);
    const median = xs[at] as number;
    const top = uniqueMaxIndex(fs);
    const errors: CommonError<number>[] = [
      err(pos, 'Gave the position of the median instead of the value there.', `(N + 1)/2 = ${pos} says which observation is the median; the answer is the value of the ${nth(pos)} observation.`, true),
      err(xs[Math.floor((k - 1) / 2)] as number, 'Took the middle value of the list, ignoring the frequencies.', 'Each value occurs as many times as its frequency, so count through the cumulative frequencies.'),
      err(cf[at] as number, 'Gave the cumulative frequency of the median value.', 'The cumulative frequency only locates the median; the median is a value of the variable.'),
    ];
    if (top >= 0) {
      errors.push(err(xs[top] as number, 'Gave the value with the highest frequency.', 'That is the mode; the median is the middle observation.'));
      errors.push(err(fs[top] as number, 'Gave the highest frequency.', 'A frequency counts observations; the median is a value of the variable.'));
    }
    return wholeValueMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find the median.`, [discreteTable(ctx, xs, fs)]),
      conventions: [MEDIAN_DISCRETE],
      hints: ['Write the cumulative frequencies.', `Find the first value whose cumulative frequency reaches (N + 1)/2 = ${pos}.`],
      working: [
        { title: 'Cumulative frequencies', text: cf.join(', ') },
        { title: 'Position', text: `(${N} + 1)/2 = ${pos}` },
        { title: 'Median', text: `The cumulative frequency first reaches ${pos} at ${median}.` },
      ],
      explanation: `With N = ${N}, the median is the ${nth(pos)} observation, which falls at the value ${median}.`,
      answer: median,
      errors,
    });
  }),
  verify(q) {
    const { x, f } = readPairs(q);
    const m = optionNumber(answerText(q));
    const N = sum(f);
    // At most half the observations lie strictly below m and at most half strictly above it.
    const below = sum(f.filter((_, i) => (x[i] as number) < m));
    const above = sum(f.filter((_, i) => (x[i] as number) > m));
    return x.includes(m) && below <= (N - 1) / 2 && above <= (N - 1) / 2;
  },
};

// ---------------------------------------------------------------- c5: grouped median and partition values

/** A grouped table of `k` classes and total `N`, with the class at position `pos` not the first. */
function groupedFor(rng: Rng, totals: number[], kMin: number, kMax: number) {
  const shape = groupedShape(rng, kMin, kMax);
  const N = rng.pick(totals);
  const g: Grouped = { start: shape.start, width: shape.width, freqs: humpFreqs(rng, shape.k, N, 2) };
  return { ...shape, g, N };
}

function cfWorking(g: Grouped): string {
  return cumulative(g.freqs)
    .map((c, i) => `${classLabel(g, i)}: ${c}`)
    .join('; ');
}

export const medianGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('median-grouped', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const { ctx, g, N } = groupedFor(rng, [40, 50, 60, 80, 100, 120], 6, 7);
    const c = g.width;
    const { value, i, before } = groupedAt(g, N / 2);
    if (i < 1) return null;
    const answer = roundSafe(value, 2);
    if (answer === null) return null;
    const l = lowerOf(g, i);
    const f = g.freqs[i] as number;
    return numericMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find the median ${ctx.name}.`, [groupedTable(ctx, g)]),
      conventions: [CLASS_LIMITS, GROUPED_MEDIAN, DP2],
      hints: [`N/2 = ${N / 2}. Find the first class whose cumulative frequency reaches it.`, 'Median = l + ((N/2 − F) ÷ f) × c, with F the cumulative frequency before the median class.'],
      working: [
        { title: 'Cumulative frequencies', text: cfWorking(g) },
        { title: 'Median class', text: `N/2 = ${N / 2}, so the median class is ${classLabel(g, i)}: l = ${fig(l)}, F = ${before}, f = ${f}, c = ${c}` },
        { title: 'Median', text: `${fig(l)} + ((${N / 2} − ${before}) ÷ ${f}) × ${c} = ${fig(answer)}` },
      ],
      explanation: `The ${nth(N / 2)} observation lies in the class ${classLabel(g, i)}; interpolating within it gives a median of ${fig(answer)}.`,
      answer,
      errors: [
        err(value - c, 'Took F as the cumulative frequency up to and including the median class.', 'F counts only the observations in the classes before the median class.', true),
        err(value + c, 'Used the upper limit of the median class as l.', 'l is the lower limit of the median class; the interpolation adds on from there.'),
        err(l + c / 2, 'Gave the mid-value of the median class.', 'The median is interpolated within its class; it is the mid-value only by chance.'),
        err(groupedAt(g, (N + 1) / 2).value, 'Located the median from (N + 1)/2 instead of N/2.', 'For grouped data the median is located from N/2.'),
      ],
      format: ctx.format(2),
    });
  }),
  verify(q) {
    const N = sum(readGrouped(q).f);
    return shows(q, ogiveAt(q, N / 2));
  },
};

const ORDINAL = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];

export const quartileRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('quartile-raw', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(RAW_CONTEXTS);
    const n = rng.int(9, 15);
    const k = rng.pick([1, 3]);
    const data = distinctValues(rng, n, ctx.lo, ctx.hi);
    const s = sorted(data);
    const pos = (k * (n + 1)) / 4;
    const answer = valueAt(s, pos);
    const median = valueAt(s, (n + 1) / 2);
    const name = k === 1 ? 'first (lower) quartile Q₁' : 'third (upper) quartile Q₃';
    return numericMcq(rng, {
      prompt: rich(`${ctx.intro(n, rng.pick(TOWNS))}: ${listText(data)}. Find the ${name}.`),
      conventions: [QUARTILE_RAW, DP2],
      hints: ['Arrange the figures in order first.', `The position is ${k}(n + 1)/4 = ${k} × ${n + 1}/4 = ${pos}.`],
      working: [
        { title: 'In order', text: s.join(', ') },
        { title: 'Position', text: `${k} × (${n} + 1) ÷ 4 = ${pos}` },
        {
          title: 'Value',
          text: Number.isInteger(pos)
            ? `The ${nth(pos)} figure is ${fig(answer)}.`
            : `${s[Math.floor(pos) - 1]} + ${fig(pos - Math.floor(pos))} × (${s[Math.floor(pos)]} − ${s[Math.floor(pos) - 1]}) = ${fig(answer)}`,
        },
      ],
      explanation: `In the ordered list the ${name} is at position ${pos}, which gives ${fig(answer)} ${ctx.unit}.`,
      answer,
      errors: [
        err(valueAt(data, pos), 'Counted to the position without first arranging the figures in order.', 'Partition values are read from the figures arranged from smallest to largest.', true),
        err(valueAt(s, Math.max(1, (k * n) / 4)), `Used ${k === 1 ? 'n/4' : '3n/4'} for the position instead of ${k === 1 ? '(n + 1)/4' : '3(n + 1)/4'}.`, `The position of the ${ORDINAL[k]} quartile is ${k}(n + 1)/4 = ${pos}.`),
        err(median, 'Gave the median.', `The median is the second quartile; the question asks for the ${ORDINAL[k]}.`),
        err(valueAt(s, ((4 - k) * (n + 1)) / 4), `Found the ${ORDINAL[4 - k]} quartile instead.`, `The ${ORDINAL[k]} quartile is at ${k}(n + 1)/4.`),
      ],
      format: valueFormat(2, ctx.unit),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const data = sorted(numbersIn(/: ([\d, and]+)\. Find/.exec(t)?.[1] ?? ''));
    const k = /third/.test(t) ? 3 : 1;
    const v = optionNumber(answerText(q));
    // The rank of v, read back off the ordered list, must be k(n + 1)/4.
    const j = data.findIndex((x) => x >= v);
    if (j < 0) return false;
    const rank = data[j] === v ? j + 1 : j + (v - (data[j - 1] as number)) / ((data[j] as number) - (data[j - 1] as number));
    return near(rank, (k * (data.length + 1)) / 4, 1e-6);
  },
};

const QUARTILE_GROUPED =
  'For grouped data, the quartile class is located from kN/4 (N/4 for the first quartile, 3N/4 for the third) and the quartile is found by interpolation within that class.';

export const quartileGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('quartile-grouped', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const { ctx, g, N } = groupedFor(rng, [40, 60, 80, 100, 120], 6, 7);
    const k = rng.pick([1, 3]);
    const c = g.width;
    const { value, i, before } = groupedAt(g, (k * N) / 4);
    if (i < 1) return null;
    const answer = roundSafe(value, 2);
    if (answer === null) return null;
    const l = lowerOf(g, i);
    const f = g.freqs[i] as number;
    const name = k === 1 ? 'first quartile Q₁' : 'third quartile Q₃';
    return numericMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find the ${name} of the ${ctx.name}.`, [groupedTable(ctx, g)]),
      conventions: [CLASS_LIMITS, QUARTILE_GROUPED, DP2],
      hints: [`${k === 1 ? 'N/4' : '3N/4'} = ${(k * N) / 4}. Find the first class whose cumulative frequency reaches it.`, `Q${k === 1 ? '₁' : '₃'} = l + ((${k === 1 ? 'N/4' : '3N/4'} − F) ÷ f) × c.`],
      working: [
        { title: 'Cumulative frequencies', text: cfWorking(g) },
        { title: 'Quartile class', text: `${(k * N) / 4} falls in ${classLabel(g, i)}: l = ${fig(l)}, F = ${before}, f = ${f}, c = ${c}` },
        { title: 'Quartile', text: `${fig(l)} + ((${(k * N) / 4} − ${before}) ÷ ${f}) × ${c} = ${fig(answer)}` },
      ],
      explanation: `The ${nth((k * N) / 4)} observation lies in ${classLabel(g, i)}; interpolating within it gives ${fig(answer)}.`,
      answer,
      errors: [
        err(value - c, 'Took F as the cumulative frequency up to and including the quartile class.', 'F counts only the observations in the classes before the quartile class.', true),
        err(value + c, 'Used the upper limit of the quartile class as l.', 'l is the lower limit of the quartile class.'),
        err(groupedAt(g, ((4 - k) * N) / 4).value, `Found the ${ORDINAL[4 - k]} quartile instead.`, `The ${ORDINAL[k]} quartile is located from ${k === 1 ? 'N/4' : '3N/4'}.`),
        err(groupedAt(g, N / 2).value, 'Found the median instead.', `The median is located from N/2; the ${ORDINAL[k]} quartile from ${k === 1 ? 'N/4' : '3N/4'}.`),
      ],
      format: ctx.format(2),
    });
  }),
  verify(q) {
    const N = sum(readGrouped(q).f);
    const k = /third/.test(q.prompt.text) ? 3 : 1;
    return shows(q, ogiveAt(q, (k * N) / 4));
  },
};

const PARTITION_GROUPED =
  'For grouped data, the k-th decile is located from kN/10 and the k-th percentile from kN/100, and each is found by interpolation within its class.';

export const percentileGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('percentile-grouped', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const { ctx, g, N } = groupedFor(rng, [50, 80, 100, 120, 200], 6, 7);
    const decile = rng.bool();
    const k = decile ? rng.pick([1, 2, 3, 4, 6, 7, 8, 9]) : rng.pick([10, 15, 20, 30, 35, 40, 60, 65, 70, 80, 85, 90]);
    const pos = decile ? (k * N) / 10 : (k * N) / 100;
    const c = g.width;
    const { value, i, before } = groupedAt(g, pos);
    if (i < 1) return null;
    const answer = roundSafe(value, 2);
    if (answer === null) return null;
    const l = lowerOf(g, i);
    const f = g.freqs[i] as number;
    const name = decile ? `${ORDINAL[k]} decile D${sub(k)}` : `${k}th percentile P${sub(k)}`;
    const errors: CommonError<number>[] = [
      err(value - c, 'Took F as the cumulative frequency up to and including the class.', 'F counts only the observations in the classes before the class that holds the position.', true),
      err(value + c, 'Used the upper limit of the class as l.', 'l is the lower limit of the class that holds the position.'),
      err(groupedAt(g, N / 2).value, 'Found the median instead.', `The median is located from N/2 = ${N / 2}; this position is ${fig(pos)}.`),
    ];
    if (decile) {
      errors.push(err(groupedAt(g, (k * N) / 100).value, `Located D${sub(k)} from kN/100 as if it were a percentile.`, `Deciles split the data into ten parts: D${sub(k)} is at ${k}N/10 = ${fig(pos)}.`));
    }
    return numericMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find the ${name}.`, [groupedTable(ctx, g)]),
      conventions: [CLASS_LIMITS, PARTITION_GROUPED, DP2],
      hints: [`The position is ${decile ? `${k}N/10` : `${k}N/100`} = ${fig(pos)}.`, 'Use l + ((position − F) ÷ f) × c for the class that holds the position.'],
      working: [
        { title: 'Cumulative frequencies', text: cfWorking(g) },
        { title: 'Class', text: `Position ${fig(pos)} falls in ${classLabel(g, i)}: l = ${fig(l)}, F = ${before}, f = ${f}, c = ${c}` },
        { title: 'Value', text: `${fig(l)} + ((${fig(pos)} − ${before}) ÷ ${f}) × ${c} = ${fig(answer)}` },
      ],
      explanation: `${decile ? `D${sub(k)}` : `P${sub(k)}`} is the value below which ${decile ? k * 10 : k}% of the observations lie: position ${fig(pos)}, which gives ${fig(answer)}.`,
      answer,
      errors,
      format: ctx.format(2),
    });
  }),
  verify(q) {
    const N = sum(readGrouped(q).f);
    const t = q.prompt.text;
    const d = /(\w+) decile/.exec(t);
    const p = /(\d+)th percentile/.exec(t);
    // A decile is the 10k-th percentile; read both off the ogive by the percentage below.
    const pct = d ? ORDINAL.indexOf(d[1] ?? '') * 10 : Number(p?.[1]);
    return shows(q, ogiveAt(q, (pct / 100) * N));
  },
};

export const medianMissingFrequenciesTemplate: Template<McqQuestion> = {
  ...mcqMeta('median-missing-frequencies', 'c5', 'complex', 3),
  generate: withRetries((rng): McqBody | null => {
    const { ctx, g, N } = groupedFor(rng, [50, 60, 80, 100, 120], 6, 6);
    const c = g.width;
    const { value, i: m } = groupedAt(g, N / 2);
    // A median on the upper limit would belong, by the class convention, to the next class.
    if (m < 1 || m > 4 || !exactTo(value, 2) || value >= lowerOf(g, m + 1) - 1e-9) return null;
    const i = rng.int(0, m - 1);
    const j = rng.int(m + 1, 5);
    const fi = g.freqs[i] as number;
    const fj = g.freqs[j] as number;
    const fm = g.freqs[m] as number;
    if (fi === fj) return null;
    const S = fi + fj;
    const askFirst = rng.bool();
    const answer = askFirst ? fi : fj;
    const known = g.freqs.map((f, x) => (x === i || x === j ? 0 : f));
    const F0 = sum(known.slice(0, m));
    // The cumulative frequency before the median class, as the median formula gives it.
    const F = F0 + fi;
    const l = lowerOf(g, m);
    const label = askFirst ? 'f₁' : 'f₂';
    // A slip is offered only while it leaves the other missing frequency above zero: a figure above
    // f₁ + f₂ is no trap, since the total already rules it out.
    const possible = [
      err(askFirst ? fi + fm : fj - fm, 'Used the upper limit of the median class as l.', `l is the lower limit of the median class, ${fig(l)}.`),
      err(askFirst ? fi - fm : fj + fm, 'Took F as including the median class itself.', 'F counts only the classes before the median class.'),
      ...(askFirst ? [err(F, 'Stopped at F, the cumulative frequency before the median class.', `F = ${F0} + f₁ also counts the known classes before the median class; take them away to leave f₁.`)] : []),
    ].filter((e) => e.value < S);
    const errors: CommonError<number>[] = [
      err(askFirst ? fj : fi, 'Solved correctly but gave the other missing frequency.', `f₁ belongs to ${classLabel(g, i)} and f₂ to ${classLabel(g, j)}.`, true),
      err(S / 2, 'Split the missing total equally between the two classes.', 'The median decides how many observations lie below the median class.'),
      err(S, 'Stopped at f₁ + f₂ and gave the total of the two missing frequencies.', `f₁ + f₂ = ${S} is only the first equation; the median gives the second.`),
      ...possible,
    ];
    return numericMcq(rng, {
      prompt: rich(
        `The table shows the ${ctx.about}. The total frequency is ${N} and the median is ${fig(value)}. Two frequencies, f₁ and f₂, are missing. Find ${label}.`,
        [groupedTable(ctx, g, { [i]: 'f₁', [j]: 'f₂' })],
      ),
      conventions: [CLASS_LIMITS, GROUPED_MEDIAN],
      hints: [`The median ${fig(value)} lies in ${classLabel(g, m)}, so that is the median class.`, `f₁ + f₂ = ${N} − ${sum(known)} = ${S}; the median formula gives F, which contains f₁.`],
      working: [
        { title: 'Median class', text: `${classLabel(g, m)}: l = ${fig(l)}, f = ${fm}, c = ${c}` },
        { title: 'From the median', text: `${fig(value)} = ${fig(l)} + ((${N / 2} − F) ÷ ${fm}) × ${c}, so F = ${F}` },
        { title: 'f₁', text: `F = ${F0} + f₁, so f₁ = ${fi}` },
        { title: 'f₂', text: `f₂ = ${S} − ${fi} = ${fj}` },
      ],
      explanation: `The median fixes the cumulative frequency before its class at ${F}, which gives f₁ = ${fi}; the total then gives f₂ = ${fj}.`,
      answer,
      errors,
      format: valueFormat(0),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const { f } = readGrouped(q);
    const N = Number(/total frequency is (\d+)/.exec(t)?.[1]);
    const median = Number(/median is ([\d,.]+)\./.exec(t)?.[1]?.replace(/,/g, ''));
    const gaps = f.map((x, i) => (Number.isNaN(x) ? i : -1)).filter((i) => i >= 0);
    if (gaps.length !== 2) return false;
    const askFirst = /Find f₁/.test(t);
    const ans = optionNumber(answerText(q));
    const rest = N - sum(f.filter((x) => !Number.isNaN(x))) - ans;
    if (rest < 0) return false;
    const filled = f.map((x, i) => (i === gaps[askFirst ? 0 : 1] ? ans : i === gaps[askFirst ? 1 : 0] ? rest : x));
    // With both gaps filled, the ogive must cross N/2 at the stated median.
    return near(ogiveAt(q, N / 2, filled), median, 1e-6);
  },
};

// ---------------------------------------------------------------- c6: mode

export const modeDiscreteTemplate: Template<McqQuestion> = {
  ...mcqMeta('mode-discrete', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const ctx = rng.pick(DISCRETE_CONTEXTS);
    const k = rng.int(5, 7);
    const x0 = rng.pick(ctx.first);
    const xs = range(x0, x0 + k - 1);
    const fs = humpFreqs(rng, k, rng.int(24, 40));
    const top = uniqueMaxIndex(fs);
    if (top < 0) return null;
    const mode = xs[top] as number;
    const N = sum(fs);
    const cf = cumulative(fs);
    const median = xs[cf.findIndex((c) => c >= (N + 1) / 2)] as number;
    return wholeValueMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. What is the mode?`, [discreteTable(ctx, xs, fs)]),
      conventions: ['The mode is the value that occurs most often.'],
      hints: ['Look for the highest frequency.', 'The mode is the value against that frequency, not the frequency itself.'],
      working: [{ title: 'Highest frequency', text: `${fs[top]}, against the value ${mode}` }],
      explanation: `${mode} occurs ${fs[top]} times, more often than any other value, so the mode is ${mode}.`,
      answer: mode,
      errors: [
        err(fs[top] as number, 'Gave the highest frequency instead of the value against it.', 'The mode is a value of the variable; the frequency only says how often it occurs.', true),
        err(xs[Math.floor((k - 1) / 2)] as number, 'Took the middle value of the list.', 'The mode is where the frequency peaks, wherever that is in the list.'),
        err(xs[k - 1] as number, 'Took the largest value.', 'The mode is the most frequent value, not the largest.'),
        err(median, 'Worked out the median.', 'The median is the middle observation; the mode is the most frequent value.'),
      ],
    });
  }),
  verify(q) {
    const { x, f } = readPairs(q);
    const m = optionNumber(answerText(q));
    const at = x.indexOf(m);
    // The chosen value's frequency beats every other frequency.
    return at >= 0 && f.every((v, i) => i === at || v < (f[at] as number));
  },
};

export const modeGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('mode-grouped', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const { ctx, g } = groupedFor(rng, [40, 50, 60, 80, 100, 120], 6, 7);
    const top = uniqueMaxIndex(g.freqs);
    if (top < 1 || top > g.freqs.length - 2) return null;
    const f1 = g.freqs[top] as number;
    const f0 = g.freqs[top - 1] as number;
    const f2 = g.freqs[top + 1] as number;
    if (f0 === f2) return null;
    const c = g.width;
    const l = lowerOf(g, top);
    const value = l + ((f1 - f0) / (2 * f1 - f0 - f2)) * c;
    const answer = roundSafe(value, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`The table shows the ${ctx.about}. Find the mode of the ${ctx.name}.`, [groupedTable(ctx, g)]),
      conventions: [CLASS_LIMITS, GROUPED_MODE, DP2],
      hints: ['The modal class has the highest frequency f₁; f₀ and f₂ are the frequencies of the classes before and after it.', 'Mode = l + ((f₁ − f₀) ÷ (2f₁ − f₀ − f₂)) × c.'],
      working: [
        { title: 'Modal class', text: `${classLabel(g, top)}: l = ${fig(l)}, f₁ = ${f1}, f₀ = ${f0}, f₂ = ${f2}, c = ${c}` },
        { title: 'Mode', text: `${fig(l)} + ((${f1} − ${f0}) ÷ (2 × ${f1} − ${f0} − ${f2})) × ${c} = ${fig(answer)}` },
      ],
      explanation: `The mode is pulled from the lower limit ${fig(l)} towards the neighbouring class with the larger frequency: ${fig(answer)}.`,
      answer,
      errors: [
        err(l + ((f1 - f2) / (2 * f1 - f0 - f2)) * c, 'Swapped the frequencies of the classes before and after the modal class.', `f₀ = ${f0} is the class before the modal class and goes in the numerator f₁ − f₀.`, true),
        err(value + c, 'Used the upper limit of the modal class as l.', 'l is the lower limit of the modal class.'),
        err(l + c / 2, 'Gave the mid-value of the modal class.', 'The mode is interpolated within the modal class from the neighbouring frequencies.'),
        err(l, 'Stopped at the lower limit of the modal class.', 'The interpolation adds a share of the class width to the lower limit.'),
      ],
      format: ctx.format(2),
    });
  }),
  verify(q) {
    const { lo, hi, f } = readGrouped(q);
    const top = f.indexOf(Math.max(...f));
    if (top < 1 || top > f.length - 2) return false;
    // Δ₁ / (Δ₁ + Δ₂) of the class width, with Δ₁ and Δ₂ the rises from each neighbour.
    const d1 = (f[top] as number) - (f[top - 1] as number);
    const d2 = (f[top] as number) - (f[top + 1] as number);
    return shows(q, (lo[top] as number) + ((hi[top] as number) - (lo[top] as number)) * (d1 / (d1 + d2)));
  },
};

// ---------------------------------------------------------------- c6: the empirical relation

const SKEWED = [
  'the monthly incomes (₹ thousand) of the households in a town',
  'the marks scored in an entrance test',
  'the daily sales (₹ thousand) of the shops in a market',
  'the ages of the patients at a clinic',
  'the weekly hours of mobile-phone use of a group of students',
  'the waiting times (minutes) at a passport office',
];

/** Mean and median one decimal apart in a multiple of 0.3, so every slip comes out to one decimal or less. */
function skewPair(rng: Rng): { M: number; Me: number; d: number } {
  const Me = rng.int(250, 800) / 10;
  const d = rng.pick(range(4, 15)) * 0.3 * (rng.bool() ? 1 : -1);
  return { M: Math.round((Me + d) * 10) / 10, Me, d: Math.round(d * 10) / 10 };
}

export const empiricalRelationTemplate: Template<McqQuestion> = {
  ...mcqMeta('empirical-relation', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const { M, Me } = skewPair(rng);
    const Mo = Math.round((3 * Me - 2 * M) * 10) / 10;
    if (Mo <= 0) return null;
    const about = rng.pick(SKEWED);
    const find = rng.pick(['mode', 'median', 'mean'] as const);
    let given: string;
    let answer: number;
    let errors: CommonError<number>[];
    let working: string;
    if (find === 'mode') {
      given = `the mean is ${fig(M, 1)} and the median is ${fig(Me, 1)}`;
      answer = Mo;
      working = `Mode = 3 × ${fig(Me, 1)} − 2 × ${fig(M, 1)} = ${fig(Mo, 1)}`;
      errors = [
        err(3 * M - 2 * Me, 'Swapped the mean and the median in the relation.', 'Mode = 3 × median − 2 × mean.', true),
        err(4 * M - 3 * Me, 'Wrote mode − mean on the left instead of mean − mode.', 'The relation is mean − mode = 3 × (mean − median).'),
        err((2 * M + Me) / 3, 'Put the 3 on the wrong side: mean − median = 3 × (mean − mode).', 'The gap between the mean and the mode is three times the gap between the mean and the median.'),
      ];
    } else if (find === 'median') {
      given = `the mean is ${fig(M, 1)} and the mode is ${fig(Mo, 1)}`;
      answer = Me;
      working = `Median = (${fig(Mo, 1)} + 2 × ${fig(M, 1)}) ÷ 3 = ${fig(Me, 1)}`;
      errors = [
        err((M + 2 * Mo) / 3, 'Weighted the mode twice and the mean once.', 'From mode = 3 × median − 2 × mean, median = (mode + 2 × mean) ÷ 3.', true),
        err((M + Mo) / 2, 'Placed the median midway between the mean and the mode.', 'The median lies a third of the way from the mean to the mode.'),
        err(3 * Mo - 2 * M, 'Put the 3 on the wrong side: mean − median = 3 × (mean − mode).', 'The gap between the mean and the mode is three times the gap between the mean and the median.'),
      ];
    } else {
      given = `the median is ${fig(Me, 1)} and the mode is ${fig(Mo, 1)}`;
      answer = M;
      working = `Mean = (3 × ${fig(Me, 1)} − ${fig(Mo, 1)}) ÷ 2 = ${fig(M, 1)}`;
      errors = [
        err((3 * Mo - Me) / 2, 'Swapped the median and the mode in the relation.', 'From mode = 3 × median − 2 × mean, mean = (3 × median − mode) ÷ 2.', true),
        err((Me + Mo) / 2, 'Placed the mean midway between the median and the mode.', 'The mean lies beyond the median, half as far again from the mode.'),
        err(3 * Me - Mo, 'Forgot to divide by 2.', 'Mode = 3 × median − 2 × mean, so 2 × mean = 3 × median − mode.'),
      ];
    }
    return numericMcq(rng, {
      prompt: rich(`For a moderately skewed distribution of ${about}, ${given}. Find the ${find}.`),
      conventions: [EMPIRICAL, DP1],
      hints: ['Mean − mode = 3 × (mean − median).', 'Equivalently, mode = 3 × median − 2 × mean.'],
      working: [{ title: capitalise(find), text: working }],
      explanation: `For a moderately skewed distribution, mode = 3 × median − 2 × mean; rearranged, the ${find} is ${fig(answer, 1)}.`,
      answer,
      errors,
      format: valueFormat(1),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const read = (name: string) => Number(new RegExp(`the ${name} is (\\d+(?:\\.\\d+)?)`).exec(t)?.[1]);
    const asked = /Find the (\w+)\./.exec(t)?.[1] ?? '';
    const v = optionNumber(answerText(q));
    const M = asked === 'mean' ? v : read('mean');
    const Me = asked === 'median' ? v : read('median');
    const Mo = asked === 'mode' ? v : read('mode');
    // The three must satisfy mean − mode = 3 × (mean − median).
    return near(M - Mo, 3 * (M - Me), 1e-6);
  },
};

export const empiricalTransformTemplate: Template<McqQuestion> = {
  ...mcqMeta('empirical-with-transform', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const { M, Me } = skewPair(rng);
    const Mo = Math.round((3 * Me - 2 * M) * 10) / 10;
    const b = rng.int(2, 5);
    const minus = rng.bool();
    const a = rng.int(5, 40);
    const y = (x: number) => (minus ? b * x - a : a + b * x);
    const answer = y(Mo);
    if (Mo <= 0 || answer <= 0) return null;
    const rule = minus ? `y = ${b}x − ${a}` : `y = ${a} + ${b}x`;
    return numericMcq(rng, {
      prompt: rich(
        `For a moderately skewed distribution of x, the mean is ${fig(M, 1)} and the median is ${fig(Me, 1)}. Each observation is converted by ${rule}. What is the mode of y?`,
      ),
      conventions: [EMPIRICAL, SAME_RULE, DP1],
      hints: ['Find the mode of x from mode = 3 × median − 2 × mean.', 'The mode follows the same change of origin and scale as each observation.'],
      working: [
        { title: 'Mode of x', text: `3 × ${fig(Me, 1)} − 2 × ${fig(M, 1)} = ${fig(Mo, 1)}` },
        { title: 'Mode of y', text: minus ? `${b} × ${fig(Mo, 1)} − ${a} = ${fig(answer, 1)}` : `${a} + ${b} × ${fig(Mo, 1)} = ${fig(answer, 1)}` },
      ],
      explanation: `The mode of x is ${fig(Mo, 1)}, and the mode changes by the same rule as the observations, so the mode of y is ${fig(answer, 1)}.`,
      answer,
      errors: [
        err(Mo, 'Found the mode of x but did not convert it to y.', `The question asks for the mode of y = ${minus ? `${b}x − ${a}` : `${a} + ${b}x`}.`, true),
        err(y(3 * M - 2 * Me), 'Swapped the mean and the median in the relation.', 'Mode = 3 × median − 2 × mean.'),
        err(b * Mo, `Multiplied by ${b} but left out the ${minus ? 'subtraction' : 'added constant'}.`, `A change of origin moves the mode too: ${minus ? `subtract ${a}` : `add ${a}`}.`),
        err(3 * y(Me) - 2 * M, 'Converted the median to y but used the mean of x.', 'Both the mean and the median must be converted before they are combined, or the mode converted at the end.'),
      ],
      format: valueFormat(1),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const M = Number(/mean is (\d+(?:\.\d+)?)/.exec(t)?.[1]);
    const Me = Number(/median is (\d+(?:\.\d+)?)/.exec(t)?.[1]);
    const plus = /y = (\d+) \+ (\d+)x/.exec(t);
    const less = /y = (\d+)x − (\d+)/.exec(t);
    const y = plus ? (x: number) => Number(plus[1]) + Number(plus[2]) * x : less ? (x: number) => Number(less[1]) * x - Number(less[2]) : null;
    if (y === null) return false;
    // Convert the mean and median to y first, then use the relation on y.
    return shows(q, 3 * y(Me) - 2 * y(M));
  },
};
