/**
 * Q22 addition theorem (c2): a card that is one thing or another, the formula P(A ∪ B) read three
 * ways, numbers divisible by one of two divisors, two-activity surveys (neither, exactly one, only
 * one) and three-activity surveys. Each verify counts members of a pack, a list of numbers or a
 * notional group of 100 people instead of using the formula.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  AS_FRACTION,
  FRACTION,
  PACK,
  SHUFFLED,
  cellValue,
  cellsOf,
  deck,
  decimals,
  err,
  frac,
  fractionMcq,
  isFace,
  isRed,
  mcqMeta,
  person,
  ratio,
  share,
  showsExactly,
  withRetries,
  type Card,
  type McqBody,
} from './Q22.shared';

const TWO_DP = decimals(2);
const hundredth = (h: number) => frac(h, 100);
const p2 = (h: number) => (h / 100).toFixed(2);

// ---------------------------------------------------------------- a card that is A or B

interface RankSet {
  name: string;
  plural: string;
  ranks: number;
  test: (c: Card) => boolean;
}
interface SuitSet {
  name: string;
  plural: string;
  suits: number;
  test: (c: Card) => boolean;
}

const RANK_SETS: RankSet[] = [
  { name: 'a king', plural: 'kings', ranks: 1, test: (c) => c.rank === 13 },
  { name: 'a queen', plural: 'queens', ranks: 1, test: (c) => c.rank === 12 },
  { name: 'an ace', plural: 'aces', ranks: 1, test: (c) => c.rank === 1 },
  { name: 'a 7', plural: '7s', ranks: 1, test: (c) => c.rank === 7 },
  { name: 'a face card', plural: 'face cards', ranks: 3, test: isFace },
  { name: 'a 9 or a 10', plural: '9s and 10s', ranks: 2, test: (c) => c.rank === 9 || c.rank === 10 },
];

const SUIT_SETS: SuitSet[] = [
  { name: 'a heart', plural: 'hearts', suits: 1, test: (c) => c.suit === 'hearts' },
  { name: 'a spade', plural: 'spades', suits: 1, test: (c) => c.suit === 'spades' },
  { name: 'a club', plural: 'clubs', suits: 1, test: (c) => c.suit === 'clubs' },
  { name: 'a red card', plural: 'red cards', suits: 2, test: isRed },
  { name: 'a black card', plural: 'black cards', suits: 2, test: (c) => !isRed(c) },
];

export const cardOrTemplate: Template<McqQuestion> = {
  ...mcqMeta('card-either-or', 'c2', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const r = rng.pick(RANK_SETS);
    const s = rng.pick(SUIT_SETS);
    const a = 4 * r.ranks;
    const b = 13 * s.suits;
    const both = r.ranks * s.suits;
    const good = a + b - both;
    const answer = frac(good, 52);
    const errors: CommonError<Fraction>[] = [
      err(frac(a + b, 52), `Added ${a} and ${b} without taking away the cards that are both.`, `${both} cards belong to both groups, so adding counts them twice. P(A or B) = P(A) + P(B) − P(A and B).`, true),
      err(frac(both, 52), 'Found the probability that the card is both.', '“Or” asks for a card that is either one, or both.'),
      err(frac(a + b - 2 * both, 52), 'Took away the overlap twice.', `That leaves out the ${both} cards that are both, which do count for “or”.`),
      err(frac(a + b + both, 52), 'Added the overlap instead of taking it away.', 'The overlap is already counted twice in P(A) + P(B); take it away once.'),
      err(frac(b, 52), `Counted only the ${s.plural}.`, `The ${r.plural} of the other suits count too.`),
    ];
    const text = rng.pick([
      `${who} draws one card at random from a pack of 52 playing cards. What is the probability that it is ${r.name} or ${s.name}?`,
      `A card is drawn from a well-shuffled pack of 52 cards during a game at ${who}’s home. Find the probability that it is either ${r.name} or ${s.name}.`,
      `One card is picked at random from a full pack of 52 by ${who}. What is the chance that the card is ${r.name} or ${s.name}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: [PACK, SHUFFLED, '“Or” includes a card that is both.', AS_FRACTION],
      hints: ['P(A or B) = P(A) + P(B) − P(A and B).', `How many of the ${r.plural} are also ${s.plural}?`],
      working: [
        { title: 'Count each', text: `${r.plural}: ${a}; ${s.plural}: ${b}; both: ${both}` },
        { title: 'Addition theorem', text: `${a}/52 + ${b}/52 − ${both}/52 = ${ratio(good, 52)}` },
      ],
      explanation: `The ${both} cards that are both are counted once: ${a} + ${b} − ${both} = ${good} cards, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const r = RANK_SETS.find((x) => q.prompt.text.includes(` ${x.name} or `));
    const s = SUIT_SETS.find((x) => new RegExp(` or ${x.name}[?.]`).test(q.prompt.text));
    if (!r || !s) return false;
    return showsExactly(q, FRACTION, share(deck(), (c) => r.test(c) || s.test(c)));
  },
};

// ---------------------------------------------------------------- the formula three ways

type Ask = 'union' | 'both' | 'neither';

const SETTINGS: { a: string; b: string; intro: (who: string) => string }[] = [
  { a: 'A', b: 'B', intro: (who) => `${who} is revising probability. For two events A and B:` },
  { a: 'R', b: 'S', intro: () => 'On a given day, R is the event that a shop sells a refrigerator and S the event that it sells a washing machine.' },
  { a: 'T', b: 'H', intro: () => 'For a train picked at random, T is the event that it is late at Itarsi and H the event that it is late at Bhopal.' },
  { a: 'E', b: 'G', intro: (who) => `For a student in ${who}’s class picked at random, E is the event of passing English and G the event of passing Geography.` },
];

export const additionFormulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('addition-theorem', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const set = rng.pick(SETTINGS);
    const ask = rng.pick<Ask>(['union', 'both', 'neither']);
    // Hundredths throughout; for 'both' the two single probabilities are whole tenths.
    const a = ask === 'both' ? rng.step(30, 80, 10) : rng.step(20, 60, 5);
    const b = ask === 'both' ? rng.step(20, 70, 10) : rng.step(15, 50, 5);
    const c = rng.step(5, Math.min(a, b) - 5, 5);
    const u = a + b - c;
    if (u > 95 || c >= Math.min(a, b)) return null;
    if (ask !== 'both' && a + b >= 100) return null;
    const A = set.a;
    const B = set.b;
    const pA = `P(${A}) = ${p2(a)}`;
    const pB = `P(${B}) = ${p2(b)}`;
    const pAB = `P(${A} ∩ ${B}) = ${p2(c)}`;
    const pU = `P(${A} ∪ ${B}) = ${p2(u)}`;
    let given: string;
    let question: string;
    let answer: Fraction;
    let errors: CommonError<Fraction>[];
    let working: string;
    if (ask === 'union') {
      given = `${pA}, ${pB} and ${pAB}`;
      question = `Find P(${A} ∪ ${B}).`;
      answer = hundredth(u);
      working = `${p2(a)} + ${p2(b)} − ${p2(c)} = ${p2(u)}`;
      errors = [
        err(hundredth(a + b), `Added P(${A}) and P(${B}) without taking away P(${A} ∩ ${B}).`, `The ${p2(c)} for both is counted in P(${A}) and again in P(${B}).`, true),
        err(hundredth(a + b - 2 * c), `Took away P(${A} ∩ ${B}) twice.`, 'That gives exactly one of the two events; the union includes both.'),
        err(hundredth(c), `Gave P(${A} ∩ ${B}).`, '∪ means “or”; ∩ means “and”.'),
        err(hundredth(100 - u), 'Found the probability of neither event.', `That is 1 − P(${A} ∪ ${B}).`),
      ];
    } else if (ask === 'both') {
      given = `${pA}, ${pB} and ${pU}`;
      question = `Find P(${A} ∩ ${B}).`;
      answer = hundredth(c);
      working = `P(${A} ∩ ${B}) = P(${A}) + P(${B}) − P(${A} ∪ ${B}) = ${p2(a)} + ${p2(b)} − ${p2(u)} = ${p2(c)}`;
      errors = [
        err(hundredth((a * b) / 100), `Multiplied P(${A}) and P(${B}).`, 'That works only for independent events, which the question does not say; use the addition theorem.', true),
        err(hundredth(100 - u), 'Found the probability of neither event.', `1 − P(${A} ∪ ${B}) is neither; the question asks for both.`),
        err(hundredth(u - a), `Found P(only ${B}).`, `P(${A} ∪ ${B}) − P(${A}) leaves the part of ${B} outside ${A}.`),
        err(hundredth(u - b), `Found P(only ${A}).`, `P(${A} ∪ ${B}) − P(${B}) leaves the part of ${A} outside ${B}.`),
      ];
    } else {
      given = `${pA}, ${pB} and ${pAB}`;
      question = `Find the probability that neither ${A} nor ${B} happens.`;
      answer = hundredth(100 - u);
      working = `1 − P(${A} ∪ ${B}) = 1 − (${p2(a)} + ${p2(b)} − ${p2(c)}) = 1 − ${p2(u)} = ${p2(100 - u)}`;
      errors = [
        err(hundredth(100 - a - b), `Took 1 − P(${A}) − P(${B}) and forgot to add back P(${A} ∩ ${B}).`, `Taking away P(${A}) and P(${B}) removes the ${p2(c)} for both twice.`, true),
        err(hundredth(u), `Gave P(${A} ∪ ${B}).`, 'Neither is the complement of the union.'),
        err(hundredth(100 - c), 'Took “neither” as “not both”.', `“Not both” includes the outcomes in which just one happens.`),
        err(hundredth(a + b - 2 * c), 'Found the probability of exactly one event.', 'Neither means none of the two happens.'),
      ];
    }
    return fractionMcq(rng, {
      prompt: rich(`${set.intro(who)} ${given}. ${question}`),
      conventions: ['Give the probability as a decimal to two places.'],
      hints: [`P(${A} ∪ ${B}) = P(${A}) + P(${B}) − P(${A} ∩ ${B}).`, ask === 'neither' ? `Neither = 1 − P(${A} ∪ ${B}).` : 'Rearrange the addition theorem for the figure you need.'],
      working: [{ title: 'Addition theorem', text: working }],
      explanation: `By the addition theorem the answer is ${TWO_DP.text(answer) ?? ''}.`,
      answer,
      errors,
      show: TWO_DP,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const read = (re: RegExp) => {
      const m = re.exec(t);
      return m ? Math.round(Number(m[1]) * 100) : NaN;
    };
    const a = read(/P\(\w\) = ([\d.]+), P\(\w\)/);
    const b = read(/, P\(\w\) = ([\d.]+) and/);
    const both = read(/∩ \w\) = ([\d.]+)\./);
    const union = read(/∪ \w\) = ([\d.]+)\./);
    // Fill a notional group of 100 cases region by region, trying every size of the overlap.
    for (let c = 0; c <= 100; c++) {
      if (Number.isFinite(both) && c !== both) continue;
      const onlyA = a - c;
      const onlyB = b - c;
      const none = 100 - onlyA - onlyB - c;
      if (onlyA < 0 || onlyB < 0 || none < 0) continue;
      if (Number.isFinite(union) && onlyA + onlyB + c !== union) continue;
      const want = /Find P\(\w ∪/.test(t) ? onlyA + onlyB + c : /Find P\(\w ∩/.test(t) ? c : none;
      return showsExactly(q, TWO_DP, frac(want, 100));
    }
    return false;
  },
};

// ---------------------------------------------------------------- divisible by a or b

const lcm = (x: number, y: number) => {
  const g = (p: number, r: number): number => (r === 0 ? p : g(r, p % r));
  return (x * y) / g(x, y);
};

export const divisibleTemplate: Template<McqQuestion> = {
  ...mcqMeta('divisible-either', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const N = rng.pick([50, 60, 75, 80, 100, 120, 150, 200]);
    const a = rng.int(2, 9);
    const b = rng.int(a + 1, 12);
    if (b % a === 0) return null;
    const l = lcm(a, b);
    const na = Math.floor(N / a);
    const nb = Math.floor(N / b);
    const nl = Math.floor(N / l);
    const nab = Math.floor(N / (a * b));
    const good = na + nb - nl;
    const answer = frac(good, N);
    const errors: CommonError<Fraction>[] = [
      err(frac(na + nb, N), `Added the multiples of ${a} and of ${b} without taking away those of both.`, nl === 1 ? 'The 1 number divisible by both is counted twice.' : `The ${nl} numbers divisible by both are counted twice.`, true),
      err(frac(nl, N), 'Found the probability of being divisible by both.', '“Or” includes numbers divisible by just one of them.'),
      err(frac(na + nb - 2 * nl, N), `Found the probability of being divisible by exactly one of ${a} and ${b}.`, 'Numbers divisible by both count for “or”.'),
      err(frac(N - good, N), 'Found the probability of being divisible by neither.', 'That is the complement of the event asked for.'),
    ];
    if (l !== a * b) {
      errors.push(err(frac(na + nb - nab, N), `Took away the multiples of ${a} × ${b} = ${a * b} instead of ${l}.`, `A number divisible by both ${a} and ${b} is a multiple of their least common multiple, ${l}.`));
    }
    const text = rng.pick([
      `A whole number is chosen at random from 1 to ${N}. What is the probability that it is divisible by ${a} or ${b}?`,
      `Tickets numbered 1 to ${N} are placed in a box, and ${who} draws one at random. Find the probability that the number is divisible by ${a} or by ${b}.`,
      `In a lucky draw run by ${who}, tokens are numbered from 1 to ${N}. One token is drawn at random. What is the probability that its number is divisible by ${a} or ${b}?`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Every number is equally likely to be chosen.', '“Divisible by a or b” includes numbers divisible by both.', AS_FRACTION],
      hints: [`Count the multiples of ${a}, the multiples of ${b}, and the multiples of both.`, `A number divisible by both ${a} and ${b} is a multiple of ${l}.`],
      working: [
        { title: 'Counts', text: `multiples of ${a}: ${na}; of ${b}: ${nb}; of ${l} (both): ${nl}` },
        { title: 'Addition theorem', text: `(${na} + ${nb} − ${nl})/${N} = ${ratio(good, N)}` },
      ],
      explanation: `${good} of the ${N} numbers are divisible by ${a} or ${b}, so the probability is ${answer.toString()}.`,
      answer,
      errors,
      show: FRACTION,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const N = Number(/1 to (\d+)/.exec(t)?.[1]);
    const m = /divisible by (\d+) or (?:by )?(\d+)/.exec(t);
    if (!m || !Number.isFinite(N)) return false;
    const [a, b] = [Number(m[1]), Number(m[2])];
    const nums = Array.from({ length: N }, (_, i) => i + 1);
    return showsExactly(q, FRACTION, share(nums, (x) => x % a === 0 || x % b === 0));
  },
};

// ---------------------------------------------------------------- two-activity surveys

interface Pair {
  x: string;
  y: string;
  /** The first activity for one person, and the second activity denied for one person. */
  x1: string;
  yNot: string;
  group: string;
}

