/**
 * Q23 binomial templates: probabilities of exactly, at most and at least so many successes (c1),
 * and the mean, standard deviation and mode (c2). Each verify reads n, p and the event back from the
 * printed question and works the answer out a different way: the distribution is built up trial by
 * trial (each trial splits every running probability into a success and a failure branch), the
 * mean and variance are summed over that distribution, and the mode is found by comparing
 * neighbouring terms.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, numericMcq, roundSafe, shows, textMcq, withRetries, type McqBody } from '../shared/objective';
import { FRACTION, fractionMcq, frac, showsExactly } from './Q22.shared';
import {
  AS_FRACTION,
  DEC2,
  DEC4,
  DP2,
  DP4,
  TRIALS,
  after,
  binomialTerm,
  binomialUpTo,
  choose,
  fig,
  bulbFirm,
  fixed,
  mcqMeta,
  num,
  person,
  town,
  probabilities,
} from './Q23.shared';

// ---------------------------------------------------------------- settings

interface Scene {
  /** Sentence(s) that set the scene; they contain 'probability <p>' once and '<n> <noun>' once. */
  intro(rng: Rng, n: number, p: string): string;
  noun: string;
  /** 'exactly 2 of them are defective' style ending, given 'exactly 2'. */
  ask(amount: string): string;
  /** Plural noun phrase for the mean and SD questions: 'defective bulbs'. */
  counted: string;
}

const SCENES: Scene[] = [
  {
    intro: (rng, n, p) => `Each bulb made at ${bulbFirm(rng)} is defective with probability ${p}, independently of the others. An inspector tests ${n} bulbs.`,
    noun: 'bulbs',
    ask: (a) => `${a} of the bulbs tested are defective`,
    counted: 'defective bulbs',
  },
  {
    intro: (rng, n, p) => `${person(rng)} hits a target with probability ${p} on each shot and takes ${n} shots, each independent of the others.`,
    noun: 'shots',
    ask: (a) => `${a} of the shots hit the target`,
    counted: 'shots that hit the target',
  },
  {
    intro: (rng, n, p) => `Each seed in a packet sold in ${town(rng)} sprouts with probability ${p}, independently of the others. ${person(rng)} sows ${n} seeds.`,
    noun: 'seeds',
    ask: (a) => `${a} of the seeds sprout`,
    counted: 'seeds that sprout',
  },
  {
    intro: (rng, n, p) => `A sales agent in ${town(rng)} closes a sale on each call with probability ${p}, independently of other calls. The agent makes ${n} calls in a day.`,
    noun: 'calls',
    ask: (a) => `${a} of the calls end in a sale`,
    counted: 'calls that end in a sale',
  },
  {
    intro: (rng, n, p) => `At a shop in ${town(rng)}, each customer who walks in buys something with probability ${p}, independently of the others. One morning ${n} customers walk in.`,
    noun: 'customers',
    ask: (a) => `${a} of the customers buy something`,
    counted: 'customers who buy something',
  },
];

/** n and p back from a printed question: 'n = 8 and p = 0.3', or '8 bulbs' and 'probability 0.3'. */
function nAndP(text: string): { n: number; p: number } {
  const n = text.includes('n = ') ? after(text, 'n = ') : num(/(\d+) (?:bulbs|shots|seeds|calls|customers)\b/.exec(text)?.[1]);
  const p = text.includes('p = ') ? after(text, 'p = ') : after(text, 'probability ');
  return { n, p };
}

/** The whole binomial distribution, built trial by trial: entry k is P(X = k). */
export function byTrials(n: number, p: number): number[] {
  let d = [1];
  for (let i = 0; i < n; i++) {
    const next = new Array<number>(d.length + 1).fill(0);
    d.forEach((v, k) => {
      next[k] = (next[k] as number) + v * (1 - p);
      next[k + 1] = (next[k + 1] as number) + v * p;
    });
    d = next;
  }
  return d;
}

const times = (r: number) => `${r} time${r === 1 ? '' : 's'}`;
const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const q4 = (x: number) => fixed(x, 4);
const pow = (base: string, e: number) => (e === 1 ? base : `${base}^${e}`);
/** 'nCr × p^r × q^(n − r)' written out with figures. */
const termText = (n: number, r: number, p: number) => `${n}C${r} × ${pow(fig(p), r)} × ${pow(fig(1 - p), n - r)}`;

