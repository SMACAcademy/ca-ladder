/**
 * Q01 proportion templates: proportion and continued proportion (c4), the third, fourth and mean
 * proportional (c5), and componendo and dividendo (c6). Each verify checks the offered answer
 * against the defining condition (product of extremes = product of means, a:b = b:c, or the
 * equation itself), or searches the whole numbers for it, rather than repeating the formula.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  COUNT,
  IN_ORDER,
  LOWEST,
  WHOLE,
  answerRatio,
  answerText,
  coprime,
  err,
  mcqMeta,
  numericMcq,
  person,
  ratio,
  ratioMcq,
  ratioOrNone,
  ratiosIn,
  readNumber,
  textMcq,
  whole,
  withRetries,
  type McqBody,
} from './Q01.shared';

/** The whole numbers in a text, in order. */
const numbersIn = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]));
const isqrt = (n: number) => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : NaN;
};
const set = (xs: number[]) => xs.join(', ');

// ---------------------------------------------------------------- c4: which four numbers are in proportion

export const whichProportionTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-are-in-proportion', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 9);
    const q = rng.int(1, 9);
    if (p === q || !coprime(p, q)) return null;
    const m = rng.int(1, 9);
    const t = rng.int(1, 4);
    if (m === q * t) return null;
    const [a, b, c, d] = [p * m, q * m, p * q * t, q * q * t];
    if (Math.max(a, b, c, d) > 150) return null;
    const ap = c + b - a;
    const slip = p * p * t;
    if (ap <= 0 || ap === d || slip === d) return null;
    const who = person(rng);
    const text = rng.pick([
      'Which of these sets of four numbers, taken in the order given, are in proportion?',
      `${who} is checking a worksheet. Which set of four numbers, taken in the order given, is in proportion?`,
      `Four numbers a, b, c, d are in proportion when a:b = c:d. Which set below is in proportion, in the order given?`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [IN_ORDER],
      hints: ['a, b, c, d are in proportion when a:b = c:d.', 'Check that first × fourth equals second × third.'],
      working: [
        { title: 'Extremes and means', text: `${a} × ${d} = ${a * d} and ${b} × ${c} = ${b * c}` },
        { title: 'Ratios', text: `${a}:${b} = ${ratio(a, b)} and ${c}:${d} = ${ratio(c, d)}` },
      ],
      explanation: `${set([a, b, c, d])} is in proportion: ${a}:${b} and ${c}:${d} are both ${ratio(a, b)}, so the product of the extremes equals the product of the means.`,
      correct: set([a, b, c, d]),
      errors: [
        err(set([a, b, c, ap]), 'Picked a set with equal differences instead of equal ratios.', `The second number is ${b - a > 0 ? `${b - a} more` : `${a - b} less`} than the first, and the fourth the same amount from the third, but ${a} × ${ap} = ${a * ap} is not ${b} × ${c} = ${b * c}.`, true),
        err(set([a, b, d, c]), 'Matched the first pair with the second pair turned round.', `In the order given the test is ${a} × ${c} = ${b} × ${d}, which fails: ${a * c} and ${b * d}.`),
        err(set([a, b, c, slip]), 'Took the fourth number as first × third ÷ second.', `The fourth proportional is second × third ÷ first; here ${a} × ${slip} = ${a * slip} is not ${b} × ${c} = ${b * c}.`),
      ],
    });
  }, 40),
  verify(q) {
    const inProportion = (text: string) => {
      const n = numbersIn(text);
      return n.length === 4 && (n[0] ?? 0) * (n[3] ?? 0) === (n[1] ?? 0) * (n[2] ?? 0);
    };
    return q.options.every((o) => inProportion(o.text) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c5: fourth proportional

export const fourthProportionalTemplate: Template<McqQuestion> = {
  ...mcqMeta('fourth-proportional', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 9);
    const q = rng.int(1, 9);
    if (p === q || !coprime(p, q)) return null;
    const m = rng.int(1, 12);
    const w = rng.int(1, 6);
    const [a, b, c] = [p * m, q * m, p * q * w];
    const x = q * q * w;
    if (Math.max(a, b, c, x) > 300 || a === c) return null;
    const who = person(rng);
    const text = rng.pick([
      `Find the fourth proportional to ${a}, ${b} and ${c}.`,
      `${who} needs a number x such that ${a}, ${b}, ${c} and x are in proportion. What is x?`,
      `What is the fourth proportional to ${a}, ${b} and ${c}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [IN_ORDER, WHOLE],
      hints: [`The fourth proportional x satisfies ${a}:${b} = ${c}:x.`, 'So x = second × third ÷ first.'],
      working: [
        { title: 'Proportion', text: `${a}:${b} = ${c}:x, so ${a}x = ${b} × ${c} = ${b * c}` },
        { title: 'Fourth proportional', text: `x = ${b * c} ÷ ${a} = ${x}` },
      ],
      explanation: `${a}:${b} and ${c}:${x} are both ${ratio(a, b)}, so ${x} is the fourth proportional.`,
      answer: x,
      errors: [
        err(whole((a * c) / b), 'Took x = first × third ÷ second.', `The extremes ${a} and x multiply to the product of the means ${b} and ${c}, so x = ${b} × ${c} ÷ ${a}.`, true),
        err(c + b - a, 'Used equal differences instead of equal ratios.', `A proportion needs ${a}:${b} = ${c}:x, not ${b} − ${a} = x − ${c}.`),
        err(whole((a * b) / c), 'Took x = first × second ÷ third.', `x pairs with the first number as an extreme: ${a}x = ${b} × ${c}, so x = ${b} × ${c} ÷ ${a}.`),
        err(b * c, 'Multiplied the second and third numbers but did not divide by the first.', `${a}x = ${b * c}, so divide by ${a}.`),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const n = numbersIn(q.prompt.text);
    const [a, b, c] = n as [number, number, number];
    const x = readNumber(answerText(q));
    return n.length >= 3 && a * x === b * c;
  },
};

// ---------------------------------------------------------------- c5: mean proportional

export const meanProportionalTemplate: Template<McqQuestion> = {
  ...mcqMeta('mean-proportional', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    // Pairs with q/p small enough that the third proportional stays within ten times the answer.
    const [p, q] = rng.pick([[1, 2], [2, 3], [2, 3], [3, 4], [3, 5], [4, 5]] as const);
    // k = (p × s)², so both numbers are perfect squares and the third proportional is whole.
    const s = rng.int(p === 1 ? 3 : 1, Math.max(1, Math.floor(Math.sqrt(600 / (p * p * p * p * q * q)))));
    const k = p * p * s * s;
    const [a, b] = rng.bool() ? [p * p * k, q * q * k] : [q * q * k, p * p * k];
    const x = p * q * k;
    if (Math.max(a, b) > 600) return null;
    const root = isqrt(k);
    const [ra, rb] = [isqrt(a), isqrt(b)];
    const who = person(rng);
    const text = rng.pick([
      `Find the mean proportional between ${a} and ${b}.`,
      `${who} wants x so that ${a}:x = x:${b}. What is the mean proportional x?`,
      `What is the mean proportional of ${a} and ${b}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WHOLE],
      hints: [`The mean proportional x satisfies ${a}:x = x:${b}.`, `So x² = ${a} × ${b}.`],
      working: [
        { title: 'Product', text: `x² = ${a} × ${b} = ${a * b}` },
        { title: 'Square root', text: `x = √${a * b} = ${x}` },
      ],
      explanation: `${a}:${x} and ${x}:${b} are equal ratios, so ${x} is the mean proportional.`,
      answer: x,
      errors: [
        err(whole((a + b) / 2), 'Took the average of the two numbers.', 'The average gives equal differences; the mean proportional gives equal ratios, x = √(ab).', true),
        err(whole((b * b) / a), `Gave the third proportional to ${a} and ${b}.`, `The third proportional continues the ratio past ${b}; the mean proportional sits between the two numbers.`),
        err(whole((a * a) / b), `Gave the third proportional to ${b} and ${a}.`, 'The mean proportional sits between the two numbers, not beyond either of them.'),
        err(Number.isInteger(root) ? (p + q) * root : NaN, 'Added the square roots of the two numbers.', `The mean proportional is √${a} × √${b}, not √${a} + √${b}.`),
        err(rb, `Took the square root of ${b} alone.`, `x² is the product ${a} × ${b}, so both numbers go under the square root.`),
        err(ra, `Took the square root of ${a} alone.`, `x² is the product ${a} × ${b}, so both numbers go under the square root.`),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [a, b] = numbersIn(q.prompt.text);
    const x = readNumber(answerText(q));
    return a !== undefined && b !== undefined && x * x === a * b;
  },
};

// ---------------------------------------------------------------- c6: componendo and dividendo, the value

export const componendoValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('componendo-dividendo-value', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(2, 9);
    const q = rng.int(1, 8);
    if (p <= q || !coprime(p, q)) return null;
    const plusFirst = rng.bool();
    const asked = plusFirst ? '(a + b):(a − b)' : '(a − b):(a + b)';
    const correct = plusFirst ? ratio(p + q, p - q) : ratio(p - q, p + q);
    const who = person(rng);
    const text = rng.pick([
      `If a:b = ${p}:${q}, what is ${asked}?`,
      `${who} is told that a:b = ${p}:${q}. Find ${asked}.`,
      `Given a:b = ${p}:${q}, work out ${asked}.`,
    ]);
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST, 'a and b are positive numbers.'],
      hints: ['Componendo and dividendo: if a/b = p/q, then (a + b)/(a − b) = (p + q)/(p − q).', `Or take a = ${p} and b = ${q}.`],
      working: [
        { title: 'Componendo and dividendo', text: `(a + b):(a − b) = (${p} + ${q}):(${p} − ${q}) = ${p + q}:${p - q}` },
        { title: 'Asked for', text: `${asked} = ${correct}` },
      ],
      explanation: `Adding and subtracting the terms of ${p}:${q} gives ${p + q} and ${p - q}, so ${asked} is ${correct}.`,
      correct,
      errors: [
        err(plusFirst ? ratio(p - q, p + q) : ratio(p + q, p - q), `Wrote ${plusFirst ? '(a − b):(a + b)' : '(a + b):(a − b)'}, the ratio turned round.`, `The question asks for ${asked}.`, true),
        err(plusFirst ? ratio(p + q, q) : ratio(p - q, q), `Divided by b instead of by ${plusFirst ? '(a − b)' : '(a + b)'}.`, `${plusFirst ? '(a + b):b is componendo alone' : '(a − b):b is dividendo alone'}; the question has ${plusFirst ? 'a − b' : 'a + b'} as its second term.`),
        err(ratio(p, q), 'Left the ratio as it was.', 'Adding and subtracting the terms changes the ratio.'),
        err(plusFirst ? ratio(p + q, p) : ratio(p - q, p), `Divided by a instead of by ${plusFirst ? '(a − b)' : '(a + b)'}.`, `The second term asked for is ${plusFirst ? 'a − b' : 'a + b'}.`),
      ],
    });
  }, 40),
  verify(q) {
    const r = ratiosIn(q.prompt.text)[0];
    if (r?.length !== 2) return false;
    // Any a and b in the ratio will do: take a = 7p and b = 7q.
    const a = 7 * (r[0] ?? 0);
    const b = 7 * (r[1] ?? 0);
    const plusFirst = q.prompt.text.includes('(a + b):(a − b)');
    const want = plusFirst ? [a + b, a - b] : [a - b, a + b];
    return answerText(q) === ratio(...want);
  },
};

