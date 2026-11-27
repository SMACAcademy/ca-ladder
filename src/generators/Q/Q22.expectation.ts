/**
 * Q22 expectation and variance of a discrete random variable (c7): the mean from a table, the
 * variance from a table, the expected gain of a game, a table with an unknown constant, and the
 * effect of a linear change Y = aX + b. Each verify recomputes by a different route: an assumed
 * mean, the deviations from the mean, the six faces one by one, or a two-point distribution.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  FAIR_DIE,
  GAIN,
  ZERO,
  cellValue,
  err,
  frac,
  fractionMcq,
  mcqMeta,
  person,
  plain,
  rupees,
  showsExactly,
  sum,
  withRetries,
  type McqBody,
  type Show,
} from './Q22.shared';

const TWO = plain(2);

/** Whole numbers with a true minus sign, as the prompts print them: '25', '−55'. */
const WHOLE: Show = {
  text: (f) => plain(0).text(f)?.replace(/^-/, '−') ?? null,
  parse: (s) => plain(0).parse(s.replace(/^−/, '-')),
};

/** What X counts, written to follow 'X, the number of'. */
const THINGS: ((n: string) => string)[] = [
  (n) => `cars sold in a day at ${n}’s showroom`,
  (n) => `defective bulbs in a box from ${n}’s factory`,
  (n) => `calls received in a minute at ${n}’s help desk`,
  (n) => `rooms booked in a night at ${n}’s guest house`,
  (n) => `orders delivered late in a day by ${n}’s courier office`,
];

/** k distinct whole numbers from `lo` to `hi`, in increasing order. */
function values(rng: Parameters<typeof person>[0], k: number, lo: number, hi: number): number[] {
  const pool = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  return rng.shuffle(pool).slice(0, k).sort((a, b) => a - b);
}

/** k positive multiples of `step` (in hundredths) adding to 100. */
function weights(rng: Parameters<typeof person>[0], k: number, step: number): number[] | null {
  const out: number[] = [];
  let left = 100;
  for (let i = 0; i < k - 1; i++) {
    const max = left - step * (k - 1 - i);
    if (max < step) return null;
    const w = rng.step(step, Math.min(max, 50), step);
    out.push(w);
    left -= w;
  }
  if (left < step || left > 60) return null;
  out.push(left);
  return out;
}

const dec2 = (h: number) => (h / 100).toFixed(2);
const show2 = (f: Fraction) => TWO.text(f) ?? '';

/** Values and probabilities read back from a two-column table; probabilities as exact fractions. */
function readDistribution(q: McqQuestion): { x: number[]; p: Fraction[] } | null {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  const x = rows.map((r) => Number(r[0]));
  const p = rows.map((r) => cellValue(r[1]));
  if (x.some((v) => !Number.isFinite(v)) || p.some((v) => v === null)) return null;
  return { x, p: p as Fraction[] };
}

// ---------------------------------------------------------------- mean from a table

