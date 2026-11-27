/**
 * Q10 geometric-progression templates (c3 the n-th term, c4 the sum of n terms). Each verify
 * multiplies the terms out one by one from the printed question and adds them, instead of using
 * a × r^(n − 1) or the sum formula.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import { gpSum, gpTerm } from '@/engine/math/progression';
import type { Template } from '../api';
import { gpTerms } from './Q10.math';
import {
  COUNT,
  GP_RULE,
  answerValue,
  cellsOf,
  count,
  err,
  frac,
  mcqMeta,
  numbersIn,
  numericMcq,
  ordinal,
  person,
  readNumber,
  roundSafe,
  seqIn,
  seqText,
  shows,
  wholeSlips,
  withRetries,
  TOWNS,
  type McqBody,
} from './Q10.shared';

const termNumber = (s: string) => Number(/(\d+)(?:st|nd|rd|th) term/.exec(s)?.[1]);

/** Multiply from the first term n − 1 times. */
function stepTerm(a: number, r: number, n: number): number {
  let t = a;
  for (let k = 1; k < n; k++) t *= r;
  return t;
}

/** Add n terms, each the one before times r. */
function stepSum(a: number, r: number, n: number): number {
  let t = a;
  let s = 0;
  for (let k = 0; k < n; k++) {
    s += t;
    t *= r;
  }
  return s;
}

// ---------------------------------------------------------------- c3: n-th term

