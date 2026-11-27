/**
 * Q21 mean-deviation templates (c3). Each verify reads the data back from the printed question; it
 * finds the centre by counting (the median) or by the total (the mean) and adds up the absolute
 * deviations another way (twice the deviations on one side of the mean, or value by value).
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, numericMcq, roundSafe, shows, withRetries, type McqBody } from '../shared/objective';
import {
  DEC2,
  DP2,
  PCT2,
  PCT_DP2,
  SCENES,
  SD_POP,
  TOWNS,
  ascending,
  dataIn,
  dataLine,
  distinctValues,
  fig,
  mcqMeta,
  mean,
  meanDeviation,
  median,
  num,
  ordinal,
  rowsOf,
  sd,
  sum,
  valuesWithWholeMean,
  weightedStats,
} from './Q21.shared';

const absDevs = (xs: readonly number[], about: number) => xs.map((x) => Math.abs(x - about));

// ---------------------------------------------------------------- c3: mean deviation about the mean, raw data

export const mdMeanRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('md-about-mean', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.int(5, 8);
    const xs = valuesWithWholeMean(rng, n, scene.lo, scene.hi);
    if (xs === null) return null;
    const m = mean(xs);
    const devs = absDevs(xs, m);
    const md = sum(devs) / n;
    const answer = roundSafe(md, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`Find the mean deviation about the mean.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [DP2],
      hints: ['Find the mean first.', 'Mean deviation = sum of the absolute deviations |x − mean| ÷ n.'],
      working: [
        { title: 'Mean', text: `${fig(sum(xs))} ÷ ${n} = ${m}` },
        { title: 'Absolute deviations', text: `${devs.join(' + ')} = ${fig(sum(devs))}` },
        { title: 'Mean deviation', text: `${fig(sum(devs))} ÷ ${n} = ${answer.toFixed(2)}` },
      ],
      explanation: `The figures lie on average ${answer.toFixed(2)} away from their mean of ${m}, ignoring whether they are above or below it.`,
      answer,
      allowZero: true,
      errors: [
        err(0, 'Added the deviations with their signs.', 'Deviations from the mean always add up to zero; the mean deviation takes them without their signs.', true),
        err(sum(devs) / (n - 1), 'Divided by n − 1.', `The mean deviation divides the total of the absolute deviations by the number of figures, ${n}.`),
        err(meanDeviation(xs, median(xs)), 'Measured the deviations from the median.', `The question asks for the mean deviation about the mean, ${m}.`),
        err(sd(xs), 'Squared the deviations and took the root: that is the standard deviation.', 'The mean deviation averages the absolute deviations; it does not square them.'),
        err((Math.max(...xs) - Math.min(...xs)) / 2, 'Took half the range.', 'The mean deviation uses every figure, not just the extremes.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const xs = dataIn(q);
    const m = sum(xs) / xs.length;
    // Deviations above and below the mean balance, so the total is twice the part above.
    const above = sum(xs.filter((x) => x > m).map((x) => x - m));
    return shows(q, (2 * above) / xs.length);
  },
};

// ---------------------------------------------------------------- c3: mean deviation about the median, raw data

export const mdMedianRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('md-about-median', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.pick([7, 9]);
    const xs = distinctValues(rng, n, scene.lo, scene.hi);
    const md = median(xs);
    const printedMiddle = xs[(n - 1) / 2] as number;
    if (printedMiddle === md) return null;
    const devs = absDevs(xs, md);
    const answer = roundSafe(sum(devs) / n, 2);
    if (answer === null) return null;
    const s = ascending(xs);
    return numericMcq(rng, {
      prompt: rich(`Find the mean deviation about the median.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [DP2],
      hints: ['Arrange the figures in order to find the median.', 'Mean deviation = sum of |x − median| ÷ n.'],
      working: [
        { title: 'Median', text: `In order: ${s.join(', ')}; the middle (${ordinal((n + 1) / 2)}) value is ${md}` },
        { title: 'Absolute deviations', text: `${absDevs(s, md).join(' + ')} = ${fig(sum(devs))}` },
        { title: 'Mean deviation', text: `${fig(sum(devs))} ÷ ${n} = ${answer.toFixed(2)}` },
      ],
      explanation: `About the median ${md}, the absolute deviations total ${fig(sum(devs))}, so the mean deviation is ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(meanDeviation(xs, mean(xs)), 'Measured the deviations from the mean.', `The question asks about the median, ${md}.`, true),
        err(meanDeviation(xs, printedMiddle), 'Took the middle figure of the list as printed for the median.', `The median is the middle value after arranging in order: ${md}, not ${printedMiddle}.`),
        err(sum(devs) / (n - 1), 'Divided by n − 1.', `The mean deviation divides by the number of figures, ${n}.`),
        err(sd(xs), 'Worked out the standard deviation.', 'The mean deviation averages absolute deviations; it does not square them.'),
        err(sum(xs.map((x) => x - md)) / n, 'Added the deviations from the median with their signs.', 'Signs cancel; the mean deviation takes every deviation without its sign.'),
        err(sum(xs.filter((x) => x > md).map((x) => x - md)) / n, 'Left out the negative deviations instead of dropping their signs.', 'Every deviation counts, by its size; only its sign is ignored.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const xs = dataIn(q);
    // The median has as many figures above it as below it.
    const md = xs.find((x) => xs.filter((y) => y < x).length === xs.filter((y) => y > x).length) ?? NaN;
    let total = 0;
    for (const x of xs) total += x > md ? x - md : md - x;
    return shows(q, total / xs.length);
  },
};

// ---------------------------------------------------------------- c3: coefficient of mean deviation

export const mdCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('md-coefficient', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.int(6, 9);
    const xs = valuesWithWholeMean(rng, n, scene.lo, scene.hi);
    if (xs === null) return null;
    const m = mean(xs);
    const devs = absDevs(xs, m);
    const md = sum(devs) / n;
    const answer = roundSafe((md / m) * 100, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`Find the coefficient of mean deviation about the mean.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [SD_POP, PCT_DP2],
      hints: ['Coefficient of mean deviation about the mean = mean deviation about the mean ÷ mean × 100.'],
      working: [
        { title: 'Mean', text: `${fig(sum(xs))} ÷ ${n} = ${m}` },
        { title: 'Mean deviation', text: `(${devs.join(' + ')}) ÷ ${n} = ${fig(sum(devs))} ÷ ${n} = ${fig(md, 4)}` },
        { title: 'Coefficient', text: `${fig(md, 4)} ÷ ${m} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The mean deviation about the mean is ${fig(md, 4)}, which is ${answer.toFixed(2)}% of the mean ${m}.`,
      answer,
      errors: [
        err((sd(xs) / m) * 100, 'Used the standard deviation: that gives the coefficient of variation.', 'The coefficient of mean deviation puts the mean deviation over the mean.', true),
        err((md / median(xs)) * 100, 'Divided by the median.', `The deviations are measured about the mean, so divide by the mean, ${m}.`),
        err((sum(devs) / (n - 1) / m) * 100, 'Divided the total of the absolute deviations by n − 1.', `The mean deviation divides by the number of figures, ${n}.`),
        err((meanDeviation(xs, median(xs)) / m) * 100, 'Measured the deviations from the median.', `The question asks about the mean, ${m}.`),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const xs = dataIn(q);
    const m = sum(xs) / xs.length;
    let total = 0;
    for (const x of xs) total += Math.max(x - m, m - x);
    return shows(q, (total / xs.length / m) * 100);
  },
};

// ---------------------------------------------------------------- c3: mean deviation of a discrete frequency distribution

interface DiscreteScene {
  head: [string, string];
  values: number[];
  text: (rng: Rng) => string;
}

export const DISCRETE: DiscreteScene[] = [
  { head: ['Children in the family', 'Number of families'], values: [0, 1, 2, 3, 4], text: (rng) => `A survey of families in ${rng.pick(TOWNS)} counted the children in each family.` },
  { head: ['Rooms in the house', 'Number of houses'], values: [1, 2, 3, 4, 5], text: (rng) => `A housing survey in ${rng.pick(TOWNS)} recorded the rooms in each house.` },
  { head: ['Defects per piece', 'Number of pieces'], values: [0, 1, 2, 3, 4], text: () => 'An inspector at a weaving unit counted the defects in each piece of cloth.' },
  { head: ['Books borrowed in a month', 'Number of members'], values: [2, 4, 6, 8, 10], text: (rng) => `A library in ${rng.pick(TOWNS)} recorded the books borrowed by each member in a month.` },
  { head: ['Marks out of 10', 'Number of students'], values: [2, 4, 6, 8, 10], text: () => 'A short test was marked out of 10 and the marks were counted.' },
];

/**
 * Frequencies 2 to 20 for five equally spaced values whose mean is one of the three middle values:
 * the first four are drawn and the last is solved for, so the weighted deviations balance.
 */
