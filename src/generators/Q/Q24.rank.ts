/**
 * Q24 Spearman's rank correlation: from Σd² and from ranks (c5), and with tied ranks (c6). Ranks
 * run from 1 for the highest value; tied values share the average rank and add m(m² − 1) ÷ 12 to
 * Σd² for each group of m. Each verify reads the table back and ranks it by sorting (the generators
 * count values above), or, without ties, takes Pearson's r of the two rank columns.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, figureMcq, numericMcq, roundSafe, withRetries, type McqBody } from '../shared/objective';
import {
  JUDGE_SCENES,
  R3,
  DP3,
  RANK_HIGH,
  SPEARMAN,
  SUBJECT_PAIRS,
  TIES,
  TOWNS,
  WHOLE,
  WHOLE_ANSWER,
  after,
  column,
  fig,
  fixed,
  mcqMeta,
  names,
  pearson,
  ranksHighFirst,
  ranksLowFirst,
  rowsOf,
  showsSigned,
  spearman,
  sumD2,
  tieCorrection,
  tieGroups,
} from './Q24.shared';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const r3 = (v: number) => fixed(v, 3);

/** (n³ − n) ÷ 6, the number Σd² is compared with. */
const sixth = (n: number) => (n * n * n - n) / 6;

/** The multiple Σd² must be of, for 6Σd² ÷ (n³ − n) to end within three decimals (and Σd² even). */
const STEP: Record<number, number> = { 5: 2, 6: 14, 7: 14, 8: 42, 9: 6, 10: 66 };

/** An even Σd² for n items whose R ends within three decimals, with R from just above −1 to just below 1 and not 0. */
function niceD2(rng: Rng, n: number, positiveR = false): number | null {
  const step = STEP[n];
  if (step === undefined) return null;
  const top = positiveR ? sixth(n) : 2 * sixth(n);
  const choices: number[] = [];
  for (let s = step; s < top; s += step) if (s !== sixth(n)) choices.push(s);
  return choices.length === 0 ? null : rng.pick(choices);
}

/** Ranks by sorting (rank 1 for the highest; ties share the average position), the verify route. */
function ranksBySorting(xs: readonly number[]): number[] {
  const order = xs.map((x, i) => ({ x, i })).sort((a, b) => b.x - a.x);
  const out: number[] = new Array<number>(xs.length).fill(0);
  let k = 0;
  while (k < order.length) {
    let j = k;
    while (j + 1 < order.length && order[j + 1]?.x === order[k]?.x) j++;
    const avg = (k + 1 + j + 1) / 2;
    for (let t = k; t <= j; t++) out[(order[t] as { i: number }).i] = avg;
    k = j + 1;
  }
  return out;
}

/** Σ m(m² − 1) ÷ 12 counted by sorting runs, the verify route. */
function correctionBySorting(xs: readonly number[]): number {
  const sorted = [...xs].sort((a, b) => a - b);
  let c = 0;
  let k = 0;
  while (k < sorted.length) {
    let j = k;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[k]) j++;
    const m = j - k + 1;
    c += (m * m * m - m) / 12;
    k = j + 1;
  }
  return c;
}

/** Spearman's R with ties, worked by the verify route from two printed columns. */
function spearmanBySorting(xs: readonly number[], ys: readonly number[]): number {
  const rx = ranksBySorting(xs);
  const ry = ranksBySorting(ys);
  const d2 = rx.reduce((a, r, i) => a + (r - (ry[i] as number)) ** 2, 0);
  const n = xs.length;
  return 1 - (6 * (d2 + correctionBySorting(xs) + correctionBySorting(ys))) / (n ** 3 - n);
}

/** Ranks with every tied value given the first place it would take, and no averaging (a slip). */
const ranksNoAverage = (xs: readonly number[]) => xs.map((x) => 1 + xs.filter((y) => y > x).length);

const rankText = (r: number) => fig(r, 1);

// ---------------------------------------------------------------- c5: from n and Σd²

