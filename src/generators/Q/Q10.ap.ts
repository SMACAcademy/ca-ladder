/**
 * Q10 arithmetic-progression templates (c1 the n-th term, c2 the sum of n terms). Each verify writes
 * the terms out one by one from the printed question and counts or adds them, instead of using
 * a + (n − 1)d or the sum formula.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import { apSum, apTerm } from '@/engine/math/progression';
import type { Template } from '../api';
import { apTerms } from './Q10.math';
import {
  AP_RULE,
  COUNT,
  RUPEES,
  SIGNED,
  TERMS_CONTINUE,
  answerText,
  answerValue,
  cellsOf,
  count,
  err,
  figureMcq,
  mcqMeta,
  numbersIn,
  numericMcq,
  ordinal,
  person,
  readNumber,
  rupees,
  seqIn,
  seqText,
  signed,
  textMcq,
  wholeSlips,
  withRetries,
  TRADERS,
  type McqBody,
} from './Q10.shared';

/** A signed number in brackets when negative, for working lines: 5 or (−3). */
const br = (x: number) => (x < 0 ? `(${signed(x)})` : signed(x));

/** The term number named as 'the 25th term' in a text, or NaN. */
const termNumber = (s: string, re = /(\d+)(?:st|nd|rd|th) term/) => Number(re.exec(s)?.[1]);

// ---------------------------------------------------------------- c1: n-th term

export const apNthTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-nth-term', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(-20, 60);
    const d = rng.pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const n = rng.int(10, 40);
    const shown = apTerms(a, d, 4);
    const ans = apTerm(a, d, n);
    const text = rng.pick([
      `What is the ${ordinal(n)} term of the arithmetic progression ${seqText(shown)}?`,
      `The numbers ${seqText(shown)} form an arithmetic progression. Find its ${ordinal(n)} term.`,
      `${person(rng)} continues the arithmetic progression ${seqText(shown)} in a notebook. Which number is written as the ${ordinal(n)} term?`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [AP_RULE],
      hints: ['n-th term = a + (n − 1)d.', 'd = second term − first term; keep its sign.'],
      working: [
        { title: 'First term and common difference', text: `a = ${signed(a)}; d = ${signed(a + d)} − ${br(a)} = ${signed(d)}` },
        { title: `The ${ordinal(n)} term`, text: `${signed(a)} + (${n} − 1) × ${br(d)} = ${signed(a)} + ${br((n - 1) * d)} = ${signed(ans)}` },
      ],
      explanation: `The first term is counted as term 1, so ${n - 1} common differences of ${signed(d)} are added to ${signed(a)}, giving ${signed(ans)}.`,
      answer: ans,
      errors: [
        err(a + n * d, 'Used n in place of n − 1.', `The first term is already term 1, so only ${n - 1} differences are added to it.`, true),
        err(a - (n - 1) * d, 'Took d as first term − second term.', `d = second term − first term = ${signed(d)}; reversing it flips the sign of every step.`),
        err((n - 1) * d, 'Left out the first term.', `The differences are added on to the first term, ${signed(a)}.`),
        err((a + n - 1) * d, 'Worked out (a + n − 1) × d.', 'Only the n − 1 is multiplied by d: a + (n − 1) × d.'),
      ],
      format: SIGNED,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const n = termNumber(q.prompt.text);
    if (terms.length < 3 || !Number.isInteger(n)) return false;
    const d = (terms[1] ?? 0) - (terms[0] ?? 0);
    if ((terms[2] ?? 0) - (terms[1] ?? 0) !== d) return false;
    let t = terms[0] ?? 0;
    for (let k = 1; k < n; k++) t += d;
    return answerValue(q) === t;
  },
};

