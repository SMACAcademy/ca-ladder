/**
 * Q11 set templates: set operations listed out (c1), the words for kinds of sets (c1), set laws
 * (c1), and counting subsets and power sets (c4). Each verify reads the sets back from the prompt and
 * works the answer out on its own: membership element by element, the eight regions of a Venn
 * diagram for the laws, and a count of every subset for the power-set questions.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  COMPLEMENT,
  DIFFERENCE,
  SUBSETS_OF_U,
  SYM_DIFF,
  answerText,
  choose,
  count,
  err,
  mcqMeta,
  parseSet,
  person,
  readNumber,
  sameSet,
  sample,
  setText,
  setsIn,
  textMcq,
  twoTo,
  withRetries,
  type McqBody,
} from './Q11.shared';

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// ---------------------------------------------------------------- c1: a set operation, listed

type Op = 'union' | 'intersection' | 'a-minus-b' | 'b-minus-a' | 'complement-a' | 'symmetric';

const OP_TEXT: Record<Op, string> = {
  union: 'A ∪ B',
  intersection: 'A ∩ B',
  'a-minus-b': 'A − B',
  'b-minus-a': 'B − A',
  'complement-a': 'A′',
  symmetric: 'A Δ B',
};

export const setOperationTemplate: Template<McqQuestion> = {
  ...mcqMeta('set-operation', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const top = rng.int(8, 12);
    const U = range(1, top);
    const A = sample(rng, U, rng.int(3, 5));
    const B = sample(rng, U, rng.int(3, 5));
    const inA = (x: number) => A.includes(x);
    const inB = (x: number) => B.includes(x);
    const of = (p: (x: number) => boolean) => U.filter(p);
    const union = of((x) => inA(x) || inB(x));
    const inter = of((x) => inA(x) && inB(x));
    const aMinusB = of((x) => inA(x) && !inB(x));
    const bMinusA = of((x) => inB(x) && !inA(x));
    if (inter.length === 0 || aMinusB.length === 0 || bMinusA.length === 0 || union.length === U.length) return null;
    const sets = {
      union,
      inter,
      aMinusB,
      bMinusA,
      compA: of((x) => !inA(x)),
      compB: of((x) => !inB(x)),
      neither: of((x) => !inA(x) && !inB(x)),
      sym: of((x) => inA(x) !== inB(x)),
      A,
    };
    const s = (xs: number[]) => setText(xs);
    const op = rng.pick<Op>(['union', 'intersection', 'a-minus-b', 'b-minus-a', 'complement-a', 'symmetric']);
    let correct: number[];
    let errors: CommonError<string>[];
    switch (op) {
      case 'union':
        correct = union;
        errors = [
          err(s(inter), 'Took only the elements common to both sets.', 'That is A ∩ B; the union takes every element in A or in B or in both.', true),
          err(s(sets.sym), 'Left out the elements that are in both sets.', 'An element in both A and B is still in A ∪ B.'),
          err(s(aMinusB), 'Kept only the elements of A that are not in B.', 'That is A − B; the union takes every element of A and of B.'),
        ];
        break;
      case 'intersection':
        correct = inter;
        errors = [
          err(s(union), 'Took every element of either set.', 'That is A ∪ B; the intersection keeps only the elements in both.', true),
          err(s(sets.sym), 'Took the elements in exactly one of the sets.', 'Those are the elements A ∩ B leaves out.'),
          err(s(aMinusB), 'Took the elements of A that are not in B.', 'That is A − B; the intersection keeps the elements found in both.'),
        ];
        break;
      case 'a-minus-b':
        correct = aMinusB;
        errors = [
          err(s(bMinusA), 'Took the difference the wrong way round.', 'B − A is the part of B outside A; A − B is the part of A outside B.', true),
          err(s(inter), 'Kept the common elements instead of removing them.', 'A − B removes from A every element that is also in B.'),
          err(s(sets.compB), 'Took everything outside B.', 'That is B′, which also holds elements of U that are not in A.'),
        ];
        break;
      case 'b-minus-a':
        correct = bMinusA;
        errors = [
          err(s(aMinusB), 'Took the difference the wrong way round.', 'A − B is the part of A outside B; B − A is the part of B outside A.', true),
          err(s(inter), 'Kept the common elements instead of removing them.', 'B − A removes from B every element that is also in A.'),
          err(s(sets.compA), 'Took everything outside A.', 'That is A′, which also holds elements of U that are not in B.'),
        ];
        break;
      case 'complement-a':
        correct = sets.compA;
        errors = [
          err(s(bMinusA), 'Looked only at the elements of B that are outside A.', 'The complement takes every element of U outside A, including those in neither set.', true),
          err(s(sets.neither), 'Left out the elements of B that are outside A.', 'Those elements are in U and not in A, so they belong to A′.'),
          err(s(sets.compB), 'Took the complement of B instead of A.', 'A′ is everything in U that is not in A.'),
          err(s(A), 'Gave A itself.', 'The complement holds exactly the elements of U that A does not.'),
        ];
        break;
      case 'symmetric':
        correct = sets.sym;
        errors = [
          err(s(union), 'Kept the elements that are in both sets.', 'A Δ B takes the elements in exactly one of the sets, so the common ones are left out.', true),
          err(s(inter), 'Took only the elements common to both sets.', 'Those are exactly the elements A Δ B leaves out.'),
          err(s(aMinusB), 'Took only A − B and forgot B − A.', 'A Δ B is (A − B) ∪ (B − A).'),
        ];
        break;
    }
    const intro = rng.pick([
      `${who} is given these sets in a class test.`,
      `In a revision sheet, ${who} reads the sets below.`,
      `A worksheet set by ${who} lists these sets.`,
    ]);
    const conventions = [COMPLEMENT, DIFFERENCE];
    if (op === 'symmetric') conventions.push(SYM_DIFF);
    return textMcq(rng, {
      prompt: rich(`${intro} U = ${setText(U)}, A = ${setText(A)} and B = ${setText(B)}. Which set is ${OP_TEXT[op]}?`),
      conventions,
      hints: [
        'Go through U one element at a time and ask: is it in A? is it in B?',
        op === 'complement-a' ? 'A′ holds every element of U that A does not hold.' : 'Keep an element only if it passes the test the operation sets.',
      ],
      working: [
        { title: 'Membership', text: `In both: ${s(inter)}; in A only: ${s(aMinusB)}; in B only: ${s(bMinusA)}; in neither: ${s(sets.neither)}.` },
        { title: OP_TEXT[op], text: `${OP_TEXT[op]} = ${s(correct)}` },
      ],
      explanation: `${OP_TEXT[op]} = ${s(correct)}.`,
      correct: s(correct),
      errors,
    });
  }),
  verify(q) {
    const sets = setsIn(q.prompt.text);
    const U = sets.get('U');
    const A = sets.get('A');
    const B = sets.get('B');
    if (!U || !A || !B) return false;
    const op = (Object.entries(OP_TEXT) as [Op, string][]).find(([, t]) => q.prompt.text.includes(`Which set is ${t}?`))?.[0];
    if (op === undefined) return false;
    const keep = (x: string) => {
      const a = A.includes(x);
      const b = B.includes(x);
      switch (op) {
        case 'union':
          return a || b;
        case 'intersection':
          return a && b;
        case 'a-minus-b':
          return a && !b;
        case 'b-minus-a':
          return b && !a;
        case 'complement-a':
          return !a;
        case 'symmetric':
          return a !== b;
      }
    };
    const expected = U.filter(keep);
    const hits = q.options.filter((o) => {
      const parsed = parseSet(o.text);
      return parsed !== null && sameSet(parsed, expected);
    });
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c1: kinds of sets

interface Term {
  term: string;
  definition: string;
  confused: string;
  /** Words that appear in this definition and in no other. */
  marker: RegExp;
}

