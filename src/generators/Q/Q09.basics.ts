/**
 * Q09 basics: selection or arrangement and nPr = nCr × r! (c1), the value and meaning of nCr (c2),
 * and the properties and equations built on them (c3). Each verify reads the printed figures and
 * works from Pascal's triangle or a search, not from the formula that built the question.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { factorial, gcd, ncr, npr, pascal, whole } from './Q09.math';
import {
  NOTATION,
  answerText,
  c,
  cPairs,
  cWork,
  count,
  err,
  mcqMeta,
  countMcq,
  readNumber,
  rowNumbers,
  shows,
  textMcq,
  wholeNumbers,
  withRetries,
  type McqBody,
} from './Q09.shared';

// ---------------------------------------------------------------- c1: which task is a selection

const pickers = (rng: Rng) => ({ n: rng.int(7, 15), r: rng.int(3, 5) });

/** Tasks where only the group matters. The opening verbs are mixed across both lists, so they give nothing away. */
function selections(rng: Rng): string[] {
  const { n, r } = pickers(rng);
  return [
    `Sending ${r} of ${n} clerks to the same training day`,
    `Giving ${r} of ${n} staff members identical gift hampers`,
    `Choosing ${r} books to carry on a trip from a shelf of ${n}`,
    `Filling ${r} identical helper jobs from ${n} applicants`,
    `Picking ${r} toppings for a pizza from a list of ${n}`,
  ];
}

/** Tasks where the order or the post matters, with why that makes them arrangements. */
function arrangements(rng: Rng): { text: string; why: string }[] {
  const { n, r } = pickers(rng);
  return [
    { text: `Picking the first, second and third prize winners among ${n} runners`, why: 'First, second and third are different prizes, so the same three runners can be placed in several ways.' },
    { text: `Choosing a president, a secretary and a treasurer from ${n} members`, why: 'Three different posts mean that swapping two people gives a different result.' },
    { text: `Making ${r}-digit codes from ${n} different digits, no digit repeated`, why: 'The digits of a code have an order: 12 and 21 are different codes.' },
    { text: `Seating ${r} of ${n} guests on ${r} numbered chairs`, why: 'Numbered chairs make each seat different, so the order counts.' },
    { text: `Parking ${r} of ${n} vans in a row of ${r} marked bays`, why: 'Marked bays make each place different, so the order counts.' },
  ];
}

export const whichTaskTemplate: Template<McqQuestion> = {
  ...mcqMeta('selection-or-arrangement', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const wantSelection = rng.bool();
    const sel = rng.shuffle(selections(rng));
    const arr = rng.shuffle(arrangements(rng));
    if (wantSelection) {
      const correct = sel[0] as string;
      return textMcq(rng, {
        prompt: rich('Which of these tasks is counted by a combination, where only the group chosen matters?'),
        conventions: [],
        hints: ['Ask whether swapping two chosen things gives a different result.', 'If it does not, the task is a selection.'],
        working: [{ title: 'Test', text: `Swapping two chosen things changes nothing in: ${correct}.` }],
        explanation: `Only one task has no order, posts or places: ${correct}. The others are arrangements.`,
        correct,
        errors: arr.slice(0, 3).map((a, i) => (i === 0 ? err(a.text, 'Took an arrangement for a selection.', a.why, true) : err(a.text, 'Took an arrangement for a selection.', a.why))),
      });
    }
    const correct = (arr[0] as { text: string }).text;
    return textMcq(rng, {
      prompt: rich('Which of these tasks is counted by a permutation, where the order or the post matters?'),
      conventions: [],
      hints: ['Ask whether swapping two chosen things gives a different result.', 'If it does, the order matters.'],
      working: [{ title: 'Test', text: `Swapping two chosen things gives a different result in: ${correct}.` }],
      explanation: `${(arr[0] as { why: string }).why} The other tasks only form a group, so they are selections.`,
      correct,
      errors: sel.slice(0, 3).map((t, i) =>
        i === 0
          ? err(t, 'Took a selection for an arrangement.', 'All those chosen here are treated alike, so swapping two changes nothing.', true)
          : err(t, 'Took a selection for an arrangement.', 'All those chosen here are treated alike, so swapping two changes nothing.'),
      ),
    });
  }),
  verify(q) {
    const isArrangement = /first, second and third|president|digit codes|numbered chairs|marked bays/.test(answerText(q));
    return /combination/.test(q.prompt.text) ? !isArrangement : isArrangement;
  },
};

