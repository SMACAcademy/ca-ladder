/**
 * Q23 Poisson templates: single terms and sums of terms from a printed value of e^−m (c3), the mean
 * equal to the variance (c3), finding the mean from a ratio of two probabilities (c4) and fitting a
 * Poisson distribution to observed frequencies (c4). Each verify reads the figures back from the
 * printed question and works the answer out a different way: terms by the recurrence
 * P(r) = P(r − 1) × m ÷ r from the printed e^−m, and an unknown mean by searching for the value that
 * gives the stated ratio of probabilities.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import { mean } from '@/engine/stats';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, numericMcq, roundSafe, shows, withRetries, type McqBody } from '../shared/objective';
import {
  DEC2,
  DEC4,
  DP2,
  DP4,
  E_TABLE,
  WHOLE,
  WHOLE_COUNT,
  after,
  eTable,
  expTable,
  expsIn,
  factorial,
  fig,
  clothFirm,
  fixed,
  mcqMeta,
  num,
  poissonTerm,
  poissonUpTo,
  rowsOfFirst,
  town,
  probabilities,
} from './Q23.shared';

// ---------------------------------------------------------------- settings

interface Scene {
  /** Sentence that names the variable; `stat` is 'with mean 2.5', 'with variance 1.44' or ''. */
  intro(rng: Rng, stat: string): string;
  one: string;
  many: string;
  /** The event, given an amount such as 'exactly 2 calls' or 'no calls'. */
  event(amount: string): string;
}

const SCENES: Scene[] = [
  {
    intro: (rng, stat) => `The number of calls received at a help desk in ${town(rng)} in a five-minute spell follows a Poisson distribution${stat}.`,
    one: 'call',
    many: 'calls',
    event: (a) => `the desk receives ${a} in a five-minute spell`,
  },
  {
    intro: (_rng, stat) => `The number of typing errors on a page of a long report follows a Poisson distribution${stat}.`,
    one: 'error',
    many: 'errors',
    event: (a) => `a page chosen at random has ${a}`,
  },
  {
    intro: (rng, stat) => `The number of accidents in a week on a stretch of highway near ${town(rng)} follows a Poisson distribution${stat}.`,
    one: 'accident',
    many: 'accidents',
    event: (a) => `there are ${a} in a week`,
  },
  {
    intro: (rng, stat) => `The number of customers arriving at a ticket counter in ${town(rng)} in a minute follows a Poisson distribution${stat}.`,
    one: 'customer',
    many: 'customers',
    event: (a) => `the counter has ${a} arriving in a minute`,
  },
  {
    intro: (rng, stat) => `The number of flaws in a metre of cloth woven at ${clothFirm(rng)} follows a Poisson distribution${stat}.`,
    one: 'flaw',
    many: 'flaws',
    event: (a) => `a metre chosen at random has ${a}`,
  },
];

const amount = (s: Scene, word: string, k: number) => (k === 0 && word === '' ? `no ${s.many}` : `${word} ${k} ${k === 1 ? s.one : s.many}`);

/** Terms P(0) to P(r) by the recurrence P(k) = P(k − 1) × m ÷ k, from the printed e^−m. */
function terms(e: number, m: number, r: number): number[] {
  const out = [e];
  for (let k = 1; k <= r; k++) out.push(((out[k - 1] as number) * m) / k);
  return out;
}

const sumOf = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const q4 = (x: number) => fixed(x, 4);
const MEANS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];

/** The printed e^−m for the mean stated in the prompt. */
function printedExp(q: McqQuestion, m: number): number {
  return expsIn(q).get(m) ?? NaN;
}

// ---------------------------------------------------------------- c3: one term

