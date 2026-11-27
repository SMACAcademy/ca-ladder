/**
 * Q09 dividing into groups, and selecting then arranging (c9). Verify counts by the factorial route
 * where `generate` chooses group by group, and the reverse for selecting then arranging.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { factorial, ncr, npr, whole } from './Q09.math';
import {
  DIFFERENT,
  c,
  count,
  err,
  mcqMeta,
  countMcq,
  shows,
  wholeNumbers,
  withRetries,
  type McqBody,
} from './Q09.shared';

const THINGS = ['trainees', 'files', 'stalls', 'clients', 'projects', 'volunteers'] as const;

// ---------------------------------------------------------------- c9: groups of different sizes

export const unequalGroupsTemplate: Template<McqQuestion> = {
  ...mcqMeta('groups-of-different-sizes', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 3);
    const b = a + rng.int(1, 2);
    const d = b + rng.int(1, 2);
    const n = a + b + d;
    if (n === 9 || n > 12) return null;
    const things = rng.pick(THINGS);
    const first = ncr(n, a);
    const second = ncr(n - a, b);
    const answer = first * second;
    return countMcq(rng, {
      prompt: rich(`${n} different ${things} are to be divided into three groups of ${a}, ${b} and ${d}. In how many ways can this be done?`),
      conventions: [DIFFERENT, 'The groups are told apart by their sizes.'],
      hints: [`Choose the group of ${a} from ${n}.`, `Choose the group of ${b} from those left; the rest form the last group.`],
      working: [
        { title: 'First group', text: `${c(n, a)} = ${count(first)}` },
        { title: 'Second group', text: `${c(n - a, b)} = ${count(second)}` },
        { title: 'Last group', text: `${c(d, d)} = 1` },
        { title: 'Together', text: `${count(first)} × ${count(second)} × 1 = ${count(answer)}` },
      ],
      explanation: `Choosing the groups one after another leaves fewer to choose from each time, and the last group is what remains: ${count(answer)}, which is ${n}! ÷ (${a}! × ${b}! × ${d}!).`,
      answer,
      errors: [
        err(ncr(n, a) * ncr(n, b), 'Chose the second group from everyone.', 'Those already placed cannot be chosen again.', true),
        err(whole(answer / 6), 'Divided by 3!.', 'That division is only for groups of equal size, which cannot be told apart.'),
        err(whole(answer / 2), 'Divided by 2!.', 'No two groups here have the same size.'),
        err(ncr(n, a) * ncr(n - a, b) * 6, 'Multiplied by 3! for the order of the groups.', 'Groups of different sizes are already told apart.'),
      ],
    });
  }),
  verify(q) {
    const [n, a, b, d] = wholeNumbers(q.prompt.text);
    if (n === undefined || a === undefined || b === undefined || d === undefined) return false;
    return shows(q, factorial(n) / (factorial(a) * factorial(b) * factorial(d)));
  },
};

// ---------------------------------------------------------------- c9: groups of equal size, named or not

/** Group count and size; 12 into 3 unnamed groups is left out. */
const SPLITS: [number, number][] = [[2, 3], [2, 4], [2, 5], [2, 6], [3, 2], [3, 3]];