// ---------------------------------------------------------------- c1: nCr from nPr

export const fromPermutationTemplate: Template<McqQuestion> = {
  ...mcqMeta('npr-to-ncr', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 14);
    const r = rng.pick([3, 4]);
    if (n === 8 && r === 3) return null;
    const p = npr(n, r);
    const s = p / factorial(r);
    const hints = ['Each group of r things can be arranged in r! ways.', 'nPr = nCr × r!'];
    if (rng.bool()) {
      return countMcq(rng, {
        prompt: rich(`${n}P${r} = ${count(p)}. Find ${c(n, r)}.`),
        conventions: [NOTATION],
        hints,
        working: [
          { title: 'Arrangements of each group', text: `${r}! = ${factorial(r)}` },
          { title: 'Selections', text: `${count(p)} ÷ ${factorial(r)} = ${count(s)}` },
        ],
        explanation: `Every group of ${r} appears ${factorial(r)} times among the ${count(p)} arrangements, so there are ${count(s)} groups.`,
        answer: s,
        errors: [
          err(p / r, 'Divided by r instead of r!.', `Each group has ${r}! arrangements, not ${r}.`, true),
          err(p, 'Gave nPr itself.', 'nPr counts every order of each group; a selection counts each group once.'),
          err(p / factorial(r - 1), 'Divided by (r − 1)! instead of r!.', `A group of ${r} things has ${r}! arrangements.`),
          err(p / n, 'Divided by n instead of r!.', `The division is by the ${r}! orders of each group, not by the ${n} things.`),
        ],
      });
    }
    return countMcq(rng, {
      prompt: rich(`${c(n, r)} = ${count(s)}. Find ${n}P${r}.`),
      conventions: [NOTATION],
      hints,
      working: [
        { title: 'Arrangements of each group', text: `${r}! = ${factorial(r)}` },
        { title: 'Arrangements', text: `${count(s)} × ${factorial(r)} = ${count(p)}` },
      ],
      explanation: `Each of the ${count(s)} groups can be arranged in ${factorial(r)} ways, so there are ${count(p)} arrangements.`,
      answer: p,
      errors: [
        err(s * r, 'Multiplied by r instead of r!.', `Each group has ${r}! arrangements, not ${r}.`, true),
        err(s, 'Gave nCr itself.', 'nCr counts each group once; nPr counts every order of it.'),
        err(s * factorial(r - 1), 'Multiplied by (r − 1)! instead of r!.', `A group of ${r} things has ${r}! arrangements.`),
        err(s * factorial(r + 1), 'Multiplied by (r + 1)! instead of r!.', `A group of ${r} things has ${r}! arrangements.`),
        err(s * n, 'Multiplied by n instead of r!.', `The multiplier is the ${r}! orders of each group, not the ${n} things.`),
      ],
    });
  }),
  verify(q) {
    const toSelections = /P\d+ = /.test(q.prompt.text);
    const [n, r] = cPairs(q.prompt.text)[0] ?? [NaN, NaN];
    const given = wholeNumbers(q.prompt.text)[2];
    if (n === undefined || r === undefined) return false;
    return toSelections ? shows(q, pascal(n, r)) && given === npr(n, r) : shows(q, npr(n, r)) && given === pascal(n, r);
  },
};

// ---------------------------------------------------------------- c1: n and r from nPr and nCr

const pairText = (n: number, r: number) => `n = ${n}, r = ${r}`;

