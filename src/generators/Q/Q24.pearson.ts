/**
 * Q24 Karl Pearson's coefficient: from the covariance and standard deviations, by deviations from
 * the means (c2) and by the direct method from sums (c3). Every verify reads the printed figures
 * back and works by another route: the direct method where the generator used deviations, the
 * engine's covariance and standard deviations where it used sums.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, figureMcq, roundSafe, withRetries, type FigureFormat, type McqBody } from '../shared/objective';
import {
  DP2,
  PAIR_SCENES,
  PEARSON,
  POP,
  R2,
  TOWNS,
  after,
  column,
  deviationsOf,
  fig,
  mcqMeta,
  pairedWithWholeMeans,
  pearson,
  pearsonByCovariance,
  pearsonFromSums,
  person,
  showsSigned,
  xFor,
  sum,
  sumsOf,
  type PairScene,
  type Sums,
} from './Q24.shared';

/** A five-pair table with whole-number means, for the deviation method. */
function deviationTable(rng: Rng, scene: PairScene, n = 5) {
  return pairedWithWholeMeans(rng, {
    n,
    sign: scene.sign,
    mx: rng.int(6, 30),
    my: rng.int(20, 60),
    spread: 5,
    slope: rng.pick([1, 1.5, 2]),
    noise: rng.int(1, 3),
  });
}

/** Paired data whose means need not be whole, for the direct method: y = a + b·x plus noise. */
export function freePairs(rng: Rng, n: number, sign: 1 | -1, lo = 2, hi = 20): { xs: number[]; ys: number[] } | null {
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const xs = rng.shuffle(pool).slice(0, n);
  const b = rng.pick([1, 2, 3]) * sign;
  const a = sign > 0 ? rng.int(2, 10) : rng.int(3 * hi + 5, 3 * hi + 20);
  const ys = xs.map((x) => a + b * x + rng.int(-4, 4));
  if (ys.some((y) => y <= 0)) return null;
  const r = pearson(xs, ys);
  if (!Number.isFinite(r) || Math.abs(r) < 0.3 || Math.abs(r) > 0.99) return null;
  return { xs, ys };
}

const pairTable = (scene: PairScene, xs: readonly number[], ys: readonly number[]) =>
  table([scene.x, scene.y], xs.map((x, i) => [fig(x), fig(ys[i] as number)]));

/** Sums printed as one line each, so verify can read them back by label. */
const sumsText = (s: Sums) =>
  [`n = ${s.n}`, `Σx = ${fig(s.sx)}`, `Σy = ${fig(s.sy)}`, `Σx² = ${fig(s.sxx)}`, `Σy² = ${fig(s.syy)}`, `Σxy = ${fig(s.sxy)}`].join('\n');

const readSums = (q: McqQuestion): Sums => ({
  n: after(q, 'n = '),
  sx: after(q, 'Σx = '),
  sy: after(q, 'Σy = '),
  sxx: after(q, 'Σx² = '),
  syy: after(q, 'Σy² = '),
  sxy: after(q, 'Σxy = '),
});

/** The usual slips of the direct method, from the sums. */
function directSlips(s: Sums, r: number) {
  const a = s.n * s.sxx - s.sx * s.sx;
  return [
    err(s.sxy / Math.sqrt(s.sxx * s.syy), 'Used Σxy ÷ √(Σx² × Σy²), leaving out the corrections for the means.', 'Raw sums measure size as well as co-movement: the products must be taken from the means, nΣxy − ΣxΣy, and likewise for the squares.', true),
    err(r * r, 'Squared the coefficient: that is r², the coefficient of determination.', 'r itself is the ratio; it is not squared.'),
    err(r / s.n, 'Divided the numerator by n once more, mixing the deviation form and the n-times form.', 'In r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)) the n’s already match top and bottom.'),
    err((s.n * s.sxy - s.sx * s.sy) / a, 'Divided by the x bracket alone, nΣx² − (Σx)², without the y bracket and the square root.', 'The denominator is the square root of the product of both brackets.'),
  ];
}

// ---------------------------------------------------------------- c2: from Σdxdy and the standard deviations

const RS = [0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];

