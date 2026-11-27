/**
 * Q21 standard-deviation and variance templates (c4) and combined standard deviation (c5). Every
 * question states the population form (divide by n). Each verify reads the figures back and works by
 * another route: Σx² ÷ n − mean² where the generator used deviations, deviations where it used sums,
 * the class mid-points where it used step deviations, or the answer put back into the data.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, numericMcq, roundSafe, shows, withRetries, type McqBody } from '../shared/objective';
import { DISCRETE } from './Q21.deviation';
import {
  DEC2,
  DP2,
  FIRMS,
  NARROW_SCENES,
  SCENES,
  SD_POP,
  TOWNS,
  cellsOf,
  combine,
  dataIn,
  dataLine,
  fig,
  mcqMeta,
  mean,
  meanDeviation,
  num,
  person,
  rowsOf,
  sampleSd,
  sd,
  sum,
  valuesWithWholeMean,
  weightedStats,
} from './Q21.shared';

const squares = (xs: readonly number[], m: number) => xs.map((x) => (x - m) ** 2);

/** Variance by Σx² ÷ n − mean², the route the verifies use. */
function varianceBySquares(xs: readonly number[]): number {
  const n = xs.length;
  return sum(xs.map((x) => x * x)) / n - (sum(xs) / n) ** 2;
}

// ---------------------------------------------------------------- c4: standard deviation of raw data

