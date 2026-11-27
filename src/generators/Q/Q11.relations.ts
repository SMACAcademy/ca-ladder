/**
 * Q11 product-set and relation templates: ordered pairs and the size of A × B (c5), how many
 * relations there are (c5), the words for relations (c6), and whether a relation is reflexive,
 * symmetric or transitive (c6). Each verify reads the sets or the rule back from the prompt and
 * checks it by listing: every pair of a product, every subset of a small product, or every case of
 * a rule over a run of numbers.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  PAIRS_ORDERED,
  RELATION_FROM,
  answerText,
  count,
  err,
  mcqMeta,
  pairText,
  pairsIn,
  parseSet,
  person,
  readNumber,
  relationIn,
  relationText,
  sameSet,
  sample,
  setText,
  setsIn,
  textMcq,
  twoTo,
  withRetries,
  type Elem,
  type McqBody,
} from './Q11.shared';

const LETTERS: readonly string[] = ['a', 'b', 'c', 'd', 'p', 'q', 'r', 's', 'x', 'y', 'z'];

/** Every ordered pair of two printed sets, by listing. */
function product(A: readonly string[], B: readonly string[]): string[] {
  return A.flatMap((a) => B.map((b) => `${a},${b}`));
}

// ---------------------------------------------------------------- c5: which pair is in A × B

