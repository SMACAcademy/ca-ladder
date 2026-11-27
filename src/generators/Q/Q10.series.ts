/**
 * Q10 special series templates (c8): sums of the first n natural, odd and even numbers, of squares
 * and cubes, of products k(k + c), and of squares or cubes over a range. Each verify adds the terms
 * written in the prompt one by one instead of using the closed forms.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { sumCubes, sumNatural, sumSquares } from '@/engine/math/progression';
import type { Template } from '../api';
import { COUNT, answerValue, count, err, mcqMeta, numericMcq, ordinal, person, withRetries, type McqBody } from './Q10.shared';

const SUP: Record<2 | 3, string> = { 2: '²', 3: '³' };
const powerName: Record<2 | 3, string> = { 2: 'squares', 3: 'cubes' };
const powerSumOf = (p: 2 | 3, n: number) => (p === 2 ? sumSquares(n) : sumCubes(n));

/** Read '5² + 6² + … + 20²' or '1³ + 2³ + … + 9³' back as [first, last, power]. */
function powerSeries(text: string): [number, number, 2 | 3] | null {
  const m = /(\d+)([²³]) \+ (?:\d+[²³] \+ )*… \+ (\d+)[²³]/.exec(text);
  if (!m) return null;
  return [Number(m[1]), Number(m[3]), m[2] === '²' ? 2 : 3];
}

function addPowers(first: number, last: number, p: number): number {
  let s = 0;
  for (let k = first; k <= last; k++) s += k ** p;
  return s;
}

// ---------------------------------------------------------------- c8: squares and cubes from 1

export const powerSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-squares-or-cubes', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.pick<2 | 3>([2, 3]);
    const n = rng.int(6, 12);
    const sup = SUP[p];
    const series = `1${sup} + 2${sup} + 3${sup} + … + ${n}${sup}`;
    const ans = powerSumOf(p, n);
    const text = rng.pick([`Find the value of ${series}.`, `What is the sum ${series}?`, `${person(rng)} adds the ${powerName[p]} of the whole numbers from 1 to ${n}: ${series}. What total is obtained?`]);
    const half = n * (n + 1);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['Every whole number from 1 to the last one shown is included.'],
      hints: p === 2 ? ['1² + 2² + … + n² = n(n + 1)(2n + 1) ÷ 6.'] : ['1³ + 2³ + … + n³ = [n(n + 1) ÷ 2]².'],
      working:
        p === 2
          ? [{ title: 'Sum of squares', text: `${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${count(ans)}` }]
          : [
              { title: 'Sum of the numbers', text: `${n} × ${n + 1} ÷ 2 = ${half / 2}` },
              { title: 'Sum of cubes', text: `${half / 2}² = ${count(ans)}` },
            ],
      explanation:
        p === 2
          ? `With n = ${n}, n(n + 1)(2n + 1) ÷ 6 = ${count(ans)}.`
          : `The sum of the first ${n} cubes is the square of the sum of the first ${n} numbers: ${half / 2}² = ${count(ans)}.`,
      answer: ans,
      errors:
        p === 2
          ? [
              err(sumCubes(n), 'Used the rule for the sum of cubes.', 'The sum of squares is n(n + 1)(2n + 1) ÷ 6; [n(n + 1) ÷ 2]² adds cubes.', true),
              err((n * (n + 1) * (2 * n + 1)) / 3, 'Divided by 3 instead of 6.', 'The rule divides n(n + 1)(2n + 1) by 6.'),
              err(sumSquares(n - 1), `Stopped at ${n - 1}${sup}.`, `The last term, ${n}${sup}, is included.`),
            ]
          : [
              err(sumSquares(n), 'Used the rule for the sum of squares.', 'The sum of cubes is [n(n + 1) ÷ 2]²; n(n + 1)(2n + 1) ÷ 6 adds squares.', true),
              err((half * half) / 2, 'Halved n(n + 1) after squaring instead of before.', `[n(n + 1) ÷ 2]² = n²(n + 1)² ÷ 4, not ÷ 2.`),
              err(sumCubes(n - 1), `Stopped at ${n - 1}${sup}.`, `The last term, ${n}${sup}, is included.`),
              err(half / 2, 'Forgot to square.', 'The sum of cubes is the square of n(n + 1) ÷ 2.'),
            ],
      format: COUNT,
    });
  }),
  verify(q) {
    const s = powerSeries(q.prompt.text);
    if (s === null) return false;
    return answerValue(q) === addPowers(s[0], s[1], s[2]);
  },
};