export const sdRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-raw-data', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.int(5, 8);
    const xs = valuesWithWholeMean(rng, n, scene.lo, scene.hi);
    if (xs === null) return null;
    const m = mean(xs);
    const sq = squares(xs, m);
    const answer = roundSafe(Math.sqrt(sum(sq) / n), 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`Find the standard deviation.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [SD_POP, DP2],
      hints: ['Find the mean, then the squared deviation of each figure from it.', 'Standard deviation = √(Σ(x − mean)² ÷ n).'],
      working: [
        { title: 'Mean', text: `${fig(sum(xs))} ÷ ${n} = ${m}` },
        { title: 'Squared deviations', text: `${sq.map((v) => fig(v)).join(' + ')} = ${fig(sum(sq))}` },
        { title: 'Standard deviation', text: `√(${fig(sum(sq))} ÷ ${n}) = √${fig(sum(sq) / n, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `The variance is ${fig(sum(sq))} ÷ ${n} = ${fig(sum(sq) / n, 4)}, and its square root, ${answer.toFixed(2)}, is the standard deviation.`,
      answer,
      errors: [
        err(sampleSd(xs), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`, true),
        err(meanDeviation(xs, m), 'Averaged the absolute deviations: that is the mean deviation.', 'The standard deviation squares the deviations, averages them and takes the square root.'),
        err(sum(sq) / n, 'Did not take the square root: that is the variance.', 'The standard deviation is the square root of the variance.'),
        err(Math.sqrt(sum(xs.map((x) => x * x)) / n), 'Did not subtract the square of the mean from Σx² ÷ n.', 'Variance = Σx² ÷ n − mean².'),
        err((Math.max(...xs) - Math.min(...xs)) / 2, 'Took half the range.', 'The standard deviation uses every figure, not just the extremes.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    return shows(q, Math.sqrt(varianceBySquares(dataIn(q))));
  },
};

export const varianceRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('variance-raw-data', 'c4', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(NARROW_SCENES);
    const n = rng.int(5, 8);
    const xs = valuesWithWholeMean(rng, n, scene.lo, scene.hi);
    if (xs === null) return null;
    const m = mean(xs);
    const sq = squares(xs, m);
    const answer = roundSafe(sum(sq) / n, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`Find the variance.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [SD_POP, DP2],
      hints: ['Find the mean first.', 'Variance = Σ(x − mean)² ÷ n.'],
      working: [
        { title: 'Mean', text: `${fig(sum(xs))} ÷ ${n} = ${m}` },
        { title: 'Squared deviations', text: `${sq.map((v) => fig(v)).join(' + ')} = ${fig(sum(sq))}` },
        { title: 'Variance', text: `${fig(sum(sq))} ÷ ${n} = ${answer.toFixed(2)}` },
      ],
      explanation: `The variance is the mean of the squared deviations from the mean: ${fig(sum(sq))} ÷ ${n} = ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(Math.sqrt(sum(sq) / n), 'Took the square root: that is the standard deviation.', 'The variance is the square of the standard deviation; no root is taken.', true),
        err(sum(sq) / (n - 1), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`),
        err(meanDeviation(xs, m), 'Averaged the absolute deviations instead of the squared deviations.', 'The variance squares each deviation before averaging.'),
        err(sum(xs.map((x) => x * x)) / n, 'Did not subtract the square of the mean from Σx² ÷ n.', 'Variance = Σx² ÷ n − mean².'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    return shows(q, varianceBySquares(dataIn(q)));
  },
};

// ---------------------------------------------------------------- c4: standard deviation of two figures

const PAIRS = [
  { text: (rng: Rng) => `${person(rng)} sold the following numbers of mobile covers on two days at a shop in ${rng.pick(TOWNS)}.`, lo: 20, hi: 160 },
  { text: (rng: Rng) => `Two students of a college in ${rng.pick(TOWNS)} scored these marks out of 100.`, lo: 30, hi: 98 },
  { text: (rng: Rng) => `The daily wages (in ₹) of two workers at ${rng.pick(FIRMS)} are given below.`, lo: 380, hi: 820 },
  { text: (rng: Rng) => `${person(rng)} weighed two sacks of rice (in kg).`, lo: 20, hi: 90 },
];

export const sdTwoValuesTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-two-values', 'c4', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIRS);
    const a = rng.int(scene.lo, scene.hi);
    const b = rng.int(scene.lo, scene.hi);
    const d = Math.abs(a - b);
    if (d < 4 || d % 2 === 1) return null;
    const m = (a + b) / 2;
    const askVariance = rng.bool();
    const h = d / 2;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the ${askVariance ? 'variance' : 'standard deviation'} of the two figures.\n\nFigures: ${a}, ${b}`),
      conventions: [SD_POP],
      hints: ['Each figure lies the same distance from the mean of the two.', 'For two figures, the standard deviation is half their difference.'],
      working: [
        { title: 'Mean', text: `(${a} + ${b}) ÷ 2 = ${fig(m)}` },
        { title: 'Deviations', text: `Each figure is ${fig(h)} from the mean` },
        askVariance
          ? { title: 'Variance', text: `(${fig(h)}² + ${fig(h)}²) ÷ 2 = ${fig(h * h)}` }
          : { title: 'Standard deviation', text: `√((${fig(h)}² + ${fig(h)}²) ÷ 2) = ${fig(h)}` },
      ],
      explanation: askVariance
        ? `Both figures sit ${fig(h)} from their mean, so the variance is ${fig(h)}² = ${fig(h * h)}.`
        : `Both figures sit ${fig(h)} from their mean, so the standard deviation is |${a} − ${b}| ÷ 2 = ${fig(h)}.`,
      answer: askVariance ? h * h : h,
      errors: askVariance
        ? [
            err(h, 'Gave the standard deviation instead of the variance.', 'The variance is the square of the standard deviation.', true),
            err(2 * h * h, 'Divided by n − 1 = 1 instead of n = 2.', 'The question uses the population form: divide the squared deviations by 2.'),
            err(d * d, 'Squared the whole difference.', `Each figure is only ${fig(h)} from the mean, so each squared deviation is ${fig(h * h)}.`),
            err(d, 'Gave the difference of the two figures (the range).', 'The variance is the mean of the squared deviations from the mean.'),
          ]
        : [
            err(d, 'Gave the difference of the two figures (the range).', 'For two figures the standard deviation is half the difference.', true),
            err(d / Math.SQRT2, 'Divided by n − 1 = 1 instead of n = 2.', 'The question uses the population form: divide the squared deviations by 2.'),
            err(h * h, 'Did not take the square root: that is the variance.', 'The standard deviation is the square root of the variance.'),
            err(m, 'Gave the mean of the two figures.', 'The mean is the centre; the standard deviation measures the spread about it.'),
            err(h / Math.SQRT2, 'Took the square root of the squared deviations before dividing by n = 2.', `Divide first, then take the root of the whole: √((${fig(h)}² + ${fig(h)}²) ÷ 2) = ${fig(h)}.`),
          ],
      format: DEC2,
    });
  }),
  verify(q) {
    const [a, b] = dataIn(q) as [number, number];
    const m = (a + b) / 2;
    const v = ((a - m) ** 2 + (b - m) ** 2) / 2;
    return shows(q, /Find the variance/.test(q.prompt.text) ? v : Math.sqrt(v));
  },
};

// ---------------------------------------------------------------- c4: standard deviation or variance from Σx and Σx²

const SUMS_TEXT = [
  (rng: Rng, n: number) => `For the marks of ${n} students of a coaching centre in ${rng.pick(TOWNS)}, the totals below were worked out.`,
  (rng: Rng, n: number) => `${person(rng)} recorded the daily sales (in units) of a product on ${n} days and worked out the totals below.`,
  (rng: Rng, n: number) => `The weights (in kg) of ${n} parcels at a courier office in ${rng.pick(TOWNS)} give these totals.`,
];

export const sdFromSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-from-sums', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([10, 12, 15, 20, 25, 30, 40, 50]);
    const s = rng.int(2, 15);
    const m = rng.int(Math.max(10, s + 1), 6 * s);
    const sx = n * m;
    const sxx = n * (s * s + m * m);
    const askVariance = rng.bool();
    const what = askVariance ? 'variance' : 'standard deviation';
    const v = s * s;
    const errors = askVariance
      ? [
          err(sxx / n, 'Did not subtract the square of the mean.', 'Variance = Σx² ÷ n − (Σx ÷ n)².', true),
          err(s, 'Took the square root: that is the standard deviation.', 'The variance is the square of the standard deviation.'),
          err((sxx - n * m * m) / (n - 1), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`),
          err(sxx / n - m, 'Subtracted the mean instead of its square.', 'Variance = Σx² ÷ n − mean².'),
        ]
      : [
          err(Math.sqrt(sxx / n), 'Did not subtract the square of the mean.', 'Variance = Σx² ÷ n − (Σx ÷ n)², and the standard deviation is its root.', true),
          err(v, 'Did not take the square root: that is the variance.', 'The standard deviation is the square root of the variance.'),
          err(Math.sqrt((sxx - n * m * m) / (n - 1)), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`),
          err(Math.sqrt(sxx / n - m), 'Subtracted the mean instead of its square.', 'Variance = Σx² ÷ n − mean².'),
          err(Math.sqrt(sxx / n) - m, 'Took the square root of each term separately: √(Σx² ÷ n) − mean.', 'The square root is taken of the whole variance, Σx² ÷ n − mean², not term by term.'),
        ];
    return numericMcq(rng, {
      prompt: rich(`${rng.pick(SUMS_TEXT)(rng, n)} Find the ${what}.`, [table(['Number of figures, n', 'Σx', 'Σx²'], [[String(n), fig(sx), fig(sxx)]])]),
      conventions: [SD_POP, DP2],
      hints: ['Mean = Σx ÷ n.', 'Variance = Σx² ÷ n − mean².'],
      working: [
        { title: 'Mean', text: `${fig(sx)} ÷ ${n} = ${m}` },
        { title: 'Variance', text: `${fig(sxx)} ÷ ${n} − ${m}² = ${fig(sxx / n)} − ${fig(m * m)} = ${fig(v)}` },
        ...(askVariance ? [] : [{ title: 'Standard deviation', text: `√${v} = ${s}` }]),
      ],
      explanation: askVariance
        ? `The mean of the squares less the square of the mean gives the variance: ${v}.`
        : `The variance is ${fig(sxx / n)} − ${fig(m * m)} = ${v}, so the standard deviation is ${s}.`,
      answer: askVariance ? v : s,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const [n, sx, sxx] = cellsOf(q).map(num) as [number, number, number];
    // (n Σx² − (Σx)²) ÷ n² is the same variance.
    const v = (n * sxx - sx * sx) / (n * n);
    return shows(q, /Find the variance/.test(q.prompt.text) ? v : Math.sqrt(v));
  },
};

// ---------------------------------------------------------------- c4: shortcut (assumed-mean) method

export const sdAssumedMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-assumed-mean', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([8, 10, 12, 15, 16, 20]);
    const s = rng.int(3, 14);
    const m = rng.int(30, 90);
    const delta = rng.int(1, 6) * (rng.bool() ? 1 : -1);
    const A = m - delta;
    const sd1 = n * delta;
    const sdd = n * (s * s + delta * delta);
    const who = person(rng);
    const thing = rng.pick(['the marks of the students in a class', 'the daily sales (in units) of a shop', 'the weights (in kg) of a batch of parcels', 'the heights (in cm) of the plants in a nursery bed']);
    return numericMcq(rng, {
      prompt: rich(`${who} works out the standard deviation of ${thing} by the shortcut method, taking deviations d = x − ${A} from an assumed mean of ${A}. The totals are below. Find the standard deviation.`, [
        table(['n', 'Σd', 'Σd²'], [[String(n), fig(sd1), fig(sdd)]]),
      ]),
      conventions: [SD_POP, DP2],
      hints: ['Standard deviation = √(Σd² ÷ n − (Σd ÷ n)²).', 'The assumed mean does not change the answer.'],
      working: [
        { title: 'Σd ÷ n', text: `${fig(sd1)} ÷ ${n} = ${fig(delta)}` },
        { title: 'Variance', text: `${fig(sdd)} ÷ ${n} − (${fig(delta)})² = ${fig(sdd / n)} − ${delta * delta} = ${s * s}` },
        { title: 'Standard deviation', text: `√${s * s} = ${s}` },
      ],
      explanation: `Deviations from any assumed mean give the same spread once the correction (Σd ÷ n)² is taken off: the standard deviation is ${s}.`,
      answer: s,
      errors: [
        err(Math.sqrt(sdd / n), 'Left out the correction (Σd ÷ n)².', 'The deviations are from an assumed mean, not the true mean, so (Σd ÷ n)² must be subtracted.', true),
        err(Math.sqrt(sdd / n + delta * delta), 'Added the correction instead of subtracting it.', 'Variance = Σd² ÷ n − (Σd ÷ n)².'),
        err(Math.sqrt(sdd / n - (sd1 * sd1) / n), 'Took (Σd)² ÷ n instead of (Σd ÷ n)².', 'Divide Σd by n first, then square.'),
        err(Math.sqrt(sdd / n - delta), 'Subtracted Σd ÷ n without squaring it.', 'The correction is the square of Σd ÷ n.'),
        err(s * s, 'Did not take the square root: that is the variance.', 'The standard deviation is the square root of the variance.'),
        err(Math.sqrt(sdd / n) - Math.abs(delta), 'Took the square root of each term separately: √(Σd² ÷ n) − √((Σd ÷ n)²).', 'The square root is taken of the whole of Σd² ÷ n − (Σd ÷ n)², not term by term.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const [n, sd1, sdd] = cellsOf(q).map(num) as [number, number, number];
    // Sum of squared deviations about the true mean: Σd² − (Σd)² ÷ n.
    return shows(q, Math.sqrt((sdd - (sd1 * sd1) / n) / n));
  },
};

// ---------------------------------------------------------------- c4: standard deviation of a discrete frequency distribution

export const sdDiscreteTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-discrete-frequency', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(DISCRETE);
    const xs = scene.values;
    const fs = xs.map(() => rng.int(2, 18));
    const { n, mean: m, variance: v } = weightedStats(xs, fs);
    const answer = roundSafe(Math.sqrt(v), 2);
    if (answer === null) return null;
    const sfx = sum(xs.map((x, i) => x * (fs[i] as number)));
    const sfxx = sum(xs.map((x, i) => x * x * (fs[i] as number)));
    const wsq = sum(xs.map((x, i) => (fs[i] as number) * (x - m) ** 2));
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the standard deviation.`, [table(scene.head, xs.map((x, i) => [String(x), String(fs[i])]))]),
      conventions: [SD_POP, DP2],
      hints: ['Work out Σf, Σfx and Σfx².', 'Variance = Σfx² ÷ N − (Σfx ÷ N)².'],
      working: [
        { title: 'Totals', text: `N = ${n}; Σfx = ${fig(sfx)}; Σfx² = ${fig(sfxx)}` },
        { title: 'Variance', text: `${fig(sfxx)} ÷ ${n} − (${fig(sfx)} ÷ ${n})² = ${fig(v, 4)}` },
        { title: 'Standard deviation', text: `√${fig(v, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `Each value counts as often as it occurs; with N = ${n}, the variance is ${fig(v, 4)} and the standard deviation ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(sd(xs), 'Ignored the frequencies.', 'Each value must count as many times as it occurs.', true),
        err(Math.sqrt(wsq / xs.length), 'Divided by the number of distinct values instead of the total frequency.', `There are ${n} observations in all, not ${xs.length}.`),
        err(Math.sqrt(wsq / (n - 1)), 'Divided by N − 1, the sample form.', `The question uses the population form: divide by N = ${n}.`),
        err(sum(xs.map((x, i) => (fs[i] as number) * Math.abs(x - m))) / n, 'Averaged the absolute deviations: that is the mean deviation.', 'The standard deviation squares the deviations before averaging and then takes the root.'),
        err(Math.sqrt(sfxx / n), 'Did not subtract the square of the mean.', 'Variance = Σfx² ÷ N − mean².'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const all: number[] = [];
    for (const r of rows) for (let i = 0; i < num(r[1]); i++) all.push(num(r[0]));
    const m = sum(all) / all.length;
    return shows(q, Math.sqrt(sum(squares(all, m)) / all.length));
  },
};

// ---------------------------------------------------------------- c4: step-deviation method for a grouped distribution

const STEP_SCENES = [
  { head: ['Age (in years)', 'Number of employees'], starts: [20, 25], width: 5, text: (rng: Rng) => `The ages of the employees of ${rng.pick(FIRMS)} are grouped below.` },
  { head: ['Weight (in kg)', 'Number of students'], starts: [36, 40], width: 4, text: (rng: Rng) => `The weights of the students of a school in ${rng.pick(TOWNS)} are grouped below.` },
  { head: ['Daily output (in units)', 'Number of workers'], starts: [16, 24], width: 8, text: (rng: Rng) => `The daily output of the workers at a footwear unit in ${rng.pick(TOWNS)} is grouped below.` },
  { head: ['Monthly salary (in ₹ thousand)', 'Number of staff'], starts: [15, 20], width: 5, text: (rng: Rng) => `The monthly salaries of the staff of a hospital in ${rng.pick(TOWNS)} are grouped below.` },
];

export const sdStepGroupedTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-step-deviation-grouped', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(STEP_SCENES);
    const k = rng.pick([5, 7]);
    const c = scene.width;
    const s = rng.pick(scene.starts);
    const fs = Array.from({ length: k }, () => rng.int(2, 25));
    const mids = fs.map((_, i) => s + i * c + c / 2);
    const A = mids[(k - 1) / 2] as number;
    const us = mids.map((x) => (x - A) / c);
    const N = sum(fs);
    const sfu = sum(us.map((u, i) => u * (fs[i] as number)));
    const sfuu = sum(us.map((u, i) => u * u * (fs[i] as number)));
    const vu = sfuu / N - (sfu / N) ** 2;
    const sigma = c * Math.sqrt(vu);
    const answer = roundSafe(sigma, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the standard deviation.`, [
        table(scene.head, fs.map((f, i) => [`${s + i * c}–${s + (i + 1) * c}`, String(f)])),
      ]),
      conventions: ['Classes are exclusive: a class such as 20–25 includes 20 but not 25.', 'Each class is represented by its mid-point.', SD_POP, DP2],
      hints: [`Take u = (mid-point − ${fig(A)}) ÷ ${c} for each class.`, `Standard deviation = ${c} × √(Σfu² ÷ N − (Σfu ÷ N)²).`],
      working: [
        { title: 'Step deviations', text: `Mid-points ${mids.map((x) => fig(x)).join(', ')}; u = ${us.map((u) => fig(u)).join(', ')}` },
        { title: 'Totals', text: `N = ${N}; Σfu = ${fig(sfu)}; Σfu² = ${fig(sfuu)}` },
        { title: 'Standard deviation', text: `${c} × √(${fig(sfuu)} ÷ ${N} − (${fig(sfu)} ÷ ${N})²) = ${c} × √${fig(vu, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `Step deviations shrink the arithmetic; multiplying back by the class width ${c} gives the standard deviation, ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(Math.sqrt(vu), `Did not multiply by the class width ${c}.`, `The step deviations are in units of ${c}, so the standard deviation of u must be multiplied by ${c}.`, true),
        err(c * Math.sqrt(sfuu / N), 'Left out the correction (Σfu ÷ N)².', 'The deviations are from an assumed mean, so (Σfu ÷ N)² must be subtracted.'),
        err(c * Math.sqrt(sfuu / k - (sfu / k) ** 2), 'Divided by the number of classes instead of the total frequency.', `There are ${N} observations, not ${k}.`),
        err(c * c * vu, 'Did not take the square root: that is the variance.', 'The standard deviation is the square root of the variance.'),
        err(c * Math.sqrt(sfuu / (N - 1) - (sfu / N) ** 2), 'Divided Σfu² by N − 1.', `The question uses the population form: divide by N = ${N}.`),
        err(c * (Math.sqrt(sfuu / N) - Math.abs(sfu / N)), 'Took the square root of each term separately.', 'The square root is taken of the whole of Σfu² ÷ N − (Σfu ÷ N)², not term by term.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    // Work directly with the mid-points, no step deviations.
    const rows = rowsOf(q);
    const all: number[] = [];
    for (const r of rows) {
      const [lo, up] = (r[0] ?? '').split('–').map(num) as [number, number];
      for (let i = 0; i < num(r[1]); i++) all.push((lo + up) / 2);
    }
    return shows(q, Math.sqrt(varianceBySquares(all)));
  },
};

// ---------------------------------------------------------------- c4: correcting a misread observation

export const sdCorrectedTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-corrected-observation', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([20, 25, 40, 50]);
    const m = rng.int(30, 80);
    const s = rng.int(4, 15);
    const a = rng.int(m - s, m + s);
    const b = a + rng.int(6, 24) * (rng.bool() ? 1 : -1);
    if (b <= 0) return null;
    const sx = n * m - a + b;
    const sxx = n * (s * s + m * m) - a * a + b * b;
    const m2 = sx / n;
    const v2 = sxx / n - m2 * m2;
    const answer = roundSafe(Math.sqrt(v2), 2);
    if (answer === null) return null;
    const thing = rng.pick([`the marks of ${n} students`, `the weights (in kg) of ${n} parcels`, `the daily sales (in units) of a shop over ${n} days`, `the scores of ${n} players in a tournament`]);
    const keepMean = sxx / n - m * m;
    const keepSquares = n * (s * s + m * m) / n - m2 * m2;
    return numericMcq(rng, {
      prompt: rich(
        `The mean and standard deviation of ${thing} were worked out as ${m} and ${s}. It was later found that one figure had been copied as ${a} instead of ${b}. Find the correct standard deviation.`,
      ),
      conventions: [SD_POP, DP2],
      hints: ['Rebuild Σx = n × mean and Σx² = n × (SD² + mean²) from the wrong figures.', `Take out ${a}, put in ${b}, in both totals; then find the new mean and variance.`],
      working: [
        { title: 'Wrong totals', text: `Σx = ${n} × ${m} = ${fig(n * m)}; Σx² = ${n} × (${s}² + ${m}²) = ${fig(n * (s * s + m * m))}` },
        { title: 'Correct totals', text: `Σx = ${fig(n * m)} − ${a} + ${b} = ${fig(sx)}; Σx² = ${fig(n * (s * s + m * m))} − ${fig(a * a)} + ${fig(b * b)} = ${fig(sxx)}` },
        { title: 'Correct mean', text: `${fig(sx)} ÷ ${n} = ${fig(m2, 4)}` },
        { title: 'Correct standard deviation', text: `√(${fig(sxx)} ÷ ${n} − ${fig(m2, 4)}²) = √${fig(v2, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `Correcting both Σx and Σx² gives a mean of ${fig(m2, 4)} and a standard deviation of ${answer.toFixed(2)}.`,
      answer,
      errors: [
        ...(keepMean > 0 ? [err(Math.sqrt(keepMean), 'Corrected Σx² but kept the old mean.', `Changing ${a} to ${b} changes the mean too, to ${fig(m2, 4)}.`, true)] : []),
        ...(keepSquares > 0 ? [err(Math.sqrt(keepSquares), 'Corrected the mean but not Σx².', `Σx² must also lose ${a}² and gain ${b}².`)] : []),
        err(s, 'Left the standard deviation unchanged.', 'A changed figure changes the spread as well as the mean.'),
        err(Math.sqrt((sxx - n * m2 * m2) / (n - 1)), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const [m, s] = (/worked out as (\d+) and (\d+)/.exec(t)?.slice(1) ?? []).map(Number) as [number, number];
    const [a, b] = (/copied as (\d+) instead of (\d+)/.exec(t)?.slice(1) ?? []).map(Number) as [number, number];
    const n = Number(/of (\d+) |over (\d+) days/.exec(t)?.slice(1).find((x) => x !== undefined));
    // Squared deviations about the old mean, corrected, then moved to the new mean.
    const m2 = m + (b - a) / n;
    const ss = n * s * s - (a - m) ** 2 + (b - m) ** 2 - n * (m2 - m) ** 2;
    return shows(q, Math.sqrt(ss / n));
  },
};

// ---------------------------------------------------------------- c5: combined standard deviation

interface PairScene {
  text: (rng: Rng) => string;
  labels: [string, string];
  /** What the count column counts. */
  count: string;
  meanLo: number;
  meanHi: number;
  sdLo: number;
  sdHi: number;
}

const PAIR_SCENES: PairScene[] = [
  { text: () => 'Two sections of a class sat the same test. Their results are summarised below.', labels: ['Section A', 'Section B'], count: 'Students', meanLo: 40, meanHi: 75, sdLo: 4, sdHi: 16 },
  { text: (rng) => `${rng.pick(FIRMS)} has two branches; their daily sales (in units) are summarised below.`, labels: ['Branch 1', 'Branch 2'], count: 'Days recorded', meanLo: 60, meanHi: 150, sdLo: 5, sdHi: 20 },
  { text: (rng) => `Two shifts at a factory in ${rng.pick(TOWNS)} recorded the daily output (in units) of their workers.`, labels: ['Day shift', 'Night shift'], count: 'Workers', meanLo: 50, meanHi: 120, sdLo: 4, sdHi: 18 },
  { text: (rng) => `A survey in ${rng.pick(TOWNS)} recorded the monthly electricity use (in units) of households in two colonies.`, labels: ['Colony X', 'Colony Y'], count: 'Households', meanLo: 120, meanHi: 260, sdLo: 8, sdHi: 30 },
];

const groupHead = (scene: PairScene) => ['Group', scene.count, 'Mean', 'Standard deviation'];

/** Group sizes and mean offsets (from the combined mean) that keep every mean whole. */
const SPLITS: [number, number, number, number][] = [
  // n1, n2, d1 per unit, d2 per unit
  [20, 30, 3, -2],
  [30, 20, 2, -3],
  [10, 40, 4, -1],
  [40, 10, 1, -4],
  [40, 60, 3, -2],
  [60, 40, 2, -3],
  [30, 70, 7, -3],
  [10, 15, 3, -2],
  [15, 10, 2, -3],
  [8, 12, 3, -2],
  [25, 25, 1, -1],
];

export const combinedEqualMeansTemplate: Template<McqQuestion> = {
  ...mcqMeta('combined-sd-equal-means', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const n1 = rng.step(20, 60, 5);
    const n2 = rng.step(20, 60, 5);
    const s1 = rng.int(scene.sdLo, scene.sdHi);
    const s2 = rng.int(scene.sdLo, scene.sdHi);
    if (Math.abs(s1 - s2) < 4) return null;
    const m = rng.int(scene.meanLo, scene.meanHi);
    const N = n1 + n2;
    const v = (n1 * s1 * s1 + n2 * s2 * s2) / N;
    const answer = roundSafe(Math.sqrt(v), 2);
    if (answer === null) return null;
    const [l1, l2] = scene.labels;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the standard deviation of the two groups taken together.`, [
        table(groupHead(scene), [
          [l1, String(n1), String(m), String(s1)],
          [l2, String(n2), String(m), String(s2)],
        ]),
      ]),
      conventions: [SD_POP, DP2],
      hints: ['The two means are equal, so the combined mean is the same and no group lies away from it.', 'Combined variance = (n1 × SD1² + n2 × SD2²) ÷ (n1 + n2).'],
      working: [
        { title: 'Combined variance', text: `(${n1} × ${s1}² + ${n2} × ${s2}²) ÷ ${N} = ${fig(n1 * s1 * s1 + n2 * s2 * s2)} ÷ ${N} = ${fig(v, 4)}` },
        { title: 'Combined standard deviation', text: `√${fig(v, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `With equal means, the combined variance is the weighted average of the two variances, ${fig(v, 4)}, so the standard deviation is ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err((n1 * s1 + n2 * s2) / N, 'Weighted the standard deviations by the group sizes instead of the variances.', 'Standard deviations do not combine directly; weight the variances and then take the root.', true),
        err((s1 + s2) / 2, 'Took the simple average of the two standard deviations.', 'Weight the variances by the group sizes and then take the root.'),
        err(Math.sqrt(s1 * s1 + s2 * s2), 'Added the two variances.', 'The combined variance is a weighted average of the variances, not their total.'),
        err(Math.sqrt((s1 * s1 + s2 * s2) / 2), 'Averaged the variances without weighting by the group sizes.', `The groups have ${n1} and ${n2} members, so their variances carry those weights.`),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q).map((r) => r.slice(1).map(num)) as [number, number, number][];
    // Build Σx and Σx² for each group and combine.
    let n = 0;
    let sx = 0;
    let sxx = 0;
    for (const [k, m, s] of rows) {
      n += k;
      sx += k * m;
      sxx += k * (s * s + m * m);
    }
    return shows(q, Math.sqrt(sxx / n - (sx / n) ** 2));
  },
};

function twoGroups(rng: Rng, scene: PairScene) {
  const [n1, n2, u1, u2] = rng.pick(SPLITS);
  const k = rng.pick([1, 2]) * (rng.bool() ? 1 : -1);
  const m = rng.int(scene.meanLo, scene.meanHi);
  const g1 = { n: n1, mean: m + k * u1, sd: rng.int(scene.sdLo, scene.sdHi) };
  const g2 = { n: n2, mean: m + k * u2, sd: rng.int(scene.sdLo, scene.sdHi) };
  return { g1, g2, m, N: n1 + n2 };
}

export const combinedSdTemplate: Template<McqQuestion> = {
  ...mcqMeta('combined-sd', 'c5', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const { g1, g2, m, N } = twoGroups(rng, scene);
    if (Math.abs(g1.sd - g2.sd) < 3) return null;
    const { variance: v } = combine([g1, g2]);
    const answer = roundSafe(Math.sqrt(v), 2);
    if (answer === null) return null;
    const d1 = g1.mean - m;
    const d2 = g2.mean - m;
    const [l1, l2] = scene.labels;
    const within = (g1.n * g1.sd ** 2 + g2.n * g2.sd ** 2) / N;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the standard deviation of the two groups taken together.`, [
        table(groupHead(scene), [
          [l1, String(g1.n), String(g1.mean), String(g1.sd)],
          [l2, String(g2.n), String(g2.mean), String(g2.sd)],
        ]),
      ]),
      conventions: [SD_POP, DP2],
      hints: ['Find the combined mean first; then d1 and d2, each group mean less the combined mean.', 'Combined variance = (n1(SD1² + d1²) + n2(SD2² + d2²)) ÷ (n1 + n2).'],
      working: [
        { title: 'Combined mean', text: `(${g1.n} × ${g1.mean} + ${g2.n} × ${g2.mean}) ÷ ${N} = ${m}` },
        { title: 'Deviations of the means', text: `d1 = ${g1.mean} − ${m} = ${fig(d1)}; d2 = ${g2.mean} − ${m} = ${fig(d2)}` },
        { title: 'Combined variance', text: `(${g1.n} × (${g1.sd}² + ${d1 * d1}) + ${g2.n} × (${g2.sd}² + ${d2 * d2})) ÷ ${N} = ${fig(v, 4)}` },
        { title: 'Combined standard deviation', text: `√${fig(v, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `The spread of everyone together comes from the spread within each group and the gap between each group mean and the combined mean ${m}: the standard deviation is ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(Math.sqrt(within), 'Left out d1² and d2², the gaps between the group means and the combined mean.', 'The groups have different means, so the spread between them adds to the spread within them.', true),
        err((g1.n * g1.sd + g2.n * g2.sd) / N, 'Weighted the standard deviations by the group sizes.', 'Standard deviations do not combine directly; combine the variances, with d1² and d2², and take the root.'),
        err((g1.sd + g2.sd) / 2, 'Took the simple average of the two standard deviations.', 'Combine the variances, weighted by group size, with d1² and d2².'),
        err(Math.sqrt(g1.sd ** 2 + g2.sd ** 2), 'Added the two variances.', 'The combined variance is a weighted average, not a total.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q).map((r) => r.slice(1).map(num)) as [number, number, number][];
    let n = 0;
    let sx = 0;
    let sxx = 0;
    for (const [k, m, s] of rows) {
      n += k;
      sx += k * m;
      sxx += k * (s * s + m * m);
    }
    return shows(q, Math.sqrt(sxx / n - (sx / n) ** 2));
  },
};

export const combinedMissingGroupTemplate: Template<McqQuestion> = {
  ...mcqMeta('combined-sd-missing-group', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const { g1, g2, m, N } = twoGroups(rng, scene);
    if (![20, 25, 50, 100].includes(N) || g1.sd === g2.sd) return null;
    const { variance: V } = combine([g1, g2]);
    const d1 = g1.mean - m;
    const d2 = g2.mean - m;
    const [l1, l2] = scene.labels;
    const noGaps = (N * V - g1.n * g1.sd ** 2) / g2.n;
    if (noGaps <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} The variance of the two groups taken together is ${fig(V)}. Find the standard deviation of ${l2}.`, [
        table(groupHead(scene), [
          [l1, String(g1.n), String(g1.mean), String(g1.sd)],
          [l2, String(g2.n), String(g2.mean), '?'],
        ]),
      ]),
      conventions: [SD_POP, DP2],
      hints: ['Find the combined mean, then d1 and d2.', 'N × combined variance = n1(SD1² + d1²) + n2(SD2² + d2²); solve for SD2.'],
      working: [
        { title: 'Combined mean', text: `(${g1.n} × ${g1.mean} + ${g2.n} × ${g2.mean}) ÷ ${N} = ${m}; d1 = ${fig(d1)}, d2 = ${fig(d2)}` },
        { title: 'Set up', text: `${N} × ${fig(V)} = ${g1.n} × (${g1.sd}² + ${d1 * d1}) + ${g2.n} × (SD2² + ${d2 * d2})` },
        { title: 'Solve', text: `${fig(N * V)} − ${fig(g1.n * (g1.sd ** 2 + d1 * d1))} = ${g2.n} × (SD2² + ${d2 * d2}), so SD2² = ${fig(g2.sd ** 2)}` },
        { title: `Standard deviation of ${l2}`, text: `√${g2.sd ** 2} = ${g2.sd}` },
      ],
      explanation: `Only SD2 = ${g2.sd} makes the two groups’ variances, with their gaps from the combined mean ${m}, add up to the combined variance ${fig(V)}.`,
      answer: g2.sd,
      errors: [
        err(Math.sqrt(noGaps), 'Left out d1² and d2².', 'The group means differ from the combined mean, and those gaps are part of the combined variance.', true),
        err(g2.sd ** 2, 'Gave the variance of the group instead of its standard deviation.', 'Take the square root of SD2².'),
        err(Math.sqrt(V), 'Took the combined standard deviation as the group’s.', 'The combined figure mixes both groups; solve for the second group alone.'),
        err((N * Math.sqrt(V) - g1.n * g1.sd) / g2.n, 'Split the standard deviations like totals.', 'Standard deviations do not add across groups; work with variances.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const [n1, m1, s1] = (rows[0] ?? []).slice(1).map(num) as [number, number, number];
    const [n2, m2] = (rows[1] ?? []).slice(1).map(num) as [number, number];
    const V = num(/taken together is ([\d,.]+)/.exec(q.prompt.text)?.[1]);
    const s2 = num(answerText(q));
    // Put the answer back: the combined variance from Σx and Σx² must match.
    const n = n1 + n2;
    const sx = n1 * m1 + n2 * m2;
    const sxx = n1 * (s1 * s1 + m1 * m1) + n2 * (s2 * s2 + m2 * m2);
    return Math.abs(sxx / n - (sx / n) ** 2 - V) < 1e-6;
  },
};