export const expectationTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('expectation-from-table', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const name = person(rng);
    const thing = rng.pick(THINGS);
    const k = rng.pick([4, 5]);
    const x = values(rng, k, 0, 9);
    const w = weights(rng, k, 5);
    if (!w) return null;
    const p = w.map((h) => frac(h, 100));
    const mean = sum(x.map((v, i) => (p[i] as Fraction).mul(frac(v, 1))));
    const mode = x[w.indexOf(Math.max(...w))] as number;
    if (w.filter((h) => h === Math.max(...w)).length > 1) return null;
    const errors: CommonError<Fraction>[] = [
      err(frac(x.reduce((a, b) => a + b, 0), k), 'Averaged the values and ignored the probabilities.', 'Each value must be weighted by its probability: E(X) = Σ x × P(x).', true),
      err(sum(x.map((v, i) => (p[i] as Fraction).mul(frac(v * v, 1)))), 'Squared the values: found E(X²).', 'E(X) uses the values themselves.'),
      err(mean.div(frac(k, 1)), `Divided Σ x × P(x) by the ${k} values.`, 'The probabilities already add to 1, so nothing more is divided.'),
      err(frac(mode, 1), 'Gave the most likely value.', 'The expected value is a probability-weighted average, not the value with the largest probability.'),
    ];
    const text = rng.pick([
      `X, the number of ${thing(name)}, has the probability distribution below. Find the expected value E(X).`,
      `The table gives the probability distribution of X, the number of ${thing(name)}. What is the mean of X?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text, [table(['x', 'P(X = x)'], x.map((v, i) => [String(v), dec2(w[i] as number)]))]),
      conventions: ['The probabilities in the table add to 1.', 'Give the answer to two decimal places.'],
      hints: ['E(X) = Σ x × P(X = x).', 'Multiply each value by its probability and add.'],
      working: [
        { title: 'Products', text: x.map((v, i) => `${v} × ${dec2(w[i] as number)}`).join(' + ') },
        { title: 'E(X)', text: show2(mean) },
      ],
      explanation: `The expected value weights each value by its probability: E(X) = ${show2(mean)}.`,
      answer: mean,
      errors,
      show: TWO,
      probability: false,
    });
  }),
  verify(q) {
    const d = readDistribution(q);
    if (!d) return false;
    // Assumed mean: take the middle value as A and add the probability-weighted deviations from it.
    const A = d.x[Math.floor(d.x.length / 2)] ?? 0;
    const mean = frac(A, 1).add(sum(d.x.map((v, i) => (d.p[i] as Fraction).mul(frac(v - A, 1)))));
    return showsExactly(q, TWO, mean);
  },
};

// ---------------------------------------------------------------- variance from a table

export const varianceTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('variance-from-table', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const name = person(rng);
    const thing = rng.pick(THINGS);
    const k = rng.pick([3, 4]);
    const x = values(rng, k, 1, 7);
    const w = weights(rng, k, 10);
    if (!w) return null;
    const p = w.map((h) => frac(h, 100));
    const xs = x.map((v) => frac(v, 1));
    const mean = sum(xs.map((v, i) => v.mul(p[i] as Fraction)));
    const ex2 = sum(xs.map((v, i) => v.mul(v).mul(p[i] as Fraction)));
    const variance = ex2.sub(mean.mul(mean));
    const md = sum(xs.map((v, i) => {
      const dev = v.sub(mean);
      return (dev.numerator < 0 ? ZERO.sub(dev) : dev).mul(p[i] as Fraction);
    }));
    const errors: CommonError<Fraction>[] = [
      err(ex2.sub(mean), 'Took away E(X) instead of [E(X)]².', 'V(X) = E(X²) − [E(X)]²: the mean is squared before it is taken away.', true),
      err(ex2, 'Gave E(X²).', 'The square of the mean must be taken away.'),
      err(mean.mul(mean), 'Gave the square of the mean.', 'That is the part taken away from E(X²).'),
      err(md, 'Found the mean deviation about the mean.', 'The variance averages the squared deviations, not their sizes.'),
    ];
    const text = rng.pick([
      `X, the number of ${thing(name)}, has the distribution below. Find the variance of X.`,
      `${name} records the probability distribution of X below. What is V(X)?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text, [table(['x', 'P(X = x)'], x.map((v, i) => [String(v), dec2(w[i] as number)]))]),
      conventions: ['The probabilities in the table add to 1.', 'Give the answer to two decimal places.'],
      hints: ['V(X) = E(X²) − [E(X)]².', 'Find E(X) and E(X²) first.'],
      working: [
        { title: 'E(X)', text: `${x.map((v, i) => `${v} × ${dec2(w[i] as number)}`).join(' + ')} = ${show2(mean)}` },
        { title: 'E(X²)', text: `${x.map((v, i) => `${v * v} × ${dec2(w[i] as number)}`).join(' + ')} = ${show2(ex2)}` },
        { title: 'V(X)', text: `${show2(ex2)} − ${show2(mean)}² = ${show2(variance)}` },
      ],
      explanation: `V(X) = E(X²) − [E(X)]² = ${show2(ex2)} − ${show2(mean.mul(mean))} = ${show2(variance)}.`,
      answer: variance,
      errors,
      show: TWO,
      probability: false,
    });
  }),
  verify(q) {
    const d = readDistribution(q);
    if (!d) return false;
    const mean = sum(d.x.map((v, i) => (d.p[i] as Fraction).mul(frac(v, 1))));
    // Average squared deviation from the mean.
    const v = sum(d.x.map((x, i) => {
      const dev = frac(x, 1).sub(mean);
      return dev.mul(dev).mul(d.p[i] as Fraction);
    }));
    return showsExactly(q, TWO, v);
  },
};

// ---------------------------------------------------------------- expected gain of a game

/** Winning faces; never half the faces, so that a win and a loss are not equally likely. */
const WINS: { text: string; test: (f: number) => boolean; p: Fraction }[] = [
  { text: 'a six', test: (f) => f === 6, p: frac(1, 6) },
  { text: 'a four', test: (f) => f === 4, p: frac(1, 6) },
  { text: 'a 5 or a 6', test: (f) => f >= 5, p: frac(1, 3) },
  { text: 'a multiple of 3', test: (f) => f % 3 === 0, p: frac(1, 3) },
  { text: 'a number less than 3', test: (f) => f < 3, p: frac(1, 3) },
  { text: 'a number from 2 to 5', test: (f) => f >= 2 && f <= 5, p: frac(2, 3) },
  { text: 'a number greater than 1', test: (f) => f > 1, p: frac(5, 6) },
];