export function frequenciesWithWholeMean(rng: Rng): { fs: number[]; meanIndex: number } | null {
  const meanIndex = rng.pick([1, 2]);
  const fs = Array.from({ length: 4 }, () => rng.int(2, 20));
  const residual = sum(fs.map((f, i) => f * (i - meanIndex)));
  const last = -residual / (4 - meanIndex);
  if (!Number.isInteger(last) || last < 2 || last > 24) return null;
  fs.push(last);
  return rng.bool() ? { fs, meanIndex } : { fs: [...fs].reverse(), meanIndex: 4 - meanIndex };
}

export const mdDiscreteTemplate: Template<McqQuestion> = {
  ...mcqMeta('md-discrete-frequency', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(DISCRETE);
    const built = frequenciesWithWholeMean(rng);
    if (built === null) return null;
    const { fs } = built;
    const xs = scene.values;
    const { n, mean: m } = weightedStats(xs, fs);
    const devs = absDevs(xs, m);
    const fd = devs.map((d, i) => d * (fs[i] as number));
    const answer = roundSafe(sum(fd) / n, 2);
    if (answer === null) return null;
    // Median of the frequency distribution: the median of the full list of observations.
    const md = median(xs.flatMap((x, i) => Array.from({ length: fs[i] as number }, () => x)));
    const aboutMedian = sum(xs.map((x, i) => (fs[i] as number) * Math.abs(x - md))) / n;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the mean deviation about the mean.`, [table(scene.head, xs.map((x, i) => [String(x), String(fs[i])]))]),
      conventions: [DP2],
      hints: ['Mean = Σfx ÷ N.', 'Mean deviation = Σf|x − mean| ÷ N, where N is the total frequency.'],
      working: [
        { title: 'Mean', text: `Σfx ÷ N = ${sum(xs.map((x, i) => x * (fs[i] as number)))} ÷ ${n} = ${fig(m)}` },
        { title: 'Σf|x − mean|', text: `${fd.map((v) => fig(v)).join(' + ')} = ${fig(sum(fd))}` },
        { title: 'Mean deviation', text: `${fig(sum(fd))} ÷ ${n} = ${answer.toFixed(2)}` },
      ],
      explanation: `Each absolute deviation from the mean ${fig(m)} is counted as often as its value occurs, so the mean deviation is ${fig(sum(fd))} ÷ ${n} = ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(sum(devs) / xs.length, 'Left out the frequencies: averaged |x − mean| over the distinct values.', 'Each deviation must be counted as many times as its value occurs: multiply by f.', true),
        err(sum(fd) / xs.length, 'Divided by the number of distinct values instead of the total frequency.', `There are ${n} observations in all, not ${xs.length}.`),
        err(sum(fd) / (n - 1), 'Divided by N − 1.', `The mean deviation divides by the total frequency, ${n}.`),
        err(aboutMedian, 'Measured the deviations from the median.', `The question asks about the mean, ${fig(m)}.`),
        err(Math.sqrt(weightedStats(xs, fs).variance), 'Squared the deviations and took the root: that is the standard deviation.', 'The mean deviation averages absolute deviations; it does not square them.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    // Expand the table into the full list of observations and average the absolute deviations.
    const all: number[] = [];
    for (const r of rows) for (let i = 0; i < num(r[1]); i++) all.push(num(r[0]));
    const m = sum(all) / all.length;
    return shows(q, sum(all.map((x) => Math.abs(x - m))) / all.length);
  },
};
