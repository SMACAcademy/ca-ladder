/**
 * Q24 coefficient of concurrent deviation (c7): r_c = ±√(±(2c − m) ÷ m), where m is the number of
 * pairs of deviations (one fewer than the number of pairs of observations) and both signs follow
 * 2c − m. Each verify reads the printed figures back: the series are compared change by change.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, figureMcq, numericMcq, roundSafe, withRetries, type McqBody } from '../shared/objective';
import {
  CONCURRENT,
  DP2,
  FIRMS,
  SERIES_SCENES,
  R2,
  TOWNS,
  WHOLE,
  WHOLE_ANSWER,
  changes,
  concurrent,
  fig,
  fixed,
  mcqMeta,
  num,
  rowsOf,
  showsSigned,
} from './Q24.shared';

const r2 = (v: number) => fixed(v, 2);

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// ---------------------------------------------------------------- c7: from the count of concurrent deviations

export const concurrentFromCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('concurrent-from-count', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const N = rng.int(9, 21);
    const m = N - 1;
    const c = rng.int(0, m);
    if (2 * c === m) return null;
    const answer = roundSafe(concurrent(c, m), 2);
    if (answer === null) return null;
    const t = (2 * c - m) / m;
    return figureMcq(rng, {
      prompt: rich(
        `${rng.pick(FIRMS)} compared its monthly sales with its monthly advertising spend over ${N} months. Of the changes from one month to the next, ${c} moved in the same direction in both series. Find the coefficient of concurrent deviation.`,
      ),
      conventions: [CONCURRENT, DP2],
      hints: [`${N} observations give ${m} deviations.`, 'r_c = ±√(±(2c − m) ÷ m).'],
      working: [
        { title: 'Counts', text: `m = ${N} − 1 = ${m}; c = ${c}` },
        { title: 'Inside the root', text: `(2c − m) ÷ m = (${2 * c} − ${m}) ÷ ${m} = ${fig(t, 4)}` },
        { title: 'Coefficient', text: `r_c = ${t < 0 ? '−' : '+'}√${fig(Math.abs(t), 4)} = ${r2(answer)}` },
      ],
      explanation: `With m = ${m} pairs of deviations, ${c} of them concurrent, r_c = ${r2(answer)}.`,
      answer,
      errors: [
        err(concurrent(c, N), `Took m as ${N}, the number of observations.`, `${N} observations give only ${m} changes, so m = ${m}.`, true),
        err(t, 'Did not take the square root.', 'r_c = ±√(±(2c − m) ÷ m).'),
        err(-concurrent(c, m), `Gave the coefficient the ${t > 0 ? 'negative' : 'positive'} sign.`, `2c − m = ${fig(2 * c - m)} is ${t > 0 ? 'positive' : 'negative'}, and the coefficient takes that sign.`),
        err(Math.sign(t) * Math.sqrt(c / m), 'Used c ÷ m inside the root instead of (2c − m) ÷ m.', 'The formula compares concurrent deviations (c) with the rest (m − c): 2c − m = c − (m − c).'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const N = Number(/over (\d+) months/.exec(q.prompt.text)?.[1]);
    const c = Number(/next, (\d+) moved/.exec(q.prompt.text)?.[1]);
    const m = N - 1;
    const t = (2 * c - m) / m;
    return showsSigned(q, Math.sign(t) * Math.sqrt(Math.abs(t)));
  },
};

// ---------------------------------------------------------------- c7: from two series

/** A series of `n` values in which every change is non-zero, starting near `start`. */
function walk(rng: Rng, n: number, start: number, step: number, signs: number[]): number[] {
  const out = [start];
  for (let i = 0; i < n - 1; i++) out.push((out[i] as number) + (signs[i] as number) * rng.int(1, step));
  return out;
}

