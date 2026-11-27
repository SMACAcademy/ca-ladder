/**
 * Q22 independent events (c4): both or neither of two, the union of two independent events, at least
 * one of several solvers, at least one hit in repeated tries, telling independent from mutually
 * exclusive, and exactly one of several solvers. Each verify lays out a grid of equally likely cells
 * (one column per chance) and counts the cells, rather than multiplying the probabilities.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  AS_FRACTION,
  FRACTION,
  INDEPENDENT,
  ONE,
  ZERO,
  answerText,
  decimals,
  err,
  frac,
  fractionMcq,
  gridProbability,
  listing,
  mcqMeta,
  people,
  person,
  product,
  showsExactly,
  sum,
  textMcq,
  withRetries,
  type McqBody,
} from './Q22.shared';

const TWO_DP = decimals(2);
const not = (p: Fraction) => ONE.sub(p);

/** Chances small enough that two or three of them add to less than 1 in many draws. */
const SMALL = [frac(1, 2), frac(1, 3), frac(1, 4), frac(1, 5), frac(2, 5), frac(1, 6), frac(2, 7), frac(3, 8), frac(3, 10), frac(2, 9)];
const ANY = [...SMALL, frac(2, 3), frac(3, 4), frac(3, 5), frac(4, 5), frac(5, 6), frac(5, 8), frac(4, 7)];

/** Pick `k` chances (repeats allowed) from `pool`. */
const chances = (rng: Parameters<typeof person>[0], pool: Fraction[], k: number) => Array.from({ length: k }, () => rng.pick(pool));

const TASKS = [
  'solve a puzzle in the weekly magazine',
  'crack a tricky accounts problem',
  'finish a crossword before lunch',
  'find the bug in a spreadsheet formula',
];

/** 'Meera can solve it with probability 1/3, Arjun with probability 2/5'. */
function chanceList(names: string[], ps: Fraction[]): string {
  return listing(names.map((nm, i) => `${nm} ${i === 0 ? 'can do it with probability' : 'with probability'} ${(ps[i] as Fraction).toString()}`));
}

/** Read 'NAME can do it with probability a/b' and 'NAME with probability a/b' back from a prompt. */
function chancesIn(text: string): Fraction[] {
  return [...text.matchAll(/with probability (\d+)\/(\d+)/g)].map((m) => frac(Number(m[1]), Number(m[2])));
}

// ---------------------------------------------------------------- both or neither