// ---------------------------------------------------------------- c4: first to third of three numbers in continued proportion

export const continuedRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('continued-proportion-ratio', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 9);
    const b = rng.int(1, 9);
    if (a === b || !coprime(a, b)) return null;
    const who = person(rng);
    const ctx = rng.pick([
      'x, y and z are in continued proportion',
      `The prices of three gold coins, x, y and z rupees, are in continued proportion`,
      `${who} picks three numbers x, y and z in continued proportion`,
      'Three numbers x, y and z are in continued proportion',
    ]);
    const text = `${ctx}, and x:y = ${a}:${b}. What is x:z?`;
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: ['In continued proportion x:y = y:z.', 'x:z = (x:y) × (y:z): the duplicate ratio of x:y.'],
      working: [
        { title: 'Continued proportion', text: `y:z = x:y = ${a}:${b}` },
        { title: 'Compound', text: `x:z = ${a}:${b} × ${a}:${b} = ${a * a}:${b * b}` },
      ],
      explanation: `With y:z equal to x:y, x:z is ${a}:${b} compounded with itself, the duplicate ratio ${a * a}:${b * b}.`,
      correct: ratio(a * a, b * b),
      errors: [
        err(ratio(a, b), 'Took x:z to be the same as x:y.', 'x:z is x:y compounded with y:z, so the ratio is squared.', true),
        err(ratio(a ** 3, b ** 3), 'Cubed the ratio.', 'Three numbers give two equal steps, x to y and y to z, so the ratio is squared, not cubed.'),
        err(ratio(b * b, a * a), 'Wrote z:x instead of x:z.', 'x comes first in the ratio asked for.'),
        err(ratioOrNone(a, b * b), 'Squared only the second term.', `Both terms of ${a}:${b} are squared.`),
      ],
    });
  }, 40),
  verify(q) {
    const r = ratiosIn(q.prompt.text)[0];
    const ans = answerRatio(answerText(q));
    if (r?.length !== 2 || ans.length !== 2) return false;
    // Take x = a and y = b, then z = y × y ÷ x; the answer must equal x:z in lowest terms.
    const z = new Fraction((r[1] ?? 0) * (r[1] ?? 0), r[0] ?? 1);
    const xz = new Fraction(r[0] ?? 0, 1).div(z);
    return ans[0] === xz.numerator && ans[1] === xz.denominator;
  },
};

