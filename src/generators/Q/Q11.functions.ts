/**
 * Q11 function templates: what makes a relation a function, domain and range (c7), one-one and
 * onto functions and how many there are (c7), and composition and inverse (c8). Each verify reads
 * the sets, pairs or formulas back from the prompt and checks by listing (every function between
 * two small sets), by trying points, or by putting the answer back into the formula.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  COMPOSE,
  COUNT,
  INVERSE,
  answerText,
  count,
  err,
  evalExpr,
  linear,
  mcqMeta,
  numericMcq,
  pairsIn,
  parseSet,
  person,
  poly,
  readNumber,
  relationIn,
  relationText,
  sameSet,
  sample,
  setText,
  setsIn,
  textMcq,
  withRetries,
  type Elem,
  type McqBody,
} from './Q11.shared';

const NUMS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const LETTERS: readonly string[] = ['a', 'b', 'c', 'd', 'p', 'q', 'r', 's', 'x', 'y', 'z'];

const intro = (rng: Rng, who: string) => rng.pick([`${who} is given`, `In a class test, ${who} is given`, `In a practice set, ${who} is given`, `A worksheet for ${who} gives`]);

/** True when the pairs make a function from A to B: every element of A has exactly one image, in B. */
function isFunction(A: readonly string[], B: readonly string[], R: readonly [string, string][]): boolean {
  return A.every((a) => R.filter(([x]) => x === a).length === 1) && R.every(([x, y]) => A.includes(x) && B.includes(y));
}

// ---------------------------------------------------------------- c7: which relation is a function