export const findNAndRTemplate: Template<McqQuestion> = {
  ...mcqMeta('find-n-r-from-npr-ncr', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 13);
    const r = rng.pick([3, 4]);
    if (n - r === r || (n === 8 && r === 3)) return null;
    const p = npr(n, r);
    const s = ncr(n, r);
    const factors = Array.from({ length: r }, (_, k) => n - k).join(' × ');
    return textMcq(rng, {
      prompt: rich(`If nPr = ${count(p)} and nCr = ${count(s)}, find n and r.`),
      conventions: [NOTATION],
      hints: ['nPr ÷ nCr = r!, which gives r.', 'Then write nPr as r running factors that start at n.'],
      working: [
        { title: 'Find r', text: `${count(p)} ÷ ${count(s)} = ${factorial(r)} = ${r}!, so r = ${r}` },
        { title: 'Find n', text: `${count(p)} = ${factors}, so n = ${n}` },
      ],
      explanation: `The quotient ${factorial(r)} is ${r}!, so r = ${r}; and nPr starts its factors at n, so n = ${n}.`,
      correct: pairText(n, r),
      errors: [
        err(pairText(n, n - r), `Gave n − r for r.`, `nCr = nC(n − r), but nPr tells the two apart: ${r} running factors make ${count(p)}.`, true),
        err(pairText(n - 1, r), 'Took the second factor as n.', 'nPr starts with n itself, so the largest factor is n.'),
        err(pairText(n - r + 1, r), 'Took the smallest factor as n.', 'nPr starts with n itself, so the largest factor is n.'),
      ],
    });
  }),
  verify(q) {
    const [p, s] = wholeNumbers(q.prompt.text);
    const [n, r] = wholeNumbers(answerText(q));
    if (n === undefined || r === undefined) return false;
    return npr(n, r) === p && pascal(n, r) === s;
  },
};

// ---------------------------------------------------------------- c2: the value of nCr

export const valueTemplate: Template<McqQuestion> = {
  ...mcqMeta('ncr-value', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 16);
    const r = rng.int(3, 5);
    if (r > n / 2) return null;
    const answer = ncr(n, r);
    return countMcq(rng, {
      prompt: rich(rng.pick([`Find the value of ${c(n, r)}.`, `Evaluate ${c(n, r)}.`, `How many selections of ${r} things can be made from ${n} different things?`])),
      conventions: [NOTATION],
      hints: [`Write ${r} running factors from ${n} on top.`, `Divide by ${r}!.`],
      working: [{ title: 'Value', text: cWork(n, r) }],
      explanation: `${c(n, r)} = n! ÷ [r! (n − r)!], which leaves ${r} factors on top and ${r}! below: ${count(answer)}.`,
      answer,
      errors: [
        err(npr(n, r) / r, 'Divided by r instead of r!.', `The factors on top are divided by ${r}!, not by ${r}.`, true),
        err(npr(n, r), 'Did not divide by r!.', 'That is nPr, which counts every order of each group.'),
        err(ncr(n, r + 1), 'Worked with one factor too many.', `${r + 1} factors over ${r + 1}! gives ${c(n, r + 1)}.`),
        err(ncr(n, r - 1), 'Worked with one factor too few.', `${r - 1} factors over ${r - 1}! gives ${c(n, r - 1)}.`),
        err(ncr(n - 1, r), 'Started the factors at n − 1.', 'The first factor is n itself.'),
        err(ncr(n + 1, r), 'Started the factors at n + 1.', 'The first factor is n itself.'),
      ],
    });
  }),
  verify(q) {
    const pair = cPairs(q.prompt.text)[0];
    if (pair) return shows(q, pascal(pair[0], pair[1]));
    const [r, n] = wholeNumbers(q.prompt.text);
    return shows(q, pascal(n ?? 0, r ?? 0));
  },
};

// ---------------------------------------------------------------- c2: nC0, nCn, nC1

export const edgeValuesTemplate: Template<McqQuestion> = {
  ...mcqMeta('ncr-edge-values', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 25);
    const last = rng.pick([1, n - 1]);
    const answer = 2 + n;
    return countMcq(rng, {
      prompt: rich(`Find the value of ${c(n, 0)} + ${c(n, n)} + ${c(n, last)}.`),
      conventions: [NOTATION, 'By definition 0! = 1.'],
      hints: ['There is one way to take nothing and one way to take everything.', 'nC1 and nC(n − 1) both equal n.'],
      working: [
        { title: 'Ends', text: `${c(n, 0)} = 1 and ${c(n, n)} = 1` },
        { title: 'Third term', text: `${c(n, last)} = ${n}` },
        { title: 'Sum', text: `1 + 1 + ${n} = ${answer}` },
      ],
      explanation: `Taking nothing can be done one way, taking all can be done one way, and ${c(n, last)} = ${n}, so the sum is ${answer}.`,
      answer,
      errors: [
        err(n + 1, 'Took nC0 as 0.', '0! = 1, so nC0 = n! ÷ (0! × n!) = 1: there is one way to take nothing.', true),
        err(n, 'Took nC0 and nCn as 0.', 'Each of them equals 1.'),
        err(3, `Took ${c(n, last)} as 1.`, `There are ${n} ways, so ${c(n, last)} = ${n}.`),
        err(2 * n + 1, 'Took nC0 as n.', 'nC0 = 1; it is nC1 that equals n.'),
        err(3 * n, 'Took nC0 and nCn as n.', 'nC0 and nCn each equal 1.'),
      ],
    });
  }),
  verify(q) {
    const sum = cPairs(q.prompt.text).reduce((s, [n, r]) => s + pascal(n, r), 0);
    return shows(q, sum);
  },
};