// ---------------------------------------------------------------- c1: exactly r successes

export const binomialExactlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-exactly', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(4, 8);
    const p = rng.pick([0.1, 0.2, 0.3, 0.4, 0.6]);
    const r = rng.int(1, n - 1);
    const answer = binomialTerm(n, p, r);
    if (answer < 0.01 || roundSafe(answer, 4) === null) return null;
    const scene = rng.pick(SCENES);
    const q = 1 - p;
    const errors: CommonError<number>[] = [
      err(binomialTerm(n, q, r), 'Raised p and q to the wrong powers, as if q were the chance of success.', `The chance of success is p = ${fig(p)}, so p carries the power r = ${r} and q = ${fig(q)} carries n − r = ${n - r}.`, true),
      err(p ** r * q ** (n - r), `Left out ${n}C${r}.`, `The ${r} successes can fall in ${n}C${r} = ${choose(n, r)} different orders; each order has the chance p^r q^(n − r).`),
      err(choose(n, r - 1) * p ** r * q ** (n - r), `Used ${n}C${r - 1} for the number of orders.`, `The number of ways to place ${r} successes among ${n} trials is ${n}C${r}.`),
      err(binomialUpTo(n, p, r), `Found the chance of at most ${r}.`, `The question asks for exactly ${r}, a single term.`),
    ];
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, n, fig(p))} What is the probability that ${scene.ask(`exactly ${r}`)}?`),
      conventions: [TRIALS, DP4],
      hints: ['P(X = r) = nCr × p^r × q^(n − r), with q = 1 − p.', `Here n = ${n}, r = ${r} and p = ${fig(p)}.`],
      working: [
        { title: 'Chance of failure', text: `q = 1 − ${fig(p)} = ${fig(q)}` },
        { title: 'Number of orders', text: `${n}C${r} = ${choose(n, r)}` },
        { title: 'Probability', text: `${termText(n, r, p)} = ${q4(answer)}` },
      ],
      explanation: `The number of successes is binomial with n = ${n} and p = ${fig(p)}, so P(X = ${r}) = ${termText(n, r, p)} = ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const r = num(/exactly (\d+)/.exec(q.prompt.text)?.[1]);
    const d = byTrials(n, p);
    return Number.isInteger(r) && shows(q, d[r] ?? NaN);
  },
};

// ---------------------------------------------------------------- c1: heads in tosses of a fair coin

export const binomialCoinsTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-fair-coin', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(4, 8);
    const r = rng.int(1, n - 1);
    const face = rng.pick(['heads', 'tails']);
    const all = 2 ** n;
    const answer = frac(choose(n, r), all);
    const errors: CommonError<Fraction>[] = [
      err(frac(1, all), `Left out ${n}C${r}: counted only one order of the ${face}.`, `${r} ${face} can fall in ${n}C${r} = ${choose(n, r)} different places among the ${n} tosses.`, true),
      err(frac(choose(n, r - 1), all), `Used ${n}C${r - 1} for the number of orders.`, `The number of ways to place ${r} ${face} among ${n} tosses is ${n}C${r}.`),
      err(frac(1, n + 1), `Treated the ${n + 1} possible numbers of ${face} as equally likely.`, `0 to ${n} ${face} are not equally likely; the ${all} sequences of tosses are.`),
      err(frac(r, n), `Took ${r} ÷ ${n} as the probability.`, 'That is the share of tosses, not a probability of the event.'),
    ];
    const text = rng.pick([
      `A fair coin is tossed ${n} times. What is the probability of getting exactly ${r} ${face}?`,
      `${person(rng)} tosses ${n} fair coins together. What is the probability that exactly ${r} of them show ${face}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Each toss is equally likely to give a head or a tail, independently of the others.', AS_FRACTION],
      hints: [`P(X = r) = nCr × (1/2)^r × (1/2)^(n − r) = nCr ÷ 2^n.`],
      working: [
        { title: 'Number of orders', text: `${n}C${r} = ${choose(n, r)}` },
        { title: 'Probability', text: `${choose(n, r)} × (1/2)^${n} = ${choose(n, r)}/${all} = ${answer.toString()}` },
      ],
      explanation: `With p = q = 1/2 every sequence of ${n} tosses has chance 1/${all}, and ${choose(n, r)} of them have exactly ${r} ${face}: ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const n = num(/(\d+) (?:times|fair coins)/.exec(q.prompt.text)?.[1]);
    const r = num(/exactly (\d+)/.exec(q.prompt.text)?.[1]);
    if (!(n >= 1 && n <= 12)) return false;
    let hits = 0;
    for (let mask = 0; mask < 2 ** n; mask++) {
      let ones = 0;
      for (let b = mask; b > 0; b >>= 1) ones += b & 1;
      if (ones === r) hits += 1;
    }
    return showsExactly(q, FRACTION, frac(hits, 2 ** n));
  },
};