export const concurrentFromSeriesTemplate: Template<McqQuestion> = {
  ...mcqMeta('concurrent-from-series', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SERIES_SCENES);
    const N = rng.int(7, 9);
    const m = N - 1;
    const sx = Array.from({ length: m }, () => (rng.bool() ? 1 : -1));
    const agree = scene.sign > 0 ? 0.75 : 0.25;
    const sy = sx.map((s) => (rng.bool(agree) ? s : -s));
    const xs = walk(rng, N, rng.int(20, 60), 6, sx);
    const ys = walk(rng, N, rng.int(40, 90), 9, sy);
    if (xs.some((x) => x <= 0) || ys.some((y) => y <= 0)) return null;
    const c = sx.filter((s, i) => s === sy[i]).length;
    if (2 * c === m) return null;
    const answer = roundSafe(concurrent(c, m), 2);
    if (answer === null) return null;
    const t = (2 * c - m) / m;
    const first = rng.int(2015, 2017);
    const label = (i: number) => (scene.period === 'Year' ? String(first + i) : (MONTHS[i] as string));
    const sym = (s: number) => (s > 0 ? '+' : '−');
    return figureMcq(rng, {
      prompt: rich(`${scene.intro(rng)} Find the coefficient of concurrent deviation from the figures below.`, [
        table([scene.period, scene.x, scene.y], xs.map((x, i) => [label(i), fig(x), fig(ys[i] as number)])),
      ]),
      conventions: [CONCURRENT, DP2],
      hints: [`Mark each change from the previous ${scene.period.toLowerCase()} + for a rise and − for a fall, in both series.`, 'A deviation is concurrent when the two signs agree.'],
      working: [
        { title: `Signs for ${scene.x}`, text: sx.map(sym).join(' ') },
        { title: `Signs for ${scene.y}`, text: sy.map(sym).join(' ') },
        { title: 'Counts', text: `m = ${N} − 1 = ${m}; signs agree c = ${c} times` },
        { title: 'Coefficient', text: `r_c = ${t < 0 ? '−' : '+'}√(${t < 0 ? '−' : ''}(${2 * c} − ${m}) ÷ ${m}) = ${r2(answer)}` },
      ],
      explanation: `${c} of the ${m} changes move together, so r_c = ${r2(answer)}.`,
      answer,
      errors: [
        err(concurrent(c, N), `Took m as ${N}, the number of observations, instead of the ${m} changes.`, `${N} observations give ${m} deviations.`, true),
        err(t, 'Did not take the square root.', 'r_c = ±√(±(2c − m) ÷ m).'),
        err(concurrent(m - c, m), 'Counted the changes in opposite directions as c.', 'c counts the deviations whose signs agree.'),
        err(Math.sign(t) * Math.sqrt(c / m), 'Used c ÷ m inside the root instead of (2c − m) ÷ m.', 'The formula compares the agreeing changes with the disagreeing ones: 2c − m.'),
      ],
      format: R2,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const xs = rows.map((r) => num(r[1]));
    const ys = rows.map((r) => num(r[2]));
    const cx = changes(xs);
    const cy = changes(ys);
    if (cx.includes(0) || cy.includes(0)) return false;
    const m = cx.length;
    let c = 0;
    for (let i = 0; i < m; i++) if (cx[i] === cy[i]) c++;
    const t = (2 * c - m) / m;
    return showsSigned(q, Math.sign(t) * Math.sqrt(Math.abs(t)));
  },
};

// ---------------------------------------------------------------- c7: c from the coefficient

/** Clears float noise from a value that should be whole or a simple fraction. */
const clean = (v: number) => Math.round(v * 1e6) / 1e6;

/** Coefficients with one or two decimals whose squares stay short. */
const RC = [0.2, 0.4, 0.5, 0.6, 0.8, 0.25, 0.75];

/**
 * (r_c, number of observations) pairs for which c is a whole number from 0 to m and so is the
 * result of the key slip (r_c not squared), so the slip can be shown as an option.
 */
const FIND_C_CASES: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (const a of RC) {
    for (const rc of [a, -a]) {
      for (let N = 9; N <= 41; N++) {
        const m = N - 1;
        const t = Math.sign(rc) * rc * rc * m;
        const c = clean((m + t) / 2);
        const key = clean((m + rc * m) / 2);
        if (Math.abs(t - Math.round(t)) < 1e-9 && Number.isInteger(c) && c >= 0 && c <= m && Number.isInteger(key)) out.push([rc, N]);
      }
    }
  }
  return out;
})();