export const poissonTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('poisson-single-term', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick(MEANS);
    const r = rng.int(2, 4);
    const e = expTable(m);
    const answer = poissonTerm(e, m, r);
    if (answer < 0.01 || roundSafe(answer, 4) === null) return null;
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(e * m ** r, `Left out ${r}! in the denominator.`, `P(X = r) = e^−m × m^r ÷ r!, and ${r}! = ${factorial(r)}.`, true),
      err(poissonTerm(e, m, r - 1), `Worked out the term for ${r - 1} instead of ${r}.`, `Put r = ${r} in m^r and r!.`),
      err(poissonUpTo(e, m, r), `Found the chance of at most ${r}.`, `The question asks for exactly ${r}, a single term.`),
      err(poissonTerm(e, m, r + 1), `Worked out the term for ${r + 1} instead of ${r}.`, `Put r = ${r} in m^r and r!.`),
      err(1 - poissonUpTo(e, m, r), `Found the chance of more than ${r}.`, `The question asks for exactly ${r}, a single term.`),
      err(1 - poissonUpTo(e, m, r - 1), `Found the chance of at least ${r}.`, `The question asks for exactly ${r}, a single term.`),
    ];
    const others = rng.shuffle(MEANS.filter((x) => x !== m)).slice(0, 2);
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, ` with mean ${fig(m)}`)} What is the probability that ${scene.event(amount(scene, 'exactly', r))}?`, [eTable([m, ...others])]),
      conventions: [E_TABLE, DP4],
      hints: ['P(X = r) = e^−m × m^r ÷ r!.', `Here m = ${fig(m)}, so use e^−${fig(m)} = ${q4(e)}.`],
      working: [
        { title: 'Formula', text: `P(X = ${r}) = e^−${fig(m)} × ${fig(m)}^${r} ÷ ${r}!` },
        { title: 'Figures', text: `${q4(e)} × ${fig(m ** r)} ÷ ${factorial(r)} = ${q4(answer)}` },
      ],
      explanation: `With m = ${fig(m)}, P(X = ${r}) = ${q4(e)} × ${fig(m ** r)} ÷ ${factorial(r)} = ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const m = after(q.prompt.text, 'with mean ');
    const r = num(/exactly (\d+)/.exec(q.prompt.text)?.[1]);
    return shows(q, terms(printedExp(q, m), m, r)[r] ?? NaN);
  },
};

// ---------------------------------------------------------------- c3: P(X = 0) from the variance

const SQUARES = [0.25, 0.36, 0.49, 0.64, 0.81, 1.21, 1.44, 1.69, 1.96, 2.25, 2.56];