export const gameGainTemplate: Template<McqQuestion> = {
  ...mcqMeta('game-expected-gain', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const name = person(rng);
    const win = rng.pick(WINS);
    // Multiples of 6 keep every expectation in whole paise.
    const fee = rng.pick([6, 12, 18, 24, 30, 36, 48, 60]);
    const prize = win.p.toNumber() > 0.5 ? rng.step(fee + 6, fee * 3, 6) : rng.step(Math.max(24, fee * 2), 300, 6);
    const P = win.p;
    const Pw = P.mul(frac(prize, 1));
    const answer = Pw.sub(frac(fee, 1));
    const lose = frac(1, 1).sub(P);
    const errors: CommonError<Fraction>[] = [
      err(Pw, 'Left out the fee.', `The ${rupees(fee)} fee is paid on every play, win or lose.`, true),
      err(Pw.sub(lose.mul(frac(fee, 1))), 'Took the fee away only when the player loses.', `The fee is paid on every play, so the net result of a win is ${rupees(prize)} − ${rupees(fee)}.`),
      err(frac(prize - fee, 2).sub(frac(fee, 2)), 'Treated winning and losing as equally likely.', `The chance of winning is ${P.toString()}, not 1/2.`),
      err(P.mul(frac(prize - fee, 1)), 'Counted the fee only on a win and left out the losses.', `On a loss the player is ${rupees(fee)} down; that outcome has probability ${lose.toString()}.`),
      err(lose.mul(frac(prize, 1)).sub(frac(fee, 1)), 'Used the chance of losing as the chance of winning.', `The prize is won with probability ${P.toString()}.`),
      err(P.mul(frac(prize - fee, 1)).sub(frac(fee, 1)), 'Took the fee off the prize and then took the whole fee off again.', `Either weight the net results (${rupees(prize)} − ${rupees(fee)} on a win, −${rupees(fee)} on a loss) or take the fee off the expected prize once.`),
    ];
    const text = rng.pick([
      `At a fair, ${name} pays ${rupees(fee)} to throw a die once. If the die shows ${win.text}, ${name} receives ${rupees(prize)}; otherwise nothing. What is ${name}’s expected net gain per play?`,
      `A stall game costs ${rupees(fee)} a turn. One fair die is thrown, and a turn showing ${win.text} wins a prize of ${rupees(prize)}; any other result wins nothing. Find the expected net gain of a player per turn.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [FAIR_DIE, 'The fee is paid on every play and is not returned; a win pays only the stated prize.'],
      hints: ['Expected net gain = Σ (net result × its probability).', `A win nets ${rupees(prize)} − ${rupees(fee)}; a loss nets −${rupees(fee)}.`],
      working: [
        { title: 'Chance of winning', text: `${win.text}: ${P.toString()}` },
        { title: 'Expected net gain', text: `${P.toString()} × (${rupees(prize)} − ${rupees(fee)}) + ${lose.toString()} × (−${rupees(fee)}) = ${GAIN.text(answer) ?? ''}` },
      ],
      explanation: `Equivalently, the expected prize ${P.toString()} × ${rupees(prize)} less the fee of ${rupees(fee)}: ${GAIN.text(answer) ?? ''} per play.`,
      answer,
      errors,
      show: GAIN,
      probability: false,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const amounts = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const win = WINS.find((w) => t.includes(`shows ${w.text},`) || t.includes(`showing ${w.text} wins`));
    if (amounts.length < 2 || !win) return false;
    const [fee = 0, prize = 0] = amounts;
    // Net result face by face, averaged over the six faces.
    let total = 0;
    for (let f = 1; f <= 6; f++) total += win.test(f) ? prize - fee : -fee;
    return showsExactly(q, GAIN, frac(total, 6));
  },
};

// ---------------------------------------------------------------- unknown constant k

const PATTERNS: number[][] = [
  [1, 2, 3, 4],
  [2, 3, 1, 4],
  [1, 3, 4, 2],
  [3, 1, 2, 4],
  [1, 2, 2, 5],
  [2, 2, 3, 3],
  [1, 4, 3, 2],
  [3, 5, 8, 4],
  [2, 6, 7, 5],
  [4, 6, 9, 6],
];

const kTerm = (c: number) => (c === 1 ? 'k' : `${c}k`);

export const unknownConstantTemplate: Template<McqQuestion> = {
  ...mcqMeta('expectation-unknown-k', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const name = person(rng);
    const thing = rng.pick(THINGS);
    const c = rng.pick(PATTERNS);
    const total = c.reduce((a, b) => a + b, 0);
    const x = values(rng, 4, 0, 8);
    const weighted = x.reduce((a, v, i) => a + v * (c[i] as number), 0);
    const answer = frac(weighted, total);
    if (TWO.text(answer) === null) return null;
    const errors: CommonError<Fraction>[] = [
      err(frac(weighted, 4), 'Took k as 1/4, one over the number of values, instead of solving Σ P = 1.', `The probabilities must add to 1: ${c.map(kTerm).join(' + ')} = ${total}k = 1, so k = 1/${total}.`, true),
      err(frac(1, total), 'Stopped after finding k.', 'k only fixes the probabilities; E(X) still has to be worked out.'),
      err(frac(x.reduce((a, b) => a + b, 0), 4), 'Averaged the values and ignored the probabilities.', 'Each value must be weighted by its probability.'),
      err(frac(weighted, total + 1), `Took the total of the probabilities as ${total + 1}k.`, `Add the coefficients carefully: ${c.join(' + ')} = ${total}.`),
      err(frac(x.reduce((a, v, i) => a + v * v * (c[i] as number), 0), total), 'Squared the values: found E(X²).', 'E(X) uses the values themselves.'),
    ];
    if (c.filter((v) => v === Math.max(...c)).length === 1) {
      errors.push(err(frac(x[c.indexOf(Math.max(...c))] as number, 1), 'Gave the value with the largest probability.', 'The expected value is a probability-weighted average, not the most likely value.'));
    }
    const text = rng.pick([
      `X, the number of ${thing(name)}, takes the values below with the probabilities shown, where k is a constant. Find E(X).`,
      `${name} gives the distribution of X below, where k is a constant. What is the expected value of X?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text, [table(['x', 'P(X = x)'], x.map((v, i) => [String(v), kTerm(c[i] as number)]))]),
      conventions: ['The probabilities of all the values of X add to 1.', 'Give the answer to two decimal places.'],
      hints: ['First use Σ P = 1 to find k.', 'Then E(X) = Σ x × P(X = x).'],
      working: [
        { title: 'Find k', text: `${c.map(kTerm).join(' + ')} = ${total}k = 1, so k = 1/${total}` },
        { title: 'E(X)', text: `(${x.map((v, i) => `${v} × ${c[i]}`).join(' + ')})/${total} = ${weighted}/${total} = ${show2(answer)}` },
      ],
      explanation: `With k = 1/${total}, E(X) = ${weighted}/${total} = ${show2(answer)}.`,
      answer,
      errors,
      show: TWO,
      probability: false,
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const x = rows.map((r) => Number(r[0]));
    const coef = rows.map((r) => {
      const m = /^(\d*)k$/.exec(r[1] ?? '');
      return m ? Number(m[1] === '' ? 1 : m[1]) : NaN;
    });
    if (x.length === 0 || [...x, ...coef].some((v) => !Number.isFinite(v))) return false;
    // Search for the k that makes the probabilities add to 1, then weight the values.
    let k: Fraction | null = null;
    for (let d = 1; d <= 200 && k === null; d++) if (coef.reduce((a, b) => a + b, 0) === d) k = frac(1, d);
    if (k === null) return false;
    const kk = k;
    return showsExactly(q, TWO, sum(x.map((v, i) => kk.mul(frac(v * (coef[i] as number), 1)))));
  },
};

// ---------------------------------------------------------------- linear change Y = aX + b

type LinAsk = 'variance' | 'sd' | 'mean';

/** A whole number with a true minus sign: −3. */
const signed = (x: number) => (x < 0 ? `−${-x}` : String(x));

const yText = (a: number, b: number) => `Y = ${a === 1 ? '' : a === -1 ? '−' : a < 0 ? `−${-a}` : a}X ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;

export const linearChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('linear-change-mean-variance', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const name = person(rng);
    const ask = rng.pick<LinAsk>(['variance', 'sd', 'mean']);
    const mu = rng.int(4, 30);
    const sd = rng.int(2, 6);
    const v = sd * sd;
    const a = ask === 'variance' ? rng.pick([2, 3, 4, 5]) : rng.pick([2, 3, 4, 5, -2, -3]);
    const b = rng.pick([-20, -15, -10, -8, -5, -3, 3, 5, 7, 10, 12, 15]);
    const n = (x: number) => frac(x, 1);
    let answer: Fraction;
    let errors: CommonError<Fraction>[];
    let line: string;
    if (ask === 'variance') {
      answer = n(a * a * v);
      line = `V(Y) = a² × V(X) = ${a}² × ${v} = ${a * a * v}`;
      errors = [
        err(n(a * v), `Multiplied the variance by ${a}, not by ${a}².`, 'Variance is in squared units, so a scale factor a multiplies it by a².', true),
        err(n(a * a * v + b), `Added the constant ${signed(b)} to the variance.`, 'Adding a constant shifts every value equally and leaves the spread unchanged.'),
        err(n(a * v + b), `Multiplied by ${a} and added ${signed(b)}, as for the mean.`, 'The variance ignores the constant and is multiplied by a².'),
        err(n(v), 'Left the variance unchanged.', `Multiplying X by ${a} stretches the spread.`),
      ];
    } else if (ask === 'sd') {
      const abs = Math.abs(a);
      answer = n(abs * sd);
      line = `SD(Y) = |a| × SD(X) = ${abs} × √${v} = ${abs} × ${sd} = ${abs * sd}`;
      errors = [
        err(n(a * a * sd), `Multiplied the standard deviation by ${a}².`, 'The standard deviation is multiplied by |a|; only the variance is multiplied by a².', true),
        err(n(abs * sd + b), `Added the constant ${signed(b)}.`, 'A constant shift leaves the spread unchanged.'),
        err(n(a * a * v), 'Gave the variance of Y.', 'The standard deviation is the square root of the variance.'),
        err(n(abs * v), `Multiplied the variance, ${v}, by ${abs} and did not take its square root.`, `SD(X) = √${v} = ${sd}.`),
      ];
    } else {
      answer = n(a * mu + b);
      line = `E(Y) = a × E(X) + b = ${signed(a)} × ${mu} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${signed(a * mu + b)}`;
      errors = [
        err(n(a * mu), `Left out the constant ${signed(b)}.`, 'The constant shifts the mean: E(aX + b) = aE(X) + b.', true),
        err(n(a * (mu + b)), `Added ${signed(b)} before multiplying by ${signed(a)}.`, `Only X is multiplied by ${signed(a)}.`),
        err(n(mu + b), `Did not multiply by ${signed(a)}.`, `Every value of X is multiplied by ${signed(a)}, so the mean is too.`),
        err(n(a * mu - b), 'Changed the sign of the constant.', `${yText(a, b)}: the constant is ${signed(b)}.`),
      ];
    }
    const want = ask === 'variance' ? 'the variance of Y' : ask === 'sd' ? 'the standard deviation of Y' : 'the mean of Y';
    const text = rng.pick([
      `A random variable X has mean ${mu} and variance ${v}. ${name} defines ${yText(a, b)}. Find ${want}.`,
      `For a random variable X, E(X) = ${mu} and V(X) = ${v}. If ${yText(a, b)}, what is ${want}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['The standard deviation is the positive square root of the variance.'],
      hints: ['E(aX + b) = aE(X) + b.', 'V(aX + b) = a²V(X); SD(aX + b) = |a| × SD(X).'],
      working: [{ title: 'Rule', text: line }],
      explanation: ask === 'mean' ? `The mean moves with every value: ${line}.` : `The constant does not change the spread: ${line}.`,
      answer,
      // A variance or standard deviation is never negative, so a slip that gives one is not offered.
      errors: ask === 'mean' ? errors : errors.filter((e) => e.value.numerator >= 0),
      show: WHOLE,
      probability: false,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /mean (\d+) and variance (\d+)|E\(X\) = (\d+) and V\(X\) = (\d+)/.exec(t);
    const y = /Y = (−?)(\d*)X ([+−]) (\d+)/.exec(t);
    if (!m || !y) return false;
    const mu = Number(m[1] ?? m[3]);
    const v = Number(m[2] ?? m[4]);
    const a = (y[1] === '−' ? -1 : 1) * (y[2] === '' ? 1 : Number(y[2]));
    const b = (y[3] === '−' ? -1 : 1) * Number(y[4]);
    const sd = Math.sqrt(v);
    // A two-point X with this mean and variance: μ − σ and μ + σ, each with probability 1/2.
    const [lo, hi] = [a * (mu - sd) + b, a * (mu + sd) + b];
    const mean = (lo + hi) / 2;
    const variance = ((lo - mean) ** 2 + (hi - mean) ** 2) / 2;
    const want = /variance of Y/.test(t) ? variance : /standard deviation of Y/.test(t) ? Math.sqrt(variance) : mean;
    if (!Number.isInteger(Math.round(want * 1e6) / 1e6)) return false;
    return showsExactly(q, WHOLE, frac(Math.round(want), 1));
  },
};