export const spearmanFromD2Template: Template<McqQuestion> = {
  ...mcqMeta('spearman-from-d2', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 10);
    const s = niceD2(rng, n);
    if (s === null) return null;
    const R = spearman(s, n);
    const k = n * (n * n - 1);
    return figureMcq(rng, {
      prompt: rich(`${rng.pick(JUDGE_SCENES)(rng).replace(' as follows.', '.')} For the n = ${n} ranked items, the sum of the squares of the differences between the two ranks is Σd² = ${s}. Find Spearman’s rank correlation coefficient.`),
      conventions: [SPEARMAN, DP3],
      hints: ['R = 1 − 6Σd² ÷ (n(n² − 1)).'],
      working: [
        { title: 'Denominator', text: `n(n² − 1) = ${n} × ${n * n - 1} = ${k}` },
        { title: 'Coefficient', text: `R = 1 − (6 × ${s}) ÷ ${k} = 1 − ${fig((6 * s) / k, 4)} = ${r3(R)}` },
      ],
      explanation: `With no ties, R = 1 − 6Σd² ÷ (n(n² − 1)) = ${r3(R)}.`,
      answer: R,
      errors: [
        err((6 * s) / k, 'Stopped at 6Σd² ÷ (n(n² − 1)) and did not take it away from 1.', 'R = 1 − 6Σd² ÷ (n(n² − 1)).', true),
        err(1 - (6 * s) / (n * (n - 1)), 'Wrote n(n − 1) in place of n(n² − 1).', 'The denominator is n(n² − 1) = n³ − n.'),
        err(1 - (6 * s) / n ** 3, 'Used n³ in place of n³ − n, that is n² for n² − 1.', 'The denominator is n(n² − 1).'),
        err(1 - s / k, 'Left out the 6 in 6Σd².', 'R = 1 − 6Σd² ÷ (n(n² − 1)).'),
      ],
      format: R3,
    });
  }),
  verify(q) {
    const n = after(q, 'n = ');
    const s = after(q, 'Σd² = ');
    return showsSigned(q, 1 - (6 * s) / (n ** 3 - n));
  },
};

// ---------------------------------------------------------------- c5: from two judges' ranks

export const spearmanRanksTemplate: Template<McqQuestion> = {
  ...mcqMeta('spearman-from-ranks', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 7);
    const base = Array.from({ length: n }, (_, i) => i + 1);
    const r1 = rng.shuffle(base);
    // The second judge broadly agrees (or broadly disagrees): swap a few neighbours of r1 or its reverse.
    const agree = rng.bool(0.7);
    const r2 = r1.map((r) => (agree ? r : n + 1 - r));
    for (let t = 0; t < rng.int(1, 3); t++) {
      const i = rng.int(0, n - 1);
      const j = r2.findIndex((r) => r === (r2[i] as number) + 1);
      if (j !== -1) [r2[i], r2[j]] = [r2[j] as number, r2[i] as number];
    }
    const d2 = sumD2(r1, r2);
    if (d2 === 0) return null;
    const R = roundSafe(spearman(d2, n), 3, 0.05);
    if (R === null || R === 0) return null;
    const absD = r1.reduce((a, r, i) => a + Math.abs(r - (r2[i] as number)), 0);
    const k = n * (n * n - 1);
    const ds = r1.map((r, i) => r - (r2[i] as number));
    return figureMcq(rng, {
      prompt: rich(`${rng.pick(JUDGE_SCENES)(rng)} Find Spearman’s rank correlation coefficient.`, [
        table(['Entry', 'Judge I', 'Judge II'], r1.map((r, i) => [LETTERS[i] as string, String(r), String(r2[i])])),
      ]),
      conventions: [SPEARMAN, DP3],
      hints: ['Find d = rank by Judge I − rank by Judge II for each entry, then square and add.'],
      working: [
        { title: 'Differences', text: `d: ${ds.map((d) => fig(d)).join(', ')}` },
        { title: 'Σd²', text: `${ds.map((d) => String(d * d)).join(' + ')} = ${d2}` },
        { title: 'Coefficient', text: `R = 1 − (6 × ${d2}) ÷ (${n} × ${n * n - 1}) = 1 − ${6 * d2} ÷ ${k} = ${r3(R)}` },
      ],
      explanation: `The ranks have no ties, so R = 1 − 6Σd² ÷ (n(n² − 1)) = ${r3(R)}.`,
      answer: R,
      errors: [
        err(1 - (6 * absD) / k, 'Added the differences without squaring them (Σ|d| in place of Σd²).', 'Each difference is squared before adding.', true),
        err((6 * d2) / k, 'Did not take 6Σd² ÷ (n(n² − 1)) away from 1.', 'R = 1 − 6Σd² ÷ (n(n² − 1)).'),
        err(1 - (6 * d2) / n ** 3, 'Used n³ in place of n³ − n, that is n² for n² − 1.', 'The denominator is n(n² − 1).'),
        err(1 - (6 * d2) / (n * (n - 1)), 'Wrote n(n − 1) in place of n(n² − 1).', 'The denominator is n(n² − 1) = n³ − n.'),
      ],
      format: R3,
    });
  }),
  verify(q) {
    // Without ties, Spearman's R equals Pearson's r of the two rank columns.
    return tieGroups(column(q, 1)).length === 0 && showsSigned(q, pearson(column(q, 1), column(q, 2)));
  },
};