export const poissonZeroFromVarianceTemplate: Template<McqQuestion> = {
  ...mcqMeta('poisson-zero-from-variance', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const v = rng.pick(SQUARES);
    const root = roundTo(Math.sqrt(v), 4);
    const square = roundTo(v * v, 4);
    const scene = rng.pick(SCENES);
    const e = expTable(v);
    const errors: CommonError<number>[] = [
      err(expTable(root), `Took the variance as m², so took m = √${fig(v)} = ${fig(root)}.`, 'For a Poisson distribution the variance equals the mean, so m is the variance itself.', true),
      err(expTable(square), `Squared the variance, taking m = ${fig(square)}.`, 'The mean equals the variance; nothing is squared.'),
      err(1 - e, `Gave the chance of at least one ${scene.one}.`, 'P(X = 0) = e^−m; 1 − e^−m is its complement.'),
      err(e * v, `Gave the chance of exactly one ${scene.one}.`, 'P(X = 0) = e^−m × m^0 ÷ 0! = e^−m.'),
    ];
    const ms = [v, root, ...(square <= 6 ? [square] : [])];
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, ` with variance ${fig(v)}`)} What is the probability that ${scene.event(amount(scene, '', 0))}?`, [eTable(ms)]),
      conventions: [E_TABLE, DP4],
      hints: ['For a Poisson distribution, mean = variance = m.', 'P(X = 0) = e^−m.'],
      working: [
        { title: 'Mean', text: `m = variance = ${fig(v)}` },
        { title: 'P(X = 0)', text: `e^−${fig(v)} = ${q4(e)}` },
      ],
      explanation: `The mean of a Poisson distribution equals its variance, so m = ${fig(v)} and P(X = 0) = e^−${fig(v)} = ${q4(e)}.`,
      answer: e,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const v = after(q.prompt.text, 'with variance ');
    return shows(q, printedExp(q, v));
  },
};

// ---------------------------------------------------------------- c3: at most k

export const poissonAtMostTemplate: Template<McqQuestion> = {
  ...mcqMeta('poisson-at-most', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick([0.5, 1, 1.5, 2, 2.5, 3]);
    const k = rng.pick([1, 2, 2]);
    const e = expTable(m);
    const answer = poissonUpTo(e, m, k);
    if (roundSafe(answer, 4) === null) return null;
    const scene = rng.pick(SCENES);
    const ks = Array.from({ length: k + 1 }, (_, r) => r);
    const errors: CommonError<number>[] = [
      err(poissonUpTo(e, m, k - 1), `Read “at most ${k}” as “fewer than ${k}”.`, `At most ${k} includes ${k} itself.`, true),
      err(1 - answer, `Found the chance of more than ${k}.`, 'That is the complement of the event asked for.'),
      err(poissonTerm(e, m, k), `Found the chance of exactly ${k}.`, `At most ${k} also counts the smaller numbers down to 0.`),
      ...(k === 2 ? [err(e * (1 + m + m * m), 'Left out the 2! under m².', 'The third term is e^−m × m² ÷ 2!.')] : []),
    ];
    const others = rng.shuffle(MEANS.filter((x) => x !== m)).slice(0, 2);
    const t = terms(e, m, k);
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, ` with mean ${fig(m)}`)} What is the probability that ${scene.event(amount(scene, 'at most', k))}?`, [eTable([m, ...others])]),
      conventions: [E_TABLE, DP4],
      hints: [`P(X ≤ ${k}) = ${ks.map((r) => `P(X = ${r})`).join(' + ')}.`, 'P(X = r) = e^−m × m^r ÷ r!.'],
      working: [
        ...ks.map((r) => ({ title: `P(X = ${r})`, text: `${q4(e)} × ${fig(m ** r)} ÷ ${factorial(r)} = ${fixed(t[r] as number, 6)}` })),
        { title: 'Total', text: `${ks.map((r) => fixed(t[r] as number, 6)).join(' + ')} = ${q4(answer)}` },
      ],
      explanation: `At most ${k} means 0 to ${k}, so add the ${k + 1} terms: e^−${fig(m)} × (${ks.map((r) => (r === 0 ? '1' : r === 1 ? fig(m) : `${fig(m)}^${r}/${r}!`)).join(' + ')}) = ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const m = after(q.prompt.text, 'with mean ');
    const k = num(/at most (\d+)/.exec(q.prompt.text)?.[1]);
    return shows(q, sumOf(terms(printedExp(q, m), m, k)));
  },
};

// ---------------------------------------------------------------- c4: mean from the ratio of two terms

const TIMES: [number, string][] = [
  [0.5, 'half'],
  [1, 'equal to'],
  [1.5, 'one and a half times'],
  [2, 'twice'],
  [3, 'three times'],
];

/** P(X = b) ÷ P(X = a) for a Poisson distribution with mean m, from the full formula. */
const ratioOf = (m: number, b: number, a: number) => (Math.exp(-m) * m ** b * factorial(a)) / (factorial(b) * Math.exp(-m) * m ** a);

/** The mean that makes P(X = b) ÷ P(X = a) equal c (b > a), by halving an interval. */
function solveMean(b: number, a: number, c: number): number {
  let lo = 1e-6;
  let hi = 100;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (ratioOf(mid, b, a) < c) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const poissonRatioMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('poisson-mean-from-ratio', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 3]);
    const [c, words] = rng.pick(TIMES);
    const answer = c * (a + 1);
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(c * a, `Took the ratio of the two terms as m ÷ ${a}.`, `P(X = ${a + 1}) ÷ P(X = ${a}) = m ÷ (${a} + 1): the factorials leave ${a + 1}, not ${a}.`, true),
      err(c, 'Took the ratio of the two terms as m itself.', `The factorials do not cancel completely: ${a + 1}! ÷ ${a}! = ${a + 1}.`),
      err((a + 1) / c, 'Turned the ratio upside down.', `P(X = ${a + 1}) ÷ P(X = ${a}) = m ÷ ${a + 1}, which must equal ${fig(c)}.`),
      err(c * factorial(a + 1), `Multiplied by ${a + 1}! instead of ${a + 1}.`, `${a + 1}! ÷ ${a}! = ${a + 1}.`),
    ];
    const phrase = (k: number) => `exactly ${k} ${k === 1 ? scene.one : scene.many}`;
    return numericMcq(rng, {
      prompt: rich(`${scene.intro(rng, '')} The probability of ${phrase(a + 1)} is ${words} the probability of ${phrase(a)}. Find the mean number of ${scene.many}.`),
      conventions: [DP2],
      hints: ['Write both probabilities as e^−m × m^r ÷ r! and divide one by the other.', `P(X = ${a + 1}) ÷ P(X = ${a}) = m ÷ ${a + 1}.`],
      working: [
        { title: 'Ratio', text: `[e^−m m^${a + 1} ÷ ${a + 1}!] ÷ [e^−m m^${a} ÷ ${a}!] = m ÷ ${a + 1}` },
        { title: 'Solve', text: `m ÷ ${a + 1} = ${fig(c)}, so m = ${fig(answer)}` },
      ],
      explanation: `Dividing the two terms cancels e^−m and leaves m ÷ ${a + 1} = ${fig(c)}, so the mean is ${fig(answer)}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const m = /probability of exactly (\d+) \w+ is (.+?) the probability of exactly (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const c = TIMES.find(([, w]) => w === m[2])?.[0];
    if (c === undefined) return false;
    return shows(q, solveMean(Number(m[1]), Number(m[3]), c));
  },
};