// ---------------------------------------------------------------- c1: at least one

export const binomialAtLeastOneTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-at-least-one', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 10);
    const p = rng.pick([0.05, 0.1, 0.15, 0.2, 0.25, 0.3]);
    const q = 1 - p;
    const answer = 1 - q ** n;
    if (roundSafe(answer, 4) === null) return null;
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(1 - p ** n, 'Took p in place of q: worked out 1 − p^n.', `“None” means every trial fails, with chance q^n = ${fig(q)}^${n}; p^n is the chance that every trial succeeds.`, true),
      err(q ** n, 'Gave the chance of none.', 'Take it away from 1 to get at least one.'),
      err(n * p * q ** (n - 1), 'Found the chance of exactly one.', 'At least one also counts two, three or more successes.'),
      ...(n * p < 1 ? [err(n * p, `Multiplied p by n, as if the ${n} chances simply added.`, 'The successes can happen together, so adding counts those cases more than once.')] : []),
    ];
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, n, fig(p))} What is the probability that ${scene.ask('at least 1')}?`),
      conventions: [TRIALS, DP4],
      hints: ['P(X ≥ 1) = 1 − P(X = 0).', 'P(X = 0) = q^n.'],
      working: [
        { title: 'None', text: `P(X = 0) = ${fig(q)}^${n} = ${q4(q ** n)}` },
        { title: 'At least one', text: `1 − ${q4(q ** n)} = ${q4(answer)}` },
      ],
      explanation: `Only the case of no successes is left out, so P(X ≥ 1) = 1 − ${fig(q)}^${n} = ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const d = byTrials(n, p);
    return shows(q, sumOf(d.slice(1)));
  },
};

// ---------------------------------------------------------------- c1: at most k

export const binomialAtMostTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-at-most', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(4, 10);
    const k = rng.pick([1, 2]);
    const p = rng.pick([0.1, 0.2, 0.25, 0.3, 0.4]);
    const answer = binomialUpTo(n, p, k);
    if (roundSafe(answer, 4) === null) return null;
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(binomialUpTo(n, p, k - 1), `Read “at most ${k}” as “fewer than ${k}”.`, `At most ${k} includes ${k} itself: add the terms for 0 to ${k}.`, true),
      err(1 - answer, `Found the chance of more than ${k}.`, `That is the complement of the event asked for.`),
      err(binomialTerm(n, p, k), `Found the chance of exactly ${k}.`, `At most ${k} also counts the smaller numbers down to 0.`),
      err(binomialUpTo(n, 1 - p, k), 'Swapped p and q in every term.', `p = ${fig(p)} is the chance of success and carries the power r.`),
    ];
    const terms = Array.from({ length: k + 1 }, (_, r) => r);
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, n, fig(p))} What is the probability that ${scene.ask(`at most ${k}`)}?`),
      conventions: [TRIALS, DP4],
      hints: [`P(X ≤ ${k}) = ${terms.map((r) => `P(X = ${r})`).join(' + ')}.`, 'Each term is nCr × p^r × q^(n − r).'],
      working: [
        ...terms.map((r) => ({ title: `P(X = ${r})`, text: `${termText(n, r, p)} = ${fixed(binomialTerm(n, p, r), 6)}` })),
        { title: 'Total', text: `${terms.map((r) => fixed(binomialTerm(n, p, r), 6)).join(' + ')} = ${q4(answer)}` },
      ],
      explanation: `At most ${k} means 0 to ${k} successes, so add those ${k + 1} terms: ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const k = num(/at most (\d+)/.exec(q.prompt.text)?.[1]);
    return shows(q, sumOf(byTrials(n, p).slice(0, k + 1)));
  },
};