export const concurrentFindCTemplate: Template<McqQuestion> = {
  ...mcqMeta('concurrent-find-c', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [rc, N] = rng.pick(FIND_C_CASES);
    const m = N - 1;
    const twoCminusM = Math.round(Math.sign(rc) * rc * rc * m);
    const c = (m + twoCminusM) / 2;
    const town = rng.pick(TOWNS);
    return numericMcq(rng, {
      prompt: rich(
        `For ${N} weekly observations of the price of onions and the arrivals of onions at the market yard in ${town}, the coefficient of concurrent deviation is ${r2(rc)}. How many concurrent deviations were there?`,
      ),
      conventions: [CONCURRENT, WHOLE_ANSWER],
      hints: [`${N} observations give m = ${m} deviations.`, `Square the coefficient and keep its sign: ±(2c − m) ÷ m = ${fig(rc * rc, 4)}.`],
      working: [
        { title: 'm', text: `m = ${N} − 1 = ${m}` },
        { title: 'Square, keeping the sign', text: `(2c − m) ÷ ${m} = ${rc < 0 ? '−' : ''}${fig(rc * rc, 4)}, so 2c − ${m} = ${fig(twoCminusM)}` },
        { title: 'c', text: `2c = ${fig(m + twoCminusM)}, so c = ${c}` },
      ],
      explanation: `Squaring r_c with its sign gives (2c − m) ÷ m; with m = ${m} this gives c = ${c}.`,
      answer: c,
      errors: [
        err(clean((m + rc * m) / 2), 'Did not square the coefficient: set (2c − m) ÷ m equal to r_c itself.', 'r_c is the square root of ±(2c − m) ÷ m, so square it first.', true),
        err(clean((m - twoCminusM) / 2), 'Gave 2c − m the opposite sign to the coefficient.', `r_c is ${rc < 0 ? 'negative' : 'positive'}, so 2c − m is ${rc < 0 ? 'negative' : 'positive'}.`),
        err(clean((N + Math.sign(rc) * rc * rc * N) / 2), `Took m as ${N}, the number of observations.`, `${N} observations give ${m} deviations.`),
        err(clean((m - rc * m) / 2), 'Did not square the coefficient, and gave 2c − m the opposite sign.', 'Square r_c and keep its sign: ±(2c − m) ÷ m = r_c².'),
      ].filter((e) => Number.isInteger(e.value)),
      format: WHOLE,
      allowZero: true,
    });
  }),
  verify(q) {
    const N = Number(/For (\d+) weekly/.exec(q.prompt.text)?.[1]);
    const rc = num(/deviation is ([−-]?[\d.]+)\./.exec(q.prompt.text)?.[1]);
    const m = N - 1;
    const c = (m + Math.sign(rc) * rc * rc * m) / 2;
    const text = q.options.find((o) => o.id === q.answer)?.text ?? '';
    return Number.isInteger(Math.round(c * 1e9) / 1e9) && Number(text) === Math.round(c);
  },
};

// ---------------------------------------------------------------- c7: the number of pairs from the coefficient

/** The slips of the find-pairs question for coefficient `rc` and `c` concurrent deviations: numbers of observations. */
function pairSlips(rc: number, c: number) {
  const s = Math.sign(rc);
  return {
    /** Key: r_c not squared, so (2c − m) ÷ m = r_c. */
    noSquare: (2 * c) / (1 + rc) + 1,
    /** 2c − m given the sign opposite to r_c. */
    flipped: (2 * c) / (1 - s * rc * rc) + 1,
    /** c ÷ m taken for (2c − m) ÷ m (only when r_c is positive). */
    cOverM: s > 0 ? c / (rc * rc) + 1 : NaN,
    /** Neither squared nor the right sign. */
    noSquareFlipped: (2 * c) / (1 - rc) + 1,
  };
}