export const gpNthTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-nth-term', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([2, 2, 3, 4]);
    const a = rng.int(1, 12);
    const n = r === 2 ? rng.int(5, 9) : r === 3 ? rng.int(4, 7) : rng.int(4, 6);
    const shown = gpTerms(a, r, 3);
    const ans = gpTerm(a, r, n);
    const text = rng.pick([
      `What is the ${ordinal(n)} term of the geometric progression ${seqText(shown)}?`,
      `The numbers ${seqText(shown)} form a geometric progression. Find its ${ordinal(n)} term.`,
      `${person(rng)} continues the geometric progression ${seqText(shown)}. Which number is the ${ordinal(n)} term?`,
    ]);
    const errors = [
      err(gpTerm(a, r, n + 1), 'Used the power n in place of n − 1.', `The first term is already term 1, so r is multiplied in ${n - 1} times: r^${n - 1}.`, true),
      err(a + (n - 1) * (a * r - a), 'Treated it as an arithmetic progression.', `The terms are multiplied by ${r} each time; they do not rise by a fixed amount.`),
      err(a * r * (n - 1), `Multiplied by r × (n − 1) instead of raising r to the power n − 1.`, `r^${n - 1} means ${r} multiplied by itself ${n - 1} times.`),
    ];
    if (a > 1) errors.push(err(r ** (n - 1), 'Left out the first term.', `r^${n - 1} must be multiplied by the first term, ${a}.`));
    errors.push(err(gpSum(a, r, n), `Gave the sum of the first ${n} terms.`, `The question asks for the ${ordinal(n)} term alone.`));
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE],
      hints: ['n-th term = a × r^(n − 1).', 'r = second term ÷ first term.'],
      working: [
        { title: 'First term and ratio', text: `a = ${a}; r = ${a * r} ÷ ${a} = ${r}` },
        { title: `The ${ordinal(n)} term`, text: `${a} × ${r}^${n - 1} = ${a} × ${count(r ** (n - 1))} = ${count(ans)}` },
      ],
      explanation: `From the first term to the ${ordinal(n)} there are ${n - 1} multiplications by ${r}, so the term is ${a} × ${r}^${n - 1} = ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips(errors),
      format: COUNT,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const n = termNumber(q.prompt.text);
    if (terms.length < 3 || !Number.isInteger(n)) return false;
    const r = (terms[1] ?? 0) / (terms[0] ?? 1);
    return answerValue(q) === stepTerm(terms[0] ?? 0, r, n);
  },
};

export const gpFromTwoTermsTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-from-two-terms', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([2, 3]);
    const a = rng.int(1, 9);
    const p = rng.int(2, 3);
    const q = p + rng.int(2, 3);
    const t = q + rng.int(1, 3);
    if (t > (r === 2 ? 11 : 8)) return null;
    const tp = gpTerm(a, r, p);
    const tq = gpTerm(a, r, q);
    const ans = gpTerm(a, r, t);
    const apSlip = tp + ((t - p) * (tq - tp)) / (q - p);
    const text = rng.pick([
      `In a geometric progression of positive terms, the ${ordinal(p)} term is ${count(tp)} and the ${ordinal(q)} term is ${count(tq)}. What is the ${ordinal(t)} term?`,
      `The ${ordinal(p)} and ${ordinal(q)} terms of a geometric progression of positive terms are ${count(tp)} and ${count(tq)}. What is its ${ordinal(t)} term?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE, 'Every term is positive, so the common ratio is positive.'],
      hints: [`The ${ordinal(q)} term is the ${ordinal(p)} term times r^${q - p}.`, 'Find r, then the first term, then a × r^(n − 1).'],
      working: [
        { title: 'Common ratio', text: `r^${q - p} = ${count(tq)} ÷ ${count(tp)} = ${count(tq / tp)}, so r = ${r}` },
        { title: 'First term', text: `a = ${count(tp)} ÷ ${r}^${p - 1} = ${a}` },
        { title: `The ${ordinal(t)} term`, text: `${a} × ${r}^${t - 1} = ${count(ans)}` },
      ],
      explanation: `The given terms are ${q - p} steps apart, so r^${q - p} = ${count(tq / tp)} and r = ${r}; the ${ordinal(t)} term is ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips([
        err(gpTerm(a, r, t + 1), `Found a and r, then used the power ${t} in place of ${t - 1}.`, `The ${ordinal(t)} term is a × r^${t - 1}.`, true),
        err(tp * r ** (t - 1), `Took the ${ordinal(p)} term as the first term.`, `The first term is ${a}, found by dividing the ${ordinal(p)} term by r^${p - 1}.`),
        err(apSlip, 'Treated the progression as arithmetic.', 'The terms are multiplied by the same ratio; they do not rise by a fixed amount.'),
        err(tq * (tq / tp) ** (t - q), `Took ${count(tq)} ÷ ${count(tp)} as r.`, `That quotient is r^${q - p}; r is its ${q - p === 2 ? 'square' : 'cube'} root.`),
        err(gpTerm(a, r, t - 1), `Stepped on from the ${ordinal(q)} term ${t - q - 1} time${t - q - 1 === 1 ? '' : 's'} instead of ${t - q}.`, `From the ${ordinal(q)} term to the ${ordinal(t)} there are ${t - q} multiplications by r.`),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const given = [...q.prompt.text.matchAll(/(\d+)(?:st|nd|rd|th)/g)].map((m) => Number(m[1]));
    const values = numbersIn(q.prompt.text.replace(/\d+(?:st|nd|rd|th)/g, ''));
    const [p, qq, t] = given;
    const [tp, tq] = values;
    if (p === undefined || qq === undefined || t === undefined || tp === undefined || tq === undefined) return false;
    // Try whole-number ratios until one carries the earlier term to the later one.
    for (let r = 2; r <= 9; r++) {
      if (stepTerm(tp, r, qq - p + 1) === tq) return answerValue(q) === stepTerm(tq, r, t - qq + 1);
    }
    return false;
  },
};

export const gpThreeNumbersTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-three-numbers', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.int(2, 5);
    const k = rng.int(1, 12);
    const nums = [k, k * r, k * r * r];
    const mid = k * r;
    const product = mid ** 3;
    const sum = k * (1 + r + r * r);
    if (product > 10000000) return null;
    const text = rng.pick([
      `Three positive numbers are in geometric progression. Their product is ${count(product)} and their sum is ${count(sum)}. What is the largest of the three?`,
      `The product of three positive numbers in geometric progression is ${count(product)}, and they add up to ${count(sum)}. Find the largest number.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['Write the three numbers as a ÷ r, a and a × r.'],
      hints: ['With the numbers written as a ÷ r, a, a × r, their product is a³.', 'Once a is known, the other two add up to the sum less a and multiply to a².'],
      working: [
        { title: 'Middle number', text: `a³ = ${count(product)}, so a = ${mid}` },
        { title: 'The other two', text: `They add up to ${count(sum)} − ${mid} = ${sum - mid} and multiply to ${mid}² = ${count(mid * mid)}: they are ${count(k)} and ${count(k * r * r)}` },
        { title: 'Largest', text: `${count(k * r * r)} (the ratio is ${r})` },
      ],
      explanation: `The numbers are ${nums.map(count).join(', ')}: their product is ${count(product)}, they add up to ${count(sum)}, and the largest is ${count(k * r * r)}.`,
      answer: k * r * r,
      errors: wholeSlips([
        err(mid, 'Stopped at the cube root of the product.', 'The cube root gives the middle number a, not the largest.', true),
        err(k, 'Gave the smallest of the three.', `The numbers are ${nums.map(count).join(', ')}; the largest is the last.`),
        err(sum - mid, 'Gave the sum of the first and third numbers.', `${count(sum - mid)} is what the other two add up to; the largest is one of them.`),
        err(mid * r * r, 'Took the cube root of the product as the first number.', 'With the numbers written a ÷ r, a, a × r, the cube root of the product is the middle number.'),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const [product, sum] = numbersIn(q.prompt.text);
    if (product === undefined || sum === undefined) return false;
    let a = 1;
    while (a * a * a < product) a += 1;
    if (a * a * a !== product) return false;
    // The other two are the roots of t² − (sum − a)t + a² = 0.
    const s = sum - a;
    const big = (s + Math.sqrt(s * s - 4 * a * a)) / 2;
    return Math.abs(answerValue(q) - big) < 1e-9;
  },
};