export const whichFunctionTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-is-function', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const A = sample(rng, NUMS, rng.int(3, 4)).sort((x, y) => x - y);
    const B = sample(rng, LETTERS, rng.int(3, 4));
    const f = A.map((a) => [a, rng.pick(B)] as [Elem, Elem]);
    const [a0, a1] = sample(rng, A, 2) as [number, number];
    const other = rng.pick(B.filter((b) => b !== f.find(([x]) => x === a0)?.[1]));
    const outside = rng.pick(LETTERS.filter((l) => !B.includes(l)));
    const twoImages: [Elem, Elem][] = [...f, [a0, other]];
    const missing = f.filter(([x]) => x !== a1);
    const reversed = f.map(([x, y]) => [y, x] as [Elem, Elem]);
    const stray = f.map(([x, y]) => (x === a1 ? [x, outside] : [x, y]) as [Elem, Elem]);
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} A = ${setText(A)} and B = ${setText(B)}. Which of these relations is a function from A to B?`),
      conventions: ['A function from A to B gives every element of A exactly one image in B.'],
      hints: ['Check that each element of A appears exactly once as a first entry.', 'Check that every second entry is in B.'],
      working: [{ title: 'Each element of A once', text: `${relationText(f)}: ${A.map((a) => `${a} → ${f.find(([x]) => x === a)?.[1]}`).join(', ')}.` }],
      explanation: `In ${relationText(f)} every element of A has exactly one image, and every image is in B.`,
      correct: relationText(f),
      errors: [
        err(relationText(twoImages), `Allowed ${a0} two images.`, `${a0} is paired with two elements of B, so this is not a function.`, true),
        err(relationText(missing), `Missed that ${a1} has no image.`, 'Every element of A must have an image.'),
        err(relationText(reversed), 'Took the pairs from B to A.', 'The first entries must come from A.'),
        err(relationText(stray), `Missed that ${outside} is not in B.`, 'Every image must be an element of B.'),
      ],
    });
  }),
  verify(q) {
    const s = setsIn(q.prompt.text);
    const A = s.get('A');
    const B = s.get('B');
    if (!A || !B) return false;
    const hits = q.options.filter((o) => isFunction(A, B, pairsIn(o.text)));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c7: domain and range of a relation

export const domainRangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('domain-range', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const A = sample(rng, NUMS, 5).sort((x, y) => x - y);
    const B = sample(rng, LETTERS, 5);
    const firsts = sample(rng, A, rng.int(2, 4));
    const pairs = firsts.flatMap((a) => sample(rng, B, rng.int(1, 2)).map((b) => [a, b] as [Elem, Elem]));
    if (pairs.length < 3 || pairs.length > 6) return null;
    const domain = [...new Set(pairs.map(([x]) => x))];
    const rangeSet = [...new Set(pairs.map(([, y]) => y))];
    if (rangeSet.length === B.length || rangeSet.length < 2) return null;
    const askRange = rng.bool();
    const [correct, swapped, whole, wholeName] = askRange ? [rangeSet, domain, B, 'B'] : [domain, rangeSet, A, 'A'];
    const word = askRange ? 'range' : 'domain';
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} A = ${setText(A)}, B = ${setText(B)} and the relation R = ${relationText(pairs)} from A to B. What is the ${word} of R?`),
      conventions: ['The domain of a relation is the set of first entries of its pairs; the range is the set of second entries.'],
      hints: [askRange ? 'Collect the second entry of every pair.' : 'Collect the first entry of every pair.', 'List each element once.'],
      working: [
        { title: 'Domain', text: `First entries: ${setText(domain)}` },
        { title: 'Range', text: `Second entries: ${setText(rangeSet)}` },
      ],
      explanation: `The ${word} of R is ${setText(correct)}.`,
      correct: setText(correct),
      errors: [
        err(setText(swapped), 'Swapped the domain and the range.', `The ${word} is the set of ${askRange ? 'second' : 'first'} entries.`, true),
        err(setText(whole), `Gave the whole of ${wholeName}.`, `Only the elements of ${wholeName} that appear in a pair of R count.`),
        err(setText([...domain, ...rangeSet]), 'Listed every entry of every pair.', `The ${word} takes only the ${askRange ? 'second' : 'first'} entries.`),
      ],
    });
  }),
  verify(q) {
    const R = relationIn(q.prompt.text);
    if (!R) return false;
    const range = /range of R\?/.test(q.prompt.text);
    const expected = [...new Set(R.map((p) => (range ? p[1] : p[0])))];
    const hits = q.options.filter((o) => {
      const s = parseSet(o.text);
      return s !== null && sameSet(s, expected);
    });
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- counting functions by listing

/** Every function from a set of m elements to a set of n elements, as arrays of image indices. */
function* allFunctions(m: number, n: number): Generator<number[]> {
  const f = new Array<number>(m).fill(0);
  for (;;) {
    yield [...f];
    let i = 0;
    while (i < m && f[i] === n - 1) {
      f[i] = 0;
      i++;
    }
    if (i === m) return;
    f[i] = (f[i] ?? 0) + 1;
  }
}

function countFunctions(m: number, n: number, keep: (f: number[]) => boolean): number {
  let c = 0;
  for (const f of allFunctions(m, n)) if (keep(f)) c += 1;
  return c;
}

const oneOne = (f: number[]) => new Set(f).size === f.length;
const onto = (n: number) => (f: number[]) => new Set(f).size === n;

// ---------------------------------------------------------------- c7: how many functions

export const functionCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('function-count', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const m = rng.int(2, 4);
    const n = rng.int(2, 4);
    if (m === n) return null;
    const A = sample(rng, NUMS, m);
    const B = sample(rng, LETTERS, n);
    const correct = n ** m;
    const steps = `Each of the ${m} elements of A has ${n} choices of image: ${Array(m).fill(n).join(' × ')} = ${n}^${m} = ${correct}`;
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} A = ${setText(A)} and B = ${setText(B)}. How many different functions are there from A to B?`),
      conventions: ['A function from A to B gives every element of A exactly one image in B.'],
      hints: ['Choose an image for each element of A in turn.', 'The choices multiply.'],
      working: [{ title: 'Count', text: steps }],
      explanation: `${steps}.`,
      correct: count(correct),
      errors: [
        err(count(m ** n), `Raised ${m} to the power ${n} instead of ${n} to the power ${m}.`, `Each element of A picks one of ${n} images, so the count is n(B)^n(A).`, true),
        err(count(m * n), 'Multiplied the sizes of the sets.', 'That is the number of pairs in A × B, not the number of functions.'),
        err(count(2 ** (m * n)), 'Counted the relations from A to B.', 'A function is a special relation: each element of A has exactly one image.'),
        err(count(m + n), 'Added the sizes of the sets.', 'The choices for the elements of A multiply.'),
      ],
    });
  }),
  verify(q) {
    const s = setsIn(q.prompt.text);
    const A = s.get('A');
    const B = s.get('B');
    if (!A || !B) return false;
    const expected = countFunctions(A.length, B.length, () => true);
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c7: one-one, onto, both or neither

interface Kind {
  injective: boolean;
  surjective: boolean;
}

const KIND_TEXT = (k: Kind) =>
  k.injective && k.surjective
    ? 'One-one and onto (a bijection)'
    : k.injective
      ? 'One-one but not onto'
      : k.surjective
        ? 'Onto but not one-one'
        : 'Neither one-one nor onto';

export const oneOneOntoTemplate: Template<McqQuestion> = {
  ...mcqMeta('one-one-onto', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const target: Kind = { injective: rng.bool(), surjective: rng.bool() };
    const m = rng.int(3, 4);
    const n = target.injective && target.surjective ? m : target.injective ? m + 1 : target.surjective ? m - 1 : m;
    const A = sample(rng, NUMS, m).sort((x, y) => x - y);
    const B = sample(rng, LETTERS, n);
    let images: string[] | null = null;
    for (let tries = 0; tries < 40 && images === null; tries++) {
      const f = A.map(() => rng.pick(B));
      const inj = new Set(f).size === f.length;
      const sur = new Set(f).size === B.length;
      if (inj === target.injective && sur === target.surjective) images = f;
    }
    if (images === null) return null;
    const f = A.map((a, i) => [a, images[i] as string] as [Elem, Elem]);
    const used = new Set(images);
    const unused = B.filter((b) => !used.has(b));
    const clash = A.filter((_, i) => images.indexOf(images[i] as string) !== i);
    const shared = clash.length > 0 ? images[A.indexOf(clash[0] as number)] : undefined;
    const sharers = A.filter((_, i) => images[i] === shared);
    const whyInj = target.injective ? 'No two elements of A share an image, so f is one-one.' : `${sharers[0]} and ${sharers[1]} both go to ${shared}, so f is not one-one.`;
    const whySur = target.surjective ? 'Every element of B is an image, so f is onto.' : `${unused[0]} is not the image of any element, so f is not onto.`;
    const key: Kind = target.injective === target.surjective ? { injective: !target.injective, surjective: target.surjective } : { injective: target.surjective, surjective: target.injective };
    const all: Kind[] = [
      { injective: true, surjective: true },
      { injective: true, surjective: false },
      { injective: false, surjective: true },
      { injective: false, surjective: false },
    ];
    const errors = all
      .filter((k) => KIND_TEXT(k) !== KIND_TEXT(target))
      .map((k) => {
        const isKey = KIND_TEXT(k) === KIND_TEXT(key);
        const mistake =
          k.injective !== target.injective && k.surjective !== target.surjective
            ? target.injective === target.surjective
              ? target.injective
                ? 'Judged f neither one-one nor onto, although it is both.'
                : 'Judged f both one-one and onto, although it is neither.'
              : 'Confused one-one with onto.'
            : k.injective !== target.injective
              ? target.injective
                ? 'Judged f not one-one although no two elements share an image.'
                : 'Judged f one-one although two elements share an image.'
              : target.surjective
                ? 'Judged f not onto although every element of B is an image.'
                : 'Judged f onto although some element of B is not an image.';
        return err(KIND_TEXT(k), mistake, `${whyInj} ${whySur}`, isKey ? true : undefined);
      });
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} A = ${setText(A)}, B = ${setText(B)} and the function f = ${relationText(f)} from A to B. Which description of f is right?`),
      conventions: ['One-one: different elements of A have different images. Onto: every element of B is the image of some element of A.'],
      hints: ['One-one: look for two elements of A with the same image.', 'Onto: look for an element of B that is nobody’s image.'],
      working: [
        { title: 'One-one?', text: whyInj },
        { title: 'Onto?', text: whySur },
      ],
      explanation: `${whyInj} ${whySur}`,
      correct: KIND_TEXT(target),
      errors,
    });
  }),
  verify(q) {
    const s = setsIn(q.prompt.text);
    const A = s.get('A');
    const B = s.get('B');
    const f = relationIn(q.prompt.text, 'f');
    if (!A || !B || !f || !isFunction(A, B, f)) return false;
    const images = A.map((a) => f.find(([x]) => x === a)?.[1] ?? '');
    const injective = images.every((y, i) => images.indexOf(y) === i);
    const surjective = B.every((b) => images.includes(b));
    return answerText(q) === KIND_TEXT({ injective, surjective });
  },
};