// ---------------------------------------------------------------- c1: at least k

export const binomialAtLeastKTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-at-least-k', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 10);
    const k = rng.pick([2, 3]);
    const p = rng.pick([0.1, 0.2, 0.3, 0.4]);
    const below = binomialUpTo(n, p, k - 1);
    const answer = 1 - below;
    if (roundSafe(answer, 4) === null) return null;
    const scene = rng.pick(SCENES);
    const lower = Array.from({ length: k }, (_, r) => r);
    const errors: CommonError<number>[] = [
      err(1 - binomialUpTo(n, p, k - 2), `Took away only the terms up to ${k - 2}: that is at least ${k - 1}.`, `At least ${k} leaves out every number below ${k}: take away P(0) to P(${k - 1}).`, true),
      err(1 - binomialUpTo(n, p, k), `Also took away P(X = ${k}): that is more than ${k}.`, `${k} itself is included in “at least ${k}”.`),
      err(binomialTerm(n, p, k), `Found the chance of exactly ${k}.`, `At least ${k} counts ${k}, ${k + 1} and every number up to ${n}.`),
      err(1 - binomialUpTo(n, 1 - p, k - 1), 'Swapped p and q in every term.', `p = ${fig(p)} is the chance of success and carries the power r.`),
    ];
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, n, fig(p))} What is the probability that ${scene.ask(`at least ${k}`)}?`),
      conventions: [TRIALS, DP4],
      hints: [`P(X ≥ ${k}) = 1 − [${lower.map((r) => `P(X = ${r})`).join(' + ')}].`, 'Each term is nCr × p^r × q^(n − r).'],
      working: [
        ...lower.map((r) => ({ title: `P(X = ${r})`, text: `${termText(n, r, p)} = ${fixed(binomialTerm(n, p, r), 6)}` })),
        { title: 'At least', text: `1 − ${fixed(below, 6)} = ${q4(answer)}` },
      ],
      explanation: `It is quicker to take the ${k} small cases away from 1: P(X ≥ ${k}) = 1 − ${fixed(below, 6)} = ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const k = num(/at least (\d+)/.exec(q.prompt.text)?.[1]);
    return shows(q, sumOf(byTrials(n, p).slice(k)));
  },
};

// ---------------------------------------------------------------- c1: throws of a die

const DIE_EVENTS: { text: string; faces: number[] }[] = [
  { text: 'a six', faces: [6] },
  { text: 'a number greater than 4', faces: [5, 6] },
  { text: 'a multiple of 3', faces: [3, 6] },
  { text: 'a number less than 3', faces: [1, 2] },
  { text: 'a number greater than 2', faces: [3, 4, 5, 6] },
  { text: 'a one', faces: [1] },
];