const SET_TERMS: Term[] = [
  { term: 'Empty set', definition: 'A set that has no elements at all.', confused: 'Singleton set', marker: /has no elements at all/ },
  { term: 'Singleton set', definition: 'A set that has exactly one element.', confused: 'Empty set', marker: /has exactly one element/ },
  { term: 'Finite set', definition: 'A set whose elements can be counted, the count coming to an end.', confused: 'Infinite set', marker: /the count coming to an end/ },
  { term: 'Infinite set', definition: 'A set whose elements can never all be counted, because the count never ends.', confused: 'Finite set', marker: /the count never ends/ },
  { term: 'Equal sets', definition: 'Two sets that have exactly the same elements.', confused: 'Equivalent sets', marker: /exactly the same elements/ },
  { term: 'Equivalent sets', definition: 'Two sets that have the same number of elements.', confused: 'Equal sets', marker: /the same number of elements/ },
  { term: 'Subset', definition: 'A set each of whose elements is also an element of a given set.', confused: 'Proper subset', marker: /each of whose elements is also/ },
  { term: 'Proper subset', definition: 'A subset of a given set that is not equal to that set; the empty set is one.', confused: 'Subset', marker: /not equal to that set/ },
  { term: 'Universal set', definition: 'The set that holds every element under discussion.', confused: 'Power set', marker: /every element under discussion/ },
  { term: 'Power set', definition: 'The set of all the subsets of a given set.', confused: 'Universal set', marker: /all the subsets of a given set/ },
  { term: 'Disjoint sets', definition: 'Two sets that have no element in common.', confused: 'Empty set', marker: /no element in common/ },
];

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const setTermsTemplate: Template<McqQuestion> = {
  ...mcqMeta('set-terms', 'c1', 'easy', 3),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const target = rng.pick(SET_TERMS);
    const askTerm = rng.bool();
    const others = rng.shuffle(SET_TERMS.filter((t) => t.term !== target.term));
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
      hints: [askTerm ? 'Ask what the description is about: how many elements, which elements, or how two sets compare.' : 'Picture a small example such as {1, 2, 3}.'],
      working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
      explanation: `${target.term} means ${lowerFirst(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const byMarker = (s: string) => SET_TERMS.filter((t) => t.marker.test(s)).map((t) => t.term);
    const named = SET_TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer).join() === named.term;
    return byMarker(q.prompt.text).join() === answer;
  },
};

// ---------------------------------------------------------------- c1: set laws

interface Law {
  expr: string;
  correct: string;
  /** Wrong forms with their slips; the first is the key slip. */
  wrong: [string, string, string][];
}

const LAWS: Law[] = [
  {
    expr: '(A ∪ B)′',
    correct: 'A′ ∩ B′',
    wrong: [
      ['A′ ∪ B′', 'Kept ∪ when taking the complement.', 'De Morgan’s law turns ∪ into ∩: outside A ∪ B means outside A and outside B.'],
      ['A ∩ B', 'Dropped the complement.', 'A ∩ B is inside both sets; (A ∪ B)′ is outside both.'],
      ['A′ ∩ B', 'Took the complement of A only.', 'The complement applies to both sets.'],
    ],
  },
  {
    expr: '(A ∩ B)′',
    correct: 'A′ ∪ B′',
    wrong: [
      ['A′ ∩ B′', 'Kept ∩ when taking the complement.', 'De Morgan’s law turns ∩ into ∪: outside A ∩ B means outside A or outside B.'],
      ['A ∪ B', 'Dropped the complement.', 'A ∪ B holds the elements of A ∩ B, which (A ∩ B)′ leaves out.'],
      ['A ∪ B′', 'Took the complement of B only.', 'The complement applies to both sets.'],
    ],
  },
  {
    expr: 'A − B',
    correct: 'A ∩ B′',
    wrong: [
      ['A′ ∩ B', 'Took the difference the wrong way round.', 'A′ ∩ B is B − A; A − B keeps the part of A outside B.'],
      ['A ∩ B', 'Kept the common part instead of removing it.', 'A − B removes from A every element of B.'],
      ['A ∪ B′', 'Used ∪ in place of ∩.', 'A ∪ B′ also holds elements outside both sets.'],
    ],
  },
  {
    expr: 'A ∪ (B ∩ C)',
    correct: '(A ∪ B) ∩ (A ∪ C)',
    wrong: [
      ['(A ∩ B) ∪ (A ∩ C)', 'Swapped ∪ and ∩ when distributing.', 'Union distributes over intersection: A ∪ (B ∩ C) = (A ∪ B) ∩ (A ∪ C).'],
      ['(A ∪ B) ∩ C', 'Joined A to B only.', 'A must be joined to both B and C before intersecting.'],
      ['A ∩ (B ∪ C)', 'Swapped every ∪ and ∩.', 'That is a different set: it holds only elements of A.'],
    ],
  },
  {
    expr: 'A ∩ (B ∪ C)',
    correct: '(A ∩ B) ∪ (A ∩ C)',
    wrong: [
      ['(A ∪ B) ∩ (A ∪ C)', 'Swapped ∪ and ∩ when distributing.', 'Intersection distributes over union: A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C).'],
      ['(A ∩ B) ∪ C', 'Intersected A with B only.', 'A must be intersected with both B and C.'],
      ['A ∪ (B ∩ C)', 'Swapped every ∪ and ∩.', 'That is a different set: it holds all of A.'],
    ],
  },
  {
    expr: 'A ∪ A′',
    correct: 'U',
    wrong: [
      ['∅', 'Mixed up A ∪ A′ with A ∩ A′.', 'Every element of U is either in A or in A′, so together they make U.'],
      ['A', 'Left out A′ altogether.', 'A′ adds every element of U outside A.'],
      ['A′', 'Left out A altogether.', 'A adds every element of U inside A.'],
    ],
  },
  {
    expr: 'A ∩ A′',
    correct: '∅',
    wrong: [
      ['U', 'Mixed up A ∩ A′ with A ∪ A′.', 'No element is both in A and outside A, so the intersection is empty.'],
      ['A', 'Left out A′ altogether.', 'An element of A is never in A′.'],
      ['A′', 'Left out A altogether.', 'An element of A′ is never in A.'],
    ],
  },
  {
    expr: '(A′)′',
    correct: 'A',
    wrong: [
      ['A′', 'Took the complement only once.', 'Taking the complement twice brings back A.'],
      ['U', 'Took the complement of a complement as everything.', 'The elements outside A′ are exactly those of A.'],
      ['∅', 'Took the complement of a complement as nothing.', 'The elements outside A′ are exactly those of A.'],
    ],
  },
  {
    expr: 'A ∪ ∅',
    correct: 'A',
    wrong: [
      ['∅', 'Treated ∪ like ∩.', 'Joining nothing to A leaves A; it is A ∩ ∅ that is empty.'],
      ['U', 'Took the empty set as everything.', 'The empty set adds no element.'],
      ['A′', 'Took a complement that is not there.', 'Joining the empty set changes nothing.'],
    ],
  },
  {
    expr: 'A ∩ U',
    correct: 'A',
    wrong: [
      ['U', 'Treated ∩ like ∪.', 'Every element of A is in U, so the common part is A itself; A ∪ U would be U.'],
      ['∅', 'Took A and U as having nothing in common.', 'A is a subset of U, so all of A is common to both.'],
      ['A′', 'Took a complement that is not there.', 'Intersecting with U keeps all of A.'],
    ],
  },
];

/** Truth of a set expression on one Venn region (whether the element is in A, B and C). */
export function inSetExpr(expr: string, region: { A: boolean; B: boolean; C: boolean }): boolean | null {
  const tokens = expr.replace(/\s+/g, '').match(/[ABCU∅()∪∩−′]/g);
  if (!tokens || tokens.join('') !== expr.replace(/\s+/g, '')) return null;
  let i = 0;
  let bad = false;
  const atom = (): boolean => {
    const t = tokens[i++];
    let v: boolean;
    if (t === '(') {
      v = binary();
      if (tokens[i++] !== ')') bad = true;
    } else if (t === 'A' || t === 'B' || t === 'C') v = region[t];
    else if (t === 'U') v = true;
    else if (t === '∅') v = false;
    else {
      bad = true;
      v = false;
    }
    while (tokens[i] === '′') {
      i++;
      v = !v;
    }
    return v;
  };
  const binary = (): boolean => {
    let v = atom();
    for (;;) {
      const t = tokens[i];
      if (t === '∪') {
        i++;
        const w = atom();
        v = v || w;
      } else if (t === '∩') {
        i++;
        const w = atom();
        v = v && w;
      } else if (t === '−') {
        i++;
        const w = atom();
        v = v && !w;
      } else return v;
    }
  };
  const v = binary();
  return bad || i !== tokens.length ? null : v;
}

const REGIONS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ A: (k & 1) === 1, B: (k & 2) === 2, C: (k & 4) === 4 }));

/** True when two set expressions hold on exactly the same Venn regions. */
export function sameSetExpr(x: string, y: string): boolean {
  return REGIONS.every((r) => {
    const a = inSetExpr(x, r);
    const b = inSetExpr(y, r);
    return a !== null && b !== null && a === b;
  });
}

export const setLawsTemplate: Template<McqQuestion> = {
  ...mcqMeta('set-laws', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const law = rng.pick(LAWS);
    const text = rng.pick([
      `${who} wants to write “${law.expr}” more simply in a revision note. Which set is always equal to it?`,
      `Which of these is equal to “${law.expr}” for every choice of the sets? ${who} needs it for a proof.`,
      `In a class test, ${who} must pick the set that always equals “${law.expr}”. Which is it?`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [SUBSETS_OF_U, COMPLEMENT, DIFFERENCE],
      hints: ['Shade the set in a Venn diagram, then shade each option and compare.', 'De Morgan’s laws: (A ∪ B)′ = A′ ∩ B′ and (A ∩ B)′ = A′ ∪ B′.'],
      working: [{ title: 'Law', text: `${law.expr} = ${law.correct}` }],
      explanation: `${law.expr} = ${law.correct} for every choice of the sets.`,
      correct: law.correct,
      errors: law.wrong.map(([value, mistake, why], k) => err(value, mistake, why, k === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const expr = /“([^”]+)”/.exec(q.prompt.text)?.[1];
    if (expr === undefined) return false;
    const hits = q.options.filter((o) => sameSetExpr(o.text, expr));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c4: how many subsets

const SET_SOURCES: { describe: string; make: (rng: Rng, n: number) => string[] }[] = [
  { describe: 'the vowels it lists', make: (_r, n) => ['a', 'e', 'i', 'o', 'u'].slice(0, n) },
  { describe: 'the numbers it lists', make: (r, n) => {
    const start = r.int(1, 20);
    return Array.from({ length: n }, (_, i) => String(start + 2 * i));
  } },
  { describe: 'the letters it lists', make: (_r, n) => ['p', 'q', 'r', 's', 't', 'v', 'w', 'y'].slice(0, n) },
];

/** A listed set A of n elements, as element strings. */
function listedSet(rng: Rng, n: number): string[] {
  const src = rng.pick(SET_SOURCES);
  const xs = src.make(rng, n);
  return xs.length === n ? xs : Array.from({ length: n }, (_, i) => String(i + 1));
}

const printed = (xs: string[]) => (xs.every((x) => /^\d+$/.test(x)) ? setText(xs.map(Number)) : setText(xs));

type SubsetAsk = 'subsets' | 'proper' | 'non-empty-proper' | 'power';

const PROPER = 'The empty set is a proper subset of A; only A itself is not.';

export const powerSetCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-set-count', 'c4', 'easy', 3),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.int(3, 7);
    const A = listedSet(rng, n);
    const ask = rng.pick<SubsetAsk>(['subsets', 'proper', 'non-empty-proper', 'power']);
    const all = twoTo(n);
    const question: Record<SubsetAsk, string> = {
      subsets: 'How many subsets does A have?',
      proper: 'How many proper subsets does A have?',
      'non-empty-proper': 'How many non-empty proper subsets does A have?',
      power: 'How many elements does the power set P(A) have?',
    };
    let correct: number;
    let errors: CommonError<string>[];
    let working: string;
    let explanation: string;
    if (ask === 'proper') {
      correct = all - 1;
      working = `2^${n} = ${count(all)}; leaving out A itself, ${count(all)} − 1 = ${count(correct)}`;
      explanation = `A has 2^${n} = ${count(all)} subsets; every one except A itself is proper, so ${count(correct)}.`;
      errors = [
        err(count(all), 'Counted A itself as a proper subset.', 'A proper subset must differ from A, so A is the one subset left out.', true),
        err(count(all - 2), 'Also left out the empty set.', 'The empty set is a proper subset of every non-empty set.'),
        err(count(2 * n - 1), `Used 2 × ${n} in place of 2^${n}.`, `A set of ${n} elements has 2^${n} subsets, not 2 × ${n}.`),
        err(count(n * n - 1), `Used ${n}² in place of 2^${n}.`, `Each element is either in a subset or not, giving 2 choices ${n} times.`),
      ];
    } else if (ask === 'non-empty-proper') {
      correct = all - 2;
      working = `2^${n} = ${count(all)}; leaving out A itself and the empty set, ${count(all)} − 2 = ${count(correct)}`;
      explanation = `A has 2^${n} = ${count(all)} subsets; leaving out A itself, which is not proper, and the empty set, which is not non-empty, gives ${count(correct)}.`;
      errors = [
        err(count(all - 1), 'Kept the empty set.', 'The empty set is proper but not non-empty, so it is left out too.', true),
        err(count(all), 'Counted every subset.', 'A itself is not proper and the empty set is not non-empty; both are left out.'),
        err(count(2 * n - 2), `Used 2 × ${n} in place of 2^${n}.`, `A set of ${n} elements has 2^${n} subsets, not 2 × ${n}.`),
        err(count(n * n - 2), `Used ${n}² in place of 2^${n}.`, `Each element is either in a subset or not, giving 2 choices ${n} times.`),
      ];
    } else {
      correct = all;
      working = `2^${n} = ${count(all)}`;
      explanation = `A has ${n} elements, so it has 2^${n} = ${count(all)} subsets${ask === 'power' ? ', which are the elements of P(A)' : ''}.`;
      errors = [
        err(count(2 * n), `Used 2 × ${n} in place of 2^${n}.`, `Each element is either in a subset or not: 2 choices for each of ${n} elements, so 2^${n}.`, true),
        err(count(n * n), `Used ${n}² in place of 2^${n}.`, `The count is 2 multiplied by itself ${n} times.`),
        err(count(all - 1), 'Left out the empty set.', 'The empty set is a subset of every set and is counted.'),
        err(count(n), ask === 'power' ? 'Counted the elements of A, not its subsets.' : 'Counted only the single-element subsets.', 'P(A) holds every subset of A, of every size.'),
      ];
    }
    const intro = rng.pick([`${who} writes down the set A below.`, `A worksheet given to ${who} defines a set A.`, `In a quiz, ${who} is shown a set A.`]);
    const isProper = ask === 'proper' || ask === 'non-empty-proper';
    return textMcq(rng, {
      prompt: rich(`${intro} A = ${printed(A)}. ${question[ask]}`),
      conventions: isProper ? ['The empty set and A itself are both subsets of A.', PROPER] : ['The empty set and A itself are both subsets of A.'],
      hints: ['Each element is either in a subset or not in it.', `So a set of n elements has 2^n subsets.`],
      working: [
        { title: 'Elements', text: `n(A) = ${n}` },
        { title: 'Subsets', text: working },
      ],
      explanation,
      correct: count(correct),
      errors,
    });
  }),
  verify(q) {
    const A = setsIn(q.prompt.text).get('A');
    if (!A) return false;
    const t = q.prompt.text;
    // Proper: every subset but A itself. Non-empty proper: the empty set goes as well.
    let expected = 0;
    for (let mask = 0; mask < 1 << A.length; mask++) {
      const size = A.filter((_, i) => (mask & (1 << i)) !== 0).length;
      const keep = /non-empty proper subsets/.test(t) ? size > 0 && size < A.length : /proper subsets/.test(t) ? size < A.length : true;
      if (keep) expected += 1;
    }
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c4: subsets with a condition

type Condition = 'with-x' | 'without-x' | 'with-x-and-y' | 'non-empty-proper';

/** Subsets of `A` (by bitmask) that meet the condition printed in the prompt. */
function countSubsets(A: string[], keep: (has: (e: string) => boolean, size: number) => boolean): number {
  let c = 0;
  for (let mask = 0; mask < 1 << A.length; mask++) {
    const members = A.filter((_, i) => (mask & (1 << i)) !== 0);
    if (keep((e) => members.includes(e), members.length)) c += 1;
  }
  return c;
}

export const subsetsWithElementTemplate: Template<McqQuestion> = {
  ...mcqMeta('subsets-with-condition', 'c4', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.int(4, 7);
    const A = listedSet(rng, n);
    const [x, y] = sample(rng, A, 2) as [string, string];
    const cond = rng.pick<Condition>(['with-x', 'without-x', 'with-x-and-y', 'non-empty-proper']);
    const all = twoTo(n);
    let ask: string;
    let correct: number;
    let errors: CommonError<string>[];
    let reason: string;
    switch (cond) {
      case 'with-x':
        ask = `How many subsets of A contain the element ${x}?`;
        correct = twoTo(n - 1);
        reason = `Put ${x} in, then each of the other ${n - 1} elements is in or out: 2^${n - 1}.`;
        errors = [
          err(count(all), `Counted every subset, with or without ${x}.`, `Only the subsets holding ${x} count, which is half of them.`, true),
          err(count(twoTo(n - 1) - 1), 'Took 1 away for the empty set.', `Every subset counted here holds ${x}, so the empty set is not among them and nothing comes off.`),
          err(count(2 * (n - 1)), `Used 2 × ${n - 1} in place of 2^${n - 1}.`, `The other ${n - 1} elements give 2 choices each, multiplied together.`),
        ];
        break;
      case 'without-x':
        ask = `How many subsets of A do not contain the element ${x}?`;
        correct = twoTo(n - 1);
        reason = `Leave ${x} out; the subsets are those of the other ${n - 1} elements: 2^${n - 1}.`;
        errors = [
          err(count(all - 1), `Took away only the one subset {${x}}.`, `Every subset that holds ${x} must go, and there are 2^${n - 1} of them.`, true),
          err(count(twoTo(n - 1) - 1), 'Left out the empty set.', `The empty set does not contain ${x}, so it is counted.`),
          err(count(2 * (n - 1)), `Used 2 × ${n - 1} in place of 2^${n - 1}.`, `The other ${n - 1} elements give 2 choices each, multiplied together.`),
        ];
        break;
      case 'with-x-and-y':
        ask = `How many subsets of A contain both ${x} and ${y}?`;
        correct = twoTo(n - 2);
        reason = `Put ${x} and ${y} in; each of the other ${n - 2} elements is in or out: 2^${n - 2}.`;
        errors = [
          err(count(twoTo(n - 1)), 'Fixed only one of the two elements.', `Both ${x} and ${y} are fixed, leaving ${n - 2} free elements.`, true),
          err(count(all), 'Counted every subset.', `Only subsets holding both ${x} and ${y} count.`),
          err(count(2 * (n - 2)), `Used 2 × ${n - 2} in place of 2^${n - 2}.`, `The free elements give 2 choices each, multiplied together.`),
          err(count(twoTo(n - 2) - 1), 'Took 1 away for the empty set.', `Every subset counted here holds ${x} and ${y}, so the empty set is not among them and nothing comes off.`),
        ];
        break;
      case 'non-empty-proper':
        ask = 'How many subsets of A are neither empty nor equal to A?';
        correct = all - 2;
        reason = `Of the 2^${n} subsets, take away ∅ and A itself.`;
        errors = [
          err(count(all - 1), 'Took away only one of the two sets.', 'Both the empty set and A itself are left out.', true),
          err(count(all), 'Took nothing away.', 'The question leaves out the empty set and A.'),
          err(count(2 * n - 2), `Used 2 × ${n} in place of 2^${n}.`, `A set of ${n} elements has 2^${n} subsets.`),
        ];
        break;
    }
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is working with the set`, `A revision question gives ${who} the set`, `${who} is set a problem on`])} A = ${printed(A)}. ${ask}`),
      conventions: ['The empty set and A itself are both subsets of A.'],
      hints: ['Fix what the question fixes, then count the free choices.', 'Each free element is either in the subset or out of it.'],
      working: [
        { title: 'Free elements', text: reason },
        { title: 'Count', text: count(correct) },
      ],
      explanation: `${reason} That gives ${count(correct)}.`,
      correct: count(correct),
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const A = setsIn(t).get('A');
    if (!A) return false;
    let expected: number;
    let m: RegExpExecArray | null;
    if ((m = /contain both (\S+) and (\S+)\?/.exec(t))) {
      const [x, y] = [m[1] ?? '', m[2] ?? ''];
      expected = countSubsets(A, (has) => has(x) && has(y));
    } else if ((m = /do not contain the element (\S+)\?/.exec(t))) {
      const x = m[1] ?? '';
      expected = countSubsets(A, (has) => !has(x));
    } else if ((m = /contain the element (\S+)\?/.exec(t))) {
      const x = m[1] ?? '';
      expected = countSubsets(A, (has) => has(x));
    } else if (/neither empty nor equal to A/.test(t)) {
      expected = countSubsets(A, (_has, size) => size > 0 && size < A.length);
    } else return false;
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c4: subsets by size

type SizeAsk = 'at-most-2' | 'at-least-2' | 'exactly-2';

export const subsetsBySizeTemplate: Template<McqQuestion> = {
  ...mcqMeta('subsets-by-size', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const n = rng.int(5, 8);
    const A = listedSet(rng, n);
    const ask = rng.pick<SizeAsk>(['at-most-2', 'at-least-2', 'exactly-2']);
    const all = twoTo(n);
    const pairs = choose(n, 2);
    let text: string;
    let correct: number;
    let steps: string;
    let errors: CommonError<string>[];
    switch (ask) {
      case 'at-most-2':
        text = 'How many subsets of A have at most two elements?';
        correct = 1 + n + pairs;
        steps = `No element: 1 (the empty set). One element: ${n}. Two elements: ${n} × ${n - 1} ÷ 2 = ${pairs}. Total 1 + ${n} + ${pairs} = ${correct}.`;
        errors = [
          err(count(n + pairs), 'Left out the empty set.', 'The empty set has no elements, which is at most two.', true),
          err(count(pairs), 'Counted only the subsets of exactly two elements.', '“At most two” also takes subsets of none and of one element.'),
          err(count(1 + n + n * (n - 1)), 'Counted each two-element subset twice, once in each order.', `{x, y} and {y, x} are the same subset, so divide ${n} × ${n - 1} by 2.`),
        ];
        break;
      case 'at-least-2':
        text = 'How many subsets of A have at least two elements?';
        correct = all - 1 - n;
        steps = `All subsets: 2^${n} = ${all}. Take away the empty set (1) and the ${n} single-element subsets: ${all} − 1 − ${n} = ${correct}.`;
        errors = [
          err(count(all - n), 'Took away the single-element subsets but kept the empty set.', 'The empty set has fewer than two elements, so it goes too.', true),
          err(count(all - 1), 'Took away only the empty set.', 'The single-element subsets also have fewer than two elements.'),
          err(count(all - 2), 'Took away the empty set and A itself.', 'A has more than two elements, so it stays; the single-element subsets go.'),
        ];
        break;
      case 'exactly-2':
        text = 'How many subsets of A have exactly two elements?';
        correct = pairs;
        steps = `Choose 2 of the ${n} elements: ${n} × ${n - 1} ÷ 2 = ${pairs}.`;
        errors = [
          err(count(n * (n - 1)), 'Counted each pair twice, once in each order.', `{x, y} and {y, x} are the same subset, so divide ${n} × ${n - 1} by 2.`, true),
          err(count(n * n), 'Counted ordered pairs, including an element paired with itself.', 'A subset of two elements holds two different elements, in no order.'),
          err(count(2 * n), `Used 2 × ${n}.`, `Each pair is a choice of 2 of the ${n} elements.`),
        ];
        break;
    }
    return textMcq(rng, {
      prompt: rich(`${rng.pick([`${who} is given`, `In a class test, ${who} is given`, `In a practice set, ${who} is given`])} the set A = ${printed(A)}. ${text}`),
      conventions: ['The empty set and A itself are both subsets of A.', 'A subset is unchanged by the order in which its elements are written.'],
      hints: ['Count the subsets of each size separately.', 'The number of two-element subsets of an n-element set is n × (n − 1) ÷ 2.'],
      working: [
        { title: 'Elements', text: `n(A) = ${n}` },
        { title: 'Count by size', text: steps },
      ],
      explanation: steps,
      correct: count(correct),
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const A = setsIn(t).get('A');
    if (!A) return false;
    const keep = /at most two/.test(t)
      ? (s: number) => s <= 2
      : /at least two/.test(t)
        ? (s: number) => s >= 2
        : /exactly two/.test(t)
          ? (s: number) => s === 2
          : null;
    if (keep === null) return false;
    const expected = countSubsets(A, (_has, size) => keep(size));
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};