// ---------------------------------------------------------------- c2: when nCr has no meaning

export const noMeaningTemplate: Template<McqQuestion> = {
  ...mcqMeta('ncr-meaning', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 12);
    const over = n + rng.int(1, 4);
    const correct = c(n, over);
    return textMcq(rng, {
      prompt: rich('Which of these has no meaning as a number of selections?'),
      conventions: [NOTATION, 'n and r are whole numbers.'],
      hints: ['nCr has a meaning only when r is from 0 to n.'],
      working: [{ title: 'Test each one', text: `In ${correct} the things to take, ${over}, are more than the ${n} available.` }],
      explanation: `${n} things cannot supply a selection of ${over}, so ${correct} has no meaning. r may be 0 and may equal n.`,
      correct,
      errors: [
        err(c(n, 0), 'Thought r cannot be 0.', `${c(n, 0)} = 1: there is one way to take nothing.`, true),
        err(c(n, n), 'Thought r cannot equal n.', `${c(n, n)} = 1: there is one way to take everything.`),
        err(c(n, n - 1), 'Thought r must be small compared with n.', `${c(n, n - 1)} = ${c(n, 1)} = ${n}: leave out any one thing.`),
      ],
    });
  }),
  verify(q) {
    const [n, r] = cPairs(answerText(q))[0] ?? [0, 0];
    return r > n;
  },
};

// ---------------------------------------------------------------- c3: nCa = nCb

export const complementTemplate: Template<McqQuestion> = {
  ...mcqMeta('complement-find-n', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(3, 12);
    const d = rng.int(3, 9);
    const b = a + d;
    if (a === 10 && b === 14) return null;
    const answer = a + b;
    return countMcq(rng, {
      prompt: rich(`If ${c('n', a)} = ${c('n', b)}, find n.`),
      conventions: [NOTATION],
      hints: ['nCr = nC(n − r).', 'Two different lower numbers give equal values only when they add up to n.'],
      working: [
        { title: 'Complement', text: `${c('n', a)} = nC(n − ${a}), so n − ${a} = ${b}` },
        { title: 'n', text: `n = ${a} + ${b} = ${answer}` },
      ],
      explanation: `Choosing ${a} things leaves ${b} behind, so each selection matches one of the other kind, and n = ${answer}.`,
      answer,
      errors: [
        err(d, 'Subtracted the lower numbers.', 'The chosen and the left-out things together make n, so the numbers are added.', true),
        err(2 * b, 'Doubled the larger number.', 'The rule adds the two lower numbers; it does not double one.'),
        err(2 * a, 'Doubled the smaller number.', 'The rule adds the two lower numbers; it does not double one.'),
        err(b, 'Gave the larger lower number as n.', `n is the whole set of things, so it is ${a} and ${b} together.`),
        err(whole(answer / 2), 'Took the average of the lower numbers.', 'The two lower numbers add up to n; their average is n ÷ 2.'),
      ],
    });
  }),
  verify(q) {
    const [a, b] = wholeNumbers(q.prompt.text);
    const n = readNumber(answerText(q));
    if (a === undefined || b === undefined) return false;
    return pascal(n, a) === pascal(n, b) && pascal(n, a) > 0;
  },
};

// ---------------------------------------------------------------- c3: nCr = nC(r + k)

