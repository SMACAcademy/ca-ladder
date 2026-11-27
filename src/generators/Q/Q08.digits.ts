/**
 * Q08 templates on numbers formed from digits (c8): even numbers, zero among the digits, a lower
 * limit, numbers of mixed lengths, and the sum of all the numbers. Each verify builds every number
 * from the printed digits and tests it.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  LEADING_ZERO,
  P,
  WORD_FOR,
  count,
  countArrangements,
  countMcq,
  digitsIn,
  err,
  fact,
  lengthIn,
  mcqMeta,
  product,
  shows,
  walk,
  withRetries,
  type McqBody,
} from './Q08.shared';

/** `n` different digits drawn from `from`, in rising order. */
function digitSet(rng: Rng, n: number, from: readonly number[]): number[] {
  return rng.shuffle(from).slice(0, n).sort((a, b) => a - b);
}

const NO_ZERO = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const NO_REPEAT = 'No digit is repeated in a number.';

// ---------------------------------------------------------------- c8: even numbers

export const evenNumbersTemplate: Template<McqQuestion> = {
  ...mcqMeta('even-numbers-from-digits', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 6);
    const digits = digitSet(rng, n, NO_ZERO);
    const e = digits.filter((d) => d % 2 === 0).length;
    if (e < 2 || e === n) return null;
    const answer = e * P(n - 1, 2);
    return countMcq(rng, {
      prompt: rich(`How many three-digit even numbers can be formed from the digits ${digits.join(', ')}?`),
      conventions: [NO_REPEAT],
      hints: ['Fill the units place first, because an even number ends in an even digit.', `Then fill the other two places from the ${n - 1} digits left.`],
      working: [
        { title: 'Units place', text: `${e} even digits` },
        { title: 'Other two places', text: `${n - 1}P2 = ${product(n - 1, 2)} = ${P(n - 1, 2)}` },
        { title: 'Both', text: `${e} × ${P(n - 1, 2)} = ${count(answer)}` },
      ],
      explanation: `The last digit has ${e} choices, and the other two places fill from ${n - 1} digits in ${P(n - 1, 2)} ways: ${count(answer)}.`,
      answer,
      errors: [
        err(P(n, 3), 'Ignored the word even.', `${n}P3 counts every three-digit number, odd ones as well.`, true),
        err(e * P(n, 2), 'Did not take the units digit out of the rest.', 'A digit used in the units place cannot be used again.'),
        err((n - e) * P(n - 1, 2), 'Counted the odd numbers.', 'An even number must end in an even digit.'),
        err(e * n * n, 'Allowed the digits to repeat.', 'No digit may be used twice in a number.'),
      ],
    });
  }, 40),
  verify(q) {
    const digits = digitsIn(q.prompt.text);
    return shows(q, countArrangements(digits, 3, (s) => s.length < 3 || Number(s[2]) % 2 === 0));
  },
};

// ---------------------------------------------------------------- c8: zero among the digits

