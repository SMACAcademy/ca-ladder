/**
 * Q08 templates on arrangements with conditions: a particular thing placed, left out or included
 * (c4), things kept together or apart (c5), and round tables and necklaces (c9). Each verify counts
 * the arrangements one by one from the printed figures, cutting off any that break the condition.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  DIFFERENT,
  P,
  ROUND,
  ROW,
  count,
  countArrangements,
  countMcq,
  err,
  fact,
  labels,
  mcqMeta,
  numbersIn,
  person,
  product,
  shows,
  withRetries,
  type McqBody,
} from './Q08.shared';

const GROUPS = ['trainees', 'cashiers', 'auditors', 'clerks', 'interns'];

/** True when `a` and `b` stand side by side in a full row. */
const adjacent = (seq: readonly string[], a: string, b: string) => {
  const i = seq.indexOf(a);
  const j = seq.indexOf(b);
  return Math.abs(i - j) === 1;
};

// ---------------------------------------------------------------- c4: one person at the end

export const fixedEndTemplate: Template<McqQuestion> = {
  ...mcqMeta('one-person-fixed', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 8);
    const who = person(rng);
    const group = rng.pick(GROUPS);
    const answer = fact(n - 1);
    return countMcq(rng, {
      prompt: rich(`${n} ${group}, including ${who}, stand in a row for a photograph. ${who} must stand at the left end of the row. How many arrangements are possible?`),
      conventions: [DIFFERENT, ROW],
      hints: [`${who}’s place is settled. Who is left, and how many places?`],
      working: [{ title: 'Arrange the rest', text: `${n - 1}! = ${count(answer)}` }],
      explanation: `With ${who} fixed, the other ${n - 1} fill ${n - 1} places in ${n - 1}! = ${count(answer)} ways.`,
      answer,
      errors: [
        err(fact(n), 'Ignored the condition.', `${n}! counts every row, including those with someone else at the left end.`, true),
        err(fact(n - 2), 'Removed two people instead of one.', `Only ${who} is fixed, so ${n - 1} people remain.`),
        err(2 * fact(n - 1), 'Allowed either end.', 'The question fixes the left end only.'),
        err(fact(n) - fact(n - 1), `Counted the rows with ${who} away from the left end.`, 'That is the opposite condition.'),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    return shows(q, countArrangements(labels(n), n, (s) => s[0] === 'p0'));
  },
};

// ---------------------------------------------------------------- c4: two people at the two ends

export const bothEndsTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-people-at-the-ends', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([5, 6, 8]);
    const a = person(rng);
    let b = person(rng);
    if (a === b) b = a === 'Meera' ? 'Arjun' : 'Meera';
    const group = rng.pick(GROUPS);
    const answer = 2 * fact(n - 2);
    return countMcq(rng, {
      prompt: rich(`${n} ${group}, including ${a} and ${b}, sit in a row of ${n} chairs. ${a} and ${b} must take the two end chairs. In how many ways can they all be seated?`),
      conventions: [DIFFERENT, ROW],
      hints: [`In how many ways can ${a} and ${b} take the two ends?`, `Then arrange the other ${n - 2} between them.`],
      working: [
        { title: 'The ends', text: '2! = 2' },
        { title: 'The middle', text: `${n - 2}! = ${count(fact(n - 2))}` },
        { title: 'Both', text: `2 × ${count(fact(n - 2))} = ${count(answer)}` },
      ],
      explanation: `The two can take the ends in 2 ways, and the other ${n - 2} fill the middle in ${n - 2}! ways: ${count(answer)}.`,
      answer,
      errors: [
        err(fact(n - 2), `Forgot that ${a} and ${b} can swap ends.`, `Each may take either end, so multiply by 2.`, true),
        err(2 * fact(n - 1), 'Arranged one person too many in the middle.', `With both ends taken, ${n - 2} chairs are left.`),
        err(fact(n), 'Ignored the condition.', `${n}! counts every seating, including those with others at the ends.`),
        err(fact(n - 1), 'Fixed only one of the two.', `Both ${a} and ${b} have their places settled.`),
        err(2 * fact(n - 3), 'Arranged one person too few in the middle.', `${n - 2} people stay to fill the chairs between the ends.`),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    const ends = (s: readonly string[]) => s.length === n && (s[0] === 'p0' || s[0] === 'p1') && (s[n - 1] === 'p0' || s[n - 1] === 'p1');
    return shows(q, countArrangements(labels(n), n, (s) => s.length < n || ends(s)));
  },
};

// ---------------------------------------------------------------- c4: a particular thing always or never used

const DISPLAYS = [
  { items: 'different sarees', place: 'window stands', one: 'the silk saree' },
  { items: 'different gadgets', place: 'shelf spots', one: 'the new phone' },
  { items: 'different paintings', place: 'wall hooks', one: 'the landscape' },
  { items: 'different trophies', place: 'cabinet spaces', one: 'the state trophy' },
];

export const particularThingTemplate: Template<McqQuestion> = {
  ...mcqMeta('particular-thing-always-or-never', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 10);
    const r = rng.int(3, 4);
    if (n === 10 && r === 4) return null;
    const d = rng.pick(DISPLAYS);
    const always = rng.bool();
    const answer = always ? r * P(n - 1, r - 1) : P(n - 1, r);
    const base = `A shop has ${n} ${d.items} and ${r} ${d.place} in a line, and one item goes on each.`;
    return countMcq(rng, {
      prompt: rich(always ? `${base} ${d.one[0]?.toUpperCase()}${d.one.slice(1)} must always be displayed. In how many ways can the line be filled?` : `${base} ${d.one[0]?.toUpperCase()}${d.one.slice(1)} must never be displayed. In how many ways can the line be filled?`),
      conventions: ['Each item can fill only one place, and the order along the line counts.'],
      hints: always
        ? [`First choose which of the ${r} places the item takes.`, `Then fill the other ${r - 1} places from the other ${n - 1} items.`]
        : [`Set the item aside: ${n - 1} items are left for ${r} places.`],
      working: always
        ? [
            { title: 'Place the item', text: `${r} places to choose from` },
            { title: 'Fill the rest', text: `${n - 1}P${r - 1} = ${product(n - 1, r - 1)} = ${count(P(n - 1, r - 1))}` },
            { title: 'Both', text: `${r} × ${count(P(n - 1, r - 1))} = ${count(answer)}` },
          ]
        : [{ title: `${n - 1}P${r}`, text: `${product(n - 1, r)} = ${count(answer)}` }],
      explanation: always
        ? `The item can take any of ${r} places, and the rest fill in ${n - 1}P${r - 1} ways, so the count is r × (n − 1)P(r − 1) = ${count(answer)}.`
        : `Leaving the item out means filling ${r} places from ${n - 1} items: (n − 1)Pr = ${count(answer)}.`,
      answer,
      errors: always
        ? [
            err(P(n - 1, r - 1), `Forgot that the item can take any of the ${r} places.`, `Multiply by ${r} for the place it takes.`, true),
            err(P(n, r), 'Ignored the condition.', `${n}P${r} includes the lines that leave the item out.`),
            err(P(n - 1, r), 'Counted the lines that leave the item out.', 'That is the count for an item that is never used.'),
            err(r * P(n, r - 1), 'Did not take the item out before filling the other places.', `It is already placed, so only ${n - 1} items remain.`),
          ]
        : [
            err(P(n, r), 'Ignored the condition.', `${n}P${r} includes the lines that show the item.`, true),
            err(r * P(n - 1, r - 1), 'Counted the lines that always show the item.', 'That is the opposite condition.'),
            err(P(n - 1, r - 1), `Filled ${r - 1} places instead of ${r}.`, `All ${r} places are filled from the ${n - 1} items left.`),
            err(P(n - 2, r), 'Took two items out.', `Only one item is left out, so ${n - 1} remain.`),
          ],
    });
  }, 40),
  verify(q) {
    const [n = 0, r = 0] = numbersIn(q.prompt.text);
    const always = q.prompt.text.includes('must always');
    const ways = countArrangements(labels(n), r, (s) => (always ? s.length < r || s.includes('p0') : !s.includes('p0')));
    return shows(q, ways);
  },
};

// ---------------------------------------------------------------- c5: two together

const BOOKS = ['books on a shelf', 'files on a rack', 'ledgers on a shelf'];

export const togetherPairTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-always-together', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 8);
    const b = rng.pick(BOOKS);
    const answer = 2 * fact(n - 1);
    return countMcq(rng, {
      prompt: rich(`${n} different ${b} are to be arranged in a line. Two particular ones must always be next to each other. How many arrangements are possible?`),
      conventions: ['The line runs left to right, so a different order is a different arrangement.'],
      hints: ['Tie the two together and treat them as one item.', 'Then remember they can swap places inside the tie.'],
      working: [
        { title: 'Items to arrange', text: `${n} − 1 = ${n - 1} items, in ${n - 1}! = ${count(fact(n - 1))} ways` },
        { title: 'Swap inside the pair', text: `2! = 2` },
        { title: 'Both', text: `2 × ${count(fact(n - 1))} = ${count(answer)}` },
      ],
      explanation: `The pair counts as one item, so ${n - 1} items arrange in ${n - 1}! ways, and the pair can stand in 2 orders: ${count(answer)}.`,
      answer,
      errors: [
        err(fact(n - 1), 'Forgot that the two can swap places.', 'The pair can stand in 2 orders, so multiply by 2.', true),
        err(fact(n), 'Ignored the condition.', `${n}! includes lines with the two apart.`),
        err((n - 2) * fact(n - 1), 'Counted the arrangements with the two apart.', 'That is the opposite condition.'),
        err(2 * fact(n), 'Multiplied by 2 without tying the pair.', `The pair is one item, so ${n - 1} items are arranged, not ${n}.`),
        err(2 * fact(n - 2), 'Took the tied pair out of the row altogether.', `The pair still takes up a place, so ${n - 1} items are arranged.`),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    return shows(q, countArrangements(labels(n), n, (s) => s.length < n || adjacent(s, 'p0', 'p1')));
  },
};

// ---------------------------------------------------------------- c5: two never together

export const neverTogetherTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-never-together', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 8);
    const a = person(rng);
    let b = person(rng);
    if (a === b) b = a === 'Meera' ? 'Arjun' : 'Meera';
    const group = rng.pick(GROUPS);
    const answer = fact(n) - 2 * fact(n - 1);
    return countMcq(rng, {
      prompt: rich(`${n} ${group}, including ${a} and ${b}, stand in a row. ${a} and ${b} must not stand next to each other. How many arrangements are possible?`),
      conventions: [DIFFERENT, ROW],
      hints: ['Never together = all arrangements − arrangements with the two together.'],
      working: [
        { title: 'All', text: `${n}! = ${count(fact(n))}` },
        { title: 'Together', text: `2 × ${n - 1}! = ${count(2 * fact(n - 1))}` },
        { title: 'Apart', text: `${count(fact(n))} − ${count(2 * fact(n - 1))} = ${count(answer)}` },
      ],
      explanation: `Take the rows with the two side by side away from all rows: ${n}! − 2 × ${n - 1}! = (${n} − 2) × ${n - 1}! = ${count(answer)}.`,
      answer,
      errors: [
        err(2 * fact(n - 1), 'Stopped at the count with the two together.', 'That is the number to take away from all the arrangements.', true),
        err(fact(n), 'Ignored the condition.', `${n}! includes rows with the two side by side.`),
        err(fact(n) - fact(n - 1), 'Forgot that the two can swap when subtracting.', `The rows with the two together number 2 × ${n - 1}!, not ${n - 1}!.`),
        err((n - 3) * fact(n - 1), 'Used n − 3 as the multiplier.', `n! − 2(n − 1)! = (n − 2)(n − 1)!, so the multiplier is ${n - 2}.`),
        err((n - 2) * fact(n - 2), 'Used (n − 2)! in the factored answer.', `n! − 2(n − 1)! keeps the factor ${n - 1}!, so the answer is (n − 2) × ${n - 1}!.`),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    return shows(q, countArrangements(labels(n), n, (s) => s.length < n || !adjacent(s, 'p0', 'p1')));
  },
};

// ---------------------------------------------------------------- c5: subjects kept in blocks

const SUBJECTS = ['Accounts', 'Law', 'Statistics', 'Economics', 'Tax'];

export const subjectBlocksTemplate: Template<McqQuestion> = {
  ...mcqMeta('groups-kept-in-blocks', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [s1, s2, s3] = rng.shuffle(SUBJECTS);
    const a = rng.int(2, 4);
    const b = rng.int(2, 4);
    const c = rng.int(2, 4);
    if (a === 2 && b === 2 && c === 2) return null;
    const inner = fact(a) * fact(b) * fact(c);
    const answer = 6 * inner;
    return countMcq(rng, {
      prompt: rich(`A seminar day has ${a} ${s1} talks, ${b} ${s2} talks and ${c} ${s3} talks, all different, given one after another. All the talks on a subject must run as one unbroken session. In how many ways can the day be ordered?`),
      conventions: ['The talks run one at a time, so a different order is a different day.'],
      hints: ['Each subject is one block, so first arrange the 3 blocks.', 'Then arrange the talks inside each block.'],
      working: [
        { title: 'Blocks', text: '3! = 6' },
        { title: 'Inside the blocks', text: `${a}! × ${b}! × ${c}! = ${count(inner)}` },
        { title: 'Both', text: `6 × ${count(inner)} = ${count(answer)}` },
      ],
      explanation: `The 3 blocks arrange in 3! ways, and inside them the talks arrange in ${a}! × ${b}! × ${c}! ways: ${count(answer)}.`,
      answer,
      errors: [
        err(inner, 'Forgot to arrange the blocks themselves.', 'The 3 subjects can come in any order, so multiply by 3!.', true),
        err(2 * inner, 'Used 2 orders for the blocks.', '3 blocks arrange in 3! = 6 orders.'),
        err(6 * a * b * c, 'Multiplied by the numbers of talks, not their factorials.', `The ${a} talks of a block arrange in ${a}! ways.`),
        err(6 * (fact(a) + fact(b) + fact(c)), 'Added the arrangements inside the blocks.', 'All three blocks are arranged at once, so the counts multiply.'),
        err(27 * inner, 'Used 3^3 for the order of the blocks.', 'Each block is used once, so their orders number 3! = 6.'),
        err(36 * inner, 'Counted the order of the blocks twice.', 'The blocks are arranged once, so 3! appears once.'),
      ],
    });
  }, 40),
  verify(q) {
    const [a = 0, b = 0, c = 0] = numbersIn(q.prompt.text);
    const inside = countArrangements(labels(a), a) * countArrangements(labels(b), b) * countArrangements(labels(c), c);
    return shows(q, countArrangements(['a', 'b', 'c'], 3) * inside);
  },
};

// ---------------------------------------------------------------- c5: gaps

export const gapsTemplate: Template<McqQuestion> = {
  ...mcqMeta('no-two-next-to-each-other', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [m, k] = rng.pick([[3, 3], [5, 3], [5, 4], [6, 3]] as const);
    const [big, small] = rng.pick([['seniors', 'juniors'], ['managers', 'trainees'], ['players', 'substitutes']] as const);
    const gaps = m + 1;
    const answer = fact(m) * P(gaps, k);
    return countMcq(rng, {
      prompt: rich(`${m} ${big} and ${k} ${small}, all different people, stand in a row for a team photograph. No two ${small} may stand next to each other. How many arrangements are possible?`),
      conventions: [ROW],
      hints: [`Line up the ${big} first.`, `${m} ${big} leave ${gaps} gaps, counting both ends. Each of the ${small} takes a different gap.`],
      working: [
        { title: 'The first group', text: `${m}! = ${count(fact(m))}` },
        { title: 'Gaps', text: `${m} people make ${gaps} gaps` },
        { title: 'The second group', text: `${gaps}P${k} = ${product(gaps, k)} = ${count(P(gaps, k))}` },
        { title: 'Both', text: `${count(fact(m))} × ${count(P(gaps, k))} = ${count(answer)}` },
      ],
      explanation: `The ${big} arrange in ${m}! ways and leave ${gaps} gaps; the ${k} ${small} take different gaps in ${gaps}P${k} ways, giving ${count(answer)}.`,
      answer,
      errors: [
        err(fact(m + k) - fact(m + 1) * fact(k), `Took away only the rows with all the ${small} in one block.`, `That leaves rows with two ${small} side by side, which the question forbids.`, true),
        err(fact(m) * P(m, k), 'Counted one gap fewer than there are.', `${m} people leave ${m - 1} gaps between them and 2 at the ends, which is ${gaps}.`),
        err(fact(m) * P(m - 1, k), 'Left out both end gaps.', 'The row’s two ends are gaps as well.'),
        err(fact(m) * gaps ** k, `Let two of the ${small} share a gap.`, `Two in one gap would stand side by side, so each takes a different gap.`),
      ],
    });
  }, 40),
  verify(q) {
    const [m = 0, k = 0] = numbersIn(q.prompt.text);
    const row = [...labels(m, 's'), ...labels(k, 'j')];
    const fine = (s: readonly string[]) => {
      const n = s.length;
      return n < 2 || !(s[n - 1]?.startsWith('j') === true && s[n - 2]?.startsWith('j') === true);
    };
    return shows(q, countArrangements(row, m + k, fine));
  },
};

// ---------------------------------------------------------------- c5: alternating groups

export const alternateRowTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-groups-alternate', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = rng.pick([[3, 2], [4, 3], [5, 4], [3, 3], [4, 4], [5, 5]] as const);
    const equal = a === b;
    const inner = fact(a) * fact(b);
    const answer = equal ? 2 * inner : inner;
    return countMcq(rng, {
      prompt: rich(`${a} accountants and ${b} lawyers, all different people, sit in a row of ${a + b} chairs. No two accountants and no two lawyers may sit next to each other. In how many ways can they sit?`),
      conventions: [ROW],
      hints: ['The two groups must take turns along the row.', equal ? 'With equal groups, either group can take the first chair.' : 'With one person more in a group, that group must take both end chairs.'],
      working: equal
        ? [
            { title: 'Each group in its chairs', text: `${a}! × ${b}! = ${count(inner)}` },
            { title: 'Who starts', text: 'Either group can start: 2 ways' },
            { title: 'Both', text: `2 × ${count(inner)} = ${count(answer)}` },
          ]
        : [
            { title: 'The pattern is forced', text: 'Accountants take chairs 1, 3, 5, ... and lawyers the chairs between' },
            { title: 'Each group in its chairs', text: `${a}! × ${b}! = ${count(answer)}` },
          ],
      explanation: equal
        ? `The groups alternate, and either can start, so the count is 2 × ${a}! × ${b}! = ${count(answer)}.`
        : `The accountants, being more, must take both ends, so only one pattern exists and the count is ${a}! × ${b}! = ${count(answer)}.`,
      answer,
      errors: equal
        ? [
            err(inner, 'Forgot that either group can start.', 'A row starting with a lawyer is different from one starting with an accountant.', true),
            err(fact(a) * fact(a + 1), 'Kept only the lawyers apart.', 'That lets two accountants sit together; here both groups must alternate.'),
            err(fact(a) + fact(b), 'Added the two groups’ arrangements.', 'Both groups are seated at once, so the counts multiply.'),
            err(2 * fact(a - 1) * fact(b), 'Arranged one accountant too few.', `All ${a} accountants are seated, so they arrange in ${a}! ways.`),
          ]
        : [
            err(2 * inner, 'Allowed either group to start.', 'If the smaller group started, two of the larger group would have to sit together.', true),
            err(fact(a) * fact(a), 'Took both groups to have the same size.', `The lawyers number ${b}, so they arrange in ${b}! ways.`),
            err(fact(a) * P(a + 1, b), 'Kept only the lawyers apart.', 'That lets two accountants sit together; here both groups must alternate.'),
            err(fact(a - 1) * fact(b), 'Arranged one accountant too few.', `All ${a} accountants are seated, so they arrange in ${a}! ways.`),
            err(fact(a) + fact(b), 'Added the two groups’ arrangements.', 'Both groups are seated at once, so the counts multiply.'),
          ],
    });
  }, 40),
  verify(q) {
    const [a = 0, b = 0] = numbersIn(q.prompt.text);
    const row = [...labels(a, 'x'), ...labels(b, 'y')];
    const fine = (s: readonly string[]) => {
      const n = s.length;
      return n < 2 || s[n - 1]?.[0] !== s[n - 2]?.[0];
    };
    return shows(q, countArrangements(row, a + b, fine));
  },
};