// ---------------------------------------------------------------- c5: Σd² from R

export const spearmanD2FromRTemplate: Template<McqQuestion> = {
  ...mcqMeta('spearman-d2-from-r', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 10);
    const s = niceD2(rng, n, true);
    if (s === null) return null;
    const R = spearman(s, n);
    const k = n * (n * n - 1);
    return numericMcq(rng, {
      prompt: rich(`Two judges ranked n = ${n} entries at a dance competition in ${rng.pick(TOWNS)}, with no ties. Spearman’s rank correlation coefficient between their ranks is R = ${fig(R, 3)}. Find Σd², the sum of the squares of the rank differences.`),
      conventions: [SPEARMAN, WHOLE_ANSWER],
      hints: ['Put the figures into R = 1 − 6Σd² ÷ (n(n² − 1)) and solve for Σd².'],
      working: [
        { title: 'Equation', text: `${fig(R, 3)} = 1 − 6Σd² ÷ ${k}` },
        { title: 'Rearranged', text: `6Σd² = (1 − ${fig(R, 3)}) × ${k} = ${fig((1 - R) * k, 2)}` },
        { title: 'Σd²', text: `Σd² = ${fig((1 - R) * k, 2)} ÷ 6 = ${s}` },
      ],
      explanation: `Σd² = (1 − R) × n(n² − 1) ÷ 6 = ${s}.`,
      answer: s,
      errors: [
        err((R * k) / 6, 'Multiplied R, not 1 − R, by n(n² − 1) ÷ 6.', 'The formula takes 6Σd² ÷ (n(n² − 1)) away from 1, so that fraction equals 1 − R.', true),
        err(((1 - R) * n ** 3) / 6, 'Used n³ in place of n³ − n.', 'The denominator is n(n² − 1).'),
        err((1 - R) * k, 'Forgot to divide by 6.', 'The numerator of the fraction is 6Σd².'),
        err(((1 - R) * n * (n - 1)) / 6, 'Wrote n(n − 1) in place of n(n² − 1).', 'The denominator is n(n² − 1) = n³ − n.'),
      ],
      format: WHOLE,
    });
  }),
  verify(q) {
    const n = after(q, 'n = ');
    const R = after(q, 'R = ');
    const s = ((1 - R) * (n ** 3 - n)) / 6;
    const text = q.options.find((o) => o.id === q.answer)?.text ?? '';
    return Math.abs(Number(text.replace(/,/g, '')) - Math.round(s)) < 1e-9 && Math.abs(s - Math.round(s)) < 1e-6;
  },
};

// ---------------------------------------------------------------- c5: a rank difference misread