export const withZeroTemplate: Template<McqQuestion> = {
  ...mcqMeta('numbers-with-zero-among-digits', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 7);
    const r = rng.int(3, 4);
    const digits = [0, ...digitSet(rng, n - 1, NO_ZERO)];
    if (n === 5 && r === 4 && digits.join('') === '01234') return null;
    const answer = (n - 1) * P(n - 1, r - 1);
    return countMcq(rng, {
      prompt: rich(`How many ${WORD_FOR[r] ?? r}-digit numbers can be formed from the digits ${digits.join(', ')}?`),
      conventions: [NO_REPEAT, LEADING_ZERO],
      hints: ['Fill the first place first: it cannot be 0.', `After that, 0 is allowed, so ${n - 1} digits are left for the other ${r - 1} places.`],
      working: [
        { title: 'First place', text: `${n - 1} choices (any digit but 0)` },
        { title: `Other ${r - 1} places`, text: `${n - 1}P${r - 1} = ${count(P(n - 1, r - 1))}` },
        { title: 'Both', text: `${n - 1} × ${count(P(n - 1, r - 1))} = ${count(answer)}` },
      ],
      explanation: `The first digit cannot be 0, which leaves ${n - 1} choices; then ${n - 1} digits, now including 0, fill the rest in ${n - 1}P${r - 1} ways: ${count(answer)}.`,
      answer,
      errors: [
        err(P(n, r), 'Let the number begin with 0.', `${n}P${r} includes strings such as 0 followed by other digits, which are not ${WORD_FOR[r] ?? r}-digit numbers.`, true),
        err(P(n - 1, r), 'Left 0 out altogether.', 'Only the first place bars 0. It can sit in any other place.'),
        err((n - 1) * P(n, r - 1), 'Did not take the first digit out of the rest.', 'A digit already used cannot be used again.'),
        err((n - 2) * P(n - 1, r - 1), 'Barred 0 from the last place as well.', 'Only the first place bars 0. A number can end in 0.'),
      ],
    });
  }, 40),
  verify(q) {
    const digits = digitsIn(q.prompt.text);
    return shows(q, countArrangements(digits, lengthIn(q.prompt.text), (s) => s[0] !== '0'));
  },
};

// ---------------------------------------------------------------- c8: greater than a limit

export const aboveLimitTemplate: Template<McqQuestion> = {
  ...mcqMeta('numbers-above-a-limit', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 6);
    const digits = digitSet(rng, n, NO_ZERO);
    const t = rng.pick(digits.slice(1));
    const f = digits.filter((d) => d >= t).length;
    const limit = t * 1000;
    if (f === n || `${digits.join('')}-${t}` === '34567-5' || `${digits.join('')}-${t}` === '35789-7') return null;
    const answer = f * P(n - 1, 3);
    return countMcq(rng, {
      prompt: rich(`How many four-digit numbers greater than ${count(limit)} can be formed from the digits ${digits.join(', ')}?`),
      conventions: [NO_REPEAT],
      hints: [`Only the first digit decides this: it must be ${t} or more.`, `Each first digit leaves ${n - 1} digits for 3 places.`],
      working: [
        { title: 'First digit', text: `${digits.filter((d) => d >= t).join(', ')}: ${f} choices` },
        { title: 'Other 3 places', text: `${n - 1}P3 = ${product(n - 1, 3)} = ${P(n - 1, 3)}` },
        { title: 'Both', text: `${f} × ${P(n - 1, 3)} = ${count(answer)}` },
      ],
      explanation: `Numbers starting with ${t} or more are all greater than ${count(limit)}, since no zero is used: ${f} × ${n - 1}P3 = ${count(answer)}.`,
      answer,
      errors: [
        err(P(n, 4), 'Ignored the limit.', `${n}P4 includes numbers below ${count(limit)}.`, true),
        err((f - 1) * P(n - 1, 3), `Left out numbers starting with ${t}.`, `With no zero, a number starting with ${t} is above ${count(limit)}.`),
        err((n - f) * P(n - 1, 3), 'Counted the numbers below the limit.', 'That is the opposite condition.'),
        err(f * P(n, 3), 'Did not take the first digit out of the rest.', 'A digit already used cannot be used again.'),
      ],
    });
  }, 40),
  verify(q) {
    const digits = digitsIn(q.prompt.text);
    const limit = Number(/greater than ([\d,]+)/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    let found = 0;
    walk(digits, 4, (s) => {
      if (Number(s.join('')) > limit) found += 1;
    });
    return shows(q, found);
  },
};

// ---------------------------------------------------------------- c8: mixed lengths