// ---------------------------------------------------------------- c9: round table

/** Canonical form of a round seating: person p0 is written first, so turns of the table count once. */
const startsAtFirst = (s: readonly string[]) => s[0] === 'p0';

const MEETINGS = ['directors', 'partners', 'committee members', 'delegates'];

export const roundTableTemplate: Template<McqQuestion> = {
  ...mcqMeta('round-table', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([5, 6, 9]);
    const who = rng.pick(MEETINGS);
    const answer = fact(n - 1);
    return countMcq(rng, {
      prompt: rich(`${n} ${who} sit around a round table. In how many ways can they be seated?`),
      conventions: [DIFFERENT, ROUND],
      hints: ['Fix one person, because a round table has no first seat.', 'Then arrange the rest in the seats that follow.'],
      working: [{ title: 'Circular permutation', text: `(${n} − 1)! = ${n - 1}! = ${count(answer)}` }],
      explanation: `Fixing one person removes the ${n} turns of the same seating, leaving ${n - 1}! = ${count(answer)}.`,
      answer,
      errors: [
        err(fact(n), 'Used the count for a row.', `A round table has no ends, so each seating appears as ${n} rows.`, true),
        err(fact(n - 1) / 2, 'Treated clockwise and anticlockwise as the same.', 'The question counts them as different; only a necklace or similar can be turned over.'),
        err(fact(n - 2), 'Fixed two people.', 'Only one person needs fixing to remove the turns.'),
        err(2 * fact(n - 1), 'Multiplied by 2 for the two directions.', `(n − 1)! already counts clockwise and anticlockwise orders as different.`),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    return shows(q, countArrangements(labels(n), n, startsAtFirst));
  },
};

export const roundTogetherTemplate: Template<McqQuestion> = {
  ...mcqMeta('round-table-two-together', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([5, 6, 9]);
    const a = person(rng);
    let b = person(rng);
    if (a === b) b = a === 'Meera' ? 'Arjun' : 'Meera';
    const answer = 2 * fact(n - 2);
    return countMcq(rng, {
      prompt: rich(`${n} friends, including ${a} and ${b}, sit around a round table. ${a} and ${b} must sit next to each other. In how many ways can the friends be seated?`),
      conventions: [DIFFERENT, ROUND],
      hints: [`Tie ${a} and ${b} together: ${n - 1} items sit around the table.`, 'Then count the two orders inside the pair.'],
      working: [
        { title: 'Items around the table', text: `(${n - 1} − 1)! = ${n - 2}! = ${count(fact(n - 2))}` },
        { title: 'Inside the pair', text: '2! = 2' },
        { title: 'Both', text: `2 × ${count(fact(n - 2))} = ${count(answer)}` },
      ],
      explanation: `With the pair as one item, ${n - 1} items sit around the table in ${n - 2}! ways, and the pair has 2 orders: ${count(answer)}.`,
      answer,
      errors: [
        err(fact(n - 2), `Forgot that ${a} and ${b} can swap.`, 'Multiply by 2 for the order inside the pair.', true),
        err(2 * fact(n - 1), 'Used the row count for the items.', `${n - 1} items around a table arrange in ${n - 2}! ways, not ${n - 1}!.`),
        err(fact(n - 1), 'Ignored the condition.', `${n - 1}! is every seating, including those with the two apart.`),
        err(fact(n - 1) - 2 * fact(n - 2), 'Counted the seatings with the two apart.', 'That is the opposite condition.'),
        err(2 * fact(n - 3), 'Took one item too few around the table.', `${n - 1} items sit around the table, so ${n - 2}! ways.`),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    const beside = (s: readonly string[]) => {
      const i = s.indexOf('p1');
      return i === 1 || i === n - 1;
    };
    return shows(q, countArrangements(labels(n), n, (s) => startsAtFirst(s) && (s.length < n || beside(s))));
  },
};

// ---------------------------------------------------------------- c9: necklace and same neighbours

export const necklaceTemplate: Template<McqQuestion> = {
  ...mcqMeta('necklace-or-same-neighbours', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 9);
    const answer = fact(n - 1) / 2;
    const beads = rng.bool();
    if ((beads && n === 8) || (!beads && n === 6)) return null;
    return countMcq(rng, {
      prompt: rich(
        beads
          ? `${n} beads of different colours are strung into a necklace. How many different necklaces can be made?`
          : `${n} guests sit around a round table. Two seatings count as the same when every guest has the same two neighbours. How many different seatings are there?`,
      ),
      conventions: beads
        ? ['All the beads are used. A necklace can be turned around and turned over, so clockwise and anticlockwise orders give the same necklace.']
        : ['All the guests are different. Left or right does not matter, only who the two neighbours are.'],
      hints: ['Start from the circular count, (n − 1)!.', 'Each order and its reverse count once here, so halve it.'],
      working: [
        { title: 'Circular count', text: `${n - 1}! = ${count(fact(n - 1))}` },
        { title: 'Halve', text: `${count(fact(n - 1))} ÷ 2 = ${count(answer)}` },
      ],
      explanation: `Each order and its mirror image are the same here, so the circular count is halved: ½ × ${n - 1}! = ${count(answer)}.`,
      answer,
      errors: [
        err(fact(n - 1), 'Did not halve the circular count.', 'Reversing the order gives the same result here, so each one is counted twice.', true),
        err(fact(n) / 2, 'Halved the count for a row.', `Start from the circular count, ${n - 1}!, not ${n}!.`),
        err(fact(n - 2), 'Fixed two items instead of halving.', `Fixing one item gives ${n - 1}!; the reversal halves that.`),
        err(fact(n - 1) / 4, 'Halved twice.', 'Turning over gives only one extra match per order, so divide by 2 once.'),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    const fine = (s: readonly string[]) => {
      if (!startsAtFirst(s)) return false;
      return s.length < n || (s[1] ?? '') < (s[n - 1] ?? '');
    };
    return shows(q, countArrangements(labels(n), n, fine));
  },
};
