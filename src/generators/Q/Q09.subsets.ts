/**
 * Q09 taking some or all (c7): 2^n − 1, alike things, a choice from each section, votes, and
 * letters of a word with repeats. Verify walks the choices one by one.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { countAlike, countSelections, letterCounts, ncr, taken, whole } from './Q09.math';
import {
  DIFFERENT,
  SELECTION,
  c,
  count,
  err,
  mcqMeta,
  countMcq,
  person,
  rowNumbers,
  shows,
  wholeNumbers,
  withRetries,
  type McqBody,
} from './Q09.shared';

// ---------------------------------------------------------------- c7: one or more of n things

const CHOICES = [
  { what: 'add-on services', frame: (who: string, n: number) => `${who} can buy one or more of ${n} different add-on services with a phone plan.` },
  { what: 'clubs', frame: (who: string, n: number) => `${who} will join one or more of ${n} different clubs at college.` },
  { what: 'charities', frame: (who: string, n: number) => `${who} will donate to one or more of ${n} different charities.` },
  { what: 'magazines', frame: (who: string, n: number) => `${who} will subscribe to one or more of ${n} different magazines.` },
  { what: 'courses', frame: (who: string, n: number) => `${who} can enrol in one or more of ${n} different evening courses.` },
] as const;

export const someOrAllTemplate: Template<McqQuestion> = {
  ...mcqMeta('one-or-more', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(4, 10);
    const scene = rng.pick(CHOICES);
    const answer = 2 ** n - 1;
    return countMcq(rng, {
      prompt: rich(`${scene.frame(person(rng), n)} In how many ways can the choice be made?`),
      conventions: [DIFFERENT, 'The choice must include at least one.'],
      hints: ['Each thing is either taken or left: 2 ways each.', 'Reject the one case where everything is left.'],
      working: [
        { title: 'Take or leave', text: `2 × 2 × ... ${n} times = 2^${n} = ${count(2 ** n)}` },
        { title: 'Reject taking nothing', text: `${count(2 ** n)} − 1 = ${count(answer)}` },
      ],
      explanation: `Each of the ${n} is taken or left, giving ${count(2 ** n)} cases; one of them takes nothing, so ${count(answer)} remain.`,
      answer,
      errors: [
        err(2 ** n, 'Did not reject the case of taking nothing.', 'The choice must include at least one.', true),
        err(2 ** n - 2, 'Also rejected taking everything.', 'Taking all of them is allowed.'),
        err(2 * n - 1, 'Multiplied 2 by n instead of raising 2 to the power n.', 'Two ways for each thing multiply: 2^n.'),
        err(2 ** (n - 1) - 1, 'Used n − 1 as the power.', `There are ${n} things, each with two ways.`),
        err(2 ** (n + 1) - 1, 'Used n + 1 as the power.', `There are ${n} things, each with two ways.`),
        err(ncr(n, Math.floor(n / 2)), 'Counted selections of one size only.', 'Any size from 1 to n is allowed.'),
      ],
    });
  }),
  verify(q) {
    const n = wholeNumbers(q.prompt.text)[0] as number;
    let sum = 0;
    for (let r = 1; r <= n; r++) sum += countSelections(n, r);
    return shows(q, sum);
  },
};

// ---------------------------------------------------------------- c7: alike things

const ALIKE = [
  { who: 'A stationer', kinds: ['pens', 'pencils', 'erasers'], note: 'Items of one kind are exactly alike.' },
  { who: 'A fruit seller', kinds: ['mangoes', 'apples', 'oranges'], note: 'Fruits of one kind are taken as exactly alike.' },
  { who: 'A sweet shop', kinds: ['ladoos', 'barfis', 'jalebis'], note: 'Sweets of one kind are exactly alike.' },
] as const;

export const alikeTemplate: Template<McqQuestion> = {
  ...mcqMeta('alike-things-one-or-more', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const stock = [rng.int(2, 5), rng.int(2, 5), rng.int(1, 4)] as [number, number, number];
    const [a, b, d] = stock;
    const scene = rng.pick(ALIKE);
    const product = (a + 1) * (b + 1) * (d + 1);
    const answer = product - 1;
    return countMcq(rng, {
      prompt: rich(`${scene.who} has the stock below. A customer takes one or more items. How many different selections can the customer make?`, [
        table(scene.kinds.map((k) => `${k.charAt(0).toUpperCase()}${k.slice(1)}`), [[String(a), String(b), String(d)]]),
      ]),
      conventions: [scene.note, 'Only what is taken matters, not the order of taking.', 'The customer takes at least one item.'],
      hints: ['From p alike things you can take 0, 1, 2, ... or p: that is p + 1 ways.', 'Multiply across the kinds, then reject taking nothing.'],
      working: [
        { title: 'Ways for each kind', text: `${a + 1}, ${b + 1} and ${d + 1}` },
        { title: 'Together', text: `${a + 1} × ${b + 1} × ${d + 1} = ${count(product)}` },
        { title: 'Reject taking nothing', text: `${count(product)} − 1 = ${count(answer)}` },
      ],
      explanation: `Alike things differ only in how many are taken, so each kind gives one more way than its stock. Less the empty choice: ${count(answer)}.`,
      answer,
      errors: [
        err(product, 'Did not reject the case of taking nothing.', 'The customer takes at least one item.', true),
        err(2 ** (a + b + d) - 1, 'Treated all the items as different.', 'Alike items differ only in how many are taken.'),
        err(a * b * d - 1, 'Used the stock for each kind, not stock + 1.', 'Taking none of a kind is one more way.'),
        err(a * b * d, 'Multiplied the stocks.', 'Each kind has stock + 1 ways, and taking nothing is rejected.'),
        err(product - 2, 'Also rejected taking everything.', 'Taking all the items is allowed.'),
      ],
    });
  }),
  verify(q) {
    return shows(q, countAlike(rowNumbers(q)));
  },
};

// ---------------------------------------------------------------- c7: at least one from each section

export const eachSectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('at-least-one-from-each-section', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(3, 6);
    const b = rng.int(3, 6);
    if (a === 6 && b === 4) return null;
    const who = person(rng);
    const answer = (2 ** a - 1) * (2 ** b - 1);
    return countMcq(rng, {
      prompt: rich(`A paper has ${a} questions in Section A and ${b} in Section B. ${who} may attempt as many as desired but must attempt at least one from each section. In how many ways can ${who} choose the questions?`),
      conventions: SELECTION,
      hints: ['Each section is a “one or more” choice of its own.', 'Multiply the two sections.'],
      working: [
        { title: 'Section A', text: `2^${a} − 1 = ${2 ** a - 1}` },
        { title: 'Section B', text: `2^${b} − 1 = ${2 ** b - 1}` },
        { title: 'Together', text: `${2 ** a - 1} × ${2 ** b - 1} = ${count(answer)}` },
      ],
      explanation: `Each section must have at least one question, so the empty choice goes from each section before multiplying: ${count(answer)}.`,
      answer,
      errors: [
        err(2 ** (a + b) - 1, 'Treated the two sections as one.', 'That allows all the questions to come from one section.', true),
        err(2 ** a + 2 ** b - 2, 'Added the two sections.', 'Both choices are made together, so multiply.'),
        err(2 ** (a + b), 'Did not reject the empty choices.', 'Each section needs at least one question.'),
        err((2 ** a - 1) * 2 ** b, 'Rejected the empty choice in Section A only.', 'Section B also needs at least one question.'),
        err(a * b, 'Took one question from each section only.', 'More than one may be attempted in a section.'),
      ],
    });
  }),
  verify(q) {
    const [a, b] = wholeNumbers(q.prompt.text);
    if (a === undefined || b === undefined) return false;
    let sum = 0;
    for (let r = 2; r <= a + b; r++) sum += countSelections(a + b, r, (has) => taken(has, 0, a) >= 1 && taken(has, a, a + b) >= 1);
    return shows(q, sum);
  },
};

// ---------------------------------------------------------------- c7: votes up to a limit

export const votesTemplate: Template<McqQuestion> = {
  ...mcqMeta('votes-up-to-seats', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 10);
    const k = rng.int(3, 4);
    let sum = 0;
    const parts: string[] = [];
    for (let r = 1; r <= k; r++) {
      sum += ncr(n, r);
      parts.push(c(n, r));
    }
    return countMcq(rng, {
      prompt: rich(`In a society election ${n} candidates stand for ${k} seats. A member may vote for any number of candidates from 1 up to the number of seats. In how many ways can a member vote?`),
      conventions: [...SELECTION, 'A vote is for a set of candidates. A blank vote is not allowed.'],
      hints: [`A member can vote for 1, 2, ... or ${k} candidates.`, 'Add the counts for each number of votes.'],
      working: [{ title: 'Add the cases', text: `${parts.join(' + ')} = ${parts.map((_, i) => count(ncr(n, i + 1))).join(' + ')} = ${count(sum)}` }],
      explanation: `Voting for 1 to ${k} candidates are separate cases, so they are added: ${count(sum)}.`,
      answer: sum,
      errors: [
        err(ncr(n, k), 'Counted only a full vote.', `A member may vote for fewer than ${k}.`, true),
        err(2 ** n - 1, 'Allowed any number of votes.', `No more than ${k} may be chosen.`),
        err(sum + 1, 'Counted a blank vote.', 'A blank vote is not allowed.'),
        err(sum - ncr(n, k), `Stopped one short of ${k}.`, `Voting for all ${k} seats is allowed.`),
      ],
    });
  }),
  verify(q) {
    const [n, k] = wholeNumbers(q.prompt.text);
    if (n === undefined || k === undefined) return false;
    let sum = 0;
    for (let r = 1; r <= k; r++) sum += countSelections(n, r);
    return shows(q, sum);
  },
};

// ---------------------------------------------------------------- c7: letters of a word with repeats

/** Words with no letter more than twice and at least two letters twice. */
const WORDS = ['COMMITTEE', 'ACCOUNTANT', 'PROPERTY', 'BALLOON', 'KOLKATA', 'TIRUPATI', 'CHANDIGARH', 'SALARIES', 'INTEREST', 'PRINCIPAL', 'TAXATION'] as const;

