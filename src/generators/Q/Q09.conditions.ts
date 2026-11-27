/**
 * Q09 selections with conditions: a thing always in or always out (c4), independent groups (c5),
 * and at least or at most (c6). Each verify lists the selections one by one and counts those that
 * meet the printed condition, so it shares no formula with `generate`.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { countSelections, ncr, npr, taken } from './Q09.math';
import {
  PAIRS,
  POOLS,
  SELECTION,
  c,
  cWork,
  count,
  err,
  firm,
  mcqMeta,
  countMcq,
  person,
  rowNumbers,
  shows,
  twoPeople,
  wholeNumbers,
  withRetries,
  type McqBody,
} from './Q09.shared';

// ---------------------------------------------------------------- c4: one person always in or always out

export const includeExcludeTemplate: Template<McqQuestion> = {
  ...mcqMeta('always-in-or-out', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 13);
    const r = rng.int(3, 5);
    const pool = rng.pick(POOLS);
    const who = person(rng);
    const inside = rng.bool();
    const answer = inside ? ncr(n - 1, r - 1) : ncr(n - 1, r);
    const other = inside ? ncr(n - 1, r) : ncr(n - 1, r - 1);
    const condition = inside ? `${who} must be one of those chosen` : `${who} cannot be chosen`;
    return countMcq(rng, {
      prompt: rich(`${firm(rng)} has ${n} ${pool.plural}, one of them ${who}, and will choose ${r} of them for ${pool.job}. If ${condition}, in how many ways can the choice be made?`),
      conventions: SELECTION,
      hints: inside ? [`${who} takes one place, leaving ${r - 1} places.`, `Those places are filled from the other ${n - 1}.`] : [`Remove ${who} from the pool.`, `All ${r} places are filled from the other ${n - 1}.`],
      working: inside
        ? [
            { title: 'Places left', text: `${r} − 1 = ${r - 1}, from ${n} − 1 = ${n - 1} people` },
            { title: 'Selections', text: cWork(n - 1, r - 1) },
          ]
        : [
            { title: 'Pool left', text: `${n} − 1 = ${n - 1} people, for ${r} places` },
            { title: 'Selections', text: cWork(n - 1, r) },
          ],
      explanation: inside ? `With ${who} in, ${r - 1} places remain for ${n - 1} people.` : `With ${who} out, all ${r} places go to the other ${n - 1} people.`,
      answer,
      errors: [
        err(other, inside ? 'Left the person out instead of keeping the person in.' : 'Kept the person in instead of leaving the person out.', inside ? `Leaving ${who} out is ${c(n - 1, r)}; keeping ${who} in fills only ${r - 1} places.` : `Keeping ${who} in is ${c(n - 1, r - 1)}; leaving ${who} out fills all ${r} places.`, true),
        err(ncr(n, r), 'Ignored the condition.', `${c(n, r)} counts every selection, with or without ${who}.`),
        err(ncr(n, r - 1), inside ? 'Reduced the places but not the pool.' : 'Reduced the places instead of the pool.', `${who} is one of the ${n}, so the pool falls to ${n - 1}.`),
        err(ncr(n - 2, inside ? r - 1 : r), 'Removed one person too many from the pool.', `Only ${who} is taken out of the pool, leaving ${n - 1}.`),
      ],
    });
  }),
  verify(q) {
    const [n, r] = wholeNumbers(q.prompt.text);
    if (n === undefined || r === undefined) return false;
    const inside = /must be one/.test(q.prompt.text);
    return shows(q, countSelections(n, r, (has) => has(0) === inside));
  },
};

// ---------------------------------------------------------------- c4: two people who will not serve together

export const refuseTogetherTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-not-together', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 13);
    const r = rng.int(3, 6);
    if (r >= n - 1) return null;
    const pool = rng.pick(POOLS);
    const [x, y] = twoPeople(rng);
    const all = ncr(n, r);
    const both = ncr(n - 2, r - 2);
    const answer = all - both;
    return countMcq(rng, {
      prompt: rich(`${firm(rng)} will choose ${r} of its ${n} ${pool.plural} for ${pool.job}. ${x} and ${y} are among the ${n} and will not serve together. How many selections are possible?`),
      conventions: [...SELECTION, 'Either of the two may be chosen alone, and both may be left out.'],
      hints: ['Count every selection first.', `Take off those that contain both ${x} and ${y}.`],
      working: [
        { title: 'All selections', text: cWork(n, r) },
        { title: 'Both in', text: `${r - 2} more from ${n - 2}: ${cWork(n - 2, r - 2)}` },
        { title: 'Allowed', text: `${count(all)} − ${count(both)} = ${count(answer)}` },
      ],
      explanation: `Of the ${count(all)} selections, ${count(both)} contain both people, which leaves ${count(answer)}.`,
      answer,
      errors: [
        err(both, 'Gave the selections with both in.', 'Those are the selections to reject, so they are taken off the total.', true),
        err(all, 'Ignored the condition.', 'Selections with both in are not allowed.'),
        err(ncr(n - 2, r), 'Left both out every time.', 'Either of them may be chosen alone.'),
        err(2 * ncr(n - 2, r - 1), 'Counted only selections with exactly one of them.', 'Selections with neither of them are allowed too.'),
      ],
    });
  }),
  verify(q) {
    const [r, n] = wholeNumbers(q.prompt.text);
    if (n === undefined || r === undefined) return false;
    return shows(q, countSelections(n, r, (has) => !(has(0) && has(1))));
  },
};

// ---------------------------------------------------------------- c4: one from each group will not serve together

export const crossRefuseTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-groups-not-together', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(5, 8);
    const b = rng.int(5, 8);
    const x = rng.int(2, 4);
    const y = rng.int(2, 4);
    if (a === 8 && b === 7 && x === 3 && y === 4) return null;
    const scene = rng.pick(PAIRS);
    const [p, s] = twoPeople(rng);
    const all = ncr(a, x) * ncr(b, y);
    const both = ncr(a - 1, x - 1) * ncr(b - 1, y - 1);
    const answer = all - both;
    return countMcq(rng, {
      prompt: rich(`${scene.panel.replace(/^a /, 'A ')} of ${x} ${scene.first} and ${y} ${scene.second} is to be formed from the groups below. ${p}, one of the ${scene.first}, will not serve with ${s}, one of the ${scene.second}. How many committees are possible?`, [
        table([`Number of ${scene.first}`, `Number of ${scene.second}`], [[String(a), String(b)]]),
      ]),
      conventions: SELECTION,
      hints: ['Count every committee first: the two groups are chosen independently.', `Take off the committees with both ${p} and ${s}.`],
      working: [
        { title: 'All committees', text: `${c(a, x)} × ${c(b, y)} = ${count(ncr(a, x))} × ${count(ncr(b, y))} = ${count(all)}` },
        { title: 'Both in', text: `${c(a - 1, x - 1)} × ${c(b - 1, y - 1)} = ${count(ncr(a - 1, x - 1))} × ${count(ncr(b - 1, y - 1))} = ${count(both)}` },
        { title: 'Allowed', text: `${count(all)} − ${count(both)} = ${count(answer)}` },
      ],
      explanation: `Of the ${count(all)} committees, ${count(both)} contain both ${p} and ${s}, which leaves ${count(answer)}.`,
      answer,
      errors: [
        err(both, 'Gave the committees with both in.', 'Those are the committees to reject.', true),
        err(all, 'Ignored the condition.', 'Committees with both in are not allowed.'),
        err(ncr(a - 1, x) * ncr(b - 1, y), 'Left both out every time.', 'Either of them may serve without the other.'),
        err(ncr(a - 1, x) * ncr(b, y), `Left one person out every time.`, 'That person may serve when the other is not chosen.'),
      ],
    });
  }),
  verify(q) {
    const [x, y] = wholeNumbers(q.prompt.text);
    const [a, b] = rowNumbers(q);
    if (a === undefined || b === undefined || x === undefined || y === undefined) return false;
    return shows(q, countSelections(a + b, x + y, (has) => taken(has, 0, a) === x && !(has(0) && has(a))));
  },
};

// ---------------------------------------------------------------- c5: two independent groups

export const twoGroupsTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-independent-groups', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(5, 9);
    const b = rng.int(4, 8);
    const x = rng.int(2, 3);
    const y = rng.int(2, 3);
    if ((a === b && x === y) || (a === 5 && b === 6)) return null;
    const scene = rng.pick(PAIRS);
    const answer = ncr(a, x) * ncr(b, y);
    return countMcq(rng, {
      prompt: rich(`From ${a} ${scene.first} and ${b} ${scene.second}, ${scene.panel} of ${x} ${scene.first} and ${y} ${scene.second} is to be formed. In how many ways can this be done?`),
      conventions: SELECTION,
      hints: ['The choice in one group does not affect the choice in the other.', 'Multiply the two counts.'],
      working: [
        { title: 'First group', text: cWork(a, x) },
        { title: 'Second group', text: cWork(b, y) },
        { title: 'Together', text: `${count(ncr(a, x))} × ${count(ncr(b, y))} = ${count(answer)}` },
      ],
      explanation: `Every choice from the first group can go with every choice from the second, so the counts are multiplied: ${count(answer)}.`,
      answer,
      errors: [
        err(ncr(a + b, x + y), 'Pooled the two groups.', `That would allow any ${x + y} people, not ${x} and ${y} from their own groups.`, true),
        err(ncr(a, x) + ncr(b, y), 'Added the two counts.', 'Both choices are made together, so the counts are multiplied.'),
        err(ncr(a, y) * ncr(b, x), 'Swapped the numbers to take.', `${x} come from the ${a} and ${y} from the ${b}.`),
        err(npr(a, x) * npr(b, y), 'Used nPr in each group.', 'A committee has no order.'),
      ],
    });
  }),
  verify(q) {
    const [a, b, x, y] = wholeNumbers(q.prompt.text);
    if (a === undefined || b === undefined || x === undefined || y === undefined) return false;
    return shows(q, countSelections(a + b, x + y, (has) => taken(has, 0, a) === x));
  },
};

// ---------------------------------------------------------------- c5: three kinds of goods

const KINDS = [
  { goods: 'tea chests', one: 'Assam', two: 'Darjeeling', three: 'Nilgiri' },
  { goods: 'rice sacks', one: 'basmati', two: 'sona masuri', three: 'kolam' },
  { goods: 'spice boxes', one: 'pepper', two: 'cardamom', three: 'clove' },
] as const;

const cap = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}`;

export const threeKindsTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-kinds-of-goods', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(4, 6);
    const b = rng.int(3, 5);
    const d = rng.int(3, 5);
    const total = a + b + d;
    const kind = rng.pick(KINDS);
    const form = rng.pick(['same', 'each', 'none'] as const);
    const shared = {
      prompt: rich(`A godown holds the ${kind.goods} below, all different. An inspector takes 3 of them for testing. ${
        form === 'same' ? 'In how many ways can all three be of one kind?' : form === 'each' ? 'In how many ways can one of each kind be taken?' : `In how many ways can none of the three be ${kind.one}?`
      }`, [table([cap(kind.one), cap(kind.two), cap(kind.three)], [[String(a), String(b), String(d)]])]),
      conventions: SELECTION,
    };
    if (form === 'same') {
      const answer = ncr(a, 3) + ncr(b, 3) + ncr(d, 3);
      return countMcq(rng, {
        ...shared,
        hints: ['All three can come from any one of the three kinds.', 'The kinds are alternatives, so add.'],
        working: [{ title: 'Each kind', text: `${c(a, 3)} + ${c(b, 3)} + ${c(d, 3)} = ${count(ncr(a, 3))} + ${count(ncr(b, 3))} + ${count(ncr(d, 3))} = ${count(answer)}` }],
        explanation: `The three cases cannot happen together, so they are added: ${count(answer)}.`,
        answer,
        errors: [
          err(a * b * d, 'Counted one of each kind.', 'All three have to be of one kind.', true),
          err(ncr(a, 3) * ncr(b, 3) * ncr(d, 3), 'Multiplied the three cases.', 'The cases are alternatives, so they are added.'),
          err(ncr(a, 3), `Counted only the first kind.`, 'Any of the three kinds will do.'),
          err(ncr(a, 3) + ncr(b, 3), 'Left out the last kind.', 'All three kinds have a case.'),
          err(ncr(total, 3), 'Ignored the condition.', 'That counts every set of three.'),
        ],
      });
    }
    if (form === 'each') {
      const answer = a * b * d;
      return countMcq(rng, {
        ...shared,
        hints: ['Choose one from each kind.', 'All three choices are made together, so multiply.'],
        working: [{ title: 'One of each', text: `${c(a, 1)} × ${c(b, 1)} × ${c(d, 1)} = ${a} × ${b} × ${d} = ${count(answer)}` }],
        explanation: `One from each kind, chosen together, gives ${a} × ${b} × ${d} = ${count(answer)}.`,
        answer,
        errors: [
          err(ncr(total, 3), 'Ignored the condition.', 'That counts every set of three, whatever the kinds.', true),
          err(a + b + d, 'Added the three counts.', 'All three choices are made together, so multiply.'),
          err(ncr(a, 3) + ncr(b, 3) + ncr(d, 3), 'Counted all three of one kind.', 'The question asks for one of each kind.'),
          err(a * b, 'Left out the last kind.', 'One comes from each of the three kinds.'),
          err(6 * a * b * d, 'Multiplied by 3!.', 'A set of three has no order.'),
        ],
      });
    }
    const answer = ncr(b + d, 3);
    return countMcq(rng, {
      ...shared,
      hints: [`Set the ${kind.one} goods aside.`, 'Choose all three from what remains.'],
      working: [
        { title: 'What remains', text: `${b} + ${d} = ${b + d}` },
        { title: 'Selections', text: cWork(b + d, 3) },
      ],
      explanation: `With the ${kind.one} goods set aside, all three come from the other ${b + d}: ${count(answer)}.`,
      answer,
      errors: [
        err(ncr(a, 3), `Counted all three as ${kind.one}.`, 'None of the three may be of that kind.', true),
        err(ncr(total, 3), 'Ignored the condition.', 'That includes sets with that kind.'),
        err(ncr(total, 3) - ncr(a, 3), `Took off only the sets that are all ${kind.one}.`, 'Sets with one or two of that kind are not allowed either.'),
        err(ncr(b, 3) + ncr(d, 3), 'Left out the mixed sets.', 'A set may mix the other two kinds.'),
      ],
    });
  }),
  verify(q) {
    const [a, b, d] = rowNumbers(q);
    if (a === undefined || b === undefined || d === undefined) return false;
    const t = q.prompt.text;
    const kinds = (has: (i: number) => boolean) => [taken(has, 0, a), taken(has, a, a + b), taken(has, a + b, a + b + d)] as [number, number, number];
    const test = /all three be of one kind/.test(t)
      ? (has: (i: number) => boolean) => kinds(has).includes(3)
      : /one of each kind/.test(t)
        ? (has: (i: number) => boolean) => kinds(has).every((k) => k === 1)
        : (has: (i: number) => boolean) => kinds(has)[0] === 0;
    return shows(q, countSelections(a + b + d, 3, test));
  },
};

// ---------------------------------------------------------------- c5: a team with exact numbers from two groups and the rest from a third

export const teamTemplate: Template<McqQuestion> = {
  ...mcqMeta('team-exact-numbers', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(4, 6);
    const b = rng.int(3, 4);
    const d = rng.int(4, 6);
    const x = rng.int(2, 3);
    const y = 1;
    const t = rng.int(5, 7);
    const rest = t - x - y;
    if (rest < 2 || rest >= d) return null;
    const answer = ncr(a, x) * ncr(b, y) * ncr(d, rest);
    const team = rng.pick(['An audit team', 'A tax review team', 'A client project team']);
    return countMcq(rng, {
      prompt: rich(`${team} of ${t} is to be chosen from the staff below. It must have exactly ${x} partners-in-charge and exactly ${y} tax specialist, and the rest of the team are assistants. In how many ways can the team be chosen?`, [
        table(['Partners-in-charge', 'Tax specialists', 'Assistants'], [[String(a), String(b), String(d)]]),
      ]),
      conventions: SELECTION,
      hints: [`The rest of the team is ${t} − ${x} − ${y} = ${rest}, all assistants.`, 'Multiply the three choices.'],
      working: [
        { title: 'Assistants needed', text: `${t} − ${x} − ${y} = ${rest}` },
        { title: 'Three choices', text: `${c(a, x)} × ${c(b, y)} × ${c(d, rest)} = ${count(ncr(a, x))} × ${b} × ${count(ncr(d, rest))}` },
        { title: 'Total', text: count(answer) },
      ],
      explanation: `The three groups are chosen independently, with ${rest} assistants making up the ${t}: ${count(answer)}.`,
      answer,
      errors: [
        err(ncr(a, x) * ncr(b, y) * ncr(a + b + d - x - y, rest), 'Filled the rest from everyone left.', 'The numbers from the first two groups are exact, so the rest are assistants only.', true),
        err(ncr(a, x) * ncr(b, y), 'Left out the assistants.', `The team has ${t} people, so ${rest} assistants are chosen too.`),
        err(ncr(a, x) * ncr(d, rest), 'Left out the tax specialist.', 'The specialist can be any of those available.'),
        err(ncr(a, x) + ncr(b, y) + ncr(d, rest), 'Added the three counts.', 'All three choices are made together, so multiply.'),
        err(ncr(a + b + d, t), 'Pooled all the staff.', 'The team must have the exact numbers stated.'),
      ],
    });
  }),
  verify(q) {
    const [t, x, y] = wholeNumbers(q.prompt.text);
    const [a, b, d] = rowNumbers(q);
    if ([t, x, y, a, b, d].some((v) => v === undefined)) return false;
    const n = (a as number) + (b as number) + (d as number);
    return shows(q, countSelections(n, t as number, (has) => taken(has, 0, a as number) === x && taken(has, a as number, (a as number) + (b as number)) === y));
  },
};

// ---------------------------------------------------------------- c6: at least one

export const atLeastOneTemplate: Template<McqQuestion> = {
  ...mcqMeta('at-least-one', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(3, 6);
    const b = rng.int(5, 8);
    const r = rng.int(3, 5);
    if (r > b || (a === 4 && b === 7 && r === 5)) return null;
    const scene = rng.pick(PAIRS);
    const all = ncr(a + b, r);
    const none = ncr(b, r);
    const answer = all - none;
    return countMcq(rng, {
      prompt: rich(`From ${a} ${scene.first} and ${b} ${scene.second}, ${scene.panel} of ${r} is to be formed with at least one of the ${scene.first}. In how many ways can this be done?`),
      conventions: SELECTION,
      hints: ['“At least one” is everything except “none”.', 'All selections less the selections with none.'],
      working: [
        { title: 'All selections', text: cWork(a + b, r) },
        { title: 'With none', text: cWork(b, r) },
        { title: 'At least one', text: `${count(all)} − ${count(none)} = ${count(answer)}` },
      ],
      explanation: `Of the ${count(all)} committees, ${count(none)} have none of the ${scene.first}, which leaves ${count(answer)}.`,
      answer,
      errors: [
        err(a * ncr(a + b - 1, r - 1), `Picked one first, then filled the rest from everyone left.`, 'A committee with two of them is then counted twice, once for each as the “first”.', true),
        err(all, 'Ignored the condition.', 'Committees with none of them are not allowed.'),
        err(none, 'Gave the committees with none.', 'Those are the committees to reject.'),
        err(a * ncr(b, r - 1), 'Counted exactly one.', '“At least one” allows two or more as well.'),
      ],
    });
  }),
  verify(q) {
    const [a, b, r] = wholeNumbers(q.prompt.text);
    if (a === undefined || b === undefined || r === undefined) return false;
    return shows(q, countSelections(a + b, r, (has) => taken(has, 0, a) >= 1));
  },
};

// ---------------------------------------------------------------- c6: at least two, or at most two

export const atLeastOrMostTemplate: Template<McqQuestion> = {
  ...mcqMeta('at-least-or-at-most-two', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(3, 6);
    const b = rng.int(4, 7);
    const r = rng.int(4, 6);
    if (r >= a + b || r > b + 1 || (a === 3 && b === 7 && r === 6)) return null;
    const scene = rng.pick(PAIRS);
    const least = rng.bool();
    const way = (i: number) => ncr(a, i) * ncr(b, r - i);
    const from = least ? 2 : 0;
    const to = least ? Math.min(a, r) : 2;
    const cases = Array.from({ length: to - from + 1 }, (_, k) => from + k).filter((i) => way(i) > 0);
    if (cases.length < 2) return null;
    const answer = cases.reduce((s, i) => s + way(i), 0);
    const lines = cases.map((i) => `${i} and ${r - i}: ${c(a, i)} × ${c(b, r - i)} = ${count(way(i))}`).join('; ');
    const dropped = least ? cases[cases.length - 1] : cases[0];
    const all = ncr(a + b, r);
    return countMcq(rng, {
      prompt: rich(`From ${a} ${scene.first} and ${b} ${scene.second}, ${scene.panel} of ${r} is to be formed with ${least ? 'at least' : 'at most'} 2 of the ${scene.first}. In how many ways can this be done?`),
      conventions: SELECTION,
      hints: [`List the possible numbers of ${scene.first}.`, 'Multiply within each case and add the cases.'],
      working: [
        { title: 'Cases', text: lines },
        { title: 'Total', text: cases.map((i) => count(way(i))).join(' + ') + ` = ${count(answer)}` },
      ],
      explanation: `The cases are alternatives, so they are added, and each is a product of two independent choices. Total ${count(answer)}.`,
      answer,
      errors: [
        err(way(2), 'Counted exactly 2.', `“${least ? 'At least' : 'At most'} 2” also allows other numbers.`, true),
        err(answer - way(dropped as number), 'Left out one case.', `Every number from ${cases[0]} to ${cases[cases.length - 1]} is allowed.`),
        err(all, 'Ignored the condition.', 'Some committees break the condition.'),
        ...(least
          ? [
              err(ncr(a, 2) * ncr(a + b - 2, r - 2), 'Picked two first, then filled the rest from everyone left.', 'Committees with more than two are then counted several times.'),
              err(all - ncr(b, r), 'Took off only the committees with none.', 'Committees with exactly one fall short of two as well.'),
            ]
          : [
              err(way(0) + way(1), 'Took “at most 2” as fewer than 2.', 'Exactly 2 is allowed.'),
              err(all - way(0) - way(1), 'Worked out “at least 2”.', '“At most 2” means 2 or fewer.'),
            ]),
      ],
    });
  }),
  verify(q) {
    const [a, b, r, limit] = wholeNumbers(q.prompt.text);
    if (a === undefined || b === undefined || r === undefined || limit === undefined) return false;
    const least = /at least/.test(q.prompt.text);
    return shows(q, countSelections(a + b, r, (has) => (least ? taken(has, 0, a) >= limit : taken(has, 0, a) <= limit)));
  },
};

// ---------------------------------------------------------------- c6: limits on both groups

export const sectionLimitsTemplate: Template<McqQuestion> = {
  ...mcqMeta('limit-from-each-section', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.int(5, 7);
    const t = rng.int(5, 7);
    const m = rng.int(3, 5);
    if (m >= s || m >= t || 2 * m <= t || (t === 6 && m === 4 && (s === 5 || s === 6))) return null;
    const who = person(rng);
    const way = (i: number) => ncr(s, i) * ncr(s, t - i);
    const cases: number[] = [];
    for (let i = t - m; i <= m; i++) cases.push(i);
    if (cases.length < 2) return null;
    const answer = cases.reduce((sum, i) => sum + way(i), 0);
    const lines = cases.map((i) => `${i} from A and ${t - i} from B: ${c(s, i)} × ${c(s, t - i)} = ${count(way(i))}`).join('; ');
    const split = cases.filter((i) => i >= t - i);
    return countMcq(rng, {
      prompt: rich(`A paper has Sections A and B with ${s} questions each. ${who} must answer ${t} questions in all and may answer not more than ${m} from either section. In how many ways can the questions be chosen?`),
      conventions: SELECTION,
      hints: [`Limits on both sections leave only some splits of ${t}.`, 'Add the cases, counting each uneven split in both directions.'],
      working: [
        { title: 'Allowed splits', text: lines },
        { title: 'Total', text: `${cases.map((i) => count(way(i))).join(' + ')} = ${count(answer)}` },
      ],
      explanation: `Only splits with at most ${m} on each side are allowed; their counts add up to ${count(answer)}.`,
      answer,
      errors: [
        err(ncr(2 * s, t), 'Ignored the limit.', 'Some selections take too many from one section.', true),
        err(split.reduce((sum, i) => sum + way(i), 0), 'Counted each split in one direction only.', 'More from A and more from B are different cases.'),
        err(way(m), 'Took only the split at the limit.', 'Other splits are allowed too.'),
        err(2 * way(m), 'Took only the split at the limit, both ways round.', 'Splits nearer the middle are allowed too.'),
        err(cases.reduce((sum, i) => sum + ncr(s, i) + ncr(s, t - i), 0), 'Added inside each case.', 'Within a case both sections are chosen together, so multiply.'),
        err(Array.from({ length: m + 1 }, (_, i) => way(i)).reduce((sum, v) => sum + v, 0), 'Applied the limit to Section A only.', 'The limit holds for both sections.'),
      ],
    });
  }),
  verify(q) {
    const [s, t, m] = wholeNumbers(q.prompt.text);
    if (s === undefined || t === undefined || m === undefined) return false;
    return shows(q, countSelections(2 * s, t, (has) => taken(has, 0, s) <= m && taken(has, s, 2 * s) <= m));
  },
};