// ---------------------------------------------------------------- c7: counting one-one, onto and bijective functions

type SpecialAsk = 'one-one' | 'onto-two' | 'bijection';

const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

export const specialFunctionCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('one-one-onto-count', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const ask = rng.pick<SpecialAsk>(['one-one', 'onto-two', 'bijection']);
    let m: number;
    let n: number;
    let text: string;
    let correct: number;
    let steps: string;
    let errors: CommonError<string>[];
    switch (ask) {
      case 'one-one': {
        m = rng.int(2, 3);
        n = rng.int(m + 1, 5);
        text = 'How many one-one functions are there from A to B?';
        const terms = Array.from({ length: m }, (_, i) => n - i);
        correct = terms.reduce((p, x) => p * x, 1);
        steps = `The first element of A has ${n} choices, the next ${n - 1}${m === 3 ? `, the next ${n - 2}` : ''}: ${terms.join(' × ')} = ${correct}`;
        errors = [
          err(count(n ** m), 'Counted every function, not only the one-one ones.', 'Once an image is used it cannot be used again, so the choices fall by one each time.', true),
          err(count(correct / factorial(m)), 'Counted only which images are used, not which element goes where.', `Each choice of ${m} images can be matched to A in ${factorial(m)} ways.`),
          err(count(m ** n), `Raised ${m} to the power ${n}.`, 'Choose an image for each element of A in turn.'),
          err(count(factorial(n)), `Used ${n}!, as if every element of B were used.`, `Only ${m} images are chosen, one for each element of A.`),
        ];
        break;
      }
      case 'onto-two':
        m = rng.int(3, 5);
        n = 2;
        text = 'How many onto functions are there from A to B?';
        correct = 2 ** m - 2;
        steps = `All functions: 2^${m} = ${2 ** m}. Two of them send every element to the same image and miss the other element of B: ${2 ** m} − 2 = ${correct}`;
        errors = [
          err(count(2 ** m), 'Kept the two functions that send everything to one image.', 'Those functions miss an element of B, so they are not onto.', true),
          err(count(2 ** m - 1), 'Took away only one of the two such functions.', 'There is one for each element of B, so two go.'),
          err(count(2 * m), `Used 2 × ${m} in place of 2^${m}.`, `Each of the ${m} elements has 2 choices, multiplied together.`),
        ];
        break;
      case 'bijection':
        m = rng.int(3, 5);
        n = m;
        text = 'How many one-one and onto functions are there from A to B?';
        correct = factorial(m);
        steps = `The images can be matched in ${Array.from({ length: m }, (_, i) => m - i).join(' × ')} = ${m}! = ${correct} ways`;
        errors = [
          err(count(m ** m), 'Counted every function, not only the bijections.', 'Each image may be used only once.', true),
          err(count(m * m), 'Multiplied the sizes of the sets.', 'That is the number of pairs in A × B.'),
          err(count(2 ** m), `Used 2^${m} in place of ${m}!.`, `The choices are ${m}, then ${m - 1}, and so on down to 1, multiplied together.`),
        ];
        break;
    }
    const A = sample(rng, NUMS, m);
    const B = sample(rng, LETTERS, n);
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} A = ${setText(A)} and B = ${setText(B)}. ${text}`),
      conventions: ['One-one: different elements of A have different images. Onto: every element of B is the image of some element of A.'],
      hints: ['Choose an image for each element of A in turn.', ask === 'onto-two' ? 'Count all the functions, then take away those that miss an element of B.' : 'An image once used cannot be used again.'],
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
    const t = q.prompt.text;
    const m = A.length;
    const n = B.length;
    const keep = /one-one and onto/.test(t) ? (f: number[]) => oneOne(f) && onto(n)(f) : /one-one functions/.test(t) ? oneOne : /onto functions/.test(t) ? onto(n) : null;
    if (keep === null) return false;
    const expected = countFunctions(m, n, keep);
    return readNumber(answerText(q)) === expected && q.options.filter((o) => readNumber(o.text) === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c7: domain of a real function

type RealForm = 'reciprocal' | 'two-factors' | 'difference-of-squares' | 'root' | 'root-reversed' | 'root-range';

/** A described set of real numbers: 'all real x except 3 and −2', 'all real x with x ≥ 4', ... */
function holdsDescribed(desc: string, v: number): boolean | null {
  const num = (s: string) => Number(s.replace('−', '-'));
  let m = /^All real (?:x|values)$/.exec(desc);
  if (m) return true;
  m = /^All real x except (−?\d+)(?: and (−?\d+))?$/.exec(desc);
  if (m) return v !== num(m[1] ?? '') && (m[2] === undefined || v !== num(m[2]));
  m = /^All real [xy] with [xy] (≥|>|≤|<) (−?\d+)$/.exec(desc);
  if (m) {
    const b = num(m[2] ?? '');
    return m[1] === '≥' ? v >= b : m[1] === '>' ? v > b : m[1] === '≤' ? v <= b : v < b;
  }
  return null;
}

const minus = (n: number) => (n < 0 ? `−${-n}` : String(n));

export const realDomainTemplate: Template<McqQuestion> = {
  ...mcqMeta('real-domain', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const form = rng.pick<RealForm>(['reciprocal', 'two-factors', 'difference-of-squares', 'root', 'root-reversed', 'root-range']);
    const p = rng.int(2, 9);
    const q = rng.int(1, 9);
    if (p === q) return null;
    let fx: string;
    let word = 'domain';
    let correct: string;
    let reason: string;
    let errors: CommonError<string>[];
    switch (form) {
      case 'reciprocal':
        fx = `1/(x − ${p})`;
        correct = `All real x except ${p}`;
        reason = `The formula fails only where x − ${p} = 0, that is at x = ${p}.`;
        errors = [
          err(`All real x except ${minus(-p)}`, 'Changed the sign of the number left out.', `x − ${p} is zero at x = ${p}, not at x = −${p}.`, true),
          err('All real x', 'Did not leave out the point where the bottom is zero.', 'Division by zero is not defined.'),
          err('All real x except 0', 'Left out x = 0, where the function is defined.', `At x = 0 the bottom is −${p}, which is not zero.`),
        ];
        break;
      case 'two-factors':
        fx = `1/((x − ${p})(x + ${q}))`;
        correct = `All real x except ${p} and −${q}`;
        reason = `The bottom is zero at x = ${p} and at x = −${q}.`;
        errors = [
          err(`All real x except ${p}`, `Missed x = −${q}, where x + ${q} = 0.`, 'Either bracket being zero makes the bottom zero.', true),
          err(`All real x except −${p} and ${q}`, 'Changed the signs of both numbers left out.', `x − ${p} = 0 at x = ${p}; x + ${q} = 0 at x = −${q}.`),
          err('All real x', 'Did not leave out the points where the bottom is zero.', 'Division by zero is not defined.'),
        ];
        break;
      case 'difference-of-squares':
        fx = `1/(x² − ${p * p})`;
        correct = `All real x except ${p} and −${p}`;
        reason = `x² − ${p * p} = 0 when x² = ${p * p}, that is at x = ${p} and x = −${p}.`;
        errors = [
          err(`All real x except ${p}`, `Missed x = −${p}, whose square is also ${p * p}.`, 'A positive number has two square roots.', true),
          err(`All real x except ${p * p}`, `Left out x = ${p * p} instead of the square roots of ${p * p}.`, `At x = ${p * p} the bottom is ${p ** 4 - p * p}, not zero.`),
          err('All real x', 'Did not leave out the points where the bottom is zero.', 'Division by zero is not defined.'),
        ];
        break;
      case 'root':
        fx = `√(x − ${p})`;
        correct = `All real x with x ≥ ${p}`;
        reason = `A square root needs x − ${p} ≥ 0, that is x ≥ ${p}.`;
        errors = [
          err('All real x with x ≥ 0', 'Gave the range in place of the domain.', `The values of √(x − ${p}) are 0 or more; the x allowed are those with x − ${p} ≥ 0.`, true),
          err(`All real x with x > ${p}`, `Left out x = ${p}.`, `At x = ${p} the root is √0 = 0, which is defined.`),
          err(`All real x with x ≥ −${p}`, `Changed the sign of ${p}.`, `x − ${p} ≥ 0 gives x ≥ ${p}.`),
        ];
        break;
      case 'root-reversed':
        fx = `√(${p} − x)`;
        correct = `All real x with x ≤ ${p}`;
        reason = `A square root needs ${p} − x ≥ 0, that is x ≤ ${p}.`;
        errors = [
          err(`All real x with x ≥ ${p}`, 'Turned the inequality the wrong way.', `${p} − x ≥ 0 means x is at most ${p}.`, true),
          err(`All real x with x < ${p}`, `Left out x = ${p}.`, `At x = ${p} the root is √0 = 0, which is defined.`),
          err('All real x with x ≥ 0', 'Gave the range in place of the domain.', `The values of the root are 0 or more; the x allowed are those with x ≤ ${p}.`),
        ];
        break;
      case 'root-range':
        word = 'range';
        fx = `√(x − ${p}) + ${q}`;
        correct = `All real y with y ≥ ${q}`;
        reason = `√(x − ${p}) takes every value from 0 upwards, so f(x) takes every value from ${q} upwards.`;
        errors = [
          err(`All real y with y ≥ ${p}`, 'Gave the domain in place of the range.', `x ≥ ${p} is where f is defined; the values of f start at ${q}.`, true),
          err('All real y with y ≥ 0', `Left out the + ${q}.`, `Every value of the root is raised by ${q}.`),
          err(`All real y with y > ${q}`, `Left out the value ${q}.`, `f(${p}) = √0 + ${q} = ${q}.`),
        ];
        break;
    }
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} the real function f(x) = ${fx}. What is its ${word}?`),
      conventions: [
        'The domain of a real function is the set of real x for which the formula gives a real value; the range is the set of values it takes.',
        '√ means the non-negative square root.',
      ],
      hints: ['Division by zero is not allowed.', 'The square root of a negative number is not real.'],
      working: [{ title: word === 'range' ? 'Values' : 'Where the formula works', text: reason }],
      explanation: `${reason} So the ${word} is: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const fx = /f\(x\) = (.+)\. What is its (domain|range)\?/.exec(t);
    if (!fx) return false;
    const formula = (fx[1] ?? '').replace(/√\(([^()]*)\)/g, (_m, inner: string) => `S(${inner})`);
    const at = (x: number): number => {
      // Square roots are taken by hand: S(u) is √u, NaN below zero.
      const withRoots = formula.replace(/S\(([^()]*)\)/g, (_m, inner: string) => {
        const u = evalExpr(inner, x);
        return u < -1e-12 ? 'NaN' : String(Math.sqrt(Math.max(0, u)));
      });
      if (withRoots.includes('NaN')) return NaN;
      const v = evalExpr(withRoots, x);
      return Number.isFinite(v) ? v : NaN;
    };
    const xs = Array.from({ length: 4001 }, (_, i) => -100 + i * 0.05).map((x) => Math.round(x * 100) / 100);
    const ok = (desc: string) => {
      if (fx[2] === 'domain') return xs.every((x) => holdsDescribed(desc, x) === Number.isFinite(at(x)));
      // Range: the least value taken over the grid, and that every larger value up to the grid's top is reached.
      const values = xs.map(at).filter(Number.isFinite);
      const least = Math.min(...values);
      return [least - 1, least - 0.01, least, least + 0.5, least + 3].every((y) => holdsDescribed(desc, y) === y >= least - 1e-9);
    };
    const hits = q.options.filter((o) => ok(o.text));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c8: composition, one value

interface Lin {
  a: number;
  b: number;
}

const lin = (f: Lin) => (x: number) => f.a * x + f.b;

/** The rules printed as 'f(x) = …' and 'g(x) = …', as functions of x. */
function rulesIn(text: string): { f: (x: number) => number; g: (x: number) => number; fs: string; gs: string } | null {
  const fs = /f\(x\) = ([^,.;]+?)(?:,| and |\.)/.exec(text)?.[1];
  const gs = /g\(x\) = ([^,.;]+?)(?:,| and |\.)/.exec(text)?.[1];
  if (fs === undefined || gs === undefined) return null;
  return { f: (x) => evalExpr(fs, x), g: (x) => evalExpr(gs, x), fs, gs };
}

export const compositionValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('composition-value', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const F: Lin = { a: rng.int(2, 6), b: rng.int(1, 9) };
    const square = rng.bool();
    const G: Lin = { a: rng.int(2, 5), b: rng.int(1, 9) };
    const gs = square ? `x² + ${G.b}` : linear(G.a, G.b);
    const g = (x: number) => (square ? x * x + G.b : G.a * x + G.b);
    const f = lin(F);
    const k = rng.int(1, 5);
    const fog = rng.bool();
    const name = fog ? '(f∘g)' : '(g∘f)';
    const answer = fog ? f(g(k)) : g(f(k));
    const wrongOrder = fog ? g(f(k)) : f(g(k));
    const inner = fog ? g(k) : f(k);
    const steps = fog ? `g(${k}) = ${g(k)}; f(${g(k)}) = ${answer}` : `f(${k}) = ${f(k)}; g(${f(k)}) = ${answer}`;
    return numericMcq(rng, {
      prompt: rich(`${intro(rng, who)} f(x) = ${linear(F.a, F.b)} and g(x) = ${gs}. What is ${name}(${k})?`),
      conventions: [COMPOSE, '(g∘f)(x) means g(f(x)).'],
      hints: [`Work out the inner function at ${k} first.`, 'Then put that value into the outer function.'],
      working: [{ title: 'Inside out', text: steps }],
      explanation: `${name}(${k}) = ${fog ? `f(g(${k}))` : `g(f(${k}))`}: ${steps}.`,
      answer,
      errors: [
        err(wrongOrder, 'Applied the functions in the wrong order.', `${name}(x) applies ${fog ? 'g' : 'f'} first, then ${fog ? 'f' : 'g'}.`, true),
        err(f(k) * g(k), `Multiplied f(${k}) by g(${k}).`, 'Composition puts one function inside the other; it does not multiply them.'),
        err(f(k) + g(k), `Added f(${k}) and g(${k}).`, 'Composition puts one function inside the other.'),
        err(inner, 'Worked out only the inner function.', 'Its value must then be put into the outer function.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const r = rulesIn(q.prompt.text);
    const m = /What is \((f|g)∘(f|g)\)\((\d+)\)\?/.exec(q.prompt.text);
    if (!r || !m) return false;
    const k = Number(m[3]);
    const outer = m[1] === 'f' ? r.f : r.g;
    const inner = m[2] === 'f' ? r.f : r.g;
    return readNumber(answerText(q)) === outer(inner(k));
  },
};

// ---------------------------------------------------------------- c8: composition as a formula

export const compositionFormulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('composition-formula', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const F: Lin = { a: rng.int(2, 6), b: rng.int(1, 9) };
    const G: Lin = { a: rng.int(2, 6), b: rng.int(1, 9) };
    const square = rng.bool(0.4);
    const fog = rng.bool();
    const name = fog ? '(f∘g)(x)' : '(g∘f)(x)';
    const { a, b } = F;
    const { a: c, b: d } = G;
    const gs = square ? `x² + ${d}` : linear(c, d);
    let correct: string;
    let errors: CommonError<string>[];
    if (!square) {
      const fogT = linear(a * c, a * d + b);
      const gofT = linear(a * c, c * b + d);
      correct = fog ? fogT : gofT;
      errors = [
        err(fog ? gofT : fogT, 'Applied the functions in the wrong order.', `${name} applies ${fog ? 'g' : 'f'} first, then ${fog ? 'f' : 'g'}.`, true),
        err(linear(a + c, b + d), 'Added the two functions.', 'Composition puts one function inside the other.'),
        err(linear(a * c, b + d), fog ? `Did not multiply ${d} by ${a}.` : `Did not multiply ${b} by ${c}.`, 'The whole inner function is multiplied by the outer coefficient.'),
        err(linear(a * c, b * d), 'Multiplied the constants together.', 'Put the whole inner expression in place of x and simplify.'),
      ];
    } else {
      // f(x) = ax + b, g(x) = x² + d.
      const fogT = poly(a, 0, a * d + b);
      const gofT = poly(a * a, 2 * a * b, b * b + d);
      correct = fog ? fogT : gofT;
      errors = [
        err(fog ? gofT : fogT, 'Applied the functions in the wrong order.', `${name} applies ${fog ? 'g' : 'f'} first, then ${fog ? 'f' : 'g'}.`, true),
        err(poly(1, a, b + d), 'Added the two functions.', 'Composition puts one function inside the other.'),
        ...(fog
          ? [
              err(poly(a, 0, b + d), `Did not multiply ${d} by ${a}.`, `f(x² + ${d}) = ${a}(x² + ${d}) + ${b}.`),
              err(poly(a, 0, a * d), `Dropped the + ${b}.`, `After multiplying by ${a}, the ${b} of f is still added.`),
            ]
          : [
              err(poly(a * a, 0, b * b + d), 'Squared each term of the bracket separately.', `(${linear(a, b)})² = ${poly(a * a, 2 * a * b, b * b)}, with a middle term.`),
              err(poly(a * a, 2 * a * b, b * b), `Dropped the + ${d} of g.`, `g squares its input and then adds ${d}.`),
            ]),
      ];
    }
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} f(x) = ${linear(a, b)} and g(x) = ${gs}. Which expression is ${name}?`),
      conventions: [COMPOSE, '(g∘f)(x) means g(f(x)).'],
      hints: [`Write the inner function in place of x in the outer one.`, 'Then multiply out and collect terms.'],
      working: [
        {
          title: 'Substitute',
          text: fog ? `f(g(x)) = ${a}(${gs}) + ${b}` : square ? `g(f(x)) = (${linear(a, b)})² + ${d}` : `g(f(x)) = ${c}(${linear(a, b)}) + ${d}`,
        },
        { title: 'Simplify', text: `${name} = ${correct}` },
      ],
      explanation: `${name} = ${correct}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const r = rulesIn(q.prompt.text);
    const m = /Which expression is \((f|g)∘(f|g)\)\(x\)\?/.exec(q.prompt.text);
    if (!r || !m) return false;
    const outer = m[1] === 'f' ? r.f : r.g;
    const inner = m[2] === 'f' ? r.f : r.g;
    const xs = [-2, 0, 1, 3, 7];
    const hits = q.options.filter((o) => xs.every((x) => Math.abs(evalExpr(o.text, x) - outer(inner(x))) < 1e-9));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c8: inverse, one value

export const inverseValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('inverse-value', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const a = rng.int(2, 5);
    const b = a * rng.int(1, 3);
    const t = rng.int(8, 25);
    const k = a * t + b;
    const steps = `Solve ${linear(a, b)} = ${k}: ${a}x = ${k} − ${b} = ${k - b}, so x = ${k - b} ÷ ${a} = ${t}`;
    return numericMcq(rng, {
      prompt: rich(`${intro(rng, who)} the function f(x) = ${linear(a, b)} on the real numbers. What is f⁻¹(${k})?`),
      conventions: [INVERSE],
      hints: [`f⁻¹(${k}) is the x for which f(x) = ${k}.`, `Undo the steps of f in reverse order: first take away ${b}, then divide by ${a}.`],
      working: [{ title: 'Undo f', text: steps }],
      explanation: `${steps}. Check: f(${t}) = ${a} × ${t} + ${b} = ${k}.`,
      answer: t,
      errors: [
        err((k + b) / a, `Added ${b} instead of taking it away.`, `f adds ${b}, so undoing f takes ${b} away.`, true),
        err(k / a - b, 'Undid the steps in the wrong order.', `f multiplies by ${a} first and then adds ${b}, so undo the adding first.`),
        err(a * k + b, `Worked out f(${k}) instead of f⁻¹(${k}).`, 'The inverse runs f backwards.'),
        err(k - b, `Forgot to divide by ${a}.`, `After taking away ${b}, divide by ${a}.`),
        err(k / a, `Divided by ${a} but did not take away ${b}.`, `f adds ${b} after multiplying, so ${b} must come off before dividing.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const fs = /f\(x\) = (.+?) on the real numbers/.exec(q.prompt.text)?.[1];
    const k = Number(/f⁻¹\((\d+)\)\?/.exec(q.prompt.text)?.[1]);
    if (fs === undefined) return false;
    return evalExpr(fs, readNumber(answerText(q))) === k;
  },
};

