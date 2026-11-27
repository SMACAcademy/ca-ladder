/**
 * Q08 templates on the two counting rules (c1), factorials (c2) and nPr (c3). Each verify works from
 * the printed question by another route: listing the choices one by one, or testing every whole n
 * against the printed equation.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  P,
  POSITIVE_N,
  WORD,
  answerText,
  count,
  countArrangements,
  countMcq,
  err,
  fact,
  labels,
  lengthIn,
  mcqMeta,
  numbersIn,
  PLAIN_WORDS,
  product,
  shows,
  textMcq,
  unordered,
  withRetries,
  wordIn,
  type McqBody,
  WORD_FOR,
} from './Q08.shared';

// ---------------------------------------------------------------- c1: multiplication rule

const SHOPS = [
  { who: 'A scooter showroom', a: 'models', b: 'colours', c: 'seat covers' },
  { who: 'A college canteen', a: 'breads', b: 'curries', c: 'desserts' },
  { who: 'A tailoring shop', a: 'fabrics', b: 'collar styles', c: 'button sets' },
  { who: 'A stationery shop', a: 'pens', b: 'notebooks', c: 'folders' },
];

export const multiplyChoicesTemplate: Template<McqQuestion> = {
  ...mcqMeta('multiply-choices', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SHOPS);
    const a = rng.int(3, 6);
    const b = rng.int(3, 6);
    const c = rng.int(2, 5);
    const answer = a * b * c;
    return countMcq(rng, {
      prompt: rich(`${s.who} offers ${a} ${s.a}, ${b} ${s.b} and ${c} ${s.c}, and any choice from one list goes with any choice from the others. In how many ways can a customer pick one of each?`),
      conventions: ['The customer picks exactly one from each of the three lists.'],
      hints: ['The customer makes the first choice AND the second AND the third.', 'AND means multiply.'],
      working: [{ title: 'Multiplication rule', text: `${a} × ${b} × ${c} = ${count(answer)}` }],
      explanation: `Each of the ${a} first choices goes with each of the ${b} second choices and each of the ${c} third choices, so the counts multiply to ${count(answer)}.`,
      answer,
      errors: [
        err(a + b + c, 'Added the three counts.', 'Adding is for choosing one list or another. Here the customer chooses from all three lists.', true),
        err(a * b, `Stopped after the ${s.a} and ${s.b}.`, `The ${s.c} are a third choice, so multiply by ${c} as well.`),
        err(b * c, `Left out the ${s.a}.`, `Every choice counts, so multiply by ${a} as well.`),
        err(a * c, `Left out the ${s.b}.`, `Every choice counts, so multiply by ${b} as well.`),
        err((a + 1) * (b + 1) * (c + 1), 'Allowed the customer to skip a list.', 'The customer picks exactly one from every list, so no extra “none” choice is added.'),
      ],
    });
  }, 40),
  verify(q) {
    const [a = 0, b = 0, c = 0] = numbersIn(q.prompt.text);
    let ways = 0;
    for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let k = 0; k < c; k++) ways += 1;
    return shows(q, ways);
  },
};

// ---------------------------------------------------------------- c1: addition rule

const TRIPS = ['Pune to Nashik', 'Madurai to Chennai', 'Jaipur to Agra', 'Kochi to Mysuru', 'Lucknow to Varanasi', 'Bhopal to Indore'];

export const addAlternativesTemplate: Template<McqQuestion> = {
  ...mcqMeta('add-alternatives', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const trip = rng.pick(TRIPS);
    const t = rng.int(3, 6);
    const b = rng.int(3, 7);
    const c = rng.int(2, 5);
    const answer = t + b + c;
    return countMcq(rng, {
      prompt: rich(`For a one-way journey from ${trip} on a given morning, there are ${t} trains, ${b} buses and ${c} flights. A traveller will take exactly one of them. In how many ways can the journey be made?`),
      conventions: ['Every service runs the whole way, and only one is taken.'],
      hints: ['The traveller takes a train OR a bus OR a flight.', 'OR means add.'],
      working: [{ title: 'Addition rule', text: `${t} + ${b} + ${c} = ${answer}` }],
      explanation: `Only one service is used, so the choices are alternatives and the counts add to ${answer}.`,
      answer,
      errors: [
        err(t * b * c, 'Multiplied the three counts.', 'Multiplying is for doing one thing and then another. Here only one service is used.', true),
        err(t + b, 'Left out the flights.', `The ${c} flights are alternatives too.`),
        err(b + c, 'Left out the trains.', `The ${t} trains are alternatives too.`),
        err(t + c, 'Left out the buses.', `The ${b} buses are alternatives too.`),
        err(t * b + c, 'Multiplied the trains by the buses.', 'A train and a bus are not both taken, so those two counts add as well.'),
      ],
    });
  }, 40),
  verify(q) {
    const [t = 0, b = 0, c = 0] = numbersIn(q.prompt.text);
    const services = [...labels(t, 't'), ...labels(b, 'b'), ...labels(c, 'c')];
    return shows(q, services.length);
  },
};

// ---------------------------------------------------------------- c1: both rules together

const LEGS: [string, string, string][] = [
  ['Thane', 'Pune', 'Satara'],
  ['Surat', 'Vadodara', 'Ahmedabad'],
  ['Mysuru', 'Bengaluru', 'Hosur'],
  ['Ranchi', 'Dhanbad', 'Asansol'],
  ['Kanpur', 'Lucknow', 'Ayodhya'],
];

export const routeEitherTemplate: Template<McqQuestion> = {
  ...mcqMeta('route-through-or-direct', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c] = rng.pick(LEGS);
    const m = rng.int(3, 6);
    const n = rng.int(2, 5);
    const k = rng.int(2, 4);
    const answer = m * n + k;
    return countMcq(rng, {
      prompt: rich(`There are ${m} roads from ${a} to ${b} and ${n} roads from ${b} to ${c}. There are also ${k} direct roads from ${a} to ${c} that do not pass through ${b}. In how many ways can a driver go from ${a} to ${c}?`),
      conventions: ['The driver goes one way only and does not turn back.'],
      hints: [`Through ${b}: one road AND another. Direct: one road. The driver goes through ${b} OR direct.`],
      working: [
        { title: `Through ${b}`, text: `${m} × ${n} = ${m * n}` },
        { title: 'Direct', text: `${k}` },
        { title: 'Either way', text: `${m * n} + ${k} = ${answer}` },
      ],
      explanation: `The two legs through ${b} multiply; that route and the direct roads are alternatives, so they add: ${answer}.`,
      answer,
      errors: [
        err(m + n + k, 'Added all three counts.', `The two legs through ${b} are both driven, so they multiply.`, true),
        err(m * n * k, 'Multiplied all three counts.', 'A direct road is an alternative to the route through the middle town, so it adds.'),
        err(m * n, 'Left out the direct roads.', `The ${k} direct roads are ways of making the journey too.`),
        err(m + n, 'Added the two legs and left out the direct roads.', 'The two legs multiply, and the direct roads must be added afterwards.'),
      ],
    });
  }, 40),
  verify(q) {
    const [m = 0, n = 0, k = 0] = numbersIn(q.prompt.text);
    const routes = new Set<string>();
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) routes.add(`via-${i}-${j}`);
    for (let d = 0; d < k; d++) routes.add(`direct-${d}`);
    return shows(q, routes.size);
  },
};

// ---------------------------------------------------------------- c2: factorial quotient

export const factorialQuotientTemplate: Template<McqQuestion> = {
  ...mcqMeta('factorial-quotient', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(7, 12);
    const k = rng.int(2, 4);
    const b = a - k;
    if ((a === 9 && b === 6) || (a === 10 && b === 7)) return null;
    const answer = P(a, k);
    return countMcq(rng, {
      prompt: rich(`What is the value of ${a}! ÷ ${b}!?`),
      conventions: ['n! is the product of all the whole numbers from 1 to n.'],
      hints: [`Write ${a}! as ${product(a, k)} × ${b}!, then cancel ${b}!.`],
      working: [
        { title: 'Expand down to the smaller factorial', text: `${a}! = ${product(a, k)} × ${b}!` },
        { title: 'Cancel', text: `${product(a, k)} = ${count(answer)}` },
      ],
      explanation: `Everything from ${b} downwards cancels, leaving the ${k} factors ${product(a, k)}, which is ${count(answer)}.`,
      answer,
      errors: [
        err(P(a, k - 1), `Kept ${k - 1} ${k === 2 ? 'factor' : 'factors'} instead of ${k}.`, `The factors run from ${a} down to ${b + 1}, which is ${k} of them.`, true),
        err(P(a, k + 1), `Kept ${b} as a factor as well.`, `${b}! cancels everything from ${b} downwards, so the last factor kept is ${b + 1}.`),
        err(P(a - 1, k), `Started the product at ${a - 1}.`, `${a}! begins with ${a}, so the first factor is ${a}.`),
        err(Array.from({ length: k }, (_, i) => a - i).reduce((s, x) => s + x, 0), 'Added the factors.', 'A factorial is a product, so the factors left after cancelling multiply.'),
      ],
    });
  }, 40),
  verify(q) {
    const [a = 0, b = 0] = numbersIn(q.prompt.text);
    return shows(q, fact(a) / fact(b));
  },
};

// ---------------------------------------------------------------- c2: solve a factorial equation

export const solveFactorialTemplate: Template<McqQuestion> = {
  ...mcqMeta('solve-factorial-equation', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(4, 11);
    if (n === 5) return null;
    const k = n * (n + 1);
    return textMcq(rng, {
      prompt: rich(`If (n + 1)! = ${k} × (n − 1)!, what is n?`),
      conventions: [POSITIVE_N],
      hints: ['Write (n + 1)! as (n + 1) × n × (n − 1)!.', 'Cancel (n − 1)!, then look for two consecutive numbers that multiply to the figure given.'],
      working: [
        { title: 'Expand', text: '(n + 1) × n × (n − 1)! is (n + 1)!' },
        { title: 'Cancel (n − 1)!', text: `n(n + 1) = ${k}` },
        { title: 'Solve', text: `${n} × ${n + 1} = ${k}, so n = ${n}` },
      ],
      explanation: `Cancelling (n − 1)! leaves n(n + 1) = ${k}, and ${n} × ${n + 1} = ${k}, so n = ${n}. The other root, −${n + 1}, is not a positive whole number.`,
      correct: `n = ${n}`,
      errors: [
        err(`n = ${n + 1}`, 'Took the two factors left as n and n − 1.', 'The factors between (n + 1)! and (n − 1)! are n + 1 and n.', true),
        err(`n = ${n - 1}`, 'Took the two factors left as n + 1 and n + 2.', '(n + 1)! starts at n + 1, so no factor n + 2 appears.'),
        err(`n = ${k - 1}`, 'Cancelled too much and left only n + 1.', `Going from (n + 1)! to (n − 1)! removes two factors, n + 1 and n, so n + 1 alone is not ${k}.`),
        err(`n = −${n + 1}`, 'Kept the negative root.', 'n counts things, so it must be a positive whole number.'),
      ],
    });
  }, 40),
  verify(q) {
    const [k = 0] = numbersIn(q.prompt.text.replace('(n + 1)', '').replace('(n − 1)', ''));
    for (let n = 1; n < 40; n++) if (fact(n + 1) === k * fact(n - 1)) return answerText(q) === `n = ${n}`;
    return false;
  },
};

// ---------------------------------------------------------------- c2: sum of reciprocals

export const reciprocalSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('factorial-fractions', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([4, 5, 6, 7, 8, 10]);
    const big = (a + 2) * (a + 1);
    const answer = (a + 2) ** 2;
    return countMcq(rng, {
      prompt: rich(`If 1/${a}! + 1/${a + 1}! = x/${a + 2}!, what is x?`),
      conventions: ['x is a whole number.'],
      hints: [`Multiply both sides by ${a + 2}!.`, `${a + 2}! ÷ ${a}! = ${a + 2} × ${a + 1}, and ${a + 2}! ÷ ${a + 1}! = ${a + 2}.`],
      working: [
        { title: `First fraction × ${a + 2}!`, text: `${a + 2} × ${a + 1} = ${big}` },
        { title: `Second fraction × ${a + 2}!`, text: `${a + 2}` },
        { title: 'Add', text: `x = ${big} + ${a + 2} = ${answer}` },
      ],
      explanation: `Over the common denominator ${a + 2}!, the first fraction has top ${big} and the second has top ${a + 2}, so x = ${answer}.`,
      answer,
      errors: [
        err(big, 'Left out the second fraction.', `1/${a + 1}! also adds ${a + 2} to the top.`, true),
        err(a + 3, 'Took the top of the first fraction as 1.', `${a + 2}! is ${big} times ${a}!, so the first fraction has top ${big}.`),
        err(big * 2, `Took the top of each fraction as ${big}.`, `${a + 2}! is only ${a + 2} times ${a + 1}!.`),
        err(big * a + (a + 2), `Multiplied the first top by ${a} as well.`, `${a + 2}! ÷ ${a}! has two factors, ${a + 2} and ${a + 1}.`),
      ],
    });
  }, 40),
  verify(q) {
    const [, a = 0] = numbersIn(q.prompt.text);
    const top = fact(a + 2);
    return shows(q, top / fact(a) + top / fact(a + 1));
  },
};

// ---------------------------------------------------------------- c3: filling named posts

const POSTS = ['Chairperson', 'Treasurer', 'Auditor', 'Spokesperson'];
const BODIES = ['A residents’ welfare association', 'A college commerce society', 'A traders’ association', 'A cooperative housing society'];

export const postsTemplate: Template<McqQuestion> = {
  ...mcqMeta('fill-named-posts', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(6, 12);
    const r = rng.int(2, 4);
    if ((n === 10 && r === 3) || (n === 12 && r === 3)) return null;
    const body = rng.pick(BODIES);
    const posts = POSTS.slice(0, r);
    const list = `${posts.slice(0, -1).join(', ')} and ${posts[r - 1] ?? ''}`;
    const answer = P(n, r);
    return countMcq(rng, {
      prompt: rich(`${body} has ${n} members. It must elect a ${list}. In how many ways can these ${WORD_FOR[r] ?? r} posts be filled?`),
      conventions: ['One person takes one post only, and anyone can take any post.'],
      hints: ['The posts are different, so order matters.', `The first post has ${n} candidates, the next has ${n - 1}, and so on.`],
      working: [{ title: `${n}P${r}`, text: `${product(n, r)} = ${count(answer)}` }],
      explanation: `Each post filled leaves one member fewer, so the count is ${n}P${r} = ${count(answer)}.`,
      answer,
      errors: [
        err(n ** r, 'Let the same member hold more than one post.', 'A member who has a post is out of the running for the rest.', true),
        err(unordered(n, r), 'Ignored which post each person gets.', 'Two people swapping posts is a different result, so order counts.'),
        err(P(n, r - 1), `Filled only ${r - 1} ${r === 2 ? 'post' : 'posts'}.`, `There are ${r} posts, so the product has ${r} factors.`),
        err(n * r, 'Multiplied the members by the posts.', `The number of candidates falls by one with each post: ${product(n, r)}.`),
        err(P(n - 1, r), 'Started with one member too few.', `All ${n} members can stand for the first post.`),
        err(r * P(n, r), `Multiplied by the ${r} posts as well.`, `${n}P${r} already gives each person a particular post.`),
      ],
    });
  }, 40),
  verify(q) {
    const [n = 0] = numbersIn(q.prompt.text);
    const posts = q.prompt.text.includes('Spokesperson') ? 4 : q.prompt.text.includes('Auditor') ? 3 : 2;
    return shows(q, countArrangements(labels(n), posts));
  },
};

// ---------------------------------------------------------------- c3: solving nP4 = k × nP2

export const findNRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('find-n-from-npr-ratio', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(7, 14);
    const k = (n - 2) * (n - 3);
    return textMcq(rng, {
      prompt: rich(`If nP4 = ${k} × nP2, what is n?`),
      conventions: [POSITIVE_N, 'n is at least 4, so that nP4 has a meaning.'],
      hints: ['nP4 = n(n − 1)(n − 2)(n − 3) and nP2 = n(n − 1).', 'Cancel the two common factors.'],
      working: [
        { title: 'Cancel n(n − 1)', text: `(n − 2)(n − 3) = ${k}` },
        { title: 'Two consecutive numbers', text: `${n - 2} × ${n - 3} = ${k}, so n − 2 = ${n - 2}` },
        { title: 'Solve', text: `n = ${n}` },
      ],
      explanation: `Cancelling n(n − 1) leaves (n − 2)(n − 3) = ${k}. Since ${n - 2} × ${n - 3} = ${k}, n = ${n}.`,
      correct: `n = ${n}`,
      errors: [
        err(`n = ${n - 1}`, 'Took the factors left as (n − 1)(n − 2).', 'nP2 takes away n and n − 1, so the factors left start at n − 2.', true),
        err(`n = ${n + 1}`, 'Took the factors left as (n − 3)(n − 4).', 'nP4 has four factors, and the last is n − 3.'),
        err(`n = ${n - 2}`, 'Took the factors left as n(n − 1).', 'n and n − 1 are the factors that cancel.'),
        err(`n = ${n + 2}`, 'Took the factors left as (n − 4)(n − 5).', 'nP4 stops at n − 3, so no factor below that appears.'),
      ],
    });
  }, 40),
  verify(q) {
    const [, k = 0] = numbersIn(q.prompt.text);
    for (let n = 4; n < 40; n++) if (P(n, 4) === k * P(n, 2)) return answerText(q) === `n = ${n}`;
    return false;
  },
};

// ---------------------------------------------------------------- c3: nPr = (n − 1)Pr + r × (n − 1)P(r − 1)

export const recurrenceTemplate: Template<McqQuestion> = {
  ...mcqMeta('npr-recurrence', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 12);
    const k = P(n, 3) - P(n - 1, 3);
    return textMcq(rng, {
      prompt: rich(`If nP3 − (n − 1)P3 = ${count(k)}, what is n?`),
      conventions: [POSITIVE_N, 'n is at least 4.'],
      hints: ['nPr = (n − 1)Pr + r × (n − 1)P(r − 1).', 'So the difference is 3 × (n − 1)P2 = 3(n − 1)(n − 2).'],
      working: [
        { title: 'Use the relation', text: `3 × (n − 1)P2 = ${count(k)}` },
        { title: 'Divide by 3', text: `(n − 1)(n − 2) = ${count(k / 3)}` },
        { title: 'Two consecutive numbers', text: `${n - 1} × ${n - 2} = ${count(k / 3)}, so n = ${n}` },
      ],
      explanation: `The difference counts the arrangements of 3 that include one particular thing: 3 × (n − 1)P2. So (n − 1)(n − 2) = ${count(k / 3)} and n = ${n}.`,
      correct: `n = ${n}`,
      errors: [
        err(`n = ${n - 1}`, 'Took the difference as 3 × nP2.', 'The one particular thing is set aside first, so the two places left are filled from n − 1 things.', true),
        err(`n = ${n + 1}`, 'Took the difference as 3 × (n − 2)P2.', 'Only one thing is set aside, so the two places are filled from n − 1 things.'),
        err(`n = ${n + 2}`, 'Took the difference as 3 × (n − 3)P2.', 'Only one thing is set aside, so the two places are filled from n − 1 things.'),
        err(`n = ${n - 2}`, 'Took the difference as 3 × (n + 1)P2.', 'One thing is set aside, so the count of things falls to n − 1; it does not rise.'),
      ],
    });
  }, 40),
  verify(q) {
    const k = Number(/= ([\d,]+),/.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
    for (let n = 4; n < 40; n++) if (P(n, 3) - P(n - 1, 3) === k) return answerText(q) === `n = ${n}`;
    return false;
  },
};

// ---------------------------------------------------------------- c7 uses this too: words of a set length

export const wordsOfLengthTemplate: Template<McqQuestion> = {
  ...mcqMeta('words-of-given-length', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(PLAIN_WORDS);
    const n = w.length;
    const r = rng.int(3, 4);
    const answer = P(n, r);
    return countMcq(rng, {
      prompt: rich(`How many ${WORD_FOR[r] ?? r}-letter words can be formed from the letters of ${w} if no letter is used twice in a word?`),
      conventions: [WORD],
      hints: [`${w} has ${n} different letters.`, `Fill ${r} places in order: ${n} choices, then one fewer each time.`],
      working: [{ title: `${n}P${r}`, text: `${product(n, r)} = ${count(answer)}` }],
      explanation: `${n} different letters fill ${r} places in order, so the count is ${n}P${r} = ${count(answer)}.`,
      answer,
      errors: [
        err(n ** r, 'Allowed a letter to be used again.', 'Each letter can be used only once in a word, so the choices fall by one each time.', true),
        err(unordered(n, r), 'Ignored the order of the letters.', 'Reordering the same letters makes a different word.'),
        err(P(n, r - 1), `Filled ${r - 1} places instead of ${r}.`, `A ${WORD_FOR[r] ?? r}-letter word has ${r} places.`),
        err(P(n - 1, r), `Started with ${n - 1} letters.`, `${w} has ${n} different letters.`),
        err(r * P(n, r), `Multiplied by the ${r} places as well.`, `${n}P${r} already counts the letters place by place.`),
      ],
    });
  }, 40),
  verify(q) {
    const w = wordIn(q.prompt.text);
    return shows(q, countArrangements([...w], lengthIn(q.prompt.text)));
  },
};