export const apWhichTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-which-term', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.int(2, 12);
    const a = rng.bool() ? d * rng.int(2, 6) : rng.int(2, 60);
    const n = rng.int(12, 60);
    const x = apTerm(a, d, n);
    const shown = apTerms(a, d, 3);
    const text = rng.pick([
      `Which term of the arithmetic progression ${seqText(shown)} is ${count(x)}?`,
      `In the arithmetic progression ${seqText(shown)}, which term is equal to ${count(x)}?`,
      `${person(rng)} lists the arithmetic progression ${seqText(shown)} until reaching ${count(x)}. Which term is ${count(x)}?`,
    ]);
    const steps = (x - a) / d;
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [AP_RULE],
      hints: ['Set a + (n − 1)d equal to the number and solve for n.', 'Steps from the first term = (number − first term) ÷ d.'],
      working: [
        { title: 'Steps from the first term', text: `(${count(x)} − ${count(a)}) ÷ ${d} = ${steps}` },
        { title: 'Term number', text: `n − 1 = ${steps}, so n = ${n}` },
      ],
      explanation: `${count(x)} is ${steps} steps of ${d} after the first term, and the first term is term 1, so it is the ${ordinal(n)} term.`,
      correct: `The ${ordinal(n)} term`,
      errors: [
        err(`The ${ordinal(n - 1)} term`, 'Forgot to add 1 after dividing by d.', `(number − a) ÷ d = ${steps} counts the steps after the first term; the term number is one more.`, true),
        err(`The ${ordinal(n - 2)} term`, 'Subtracted 1 instead of adding it.', `From n − 1 = ${steps}, n = ${steps} + 1.`),
        err(`The ${ordinal(n + 1)} term`, 'Added 1 twice.', `Only one 1 is added to the ${steps} steps, for the first term itself.`),
        ...(x % d === 0 && x / d > n + 1
          ? [err(`The ${ordinal(x / d)} term`, `Divided ${count(x)} by ${d} without taking off the first term.`, `The steps start from the first term, ${count(a)}: (${count(x)} − ${count(a)}) ÷ ${d} = ${steps}.`)]
          : []),
      ],
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const x = readNumber(/is (?:equal to )?(\d[\d,]*)\?/.exec(q.prompt.text)?.[1]);
    if (terms.length < 3 || !Number.isFinite(x)) return false;
    const d = (terms[1] ?? 0) - (terms[0] ?? 0);
    let t = terms[0] ?? 0;
    let k = 1;
    while (t < x && k < 10000) {
      t += d;
      k += 1;
    }
    return t === x && termNumber(answerText(q)) === k;
  },
};

// ---------------------------------------------------------------- c1: telling an AP from a GP

const isAp = (xs: number[]) => xs.length >= 3 && xs.every((x, i) => i === 0 || x - (xs[i - 1] ?? 0) === (xs[1] ?? 0) - (xs[0] ?? 0));
const isGp = (xs: number[]) =>
  xs.length >= 3 && (xs[0] ?? 0) !== 0 && xs.every((x, i) => i === 0 || Math.abs(x * (xs[0] ?? 0) - (xs[i - 1] ?? 0) * (xs[1] ?? 0)) < 1e-9);

