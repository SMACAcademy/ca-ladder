/**
 * Q15 odd-one-out templates (c8): a number that lacks the property the other three share, a
 * letter-and-number pair whose number does not match its letter's place, and a pair of numbers that
 * breaks the rule linking the other three pairs. The question never names the property; the
 * explanation does. A set is kept only when no common property singles out any item but the
 * answer (`onlyOdd` in Q15.shared), and each verify repeats that check on the printed items after
 * finding the shared property again by a different route.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  NUMBER_PROPERTIES,
  POSITIONS,
  answerText,
  err,
  isCube,
  isPrime,
  isSquare,
  letterAt,
  mcqMeta,
  onlyOdd,
  pos,
  smallestFactor,
  textMcq,
  withRetries,
} from './Q15.shared';

const ODD_LEADS = ['Which is the odd one out', 'Which of these does not belong with the others', 'Find the odd one out'];

/** The items printed after the last ': ' of a prompt. */
const itemsIn = (text: string) => text.slice(text.lastIndexOf(': ') + 2).split(', ');

const ordinal = (n: number) => {
  const tens = n % 100;
  const unit = n % 10;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${unit === 1 ? 'st' : unit === 2 ? 'nd' : unit === 3 ? 'rd' : 'th'}`;
};

// ---------------------------------------------------------------- c8 easy: numbers

type Kind = 'prime' | 'square' | 'cube';

const PRIME_POOL = [13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
/** Odd composites that are easily taken for primes. */
const LOOKS_PRIME = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93];
const SQUARE_POOL = [16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225, 256, 289, 324, 361];
const NEAR_SQUARE = [24, 35, 48, 50, 63, 65, 80, 82, 99, 120, 122, 143, 168, 170, 195, 224, 226, 255, 288, 290, 323];
const CUBE_POOL = [27, 64, 125, 216, 343, 512, 729];
const NEAR_CUBE = [26, 28, 63, 65, 124, 126, 215, 217, 342, 344, 511, 513, 728, 730, 100, 200, 400, 600, 900];

const PROPERTY_OF: Record<Kind, { name: string; has: (n: number) => boolean }> = {
  prime: { name: 'a prime number', has: isPrime },
  square: { name: 'a perfect square', has: isSquare },
  cube: { name: 'a perfect cube', has: isCube },
};

function whyHas(kind: Kind, n: number): string {
  if (kind === 'prime') return `${n} has no factor other than 1 and itself, so it is prime.`;
  if (kind === 'square') return `${n} = ${Math.round(Math.sqrt(n))}², a perfect square.`;
  return `${n} = ${Math.round(Math.cbrt(n))}³, a perfect cube.`;
}

function whyLacks(kind: Kind, n: number): string {
  if (kind === 'prime') return `${n} = ${smallestFactor(n)} × ${n / smallestFactor(n)}`;
  if (kind === 'square') return `${Math.floor(Math.sqrt(n))}² = ${Math.floor(Math.sqrt(n)) ** 2} and ${Math.floor(Math.sqrt(n)) + 1}² = ${(Math.floor(Math.sqrt(n)) + 1) ** 2}, so ${n} is not a square`;
  const r = Math.floor(Math.cbrt(n + 0.5));
  return `${r}³ = ${r ** 3} and ${r + 1}³ = ${(r + 1) ** 3}, so ${n} is not a cube`;
}

export const oddNumberOutTemplate: Template<McqQuestion> = {
  ...mcqMeta('odd-number-out', 'c8', 'easy'),
  generate: withRetries((rng) => {
    const kind = rng.pick<Kind>(['prime', 'square', 'cube']);
    const [pool, odds] = kind === 'prime' ? [PRIME_POOL, LOOKS_PRIME] : kind === 'square' ? [SQUARE_POOL, NEAR_SQUARE] : [CUBE_POOL, NEAR_CUBE];
    const fits = rng.shuffle(pool).slice(0, 3);
    const odd = rng.pick(odds);
    if (fits.includes(odd)) return null;
    const items = rng.shuffle([...fits, odd]);
    if (!onlyOdd(items, items.indexOf(odd), NUMBER_PROPERTIES)) return null;
    const prop = PROPERTY_OF[kind];
    const largest = Math.max(...fits);
    return textMcq(rng, {
      prompt: rich(`${rng.pick(ODD_LEADS)}: ${items.join(', ')}`),
      conventions: ['Exactly one number lacks a property that the other three share.'],
      hints: ['Test each number for being prime, a perfect square or a perfect cube.', 'Three of the numbers share one of these properties.'],
      working: [
        { title: 'The three', text: fits.map((n) => (kind === 'prime' ? `${n} is prime` : whyHas(kind, n).replace(/, a perfect (square|cube)\.$/, ''))).join('; ') },
        { title: 'The odd one', text: whyLacks(kind, odd) },
      ],
      explanation: `${fits.join(', ')} are each ${prop.name}; ${odd} is not (${whyLacks(kind, odd)}), so ${odd} is the odd one out.`,
      correct: String(odd),
      errors: fits.map((n) =>
        n === largest
          ? err(String(n), `Took ${n} to be the one that is not ${prop.name}.`, whyHas(kind, n), true)
          : err(String(n), `Took ${n} to be the one that is not ${prop.name}.`, whyHas(kind, n)),
      ),
    });
  }, 60),
  verify(q) {
    const items = itemsIn(q.prompt.text).map(Number);
    const answer = Number(answerText(q));
    const at = items.indexOf(answer);
    if (items.length !== 4 || at < 0) return false;
    const rest = items.filter((_, i) => i !== at);
    // Second route: the shared property is found by trial division and root tests.
    const shared = [isPrime, isSquare, isCube].find((f) => rest.every(f) && !f(answer));
    return shared !== undefined && onlyOdd(items, at, NUMBER_PROPERTIES);
  },
};

// ---------------------------------------------------------------- c8 medium: letter and number pairs

interface Pair {
  letter: string;
  n: number;
}

const pairText = (p: Pair) => `${p.letter}${p.n}`;
const readPair = (t: string): Pair => ({ letter: t[0] ?? '', n: Number(t.slice(1)) });

const PAIR_PROPS: { has(p: Pair): boolean }[] = [
  ...[1, 2, 3].flatMap((m) => [-2, -1, 0, 1, 2].map((k) => ({ has: (p: Pair) => p.n === m * pos(p.letter) + k }))),
  ...[1, 2].map((m) => ({ has: (p: Pair) => p.n === m * (27 - pos(p.letter)) })),
  { has: (p: Pair) => 'AEIOU'.includes(p.letter) },
  { has: (p: Pair) => pos(p.letter) <= 13 },
  { has: (p: Pair) => p.n % 2 === 0 },
  { has: (p: Pair) => p.n % 3 === 0 },
  { has: (p: Pair) => p.n % 5 === 0 },
  { has: (p: Pair) => p.n >= 10 },
];

export const oddLetterNumberPairTemplate: Template<McqQuestion> = {
  ...mcqMeta('odd-letter-number-pair', 'c8', 'medium', 2),
  generate: withRetries((rng) => {
    const m = rng.pick([1, 1, 2, 3]);
    const ps = rng.shuffle(Array.from({ length: 22 }, (_, i) => i + 3)).slice(0, 4).sort((a, b) => a - b);
    const oddAt = rng.int(0, 3);
    const slip = rng.pick([-1, 1]);
    const items: Pair[] = ps.map((p, i) => ({ letter: letterAt(p), n: m * (i === oddAt ? p + slip : p) }));
    const order = rng.shuffle([0, 1, 2, 3]);
    const shown = order.map((i) => items[i] as Pair);
    const odd = items[oddAt] as Pair;
    if (!onlyOdd(shown, shown.indexOf(odd), PAIR_PROPS)) return null;
    const rule = m === 1 ? 'the place of the letter' : `${m} × the place of the letter`;
    const fits = shown.filter((p) => p !== odd);
    const largest = fits.reduce((x, y) => (pos(y.letter) > pos(x.letter) ? y : x));
    const value = (p: Pair) => (m === 1 ? `${p.n} is its place` : `${m} × ${pos(p.letter)} = ${m * pos(p.letter)}`);
    return textMcq(rng, {
      prompt: rich(`${rng.pick(ODD_LEADS)}: ${shown.map(pairText).join(', ')}`),
      conventions: [POSITIONS, 'In three of the items the number is found from the place of the letter by the same rule.'],
      hints: ['Write the place of each letter in the alphabet.', 'Compare each number with the place of its letter.'],
      working: [
        { title: 'Places', text: shown.map((p) => `${p.letter} = ${pos(p.letter)}`).join(', ') },
        { title: 'The rule', text: `the number is ${rule}: ${fits.map((p) => `${pairText(p)} (${value(p)})`).join(', ')}` },
        { title: 'The odd one', text: `${odd.letter} is the ${ordinal(pos(odd.letter))} letter, so it should have ${m * pos(odd.letter)}, not ${odd.n}` },
      ],
      explanation: `In ${fits.map(pairText).join(', ')} the number is ${rule}. ${odd.letter} is the ${ordinal(pos(odd.letter))} letter, so ${pairText(odd)} breaks the rule: it should be ${odd.letter}${m * pos(odd.letter)}.`,
      correct: pairText(odd),
      errors: fits.map((p) =>
        p === largest
          ? err(pairText(p), `Miscounted the place of ${p.letter}.`, `${p.letter} is the ${ordinal(pos(p.letter))} letter, so ${pairText(p)} fits: ${value(p)}.`, true)
          : err(pairText(p), `Miscounted the place of ${p.letter}.`, `${p.letter} is the ${ordinal(pos(p.letter))} letter, so ${pairText(p)} fits: ${value(p)}.`),
      ),
    });
  }, 60),
  verify(q) {
    const shown = itemsIn(q.prompt.text).map(readPair);
    const answer = answerText(q);
    const at = shown.findIndex((p) => pairText(p) === answer);
    if (shown.length !== 4 || at < 0) return false;
    const rest = shown.filter((_, i) => i !== at);
    const odd = shown[at] as Pair;
    // Second route: the ratio of number to place is the same whole number for the other three, and different for the answer.
    const ratios = rest.map((p) => p.n / pos(p.letter));
    const m = ratios[0] ?? NaN;
    const shared = Number.isInteger(m) && ratios.every((r) => r === m) && odd.n !== m * pos(odd.letter);
    return shared && onlyOdd(shown, at, PAIR_PROPS);
  },
};

// ---------------------------------------------------------------- c8 complex: pairs of numbers

interface Relation {
  name: string;
  of(a: number): number;
  show(a: number): string;
}

const RELATIONS: Relation[] = [
  { name: 'the square of the first', of: (a) => a * a, show: (a) => `${a}² = ${a * a}` },
  { name: 'the cube of the first', of: (a) => a ** 3, show: (a) => `${a}³ = ${a ** 3}` },
  { name: 'the square of the first, plus 1', of: (a) => a * a + 1, show: (a) => `${a}² + 1 = ${a * a + 1}` },
  { name: 'the square of the first, less 1', of: (a) => a * a - 1, show: (a) => `${a}² − 1 = ${a * a - 1}` },
  { name: 'the first times the next number', of: (a) => a * (a + 1), show: (a) => `${a} × ${a + 1} = ${a * (a + 1)}` },
  { name: 'the cube of the first, plus 1', of: (a) => a ** 3 + 1, show: (a) => `${a}³ + 1 = ${a ** 3 + 1}` },
];

type NumPair = [number, number];
const numPairText = ([a, b]: NumPair) => `(${a}, ${b})`;

const NUM_PAIR_PROPS: { has(p: NumPair): boolean }[] = [
  ...RELATIONS.map((r) => ({ has: ([a, b]: NumPair) => b === r.of(a) })),
  { has: ([a, b]: NumPair) => b === 2 * a },
  { has: ([a, b]: NumPair) => b === a * a + a + 1 },
  { has: ([, b]: NumPair) => b % 2 === 0 },
  { has: ([, b]: NumPair) => isPrime(b) },
  { has: ([, b]: NumPair) => isSquare(b) },
  { has: ([, b]: NumPair) => isCube(b) },
];

export const oddPairOutTemplate: Template<McqQuestion> = {
  ...mcqMeta('odd-pair-out', 'c8', 'complex'),
  generate: withRetries((rng) => {
    const rel = rng.pick(RELATIONS);
    const cubic = rel.name.includes('cube');
    const firsts = rng.shuffle(Array.from({ length: cubic ? 8 : 14 }, (_, i) => i + 3)).slice(0, 4).sort((x, y) => x - y);
    const oddAt = rng.int(0, 3);
    const slip = rng.pick([-2, -1, 1, 2]);
    const pairs: NumPair[] = firsts.map((a, i) => [a, rel.of(a) + (i === oddAt ? slip : 0)]);
    const odd = pairs[oddAt] as NumPair;
    const shown = rng.shuffle(pairs);
    if (!onlyOdd(shown, shown.indexOf(odd), NUM_PAIR_PROPS)) return null;
    const fits = shown.filter((p) => p !== odd);
    const largest = fits.reduce((x, y) => (y[0] > x[0] ? y : x));
    return textMcq(rng, {
      prompt: rich(`${rng.pick(['Which pair is the odd one out', 'Which pair does not follow the same rule as the others', 'Find the odd pair'])}: ${shown.map(numPairText).join(', ')}`),
      conventions: ['In three of the pairs the second number is found from the first by the same rule.'],
      hints: ['Compare each second number with the square and the cube of the first.', 'Look for a rule that fits three pairs exactly.'],
      working: [
        { title: 'The rule', text: `the second number is ${rel.name}: ${fits.map((p) => rel.show(p[0])).join('; ')}` },
        { title: 'The odd pair', text: `${rel.show(odd[0])}, but the pair has ${odd[1]}` },
      ],
      explanation: `In ${fits.map(numPairText).join(', ')} the second number is ${rel.name}. For ${numPairText(odd)} that rule gives ${rel.of(odd[0])}, not ${odd[1]}, so it is the odd one out.`,
      correct: numPairText(odd),
      errors: fits.map((p) =>
        p === largest
          ? err(numPairText(p), `Worked out the rule wrongly for ${numPairText(p)}, the pair with the largest numbers.`, `${rel.show(p[0])}, so ${numPairText(p)} fits.`, true)
          : err(numPairText(p), `Worked out the rule wrongly for ${numPairText(p)}.`, `${rel.show(p[0])}, so ${numPairText(p)} fits.`),
      ),
    });
  }, 60),
  verify(q) {
    const pairs = [...q.prompt.text.matchAll(/\((\d+), (\d+)\)/g)].map((m) => [Number(m[1]), Number(m[2])] as NumPair);
    const answer = answerText(q);
    const at = pairs.findIndex((p) => numPairText(p) === answer);
    if (pairs.length !== 4 || at < 0) return false;
    const rest = pairs.filter((_, i) => i !== at);
    const odd = pairs[at] as NumPair;
    // Second route: search the common rules for one that the three other pairs all follow and the answer breaks.
    const shared = RELATIONS.some((r) => rest.every(([a, b]) => b === r.of(a)) && odd[1] !== r.of(odd[0]));
    return shared && onlyOdd(pairs, at, NUM_PAIR_PROPS);
  },
};