const PAIRS: Pair[] = [
  { x: 'play chess', y: 'play carrom', x1: 'plays chess', yNot: 'does not play carrom', group: 'members of a residents’ club' },
  { x: 'use a UPI app daily', y: 'use a credit card monthly', x1: 'uses a UPI app daily', yNot: 'does not use a credit card monthly', group: 'customers of a bank branch' },
  { x: 'read an English daily', y: 'read a Marathi daily', x1: 'reads an English daily', yNot: 'does not read a Marathi daily', group: 'adults in a ward' },
  { x: 'own a two-wheeler', y: 'own a laptop', x1: 'owns a two-wheeler', yNot: 'does not own a laptop', group: 'students of a college' },
  { x: 'watch cricket', y: 'watch kabaddi', x1: 'watches cricket', yNot: 'does not watch kabaddi', group: 'viewers in a survey' },
];

type SurveyAsk = 'neither' | 'exactly one' | 'only first';

export const surveyTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('survey-two-activities', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const pair = rng.pick(PAIRS);
    const { x, y, group } = pair;
    const ask = rng.pick<SurveyAsk>(['neither', 'exactly one', 'only first']);
    const a = rng.int(20, 65);
    const b = rng.int(15, 60);
    const c = rng.int(5, Math.min(a, b) - 5);
    const u = a + b - c;
    if (u > 92 || a + b >= 100 || a === b) return null;
    let answer: Fraction;
    let errors: CommonError<Fraction>[];
    let want: string;
    let line: string;
    if (ask === 'neither') {
      want = `does neither`;
      answer = hundredth(100 - u);
      line = `1 − (${p2(a)} + ${p2(b)} − ${p2(c)}) = ${p2(100 - u)}`;
      errors = [
        err(hundredth(100 - a - b), 'Took away both percentages from 100% but did not add back those who do both.', `The ${c}% who do both were taken away twice.`, true),
        err(hundredth(u), 'Found the probability of doing at least one.', 'Neither is the complement of “at least one”.'),
        err(hundredth(100 - c), 'Took “neither” as “not both”.', '“Not both” includes those who do just one.'),
        err(hundredth(a + b - 2 * c), 'Found the probability of doing exactly one.', 'Neither means doing none of the two.'),
      ];
    } else if (ask === 'exactly one') {
      want = 'does exactly one of the two';
      answer = hundredth(a + b - 2 * c);
      line = `(${p2(a)} − ${p2(c)}) + (${p2(b)} − ${p2(c)}) = ${p2(a + b - 2 * c)}`;
      errors = [
        err(hundredth(u), 'Took away the overlap only once.', `P(A) + P(B) − P(both) still includes the ${c}% who do both; exactly one leaves them out.`, true),
        err(hundredth(a + b), 'Added the two percentages.', `The ${c}% who do both are counted twice and should not be counted at all.`),
        err(hundredth(c), 'Found the probability of doing both.', 'Exactly one means one activity and not the other.'),
        err(hundredth(100 - u), 'Found the probability of doing neither.', 'Exactly one means one activity and not the other.'),
      ];
    } else {
      want = `${pair.x1} but ${pair.yNot}`;
      answer = hundredth(a - c);
      line = `${p2(a)} − ${p2(c)} = ${p2(a - c)}`;
      errors = [
        err(hundredth(a), `Gave the share of all who ${x}.`, `Those who also ${y} must be taken out.`, true),
        err(hundredth(b - c), 'Found the share doing only the second activity.', 'The two activities are the other way round.'),
        err(hundredth(c), 'Found the probability of doing both.', `The person must not ${y}.`),
        err(hundredth(100 - b), `Read “${want}” as just “${pair.yNot}”.`, 'That also counts those who do neither activity.'),
      ];
    }
    const text = rng.pick([
      `In a survey by ${who} of the ${group}, ${a}% ${x}, ${b}% ${y} and ${c}% do both. One of them is picked at random. What is the probability that the person ${want}?`,
      `Of the ${group}, ${a}% ${x}, ${b}% ${y}, and ${c}% do both, according to a study by ${who}. Find the probability that one picked at random ${want}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text),
      conventions: ['Everyone is equally likely to be picked.', 'Give the probability as a decimal to two places.'],
      hints: ['Draw two overlapping circles and fill in the overlap first.', `Only the first activity = ${a}% − ${c}%; only the second = ${b}% − ${c}%.`],
      working: [
        { title: 'Regions', text: `both ${c}%; only the first ${a - c}%; only the second ${b - c}%; neither ${100 - u}%` },
        { title: 'Probability', text: line },
      ],
      explanation: `Filling the overlap first gives the regions; the person ${want} with probability ${TWO_DP.text(answer) ?? ''}.`,
      answer,
      errors,
      show: TWO_DP,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /, (\d+)% (.+?), (\d+)% (.+?),? and (\d+)% do both/.exec(t);
    if (!m) return false;
    const [a, x, b, c] = [Number(m[1]), m[2] ?? '', Number(m[3]), Number(m[5])];
    const pair = PAIRS.find((p) => p.x === x);
    // A group of 100 people: the first c do both, then those who do only the first, then only the second.
    const crowd = Array.from({ length: 100 }, (_, i) => ({ first: i < a, second: i < c || (i >= a && i < a + b - c) }));
    let hit: (p: { first: boolean; second: boolean }) => boolean;
    if (/does neither/.test(t)) hit = (p) => !p.first && !p.second;
    else if (/exactly one/.test(t)) hit = (p) => p.first !== p.second;
    else if (pair && t.includes(`${pair.x1} but ${pair.yNot}`)) hit = (p) => p.first && !p.second;
    else return false;
    return showsExactly(q, TWO_DP, share(crowd, hit));
  },
};

// ---------------------------------------------------------------- three-activity survey

const TRIPLES: [string, string, string, string][] = [
  ['Newspaper', 'an English daily', 'a Hindi daily', 'a Tamil daily'],
  ['App', 'a food-delivery app', 'a cab app', 'a grocery app'],
  ['Sport', 'cricket', 'football', 'badminton'],
  ['Course', 'GST', 'Excel', 'Tally'],
];

export const surveyThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('survey-three-events', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const [kind, x, y, z] = rng.pick(TRIPLES);
    const all = rng.int(3, 10);
    const ab = rng.int(2, 12);
    const bc = rng.int(2, 12);
    const ca = rng.int(2, 12);
    const oa = rng.int(5, 25);
    const ob = rng.int(5, 25);
    const oc = rng.int(5, 25);
    const union = all + ab + bc + ca + oa + ob + oc;
    if (union > 92) return null;
    const A = oa + ab + ca + all;
    const B = ob + ab + bc + all;
    const C = oc + bc + ca + all;
    const AB = ab + all;
    const BC = bc + all;
    const CA = ca + all;
    const askNone = rng.bool();
    const answer = hundredth(askNone ? 100 - union : union);
    const errors: CommonError<Fraction>[] = askNone
      ? [
          err(hundredth(100 - (union - all)), 'Forgot to add back the share that uses all three.', `A + B + C counts the all-three group 3 times and the pair terms take it away 3 times, so it must be added back once.`, true),
          err(hundredth(100 - (union - 2 * all)), 'Took away the all-three share instead of adding it.', 'In the formula the all-three term is added: + P(A ∩ B ∩ C).'),
          err(hundredth(union), 'Found the probability of at least one.', 'None is the complement of at least one.'),
          err(hundredth(100 - all), 'Took “none” as “not all three”.', '“Not all three” includes those who use one or two of them.'),
        ]
      : [
          err(hundredth(union - all), 'Forgot to add back the share that uses all three.', `A + B + C counts the all-three group 3 times and the pair terms take it away 3 times, so it must be added back once.`, true),
          err(hundredth(union - 2 * all), 'Took away the all-three share instead of adding it.', 'In the formula the all-three term is added: + P(A ∩ B ∩ C).'),
          err(hundredth(100 - union), 'Found the probability of none.', 'At least one is the complement of none.'),
          err(hundredth(A + B + C - AB - BC - CA + 2 * all), 'Added back the all-three share twice.', 'It is added back once.'),
          err(hundredth(A + B + C), 'Added the three single shares.', 'People who use two or three of them are counted more than once.'),
        ];
    const rows = [
      [x, `${A}%`],
      [y, `${B}%`],
      [z, `${C}%`],
      [`${x} and ${y}`, `${AB}%`],
      [`${y} and ${z}`, `${BC}%`],
      [`${z} and ${x}`, `${CA}%`],
      ['all three', `${all}%`],
    ];
    const want = askNone ? 'none of the three' : 'at least one of the three';
    const text = rng.pick([
      `A survey by ${who} records which of three ${kind === 'Course' ? 'short courses' : kind === 'Sport' ? 'sports' : kind === 'App' ? 'apps' : 'newspapers'} people use or follow, as percentages of all those surveyed. One person is picked at random. What is the probability that the person uses or follows ${want}?`,
      `The table gives the percentages of people in ${who}’s survey who use or follow each choice and each combination. For one person picked at random, find the probability of ${want}.`,
    ]);
    return fractionMcq(rng, {
      prompt: rich(text, [table([kind, 'Share of people'], rows)]),
      conventions: ['A pair figure includes those who also use the third; everyone is equally likely to be picked.', 'Give the probability as a decimal to two places.'],
      hints: ['P(A ∪ B ∪ C) = P(A) + P(B) + P(C) − P(A ∩ B) − P(B ∩ C) − P(C ∩ A) + P(A ∩ B ∩ C).', askNone ? 'None = 1 − P(at least one).' : 'Check by filling a three-circle diagram from the middle outwards.'],
      working: [
        { title: 'At least one', text: `${p2(A)} + ${p2(B)} + ${p2(C)} − ${p2(AB)} − ${p2(BC)} − ${p2(CA)} + ${p2(all)} = ${p2(union)}` },
        ...(askNone ? [{ title: 'None', text: `1 − ${p2(union)} = ${p2(100 - union)}` }] : []),
      ],
      explanation: `The addition theorem for three events gives P(at least one) = ${p2(union)}${askNone ? `, so P(none) = ${p2(100 - union)}` : ''}.`,
      answer,
      errors,
      show: TWO_DP,
    });
  }),
  verify(q) {
    const v = (r: number) => Math.round((cellValue(cellsOf(q, r)[1])?.toNumber() ?? NaN) * 100);
    const [A, B, C, AB, BC, CA, all] = [0, 1, 2, 3, 4, 5, 6].map(v) as number[];
    // Regions of the three-circle diagram, filled from the middle outwards.
    const ab = (AB ?? 0) - (all ?? 0);
    const bc = (BC ?? 0) - (all ?? 0);
    const ca = (CA ?? 0) - (all ?? 0);
    const oa = (A ?? 0) - ab - ca - (all ?? 0);
    const ob = (B ?? 0) - ab - bc - (all ?? 0);
    const oc = (C ?? 0) - bc - ca - (all ?? 0);
    const regions = [ab, bc, ca, oa, ob, oc, all ?? 0];
    if (regions.some((r) => !Number.isFinite(r) || r < 0)) return false;
    const atLeastOne = regions.reduce((s, r) => s + r, 0);
    const want = /none of the three/.test(q.prompt.text) ? 100 - atLeastOne : atLeastOne;
    return showsExactly(q, TWO_DP, frac(want, 100));
  },
};