export const bothOrNeitherTemplate: Template<McqQuestion> = {
  ...mcqMeta('independent-both-neither', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const names = people(rng, 2);
    const task = rng.pick(TASKS);
    const askBoth = rng.bool();
    const ps = chances(rng, askBoth ? SMALL : ANY, 2);
    const [p, q] = ps as [Fraction, Fraction];
    const both = p.mul(q);
    const neither = not(p).mul(not(q));
    const answer = askBoth ? both : neither;
    const errors: CommonError<Fraction>[] = askBoth
      ? [
          err(p.add(q), 'Added the two probabilities.', 'For both of two independent events, multiply: P(A and B) = P(A) × P(B).', true),
          err(ONE.sub(neither), 'Found the probability that at least one succeeds.', 'Both must succeed.'),
          err(neither, 'Found the probability that neither succeeds.', 'Both must succeed.'),
          err(p.mul(not(q)).add(not(p).mul(q)), 'Found the probability that exactly one succeeds.', 'Both must succeed.'),
        ]
      : [
          err(ONE.sub(both), 'Took “neither” as “not both”.', '“Not both” includes the cases in which exactly one succeeds.', true),
          err(both, 'Found the probability that both succeed.', 'Neither means both fail: multiply the chances of failing.'),
          err(ONE.sub(p).sub(q), 'Took both chances from 1 without allowing for the overlap.', 'The case in which both succeed is taken away twice; multiply the chances of failing instead.'),
          err(not(p).add(not(q)), 'Added the chances of failing.', 'Both must fail: multiply the chances of failing.'),
        ];
    const want = askBoth ? 'both of them succeed' : 'neither of them succeeds';
    const text = `${names[0]} and ${names[1]} each try to ${task}, working independently. ${chanceList(names, ps)}. What is the probability that ${want}?`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [INDEPENDENT, AS_FRACTION],
      hints: ['For independent events, P(A and B) = P(A) × P(B).', askBoth ? 'Multiply the two chances of success.' : 'The chance of failing is 1 − the chance of succeeding.'],
      working: askBoth
        ? [{ title: 'Both', text: `${p.toString()} × ${q.toString()} = ${answer.toString()}` }]
        : [
            { title: 'Chances of failing', text: `1 − ${p.toString()} = ${not(p).toString()}; 1 − ${q.toString()} = ${not(q).toString()}` },
            { title: 'Neither', text: `${not(p).toString()} × ${not(q).toString()} = ${answer.toString()}` },
          ],
      explanation: `The attempts are independent, so the chances multiply: the probability that ${want} is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const ps = chancesIn(q.prompt.text);
    if (ps.length !== 2) return false;
    const both = /both of them succeed/.test(q.prompt.text);
    return showsExactly(q, FRACTION, gridProbability(ps, (s) => (both ? s.every((x) => x) : s.every((x) => !x))));
  },
};

// ---------------------------------------------------------------- union of two independent events

const UNION_SETTINGS: { a: string; b: string; text: (who: string, a: string, b: string) => string }[] = [
  { a: 'X', b: 'Y', text: (who, a, b) => `${who}’s workshop has two machines, X and Y, that break down independently. In a given week, the probability that X breaks down is ${a} and that Y breaks down is ${b}. What is the probability that at least one of them breaks down in that week?` },
  { a: 'A', b: 'B', text: (who, a, b) => `${who} notes that A and B are independent events with P(A) = ${a} and P(B) = ${b}. Find P(A ∪ B).` },
  { a: 'K', b: 'M', text: (who, a, b) => `Two delivery riders, ${who} and a colleague, are each late on a given day with probabilities ${a} and ${b}, independently of each other. What is the probability that at least one of them is late?` },
];

export const independentUnionTemplate: Template<McqQuestion> = {
  ...mcqMeta('independent-union', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const setting = rng.pick(UNION_SETTINGS);
    const a = rng.int(1, 8);
    const b = rng.int(1, 8);
    if (a + b > 9 || a === b) return null;
    const pa = frac(a, 10);
    const pb = frac(b, 10);
    const answer = pa.add(pb).sub(pa.mul(pb));
    const d = (f: Fraction) => TWO_DP.text(f) ?? '';
    const errors: CommonError<Fraction>[] = [
      err(pa.add(pb), 'Added the two probabilities and took nothing away.', 'Independent events can happen together; take away P(both) = P(A) × P(B).', true),
      err(pa.mul(pb), 'Found the probability that both happen.', '“At least one” is the union, not the intersection.'),
      err(pa.add(pb).sub(pa.mul(pb).mul(frac(2, 1))), 'Found the probability that exactly one happens.', 'The union includes the case in which both happen.'),
      err(not(pa).mul(not(pb)), 'Found the probability that neither happens.', 'Subtract it from 1 to get the union.'),
      err(ONE.sub(pa.mul(pb)), 'Took “at least one” as “not both”.', '“Not both” also includes the case in which neither happens.'),
    ];
    return fractionMcq(rng, {
      prompt: rich(setting.text(who, (a / 10).toFixed(1), (b / 10).toFixed(1))),
      conventions: [INDEPENDENT.replace('attempts', 'two events'), 'Give the probability as a decimal to two places.'],
      hints: ['P(A ∪ B) = P(A) + P(B) − P(A ∩ B).', 'For independent events, P(A ∩ B) = P(A) × P(B).'],
      working: [
        { title: 'Both', text: `${(a / 10).toFixed(1)} × ${(b / 10).toFixed(1)} = ${d(pa.mul(pb))}` },
        { title: 'Union', text: `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} − ${d(pa.mul(pb))} = ${d(answer)}` },
        { title: 'Check', text: `1 − (1 − ${(a / 10).toFixed(1)})(1 − ${(b / 10).toFixed(1)}) = 1 − ${d(not(pa).mul(not(pb)))} = ${d(answer)}` },
      ],
      explanation: `By the addition theorem with P(both) = P(A) × P(B), the probability is ${d(answer)}.`,
      answer,
      errors,
      show: TWO_DP,
    });
  }),
  verify(q) {
    const nums = [...q.prompt.text.matchAll(/0\.(\d)\b/g)].map((m) => frac(Number(m[1]), 10));
    if (nums.length !== 2) return false;
    return showsExactly(q, TWO_DP, gridProbability(nums, (s) => s.some((x) => x)));
  },
};

// ---------------------------------------------------------------- at least one of several solvers

export const atLeastOneTemplate: Template<McqQuestion> = {
  ...mcqMeta('at-least-one-solves', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([2, 3, 3]);
    const names = people(rng, k);
    const task = rng.pick(TASKS);
    const ps = chances(rng, SMALL, k);
    if (sum(ps).toNumber() >= 1) return null;
    const none = product(ps.map(not));
    const answer = ONE.sub(none);
    const errors: CommonError<Fraction>[] = [
      err(sum(ps), 'Added the chances of success.', 'The solvers can succeed together, so adding counts those cases more than once; use 1 − P(nobody succeeds).', true),
      err(none, 'Found the probability that nobody succeeds.', 'Subtract it from 1.'),
      err(product(ps), 'Found the probability that everyone succeeds.', 'One success is enough.'),
      err(ONE.sub(product(ps)), 'Took “at least one” as “not all”.', '“Not all” includes the case in which nobody succeeds.'),
    ];
    const text = `${listing(names)} each try to ${task}, working independently. ${chanceList(names, ps)}. What is the probability that at least one of them succeeds?`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [INDEPENDENT, AS_FRACTION],
      hints: ['P(at least one) = 1 − P(none).', 'P(none) is the product of the chances of failing.'],
      working: [
        { title: 'Chances of failing', text: ps.map((p) => `1 − ${p.toString()} = ${not(p).toString()}`).join('; ') },
        { title: 'None', text: `${ps.map((p) => not(p).toString()).join(' × ')} = ${none.toString()}` },
        { title: 'At least one', text: `1 − ${none.toString()} = ${answer.toString()}` },
      ],
      explanation: `The only way nobody succeeds is for everyone to fail, with probability ${none.toString()}; so at least one succeeds with probability ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const ps = chancesIn(q.prompt.text);
    if (ps.length < 2) return false;
    return showsExactly(q, FRACTION, gridProbability(ps, (s) => s.some((x) => x)));
  },
};