export const shiftTemplate: Template<McqQuestion> = {
  ...mcqMeta('complement-find-r', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.int(4, 12);
    const k = rng.pick([2, 3, 4, 5, 6]);
    const n = 2 * r + k;
    if (n === 18 && k === 2) return null;
    return countMcq(rng, {
      prompt: rich(`If ${c(n, 'r')} = ${c(n, `(r + ${k})`)}, find r.`),
      conventions: [NOTATION, 'The two lower numbers are different.'],
      hints: ['Different lower numbers give equal values only when they add up to n.', `r + (r + ${k}) = ${n}.`],
      working: [
        { title: 'Add the lower numbers', text: `r + (r + ${k}) = ${n}` },
        { title: 'Solve', text: `2r = ${n} − ${k} = ${n - k}, so r = ${r}` },
      ],
      explanation: `The lower numbers add up to ${n}, so 2r = ${n - k} and r = ${r}; the other lower number is ${r + k}.`,
      answer: r,
      errors: [
        err(r + k, 'Gave the larger lower number.', `${r + k} is r + ${k}; the question asks for r.`, true),
        err(n - k, 'Did not halve.', `r + (r + ${k}) has two r's, so ${n - k} is 2r.`),
        err(whole(n / 2), 'Halved n and left out the shift.', `The ${k} has to be taken off before halving.`),
        err(k, 'Gave the shift as r.', `${k} is the gap between the lower numbers.`),
        err(n + k, 'Added the shift and did not halve.', `The ${k} is taken off ${n}, and the result is then halved.`),
      ],
    });
  }),
  verify(q) {
    const [n, , k] = wholeNumbers(q.prompt.text);
    const r = readNumber(answerText(q));
    if (n === undefined || k === undefined) return false;
    return pascal(n, r) === pascal(n, r + k) && pascal(n, r) > 0;
  },
};

// ---------------------------------------------------------------- c3: nCr + nC(r − 1)

export const pascalSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('addition-rule-value', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    if (rng.bool()) {
      const top = rng.int(20, 60);
      const low = rng.int(6, 15);
      return countMcq(rng, {
        prompt: rich(`If ${c(top, low)} = ${c(top - 1, low)} + ${c('n', low - 1)}, find n.`),
        conventions: [NOTATION],
        hints: ['nCr + nC(r − 1) = (n + 1)Cr.', 'Both terms on the right have the same upper number.'],
        working: [
          { title: 'Addition rule', text: `${c(top, low)} = ${c(top - 1, low)} + ${c(top - 1, low - 1)}` },
          { title: 'Compare', text: `${c('n', low - 1)} = ${c(top - 1, low - 1)}, so n = ${top - 1}` },
        ],
        explanation: `The rule needs the same upper number in both terms, one less than ${top}, so n = ${top - 1}.`,
        answer: top - 1,
        errors: [
          err(top, 'Kept the upper number of the left side.', `The upper number on the right is one less: ${top - 1}.`, true),
          err(top - 2, 'Lowered the upper number once more.', `Both terms on the right have upper number ${top - 1}.`),
          err(top + 1, 'Raised the upper number.', 'The sum has the larger upper number, so the terms have the smaller one.'),
          err(low, 'Gave the lower number.', 'The question asks for the upper number.'),
        ],
      });
    }
    const n = rng.int(8, 15);
    const r = rng.int(3, 6);
    if (r > n / 2 || (n === 12 && r === 4)) return null;
    const answer = ncr(n + 1, r);
    return countMcq(rng, {
      prompt: rich(`Find the value of ${c(n, r)} + ${c(n, r - 1)}.`),
      conventions: [NOTATION],
      hints: ['nCr + nC(r − 1) = (n + 1)Cr.'],
      working: [
        { title: 'Addition rule', text: `${c(n, r)} + ${c(n, r - 1)} = ${c(n + 1, r)}` },
        { title: 'Value', text: cWork(n + 1, r) },
      ],
      explanation: `Selections of ${r} from ${n + 1} things either leave out one given thing (${c(n, r)}) or include it (${c(n, r - 1)}), so the sum is ${c(n + 1, r)} = ${count(answer)}.`,
      answer,
      errors: [
        err(ncr(n + 1, r - 1), 'Kept the smaller lower number.', `The answer keeps the larger lower number: ${c(n + 1, r)}.`, true),
        err(ncr(n + 1, r + 1), 'Raised the lower number as well.', 'Only the upper number goes up by 1.'),
        err(ncr(n, r), 'Left out the second term.', 'Both terms are added.'),
        err(ncr(n, r - 1), 'Left out the first term.', 'Both terms are added.'),
        err(2 * ncr(n, r), 'Treated the two terms as equal.', `${c(n, r)} and ${c(n, r - 1)} are different values.`),
      ],
    });
  }),
  verify(q) {
    if (/find n/.test(q.prompt.text)) {
      const [[top, low] = [0, 0], [down] = [0]] = cPairs(q.prompt.text);
      const n = readNumber(answerText(q));
      return n === down && pascal(top, low) - pascal(down, low) === pascal(n, low - 1);
    }
    const sum = cPairs(q.prompt.text).reduce((s, [n, r]) => s + pascal(n, r), 0);
    return shows(q, sum);
  },
};