export const anyLengthTemplate: Template<McqQuestion> = {
  ...mcqMeta('numbers-of-mixed-lengths', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const digits = digitSet(rng, 5, NO_ZERO);
    if (digits.join('') === '12345') return null;
    const t = rng.pick(digits.slice(1));
    const f = digits.filter((d) => d >= t).length;
    if (f === 5) return null;
    const limit = t * 1000;
    const four = f * P(4, 3);
    const answer = fact(5) + four;
    return countMcq(rng, {
      prompt: rich(`How many numbers greater than ${count(limit)} can be formed using some or all of the digits ${digits.join(', ')}?`),
      conventions: [NO_REPEAT],
      hints: ['Numbers of three digits or fewer are too small. Count the five-digit numbers and the four-digit numbers.', `Every five-digit number qualifies. A four-digit number needs a first digit of ${t} or more.`],
      working: [
        { title: 'Five digits', text: `5! = 120` },
        { title: 'Four digits', text: `${f} × 4P3 = ${f} × 24 = ${four}` },
        { title: 'Either', text: `120 + ${four} = ${count(answer)}` },
      ],
      explanation: `A number has five digits or four, so the two counts add: 120 + ${four} = ${count(answer)}.`,
      answer,
      errors: [
        err(four, 'Left out the five-digit numbers.', 'Every five-digit number from these digits is above the limit too.', true),
        err(fact(5), 'Left out the four-digit numbers.', `Four-digit numbers starting with ${t} or more also qualify.`),
        err(fact(5) + P(5, 4), 'Ignored the limit for the four-digit numbers.', `Four-digit numbers need a first digit of ${t} or more.`),
        err(fact(5) + (f - 1) * P(4, 3), `Left out four-digit numbers starting with ${t}.`, `With no zero, a number starting with ${t} is above ${count(limit)}.`),
      ],
    });
  }, 40),
  verify(q) {
    const digits = digitsIn(q.prompt.text);
    const limit = Number(/greater than ([\d,]+)/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    let found = 0;
    for (let len = 1; len <= digits.length; len++) {
      walk(digits, len, (s) => {
        if (Number(s.join('')) > limit) found += 1;
      });
    }
    return shows(q, found);
  },
};

// ---------------------------------------------------------------- c8: sum of all the numbers

export const digitSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-all-the-numbers', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const digits = digitSet(rng, 4, NO_ZERO);
    const joined = digits.join('');
    if (joined === '1357' || joined === '2468') return null;
    const s = digits.reduce((a, b) => a + b, 0);
    const answer = 6 * s * 1111;
    return countMcq(rng, {
      prompt: rich(`Find the sum of all the four-digit numbers that can be formed from the digits ${digits.join(', ')}, using each digit exactly once in a number.`),
      conventions: [NO_REPEAT],
      hints: ['There are 4! = 24 numbers, and each digit sits in each place equally often: 24 ÷ 4 = 6 times.', 'So each place adds up to 6 × the sum of the digits.'],
      working: [
        { title: 'Times in each place', text: '3! = 6' },
        { title: 'Total of a place', text: `6 × ${s} = ${6 * s}` },
        { title: 'All four places', text: `${6 * s} × 1,111 = ${count(answer)}` },
      ],
      explanation: `Each digit appears 6 times in each place, so each place adds to ${6 * s}. The places are worth 1 + 10 + 100 + 1,000 = 1,111, giving ${count(answer)}.`,
      answer,
      errors: [
        err(24 * s * 1111, 'Took each digit to appear 24 times in each place.', '24 is the number of arrangements; each place shares them among the 4 digits, so each digit has 6.', true),
        err(s * 1111, 'Took each digit to appear once in each place.', 'Each digit appears 6 times in each place.'),
        err(2 * s * 1111, 'Used 2! for the times in each place.', 'With one digit fixed, the other 3 arrange in 3! = 6 ways.'),
        err(12 * s * 1111, 'Used 4P2 for the times in each place.', 'With one digit fixed, 3 digits are left for 3 places: 3! = 6.'),
      ],
    });
  }, 40),
  verify(q) {
    const digits = digitsIn(q.prompt.text);
    let total = 0;
    walk(digits, 4, (s) => {
      total += Number(s.join(''));
    });
    return shows(q, total);
  },
};