export const orderedPairTemplate: Template<McqQuestion> = {
  ...mcqMeta('ordered-pair', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const A = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], rng.int(2, 4));
    const B = sample(rng, LETTERS, rng.int(2, 3));
    const flip = rng.bool();
    // The product asked for, and its first and second sets.
    const [first, second, name] = flip ? [B, A, 'B × A'] : [A, B, 'A × B'];
    const [x1, x2] = sample(rng, first as Elem[], 2) as [Elem, Elem];
    const [y1, y2] = (second.length >= 2 ? sample(rng, second as Elem[], 2) : [second[0], second[0]]) as [Elem, Elem];
    const errors: CommonError<string>[] = [
      err(pairText(y1, x1), 'Wrote the pair the wrong way round.', `In ${name} the first entry comes from ${name[0]} and the second from ${name[4]}.`, true),
      err(pairText(x1, x2), `Took both entries from ${name[0]}.`, `The second entry of a pair in ${name} must come from ${name[4]}.`),
      err(pairText(y1, y2), `Took both entries from ${name[4]}.`, `The first entry of a pair in ${name} must come from ${name[0]}.`),
    ];
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is given`, `In a class test, ${who} sees`, `A worksheet for ${who} lists`])} A = ${setText(A)} and B = ${setText(B)}. Which ordered pair is an element of ${name}?`),
      conventions: [PAIRS_ORDERED],
      hints: [`${name} holds every pair whose first entry is from ${name[0]} and whose second entry is from ${name[4]}.`],
      working: [{ title: 'Check each entry', text: `${pairText(x1, y1)}: ${x1} is in ${name[0]} and ${y1} is in ${name[4]}.` }],
      explanation: `${pairText(x1, y1)} has its first entry from ${name[0]} and its second from ${name[4]}, so it is in ${name}.`,
      correct: pairText(x1, y1),
      errors,
    });
  }),
  verify(q) {
    const sets = setsIn(q.prompt.text);
    const A = sets.get('A');
    const B = sets.get('B');
    const name = /element of ([AB]) × ([AB])\?/.exec(q.prompt.text);
    if (!A || !B || !name) return false;
    const pick = (l: string | undefined) => (l === 'A' ? A : B);
    const all = new Set(product(pick(name[1]), pick(name[2])));
    const hits = q.options.filter((o) => {
      const p = pairsIn(o.text)[0];
      return p !== undefined && all.has(`${p[0]},${p[1]}`);
    });
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c5: how many pairs, how many relations

type CountAsk = 'pairs' | 'relations' | 'on-a';

export const relationCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-count', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const ask = rng.pick<CountAsk>(['pairs', 'relations', 'on-a']);
    const m = ask === 'on-a' ? rng.int(3, 4) : rng.int(2, 4);
    const n = rng.int(2, 3);
    const A = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], m);
    const B = sample(rng, LETTERS, n);
    let text: string;
    let correct: number;
    let steps: string;
    let errors: CommonError<string>[];
    switch (ask) {
      case 'pairs':
        text = 'How many elements does A × B have?';
        correct = m * n;
        steps = `n(A × B) = n(A) × n(B) = ${m} × ${n} = ${correct}`;
        errors = [
          err(count(m + n), 'Added the sizes of the sets.', 'Each of the elements of A pairs with each element of B, so the sizes multiply.', true),
          err(count(twoTo(m * n)), 'Counted the relations from A to B.', 'That is the number of subsets of A × B, not its elements.'),
          err(count(n ** m), `Raised ${n} to the power ${m}.`, 'That counts the functions from A to B; the pairs number n(A) × n(B).'),
          err(count(m ** n), `Raised ${m} to the power ${n}.`, 'The pairs number n(A) × n(B).'),
        ];
        break;
      case 'relations':
        text = 'How many different relations are there from A to B?';
        correct = twoTo(m * n);
        steps = `n(A × B) = ${m} × ${n} = ${m * n}; every subset of A × B is a relation, so 2^${m * n} = ${count(correct)}`;
        errors = [
          err(count(m * n), 'Counted the pairs in A × B instead of the relations.', 'A relation is any subset of A × B, and A × B has 2^(mn) subsets.', true),
          err(count(twoTo(m + n)), 'Used 2^(m + n) in place of 2^(mn).', `A × B has ${m} × ${n} pairs, not ${m} + ${n}.`),
          err(count(twoTo(m * n) - 1), 'Left out the empty relation.', 'The empty set is a subset of A × B, so it is a relation.'),
          err(count(n ** m), 'Counted the functions from A to B.', 'A relation need not give each element of A exactly one partner.'),
        ];
        break;
      case 'on-a':
        text = 'How many different relations are there on A, that is, from A to A?';
        correct = twoTo(m * m);
        steps = `n(A × A) = ${m}² = ${m * m}; every subset of A × A is a relation on A, so 2^${m * m} = ${count(correct)}`;
        errors = [
          err(count(m * m), 'Counted the pairs in A × A instead of the relations.', 'A relation on A is any subset of A × A.', true),
          err(count(twoTo(2 * m)), `Used 2^(2 × ${m}) in place of 2^(${m}²).`, `A × A has ${m} × ${m} pairs.`),
          err(count(twoTo(m)), 'Counted the subsets of A.', 'A relation is a set of pairs, so count the subsets of A × A.'),
          err(count(twoTo(m * m) - 1), 'Left out the empty relation.', 'The empty set is a relation on A too.'),
        ];
        break;
    }
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is given`, `A practice question gives ${who}`, `In a quiz, ${who} is given`])} ${ask === 'on-a' ? `A = ${setText(A)}` : `A = ${setText(A)} and B = ${setText(B)}`}. ${text}`),
      conventions: [ask === 'on-a' ? 'A relation on A is any subset of A × A, the empty set included.' : RELATION_FROM],
      hints: ['n(A × B) = n(A) × n(B).', 'A set of k elements has 2^k subsets.'],
      working: [{ title: 'Count', text: steps }],
      explanation: `${steps}.`,
      correct: count(correct),
      errors,
    });
  }),
  verify(q) {
    const sets = setsIn(q.prompt.text);
    const A = sets.get('A');
    const t = q.prompt.text;
    const onA = /on A, that is/.test(t);
    const B = onA ? A : sets.get('B');
    if (!A || !B) return false;
    const pairs = product(A, B).length;
    const expected = /How many elements does A × B have/.test(t) ? pairs : /relations/.test(t) ? twoTo(pairs) : NaN;
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c5: products of overlapping sets

export const productIntersectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('product-of-overlaps', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const cap = rng.bool();
    let text: string;
    let correct: number;
    let steps: string;
    let errors: CommonError<string>[];
    let sets: string;
    if (cap) {
      const k = rng.int(2, 4);
      const common = sample(rng, pool, k);
      const rest = rng.shuffle(pool.filter((x) => !common.includes(x)));
      const A = [...common, ...rest.slice(0, rng.int(1, 3))];
      const B = [...common, ...rest.slice(3, 3 + rng.int(1, 3))];
      sets = `A = ${setText(A)} and B = ${setText(B)}`;
      text = 'How many elements does (A × B) ∩ (B × A) have?';
      correct = k * k;
      steps = `A pair is in both products when each entry is in A and in B, that is in A ∩ B = ${setText(common)}; so n = ${k} × ${k} = ${correct}`;
      errors = [
        err(count(k), 'Counted only the pairs with equal entries.', `Any pair of elements of A ∩ B works, such as (${common[0]}, ${common[1]}).`, true),
        err(count(A.length * B.length), 'Counted all of A × B.', 'A pair must lie in both products, so both entries must be in A ∩ B.'),
        err(count(k * (k - 1)), 'Left out the pairs with equal entries.', `Pairs such as (${common[0]}, ${common[0]}) are in both products too.`),
        err(count(2 * k), 'Doubled the size of A ∩ B.', `The pairs number n(A ∩ B) × n(A ∩ B) = ${k}².`),
      ];
    } else {
      const shared = rng.int(1, 3);
      const all = rng.shuffle(pool);
      const A = sample(rng, LETTERS, rng.int(2, 4));
      const common = all.slice(0, shared);
      const B = [...common, ...all.slice(shared, shared + rng.int(1, 3))];
      const C = [...common, ...all.slice(6, 6 + rng.int(1, 3))];
      const union = [...new Set([...B, ...C])];
      sets = `A = ${setText(A)}, B = ${setText(B)} and C = ${setText(C)}`;
      text = 'How many elements does A × (B ∪ C) have?';
      correct = A.length * union.length;
      steps = `B ∪ C = ${setText(union)} has ${union.length} elements; n = ${A.length} × ${union.length} = ${correct}`;
      errors = [
        err(count(A.length * (B.length + C.length)), 'Did not take out the elements common to B and C.', `${common.length === 1 ? `${common[0]} is` : `Each of ${[...common].sort((x, y) => x - y).join(', ')} is`} in both B and C but is counted once in B ∪ C.`, true),
        err(count(A.length + union.length), 'Added the sizes instead of multiplying.', 'Every element of A pairs with every element of B ∪ C.'),
        err(count(A.length * shared), 'Used B ∩ C in place of B ∪ C.', 'The union takes every element of B or of C.'),
        err(count(A.length * B.length * C.length), 'Multiplied all three sizes.', 'The product has two sets: A and the single set B ∪ C.'),
      ];
    }
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is given`, `A test question gives ${who}`, `${who} is given`])} ${sets}. ${text}`),
      conventions: [PAIRS_ORDERED],
      hints: ['n(X × Y) = n(X) × n(Y).', cap ? '(A × B) ∩ (B × A) = (A ∩ B) × (A ∩ B).' : 'Find B ∪ C first, counting a common element once.'],
      working: [{ title: 'Count', text: steps }],
      explanation: `${steps}.`,
      correct: count(correct),
      errors,
    });
  }),
  verify(q) {
    const s = setsIn(q.prompt.text);
    const A = s.get('A');
    const B = s.get('B');
    if (!A || !B) return false;
    let expected: number;
    if (/\(A × B\) ∩ \(B × A\)/.test(q.prompt.text)) {
      const ba = new Set(product(B, A));
      expected = product(A, B).filter((p) => ba.has(p)).length;
    } else {
      const C = s.get('C');
      if (!C) return false;
      expected = new Set([...product(A, B), ...product(A, C)]).size;
    }
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c5: relations with a condition

type WithPair = 'containing' | 'not-containing' | 'non-empty';

export const relationsWithPairTemplate: Template<McqQuestion> = {
  ...mcqMeta('relations-with-condition', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.int(2, 3);
    const n = rng.int(2, 3);
    const A = sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], m);
    const B = sample(rng, LETTERS, n);
    const pair = pairText(rng.pick(A), rng.pick(B));
    const k = m * n;
    const ask = rng.pick<WithPair>(['containing', 'not-containing', 'non-empty']);
    let text: string;
    let correct: number;
    let steps: string;
    let errors: CommonError<string>[];
    switch (ask) {
      case 'containing':
        text = `How many relations from A to B contain the pair ${pair}?`;
        correct = twoTo(k - 1);
        steps = `A × B has ${m} × ${n} = ${k} pairs. Put ${pair} in; each of the other ${k - 1} pairs is in or out: 2^${k - 1} = ${count(correct)}`;
        errors = [
          err(count(twoTo(k)), `Counted every relation, with or without ${pair}.`, `Only the relations holding ${pair} count, which is half of all 2^${k}.`, true),
          err(count(twoTo(k) - 1), 'Took away only the empty relation.', `Every relation without ${pair} must go, and there are 2^${k - 1} of them.`),
          err(count(k - 1), 'Counted the other pairs instead of the relations.', 'Each relation is a choice of which of those pairs to include.'),
        ];
        break;
      case 'not-containing':
        text = `How many relations from A to B do not contain the pair ${pair}?`;
        correct = twoTo(k - 1);
        steps = `A × B has ${k} pairs. Leave ${pair} out; each of the other ${k - 1} pairs is in or out: 2^${k - 1} = ${count(correct)}`;
        errors = [
          err(count(twoTo(k) - 1), `Took away only the relation {${pair}}.`, `Every relation that holds ${pair} must go, and there are 2^${k - 1} of them.`, true),
          err(count(twoTo(k - 1) - 1), 'Left out the empty relation.', `The empty relation does not contain ${pair}, so it is counted.`),
          err(count(k - 1), 'Counted the other pairs instead of the relations.', 'Each relation is a choice of which of those pairs to include.'),
        ];
        break;
      case 'non-empty':
        text = 'How many non-empty relations are there from A to B?';
        correct = twoTo(k) - 1;
        steps = `A × B has ${k} pairs and 2^${k} = ${count(twoTo(k))} subsets; leaving out the empty one, ${count(correct)}`;
        errors = [
          err(count(twoTo(k)), 'Counted the empty relation too.', 'The question asks only for non-empty relations.', true),
          err(count(twoTo(k) - 2), 'Also left out A × B itself.', 'A × B is a non-empty relation from A to B.'),
          err(count(k), 'Counted the pairs instead of the relations.', 'A relation is any subset of A × B.'),
        ];
        break;
    }
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is given`, `A revision problem gives ${who}`, `In a test, ${who} is given`])} A = ${setText(A)} and B = ${setText(B)}. ${text}`),
      conventions: [RELATION_FROM],
      hints: ['First count the pairs in A × B.', 'Each pair is either in a relation or not.'],
      working: [{ title: 'Count', text: steps }],
      explanation: `${steps}.`,
      correct: count(correct),
      errors,
    });
  }),
  verify(q) {
    const s = setsIn(q.prompt.text);
    const A = s.get('A');
    const B = s.get('B');
    if (!A || !B) return false;
    const pairs = product(A, B);
    const t = q.prompt.text;
    const p = pairsIn(t.slice(t.indexOf('How many')))[0];
    const at = p ? pairs.indexOf(`${p[0]},${p[1]}`) : -1;
    let expected = 0;
    for (let mask = 0; mask < 1 << pairs.length; mask++) {
      const has = at >= 0 && (mask & (1 << at)) !== 0;
      if (/do not contain the pair/.test(t) ? at >= 0 && !has : /contain the pair/.test(t) ? has : /non-empty/.test(t) ? mask !== 0 : false) expected += 1;
    }
    return expected > 0 && readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c6: the words for relations

interface Term {
  term: string;
  definition: string;
  confused: string;
  marker: RegExp;
}

const RELATION_TERMS: Term[] = [
  { term: 'Reflexive relation', definition: 'A relation on a set A that contains (a, a) for every element a of A.', confused: 'Identity relation', marker: /contains \(a, a\) for every element/ },
  { term: 'Symmetric relation', definition: 'A relation that contains (b, a) whenever it contains (a, b).', confused: 'Transitive relation', marker: /contains \(b, a\) whenever/ },
  { term: 'Transitive relation', definition: 'A relation that contains (a, c) whenever it contains both (a, b) and (b, c).', confused: 'Symmetric relation', marker: /contains \(a, c\) whenever/ },
  { term: 'Equivalence relation', definition: 'A relation that is reflexive, symmetric and transitive.', confused: 'Reflexive relation', marker: /is reflexive, symmetric and transitive/ },
  { term: 'Identity relation', definition: 'The relation on a set that pairs each element with itself and with nothing else.', confused: 'Reflexive relation', marker: /with itself and with nothing else/ },
  { term: 'Universal relation', definition: 'The relation on a set A that is the whole of A × A.', confused: 'Identity relation', marker: /the whole of A × A/ },
  { term: 'Empty relation', definition: 'A relation that contains no ordered pair at all.', confused: 'Universal relation', marker: /no ordered pair at all/ },
  { term: 'Inverse relation', definition: 'The relation got by reversing every ordered pair of a given relation.', confused: 'Symmetric relation', marker: /reversing every ordered pair/ },
  { term: 'Cartesian product', definition: 'The set of all ordered pairs whose first entry is from A and second entry from B.', confused: 'Relation from A to B', marker: /all ordered pairs whose first entry/ },
  { term: 'Relation from A to B', definition: 'Any subset of the Cartesian product A × B.', confused: 'Cartesian product', marker: /Any subset of the Cartesian product/ },
];

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const relationTermsTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-terms', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const target = rng.pick(RELATION_TERMS);
    const askTerm = rng.bool();
    const others = rng.shuffle(RELATION_TERMS.filter((t) => t.term !== target.term));
    const where = rng.pick(['a revision sheet', 'a class test', 'a mock paper', 'a study group chat', 'a flash card', 'a coaching handout']);
    const errors = others.map((t) =>
      err(
        askTerm ? t.term : t.definition,
        t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        `${t.term}: ${lowerFirst(t.definition)}`,
        t.term === target.confused ? true : undefined,
      ),
    );
    const text = askTerm
      ? rng.pick([
          `${who} reads this line in ${where}: “${target.definition}” Which term does it describe?`,
          `Which term matches this description, found by ${who} in ${where}?\n\n${target.definition}`,
        ])
      : rng.pick([
          `${who} meets the term “${target.term}” in ${where}. What does it mean?`,
          `In ${where}, ${who} sees the term “${target.term}”. Which description fits?`,
        ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: [askTerm ? 'Ask what the description says about the pairs: which must be present, and when.' : 'Try it on a small set such as {1, 2, 3}.'],
      working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
      explanation: `${target.term} means ${lowerFirst(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const byMarker = (s: string) => RELATION_TERMS.filter((t) => t.marker.test(s)).map((t) => t.term);
    const named = RELATION_TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer).join() === named.term;
    return byMarker(q.prompt.text).join() === answer;
  },
};

// ---------------------------------------------------------------- c6: reflexive, symmetric, transitive

export interface Props {
  reflexive: boolean;
  symmetric: boolean;
  transitive: boolean;
}

const NAMES: (keyof Props)[] = ['reflexive', 'symmetric', 'transitive'];

/** 'Reflexive and transitive, but not symmetric', and so on: the eight descriptions. */
export function describe(p: Props): string {
  const yes = NAMES.filter((k) => p[k]);
  const no = NAMES.filter((k) => !p[k]);
  const list = (xs: string[]) => (xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  if (no.length === 0) return 'An equivalence relation: reflexive, symmetric and transitive';
  if (yes.length === 0) return 'Neither reflexive, symmetric nor transitive';
  const head = list(yes);
  const cap = head.charAt(0).toUpperCase() + head.slice(1);
  return no.length === 1 ? `${cap}, but not ${no[0]}` : `${cap}, but neither ${no[0]} nor ${no[1]}`;
}

/** Properties of a relation on a finite set, worked out with a table of which pairs are present. */
export function propsOf(A: readonly string[], R: readonly [string, string][]): Props {
  const idx = new Map(A.map((a, i) => [a, i]));
  const M = A.map(() => A.map(() => false));
  for (const [x, y] of R) {
    const i = idx.get(x);
    const j = idx.get(y);
    if (i !== undefined && j !== undefined) (M[i] as boolean[])[j] = true;
  }
  const at = (i: number, j: number) => M[i]?.[j] === true;
  const n = A.length;
  let reflexive = true;
  let symmetric = true;
  let transitive = true;
  for (let i = 0; i < n; i++) {
    if (!at(i, i)) reflexive = false;
    for (let j = 0; j < n; j++) {
      if (at(i, j) && !at(j, i)) symmetric = false;
      for (let k = 0; k < n; k++) if (at(i, j) && at(j, k) && !at(i, k)) transitive = false;
    }
  }
  return { reflexive, symmetric, transitive };
}

/** Why a property holds or fails for a relation given as pairs, naming a pair that shows it. */
function reason(A: Elem[], R: [Elem, Elem][], k: keyof Props): string {
  const has = (x: Elem, y: Elem) => R.some(([p, q]) => p === x && q === y);
  if (k === 'reflexive') {
    const miss = A.find((a) => !has(a, a));
    return miss === undefined ? `Every (a, a) is in R, so R is reflexive.` : `${pairText(miss, miss)} is not in R, so R is not reflexive.`;
  }
  if (k === 'symmetric') {
    const bad = R.find(([x, y]) => !has(y, x));
    return bad === undefined ? 'Every pair in R has its reverse in R, so R is symmetric.' : `${pairText(bad[0], bad[1])} is in R but ${pairText(bad[1], bad[0])} is not, so R is not symmetric.`;
  }
  for (const [x, y] of R) {
    for (const [y2, z] of R) {
      if (y2 === y && !has(x, z)) return `${pairText(x, y)} and ${pairText(y, z)} are in R but ${pairText(x, z)} is not, so R is not transitive.`;
    }
  }
  return 'Whenever (a, b) and (b, c) are in R, so is (a, c), so R is transitive.';
}

/** The three wrong descriptions, each one property away from the truth; the transitive slip is the key. */
function propErrors(p: Props, why: Record<keyof Props, string>, keyProp: keyof Props): CommonError<string>[] {
  return NAMES.map((k) =>
    err(
      describe({ ...p, [k]: !p[k] }),
      p[k] ? `Judged R not ${k} although it is.` : `Judged R ${k} although it is not.`,
      why[k],
      k === keyProp ? true : undefined,
    ),
  );
}

export const relationClassifyTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-properties', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const A = rng.bool() ? [1, 2, 3] : sample(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort((x, y) => x - y);
    const target: Props = { reflexive: rng.bool(), symmetric: rng.bool(), transitive: rng.bool() };
    const all = A.flatMap((x) => A.map((y) => [x, y] as [number, number]));
    let R: [number, number][] | null = null;
    for (let tries = 0; tries < 60 && R === null; tries++) {
      // Start from what the target needs, then add pairs at random.
      const pick = all.filter(([x, y]) => (target.reflexive && x === y) || rng.bool(0.35));
      const S = target.symmetric ? all.filter(([x, y]) => pick.some(([p, q]) => (p === x && q === y) || (p === y && q === x))) : pick;
      const got = propsOf(A.map(String), S.map(([x, y]) => [String(x), String(y)]));
      if (S.length >= 2 && S.length < all.length && got.reflexive === target.reflexive && got.symmetric === target.symmetric && got.transitive === target.transitive) R = S;
    }
    if (R === null) return null;
    const why = { reflexive: reason(A, R, 'reflexive'), symmetric: reason(A, R, 'symmetric'), transitive: reason(A, R, 'transitive') };
    const correct = describe(target);
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is given`, `In a class test, ${who} is given`, `In a practice set, ${who} is given`])} the set A = ${setText(A)} and the relation R = ${relationText(R)} on A. Which description of R is right?`),
      conventions: ['A relation on A is a subset of A × A.'],
      hints: ['Reflexive: is every (a, a) there?', 'Symmetric: does every pair have its reverse? Transitive: whenever (a, b) and (b, c) are there, is (a, c)?'],
      working: [
        { title: 'Reflexive', text: why.reflexive },
        { title: 'Symmetric', text: why.symmetric },
        { title: 'Transitive', text: why.transitive },
      ],
      explanation: `${why.reflexive} ${why.symmetric} ${why.transitive}`,
      correct,
      errors: propErrors(target, why, 'transitive'),
    });
  }),
  verify(q) {
    const A = setsIn(q.prompt.text).get('A');
    const R = relationIn(q.prompt.text);
    if (!A || !R) return false;
    return answerText(q) === describe(propsOf(A, R));
  },
};

// ---------------------------------------------------------------- c6: relations given by a rule

interface Rule {
  /** The rule as printed, with k filled in. */
  text: (k: number) => string;
  domain: 'integers' | 'natural numbers' | 'non-zero integers';
  holds: (x: number, y: number, k: number) => boolean;
  ks: number[];
}

const RULES: Rule[] = [
  { text: (k) => `x − y is divisible by ${k}`, domain: 'integers', holds: (x, y, k) => (x - y) % k === 0, ks: [3, 4, 5, 7] },
  { text: () => 'x ≤ y', domain: 'integers', holds: (x, y) => x <= y, ks: [0] },
  { text: () => 'x < y', domain: 'integers', holds: (x, y) => x < y, ks: [0] },
  { text: () => 'x + y is even', domain: 'integers', holds: (x, y) => (x + y) % 2 === 0, ks: [0] },
  { text: () => 'x + y is odd', domain: 'integers', holds: (x, y) => Math.abs(x + y) % 2 === 1, ks: [0] },
  { text: (k) => `the difference between x and y is at most ${k}`, domain: 'integers', holds: (x, y, k) => Math.abs(x - y) <= k, ks: [1, 2, 3] },
  { text: () => 'x ≠ y', domain: 'integers', holds: (x, y) => x !== y, ks: [0] },
  { text: () => 'x divides y', domain: 'natural numbers', holds: (x, y) => y % x === 0, ks: [0] },
  { text: () => 'xy > 0', domain: 'non-zero integers', holds: (x, y) => x * y > 0, ks: [0] },
  { text: () => 'xy ≥ 0', domain: 'integers', holds: (x, y) => x * y >= 0, ks: [0] },
  { text: (k) => `x + y = ${k}`, domain: 'natural numbers', holds: (x, y, k) => x + y === k, ks: [8, 10, 12] },
  { text: () => 'x = 2y', domain: 'natural numbers', holds: (x, y) => x === 2 * y, ks: [0] },
  { text: () => 'x² = y²', domain: 'integers', holds: (x, y) => x * x === y * y, ks: [0] },
];

/** The numbers a rule is tried on: a run around zero for integers, 1 to 16 for natural numbers. */
function window(domain: Rule['domain']): number[] {
  if (domain === 'natural numbers') return Array.from({ length: 16 }, (_, i) => i + 1);
  // Positive numbers first, so a case that shows a failure uses small positive numbers where it can.
  const run = [1, 2, 3, 4, 5, 6, 7, 8, 0, -1, -2, -3, -4, -5, -6, -7, -8];
  return domain === 'non-zero integers' ? run.filter((x) => x !== 0) : run;
}

/** Properties of a rule, tried on every case in the window, with a case that shows each failure. */
export function ruleProps(holds: (x: number, y: number) => boolean, xs: number[]): { props: Props; why: Record<keyof Props, string> } {
  const R = (x: number, y: number) => holds(x, y);
  const f = (n: number) => (n < 0 ? `−${-n}` : String(n));
  const noRefl = xs.find((x) => !R(x, x));
  let noSym: [number, number] | undefined;
  let noTrans: [number, number, number] | undefined;
  for (const x of xs) {
    for (const y of xs) {
      if (noSym === undefined && R(x, y) && !R(y, x)) noSym = [x, y];
      if (noTrans === undefined && R(x, y)) {
        for (const z of xs) {
          if (R(y, z) && !R(x, z)) {
            noTrans = [x, y, z];
            break;
          }
        }
      }
    }
  }
  return {
    props: { reflexive: noRefl === undefined, symmetric: noSym === undefined, transitive: noTrans === undefined },
    why: {
      reflexive: noRefl === undefined ? 'x R x holds for every x, so R is reflexive.' : `${f(noRefl)} R ${f(noRefl)} fails, so R is not reflexive.`,
      symmetric: noSym === undefined ? 'Whenever x R y holds, so does y R x, so R is symmetric.' : `${f(noSym[0])} R ${f(noSym[1])} holds but ${f(noSym[1])} R ${f(noSym[0])} does not, so R is not symmetric.`,
      transitive:
        noTrans === undefined
          ? 'Whenever x R y and y R z hold, so does x R z, so R is transitive.'
          : `${f(noTrans[0])} R ${f(noTrans[1])} and ${f(noTrans[1])} R ${f(noTrans[2])} hold but ${f(noTrans[0])} R ${f(noTrans[2])} does not, so R is not transitive.`,
    },
  };
}

export const ruleRelationTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-by-rule', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const rule = rng.pick(RULES);
    const k = rng.pick(rule.ks);
    const { props, why } = ruleProps((x, y) => rule.holds(x, y, k), window(rule.domain));
    // The key slip is the property a learner most often misjudges for this rule.
    const keyProp: keyof Props = !props.transitive ? 'transitive' : !props.symmetric ? 'symmetric' : !props.reflexive ? 'reflexive' : 'transitive';
    return textMcq(rng, {
      prompt: rich(
        `${rng.pick([`${who} is studying`, `A test question gives ${who}`, `In a revision class, ${who} looks at`])} the relation R on the set of all ${rule.domain} defined by x R y if ${rule.text(k)}. Which description of R is right?`,
      ),
      conventions: ['x R y means that the pair (x, y) is in R.'],
      hints: ['Try x R x for a few values, then swap x and y.', 'For transitivity, look for x R y and y R z with x R z failing.'],
      working: [
        { title: 'Reflexive', text: why.reflexive },
        { title: 'Symmetric', text: why.symmetric },
        { title: 'Transitive', text: why.transitive },
      ],
      explanation: `${why.reflexive} ${why.symmetric} ${why.transitive}`,
      correct: describe(props),
      errors: propErrors(props, why, keyProp),
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /set of all (integers|natural numbers|non-zero integers) defined by x R y if (.+)\. Which/.exec(t);
    if (!m) return false;
    const domain = m[1] as Rule['domain'];
    const said = m[2] ?? '';
    // Read the rule back by trying every rule and every k on the printed text.
    for (const rule of RULES) {
      for (const k of rule.ks) {
        if (rule.domain === domain && rule.text(k) === said) {
          // Try a wider window than the generator, by a different walk.
          const xs = domain === 'natural numbers' ? Array.from({ length: 30 }, (_, i) => i + 1) : Array.from({ length: 31 }, (_, i) => i - 15).filter((x) => domain !== 'non-zero integers' || x !== 0);
          const R = (x: number, y: number) => rule.holds(x, y, k);
          const reflexive = xs.every((x) => R(x, x));
          const symmetric = xs.every((x) => xs.every((y) => !R(x, y) || R(y, x)));
          const transitive = xs.every((x) => xs.every((y) => !R(x, y) || xs.every((z) => !R(y, z) || R(x, z))));
          return answerText(q) === describe({ reflexive, symmetric, transitive });
        }
      }
    }
    return false;
  },
};

// ---------------------------------------------------------------- c6: an equivalence relation on a small set

export const equivalencePairsTemplate: Template<McqQuestion> = {
  ...mcqMeta('equivalence-classes', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.int(6, 12);
    const askPairs = rng.bool();
    const k = askPairs ? rng.int(2, 4) : rng.int(3, 4);
    if (n % k === 0) return null;
    const A = Array.from({ length: n }, (_, i) => i + 1);
    const classOf = (e: number) => A.filter((x) => (x - e) % k === 0);
    const sizes = Array.from({ length: k }, (_, r) => A.filter((x) => x % k === r).length);
    const intro = `${rng.pick([`${who} is given`, `In a class test, ${who} is given`, `In a practice set, ${who} is given`])} A = ${setText(A)} and the relation R on A defined by x R y if x − y is divisible by ${k}. R is an equivalence relation.`;
    if (askPairs) {
      const sq = sizes.reduce((s, c) => s + c * c, 0);
      const steps = `The classes have ${sizes.join(', ')} elements. Within a class every ordered pair is in R: ${sizes.map((c) => `${c}²`).join(' + ')} = ${sq}`;
      return textMcq(rng, {
        prompt: rich(`${intro} How many ordered pairs does R contain?`),
        conventions: ['x R y means that the pair (x, y) is in R.', 'A pair (x, x) counts as an ordered pair of R.'],
        hints: [`Split A into the numbers that leave the same remainder on division by ${k}.`, 'Inside a class of c numbers there are c × c ordered pairs.'],
        working: [{ title: 'Count by classes', text: steps }],
        explanation: `${steps}.`,
        correct: count(sq),
        errors: [
          err(count(sizes.reduce((s, c) => s + c * (c - 1), 0)), 'Left out the pairs (x, x).', 'R is reflexive, so every (x, x) is in R.', true),
          err(count(sizes.reduce((s, c) => s + (c * (c + 1)) / 2, 0)), 'Counted (x, y) and (y, x) as one pair.', 'They are different ordered pairs and both are in R.'),
          err(count(n), 'Counted only the pairs (x, x).', 'Two different numbers in the same class are related too.'),
          err(count(n * n), 'Counted all of A × A.', `Only pairs whose difference is divisible by ${k} are in R.`),
        ],
      });
    }
    const e = rng.pick(A.filter((x) => x % k !== 0));
    const cls = classOf(e);
    const steps = `[${e}] holds every x in A with x − ${e} divisible by ${k}: ${setText(cls)}`;
    return textMcq(rng, {
      prompt: rich(`${intro} Which set is the equivalence class [${e}]?`),
      conventions: ['[a] is the set of all elements of A related to a.'],
      hints: [`List the numbers in A that leave the same remainder as ${e} on division by ${k}.`],
      working: [{ title: 'Class', text: steps }],
      explanation: `${steps}.`,
      correct: setText(cls),
      errors: [
        err(setText(A.filter((x) => x % k === 0)), `Took the multiples of ${k}.`, `The class of ${e} holds the numbers that leave the same remainder as ${e}.`, true),
        err(setText(cls.filter((x) => x !== e)), `Left out ${e} itself.`, `${e} − ${e} = 0 is divisible by ${k}, so ${e} is in its own class.`),
        err(setText(A.filter((x) => (x + e) % k === 0)), 'Read x − y as x + y.', `The rule asks whether x − ${e} is divisible by ${k}.`),
        err(setText(A.filter((x) => Math.abs(x - e) === k || x === e)), `Took only the numbers ${k} away from ${e}.`, `Any difference that is a multiple of ${k} counts, such as ${2 * k}.`),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const A = setsIn(t).get('A')?.map(Number);
    const k = Number(/divisible by (\d+)\. R is/.exec(t)?.[1]);
    if (!A || !Number.isFinite(k)) return false;
    const rel = (x: number, y: number) => Number.isInteger((x - y) / k);
    const e = /class \[(\d+)\]/.exec(t)?.[1];
    if (e !== undefined) {
      const expected = A.filter((x) => rel(x, Number(e))).map(String);
      const hits = q.options.filter((o) => {
        const s = parseSet(o.text);
        return s !== null && sameSet(s, expected);
      });
      return hits.length === 1 && hits[0]?.id === q.answer;
    }
    let pairs = 0;
    for (const x of A) for (const y of A) if (rel(x, y)) pairs += 1;
    return readNumber(answerText(q)) === pairs && q.options.filter((o) => readNumber(o.text) === pairs).length === 1;
  },
};