// ---------------------------------------------------------------- c8: solving with a composition

export const compositionSolveTemplate: Template<McqQuestion> = {
  ...mcqMeta('composition-solve', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const fog = rng.bool();
    const name = fog ? '(f∘g)' : '(g∘f)';
    const fa = rng.int(2, 4);
    const ga = rng.int(2, 4);
    // Taken the wrong way round, the solution moves by (a·d + b − c·b − d) ÷ (a·c): keep the constants
    // that make that a whole, non-zero shift, so the key slip is a whole number too.
    const shifts: [number, number, number][] = [];
    for (let fb = 1; fb <= 9; fb++) {
      for (let gb = 1; gb <= 9; gb++) {
        const D = fa * gb + fb - ga * fb - gb;
        if (D !== 0 && D % (fa * ga) === 0) shifts.push([fb, gb, ((fog ? 1 : -1) * D) / (fa * ga)]);
      }
    }
    if (shifts.length === 0) return null;
    const [fb, gb, shift] = rng.pick(shifts);
    const F: Lin = { a: fa, b: fb };
    const G: Lin = { a: ga, b: gb };
    const f = lin(F);
    const g = lin(G);
    const x0 = rng.int(Math.max(1, 1 - shift), Math.max(1, 1 - shift) + 11);
    const K = fog ? f(g(x0)) : g(f(x0));
    const swapped = x0 + shift;
    const outerOnly = (K - (fog ? F : G).b) / (fog ? F : G).a;
    const steps = fog
      ? `f(g(x)) = ${F.a}(${linear(G.a, G.b)}) + ${F.b} = ${linear(F.a * G.a, F.a * G.b + F.b)}. Set it equal to ${K}: ${F.a * G.a}x = ${K - F.a * G.b - F.b}, so x = ${x0}`
      : `g(f(x)) = ${G.a}(${linear(F.a, F.b)}) + ${G.b} = ${linear(F.a * G.a, G.a * F.b + G.b)}. Set it equal to ${K}: ${F.a * G.a}x = ${K - G.a * F.b - G.b}, so x = ${x0}`;
    const errors: CommonError<number>[] = [err(swapped, 'Used the composition in the wrong order.', `${name}(x) applies ${fog ? 'g' : 'f'} first, then ${fog ? 'f' : 'g'}.`, true)];
    if (Number.isInteger(outerOnly)) errors.push(err(outerOnly, `Solved only ${fog ? 'f' : 'g'}(x) = ${K}.`, `That gives the value of the inner function, not x; solve once more.`));
    const added = (K - F.b - G.b) / (F.a * G.a);
    if (Number.isInteger(added)) errors.push(err(added, 'Took away both constants before dividing.', 'The constant of the inner function is multiplied by the outer coefficient first.'));
    const plain = (K - (fog ? G : F).b) / (fog ? G : F).a;
    if (Number.isInteger(plain)) errors.push(err(plain, `Solved only ${fog ? 'g' : 'f'}(x) = ${K}.`, 'Both functions must be undone, the outer one first.'));
    errors.push(err(fog ? f(g(K)) : g(f(K)), `Worked out ${name}(${K}) instead of solving.`, `The question asks for the x that gives ${K}.`));
    return numericMcq(rng, {
      prompt: rich(`${intro(rng, who)} f(x) = ${linear(F.a, F.b)} and g(x) = ${linear(G.a, G.b)}. For which x is ${name}(x) = ${K}?`),
      conventions: [COMPOSE, '(g∘f)(x) means g(f(x)).'],
      hints: ['Write the composition as one formula in x.', `Set it equal to ${K} and solve.`],
      working: [{ title: 'Compose, then solve', text: steps }],
      explanation: `${steps}. Check: ${name}(${x0}) = ${K}.`,
      answer: x0,
      errors,
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const r = rulesIn(q.prompt.text);
    const m = /For which x is \((f|g)∘(f|g)\)\(x\) = (\d+)\?/.exec(q.prompt.text);
    if (!r || !m) return false;
    const outer = m[1] === 'f' ? r.f : r.g;
    const inner = m[2] === 'f' ? r.f : r.g;
    return outer(inner(readNumber(answerText(q)))) === Number(m[3]);
  },
};

// ---------------------------------------------------------------- c8: the inverse as a formula

export const inverseFormulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('inverse-formula', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const a = rng.int(2, 7);
    const b = rng.int(1, 9);
    const fraction = rng.bool();
    const c = fraction ? rng.int(2, 7) : 1;
    if (fraction && a === c) return null;
    const fx = fraction ? `(${linear(a, b)})/${c}` : linear(a, b);
    const cx = c === 1 ? 'x' : `${c}x`;
    const correct = `(${cx} − ${b})/${a}`;
    const errors: CommonError<string>[] = fraction
      ? [
          err(`${c}/(${linear(a, b)})`, 'Took f⁻¹(x) to mean 1 ÷ f(x).', 'The inverse undoes f; it is not the reciprocal of f.', true),
          err(`(${cx} + ${b})/${a}`, `Added ${b} instead of taking it away.`, `f adds ${b} before dividing by ${c}, so undoing f takes ${b} away.`),
          err(`${cx}/${a} − ${b}`, 'Undid the steps in the wrong order.', `Multiply by ${c} first, then take away ${b}, and divide by ${a} last.`),
          err(`(${linear(a, -b)})/${c}`, 'Changed the sign of the constant and nothing else.', 'Swap x and y and solve for y; the multiplier and divisor change places too.'),
        ]
      : [
          err(`1/(${linear(a, b)})`, 'Took f⁻¹(x) to mean 1 ÷ f(x).', 'The inverse undoes f; it is not the reciprocal of f.', true),
          err(`x/${a} − ${b}`, 'Undid the steps in the wrong order.', `f multiplies by ${a} and then adds ${b}, so take away ${b} first, then divide by ${a}.`),
          err(`(x + ${b})/${a}`, `Added ${b} instead of taking it away.`, `f adds ${b}, so undoing f takes ${b} away.`),
          err(linear(a, -b), 'Changed the sign of the constant and nothing else.', `The ${a} must be undone by dividing.`),
        ];
    return textMcq(rng, {
      prompt: rich(`${intro(rng, who)} the function f(x) = ${fx} on the real numbers, which has an inverse. Which expression is f⁻¹(x)?`),
      conventions: [INVERSE],
      hints: ['Write y = f(x), swap x and y, and solve for y.', 'Check the answer: f(f⁻¹(x)) must give back x.'],
      working: [
        { title: 'Swap x and y', text: `x = ${fraction ? `(${linear(a, b).replace('x', 'y')})/${c}` : linear(a, b).replace('x', 'y')}` },
        { title: 'Solve for y', text: `${fraction ? `${cx} = ${linear(a, b).replace('x', 'y')}, so ` : ''}${a}y = ${cx} − ${b}, y = ${correct}` },
      ],
      explanation: `f⁻¹(x) = ${correct}; then f(f⁻¹(x)) = x for every x.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const fs = /f\(x\) = (.+?) on the real numbers/.exec(q.prompt.text)?.[1];
    if (fs === undefined) return false;
    const f = (x: number) => evalExpr(fs, x);
    const xs = [-3, 0.5, 2, 5, 11];
    const hits = q.options.filter((o) => xs.every((x) => Math.abs(f(evalExpr(o.text, x)) - x) < 1e-9));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