// ---------------------------------------------------------------- c3: applying the addition rule twice

export const pascalTwiceTemplate: Template<McqQuestion> = {
  ...mcqMeta('addition-rule-twice', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(9, 16);
    const r = rng.int(4, Math.floor(n / 2));
    if (n === 12 && r === 5) return null;
    const value = ncr(n + 2, r);
    const options: [number, number][] = [[n + 1, r], [n + 2, r - 1], [n + 2, r + 1], [n + 1, r - 1]];
    if (new Set([value, ...options.map(([a, b]) => ncr(a, b))]).size !== 5) return null;
    const [o1, o2, o3, o4] = options as [[number, number], [number, number], [number, number], [number, number]];
    return textMcq(rng, {
      prompt: rich(`${c(n, r)} + 2 × ${c(n, r - 1)} + ${c(n, r - 2)} is equal to which of these?`),
      conventions: [NOTATION],
      hints: [`Split the middle term: ${c(n, r - 1)} + ${c(n, r - 1)}.`, 'Use nCr + nC(r − 1) = (n + 1)Cr on each pair, then once more.'],
      working: [
        { title: 'Split and pair', text: `[${c(n, r)} + ${c(n, r - 1)}] + [${c(n, r - 1)} + ${c(n, r - 2)}] = ${c(n + 1, r)} + ${c(n + 1, r - 1)}` },
        { title: 'Once more', text: `${c(n + 1, r)} + ${c(n + 1, r - 1)} = ${c(n + 2, r)}` },
      ],
      explanation: `The addition rule, used on two pairs and then on the results, raises the upper number by 2 and keeps the lower number at ${r}: ${c(n + 2, r)}.`,
      correct: c(n + 2, r),
      errors: [
        err(c(...o1), 'Used the addition rule only once.', 'Two steps are needed, so the upper number rises by 2.', true),
        err(c(...o2), 'Kept the middle lower number.', 'The rule keeps the larger lower number each time.'),
        err(c(...o3), 'Raised the lower number as well.', 'Only the upper number rises.'),
        err(c(...o4), 'Used the rule once and kept the smaller lower number.', 'Two steps are needed, and each keeps the larger lower number.'),
      ],
    });
  }),
  verify(q) {
    const terms = cPairs(q.prompt.text);
    const [a, b, d] = terms as [[number, number], [number, number], [number, number]];
    const sum = pascal(a[0], a[1]) + 2 * pascal(b[0], b[1]) + pascal(d[0], d[1]);
    const [n, r] = cPairs(answerText(q))[0] ?? [0, 0];
    return pascal(n, r) === sum;
  },
};

// ---------------------------------------------------------------- c3: an equation in n, by cancelling factorials