export const binomialDiceTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-die-throws', 'c1', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 6);
    const r = rng.int(1, n - 1);
    if (2 * r === n) return null;
    const event = rng.pick(DIE_EVENTS);
    const a = event.faces.length;
    const b = 6 - a;
    const all = 6 ** n;
    const answer = frac(choose(n, r) * a ** r * b ** (n - r), all);
    const p = frac(a, 6);
    const q = frac(b, 6);
    const errors: CommonError<Fraction>[] = [
      err(frac(choose(n, r) * b ** r * a ** (n - r), all), 'Gave the chance of success to the failures: used q^r × p^(n − r).', `p = ${p.toString()} is the chance of ${event.text} on one throw and carries the power r = ${r}.`, true),
      err(frac(a ** r * b ** (n - r), all), `Left out ${n}C${r}.`, r === 1 ? `The single success can fall on any of the ${n} throws.` : `The ${r} successes can fall in ${choose(n, r)} different orders.`),
      err(frac(choose(n, r - 1) * a ** r * b ** (n - r), all), `Used ${n}C${r - 1} for the number of orders.`, `The number of ways to place ${r} successes among ${n} throws is ${n}C${r}.`),
      err(frac(choose(n, r) * a ** r, 6 ** r), `Left out the factor q^${n - r} for the throws that fail.`, `The other ${n - r} throws must not give ${event.text}.`),
    ];
    const who = person(rng);
    const text = rng.pick([
      `A fair die is thrown ${n} times. What is the probability of getting ${event.text} exactly ${times(r)}?`,
      `${who} throws a fair die ${n} times. Find the probability that ${event.text} turns up exactly ${times(r)}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['The die is a fair six-sided die, and the throws are independent.', AS_FRACTION],
      hints: [`On one throw, p = P(${event.text}) = ${p.toString()}.`, 'P(X = r) = nCr × p^r × q^(n − r).'],
      working: [
        { title: 'One throw', text: `p = ${p.toString() === `${a}/6` ? '' : `${a}/6 = `}${p.toString()}; q = ${q.toString()}` },
        { title: 'Probability', text: `${n}C${r} × (${p.toString()})^${r} × (${q.toString()})^${n - r} = ${choose(n, r)} × ${a ** r * b ** (n - r)}/${all} = ${answer.toString()}` },
      ],
      explanation: `The number of throws giving ${event.text} is binomial with n = ${n} and p = ${p.toString()}, so P(X = ${r}) = ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const text = q.prompt.text;
    const n = num(/(\d+) times/.exec(text)?.[1]);
    const r = num(/exactly (\d+) times?\b/.exec(text)?.[1]);
    const event = DIE_EVENTS.find((e) => text.includes(`${e.text} exactly`) || text.includes(`${e.text} turns up`));
    if (!event || !(n >= 1 && n <= 8)) return false;
    // Count the sequences of throws face by face.
    let ways = [1];
    for (let i = 0; i < n; i++) {
      const next = new Array<number>(ways.length + 1).fill(0);
      ways.forEach((w, k) => {
        for (let face = 1; face <= 6; face++) {
          const hit = event.faces.includes(face) ? 1 : 0;
          next[k + hit] = (next[k + hit] as number) + w;
        }
      });
      ways = next;
    }
    return showsExactly(q, FRACTION, frac(ways[r] ?? 0, 6 ** n));
  },
};

// ---------------------------------------------------------------- c2: mean and standard deviation

const BIG_N = [20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200];
const MEAN_P = [0.1, 0.2, 0.25, 0.3, 0.4, 0.6, 0.75, 0.8];

export const binomialMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-mean', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick(BIG_N);
    const p = rng.pick(MEAN_P);
    const q = 1 - p;
    const scene = rng.pick(SCENES);
    const answer = n * p;
    const errors: CommonError<number>[] = [
      err(n * p * q, 'Gave npq, which is the variance, as the mean.', 'The mean of a binomial distribution is np; npq is its variance.', true),
      err(n * q, 'Used q in place of p.', `q = ${fig(q)} is the chance of failure; the mean counts successes.`),
      err(Math.sqrt(n * p * q), 'Gave the standard deviation √(npq).', 'The mean is np.'),
      err(n * p * p, 'Multiplied by p twice.', 'The mean is n × p, with p once.'),
    ];
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, n, fig(p))} Find the mean number of ${scene.counted}.`),
      conventions: [TRIALS, DP2],
      hints: ['For a binomial distribution, mean = np.'],
      working: [{ title: 'Mean', text: `np = ${n} × ${fig(p)} = ${fig(answer)}` }],
      explanation: `The number of ${scene.counted} is binomial with n = ${n} and p = ${fig(p)}; its mean is np = ${fig(answer)}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const d = byTrials(n, p);
    return shows(q, sumOf(d.map((v, k) => v * k)));
  },
};

export const binomialSdTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-standard-deviation', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick(BIG_N);
    const p = rng.pick(MEAN_P);
    const q = 1 - p;
    const variance = n * p * q;
    const answer = Math.sqrt(variance);
    if (roundSafe(answer, 2) === null) return null;
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(variance, 'Gave the variance npq without taking its square root.', 'The standard deviation is √(npq).', true),
      err(Math.sqrt(n * p), 'Left q out from under the root.', 'The variance is npq, so the standard deviation is √(npq).'),
      err(n * p, 'Gave the mean np.', 'The standard deviation is √(npq).'),
      err(Math.sqrt(n * q), 'Took √(nq), leaving out p.', 'The variance is n × p × q.'),
      err(Math.sqrt(p * q), 'Left n out: took √(pq).', 'The variance of the count over n trials is n × p × q.'),
      err(q * Math.sqrt(n * p), 'Took q outside the square root.', 'All three factors n, p and q go under the root: √(npq).'),
    ];
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, n, fig(p))} Find the standard deviation of the number of ${scene.counted}.`),
      conventions: [TRIALS, DP2],
      hints: ['For a binomial distribution, variance = npq.', 'The standard deviation is the square root of the variance.'],
      working: [
        { title: 'Variance', text: `npq = ${n} × ${fig(p)} × ${fig(q)} = ${fig(variance)}` },
        { title: 'Standard deviation', text: `√${fig(variance)} = ${fixed(answer, 2)}` },
      ],
      explanation: `The variance is npq = ${fig(variance)}, so the standard deviation is √${fig(variance)} = ${fixed(answer, 2)}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const d = byTrials(n, p);
    const m = sumOf(d.map((v, k) => v * k));
    return shows(q, Math.sqrt(sumOf(d.map((v, k) => v * (k - m) ** 2))));
  },
};