// ---------------------------------------------------------------- repeated tries

const TRIES: { what: string; one: string; hit: string; doer: (who: string) => string }[] = [
  { what: 'shots', one: 'shot', hit: 'hits the target', doer: (who) => `${who}, a rifle shooter,` },
  { what: 'calls', one: 'call', hit: 'makes a sale', doer: (who) => `${who}, an insurance agent,` },
  { what: 'attempts', one: 'attempt', hit: 'clears the high jump', doer: (who) => `${who}, an athlete,` },
  { what: 'throws', one: 'throw', hit: 'scores a basket', doer: (who) => `${who}, a basketball player,` },
];

export const repeatedTriesTemplate: Template<McqQuestion> = {
  ...mcqMeta('at-least-one-success-in-tries', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const t = rng.pick(TRIES);
    const p = rng.pick([frac(1, 3), frac(1, 4), frac(1, 5), frac(1, 6), frac(2, 5), frac(2, 7), frac(3, 10), frac(1, 8)]);
    const n = rng.int(2, 4);
    if (p.toNumber() * n >= 1) return null;
    const miss = not(p);
    const allMiss = product(Array.from({ length: n }, () => miss));
    const answer = ONE.sub(allMiss);
    const errors: CommonError<Fraction>[] = [
      err(p.mul(frac(n, 1)), `Multiplied the chance for one ${t.one} by ${n}.`, `The ${t.what} can succeed together, so adding counts those cases more than once; use 1 − P(no success).`, true),
      err(allMiss, `Found the probability that every ${t.one} fails.`, 'Subtract it from 1.'),
      err(product(Array.from({ length: n }, () => p)), `Found the probability that every ${t.one} succeeds.`, 'One success is enough.'),
      err(ONE.sub(product(Array.from({ length: n }, () => p))), 'Took “at least one” as “not all”.', '“Not all” includes the case in which none succeeds.'),
    ];
    const text = `${t.doer(who)} ${t.hit} on any one ${t.one} with probability ${p.toString()}, independently of the other ${t.what}. In ${n} ${t.what}, what is the probability of at least one success?`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [`Each ${t.one} succeeds with the same probability, independently of the others.`, AS_FRACTION],
      hints: ['P(at least one success) = 1 − P(no success).', `P(no success) = (1 − ${p.toString()}) multiplied ${n} times.`],
      working: [
        { title: 'No success', text: `(${miss.toString()})^${n} = ${allMiss.toString()}` },
        { title: 'At least one', text: `1 − ${allMiss.toString()} = ${answer.toString()}` },
      ],
      explanation: `${n === 2 ? 'Both' : `All ${n}`} ${t.what} fail with probability ${allMiss.toString()}, so at least one succeeds with probability ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const m = /with probability (\d+)\/(\d+), .+ In (\d) /.exec(q.prompt.text);
    if (!m) return false;
    const p = frac(Number(m[1]), Number(m[2]));
    const n = Number(m[3]);
    return showsExactly(q, FRACTION, gridProbability(Array.from({ length: n }, () => p), (s) => s.some((x) => x)));
  },
};

// ---------------------------------------------------------------- independent or mutually exclusive

const S_INDEPENDENT = 'A and B are independent, because P(A ∩ B) = P(A) × P(B).';
const S_EXCLUSIVE = 'A and B are mutually exclusive, because P(A ∩ B) = 0.';
const S_NEITHER = 'A and B are neither independent nor mutually exclusive.';
const S_BOTHWAYS = 'A and B are both independent and mutually exclusive.';

export const independenceCheckTemplate: Template<McqQuestion> = {
  ...mcqMeta('independent-or-exclusive', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const a = rng.int(2, 7);
    const b = rng.int(2, 7);
    const kind = rng.pick(['independent', 'exclusive', 'neither'] as const);
    if (kind === 'exclusive' && a + b > 10) return null;
    const indep = a * b; // hundredths
    let c: number;
    if (kind === 'independent') c = indep;
    else if (kind === 'exclusive') c = 0;
    else {
      c = rng.step(5, Math.min(a, b) * 10 - 5, 5);
      if (c === indep || 10 * (a + b) - c > 100) return null;
    }
    const p = (h: number) => (h / 100).toFixed(2);
    const prod = `${(a / 10).toFixed(1)} × ${(b / 10).toFixed(1)} = ${p(indep)}`;
    let correct: string;
    let errors: CommonError<string>[];
    if (kind === 'independent') {
      correct = S_INDEPENDENT;
      errors = [
        err(S_NEITHER, 'Took the overlap to mean the events depend on each other.', `Events that overlap can still be independent: here P(A ∩ B) = ${prod}.`, true),
        err(S_EXCLUSIVE, 'Confused independent with mutually exclusive.', `Mutually exclusive events cannot happen together, but here P(A ∩ B) = ${p(c)}, not 0.`),
        err(S_BOTHWAYS, 'Thought independent events must also be mutually exclusive.', 'Two events with positive probabilities that cannot happen together affect each other, so they are not independent.'),
      ];
    } else if (kind === 'exclusive') {
      correct = S_EXCLUSIVE;
      errors = [
        err(S_INDEPENDENT, 'Confused mutually exclusive with independent.', `Independent events would have P(A ∩ B) = ${prod}; here it is 0, so one happening rules out the other.`, true),
        err(S_NEITHER, 'Missed that P(A ∩ B) = 0.', 'Events that cannot happen together are mutually exclusive.'),
        err(S_BOTHWAYS, 'Thought mutually exclusive events are independent too.', `If A happens, B cannot, so A changes the chance of B: they are not independent.`),
      ];
    } else {
      correct = S_NEITHER;
      errors = [
        err(S_INDEPENDENT, 'Took the events as independent without checking the product.', `P(A) × P(B) = ${prod}, but P(A ∩ B) = ${p(c)}.`, true),
        err(S_EXCLUSIVE, 'Took events that overlap as mutually exclusive.', `P(A ∩ B) = ${p(c)} is not 0, so they can happen together.`),
        err(S_BOTHWAYS, 'Thought the two words mean the same thing.', 'Independence is about the product rule; mutual exclusion is about P(A ∩ B) = 0.'),
      ];
    }
    return textMcq(rng, {
      prompt: rich(`On ${who}’s worksheet, P(A) = ${(a / 10).toFixed(1)}, P(B) = ${(b / 10).toFixed(1)} and P(A ∩ B) = ${p(c)}. Which statement is correct?`),
      conventions: ['A and B are events of the same experiment, each with a probability above 0.'],
      hints: ['Mutually exclusive means P(A ∩ B) = 0.', 'Independent means P(A ∩ B) = P(A) × P(B).'],
      working: [
        { title: 'Product', text: `P(A) × P(B) = ${prod}` },
        { title: 'Compare', text: `P(A ∩ B) = ${p(c)}: ${kind === 'independent' ? 'equal to the product' : kind === 'exclusive' ? 'zero' : 'neither zero nor the product'}` },
      ],
      explanation: `Comparing P(A ∩ B) = ${p(c)} with 0 and with P(A) × P(B) = ${p(indep)}: ${correct}`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const m = /P\(A\) = ([\d.]+), P\(B\) = ([\d.]+) and P\(A ∩ B\) = ([\d.]+)\./.exec(q.prompt.text);
    if (!m) return false;
    // Work in a grid of 10 × 10 equally likely cells: A takes a columns, B takes b rows.
    const a = Math.round(Number(m[1]) * 10);
    const b = Math.round(Number(m[2]) * 10);
    const c = Math.round(Number(m[3]) * 100);
    let grid = 0;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) if (i < a && j < b) grid += 1;
    const statement = c === 0 ? S_EXCLUSIVE : c === grid ? S_INDEPENDENT : S_NEITHER;
    return answerText(q) === statement && q.options.filter((o) => o.text === statement).length === 1;
  },
};

// ---------------------------------------------------------------- exactly one of several solvers

export const exactlyOneTemplate: Template<McqQuestion> = {
  ...mcqMeta('exactly-one-solves', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([2, 3, 3]);
    const names = people(rng, k);
    const task = rng.pick(TASKS);
    const ps = chances(rng, SMALL, k);
    if (sum(ps).toNumber() >= 1) return null;
    const terms = ps.map((p, i) => product(ps.map((x, j) => (i === j ? p : not(x)))));
    const answer = sum(terms);
    const none = product(ps.map(not));
    const all = product(ps);
    const errors: CommonError<Fraction>[] = [
      err(sum(ps), 'Added the chances of success.', 'Each person’s success must come with everyone else failing: multiply by their chances of failing.', true),
      err(ONE.sub(none), 'Found the probability that at least one succeeds.', 'That includes two or more succeeding.'),
      err(all, 'Found the probability that everyone succeeds.', 'Exactly one must succeed.'),
      k === 3
        ? err(ONE.sub(none).sub(all), 'Found the probability that one or two succeed.', 'Exactly one rules out two succeeding.')
        : err(terms[0] ?? ZERO, `Counted only ${names[0]} succeeding and ${names[1]} failing.`, `${names[1]} succeeding and ${names[0]} failing is also exactly one.`),
    ];
    const text = `${listing(names)} each try to ${task}, working independently. ${chanceList(names, ps)}. What is the probability that exactly one of them succeeds?`;
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [INDEPENDENT, AS_FRACTION],
      hints: ['Exactly one succeeds in as many ways as there are people: one succeeds, the rest fail.', 'Multiply within each way, then add the ways.'],
      working: [
        ...ps.map((p, i) => ({
          title: `Only ${names[i]}`,
          text: `${ps.map((x, j) => (i === j ? p.toString() : not(x).toString())).join(' × ')} = ${(terms[i] ?? ZERO).toString()}`,
        })),
        { title: 'Add', text: `${terms.map((x) => x.toString()).join(' + ')} = ${answer.toString()}` },
      ],
      explanation: `Each way has one success and the other failures; adding the ${k} ways gives ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const ps = chancesIn(q.prompt.text);
    if (ps.length < 2) return false;
    return showsExactly(q, FRACTION, gridProbability(ps, (s) => s.filter((x) => x).length === 1));
  },
};