// ---------------------------------------------------------------- c8: natural, odd and even numbers

type Kind = 'natural' | 'odd' | 'even';

export const sumFirstTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-first-n', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<Kind>(['natural', 'odd', 'even']);
    const n = rng.int(15, 60);
    const first = kind === 'even' ? 2 : 1;
    const step = kind === 'natural' ? 1 : 2;
    const last = kind === 'natural' ? n : kind === 'odd' ? 2 * n - 1 : 2 * n;
    const series = `${first} + ${first + step} + ${first + 2 * step} + … + ${last}`;
    const what = kind === 'natural' ? 'whole numbers from 1' : kind === 'odd' ? 'odd numbers from 1' : 'even numbers from 2';
    const text = rng.pick([`Find the sum ${series}.`, `What do the ${what} to ${last} add up to? That is, find ${series}.`]);
    const ans = kind === 'natural' ? sumNatural(n) : kind === 'odd' ? n * n : n * (n + 1);
    const hints: Record<Kind, string> = {
      natural: '1 + 2 + … + n = n(n + 1) ÷ 2.',
      odd: 'The sum of the first n odd numbers is n².',
      even: 'The sum of the first n even numbers is n(n + 1).',
    };
    const working: Record<Kind, string> = {
      natural: `${n} × ${n + 1} ÷ 2 = ${count(ans)}`,
      odd: `${last} is the ${ordinal(n)} odd number, (${last} + 1) ÷ 2 = ${n}; ${n}² = ${count(ans)}`,
      even: `${last} is the ${ordinal(n)} even number, ${last} ÷ 2 = ${n}; ${n} × ${n + 1} = ${count(ans)}`,
    };
    const errors = {
      natural: [
        err((n * (n - 1)) / 2, 'Used n − 1 in place of n + 1.', 'The rule is n(n + 1) ÷ 2.', true),
        err(n * (n + 1), 'Did not halve.', 'n(n + 1) is twice the sum.'),
        err(n * n, 'Used the rule for odd numbers.', 'n² adds the first n odd numbers.'),
      ],
      odd: [
        err((n - 1) * (n - 1), `Counted the terms as (${last} − 1) ÷ 2 = ${n - 1}.`, `The number of odd numbers up to ${last} is (${last} + 1) ÷ 2 = ${n}.`, true),
        err((last * (last + 1)) / 2, `Added every whole number up to ${last}.`, 'Only the odd numbers are added.'),
        err(n * (n + 1), 'Used the rule for even numbers.', 'The first n odd numbers add up to n².'),
      ],
      even: [
        err(n * n, 'Used the rule for odd numbers.', 'The first n even numbers add up to n(n + 1).', true),
        err((last * (last + 1)) / 2, `Added every whole number up to ${last}.`, 'Only the even numbers are added.'),
        err(sumNatural(n), 'Used the rule for 1 + 2 + … + n.', 'Each even number is twice the matching whole number, so the sum is doubled: n(n + 1).'),
      ],
    };
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [`The terms rise by ${step} each time.`],
      hints: [kind === 'natural' ? 'The terms form an AP with a = 1 and d = 1.' : `Find how many terms there are first: the last term is the n-th ${kind} number.`, hints[kind]],
      working: [{ title: 'Sum', text: working[kind] }],
      explanation: `There are ${n} terms, so the sum is ${count(ans)}.`,
      answer: ans,
      errors: errors[kind],
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /(\d+) \+ (\d+) \+ (\d+) \+ … \+ (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const first = Number(m[1]);
    const step = Number(m[2]) - first;
    const last = Number(m[4]);
    let s = 0;
    for (let k = first; k <= last; k += step) s += k;
    return answerValue(q) === s;
  },
};

// ---------------------------------------------------------------- c8: products k(k + c)