export const apOrGpTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-or-gp', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const wantAp = rng.bool();
    const a = rng.int(2, 20);
    const d = rng.int(2, 9);
    const b = rng.int(1, 6);
    const r = rng.pick([2, 3]);
    const c = rng.int(2, 9);
    const e = rng.int(3, 30);
    const k = rng.int(2, 9);
    const ap = apTerms(a, d, 4);
    const gp = [b, b * r, b * r * r, b * r ** 3];
    const squares = [c, c + 1, c + 2, c + 3].map((x) => x * x);
    const nearAp = [e, e + k, e + 2 * k, e + 3 * k + rng.int(1, 3)];
    const nearGp = [b, b * r, b * r * r, b * r * r * (r + 1)];
    const show = (xs: number[]) => seqText(xs);
    const sqDiffs = [1, 2, 3].map((i) => 2 * (c + i) - 1).join(', ');
    const name = wantAp ? 'an arithmetic progression' : 'a geometric progression';
    const text = rng.pick([`Which of these sequences is ${name}?`, `Only one of these sequences is ${name}. Which one?`]);
    const errors: CommonError<string>[] = wantAp
      ? [
          err(show(gp), 'Took a constant ratio for a constant difference.', `Each term of ${show(gp)} is ${r} times the one before: that is a geometric progression.`, true),
          err(show(squares), 'Took a steadily rising sequence for an AP.', `Its differences are ${sqDiffs}, which are not equal.`),
          err(show(nearAp), 'Checked only the first two differences.', `The last difference is ${(nearAp[3] ?? 0) - (nearAp[2] ?? 0)}, not ${k}.`),
        ]
      : [
          err(show(ap), 'Took a constant difference for a constant ratio.', `Each term of ${show(ap)} is ${d} more than the one before: that is an arithmetic progression.`, true),
          err(show(squares), 'Took a steadily rising sequence for a GP.', `${(c + 1) ** 2} ÷ ${c ** 2} and ${(c + 2) ** 2} ÷ ${(c + 1) ** 2} are not equal.`),
          err(show(nearGp), 'Checked only the first two ratios.', `The last ratio is ${r + 1}, not ${r}.`),
        ];
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [TERMS_CONTINUE],
      hints: wantAp ? ['In an AP, every term minus the one before gives the same number.'] : ['In a GP, every term divided by the one before gives the same number.'],
      working: wantAp
        ? [{ title: 'Differences', text: `${show(ap)}: every difference is ${d}.` }]
        : [{ title: 'Ratios', text: `${show(gp)}: every ratio is ${r}.` }],
      explanation: wantAp
        ? `Only ${show(ap)} rises by the same amount, ${d}, at every step.`
        : `Only ${show(gp)} is multiplied by the same number, ${r}, at every step.`,
      correct: wantAp ? show(ap) : show(gp),
      errors,
    });
  }),
  verify(q) {
    const wantAp = /arithmetic progression/.test(q.prompt.text);
    const fits = q.options.filter((o) => (wantAp ? isAp(numbersIn(o.text)) : isGp(numbersIn(o.text))));
    return fits.length === 1 && fits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c1: a and d from two terms

export const apFromTwoTermsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-from-two-terms', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(-15, 40);
    const d = rng.pick([-9, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
    const p = rng.int(2, 6);
    const q = rng.int(p + 3, p + 9);
    const t = rng.int(q + 3, 40);
    const tp = apTerm(a, d, p);
    const tq = apTerm(a, d, q);
    const ans = apTerm(a, d, t);
    const text = rng.pick([
      `In an arithmetic progression, the ${ordinal(p)} term is ${signed(tp)} and the ${ordinal(q)} term is ${signed(tq)}. What is the ${ordinal(t)} term?`,
      `The ${ordinal(p)} and ${ordinal(q)} terms of an arithmetic progression are ${signed(tp)} and ${signed(tq)}. What is its ${ordinal(t)} term?`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: [AP_RULE],
      hints: [`Between the ${ordinal(p)} and ${ordinal(q)} terms there are ${q - p} common differences.`, 'Find d, then the first term a, then a + (n − 1)d.'],
      working: [
        { title: 'Common difference', text: `d = (${signed(tq)} − ${br(tp)}) ÷ (${q} − ${p}) = ${signed(tq - tp)} ÷ ${q - p} = ${signed(d)}` },
        { title: 'First term', text: `a = ${signed(tp)} − (${p} − 1) × ${br(d)} = ${signed(a)}` },
        { title: `The ${ordinal(t)} term`, text: `${signed(a)} + (${t} − 1) × ${br(d)} = ${signed(ans)}` },
      ],
      explanation: `The two terms are ${q - p} steps apart, so d = ${signed(d)}; the first term is ${signed(a)} and the ${ordinal(t)} term is ${signed(ans)}.`,
      answer: ans,
      errors: [
        err(ans + d, `Found a and d, then used ${t} in place of ${t} − 1.`, `The ${ordinal(t)} term is a + ${t - 1}d.`, true),
        err(tp + (t - 1) * d, `Took the ${ordinal(p)} term as the first term.`, `The first term is ${signed(a)}, found by stepping back ${p - 1} differences from the ${ordinal(p)} term.`),
        err(tp + (p - 1) * d - (t - 1) * d, 'Took d as (earlier term − later term) ÷ gap.', `The later term minus the earlier term gives d = ${signed(d)}; the other way round flips its sign.`),
      ],
      format: SIGNED,
    });
  }),
  verify(q) {
    const given = [...q.prompt.text.matchAll(/(\d+)(?:st|nd|rd|th)/g)].map((m) => Number(m[1]));
    const values = numbersIn(q.prompt.text.replace(/\d+(?:st|nd|rd|th)/g, ''));
    const [p, qq, t] = given;
    const [tp, tq] = values;
    if (p === undefined || qq === undefined || t === undefined || tp === undefined || tq === undefined) return false;
    const d = (tq - tp) / (qq - p);
    let term = tp;
    for (let k = p; k < t; k++) term += d;
    return answerValue(q) === term;
  },
};