// ---------------------------------------------------------------- c2: p from the mean and SD

/** (n, p) pairs whose variance npq is a perfect square, so the SD prints exactly. */
const SQUARE_PAIRS: [number, number][] = [
  [25, 0.2], [100, 0.1], [400, 0.1], [150, 0.4], [12, 0.75], [25, 0.8], [100, 0.8], [48, 0.75], [81, 0.1],
  [225, 0.2], [400, 0.2], [192, 0.25], [600, 0.4], [150, 0.6], [100, 0.9],
];

export const binomialPFromMeanSdTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-p-from-mean-sd', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [n, p] = rng.pick(SQUARE_PAIRS);
    const mean = roundTo(n * p, 4);
    const sd = roundTo(Math.sqrt(n * p * (1 - p)), 4);
    const answer = 1 - (sd * sd) / mean;
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(1 - sd / mean, 'Used the standard deviation where the variance belongs: took q = SD ÷ mean.', 'npq ÷ np = q needs the variance npq, the square of the SD.', true),
      err((sd * sd) / mean, 'Gave q, not p.', 'Variance ÷ mean = q, the chance of failure; p = 1 − q.'),
      err(sd / mean, 'Took SD ÷ mean as p.', 'Variance ÷ mean gives q, and the variance is the square of the SD.'),
    ];
    const text = `The number of ${scene.counted} follows a binomial distribution with mean ${fig(mean)} and standard deviation ${fig(sd)}. Find p, the probability of success in a single trial.`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [DP2],
      hints: ['Mean = np and variance = npq, so variance ÷ mean = q.', 'Square the standard deviation to get the variance.'],
      working: [
        { title: 'Variance', text: `${fig(sd)}² = ${fig(sd * sd)}` },
        { title: 'q', text: `npq ÷ np = ${fig(sd * sd)} ÷ ${fig(mean)} = ${fixed((sd * sd) / mean, 2)}` },
        { title: 'p', text: `1 − ${fixed((sd * sd) / mean, 2)} = ${fixed(answer, 2)}` },
      ],
      explanation: `Dividing the variance by the mean leaves q = ${fixed((sd * sd) / mean, 2)}, so p = ${fixed(answer, 2)} (and n = ${fig(mean)} ÷ ${fixed(answer, 2)} = ${n}).`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const mean = after(q.prompt.text, 'mean ');
    const sd = after(q.prompt.text, 'standard deviation ');
    // Search the whole numbers n for one whose p = mean ÷ n gives the printed SD.
    for (let n = 2; n <= 2000; n++) {
      const p = mean / n;
      if (p >= 1) continue;
      if (Math.abs(Math.sqrt(n * p * (1 - p)) - sd) < 1e-9) return shows(q, p);
    }
    return false;
  },
};

// ---------------------------------------------------------------- c2: mode

/** The modes of B(n, p) found by comparing each term with the next: exact, from p = a/b. */
function modesOf(n: number, p: number): number[] {
  const b = 100;
  const a = Math.round(p * b);
  // P(k) / P(k − 1) = (n − k + 1)a ÷ (k(b − a)); compare the two whole numbers.
  const rises = (k: number) => (n - k + 1) * a - k * (b - a);
  const out: number[] = [];
  for (let k = 0; k <= n; k++) {
    const fromBelow = k === 0 || rises(k) >= 0;
    const toAbove = k === n || rises(k + 1) <= 0;
    if (fromBelow && toAbove) out.push(k);
  }
  return out;
}