export const lettersTemplate: Template<McqQuestion> = {
  ...mcqMeta('letters-with-repeats', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const word = rng.pick(WORDS);
    const counts = letterCounts(word);
    const kinds = counts.length;
    const p = counts.filter((x) => x === 2).length;
    if (p < 2) return null;
    const twoPairs = ncr(p, 2);
    const pairMore = p * ncr(kinds - 1, 2);
    const allDifferent = ncr(kinds, 4);
    const answer = twoPairs + pairMore + allDifferent;
    return countMcq(rng, {
      prompt: rich(`How many different selections of 4 letters can be made from the letters of the word ${word}?`),
      conventions: ['Letters that are the same are alike, so only which letters are taken, and how many of each, matters.'],
      hints: [`The word has ${kinds} different letters, and ${p} of them come twice.`, 'Cases: two pairs; one pair and two other letters; four different letters.'],
      working: [
        { title: 'Two pairs', text: `${c(p, 2)} = ${count(twoPairs)}` },
        { title: 'One pair and two others', text: `${c(p, 1)} × ${c(kinds - 1, 2)} = ${p} × ${count(ncr(kinds - 1, 2))} = ${count(pairMore)}` },
        { title: 'All different', text: `${c(kinds, 4)} = ${count(allDifferent)}` },
        { title: 'Total', text: `${count(twoPairs)} + ${count(pairMore)} + ${count(allDifferent)} = ${count(answer)}` },
      ],
      explanation: `No letter comes more than twice, so these three cases are all there are: ${count(answer)} selections.`,
      answer,
      errors: [
        err(ncr(word.length, 4), 'Treated every letter of the word as different.', 'Repeated letters are alike, so many of those selections are the same.', true),
        err(allDifferent, 'Counted only four different letters.', 'A selection may use a repeated letter twice.'),
        err(pairMore + allDifferent, 'Left out the case of two pairs.', 'Two repeated letters may each be taken twice.'),
        err(twoPairs + allDifferent, 'Left out the case of one pair and two others.', 'That is usually the largest case.'),
        err(twoPairs + whole(p * ncr(kinds, 2)) + allDifferent, 'Chose the other two letters from all the kinds, including the pair’s own letter.', 'The pair’s letter cannot be chosen again as a different letter.'),
      ],
    });
  }),
  verify(q) {
    const word = /word ([A-Z]+)/.exec(q.prompt.text)?.[1] ?? '';
    return word !== '' && shows(q, countAlike(letterCounts(word), 4));
  },
};