export const spearmanCorrectedTemplate: Template<McqQuestion> = {
  ...mcqMeta('spearman-corrected-difference', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 10);
    const s = niceD2(rng, n, true);
    if (s === null) return null;
    const R = spearman(s, n);
    const a = rng.int(1, 5);
    const b = rng.int(0, 6);
    // Σd² of untied ranks is always even, so the two differences have the same parity.
    if (a === b || a * a > s || (a - b) % 2 !== 0) return null;
    const fixedS = s - a * a + b * b;
    const answer = roundSafe(spearman(fixedS, n), 3, 0.05);
    if (answer === null || answer === 0 || fixedS <= 0) return null;
    const k = n * (n * n - 1);
    return figureMcq(rng, {
      prompt: rich(
        `For the marks of n = ${n} students in two tests at a coaching centre in ${rng.pick(TOWNS)}, Spearman’s rank correlation coefficient was worked out as R = ${fig(R, 3)}. Later it was found that the difference in ranks of one student was taken as ${a} instead of ${b}. Find the correct rank correlation coefficient.`,
      ),
      conventions: [SPEARMAN, 'There are no tied ranks.', DP3],
      hints: ['Work back to the Σd² that was used.', `Replace ${a}² by ${b}² in Σd², then find R again.`],
      working: [
        { title: 'Σd² used', text: `(1 − ${fig(R, 3)}) × ${k} ÷ 6 = ${s}` },
        { title: 'Corrected Σd²', text: `${s} − ${a * a} + ${b * b} = ${fixedS}` },
        { title: 'Corrected R', text: `1 − (6 × ${fixedS}) ÷ ${k} = ${r3(answer)}` },
      ],
      explanation: `The wrong difference is taken out of Σd² as a square and the right one put back as a square: R = ${r3(answer)}.`,
      answer,
      errors: [
        err(R, 'Left the coefficient as first worked out.', 'The misread difference changes Σd², so R must be found again.', true),
        err(spearman(s - a + b, n), `Changed Σd² by ${b} − ${a} instead of by ${b}² − ${a}².`, 'Σd² holds the squares of the differences.'),
        err(spearman(s + (b - a) ** 2, n), `Added (${b} − ${a})² to Σd².`, `The correction is − ${a}² + ${b}², not the square of the change.`),
        err(1 - (6 * fixedS) / n ** 3, 'Used n³ in place of n³ − n when finding R again.', 'The denominator is n(n² − 1).'),
      ],
      format: R3,
    });
  }),
  verify(q) {
    const n = after(q, 'n = ');
    const R = after(q, 'R = ');
    const m = /taken as (\d+) instead of (\d+)/.exec(q.prompt.text);
    const a = Number(m?.[1]);
    const b = Number(m?.[2]);
    const s = ((1 - R) * (n ** 3 - n)) / 6 - a * a + b * b;
    return showsSigned(q, 1 - (6 * s) / (n ** 3 - n));
  },
};

// ---------------------------------------------------------------- c6: tied ranks

type TiePattern = 'one-pair' | 'three' | 'both';

/** Marks in two subjects with the tie pattern asked for; null when the draw does not fit. */
function tiedMarks(rng: Rng, n: number, pattern: TiePattern): { xs: number[]; ys: number[] } | null {
  const pool = Array.from({ length: 60 }, (_, i) => 35 + i);
  const xs = rng.shuffle(pool).slice(0, n);
  const sign = rng.bool(0.75) ? 1 : -1;
  const ys = xs.map((x) => Math.round(60 + sign * 0.6 * (x - 60)) + rng.int(-9, 9));
  const tie = (vs: number[], size: number) => {
    const at = rng.shuffle(vs.map((_, i) => i)).slice(0, size);
    const v = vs[at[0] as number] as number;
    for (const i of at) vs[i] = v;
  };
  if (pattern === 'one-pair') tie(xs, 2);
  if (pattern === 'three') tie(xs, 3);
  if (pattern === 'both') {
    tie(xs, 2);
    tie(ys, 2);
  }
  const want = { 'one-pair': [[2], []], three: [[3], []], both: [[2], [2]] }[pattern];
  if (JSON.stringify(tieGroups(xs)) !== JSON.stringify(want[0]) || JSON.stringify(tieGroups(ys)) !== JSON.stringify(want[1])) return null;
  if (ys.some((y) => y < 0 || y > 100)) return null;
  return { xs, ys };
}