export const factorialEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('factorial-equation-find-n', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const form = rng.pick(['next-up', 'next-lower', 'two-factors'] as const);
    if (form === 'two-factors') {
      const [n, k] = rng.pick([[11, 6], [14, 11], [15, 13], [18, 20], [23, 35]] as [number, number][]);
      return countMcq(rng, {
        prompt: rich(`If ${k} × ${c('n', 2)} = ${c('n', 4)}, find n.`),
        conventions: [NOTATION, 'n is a whole number greater than 3.'],
        hints: ['Write both sides with running factors and cancel n(n − 1).', 'What is left is a product of two numbers that differ by 1.'],
        working: [
          { title: 'Write out', text: `${k} × n(n − 1) ÷ 2 = n(n − 1)(n − 2)(n − 3) ÷ 24` },
          { title: 'Cancel', text: `(n − 2)(n − 3) = 12 × ${k} = ${12 * k}` },
          { title: 'Factors', text: `${12 * k} = ${n - 2} × ${n - 3}, so n − 2 = ${n - 2} and n = ${n}` },
        ],
        explanation: `Cancelling leaves (n − 2)(n − 3) = ${12 * k}. The other root of this equation is negative and has no meaning, so n = ${n}.`,
        answer: n,
        errors: [
          err(n - 2, 'Gave n − 2 as n.', `${n - 2} is the larger factor, which is n − 2.`, true),
          err(n - 3, 'Gave n − 3 as n.', `${n - 3} is the smaller factor, which is n − 3.`),
          err(n - 1, 'Took the factors as n − 1 and n − 2.', 'After n(n − 1) is cancelled, n − 2 and n − 3 are left.'),
          err(n + 1, 'Took the factors as n − 3 and n − 4.', 'nC4 has four running factors, from n down to n − 3.'),
        ],
      });
    }
    const low = form === 'next-up' ? 2 : 3;
    const high = low + 1;
    const k = form === 'next-up' ? rng.int(3, 7) : rng.int(2, 5);
    const n = high * k - 1;
    return countMcq(rng, {
      prompt: rich(`If ${k} × ${c('n', low)} = ${c('(n + 1)', high)}, find n.`),
      conventions: [NOTATION, `n is a whole number greater than ${low}.`],
      hints: ['Write both sides as factorials or running factors.', `Cancel what is common; ${low}! and ${high}! remain below.`],
      working: [
        { title: 'Write out', text: low === 2 ? `${k} × n(n − 1) ÷ 2 = (n + 1)n(n − 1) ÷ 6` : `${k} × n(n − 1)(n − 2) ÷ 6 = (n + 1)n(n − 1)(n − 2) ÷ 24` },
        { title: 'Cancel', text: `n + 1 = ${k} × ${high} = ${high * k}` },
        { title: 'n', text: `n = ${high * k} − 1 = ${n}` },
      ],
      explanation: `After cancelling, n + 1 = ${high * k}, so n = ${n}.`,
      answer: n,
      errors: [
        err(high * k, 'Gave n + 1 as n.', `${high * k} is n + 1, so n is one less.`, true),
        err(k - 1, `Took ${high}! below as ${low}!.`, `The right side is divided by ${high}!, and only the left by ${low}!.`),
        err(high * k + low, `Used ${c('n', high)} on the right.`, 'The upper number on the right is n + 1.'),
        err(factorial(high) * k - 1, `Left out the ${low}! on the left.`, `${c('n', low)} is divided by ${low}!.`),
      ],
    });
  }),
  verify(q) {
    const n = readNumber(answerText(q));
    const [k, a, b] = wholeNumbers(q.prompt.text.replace('(n + 1)C', 'nC').replace(/nC/g, ''));
    if (k === undefined || a === undefined || b === undefined) return false;
    const upper = q.prompt.text.includes('(n + 1)C') ? n + 1 : n;
    return k * pascal(n, a) === pascal(upper, b);
  },
};

// ---------------------------------------------------------------- c3: a ratio of two values of nCr