/** (r_c, number of observations) pairs for which the number of concurrent deviations c is whole. */
const FIND_PAIRS_CASES: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (const a of RC) {
    for (const rc of [a, -a]) {
      for (let N = 9; N <= 41; N++) {
        const m = N - 1;
        const t = Math.sign(rc) * rc * rc * m;
        const c = clean((m + t) / 2);
        if (Math.abs(t - Math.round(t)) < 1e-9 && Number.isInteger(c) && c >= 1 && c < m) out.push([rc, N]);
      }
    }
  }
  return out;
})();

export const concurrentFindPairsTemplate: Template<McqQuestion> = {
  ...mcqMeta('concurrent-find-pairs', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [rc, N] = rng.pick(FIND_PAIRS_CASES);
    const m = N - 1;
    const t = Math.round(Math.sign(rc) * rc * rc * m);
    const c = (m + t) / 2;
    const sl = pairSlips(rc, c);
    const sq = rc * rc;
    const scene = rng.pick(SERIES_SCENES);
    const errors = [
      err(sl.noSquare, 'Did not square the coefficient: set (2c − m) ÷ m equal to r_c itself.', 'r_c is the square root of ±(2c − m) ÷ m, so square it first.', true),
      err(sl.flipped, 'Gave 2c − m the opposite sign to the coefficient.', `r_c is ${rc < 0 ? 'negative' : 'positive'}, so 2c − m is ${rc < 0 ? 'negative' : 'positive'}.`),
      err(sl.cOverM, 'Used c ÷ m inside the root instead of (2c − m) ÷ m.', 'The formula compares the agreeing changes with the disagreeing ones: 2c − m.'),
      err(sl.noSquareFlipped, 'Did not square the coefficient, and gave 2c − m the opposite sign.', 'Square r_c and keep its sign: ±(2c − m) ÷ m = r_c².'),
    ].filter((e) => Number.isFinite(e.value));
    return numericMcq(rng, {
      prompt: rich(
        `${scene.intro(rng)} Comparing each ${scene.period.toLowerCase()} with the one before, ${c} of the changes were concurrent, and the coefficient of concurrent deviation is ${r2(rc)}. For how many ${scene.period === 'Year' ? 'years' : 'months'} were the figures recorded?`,
      ),
      conventions: [CONCURRENT, WHOLE_ANSWER],
      hints: [`Square the coefficient and keep its sign: (2c − m) ÷ m = ${rc < 0 ? '−' : ''}${fig(sq, 4)}.`, 'Solve for m, then add 1: m counts the changes, one fewer than the observations.'],
      working: [
        { title: 'Square, keeping the sign', text: `(2 × ${c} − m) ÷ m = ${rc < 0 ? '−' : ''}${fig(sq, 4)}` },
        { title: 'm', text: `${2 * c} = m × (1 ${rc < 0 ? '−' : '+'} ${fig(sq, 4)}) = ${fig(1 + Math.sign(rc) * sq, 4)}m, so m = ${m}` },
        { title: 'Observations', text: `n = m + 1 = ${N}` },
      ],
      explanation: `Squaring r_c with its sign gives (2c − m) ÷ m; with c = ${c} this gives m = ${m} changes, so the figures cover ${N} ${scene.period === 'Year' ? 'years' : 'months'}.`,
      answer: N,
      errors,
      format: WHOLE,
    });
  }),
  verify(q) {
    const c = Number(/before, (\d+) of the changes/.exec(q.prompt.text)?.[1]);
    const rc = num(/deviation is ([−-]?[\d.]+)\./.exec(q.prompt.text)?.[1]);
    const m = (2 * c) / (1 + Math.sign(rc) * rc * rc);
    const text = q.options.find((o) => o.id === q.answer)?.text ?? '';
    return Math.abs(m - Math.round(m)) < 1e-9 && Number(text) === Math.round(m) + 1;
  },
};