export const binomialModeTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-mode', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 30);
    const p = rng.pick([0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]);
    const t = roundTo((n + 1) * p, 6);
    const whole = Math.floor(t);
    if (t - whole < 0.5) return null;
    const scene = rng.pick(SCENES);
    const errors: CommonError<string>[] = [
      err(String(whole + 1), 'Rounded (n + 1)p to the nearest whole number.', `The mode is the whole part of (n + 1)p = ${fig(t)}, so it is ${whole}; it is not rounded up.`, true),
      err(String(whole - 1), 'Used the two-mode rule (n + 1)p − 1 although (n + 1)p is not a whole number.', 'The two modes (n + 1)p − 1 and (n + 1)p occur only when (n + 1)p is a whole number.'),
      err(String(Math.floor(roundTo((n + 1) * (1 - p), 6))), 'Worked with q in place of p.', `The mode counts successes, so use p = ${fig(p)}.`),
      err(String(Math.round(n * p)), 'Took the mean np, rounded, as the mode.', 'The mode is the whole part of (n + 1)p, which can differ from the rounded mean.'),
    ];
    const text = rng.bool()
      ? `A random variable X follows a binomial distribution with n = ${n} and p = ${fig(p)}. Find the mode of X.`
      : `${scene.intro(rng, n, fig(p))} What is the most likely number of ${scene.counted}?`;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Work out (n + 1)p.', 'When (n + 1)p is not a whole number, the mode is its whole part.'],
      working: [
        { title: '(n + 1)p', text: `(${n} + 1) × ${fig(p)} = ${fig(t)}` },
        { title: 'Mode', text: `The whole part of ${fig(t)} is ${whole}.` },
      ],
      explanation: `(n + 1)p = ${fig(t)} is not a whole number, so the distribution has a single mode, its whole part: ${whole}.`,
      correct: String(whole),
      errors,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const modes = modesOf(n, p);
    return modes.length === 1 && answerText(q) === String(modes[0]);
  },
};

export const binomialBimodalTemplate: Template<McqQuestion> = {
  ...mcqMeta('binomial-two-modes', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.pick([0.2, 0.25, 0.4, 0.6, 0.75, 0.8]);
    const n = rng.int(7, 29);
    const t = roundTo((n + 1) * p, 6);
    if (!Number.isInteger(t) || t < 2 || t >= n) return null;
    const scene = rng.pick(SCENES);
    const pair = (a: number, b: number) => `${a} and ${b}`;
    const errors: CommonError<string>[] = [
      err(String(t), 'Gave only (n + 1)p and missed the second mode.', `(n + 1)p = ${t} is a whole number, so ${t - 1} and ${t} are equally likely.`, true),
      err(String(t - 1), 'Gave only (n + 1)p − 1 and missed the other mode.', `P(X = ${t - 1}) and P(X = ${t}) are equal; both are modes.`),
      err(pair(t, t + 1), 'Took (n + 1)p and the value above it.', 'The second mode is one below (n + 1)p.'),
      err(pair(t - 2, t - 1), 'Took the two values below (n + 1)p.', `(n + 1)p = ${t} is itself a mode.`),
    ];
    const text = rng.bool()
      ? `A random variable X follows a binomial distribution with n = ${n} and p = ${fig(p)}. Find the mode of X.`
      : `${scene.intro(rng, n, fig(p))} What is the most likely number of ${scene.counted}?`;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: ['Work out (n + 1)p.', 'When (n + 1)p is a whole number, the distribution has two modes.'],
      working: [
        { title: '(n + 1)p', text: `(${n} + 1) × ${fig(p)} = ${t}, a whole number` },
        { title: 'Modes', text: `(n + 1)p − 1 = ${t - 1} and (n + 1)p = ${t}` },
      ],
      explanation: `Because (n + 1)p = ${t} is a whole number, P(X = ${t - 1}) = P(X = ${t}) and both are modes: ${pair(t - 1, t)}.`,
      correct: pair(t - 1, t),
      errors,
    });
  }),
  verify(q) {
    const { n, p } = nAndP(q.prompt.text);
    const modes = modesOf(n, p);
    return modes.length === 2 && answerText(q) === `${modes[0]} and ${modes[1]}`;
  },
};