export const productSeriesTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-k-times-k-plus-c', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = rng.int(1, 3);
    const n = rng.int(6, 15);
    const series = `1 × ${1 + c} + 2 × ${2 + c} + 3 × ${3 + c} + … + ${n} × ${n + c}`;
    const ans = sumSquares(n) + c * sumNatural(n);
    const text = rng.pick([`Find the sum ${series}.`, `What is the value of ${series}?`]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [`The k-th term is k × (k + ${c}), for k = 1 to ${n}.`],
      hints: [`k(k + ${c}) = k² + ${c === 1 ? '' : c}k, so the sum splits into Σk² and ${c === 1 ? '' : `${c} × `}Σk.`, 'Σk² = n(n + 1)(2n + 1) ÷ 6 and Σk = n(n + 1) ÷ 2.'],
      working: [
        { title: 'Squares', text: `${n} × ${n + 1} × ${2 * n + 1} ÷ 6 = ${count(sumSquares(n))}` },
        { title: 'Numbers', text: `${c} × ${n} × ${n + 1} ÷ 2 = ${count(c * sumNatural(n))}` },
        { title: 'Sum', text: `${count(sumSquares(n))} + ${count(c * sumNatural(n))} = ${count(ans)}` },
      ],
      explanation: `Each term is k² + ${c === 1 ? '' : c}k, so the sum is the sum of squares, ${count(sumSquares(n))}, plus ${c === 1 ? '' : `${c} times `}the sum of the numbers: ${count(ans)}.`,
      answer: ans,
      errors: [
        err(sumSquares(n), 'Added only the k² parts.', `Each term also has ${c === 1 ? 'a k' : `a ${c}k`} part.`, true),
        err(sumSquares(n) + c * n, `Added ${c} for each term instead of ${c === 1 ? 'k' : `${c}k`}.`, `The extra part of the k-th term is ${c === 1 ? 'k' : `${c}k`}, which grows with k.`),
        err(sumSquares(n - 1) + c * sumNatural(n - 1), `Stopped at ${n - 1} × ${n - 1 + c}.`, `The last term, ${n} × ${n + c}, is included.`),
        err(sumNatural(n) * (sumNatural(n) + c * n), 'Multiplied the sum of k by the sum of (k + c).', 'A sum of products is not the product of the sums.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /1 × (\d+) \+ .* \+ (\d+) × (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const c = Number(m[1]) - 1;
    const n = Number(m[2]);
    let s = 0;
    for (let k = 1; k <= n; k++) s += k * (k + c);
    return answerValue(q) === s;
  },
};

// ---------------------------------------------------------------- c8: squares or cubes over a range

export const powerRangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-powers-from-m', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.pick<2 | 3>([2, 3]);
    const m = rng.int(5, 15);
    const n = rng.int(m + 5, Math.min(m + 15, p === 3 ? 25 : 30));
    const sup = SUP[p];
    const series = `${m}${sup} + ${m + 1}${sup} + … + ${n}${sup}`;
    const S = (k: number) => powerSumOf(p, k);
    const ans = S(n) - S(m - 1);
    const text = rng.pick([`Find the value of ${series}.`, `What is the sum ${series}?`]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['Every whole number from the first to the last one shown is included.'],
      hints: [`Sum from ${m} to ${n} = (sum from 1 to ${n}) − (sum from 1 to ${m - 1}).`, p === 2 ? '1² + … + n² = n(n + 1)(2n + 1) ÷ 6.' : '1³ + … + n³ = [n(n + 1) ÷ 2]².'],
      working: [
        { title: `From 1 to ${n}`, text: count(S(n)) },
        { title: `From 1 to ${m - 1}`, text: count(S(m - 1)) },
        { title: 'Difference', text: `${count(S(n))} − ${count(S(m - 1))} = ${count(ans)}` },
      ],
      explanation: `Taking the ${powerName[p]} from 1 to ${m - 1} away from those from 1 to ${n} leaves ${m}${sup} to ${n}${sup}: ${count(ans)}.`,
      answer: ans,
      errors: [
        err(S(n) - S(m), `Took away the sum up to ${m}.`, `That removes ${m}${sup} as well; take away the sum up to ${m - 1}.`, true),
        err(S(n), 'Added from 1 instead of from the first term shown.', `The series starts at ${m}${sup}.`),
        err(S(n - m + 1), `Added the ${powerName[p]} from 1 to ${n - m + 1}, the number of terms.`, `The terms are ${m}${sup} to ${n}${sup}, not 1${sup} to ${n - m + 1}${sup}.`),
        err(S(n) - S(m - 2), `Took away the sum up to ${m - 2}.`, `That leaves ${m - 1}${sup} in; take away the sum up to ${m - 1}.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const s = powerSeries(q.prompt.text);
    if (s === null) return false;
    return answerValue(q) === addPowers(s[0], s[1], s[2]);
  },
};