// ---------------------------------------------------------------- c2: sum of n terms

export const apSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-sum', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 40);
    const d = rng.int(2, 9);
    const n = 2 * rng.int(5, 12);
    const shown = apTerms(a, d, 3);
    const ans = apSum(a, d, n);
    const last = apTerm(a, d, n);
    const text = rng.pick([
      `The arithmetic progression ${seqText(shown)} is continued. What is the sum of its first ${n} terms?`,
      `What do the first ${n} terms of the arithmetic progression ${seqText(shown)} add up to?`,
      `${person(rng)} writes out the arithmetic progression ${seqText(shown)} and adds up its first ${n} terms. What total is obtained?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [AP_RULE],
      hints: ['Sum of n terms = n ÷ 2 × [2a + (n − 1)d].', `Here a = ${a} and d = ${d}.`],
      working: [
        { title: 'Inside the bracket', text: `2 × ${a} + (${n} − 1) × ${d} = ${2 * a + (n - 1) * d}` },
        { title: 'Sum', text: `${n} ÷ 2 × ${2 * a + (n - 1) * d} = ${count(ans)}` },
      ],
      explanation: `The first term is ${a} and the ${ordinal(n)} term is ${count(last)}; ${n} terms average ${(a + last) / 2}, so they add up to ${count(ans)}.`,
      answer: ans,
      errors: [
        err((n * (2 * a + n * d)) / 2, 'Used n in place of n − 1 inside the bracket.', `The last term is a + (n − 1)d = ${count(last)}, so the bracket is 2a + ${n - 1}d.`, true),
        err(n * (2 * a + (n - 1) * d), 'Did not halve.', 'The sum is n ÷ 2 times the bracket: the average of the first and last terms, times n.'),
        err(apSum(a, d, n - 1), `Added only ${n - 1} terms.`, `The question asks for ${n} terms.`),
        err(last, `Gave the ${ordinal(n)} term, not the sum.`, 'a + (n − 1)d is one term; the sum adds all of them.'),
        err((n * (a + (n - 1) * d)) / 2, 'Used a instead of 2a inside the bracket.', 'The bracket is 2a + (n − 1)d: the first term plus the last term.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    const n = Number(/first (\d+) terms/.exec(q.prompt.text)?.[1]);
    if (terms.length < 3 || !Number.isInteger(n)) return false;
    const d = (terms[1] ?? 0) - (terms[0] ?? 0);
    let t = terms[0] ?? 0;
    let s = 0;
    for (let k = 0; k < n; k++) {
      s += t;
      t += d;
    }
    return answerValue(q) === s;
  },
};

export const apSumMultiplesTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-sum-multiples', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([3, 4, 6, 7, 8, 9, 11, 12, 13]);
    const low = rng.int(100, 400);
    const high = rng.int(low + 150, low + 600);
    if (low % k === 0 || high % k === 0) return null;
    const first = Math.ceil(low / k) * k;
    const last = Math.floor(high / k) * k;
    const n = (last - first) / k + 1;
    const ans = (n * (first + last)) / 2;
    // The slip treats the two limits as terms, so it is offered only when they are a whole number of
    // steps apart and the count (high − low) ÷ k + 1 comes out exactly.
    const limitsExact = (high - low) % k === 0;
    const limitsSlip = (((high - low) / k + 1) * (low + high)) / 2;
    const text = rng.pick([
      `Find the sum of all the whole numbers between ${low} and ${high} that are divisible by ${k}.`,
      `What is the sum of every multiple of ${k} that lies between ${low} and ${high}?`,
    ]);
    const errors = [
      err(((n - 1) * (first + last)) / 2, 'Counted the terms as (last − first) ÷ d, one too few.', `(${last} − ${first}) ÷ ${k} = ${n - 1} counts the steps; there are ${n} terms.`, true),
      err(n * (first + last), 'Did not halve.', 'The sum is n × (first + last) ÷ 2.'),
    ];
    if (limitsExact && isWhole(limitsSlip)) {
      errors.push(err(limitsSlip, `Used ${low} and ${high} as the first and last terms.`, `Neither ${low} nor ${high} is divisible by ${k}; the first multiple is ${first} and the last is ${last}.`));
    }
    errors.push(err(((n + 1) * (first + last)) / 2, 'Added 1 twice when counting the terms.', `(${last} − ${first}) ÷ ${k} + 1 = ${n} terms.`));
    errors.push(err((n * (last - first)) / 2, 'Used last − first in place of first + last.', 'The sum is n × (first + last) ÷ 2: n times the average term.'));
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [`Neither ${low} nor ${high} is itself divisible by ${k}.`],
      hints: [`The multiples of ${k} form an AP with common difference ${k}.`, 'Find the first and last multiples inside the range, then the number of terms.'],
      working: [
        { title: 'First and last multiples', text: `${first} and ${last}` },
        { title: 'Number of terms', text: `(${last} − ${first}) ÷ ${k} + 1 = ${n}` },
        { title: 'Sum', text: `${n} × (${first} + ${last}) ÷ 2 = ${count(ans)}` },
      ],
      explanation: `The multiples run ${first}, ${first + k}, …, ${last}: ${n} terms whose average is ${(first + last) / 2}, so the sum is ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips(errors),
      format: COUNT,
    });
  }),
  verify(q) {
    const range = /between (\d+) and (\d+)/.exec(q.prompt.text);
    const low = Number(range?.[1]);
    const high = Number(range?.[2]);
    const k = Number(/(?:by|multiple of) (\d+)/.exec(q.prompt.text)?.[1]);
    if (!Number.isInteger(low) || !Number.isInteger(high) || !Number.isInteger(k)) return false;
    let s = 0;
    for (let x = low + 1; x < high; x++) if (x % k === 0) s += x;
    return answerValue(q) === s;
  },
};