export const rFromProductSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-product-sum-and-sds', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const n = rng.int(6, 12);
    const sx = rng.int(2, 9);
    const sy = rng.int(2, 9);
    if (sx === sy) return null;
    const r = rng.pick(RS) * scene.sign;
    const s = Math.round(r * n * sx * sy * 100) / 100;
    const cov = s / n;
    return figureMcq(rng, {
      prompt: rich(
        `${scene.intro(rng)} With ${xFor(scene)}, for n = ${n} pairs:\nΣ(x − x̄)(y − ȳ) = ${fig(s)}\nσx = ${sx}\nσy = ${sy}\nFind Karl Pearson’s coefficient of correlation.`,
      ),
      conventions: [PEARSON, POP, DP2],
      hints: ['Covariance = Σ(x − x̄)(y − ȳ) ÷ n.', 'r = covariance ÷ (σx × σy).'],
      working: [
        { title: 'Covariance', text: `${fig(s)} ÷ ${n} = ${fig(cov, 4)}` },
        { title: 'Coefficient', text: `r = ${fig(cov, 4)} ÷ (${sx} × ${sy}) = ${fig(cov, 4)} ÷ ${sx * sy} = ${r.toFixed(2).replace('-', '−')}` },
      ],
      explanation: `The covariance is the sum of products of deviations divided by n, and r divides it by the product of the two standard deviations: r = ${r.toFixed(2).replace('-', '−')}.`,
      answer: r,
      errors: [
        err(s / (sx * sy), 'Left out n: divided the sum of products by σx × σy straight away.', `The sum of products must first be divided by n = ${n} to give the covariance.`, true),
        err(s / ((n - 1) * sx * sy), 'Divided the sum of products by n − 1.', 'The question uses the population form: covariance = Σ(x − x̄)(y − ȳ) ÷ n.'),
        err(cov / (sx + sy), 'Divided the covariance by σx + σy.', 'The two standard deviations are multiplied, not added.'),
        err(cov / (sx * sx * sy * sy), 'Divided the covariance by the product of the variances.', 'r uses the standard deviations, σx × σy, not their squares.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const n = after(q, 'n = ');
    const s = after(q, 'Σ(x − x̄)(y − ȳ) = ');
    const r = s / n / (after(q, 'σx = ') * after(q, 'σy = '));
    return Math.abs(r) <= 1 && showsSigned(q, r);
  },
};

// ---------------------------------------------------------------- c2: from Σdx², Σdy², Σdxdy

export const rFromDeviationSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-deviation-sums', 'c2', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const data = deviationTable(rng, scene, rng.int(6, 9));
    if (data === null) return null;
    const d = deviationsOf(data.xs, data.ys);
    const exact = d.sdxdy / Math.sqrt(d.sdx2 * d.sdy2);
    const r = roundSafe(exact, 2);
    if (r === null) return null;
    const root = Math.sqrt(d.sdx2 * d.sdy2);
    return figureMcq(rng, {
      prompt: rich(
        `${scene.intro(rng)} With ${xFor(scene)}, and deviations taken from their own means:\nΣdx² = ${fig(d.sdx2)}\nΣdy² = ${fig(d.sdy2)}\nΣdxdy = ${fig(d.sdxdy)}\nFind Karl Pearson’s coefficient of correlation.`,
      ),
      conventions: ['dx = x − x̄ and dy = y − ȳ.', DP2],
      hints: ['With deviations from the means, r = Σdxdy ÷ √(Σdx² × Σdy²).'],
      working: [
        { title: 'Denominator', text: `√(${fig(d.sdx2)} × ${fig(d.sdy2)}) = √${fig(d.sdx2 * d.sdy2)} = ${fig(root, 4)}` },
        { title: 'Coefficient', text: `r = ${fig(d.sdxdy)} ÷ ${fig(root, 4)} = ${r.toFixed(2).replace('-', '−')}` },
      ],
      explanation: `Dividing the sum of products by the square root of the product of the two sums of squares gives r = ${r.toFixed(2).replace('-', '−')}.`,
      answer: r,
      errors: [
        err(d.sdxdy / d.sdx2, 'Divided by Σdx² alone.', 'Both spreads enter: divide by √(Σdx² × Σdy²).', true),
        err(d.sdxdy / d.sdy2, 'Divided by Σdy² alone.', 'Both spreads enter: divide by √(Σdx² × Σdy²).'),
        err(exact * exact, 'Squared the coefficient: that is r².', 'r is Σdxdy ÷ √(Σdx² × Σdy²), with no squaring.'),
        err(d.sdxdy / (d.sdx2 + d.sdy2), 'Divided by Σdx² + Σdy², adding the two sums and taking no square root.', 'The denominator is √(Σdx² × Σdy²): multiply the two sums, then take the square root.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const a = after(q, 'Σdx² = ');
    const b = after(q, 'Σdy² = ');
    const c = after(q, 'Σdxdy = ');
    return showsSigned(q, c / Math.sqrt(a * b));
  },
};

// ---------------------------------------------------------------- c2: raw data by deviations

export const pearsonDeviationDataTemplate: Template<McqQuestion> = {
  ...mcqMeta('pearson-deviation-data', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const data = deviationTable(rng, scene);
    if (data === null) return null;
    const { xs, ys } = data;
    const d = deviationsOf(xs, ys);
    const n = xs.length;
    const exact = pearson(xs, ys);
    const r = roundSafe(exact, 2);
    if (r === null) return null;
    const mx = sum(xs) / n;
    const my = sum(ys) / n;
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} Find Karl Pearson’s coefficient of correlation between the two.`, [pairTable(scene, xs, ys)]),
      conventions: ['Work with deviations from the actual means.', DP2],
      hints: ['Both means are whole numbers: find dx = x − x̄ and dy = y − ȳ.', 'r = Σdxdy ÷ √(Σdx² × Σdy²).'],
      working: [
        { title: 'Means', text: `x̄ = ${fig(sum(xs))} ÷ ${n} = ${fig(mx)}; ȳ = ${fig(sum(ys))} ÷ ${n} = ${fig(my)}` },
        { title: 'Deviations', text: `dx: ${d.dx.map((v) => fig(v)).join(', ')}; dy: ${d.dy.map((v) => fig(v)).join(', ')}` },
        { title: 'Sums', text: `Σdx² = ${fig(d.sdx2)}; Σdy² = ${fig(d.sdy2)}; Σdxdy = ${fig(d.sdxdy)}` },
        { title: 'Coefficient', text: `r = ${fig(d.sdxdy)} ÷ √(${fig(d.sdx2)} × ${fig(d.sdy2)}) = ${r.toFixed(2).replace('-', '−')}` },
      ],
      explanation: `With deviations from the means, r = Σdxdy ÷ √(Σdx² × Σdy²) = ${r.toFixed(2).replace('-', '−')}.`,
      answer: r,
      errors: [
        err(exact * exact, 'Squared the coefficient: that is r², the coefficient of determination.', 'The question asks for r itself.', true),
        err(d.sdxdy / d.sdx2, 'Divided Σdxdy by Σdx² alone.', 'Both spreads enter: divide by √(Σdx² × Σdy²).'),
        err(exact / n, `Divided Σdxdy by n = ${n} but left Σdx² and Σdy² undivided.`, 'Either divide every sum by n or none of them; the n’s cancel.'),
        err(d.sdxdy / (d.sdx2 + d.sdy2), 'Divided by Σdx² + Σdy², adding the two sums and taking no square root.', 'The denominator is √(Σdx² × Σdy²): multiply the two sums, then take the square root.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    return showsSigned(q, pearsonFromSums(sumsOf(column(q, 0), column(q, 1))));
  },
};

// ---------------------------------------------------------------- c2: covariance from raw data

export const covarianceDataTemplate: Template<McqQuestion> = {
  ...mcqMeta('covariance-from-data', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const n = rng.int(4, 6);
    const data = deviationTable(rng, scene, n);
    if (data === null) return null;
    const { xs, ys } = data;
    const d = deviationsOf(xs, ys);
    const cov = roundSafe(d.sdxdy / n, 2);
    if (cov === null || cov === 0) return null;
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} Find the covariance between ${scene.xn} (x) and ${scene.yn} (y).`, [pairTable(scene, xs, ys)]),
      conventions: [POP, DP2],
      hints: ['Cov(x, y) = Σ(x − x̄)(y − ȳ) ÷ n.'],
      working: [
        { title: 'Means', text: `x̄ = ${fig(sum(xs) / n)}; ȳ = ${fig(sum(ys) / n)}` },
        { title: 'Products of deviations', text: `${d.dx.map((v, i) => `(${fig(v)})(${fig(d.dy[i] as number)})`).join(' + ')} = ${fig(d.sdxdy)}` },
        { title: 'Covariance', text: `${fig(d.sdxdy)} ÷ ${n} = ${fixedText(cov)}` },
      ],
      explanation: `The covariance is the mean of the products of deviations: ${fig(d.sdxdy)} ÷ ${n} = ${fixedText(cov)}.`,
      answer: cov,
      errors: [
        err(d.sdxdy / (n - 1), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`, true),
        err(d.sdxdy, 'Did not divide the sum of products by n.', 'The covariance is an average: divide Σ(x − x̄)(y − ȳ) by n.'),
        err(-d.sdxdy / n, 'Took x̄ȳ − Σxy ÷ n, the subtraction the wrong way round.', 'Cov(x, y) = Σxy ÷ n − x̄ȳ.'),
        err(pearson(xs, ys), 'Divided by σx × σy as well: that is the coefficient of correlation.', 'The covariance stops at the average of the products.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const xs = column(q, 0);
    const ys = column(q, 1);
    const s = sumsOf(xs, ys);
    return showsSigned(q, s.sxy / s.n - (s.sx / s.n) * (s.sy / s.n));
  },
};

const fixedText = (v: number) => v.toFixed(2).replace('-', '−');

// ---------------------------------------------------------------- c3: direct method from sums

export const pearsonDirectSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('pearson-direct-sums', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const n = rng.int(6, 10);
    const data = freePairs(rng, n, scene.sign);
    if (data === null) return null;
    const s = sumsOf(data.xs, data.ys);
    const r = roundSafe(pearsonFromSums(s), 2);
    if (r === null) return null;
    const a = s.n * s.sxx - s.sx * s.sx;
    const b = s.n * s.syy - s.sy * s.sy;
    const top = s.n * s.sxy - s.sx * s.sy;
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} With ${xFor(scene)}, the totals are:\n${sumsText(s)}\nFind Karl Pearson’s coefficient of correlation.`),
      conventions: [DP2],
      hints: ['r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)).'],
      working: [
        { title: 'Numerator', text: `${n} × ${fig(s.sxy)} − ${fig(s.sx)} × ${fig(s.sy)} = ${fig(top)}` },
        { title: 'x bracket', text: `${n} × ${fig(s.sxx)} − ${fig(s.sx)}² = ${fig(a)}` },
        { title: 'y bracket', text: `${n} × ${fig(s.syy)} − ${fig(s.sy)}² = ${fig(b)}` },
        { title: 'Coefficient', text: `r = ${fig(top)} ÷ √(${fig(a)} × ${fig(b)}) = ${fixedText(r)}` },
      ],
      explanation: `The direct method corrects each sum for the means inside the brackets: r = ${fixedText(r)}.`,
      answer: r,
      errors: directSlips(s, pearsonFromSums(s)),
      format: R2,
    });
  }),
  verify(q) {
    const s = readSums(q);
    // Another route: covariance and variances per pair, then r = Cov ÷ (σx σy).
    const cov = s.sxy / s.n - (s.sx / s.n) * (s.sy / s.n);
    const vx = s.sxx / s.n - (s.sx / s.n) ** 2;
    const vy = s.syy / s.n - (s.sy / s.n) ** 2;
    return showsSigned(q, cov / Math.sqrt(vx * vy));
  },
};