// ---------------------------------------------------------------- c5: third proportional

export const thirdProportionalTemplate: Template<McqQuestion> = {
  ...mcqMeta('third-proportional', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.int(1, 5);
    const n = rng.int(1, 5);
    if (d === n || !coprime(d, n)) return null;
    const s = rng.int(1, 3);
    const [a, b] = [d * d * n * s, d * n * n * s];
    const c = n * n * n * s;
    if (Math.max(a, b, c) > 400) return null;
    const who = person(rng);
    const text = rng.pick([
      `Find the third proportional to ${a} and ${b}.`,
      `${who} needs x so that ${a}:${b} = ${b}:x. What is the third proportional x?`,
      `What is the third proportional to ${a} and ${b}?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [IN_ORDER, WHOLE],
      hints: [`The third proportional x satisfies ${a}:${b} = ${b}:x.`, `So x = ${b}² ÷ ${a}.`],
      working: [
        { title: 'Proportion', text: `${a}x = ${b} × ${b} = ${b * b}` },
        { title: 'Third proportional', text: `x = ${b * b} ÷ ${a} = ${c}` },
      ],
      explanation: `${a}:${b} and ${b}:${c} are both ${ratio(a, b)}, so ${c} is the third proportional.`,
      answer: c,
      errors: [
        err(d ** 3 * s, `Found the third proportional to ${b} and ${a}, with the order reversed.`, `The numbers are taken in the order ${a}, ${b}, so x = ${b}² ÷ ${a}.`, true),
        err(2 * b - a, 'Used equal differences instead of equal ratios.', `A proportion needs ${a}:${b} = ${b}:x, not ${b} − ${a} = x − ${b}.`),
        err(a, `Multiplied ${b} by ${a}/${b} instead of by ${b}/${a}.`, `Each term is ${b}/${a} times the one before it, so x = ${b} × ${b}/${a}.`),
        err(whole(b ** 3 / (a * a)), 'Went one step too far, to the fourth term of the continued proportion.', `${a}, ${b}, x: the third term is the one asked for.`),
        err(isqrt(a * b), `Gave the mean proportional between ${a} and ${b}.`, 'The third proportional comes after the two numbers, not between them.'),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [a, b] = numbersIn(q.prompt.text);
    const x = readNumber(answerText(q));
    return a !== undefined && b !== undefined && a * x === b * b;
  },
};

// ---------------------------------------------------------------- c6: solving an equation by componendo and dividendo

export const componendoSolveTemplate: Template<McqQuestion> = {
  ...mcqMeta('componendo-dividendo-solve', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(2, 9);
    const q = rng.int(2, 8);
    if (p <= q || !coprime(p, q) || (p + q) > 3.1 * (p - q)) return null;
    const s = rng.int(1, 4);
    const A = (p * p - q * q) * s;
    const x = (p + q) * (p + q) * s;
    if (x > 600) return null;
    const cd = new Fraction(p + q, p - q).toString();
    const who = person(rng);
    const text = rng.pick([
      `Solve for x: (x + ${A}) ÷ (x − ${A}) = ${p}/${q}.`,
      `${who} has to solve (x + ${A}) ÷ (x − ${A}) = ${p}/${q}. What is x?`,
      `If (x + ${A}) ÷ (x − ${A}) = ${p}/${q}, find x.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WHOLE],
      hints: ['Componendo and dividendo: if m/n = p/q, then (m + n)/(m − n) = (p + q)/(p − q).', `Here m + n = 2x and m − n = 2 × ${A}.`],
      working: [
        { title: 'Componendo and dividendo', text: `2x ÷ (2 × ${A}) = (${p} + ${q}) ÷ (${p} − ${q}) = ${cd}` },
        { title: 'Solve', text: `x = ${A} × ${p + q} ÷ ${p - q} = ${x}` },
      ],
      explanation: `Componendo and dividendo turns the equation into x ÷ ${A} = ${cd}, so x = ${x}; check: ${x + A} ÷ ${x - A} = ${p}/${q}.`,
      answer: x,
      errors: [
        err(whole((A * (p - q)) / (p + q)), 'Turned the componendo-dividendo result upside down.', `Sum over difference on the left, 2x ÷ (2 × ${A}), equals sum over difference on the right, ${cd}; it is not turned round.`, true),
        err(2 * x, `Cancelled the 2 beside x but kept the 2 beside ${A}.`, `2x ÷ (2 × ${A}) is simply x ÷ ${A}: the two 2s cancel together.`),
        err(whole(x / 2), `Cancelled the 2 beside ${A} but kept the 2 beside x.`, `2x ÷ (2 × ${A}) is simply x ÷ ${A}: the two 2s cancel together.`),
        err(whole((p + q) / (p - q)), `Found x ÷ ${A} but did not multiply by ${A}.`, `x ÷ ${A} = ${cd}, so x is ${A} times that.`),
        err(whole((A * p) / q), `Took x : ${A} = ${p} : ${q} without componendo and dividendo.`, `The ${A} is added to x on top and taken from x below, so the ratio is not x : ${A}.`),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const m = /\(x \+ (\d+)\) ÷ \(x − \d+\) = (\d+)\/(\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const A = Number(m[1]);
    const x = readNumber(answerText(q));
    // Put the answer back into the equation.
    return x > A && (x + A) * Number(m[3]) === (x - A) * Number(m[2]);
  },
};

// ---------------------------------------------------------------- c4: the number to subtract so four numbers are in proportion

export const subtractToProportionTemplate: Template<McqQuestion> = {
  ...mcqMeta('subtract-to-make-proportion', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 6);
    const q = rng.int(1, 6);
    if (p === q || !coprime(p, q)) return null;
    const m = rng.int(1, p + q - 1);
    const n = p + q - m;
    if (m === n) return null;
    const x = rng.int(2, 20);
    const [a, b, c, d] = [p * m, q * m, p * n, q * n];
    const [P, Q, R, S] = [a + x, b + x, c + x, d + x];
    if (new Set([P, Q, R, S]).size !== 4) return null;
    const who = person(rng);
    const text = rng.pick([
      `What number must be subtracted from each of ${P}, ${Q}, ${R} and ${S} so that the remainders, in that order, are in proportion?`,
      `${who} subtracts the same number from each of ${P}, ${Q}, ${R} and ${S}, and the four remainders, in that order, are in proportion. What number was subtracted?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [IN_ORDER, WHOLE],
      hints: [`Let the number be x: (${P} − x):(${Q} − x) = (${R} − x):(${S} − x).`, 'Product of the extremes = product of the means; the x² terms cancel.'],
      working: [
        { title: 'Extremes and means', text: `(${P} − x)(${S} − x) = (${Q} − x)(${R} − x)` },
        { title: 'Expand', text: `${P * S} − ${P + S}x = ${Q * R} − ${Q + R}x` },
        // Written with a positive coefficient of x, so no negative signs are printed.
        { title: 'Solve', text: Q + R > P + S ? `${Q + R - P - S}x = ${Q * R - P * S}, so x = ${x}` : `${P + S - Q - R}x = ${P * S - Q * R}, so x = ${x}` },
      ],
      explanation: `Taking ${x} from each leaves ${a}, ${b}, ${c} and ${d}, and ${a}:${b} = ${c}:${d} = ${ratio(a, b)}.`,
      answer: x,
      errors: [
        err(whole((P * Q - R * S) / (P + Q - R - S)), 'Multiplied the first pair and the last pair: (first − x)(second − x) = (third − x)(fourth − x).', 'In a proportion the product of the extremes (first and fourth) equals the product of the means (second and third).', true),
        err(whole((P * R - Q * S) / (P + R - Q - S)), 'Multiplied the first and third, and the second and fourth.', 'The extremes are the first and fourth terms; the means are the second and third.'),
        err(a, 'Gave the first remainder instead of the number subtracted.', `${P} − ${x} = ${a} is the first remainder; the question asks for the number taken away.`),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [P, Q, R, S] = numbersIn(q.prompt.text) as [number, number, number, number];
    const x = readNumber(answerText(q));
    return x > 0 && x < Math.min(P, Q, R, S) && (P - x) * (S - x) === (Q - x) * (R - x);
  },
};

// ---------------------------------------------------------------- c4: four numbers in continued proportion

export const continuedFourTemplate: Template<McqQuestion> = {
  ...mcqMeta('continued-proportion-four', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 5);
    const qq = rng.int(1, 5);
    if (p === qq || !coprime(p, qq)) return null;
    const s = rng.int(1, 4);
    const [a, b, c, d] = [qq ** 3 * s, qq * qq * p * s, qq * p * p * s, p ** 3 * s];
    if (Math.max(a, d) > 1000) return null;
    const askSecond = rng.bool();
    const answer = askSecond ? b : c;
    const who = person(rng);
    const text = rng.pick([
      `Four numbers are in continued proportion. The first is ${a} and the fourth is ${d}. What is the ${askSecond ? 'second' : 'third'}?`,
      `${who} writes four numbers in continued proportion, starting with ${a} and ending with ${d}. Find the ${askSecond ? 'second' : 'third'} number.`,
    ]);
    const r = qq === 1 ? `${p}` : `${p}/${qq}`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WHOLE],
      hints: ['Four numbers a, b, c, d are in continued proportion when a:b = b:c = c:d; each is the one before times the same ratio r.', `So d = a × r³: r³ = ${d}/${a}.`],
      working: [
        { title: 'Common ratio', text: `r³ = ${d} ÷ ${a} = ${new Fraction(d, a).toString()}, so r = ${r}` },
        { title: 'The numbers', text: `${a}, ${b}, ${c}, ${d}` },
      ],
      explanation: `Each number is ${r} times the one before: ${a}, ${b}, ${c}, ${d}. The ${askSecond ? 'second' : 'third'} is ${answer}.`,
      answer,
      errors: [
        err(askSecond ? c : b, `Gave the ${askSecond ? 'third' : 'second'} number instead of the ${askSecond ? 'second' : 'third'}.`, `The numbers are ${a}, ${b}, ${c}, ${d}; the question asks for the ${askSecond ? 'second' : 'third'}.`, true),
        err(whole(askSecond ? (2 * a + d) / 3 : (a + 2 * d) / 3), 'Spaced the four numbers by equal differences.', 'Continued proportion means equal ratios, not equal steps.'),
        err(whole(askSecond ? d / 3 : (d * d) / (9 * a)), `Divided ${d} ÷ ${a} by 3 instead of taking its cube root.`, `The ratio is applied three times from ${a} to ${d}, so r is the cube root of ${d} ÷ ${a}.`),
        err(isqrt(a * d), `Took the mean proportional of ${a} and ${d}.`, 'Between the first and fourth numbers there are two steps of the ratio, not one.'),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [a, d] = numbersIn(q.prompt.text);
    const x = readNumber(answerText(q));
    if (a === undefined || d === undefined) return false;
    const second = /the second/.test(q.prompt.text);
    // a:b = b:c = c:d. If x is b then c = x²/a and c² = x·d; if x is c then b = x²/d and b² = a·x.
    if (second) return (x * x) % a === 0 && ((x * x) / a) ** 2 === x * d;
    return (x * x) % d === 0 && ((x * x) / d) ** 2 === a * x;
  },
};

// ---------------------------------------------------------------- c5: a chain of proportionals

export const proportionalChainTemplate: Template<McqQuestion> = {
  ...mcqMeta('mean-then-third-proportional', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.int(1, 4);
    const n = rng.int(1, 4);
    if (d === n || !coprime(d, n)) return null;
    const h = rng.int(1, 3);
    const m = d * d * n * h;
    const R = d * n * n * h;
    const t = rng.pick([2, 3, 4, 5, 6]);
    if (m % t !== 0 || m / t < 2) return null;
    const [P, Q] = [m / t, m * t];
    const answer = n ** 3 * h;
    if (Math.max(P, Q, R) > 600 || R === m) return null;
    const text = `Let m be the mean proportional between ${P} and ${Q}. What is the third proportional to m and ${R}?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [IN_ORDER, WHOLE],
      hints: [`m² = ${P} × ${Q}.`, `The third proportional x to m and ${R} satisfies m:${R} = ${R}:x.`],
      working: [
        { title: 'Mean proportional', text: `m = √(${P} × ${Q}) = √${P * Q} = ${m}` },
        { title: 'Third proportional', text: `x = ${R}² ÷ ${m} = ${R * R} ÷ ${m} = ${answer}` },
      ],
      explanation: `The mean proportional is ${m}, and ${m}:${R} = ${R}:${answer}, so the answer is ${answer}.`,
      answer,
      errors: [
        err(d ** 3 * h, `Found the third proportional to ${R} and m, with the order reversed.`, `The numbers are taken in the order m, ${R}, so x = ${R}² ÷ m.`, true),
        err(whole((2 * R * R) / (P + Q)), `Took m as the average of ${P} and ${Q}.`, `The mean proportional is √(${P} × ${Q}), not (${P} + ${Q}) ÷ 2.`),
        err(2 * R - m, 'Used equal differences instead of equal ratios.', `m:${R} = ${R}:x needs equal ratios, not ${R} − m = x − ${R}.`),
        err(m, 'Stopped at the mean proportional.', 'The question goes on to ask for the third proportional.'),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [P, Q, R] = numbersIn(q.prompt.text) as [number, number, number];
    const x = readNumber(answerText(q));
    // m is found by search, then x must make m:R = R:x.
    let m = NaN;
    for (let k = 1; k * k <= P * Q; k++) if (k * k === P * Q) m = k;
    return Number.isInteger(m) && m * x === R * R;
  },
};

// ---------------------------------------------------------------- c6: componendo and dividendo with square roots

export const componendoRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('componendo-dividendo-roots', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(2, 6);
    const q = rng.int(2, 5);
    if (p <= q || !coprime(p, q)) return null;
    const s = rng.int(1, 4);
    const k = 2 * p * q * s;
    const x = (p * p + q * q) * s;
    if (x > 300) return null;
    const lhs = `(√(x + ${k}) + √(x − ${k})) ÷ (√(x + ${k}) − √(x − ${k}))`;
    const who = person(rng);
    const text = rng.pick([`Solve for x: ${lhs} = ${p}/${q}.`, `${who} has to solve ${lhs} = ${p}/${q}. What is x?`]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WHOLE, 'x is large enough for both square roots to be real.'],
      hints: [`Apply componendo and dividendo once: √(x + ${k}) ÷ √(x − ${k}) = (${p} + ${q}) ÷ (${p} − ${q}).`, 'Square both sides, then apply componendo and dividendo again.'],
      working: [
        { title: 'First step', text: `√(x + ${k}) ÷ √(x − ${k}) = ${p + q}/${p - q}` },
        { title: 'Square', text: `(x + ${k}) ÷ (x − ${k}) = ${(p + q) ** 2}/${(p - q) ** 2}` },
        { title: 'Second step', text: `x ÷ ${k} = ${(p + q) ** 2 + (p - q) ** 2}/${(p + q) ** 2 - (p - q) ** 2}, so x = ${x}` },
      ],
      explanation: `Componendo and dividendo twice, with a squaring between, gives x ÷ ${k} = ${p * p + q * q}/${2 * p * q}, so x = ${x}.`,
      answer: x,
      errors: [
        err((k * p) / q, 'Forgot to square after the first step.', 'The first step leaves square roots on the left; squaring removes them before the second step.', true),
        err(2 * x, `Cancelled the 2 beside x but kept the 2 beside ${k} in the second step.`, `The second step gives 2x ÷ (2 × ${k}); the two 2s cancel together.`),
        err(x + k, `Gave x + ${k}, the number under the first square root.`, 'The question asks for x itself.'),
        err(x - k, `Gave x − ${k}, the number under the second square root.`, 'The question asks for x itself.'),
        err(whole(x / 2), `Cancelled the 2 beside ${k} but kept the 2 beside x in the second step.`, `The second step gives 2x ÷ (2 × ${k}); the two 2s cancel together.`),
        err(whole((k * 2 * p * q) / (p * p + q * q)), 'Turned the second componendo-dividendo result upside down.', `The sum of the squares goes on top: x ÷ ${k} = ${p * p + q * q}/${2 * p * q}.`),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const m = /√\(x \+ (\d+)\)/.exec(q.prompt.text);
    const r = /= (\d+)\/(\d+)\./.exec(q.prompt.text) ?? /= (\d+)\/(\d+)\. What/.exec(q.prompt.text);
    if (!m || !r) return false;
    const k = Number(m[1]);
    const x = readNumber(answerText(q));
    if (!(x >= k)) return false;
    // Put the answer back into the equation.
    const top = Math.sqrt(x + k) + Math.sqrt(x - k);
    const bottom = Math.sqrt(x + k) - Math.sqrt(x - k);
    return Math.abs(top / bottom - Number(r[1]) / Number(r[2])) < 1e-9;
  },
};