// ---------------------------------------------------------------- c4: sum of n terms

export const gpSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-sum', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([2, 2, 3, 4]);
    const a = r * rng.int(1, 9);
    const n = r === 2 ? rng.int(5, 9) : r === 3 ? rng.int(4, 7) : rng.int(4, 6);
    const shown = gpTerms(a, r, 3);
    const ans = gpSum(a, r, n);
    const text = rng.pick([
      `The geometric progression ${seqText(shown)} is continued. What is the sum of its first ${n} terms?`,
      `What do the first ${n} terms of the geometric progression ${seqText(shown)} add up to?`,
      `${person(rng)} writes out the geometric progression ${seqText(shown)} and adds its first ${n} terms. What is the total?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE],
      hints: ['Sum of n terms = a(r^n − 1) ÷ (r − 1) when r > 1.', `Here a = ${a} and r = ${r}.`],
      working: [
        { title: 'Power', text: `${r}^${n} = ${count(r ** n)}` },
        { title: 'Sum', text: `${a} × (${count(r ** n)} − 1) ÷ (${r} − 1) = ${count(ans)}` },
      ],
      explanation: `With a = ${a} and r = ${r}, the first ${n} terms add up to ${a} × (${r}^${n} − 1) ÷ ${r - 1} = ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips([
        err(gpSum(a, r, n - 1), 'Used r^(n − 1) in the sum formula.', `That adds only ${n - 1} terms; the sum of ${n} terms uses r^${n}.`, true),
        err(gpTerm(a, r, n), `Gave the ${ordinal(n)} term, not the sum.`, 'The sum adds every term up to that one.'),
        err((a * (r ** n - 1)) / r, 'Divided by r instead of r − 1.', `The denominator of the sum formula is r − 1 = ${r - 1}.`),
        err(gpSum(a, r, n + 1), `Added ${n + 1} terms.`, `The question asks for ${n} terms.`),
        err((n * (a + gpTerm(a, r, n))) / 2, 'Used the AP rule n(a + l) ÷ 2.', 'That rule holds only when the terms rise by a fixed amount.'),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const n = Number(/first (\d+) terms/.exec(q.prompt.text)?.[1]);
    if (terms.length < 3 || !Number.isInteger(n)) return false;
    return answerValue(q) === stepSum(terms[0] ?? 0, (terms[1] ?? 0) / (terms[0] ?? 1), n);
  },
};

export const gpSumRoundsTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-sum-rounds', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 10);
    const r = rng.int(2, 5);
    const n = rng.int(4, 8);
    const ans = gpSum(a, r, n);
    if (ans > 200000) return null;
    const town = rng.pick(TOWNS);
    const text = rng.pick([
      `A notice about a free health camp in ${town} is sent to a few people in round 1. In every later round, each person who received it in the round before passes it on to the same number of new people. How many people have received the notice by the end of the last round?`,
      `A seed-saving network in ${town} enrols a few farmers in round 1. In every later round, each farmer who joined in the round before brings in the same number of new farmers. How many farmers have joined in all by the end of the last round?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Joining in round 1', 'New ones each brings in', 'Rounds'], [[String(a), String(r), String(n)]])]),
      conventions: ['Nobody receives or joins twice.'],
      hints: [`The numbers joining in each round form a GP with first term ${a} and ratio ${r}.`, 'Total = a(r^n − 1) ÷ (r − 1).'],
      working: [
        { title: 'Each round', text: `${gpTerms(a, r, n).map(count).join(', ')}` },
        { title: 'Total', text: `${a} × (${r}^${n} − 1) ÷ (${r} − 1) = ${count(ans)}` },
      ],
      explanation: `Each round is ${r} times the one before, so the ${n} rounds add up to ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips([
        err(gpTerm(a, r, n), 'Counted only the last round.', 'Everyone from the earlier rounds is counted as well.', true),
        err(gpSum(a, r, n - 1), `Added only ${n - 1} rounds.`, `There are ${n} rounds, starting with round 1.`),
        err((a * (r ** n - 1)) / r, 'Divided by r instead of r − 1.', `The denominator of the sum formula is r − 1 = ${r - 1}.`),
        err(gpSum(a, r, n + 1), `Added ${n + 1} rounds.`, `Round 1 is the first of the ${n} rounds.`),
        err((n * (a + gpTerm(a, r, n))) / 2, 'Used the AP rule n(first + last) ÷ 2.', 'The rounds grow by a fixed ratio, not by a fixed number.'),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const [a, r, n] = cellsOf(q).map(readNumber);
    if (a === undefined || r === undefined || n === undefined) return false;
    let round = a;
    let total = 0;
    for (let k = 1; k <= n; k++) {
      total += round;
      round *= r;
    }
    return answerValue(q) === total;
  },
};

export const gpSumToLastTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-sum-to-last-term', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([2, 3]);
    const a = rng.bool() ? r * rng.int(1, 4) : rng.int(1, 12);
    const n = r === 2 ? rng.int(6, 11) : rng.int(5, 8);
    const last = gpTerm(a, r, n);
    const ans = gpSum(a, r, n);
    const series = `${gpTerms(a, r, 3).map(count).join(' + ')} + … + ${count(last)}`;
    const text = rng.pick([`Find the sum ${series}.`, `The terms of ${series} are in geometric progression. What is their sum?`]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE, `The last term written, ${count(last)}, is included in the sum.`],
      hints: [`First find how many terms there are: ${a} × ${r}^(n − 1) = ${count(last)}.`, 'Then add them with a(r^n − 1) ÷ (r − 1).'],
      working: [
        { title: 'Number of terms', text: `${count(last)} ÷ ${a} = ${count(last / a)} = ${r}^${n - 1}, so n − 1 = ${n - 1} and n = ${n}` },
        { title: 'Sum', text: `${a} × (${r}^${n} − 1) ÷ (${r} − 1) = ${count(ans)}` },
      ],
      explanation: `${count(last)} is the ${ordinal(n)} term, so ${n} terms are added: ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips([
        err(gpSum(a, r, n - 1), `Took the number of terms as ${n - 1}, from ${r}^${n - 1} = ${count(last / a)}.`, `${r}^${n - 1} gives n − 1 = ${n - 1}, so there are ${n} terms; ${count(last)} was left out.`, true),
        err((n * (a + last)) / 2, 'Used the AP rule n(a + l) ÷ 2.', 'That rule holds only when the terms rise by a fixed amount.'),
        err((a * (r ** n - 1)) / r, 'Divided by r instead of r − 1.', `The denominator of the sum formula is r − 1 = ${r - 1}.`),
        err(gpSum(a, r, n + 1), `Took the number of terms as ${n + 1}.`, `${count(last)} is the ${ordinal(n)} term.`),
        err(last, 'Gave the last term, not the sum.', 'The sum adds every term from the first to the last.'),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const last = readNumber(/\+ … \+ (\d[\d,]*)/.exec(q.prompt.text)?.[1]);
    if (terms.length < 3 || !Number.isFinite(last)) return false;
    const r = (terms[1] ?? 0) / (terms[0] ?? 1);
    let t = terms[0] ?? 0;
    let s = 0;
    while (t <= last) {
      s += t;
      t *= r;
    }
    return answerValue(q) === s;
  },
};

/** Ratios below 1 whose finite sums keep every slip clear of the answer. */
const FRACTION_RATIOS: { p: number; q: number; n: [number, number] }[] = [
  { p: 1, q: 3, n: [4, 4] },
  { p: 2, q: 3, n: [4, 7] },
  { p: 3, q: 4, n: [4, 7] },
  { p: 2, q: 5, n: [4, 4] },
  { p: 3, q: 5, n: [4, 6] },
];

export const gpSumFractionRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-sum-fraction-ratio', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const { p, q, n: span } = rng.pick(FRACTION_RATIOS);
    const n = rng.int(span[0], span[1]);
    const m = rng.int(1, 9);
    const a = m * q ** (n - 1);
    if (a > 200000) return null;
    const ratio = p / q;
    const ans = m * ((q ** n - p ** n) / (q - p));
    const shown = gpTerms(a, ratio, 3).map((x) => roundTo(x, 6));
    const rText = frac(p, q);
    const text = rng.pick([
      `The geometric progression ${seqText(shown)} is continued. What is the sum of its first ${n} terms?`,
      `What do the first ${n} terms of the geometric progression ${seqText(shown)} add up to?`,
    ]);
    const oneMinus = frac(q - p, q);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE],
      hints: ['When r < 1, write the sum as a(1 − r^n) ÷ (1 − r).', `Here r = ${rText}, so 1 − r = ${oneMinus}.`],
      working: [
        { title: 'Ratio', text: `r = ${count(shown[1] ?? 0)} ÷ ${count(a)} = ${rText}` },
        { title: 'Power', text: `r^${n} = ${frac(p ** n, q ** n)}` },
        { title: 'Sum', text: `${count(a)} × (1 − ${frac(p ** n, q ** n)}) ÷ ${oneMinus} = ${count(ans)}` },
      ],
      explanation: `Each term is ${rText} of the one before; the first ${n} terms add up to ${count(ans)}, a little less than the sum to infinity, ${count(a)} ÷ ${oneMinus}.`,
      answer: ans,
      errors: wholeSlips([
        err((a * (1 - ratio ** n)) / ratio, 'Divided by r instead of 1 − r.', `The denominator of the sum formula is 1 − r = ${oneMinus}.`, true),
        err(a / (1 - ratio), 'Gave the sum to infinity.', `The question adds only ${n} terms.`),
        err(gpSum(a, ratio, n - 1), `Added only ${n - 1} terms.`, `The question asks for ${n} terms.`),
        err(gpSum(a, ratio, n + 1), `Added ${n + 1} terms.`, `The question asks for ${n} terms.`),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const n = Number(/first (\d+) terms/.exec(q.prompt.text)?.[1]);
    if (terms.length < 3 || !Number.isInteger(n)) return false;
    const r = (terms[1] ?? 0) / (terms[0] ?? 1);
    return shows(q, stepSum(terms[0] ?? 0, r, n));
  },
};

// ---------------------------------------------------------------- c4: growth by a percentage

export const gpGrowthTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('gp-growth-total', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick([5, 8, 10, 12, 15, 20]);
    const n = rng.int(5, 10);
    const base = rng.step(2000, 50000, 500);
    const growth = roundTo(1 + g / 100, 6);
    const factor = roundTo(growth ** n, 4);
    const exact = (base * (factor - 1)) / (g / 100);
    const ans = roundSafe(exact, 0);
    if (ans === null) return null;
    const who = person(rng);
    const text = rng.pick([
      `A dairy cooperative in ${rng.pick(TOWNS)} collected the number of litres of milk shown in year 1. Collection rises by the stated percentage every year. What is the total collected over the years shown? Take (${growth})^${n} = ${factor.toFixed(4)}.`,
      `${who} starts a small printing unit that makes the number of cartons shown in year 1, and output grows by the stated percentage each year. How many cartons are made in all over the years shown? Take (${growth})^${n} = ${factor.toFixed(4)}.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['Year 1', 'Growth each year', 'Years'], [[count(base), `${g}%`, String(n)]])]),
      conventions: ['Each year’s figure is the year before’s grown by the stated percentage.', 'Use the value given in the question, which is rounded to four decimal places.', 'Give the answer correct to the nearest whole number.'],
      hints: [`The yearly figures form a GP with ratio ${growth}.`, 'Sum = a(r^n − 1) ÷ (r − 1), and r − 1 is the growth as a decimal.'],
      working: [
        { title: 'Ratio', text: `r = 1 + ${g / 100} = ${growth}` },
        { title: 'Total', text: `${count(base)} × (${factor.toFixed(4)} − 1) ÷ ${g / 100} = ${count(ans)} (to the nearest whole number)` },
      ],
      explanation: `The yearly figures grow by ${g}% each, a GP with ratio ${growth}; over ${n} years they add up to about ${count(ans)}.`,
      answer: ans,
      errors: [
        err(base * n + (base * (g / 100) * n * (n - 1)) / 2, 'Treated the yearly rise as a fixed amount.', `The rise is ${g}% of the year before, which grows every year, so the figures form a GP, not an AP.`, true),
        err((base * (factor / growth - 1)) / (g / 100), `Added only ${n - 1} years.`, `Year 1 is the first of the ${n} years.`),
        err((base * factor) / growth, `Gave year ${n}’s figure, not the total.`, 'The total adds every year’s figure.'),
        err(base * factor, `Gave the figure for year ${n + 1}.`, `a × r^${n} is the year after the last one; the total adds the ${n} yearly figures.`),
        err((n * base * factor) / growth, `Took every year at year ${n}’s figure.`, 'The figures grow each year, so the earlier years are smaller than the last.'),
        err((base * (factor * growth - 1)) / (g / 100), `Added ${n + 1} years.`, `Year 1 is the first of the ${n} years.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const [base, g, n] = cellsOf(q).map(readNumber);
    if (base === undefined || g === undefined || n === undefined) return false;
    let year = base;
    let total = 0;
    for (let k = 1; k <= n; k++) {
      total += year;
      year *= 1 + g / 100;
    }
    const factor = Number(/= (\d+\.\d{4})/.exec(q.prompt.text)?.[1]);
    // The answer rests on the printed factor; the exact total differs only by that rounding.
    return shows(q, (base * (factor - 1)) / (g / 100)) && Math.abs(answerValue(q) - total) <= (base / (g / 100)) * 0.00005 + 1;
  },
};