// ---------------------------------------------------------------- c4: mean from terms two apart

/** (a, mean): P(X = a + 2) = k × P(X = a) with k = m² ÷ ((a + 1)(a + 2)) a short decimal. */
const TWO_APART: [number, number][] = [
  [1, 3], [2, 6], [1, 6], [1, 1.5], [3, 2], [3, 4], [2, 3], [4, 3], [4, 6], [3, 6], [2, 1.2], [1, 2.4], [2, 4.2],
];

export const poissonTwoApartTemplate: Template<McqQuestion> = {
  ...mcqMeta('poisson-mean-two-apart', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, m] = rng.pick(TWO_APART);
    const b = a + 2;
    const span = (a + 1) * (a + 2);
    const k = roundTo((m * m) / span, 6);
    const scene = rng.pick(SCENES);
    const errors: CommonError<number>[] = [
      err(k * span, 'Stopped at m² and did not take the square root.', `m² = ${fig(k * span)}, so m = √${fig(k * span)}.`, true),
      err(Math.sqrt(k * b), `Took ${b}! ÷ ${a}! as ${b}.`, `${b}! ÷ ${a}! = ${a + 1} × ${b} = ${span}.`),
      err(Math.sqrt(2 * k), `Took ${b}! ÷ ${a}! as 2!.`, `${b}! ÷ ${a}! = ${a + 1} × ${b} = ${span}.`),
      err(Math.sqrt(span / k), 'Turned the ratio upside down.', `P(X = ${b}) ÷ P(X = ${a}) = m² ÷ ${span}, which must equal ${fig(k)}.`),
    ];
    const lead = rng.bool() ? 'For a Poisson variable X,' : `${scene.intro(rng, '')} If X is this number,`;
    return numericMcq(rng, {
      prompt: rich(`${lead} P(X = ${b}) = ${fig(k)} × P(X = ${a}). Find the mean of X.`),
      conventions: [DP2],
      hints: ['Write both probabilities as e^−m × m^r ÷ r! and divide.', `P(X = ${b}) ÷ P(X = ${a}) = m² ÷ (${a + 1} × ${b}).`],
      working: [
        { title: 'Ratio', text: `m² ÷ (${a + 1} × ${b}) = ${fig(k)}` },
        { title: 'm²', text: `${fig(k)} × ${span} = ${fig(k * span)}` },
        { title: 'm', text: `√${fig(k * span)} = ${fixed(m, 2)}` },
      ],
      explanation: `Dividing the two terms leaves m² ÷ ${span} = ${fig(k)}, so m² = ${fig(k * span)} and the mean is ${fig(m)}.`,
      answer: m,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const t = /P\(X = (\d+)\) = ([\d.]+) × P\(X = (\d+)\)/.exec(q.prompt.text);
    if (!t) return false;
    return shows(q, solveMean(Number(t[1]), Number(t[3]), Number(t[2])));
  },
};

// ---------------------------------------------------------------- c4: fitting a Poisson distribution

interface FitScene {
  head: [string, string];
  /** Lead sentence, for N observations. */
  lead(rng: Rng, n: number): string;
  /** What one observation is: 'metres', 'spells', 'days'. */
  units: string;
  one: string;
  many: string;
}

const FIT_SCENES: FitScene[] = [
  { head: ['Flaws in a metre', 'Number of metres'], lead: (rng, n) => `The flaws in each of ${n} metres of cloth woven at ${clothFirm(rng)} were counted.`, units: 'metres', one: 'flaw', many: 'flaws' },
  { head: ['Calls in a spell', 'Number of spells'], lead: (rng, n) => `A help desk in ${town(rng)} counted the calls received in each of ${n} five-minute spells.`, units: 'spells', one: 'call', many: 'calls' },
  { head: ['Accidents in a day', 'Number of days'], lead: (rng, n) => `The accidents on a stretch of highway near ${town(rng)} were counted on each of ${n} days.`, units: 'days', one: 'accident', many: 'accidents' },
  { head: ['Errors on a page', 'Number of pages'], lead: (_rng, n) => `The typing errors on each of ${n} pages of a report were counted.`, units: 'pages', one: 'error', many: 'errors' },
];

const FIT_MEANS = [0.5, 0.6, 0.8, 1, 1.2, 1.5, 2];

/** Observed frequencies for 0 to 5 with total n and mean exactly m, or null. */
function observed(rng: Rng, n: number, m: number): number[] | null {
  const f = Array.from({ length: 6 }, (_, x) => Math.max(0, Math.round((n * Math.exp(-m) * m ** x) / factorial(x)) + (x === 2 || x === 3 ? rng.int(-2, 2) : 0)));
  const target = roundTo(m * n, 6);
  const fromTwo = f.reduce((s, v, x) => (x >= 2 ? s + x * v : s), 0);
  f[1] = target - fromTwo;
  f[0] = n - f.slice(1).reduce((a, b) => a + b, 0);
  if (f.some((v) => !Number.isInteger(v) || v < 0)) return null;
  // Drop an empty top class.
  while (f.length > 4 && f[f.length - 1] === 0) f.pop();
  return f;
}

export const poissonFittingTemplate: Template<McqQuestion> = {
  ...mcqMeta('poisson-fit-expected-frequency', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([100, 200]);
    const m = rng.pick(FIT_MEANS);
    const f = observed(rng, n, m);
    if (f === null) return null;
    const data = f.flatMap((v, x) => Array.from({ length: v }, () => x));
    const fitted = mean(data);
    if (Math.abs(fitted - m) > 1e-9) return null;
    const r = rng.pick([1, 2, 3]);
    const e = expTable(m);
    const answer = n * poissonTerm(e, m, r);
    if (answer < 5 || roundSafe(answer, 0) === null) return null;
    const scene = rng.pick(FIT_SCENES);
    const errors: CommonError<number>[] = [
      err(n * e * m ** r, `Left out ${r}! in the denominator.`, `The expected frequency is N × e^−m × m^r ÷ r!, and ${r}! = ${factorial(r)}.`, true),
      err(n * poissonTerm(e, m, r - 1), `Worked out the frequency for ${r - 1} instead of ${r}.`, `Put r = ${r} in m^r and r!.`),
      err(n * poissonTerm(e, m, r + 1), `Worked out the frequency for ${r + 1} instead of ${r}.`, `Put r = ${r} in m^r and r!.`),
      err(n * poissonUpTo(e, m, r), `Added the expected frequencies for 0 to ${r}.`, `Only the class ${r} is asked for.`),
      err(f[r] ?? 0, 'Gave the observed frequency.', 'The fitted distribution gives a new, expected frequency from the mean.'),
    ];
    const others = rng.shuffle(FIT_MEANS.filter((x) => x !== m)).slice(0, 3);
    const rows = f.map((v, x) => [String(x), String(v)]);
    const sumXf = f.reduce((s, v, x) => s + x * v, 0);
    return numericMcq(rng, {
      prompt: rich(
        `${scene.lead(rng, n)} The results are in the first table. A Poisson distribution is fitted to the data. What is the expected frequency of ${r} ${r === 1 ? scene.one : scene.many} in a ${scene.units.replace(/s$/, '')}?`,
        [table(scene.head, rows), eTable([m, ...others])],
      ),
      conventions: ['Fit the Poisson distribution by taking its mean equal to the mean of the observed data.', E_TABLE, WHOLE_COUNT],
      hints: ['Find the mean of the data first: Σ fx ÷ N.', 'Expected frequency = N × e^−m × m^r ÷ r!.'],
      working: [
        { title: 'Mean', text: `Σ fx = ${sumXf}; m = ${sumXf} ÷ ${n} = ${fig(m)}` },
        { title: 'Probability', text: `P(X = ${r}) = ${q4(e)} × ${fig(m ** r)} ÷ ${factorial(r)} = ${fixed(poissonTerm(e, m, r), 6)}` },
        { title: 'Expected frequency', text: `${n} × ${fixed(poissonTerm(e, m, r), 6)} = ${fixed(answer, 2)}, about ${Math.round(answer)}` },
      ],
      explanation: `The data have mean ${fig(m)}, so the fitted distribution has P(X = ${r}) = ${fixed(poissonTerm(e, m, r), 6)} and the expected frequency is ${n} × that = ${Math.round(answer)}.`,
      answer,
      errors,
      format: WHOLE,
    });
  }),
  verify(q) {
    const rows = rowsOfFirst(q);
    const n = rows.reduce((s, r) => s + num(r[1]), 0);
    const m = rows.reduce((s, r) => s + num(r[0]) * num(r[1]), 0) / n;
    const r = num(/expected frequency of (\d+)/.exec(q.prompt.text)?.[1]);
    const e = expsIn(q).get(roundTo(m, 4)) ?? NaN;
    return shows(q, n * (terms(e, m, r)[r] ?? NaN));
  },
};