function tiedTemplate(name: string, difficulty: 'medium' | 'complex', pattern: TiePattern): Template<McqQuestion> {
  return {
    ...mcqMeta(name, 'c6', difficulty),
    generate: withRetries((rng): McqBody | null => {
      const n = pattern === 'one-pair' ? rng.int(6, 7) : rng.int(7, 8);
      const data = tiedMarks(rng, n, pattern);
      if (data === null) return null;
      const { xs, ys } = data;
      const rx = ranksHighFirst(xs);
      const ry = ranksHighFirst(ys);
      const d2 = sumD2(rx, ry);
      const cx = tieCorrection(xs);
      const cy = tieCorrection(ys);
      const R = roundSafe(spearman(d2, n, cx + cy), 3, 0.05);
      if (R === null || R === 0) return null;
      const k = n * (n * n - 1);
      const [s1, s2] = rng.pick(SUBJECT_PAIRS);
      const who = names(rng, n);
      const groups = [...tieGroups(xs), ...tieGroups(ys)];
      const corrText = groups.map((m) => `${m}(${m}² − 1) ÷ 12 = ${fig((m * (m * m - 1)) / 12, 2)}`).join('; ');
      const errors = [
        err(spearman(d2, n), 'Left out the tie correction.', `Each group of m tied values adds m(m² − 1) ÷ 12 to Σd²; here ${fig(cx + cy, 2)} in all.`, true),
        err(spearman(sumD2(rx, ranksLowFirst(ys)), n, cx + cy), `Ranked ${s1} from the highest mark but ${s2} from the lowest.`, 'Both series must be ranked in the same direction.'),
        err(spearman(sumD2(ranksNoAverage(xs), ranksNoAverage(ys)), n), 'Gave the tied marks the same first rank without averaging, and added no correction.', 'Tied values share the average of the ranks they would take.'),
        err(1 - (6 * (d2 + cx + cy)) / n ** 3, 'Used n³ in place of n³ − n.', 'The denominator is n(n² − 1).'),
      ];
      if (pattern === 'both') {
        errors.push(err(spearman(d2, n, cx), `Added the tie correction for ${s1} only.`, `${s2} also has a tie, which adds its own m(m² − 1) ÷ 12.`));
      } else {
        errors.push(err((6 * (d2 + cx)) / k, 'Did not take the fraction away from 1.', 'R = 1 − 6(Σd² + correction) ÷ (n(n² − 1)).'));
      }
      return figureMcq(rng, {
        prompt: rich(`The marks of ${n} students of a college in ${rng.pick(TOWNS)} in ${s1} and ${s2} are given below. Find Spearman’s rank correlation coefficient.`, [
          table(['Student', s1, s2], xs.map((x, i) => [who[i] as string, String(x), String(ys[i])])),
        ]),
        conventions: [RANK_HIGH, TIES, SPEARMAN, DP3],
        hints: ['Rank each subject from the highest mark; tied marks share the average of their places.', 'R = 1 − 6(Σd² + Σ m(m² − 1) ÷ 12) ÷ (n(n² − 1)).'],
        working: [
          { title: `Ranks in ${s1}`, text: rx.map(rankText).join(', ') },
          { title: `Ranks in ${s2}`, text: ry.map(rankText).join(', ') },
          { title: 'Σd²', text: `${rx.map((r, i) => fig((r - (ry[i] as number)) ** 2, 2)).join(' + ')} = ${fig(d2, 2)}` },
          { title: 'Tie correction', text: corrText },
          { title: 'Coefficient', text: `R = 1 − 6 × (${fig(d2, 2)} + ${fig(cx + cy, 2)}) ÷ ${k} = ${r3(R)}` },
        ],
        explanation: `The tie correction is added to Σd² before the formula is used: R = ${r3(R)}.`,
        answer: R,
        errors,
        format: R3,
      });
    }),
    verify(q) {
      const rows = rowsOf(q);
      const xs = rows.map((r) => Number(r[1]));
      const ys = rows.map((r) => Number(r[2]));
      return tieGroups(xs).length + tieGroups(ys).length > 0 && showsSigned(q, spearmanBySorting(xs, ys));
    },
  };
}

export const spearmanOneTieTemplate = tiedTemplate('spearman-one-tie', 'medium', 'one-pair');
export const spearmanTieOfThreeTemplate = tiedTemplate('spearman-tie-of-three', 'complex', 'three');
export const spearmanTiesBothTemplate = tiedTemplate('spearman-ties-both-series', 'complex', 'both');