export const apSavingsTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-savings', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const a = rng.step(500, 5000, 100);
    const d = rng.step(50, 500, 50);
    const n = 2 * rng.int(6, 18);
    const ans = apSum(a, d, n);
    const last = apTerm(a, d, n);
    const text = rng.pick([
      `${who} saves some money in the first month and a fixed amount more in each later month than in the month before, as shown. How much has ${who} saved in all at the end of the period?`,
      `${rng.pick(TRADERS)} pays a supplier the amount shown in the first month and raises the payment by the same amount every month. What is paid in all over the period?`,
      `${who} repays a family loan with the first payment shown, adding the same amount to the payment every month. How much is repaid over the period?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text, [table(['First month', 'Rise each month', 'Months'], [[rupees(a), rupees(d), String(n)]])]),
      conventions: ['Each month’s amount is the month before’s plus the same rise.'],
      hints: ['The monthly amounts form an AP: a is the first month, d the rise.', 'Sum = n ÷ 2 × [2a + (n − 1)d].'],
      working: [
        { title: 'Last month', text: `${rupees(a)} + (${n} − 1) × ${rupees(d)} = ${rupees(last)}` },
        { title: 'Total', text: `${n} ÷ 2 × (${rupees(a)} + ${rupees(last)}) = ${rupees(ans)}` },
      ],
      explanation: `The amounts rise from ${rupees(a)} to ${rupees(last)}; ${n} months at an average of ${rupees((a + last) / 2)} come to ${rupees(ans)}.`,
      answer: ans,
      errors: [
        err((n * (2 * a + n * d)) / 2, 'Used n in place of n − 1 for the rises.', `The first month has no rise, so the last month is a + ${n - 1}d.`, true),
        err(n * a, 'Left out the monthly rises.', 'Each month after the first is larger than the one before.'),
        err(apSum(a, d, n - 1), `Added only ${n - 1} months.`, `There are ${n} months.`),
        err(last, 'Gave the last month’s amount, not the total.', 'The total adds every month’s amount.'),
        err(n * last, 'Took every month at the last month’s amount.', 'The amounts rise from the first month to the last, so the average month is halfway between them.'),
        err(n * (2 * a + (n - 1) * d), 'Did not halve.', 'The total is n ÷ 2 × (first month + last month).'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const [a, d, n] = cellsOf(q).map(readNumber);
    if (a === undefined || d === undefined || n === undefined) return false;
    let pay = a;
    let total = 0;
    for (let m = 1; m <= n; m++) {
      total += pay;
      pay += d;
    }
    return readNumber(answerText(q)) === total;
  },
};

// ---------------------------------------------------------------- c2: n-th term from the sum

/** '3n² − 2n', 'n² + 5n'. */
function sumExpr(p: number, c: number): string {
  const lead = p === 1 ? 'n²' : `${p}n²`;
  const tail = Math.abs(c) === 1 ? 'n' : `${Math.abs(c)}n`;
  return `${lead} ${c < 0 ? '−' : '+'} ${tail}`;
}

export const termFromSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('term-from-sum', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 6);
    const c = rng.pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const m = rng.int(8, 25);
    const S = (n: number) => p * n * n + c * n;
    const ans = S(m) - S(m - 1);
    const expr = sumExpr(p, c);
    const text = rng.pick([
      `The sum of the first n terms of a progression is ${expr}, for every value of n. What is its ${ordinal(m)} term?`,
      `For every n, the first n terms of a sequence add up to ${expr}. Find the ${ordinal(m)} term.`,
    ]);
    return figureMcq(rng, {
      prompt: rich(text),
      conventions: ['n stands for the number of terms added.'],
      hints: ['The m-th term is the sum of m terms minus the sum of m − 1 terms.', `Work out the sum for n = ${m} and for n = ${m - 1}.`],
      working: [
        { title: `Sum of ${m} terms`, text: `${p} × ${m}² ${c < 0 ? '−' : '+'} ${Math.abs(c)} × ${m} = ${signed(S(m))}` },
        { title: `Sum of ${m - 1} terms`, text: `${p} × ${m - 1}² ${c < 0 ? '−' : '+'} ${Math.abs(c)} × ${m - 1} = ${signed(S(m - 1))}` },
        { title: `The ${ordinal(m)} term`, text: `${signed(S(m))} − ${br(S(m - 1))} = ${signed(ans)}` },
      ],
      explanation: `Adding the ${ordinal(m)} term is what takes the sum from ${signed(S(m - 1))} to ${signed(S(m))}, so that term is ${signed(ans)}.`,
      answer: ans,
      errors: [
        err(S(m + 1) - S(m), `Worked out the sum of ${m + 1} terms minus the sum of ${m}.`, `That difference is the ${ordinal(m + 1)} term; the ${ordinal(m)} term is S(${m}) − S(${m - 1}).`, true),
        err(S(m) / m, `Divided the sum of ${m} terms by ${m}.`, 'That is the average of the first terms, not the last one.'),
        err(S(m), `Gave the sum of ${m} terms.`, 'The sum adds all the terms up to that one.'),
        err(S(m - 1) - S(m - 2), `Worked out the sum of ${m - 1} terms minus the sum of ${m - 2}.`, `That difference is the ${ordinal(m - 1)} term; the ${ordinal(m)} term is S(${m}) − S(${m - 1}).`),
      ],
      format: SIGNED,
    });
  }),
  verify(q) {
    const m = /(\d*)n² ([+−]) (\d*)n/.exec(q.prompt.text);
    const t = termNumber(q.prompt.text);
    if (!m || !Number.isInteger(t)) return false;
    const p = m[1] === '' ? 1 : Number(m[1]);
    const c = (m[2] === '−' ? -1 : 1) * (m[3] === '' ? 1 : Number(m[3]));
    const S = (n: number) => p * n * n + c * n;
    // The terms are the jumps between sums; they form an AP, so step from the first two.
    const t1 = S(1);
    const d = S(2) - S(1) - t1;
    let term = t1;
    for (let k = 1; k < t; k++) term += d;
    return answerValue(q) === term;
  },
};
