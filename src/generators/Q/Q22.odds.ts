/**
 * Q22 odds (c6): odds to probability, probability to odds, and two people's odds combined into the
 * chance that a problem is solved. Each verify reads the odds as counts of equally likely chances
 * (or lays out a grid of them) instead of using the a/(a + b) formula.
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
  RATIO,
  err,
  frac,
  fractionMcq,
  gridProbability,
  mcqMeta,
  people,
  person,
  showsExactly,
  withRetries,
  type McqBody,
} from './Q22.shared';

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Events whose odds are quoted, written to follow 'the odds in favour of'. */
const EVENTS: ((who: string) => string)[] = [
  (who) => `${who} winning the inter-college quiz`,
  (who) => `${who}’s parcel arriving on time`,
  (who) => `${who} clearing the typing test at the first attempt`,
  (who) => `${who}’s team winning the cricket match`,
  (who) => `${who} getting the internship`,
  (who) => `${who}’s stall selling out by evening`,
];

export const oddsToProbabilityTemplate: Template<McqQuestion> = {
  ...mcqMeta('odds-to-probability', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const a = rng.int(1, 9);
    const b = rng.int(1, 11);
    if (a === b || gcd(a, b) !== 1) return null;
    const favour = rng.bool();
    const event = rng.pick(EVENTS)(who);
    // Odds in favour a:b give a/(a + b); odds against a:b give b/(a + b).
    const answer = favour ? frac(a, a + b) : frac(b, a + b);
    const swapped = favour ? frac(b, a + b) : frac(a, a + b);
    const errors: CommonError<Fraction>[] = [
      err(swapped, favour ? 'Read the odds in favour as odds against.' : 'Read the odds against as odds in favour.', favour ? `Odds in favour ${a}:${b} mean ${a} chances for and ${b} against, out of ${a + b}.` : `Odds against ${a}:${b} mean ${a} chances against and ${b} for, out of ${a + b}.`, true),
      err(frac(a, b), 'Took the odds ratio itself as the probability.', `Odds compare chances for with chances against; a probability compares chances for with all ${a + b} chances.`),
      err(frac(b, a), 'Took the odds ratio, turned over, as the probability.', `A probability divides by all ${a + b} chances.`),
      err(frac(1, a + b), 'Counted only one favourable chance.', `There are ${favour ? a : b} favourable chances out of ${a + b}.`),
    ];
    const text = rng.pick([
      `The odds ${favour ? 'in favour of' : 'against'} ${event} are ${a}:${b}. What is the probability of ${event}?`,
      `A friend says the odds ${favour ? 'in favour of' : 'against'} ${event} are ${a}:${b}. Find the probability of ${event}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [AS_FRACTION],
      hints: ['Odds in favour a:b means a chances for the event to b chances against it.', 'Probability = chances for ÷ all chances.'],
      working: [
        { title: 'Chances', text: favour ? `${a} for, ${b} against: ${a + b} in all` : `${a} against, ${b} for: ${a + b} in all` },
        { title: 'Probability', text: `${favour ? a : b}/${a + b}` },
      ],
      explanation: `Odds ${favour ? 'in favour' : 'against'} of ${a}:${b} give ${favour ? a : b} favourable chances out of ${a + b}, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const m = /odds (in favour of|against) .+ are (\d+):(\d+)\./.exec(q.prompt.text);
    if (!m) return false;
    const first = Number(m[2]);
    const second = Number(m[3]);
    // Lay out the chances one by one: the first number of the odds counts chances on the side named.
    const chances = [...Array.from({ length: first }, () => m[1] === 'against' ? 'against' : 'for'), ...Array.from({ length: second }, () => (m[1] === 'against' ? 'for' : 'against'))];
    return showsExactly(q, FRACTION, frac(chances.filter((c) => c === 'for').length, chances.length));
  },
};

export const probabilityToOddsTemplate: Template<McqQuestion> = {
  ...mcqMeta('probability-to-odds', 'c6', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.int(5, 20);
    const m = rng.int(1, n - 1);
    if (gcd(m, n) !== 1 || 2 * m === n) return null;
    const against = rng.bool();
    const event = rng.pick(EVENTS)(who);
    const forOdds = frac(m, n - m);
    const againstOdds = frac(n - m, m);
    const answer = against ? againstOdds : forOdds;
    const errors: CommonError<Fraction>[] = [
      err(against ? forOdds : againstOdds, against ? 'Gave the odds in favour instead of the odds against.' : 'Gave the odds against instead of the odds in favour.', against ? 'Odds against put the chances against first.' : 'Odds in favour put the chances for first.', true),
      err(frac(m, n), 'Wrote the probability as a ratio.', `Odds compare chances for with chances against (${n - m}), not with all ${n} chances.`),
      err(frac(n - m, n), 'Compared the chances against with all the chances.', against ? `Odds against compare the ${n - m} chances against with the ${m} chances for, not with all ${n}.` : `Odds in favour compare the ${m} chances for with the ${n - m} chances against; neither term is all ${n} chances.`),
      err(frac(n, m), 'Compared all the chances with the chances for.', against ? `Odds against compare the chances against (${n - m}) with the chances for (${m}).` : `Odds in favour compare the chances for (${m}) with the chances against (${n - m}).`),
    ];
    const text = rng.pick([
      `The probability of ${event} is ${m}/${n}. What are the odds ${against ? 'against' : 'in favour of'} it?`,
      `${person(rng)} estimates the probability of ${event} as ${m}/${n}. Express this as odds ${against ? 'against' : 'in favour of'} the event.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Odds are written as a ratio in its lowest terms.'],
      hints: [`Out of ${n} equally likely chances, ${m} are for the event.`, 'Odds in favour = chances for : chances against; odds against = chances against : chances for.'],
      working: [
        { title: 'Chances', text: `${m} for, ${n} − ${m} = ${n - m} against` },
        { title: 'Odds', text: against ? `against = ${n - m}:${m}` : `in favour = ${m}:${n - m}` },
      ],
      explanation: `A probability of ${m}/${n} means ${m} chances for and ${n - m} against, so the odds ${against ? 'against are' : 'in favour are'} ${RATIO.text(answer) ?? ''}.`,
      answer,
      errors,
      show: RATIO,
      probability: false,
    });
  }),
  verify(q) {
    const m = /probability of .+ (?:is|as) (\d+)\/(\d+)\./.exec(q.prompt.text);
    if (!m) return false;
    const p = frac(Number(m[1]), Number(m[2]));
    // Read every option as odds a:b and keep those whose implied probability matches.
    const against = /odds against/.test(q.prompt.text);
    const hits = q.options.filter((o) => {
      const r = /^(\d+):(\d+)$/.exec(o.text);
      if (!r) return false;
      const [x, y] = [Number(r[1]), Number(r[2])];
      return frac(against ? y : x, x + y).eq(p);
    });
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

export const oddsCombinedTemplate: Template<McqQuestion> = {
  ...mcqMeta('odds-two-solvers', 'c6', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const [p1, p2] = people(rng, 2) as [string, string];
    const a = rng.int(1, 5);
    const b = rng.int(1, 6);
    const c = rng.int(1, 6);
    const d = rng.int(1, 5);
    if (a === b || c === d || gcd(a, b) !== 1 || gcd(c, d) !== 1) return null;
    const pa = frac(a, a + b);
    const pb = frac(d, c + d); // odds against B are c:d
    const failA = ONE.sub(pa);
    const failB = ONE.sub(pb);
    const answer = ONE.sub(failA.mul(failB));
    const misread = frac(c, c + d);
    const errors: CommonError<Fraction>[] = [
      err(ONE.sub(failA.mul(ONE.sub(misread))), `Read the odds against ${p2} as odds in favour.`, `Odds against ${c}:${d} give ${p2} a probability of ${d}/${c + d} of solving it.`, true),
      err(pa.mul(pb), 'Found the probability that both solve it.', 'It is solved if at least one of them solves it.'),
      err(pa.add(pb), 'Added the two probabilities of solving.', 'The two can both solve it, so adding counts that case twice; use 1 − P(neither solves).'),
      err(failA.mul(failB), 'Found the probability that neither solves it.', 'Subtract that from 1 to get the probability that it is solved.'),
    ];
    const text = rng.pick([
      `The odds in favour of ${p1} solving a puzzle are ${a}:${b}, and the odds against ${p2} solving it are ${c}:${d}. Both try it independently. What is the probability that the puzzle is solved?`,
      `In a statistics contest, the odds in favour of ${p1} solving the last question are ${a}:${b}, while the odds against ${p2} solving it are ${c}:${d}. They work independently. What is the probability that the question gets solved?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [INDEPENDENT, 'It counts as solved if at least one of them solves it.', AS_FRACTION],
      hints: ['Turn each odds into a probability first; watch which odds are in favour and which are against.', 'P(solved) = 1 − P(neither solves).'],
      working: [
        { title: p1, text: `P(solves) = ${a}/${a + b}, P(fails) = ${failA.toString()}` },
        { title: p2, text: `Odds against ${c}:${d}, so P(solves) = ${d}/${c + d}, P(fails) = ${failB.toString()}` },
        { title: 'Solved', text: `1 − ${failA.toString()} × ${failB.toString()} = ${answer.toString()}` },
      ],
      explanation: `It stays unsolved only if both fail: ${failA.toString()} × ${failB.toString()} = ${failA.mul(failB).toString()}. So P(solved) = ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const f = /odds in favour of .+? are (\d+):(\d+)/.exec(t);
    const g = /odds against .+? are (\d+):(\d+)/.exec(t);
    if (!f || !g) return false;
    const pa = frac(Number(f[1]), Number(f[1]) + Number(f[2]));
    const pb = frac(Number(g[2]), Number(g[1]) + Number(g[2]));
    return showsExactly(q, FRACTION, gridProbability([pa, pb], (s) => s.some((x) => x)));
  },
};