export const equalGroupsTemplate: Template<McqQuestion> = {
  ...mcqMeta('groups-of-equal-size', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [k, g] = rng.pick(SPLITS);
    const n = k * g;
    const named = rng.bool();
    const things = rng.pick(['trainees', 'auditors', 'volunteers'] as const);
    const seq = Array.from({ length: k }, (_, i) => ncr(n - i * g, g));
    const ordered = seq.reduce((p, x) => p * x, 1);
    const answer = named ? ordered : ordered / factorial(k);
    const places = k === 2 ? 'Pune and Nagpur' : 'Pune, Nagpur and Nashik';
    return countMcq(rng, {
      prompt: rich(
        named
          ? `${n} different ${things} are to be sent in equal numbers to ${k} branches: ${places}. In how many ways can this be done?`
          : `${n} different ${things} are to be split into ${k} equal groups. The groups have no names or tasks. In how many ways can this be done?`,
      ),
      conventions: [DIFFERENT, named ? 'The branches are different, so where each one goes matters.' : 'Only who is with whom matters, so swapping two whole groups changes nothing.'],
      hints: ['Choose the groups one after another and multiply.', named ? 'The branches have names, so no further division is needed.' : `Divide by ${k}!, because the same split arises in ${k}! orders.`],
      working: [
        { title: 'One after another', text: `${seq.map((_, i) => c(n - i * g, g)).join(' × ')} = ${count(ordered)}` },
        { title: named ? 'Named places' : 'Unnamed groups', text: named ? 'The places differ, so the count stands.' : `${count(ordered)} ÷ ${k}! = ${count(answer)}` },
      ],
      explanation: named ? `The branches are different, so each order of filling them is a different result: ${count(answer)}.` : `The same split arises in ${k}! orders, so the count is divided by ${k}!: ${count(answer)}.`,
      answer,
      errors: [
        err(named ? ordered / factorial(k) : ordered, named ? 'Divided by the number of orders of the groups.' : 'Did not divide for the order of the groups.', named ? 'The branches have names, so swapping two of them gives a different result.' : 'Unnamed groups can be swapped without changing anything.', true),
        err(seq.reduce((s, x) => s + x, 0), 'Added the stages.', 'The stages happen together, so multiply.'),
        err(ordered * factorial(k), `Multiplied by ${k}!.`, named ? 'Filling the branches one after another already counts who goes where.' : `The ${k}! orders of the groups are divided out, not multiplied in.`),
        err(ncr(n, g), 'Stopped after the first group.', 'Every group has to be chosen.'),
        err(whole(ordered / k), `Divided by ${k} instead of ${k}!.`, `${k} groups can be put in order in ${k}! ways.`),
      ],
    });
  }),
  verify(q) {
    const [n, k] = wholeNumbers(q.prompt.text);
    if (n === undefined || k === undefined) return false;
    const g = n / k;
    const named = /branches/.test(q.prompt.text);
    return shows(q, factorial(n) / (factorial(g) ** k * (named ? 1 : factorial(k))));
  },
};

// ---------------------------------------------------------------- c9: select, then arrange

export const selectArrangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('select-then-arrange', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(5, 9);
    const b = rng.int(3, 5);
    const [x, y] = rng.pick([[2, 1], [1, 2], [2, 2]] as [number, number][]);
    const short = x + y === 3;
    const groups = ncr(a, x) * ncr(b, y);
    const t = x + y;
    const answer = groups * factorial(t);
    const words = rng.bool();
    return countMcq(rng, {
      prompt: rich(
        words
          ? `From ${a} different consonants and ${b} different vowels, how many words can be formed, each with ${x} consonants and ${y} vowels?`
          : `From ${a} different letters and ${b} different digits, how many codes can be formed, each with ${x} letters and ${y} digits?`,
      ),
      conventions: [
        words ? 'A word is any arrangement of its letters, with or without a meaning.' : 'A code is any arrangement of its letters and digits.',
        'No letter or digit is used twice in one word or code.',
      ],
      hints: ['First select what goes in; order does not matter yet.', `Then arrange the ${t} chosen things.`],
      working: [
        { title: 'Select', text: `${c(a, x)} × ${c(b, y)} = ${count(ncr(a, x))} × ${count(ncr(b, y))} = ${count(groups)}` },
        { title: 'Arrange', text: `${t}! = ${factorial(t)}` },
        { title: 'Total', text: `${count(groups)} × ${factorial(t)} = ${count(answer)}` },
      ],
      explanation: `Each selection of ${t} can be arranged in ${t}! ways, so the count is ${count(groups)} × ${factorial(t)} = ${count(answer)}.`,
      answer,
      errors: [
        ...(short
          ? [
              err(groups, 'Stopped at the selection.', `Each selection gives ${t}! different orders.`, true),
              err(npr(a, x) * npr(b, y), 'Arranged within each kind only.', 'The two kinds mix in one order, so all the chosen things are arranged together.'),
            ]
          : [
              err(npr(a, x) * npr(b, y), 'Arranged within each kind only.', 'The two kinds mix in one order, so all the chosen things are arranged together.', true),
              err(groups, 'Stopped at the selection.', `Each selection gives ${t}! different orders.`),
            ]),
        err(groups * factorial(x) * factorial(y) * 2, 'Arranged each kind and swapped the two blocks.', 'The two kinds need not stay in blocks.'),
        err(ncr(a + b, t) * factorial(t), 'Pooled the two kinds.', `Exactly ${x} and ${y} are needed from their own kinds.`),
        err(groups * factorial(t + 1), 'Arranged one thing too many.', `${t} things are arranged.`),
      ],
    });
  }),
  verify(q) {
    const [a, b, x, y] = wholeNumbers(q.prompt.text);
    if (a === undefined || b === undefined || x === undefined || y === undefined) return false;
    // Position by position: choose which places hold the first kind, then fill each kind in order.
    return shows(q, ncr(x + y, x) * npr(a, x) * npr(b, y));
  },
};