export const factorialRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('factorial-ratio-find-r', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.int(12, 22);
    const r = rng.int(3, 6);
    const low = 2 * r;
    const top = (b + 2) * (b + 1);
    const product = low * (low - 1);
    const div = gcd(top, product);
    const [P, Q] = [top / div, product / div];
    return countMcq(rng, {
      prompt: rich(`If ${c(b + 2, '(2r)')} : ${c(b, '(2r − 2)')} = ${count(P)} : ${count(Q)}, find r.`),
      conventions: [NOTATION, 'r is a positive whole number and both values have a meaning.'],
      hints: [`Write both as factorials; (${b + 2} − 2r)! cancels, because ${b} − (2r − 2) = ${b + 2} − 2r.`, `What is left is ${b + 2} × ${b + 1} ÷ [2r(2r − 1)].`],
      working: [
        { title: 'Ratio', text: `${c(b + 2, '(2r)')} ÷ ${c(b, '(2r − 2)')} = ${b + 2} × ${b + 1} ÷ [2r(2r − 1)]` },
        { title: 'Equation', text: `2r(2r − 1) = ${b + 2} × ${b + 1} × ${count(Q)} ÷ ${count(P)} = ${product}` },
        { title: 'Factors', text: `${product} = ${low} × ${low - 1}, so 2r = ${low} and r = ${r}` },
      ],
      explanation: `The factorials cancel to leave 2r(2r − 1) = ${product}, a product of two numbers that differ by 1, so 2r = ${low} and r = ${r}.`,
      answer: r,
      errors: [
        err(low, 'Gave 2r as r.', `${low} is 2r, so it is halved.`, true),
        err(low - 1, 'Gave the smaller factor as r.', `${low - 1} is 2r − 1, not r.`),
        err(low - 2, 'Gave the lower number of the second value.', `${low - 2} is 2r − 2, not r.`),
        err(r - 1, 'Halved the lower number of the second value.', `(2r − 2) ÷ 2 is r − 1; the question asks for r.`),
      ],
    });
  }),
  verify(q) {
    const [top, , bottom, , , P, Q] = wholeNumbers(q.prompt.text);
    const r = readNumber(answerText(q));
    if (top === undefined || bottom === undefined || P === undefined || Q === undefined) return false;
    const solutions = Array.from({ length: 13 }, (_, i) => i + 1).filter((x) => 2 * x <= top && pascal(top, 2 * x) * Q === pascal(bottom, 2 * x - 2) * P);
    return solutions.length === 1 && solutions[0] === r;
  },
};

// ---------------------------------------------------------------- c3: three neighbouring values

export const neighboursTemplate: Template<McqQuestion> = {
  ...mcqMeta('neighbouring-values', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 14);
    const r = rng.int(2, n - 2);
    if (n === 8 && r === 6) return null;
    const [A, B, C] = [ncr(n, r - 1), ncr(n, r), ncr(n, r + 1)];
    const top = n - r + 1;
    return textMcq(rng, {
      prompt: rich('Three values of nCr with the same n are given. Find n and r.', [table(['nC(r − 1)', 'nCr', 'nC(r + 1)'], [[count(A), count(B), count(C)]])]),
      conventions: [NOTATION],
      hints: ['nCr ÷ nC(r − 1) = (n − r + 1) ÷ r.', 'nC(r + 1) ÷ nCr = (n − r) ÷ (r + 1).', 'Set up two equations and solve them.'],
      working: [
        { title: 'First ratio', text: `${count(B)} ÷ ${count(A)} = (n − r + 1) ÷ r` },
        { title: 'Second ratio', text: `${count(C)} ÷ ${count(B)} = (n − r) ÷ (r + 1)` },
        { title: 'Solve', text: `n = ${n} and r = ${r} fit both: ${top} ÷ ${r} and ${top - 1} ÷ ${r + 1}` },
      ],
      explanation: `Dividing neighbouring values gives two equations in n and r, and they are met only by n = ${n}, r = ${r}.`,
      correct: pairText(n, r),
      errors: [
        err(pairText(n, r - 1), 'Gave the lower number of the first value as r.', `${count(A)} is nC(r − 1), so its lower number is ${r - 1}, which is r − 1.`, true),
        err(pairText(n, r + 1), 'Gave the lower number of the last value as r.', `${count(C)} is nC(r + 1), so its lower number is ${r + 1}, which is r + 1.`),
        ...(n - r === r || n - r === r + 1 || n - r === r - 1
          ? []
          : [err(pairText(n, n - r), 'Gave n − r for r.', `nCr = nC(n − r), but for ${n - r} the value just before it would be ${count(C)}, not ${count(A)}.`)]),
        err(pairText(r, n), 'Swapped n and r.', 'r cannot be more than n.'),
      ],
    });
  }),
  verify(q) {
    const [A, B, C] = rowNumbers(q);
    const [n, r] = wholeNumbers(answerText(q));
    if (n === undefined || r === undefined) return false;
    return pascal(n, r - 1) === A && pascal(n, r) === B && pascal(n, r + 1) === C;
  },
};