// ---------------------------------------------------------------- c3: direct method from raw data

export const pearsonDirectDataTemplate: Template<McqQuestion> = {
  ...mcqMeta('pearson-direct-data', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const data = freePairs(rng, 5, scene.sign, 1, 12);
    if (data === null) return null;
    const { xs, ys } = data;
    if (sum(xs) % 5 === 0 && sum(ys) % 5 === 0) return null;
    const s = sumsOf(xs, ys);
    const r = roundSafe(pearsonFromSums(s), 2);
    if (r === null) return null;
    const a = s.n * s.sxx - s.sx * s.sx;
    const b = s.n * s.syy - s.sy * s.sy;
    const top = s.n * s.sxy - s.sx * s.sy;
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} Find Karl Pearson’s coefficient of correlation by the direct method.`, [pairTable(scene, xs, ys)]),
      conventions: ['Use the direct method: r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)).', DP2],
      hints: ['Find Σx, Σy, Σx², Σy² and Σxy first.', 'Correct each sum for the means inside the brackets.'],
      working: [
        { title: 'Totals', text: `n = 5; Σx = ${fig(s.sx)}; Σy = ${fig(s.sy)}; Σx² = ${fig(s.sxx)}; Σy² = ${fig(s.syy)}; Σxy = ${fig(s.sxy)}` },
        { title: 'Numerator', text: `5 × ${fig(s.sxy)} − ${fig(s.sx)} × ${fig(s.sy)} = ${fig(top)}` },
        { title: 'Brackets', text: `5 × ${fig(s.sxx)} − ${fig(s.sx)}² = ${fig(a)}; 5 × ${fig(s.syy)} − ${fig(s.sy)}² = ${fig(b)}` },
        { title: 'Coefficient', text: `r = ${fig(top)} ÷ √(${fig(a)} × ${fig(b)}) = ${fixedText(r)}` },
      ],
      explanation: `The means are not whole numbers, so the direct method avoids decimals: r = ${fixedText(r)}.`,
      answer: r,
      errors: directSlips(s, pearsonFromSums(s)),
      format: R2,
    });
  }),
  verify(q) {
    return showsSigned(q, pearsonByCovariance(column(q, 0), column(q, 1)));
  },
};

// ---------------------------------------------------------------- c3: corrected sums after a misread pair

export const pearsonCorrectedPairTemplate: Template<McqQuestion> = {
  ...mcqMeta('pearson-corrected-pair', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const n = rng.int(8, 12);
    const data = freePairs(rng, n, scene.sign);
    if (data === null) return null;
    const right = sumsOf(data.xs, data.ys);
    const tx = data.xs[0] as number;
    const ty = data.ys[0] as number;
    const wx = tx + rng.pick([-6, -4, -3, 3, 4, 6]);
    const wy = ty + rng.pick([-8, -5, -4, 4, 5, 8]);
    if (wx <= 0 || wy <= 0) return null;
    const wrong: Sums = {
      n,
      sx: right.sx - tx + wx,
      sy: right.sy - ty + wy,
      sxx: right.sxx - tx * tx + wx * wx,
      syy: right.syy - ty * ty + wy * wy,
      sxy: right.sxy - tx * ty + wx * wy,
    };
    const r = roundSafe(pearsonFromSums(right), 2);
    if (r === null) return null;
    const partial: Sums = { ...wrong, sx: right.sx, sy: right.sy };
    const noXy: Sums = { ...right, sxy: wrong.sxy };
    const valid = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1;
    const errors = [
      err(pearsonFromSums(wrong), 'Worked from the sums as first found, without the correction.', `The pair (${wx}, ${wy}) must be replaced by (${tx}, ${ty}) in every sum before r is found.`, true),
      err(pearsonFromSums(partial), 'Corrected Σx and Σy but not Σx², Σy² and Σxy.', 'The misread pair enters all five sums; correct each one.'),
      err(pearsonFromSums(noXy), 'Corrected every sum except Σxy.', `Σxy must lose ${wx} × ${wy} and gain ${tx} × ${ty}.`),
      err(pearsonFromSums(right) ** 2, 'Squared the corrected coefficient: that is r².', 'The question asks for r itself.'),
    ].filter((e) => valid(e.value));
    const a = n * right.sxx - right.sx ** 2;
    const b = n * right.syy - right.sy ** 2;
    const top = n * right.sxy - right.sx * right.sy;
    return figureMcq(rng, {
      prompt: rich(
        `${scene.intro(rng)} With ${xFor(scene)}, ${person(rng)} found from ${n} pairs:\n${sumsText(wrong).split('\n').slice(1).join('\n')}\nLater it was found that one pair was copied as (${wx}, ${wy}) instead of the correct (${tx}, ${ty}). Find the correct coefficient of correlation.`,
      ),
      conventions: ['Pairs are written (x, y).', 'Use the direct method from the corrected sums.', DP2],
      hints: ['Take out the wrong pair and put in the right one in each of Σx, Σy, Σx², Σy² and Σxy.', 'Then r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)).'],
      working: [
        { title: 'Corrected sums', text: `Σx = ${fig(right.sx)}; Σy = ${fig(right.sy)}; Σx² = ${fig(right.sxx)}; Σy² = ${fig(right.syy)}; Σxy = ${fig(right.sxy)}` },
        { title: 'Numerator', text: `${n} × ${fig(right.sxy)} − ${fig(right.sx)} × ${fig(right.sy)} = ${fig(top)}` },
        { title: 'Brackets', text: `${n} × ${fig(right.sxx)} − ${fig(right.sx)}² = ${fig(a)}; ${n} × ${fig(right.syy)} − ${fig(right.sy)}² = ${fig(b)}` },
        { title: 'Coefficient', text: `r = ${fig(top)} ÷ √(${fig(a)} × ${fig(b)}) = ${fixedText(r)}` },
      ],
      explanation: `Every sum is corrected for the misread pair first; the corrected sums give r = ${fixedText(r)}.`,
      answer: r,
      errors,
      format: R2,
    });
  }),
  verify(q) {
    const pairs = [...q.prompt.text.matchAll(/\((\d+), (\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])]);
    const [w, t] = pairs;
    if (!w || !t) return false;
    const [wx = 0, wy = 0] = w;
    const [tx = 0, ty = 0] = t;
    const n = Number(/found from (\d+) pairs/.exec(q.prompt.text)?.[1]);
    const s: Sums = {
      n,
      sx: after(q, 'Σx = ') - wx + tx,
      sy: after(q, 'Σy = ') - wy + ty,
      sxx: after(q, 'Σx² = ') - wx * wx + tx * tx,
      syy: after(q, 'Σy² = ') - wy * wy + ty * ty,
      sxy: after(q, 'Σxy = ') - wx * wy + tx * ty,
    };
    const cov = s.sxy / n - (s.sx / n) * (s.sy / n);
    return showsSigned(q, cov / Math.sqrt((s.sxx / n - (s.sx / n) ** 2) * (s.syy / n - (s.sy / n) ** 2)));
  },
};

// ---------------------------------------------------------------- c3: r from the variance of x + y or x − y

export const rFromSumVarianceTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-variance-of-sum', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const sx = rng.int(2, 9);
    const sy = rng.int(2, 9);
    if (Math.abs(sx - sy) < 2) return null;
    const r = rng.pick(RS) * (rng.bool() ? 1 : -1);
    const plus = rng.bool();
    const cross = 2 * r * sx * sy;
    const v = sx * sx + sy * sy + (plus ? cross : -cross);
    const vText = fig(v);
    if (Math.abs(num2(vText) - v) > 1e-9 || v <= 0) return null;
    const op = plus ? '+' : '−';
    const town = rng.pick(TOWNS);
    return figureMcq(rng, {
      prompt: rich(
        `In a survey of households in ${town}, x is the monthly spending on food and y the monthly spending on travel (both in ₹ hundred). The variance of x is ${sx * sx}, the variance of y is ${sy * sy}, and the variance of x ${op} y is ${vText}. Find the coefficient of correlation between x and y.`,
      ),
      conventions: [`Use Var(x ${op} y) = Var(x) + Var(y) ${op} 2r σx σy.`, DP2],
      hints: ['σx and σy are the square roots of the two variances.', `Solve Var(x ${op} y) = σx² + σy² ${op} 2r σx σy for r.`],
      working: [
        { title: 'Standard deviations', text: `σx = √${sx * sx} = ${sx}; σy = √${sy * sy} = ${sy}` },
        { title: 'Equation', text: `${vText} = ${sx * sx} + ${sy * sy} ${op} 2r × ${sx} × ${sy}` },
        { title: 'Coefficient', text: `${op === '+' ? '' : '−'}${2 * sx * sy}r = ${fig(v - sx * sx - sy * sy)}, so r = ${fixedText(r)}` },
      ],
      explanation: `The cross term ${op} 2r σx σy carries the correlation; solving for it gives r = ${fixedText(r)}.`,
      answer: r,
      errors: [
        err(2 * r, 'Left out the 2 in 2r σx σy.', 'The variance of a sum or difference has the cross term 2r σx σy.', true),
        err(-r, `Used the formula for x ${plus ? '−' : '+'} y instead of x ${op} y.`, `For x ${op} y the cross term is ${op} 2r σx σy.`),
        err(cross / (sx * sx + sy * sy), 'Divided the cross term by the sum of the two variances.', 'The cross term is divided by 2σx σy to leave r.'),
        err(cross / (2 * sx * sx * sy * sy), 'Divided the cross term by 2 × the product of the variances.', 'Divide by 2σx σy, the product of the standard deviations.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const vx = num2(/variance of x is (\d[\d,]*(?:\.\d+)?)/.exec(t)?.[1]);
    const vy = num2(/variance of y is (\d[\d,]*(?:\.\d+)?)/.exec(t)?.[1]);
    const m = /variance of x ([+−]) y is (\d[\d,]*(?:\.\d+)?)/.exec(t);
    const v = num2(m?.[2]);
    const sign = m?.[1] === '+' ? 1 : -1;
    const r = (sign * (v - vx - vy)) / (2 * Math.sqrt(vx * vy));
    return Math.abs(r) <= 1 && showsSigned(q, r);
  },
};

const num2 = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

// ---------------------------------------------------------------- c2: a variance from the covariance and r

/** Positive figures at two decimals (variances). */
const POS2: FigureFormat = { dp: 2, signed: false, text: (n) => fixedText(n), roundingNote: 'Figures in the options are rounded to two decimal places.' };

export const varianceFromCovarianceTemplate: Template<McqQuestion> = {
  ...mcqMeta('variance-from-covariance', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(PAIR_SCENES);
    const sx = rng.int(2, 9);
    const sy = rng.int(2, 9);
    if (sx === sy) return null;
    const r = rng.pick(RS) * scene.sign;
    const cov = r * sx * sy;
    if (Math.abs(cov * 100 - Math.round(cov * 100)) > 1e-6) return null;
    const vx = sx * sx;
    const rt = fixedText(r);
    return figureMcq(rng, {
      prompt: rich(
        `${scene.intro(rng)} With ${xFor(scene)}, Cov(x, y) = ${fig(cov)}, the coefficient of correlation is r = ${rt} and the variance of x is ${vx}. Find the variance of y.`,
      ),
      conventions: [PEARSON, DP2],
      hints: ['σx is the square root of the variance of x.', 'Solve r = Cov(x, y) ÷ (σx σy) for σy, then square it.'],
      working: [
        { title: 'σx', text: `σx = √${vx} = ${sx}` },
        { title: 'σy', text: `σy = Cov(x, y) ÷ (r × σx) = ${fig(cov)} ÷ (${rt} × ${sx}) = ${sy}` },
        { title: 'Variance of y', text: `σy² = ${sy}² = ${sy * sy}` },
      ],
      explanation: `From r = Cov(x, y) ÷ (σx σy), σy = ${sy}, so the variance of y is ${sy * sy}.`,
      answer: sy * sy,
      errors: [
        err(sy, 'Stopped at σy and did not square it.', 'The question asks for the variance, σy².', true),
        err((cov / (r * vx)) ** 2, 'Used the variance of x in place of σx.', 'r divides the covariance by the standard deviations, so use σx = √Var(x).'),
        err(((cov * r) / sx) ** 2, 'Multiplied the covariance by r instead of dividing by it.', 'From r = Cov(x, y) ÷ (σx σy), σy = Cov(x, y) ÷ (r σx).'),
        err((cov / sx) ** 2, 'Left out r: took σy = Cov(x, y) ÷ σx.', 'σy = Cov(x, y) ÷ (r σx).'),
        err((cov / (r * r * sx)) ** 2, 'Divided by r² in place of r.', 'r² is the coefficient of determination; σy = Cov(x, y) ÷ (r σx) uses r itself.'),
        err((cov / r) ** 2, 'Left out σx: took σy = Cov(x, y) ÷ r.', 'σy = Cov(x, y) ÷ (r σx).'),
      ],
      format: POS2,
    });
  }),
  verify(q) {
    const cov = after(q, 'Cov(x, y) = ');
    const r = after(q, 'r = ');
    const vx = after(q, 'variance of x is ');
    const sy = cov / (r * Math.sqrt(vx));
    return showsSigned(q, sy * sy);
  },
};
