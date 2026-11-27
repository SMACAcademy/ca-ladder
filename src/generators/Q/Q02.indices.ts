/**
 * Q02 indices templates: the laws of indices (c1), fractional indices, roots and surds (c2) and
 * exponential equations (c3). Each verify works the question again from the printed text by a
 * different route: putting numbers in for the letters, multiplying out, or substituting the
 * offered answer back into the equation.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  Fraction,
  answerIs,
  answerText,
  answerVal,
  err,
  exact,
  frac,
  mcqMeta,
  pow,
  powerMcq,
  readPow,
  sup,
  textMcq,
  unsup,
  val,
  valueMcq,
  whole,
  withRetries,
  type McqBody,
} from './Q02.shared';

const SURD_FREE = [2, 3, 5, 6, 7, 10, 11, 13] as const;

const signed = (c: number) => (c < 0 ? `− ${-c}` : `+ ${c}`);
/** 'x + 3', 'x − 1' or plain 'x'. */
const shifted = (c: number) => (c === 0 ? 'x' : `x ${signed(c)}`);
/** '2x + 1' with a coefficient of 1 left off. */
const linear = (p: number, c: number) => `${p === 1 ? '' : p}${shifted(c)}`;
/** 'A^(x − 1)', or 'Aˣ' when the index is plain x. */
const raised = (A: number, c: number) => (c === 0 ? `${A}ˣ` : `${A}^(${shifted(c)})`);
/** '3(x − 1)', or '3x' when there is no bracket to keep. */
const timesIndex = (u: number, c: number) => (c === 0 ? `${u}x` : `${u}(${shifted(c)})`);
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

// ---------------------------------------------------------------- c1: the laws of indices

export const productQuotientTemplate: Template<McqQuestion> = {
  ...mcqMeta('product-quotient-law', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick(['2', '3', '5', '7', 'a', 'x', 'y']);
    const [m, n, k] = [rng.int(2, 9), rng.int(2, 9), rng.int(1, 6)];
    const s = m + n - k;
    if (s < 2) return null;
    const expr = `${pow(b, m)} × ${pow(b, n)} ÷ ${pow(b, k)}`;
    return powerMcq(rng, {
      prompt: rich(`Write ${expr} as a single power of ${b}.`),
      conventions: [/\d/.test(b) ? 'Give the answer in index form.' : `${b} is a non-zero number. Give the answer in index form.`],
      hints: ['Same base: add the indices when multiplying and subtract when dividing.'],
      working: [{ title: 'Add, then subtract', text: `${m} + ${n} − ${k} = ${s}, so the result is ${pow(b, s)}` }],
      explanation: `With the same base the indices add for × and subtract for ÷: ${pow(b, s)}.`,
      base: b,
      answer: whole(s),
      errors: [
        err(whole(m * n - k), 'Multiplied the first two indices.', `${pow(b, m)} × ${pow(b, n)} has ${m} + ${n} factors of ${b}, so the indices add.`, true),
        err(whole(m + n + k), 'Added the index of the divisor.', 'Dividing takes factors away, so its index is subtracted.'),
        err(whole(m - n + k), 'Swapped × and ÷.', `The first step multiplies by ${pow(b, n)} and the second divides by ${pow(b, k)}.`),
        err(exact((m + n) / k), 'Divided the indices.', `Division of powers subtracts the index ${k}.`),
      ],
    });
  }),
  verify(q) {
    const m = /^Write (\S+) × (\S+) ÷ (\S+) as a single power/.exec(q.prompt.text);
    const [a, b, c] = [readPow(m?.[1] ?? ''), readPow(m?.[2] ?? ''), readPow(m?.[3] ?? '')];
    const ans = readPow(answerText(q));
    if (!a || !b || !c || !ans || a.base !== ans.base) return false;
    // Count factors one group at a time, with 2 in place of a letter.
    const v = (Number(a.base) || 2) as number;
    return close(v ** a.index.toNumber() * v ** b.index.toNumber() * v ** -c.index.toNumber(), v ** ans.index.toNumber());
  },
};

export const zeroNegativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('zero-and-negative-index', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q, n] = [rng.int(2, 9), rng.int(2, 6), rng.int(1, 3)];
    if (p === q) return null;
    const qn = q ** n;
    const answer = frac(qn + 1, qn);
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${p}⁰ + ${pow(q, -n)}.`),
      conventions: ['Give the exact value, as a fraction in lowest terms where needed.'],
      hints: ['Any non-zero number to the power 0 is 1.', `${pow(q, -n)} = 1/${pow(q, n)}.`],
      working: [
        { title: 'Zero index', text: `${p}⁰ = 1` },
        { title: 'Negative index', text: `${pow(q, -n)} = 1/${qn}` },
        { title: 'Add', text: `1 + 1/${qn} = ${val(answer)}` },
      ],
      explanation: `The zero index gives 1 and the negative index gives the reciprocal, so the sum is ${val(answer)}.`,
      answer,
      errors: [
        err(frac(1, qn), `Took ${p}⁰ as 0.`, 'A non-zero number to the power 0 is 1, not 0.', true),
        err(frac(qn - 1, qn), 'Took the negative index as a minus sign on the value.', `A negative index gives a reciprocal: ${pow(q, -n)} is 1/${qn}, which is positive.`),
        err(whole(1 - qn), `Took ${pow(q, -n)} as −${qn}.`, 'A negative index gives a reciprocal, not a negative number.'),
        err(frac(p * qn + 1, qn), `Took ${p}⁰ as ${p}.`, `The power 0 means no factors of ${p}, and that is defined as 1.`),
      ],
    });
  }),
  verify(q) {
    const m = /value of (\d+)⁰ \+ (\d+)(\S*)\./.exec(q.prompt.text);
    const idx = m?.[3] === '' ? -1 : -Math.abs(unsup(m?.[3] ?? ''));
    return m !== null && answerIs(q, 1 + 1 / Number(m[2]) ** -idx);
  },
};

const FAMILIES: [number, number[]][] = [
  [2, [4, 8, 16]],
  [3, [9, 27]],
  [5, [25, 125]],
];

export const mixedBasesTemplate: Template<McqQuestion> = {
  ...mcqMeta('powers-of-related-bases', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [t, list] = rng.pick(FAMILIES);
    const b = rng.pick(list);
    const c = rng.pick(list);
    const e1 = Math.round(Math.log(b) / Math.log(t));
    const e2 = Math.round(Math.log(c) / Math.log(t));
    const [m, n, k] = [rng.int(3, 9), rng.int(2, 5), rng.int(1, 3)];
    const s = m + e1 * n - e2 * k;
    if (s < 2) return null;
    return powerMcq(rng, {
      prompt: rich(`Write ${pow(t, m)} × ${pow(b, n)} ÷ ${pow(c, k)} as a single power of ${t}.`),
      conventions: ['Give the answer in index form.'],
      hints: [`Write ${b}${c === b ? '' : ` and ${c}`} as powers of ${t} first.`, 'Then (aᵐ)ⁿ = aᵐⁿ.'],
      working: [
        { title: 'Same base', text: `${pow(b, n)} = ${pow(t, e1 * n)} and ${pow(c, k)} = ${pow(t, e2 * k)}` },
        { title: 'Combine the indices', text: `${m} + ${e1 * n} − ${e2 * k} = ${s}` },
      ],
      explanation: `Once all three are powers of ${t}, the indices combine to ${s}.`,
      base: t,
      answer: whole(s),
      errors: [
        err(whole(m + n - k), 'Combined the indices without changing the bases.', 'Indices can be added only when the bases are the same.', true),
        err(whole(m + e1 * n + e2 * k), 'Added the index of the divisor.', 'Dividing subtracts the index.'),
        err(whole(m + e1 + n - e2 - k), 'Added the inner and outer indices.', 'In a power of a power the indices multiply.'),
        err(whole(m + e1 * n - k), `Changed only one base to ${t}.`, `${c} must also be written as a power of ${t}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /^Write (\S+) × (\S+) ÷ (\S+) as a single power of (\d+)\./.exec(q.prompt.text);
    const [a, b, c] = [readPow(m?.[1] ?? ''), readPow(m?.[2] ?? ''), readPow(m?.[3] ?? '')];
    const ans = readPow(answerText(q));
    if (!a || !b || !c || !ans) return false;
    // Compare logarithms of the two sides.
    const lg = (p: NonNullable<typeof a>) => p.index.toNumber() * Math.log(Number(p.base));
    return ans.base === m?.[4] && close(lg(a) + lg(b) - lg(c), lg(ans));
  },
};

/** 'x⁵y⁻⁷', with a term of index 1 written plainly. */
const monomial = (x: string, i: number, y: string, j: number) => `${pow(x, i)}${pow(y, j)}`;

export const monomialTemplate: Template<McqQuestion> = {
  ...mcqMeta('simplify-brackets', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y] = rng.pick([['x', 'y'], ['p', 'q'], ['a', 'b'], ['m', 'n']] as const);
    const [a, b, c, d, e, f] = [rng.int(2, 5), rng.int(2, 4), rng.int(2, 3), rng.int(1, 3), rng.int(1, 3), rng.int(2, 3)];
    const i = a * c - d * f;
    const j = -b * c - e * f;
    if (i === 0 || j === 0 || i === 1 || b * c === e * f || a * c === -d * f) return null;
    const slip = (u: number, v: number) => monomial(x, u, y, v);
    const correct = slip(i, j);
    return textMcq(rng, {
      prompt: rich(`Simplify (${monomial(x, a, y, -b)})${sup(c)} × (${monomial(x, d, y, e)})${sup(-f)}.`),
      conventions: [`${x} and ${y} are non-zero numbers.`],
      hints: ['An outer index multiplies every index inside its bracket.', 'Then add the indices of each letter.'],
      working: [
        { title: 'First bracket', text: monomial(x, a * c, y, -b * c) },
        { title: 'Second bracket', text: monomial(x, -d * f, y, -e * f) },
        { title: 'Add the indices', text: correct },
      ],
      explanation: `Multiply indices to clear the brackets, then add for each letter: ${correct}.`,
      correct,
      errors: [
        err(slip(a + c + d - f, -b + c + e - f), 'Added each outer index to the inner ones.', 'In a power of a power the indices multiply.', true),
        err(slip(a * c + d * f, -b * c + e * f), 'Ignored the minus sign on the second outer index.', `The second bracket is raised to −${f}, so its indices change sign.`),
        err(slip(i, b * c - e * f), `Dropped the minus sign on the index of ${y} in the first bracket.`, `${y} has index −${b} inside the first bracket, so that part gives −${b * c}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /^Simplify \(([a-z])(\S*?)([a-z])(\S*?)\)(\S+) × \(([a-z])(\S*?)([a-z])(\S*?)\)(\S+)\.$/.exec(q.prompt.text);
    if (!m) return false;
    const ix = (s: string | undefined) => (s === '' || s === undefined ? 1 : unsup(s));
    const [X, Y] = [m[1] ?? '', m[3] ?? ''];
    // Put 2 for the first letter and 3 for the second, and compare logarithms of both sides.
    const L = (u: number, v: number) => u * Math.log(2) + v * Math.log(3);
    const left = ix(m[5]) * L(ix(m[2]), ix(m[4])) + ix(m[10]) * L(ix(m[7]), ix(m[9]));
    const a = answerText(q);
    const split = new RegExp(`^${X}(\\S*?)${Y}(\\S*)$`).exec(a);
    return split !== null && close(left, L(ix(split[1]), ix(split[2])));
  },
};

/** Letters and the three ways the cyclic identity is asked. */
const CYCLIC_LETTERS = [['a', 'b', 'c'], ['l', 'm', 'n'], ['p', 'q', 'r'], ['u', 'v', 'w']] as const;

const cyclicForms = (x: string, a: string, b: string, c: string): string[] => [
  `${x}^(${a} − ${b}) × ${x}^(${b} − ${c}) × ${x}^(${c} − ${a})`,
  `(${x}^${a} ÷ ${x}^${b})^(${a} + ${b}) × (${x}^${b} ÷ ${x}^${c})^(${b} + ${c}) × (${x}^${c} ÷ ${x}^${a})^(${c} + ${a})`,
  `1/(1 + ${x}^(${b} − ${a}) + ${x}^(${c} − ${a})) + 1/(1 + ${x}^(${a} − ${b}) + ${x}^(${c} − ${b})) + 1/(1 + ${x}^(${a} − ${c}) + ${x}^(${b} − ${c}))`,
];

export const cyclicTemplate: Template<McqQuestion> = {
  ...mcqMeta('cyclic-indices', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c] = rng.pick(CYCLIC_LETTERS);
    const x = rng.pick(['x', 'y', 't']);
    const form = rng.int(0, 2);
    const expr = cyclicForms(x, a, b, c)[form] ?? '';
    const sum = form === 0 ? `(${a} − ${b}) + (${b} − ${c}) + (${c} − ${a}) = 0` : `(${a}² − ${b}²) + (${b}² − ${c}²) + (${c}² − ${a}²) = 0`;
    const working =
      form === 2
        ? [
            { title: 'Clear the first fraction', text: `Multiply its top and bottom by ${x}^${a}: it becomes ${x}^${a} ÷ (${x}^${a} + ${x}^${b} + ${x}^${c})` },
            { title: 'Treat the others alike', text: `They become ${x}^${b} and ${x}^${c} over the same denominator.` },
            { title: 'Add', text: 'The tops add up to the denominator, so the sum is 1.' },
          ]
        : [
            { title: 'Add the indices', text: sum },
            { title: 'Index 0', text: `${x}⁰ = 1` },
          ];
    return textMcq(rng, {
      prompt: rich(`Simplify: ${expr}`),
      conventions: [`${x} is a positive number other than 1, and ${a}, ${b}, ${c} are numbers.`],
      hints: form === 2 ? [`Multiply the top and bottom of the first fraction by ${x}^${a}.`] : ['With one base, add all the indices.'],
      working,
      explanation: form === 2 ? 'All three fractions share one denominator, and their tops add up to it, so the value is 1.' : `The indices add up to 0, and ${x}⁰ = 1.`,
      correct: '1',
      errors:
        form === 2
          ? [
              err('3', 'Took each fraction to be 1.', 'Each fraction is less than 1; only their sum is 1.', true),
              err('0', 'Cancelled the opposite indices to 0.', 'The indices sit in different fractions, so they do not cancel that way.'),
              err(`${x}^(${a} + ${b} + ${c})`, 'Multiplied the three tops and stopped.', 'The fractions are added, so a common denominator is needed.'),
            ]
          : [
              err('0', `Took ${x}⁰ as 0.`, 'A non-zero number to the power 0 is 1.', true),
              err(x, `Took ${x}⁰ as ${x}.`, `The power 0 leaves no factors of ${x}, and it is defined as 1.`),
              err(`${x}^(2(${a}${form === 1 ? '²' : ''} + ${b}${form === 1 ? '²' : ''} + ${c}${form === 1 ? '²' : ''}))`, 'Added the indices as if every sign were plus.', 'The minus signs matter: each term comes once with + and once with −.'),
            ],
    });
  }),
  verify(q) {
    const text = q.prompt.text.replace('Simplify: ', '');
    const x = 2;
    const [a, b, c] = [1, 3, 7];
    const p = (i: number) => x ** i;
    const sum = text.startsWith('1/')
      ? 1 / (1 + p(b - a) + p(c - a)) + 1 / (1 + p(a - b) + p(c - b)) + 1 / (1 + p(a - c) + p(b - c))
      : text.startsWith('(')
        ? p((a - b) * (a + b)) * p((b - c) * (b + c)) * p((c - a) * (c + a))
        : p(a - b) * p(b - c) * p(c - a);
    return answerIs(q, sum);
  },
};

// ---------------------------------------------------------------- c2: fractional indices, roots and surds

/** q-th powers that make a tidy base for a fractional index. */
const ROOTS: [number, number[]][] = [
  [2, [4, 5, 6, 7, 8, 9, 11, 12]],
  [3, [2, 3, 4, 5, 6]],
  [4, [2, 3]],
  [5, [2]],
];

export const fractionalValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('fractional-index-value', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [q, list] = rng.pick(ROOTS);
    const r = rng.pick(list);
    const p = rng.int(2, q + 2);
    if (p % q === 0 || (q === 2 && p > 3) || (q === 4 && p === 2)) return null;
    const a = r ** q;
    if (r ** p > 3000) return null;
    const answer = whole(r ** p);
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${pow(a, frac(p, q))}.`),
      conventions: ['Take the positive root.'],
      hints: [`The bottom of the index is the root: take the ${q === 2 ? 'square' : q === 3 ? 'cube' : `${q}th`} root of ${a}.`, `The top is the power: raise the result to ${p}.`],
      working: [
        { title: 'Root', text: `${a} = ${pow(r, q)}, so the root is ${r}` },
        { title: 'Power', text: `${pow(r, p)} = ${r ** p}` },
      ],
      explanation: `${pow(a, frac(p, q))} = (${pow(r, q)})^(${p}/${q}) = ${pow(r, p)} = ${r ** p}.`,
      answer,
      errors: [
        err(frac(a * p, q), `Multiplied ${a} by ${p}/${q}.`, 'A fractional index is a root and a power; it does not multiply the base.', true),
        err(whole(r), 'Took the root and forgot the power.', `The top of the index raises the root to ${p}.`),
        err(whole(r * p), `Multiplied the root by ${p}.`, `${r} is raised to the power ${p}, not multiplied by it.`),
        err(a ** p <= 1000000 ? whole(a ** p) : null, 'Took the power and forgot the root.', `The bottom of the index still takes the root of ${a}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /value of (\d+)\^\((\d+)\/(\d+)\)\./.exec(q.prompt.text);
    return m !== null && answerIs(q, Math.round(Number(m[1]) ** (1 / Number(m[3]))) ** Number(m[2]));
  },
};

export const negativeFractionTemplate: Template<McqQuestion> = {
  ...mcqMeta('negative-fractional-index', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [q, p] = rng.pick([[2, 3], [3, 2], [3, 4], [2, 5], [4, 3]] as const);
    const [r, s] = [rng.int(2, 5), rng.int(2, 7)];
    if (r === s || frac(r, s).numerator !== r) return null;
    const [a, b] = [r ** q, s ** q];
    if (a > 700 || b > 700) return null;
    const answer = frac(s ** p, r ** p);
    return valueMcq(rng, {
      prompt: rich(`Find the value of (${a}/${b})^(−${p}/${q}).`),
      conventions: ['Take the positive root. Give the exact value as a fraction in lowest terms.'],
      hints: ['A negative index turns the fraction upside down.', `Then take the ${q === 2 ? 'square' : q === 3 ? 'cube' : 'fourth'} root and raise to ${p}.`],
      working: [
        { title: 'Turn over', text: `(${a}/${b})^(−${p}/${q}) = (${b}/${a})^(${p}/${q})` },
        { title: 'Root', text: `The root of ${b}/${a} is ${s}/${r}` },
        { title: 'Power', text: `(${s}/${r})${sup(p)} = ${val(answer)}` },
      ],
      explanation: `The minus sign inverts the fraction, the bottom ${q} takes the root and the top ${p} the power: ${val(answer)}.`,
      answer,
      errors: [
        err(frac(r ** p, s ** p), 'Ignored the minus sign in the index.', 'A negative index inverts the fraction.', true),
        err(frac(-(s ** p), r ** p), 'Made the value negative.', 'A negative index gives the reciprocal; the value stays positive.'),
        err(frac(s, r), 'Took the root and forgot the power.', `The top of the index raises the root to ${p}.`),
        err(frac(b, a), 'Inverted the fraction and stopped.', 'The fractional index still has to be applied.'),
      ],
    });
  }, 30),
  verify(q) {
    const m = /\((\d+)\/(\d+)\)\^\(−(\d+)\/(\d+)\)\./.exec(q.prompt.text);
    return m !== null && answerIs(q, (Number(m[1]) / Number(m[2])) ** (-Number(m[3]) / Number(m[4])));
  },
};

export const likeSurdsTemplate: Template<McqQuestion> = {
  ...mcqMeta('like-surds', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick([2, 3, 5, 6, 7]);
    const [u, v, w] = [rng.int(2, 6), rng.int(2, 6), rng.int(2, 6)];
    const k = u + v - w;
    const inside = (u * u + v * v - w * w) * s;
    if (u === v || v === w || u === w || k < 2 || inside <= 0) return null;
    if (inside === k * k * s) return null;
    const expr = `√${u * u * s} + √${v * v * s} − √${w * w * s}`;
    const f = (m: number) => `${m}√${s}`;
    return textMcq(rng, {
      prompt: rich(`Simplify ${expr}.`),
      conventions: ['√ means the positive square root.'],
      hints: [`Each number has ${s} times a perfect square inside the root.`],
      working: [
        { title: 'Take out the squares', text: `${u}√${s} + ${v}√${s} − ${w}√${s}` },
        { title: 'Like surds', text: `(${u} + ${v} − ${w})√${s} = ${f(k)}` },
      ],
      explanation: `All three are multiples of √${s}, so they combine like ordinary terms: ${f(k)}.`,
      correct: f(k),
      errors: [
        err(`√${inside}`, 'Added and subtracted the numbers under the roots.', '√a + √b is not √(a + b); only multiples of one surd combine.', true),
        err(f(u + v + w), 'Added all three terms.', `The last term is taken away.`),
        err(f(u * u + v * v - w * w), 'Took out the squares without their roots.', `√${u * u * s} is ${u}√${s}, because √${u * u} = ${u}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /√(\d+) \+ √(\d+) − √(\d+)\./.exec(q.prompt.text);
    const a = /^(\d+)√(\d+)$/.exec(answerText(q));
    return m !== null && a !== null && close(Math.sqrt(Number(m[1])) + Math.sqrt(Number(m[2])) - Math.sqrt(Number(m[3])), Number(a[1]) * Math.sqrt(Number(a[2])));
  },
};

/** Numerical value of 'm(√a + √b)' or '√a − √b' as the options show them. */
function surdValue(s: string): number {
  const m = /^\(?(\d+(?:\/\d+)?)?\)?\(?√(\d+) ([+−]) √(\d+)\)?$/.exec(s);
  if (!m) return NaN;
  const [n, d] = (m[1] ?? '1').split('/').map(Number);
  const sign = m[3] === '+' ? 1 : -1;
  return ((n ?? 1) / (d ?? 1)) * (Math.sqrt(Number(m[2])) + sign * Math.sqrt(Number(m[4])));
}

export const rationaliseTemplate: Template<McqQuestion> = {
  ...mcqMeta('rationalise-surd', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick(SURD_FREE);
    const b = rng.pick(SURD_FREE);
    if (a <= b) return null;
    const plus = rng.bool();
    const m = rng.int(1, 4);
    const k = m * (a - b);
    if (k > 40) return null;
    const conj = plus ? '−' : '+';
    const same = plus ? '+' : '−';
    const form = (c: Fraction, sign: string) => (c.numerator === 1 && c.denominator === 1 ? `√${a} ${sign} √${b}` : c.denominator === 1 ? `${val(c)}(√${a} ${sign} √${b})` : `(${val(c)})(√${a} ${sign} √${b})`);
    const correct = form(whole(m), conj);
    return textMcq(rng, {
      prompt: rich(`Rationalise the denominator of ${k}/(√${a} ${same} √${b}).`),
      conventions: ['Write the result in the form shown by the options.'],
      hints: [`Multiply top and bottom by √${a} ${conj} √${b}.`, `(√${a} + √${b})(√${a} − √${b}) = ${a} − ${b}.`],
      working: [
        { title: 'Multiply by the conjugate', text: `${k}(√${a} ${conj} √${b}) ÷ ((√${a} + √${b})(√${a} − √${b}))` },
        { title: 'Denominator', text: `${a} − ${b} = ${a - b}` },
        { title: 'Simplify', text: correct },
      ],
      explanation: `The conjugate clears the roots from the denominator, leaving ${a - b}, and ${k} ÷ ${a - b} = ${m}.`,
      correct,
      errors: [
        err(form(whole(m), same), 'Kept the same sign in the numerator.', `The conjugate of √${a} ${same} √${b} has the opposite sign.`, true),
        err(form(whole(k), conj), `Forgot to divide by ${a - b}.`, `The denominator becomes ${a - b}, not 1.`),
        err(form(frac(k, a + b), conj), `Took the denominator as ${a} + ${b}.`, `(√${a} + √${b})(√${a} − √${b}) is ${a} − ${b}.`),
      ],
    });
  }, 40),
  verify(q) {
    const m = /of (\d+)\/\(√(\d+) ([+−]) √(\d+)\)\./.exec(q.prompt.text);
    if (!m) return false;
    const denom = Math.sqrt(Number(m[2])) + (m[3] === '+' ? 1 : -1) * Math.sqrt(Number(m[4]));
    return close(Number(m[1]) / denom, surdValue(answerText(q)));
  },
};

export const surdRootTemplate: Template<McqQuestion> = {
  ...mcqMeta('square-root-of-surd', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick(SURD_FREE);
    const b = rng.pick(SURD_FREE);
    if (a <= b || a * b > 80 || (a === 6 && b === 5)) return null;
    const plus = rng.bool();
    const [p, q] = [a + b, a * b];
    const same = plus ? '+' : '−';
    const correct = `√${a} ${same} √${b}`;
    return textMcq(rng, {
      prompt: rich(`Find the positive square root of ${p} ${same} 2√${q}.`),
      conventions: ['Take the positive square root.'],
      hints: [`Look for two numbers with sum ${p} and product ${q}.`, '(√a ± √b)² = a + b ± 2√(ab).'],
      working: [
        { title: 'Two numbers', text: `${a} + ${b} = ${p} and ${a} × ${b} = ${q}` },
        { title: 'Square', text: `(${correct})² = ${p} ${same} 2√${q}` },
      ],
      explanation: `${p} ${same} 2√${q} is a perfect square because ${a} and ${b} have sum ${p} and product ${q}; its positive root is ${correct}.`,
      correct,
      errors: [
        err(`√${a} ${plus ? '−' : '+'} √${b}`, 'Used the wrong sign between the surds.', `The middle term of the square has the sign ${same === '+' ? 'plus' : 'minus'}.`, true),
        err(`√${p} ${same} √${q}`, 'Took the root of each term separately.', '√(x + y) is not √x + √y.'),
        err(`${a} ${same} √${b}`, `Left the root off ${a}.`, `Squaring ${a} would give ${a * a}, not ${a}.`),
        ...(plus ? [] : [err(`√${b} − √${a}`, 'Took the smaller surd first.', 'That is the negative square root; the question asks for the positive one.')]),
      ],
    });
  }, 40),
  verify(q) {
    const m = /of (\d+) ([+−]) 2√(\d+)\./.exec(q.prompt.text);
    const a = /^√(\d+) ([+−]) √(\d+)$/.exec(answerText(q));
    if (!m || !a) return false;
    const v = Math.sqrt(Number(a[1])) + (a[2] === '+' ? 1 : -1) * Math.sqrt(Number(a[3]));
    return v > 0 && close(v * v, Number(m[1]) + (m[2] === '+' ? 2 : -2) * Math.sqrt(Number(m[3])));
  },
};

const UNIT_SURDS = [[2, 3], [4, 15], [5, 24], [6, 35], [8, 63], [9, 80], [10, 99]] as const;

export const reciprocalSurdTemplate: Template<McqQuestion> = {
  ...mcqMeta('surd-and-its-reciprocal', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick(UNIT_SURDS);
    const a = rng.pick(['a', 'x', 'k']);
    const n = rng.pick([1, 2]);
    const given = `${a} = ${p} + √${q}`;
    const inverse = `1/${a} = ${p} − √${q}`;
    const common = {
      prompt: rich(`If ${given}, find the value of ${n === 1 ? `${a} + 1/${a}` : `${a}² + 1/${a}²`}.`),
      conventions: ['Give the exact value.'],
      hints: [`Rationalise 1/(${p} + √${q}): the denominator becomes ${p}² − ${q} = 1.`],
    };
    const first = {
      title: 'Reciprocal',
      text: `${inverse}, since (${p} + √${q})(${p} − √${q}) = ${p * p} − ${q} = 1`,
    };
    if (n === 1) {
      return textMcq(rng, {
        ...common,
        working: [first, { title: 'Add', text: `${p} + √${q} + ${p} − √${q} = ${2 * p}` }],
        explanation: `The reciprocal is ${p} − √${q}, so the surds cancel and the sum is ${2 * p}.`,
        correct: String(2 * p),
        errors: [
          err(`2√${q}`, `Took 1/${a} as √${q} − ${p}.`, `1/${a} is ${p} − √${q}: rationalising keeps the sign of ${p}.`, true),
          err(`${2 * p} + 2√${q}`, `Took 1/${a} to be the same as ${a}.`, `1/${a} is the conjugate, because the product of the two is 1.`),
          err('1', 'Multiplied instead of adding.', `${a} × 1/${a} is 1, but the question asks for the sum.`),
        ],
      });
    }
    const s = 2 * p;
    return textMcq(rng, {
      ...common,
      working: [first, { title: 'Sum', text: `${a} + 1/${a} = ${s}` }, { title: 'Square', text: `${a}² + 1/${a}² = ${s}² − 2 = ${s * s - 2}` }],
      explanation: `${a} + 1/${a} = ${s}, and squaring gives ${a}² + 2 + 1/${a}² = ${s * s}, so the value is ${s * s - 2}.`,
      correct: String(s * s - 2),
      errors: [
        err(String(s * s), 'Squared the sum and forgot the middle term 2.', `(${a} + 1/${a})² has the middle term 2 × ${a} × 1/${a} = 2.`, true),
        err(String(s * s + 2), 'Added the middle term instead of taking it away.', `${a}² + 1/${a}² = (${a} + 1/${a})² − 2.`),
        err(String(s), `Stopped at ${a} + 1/${a}.`, 'The question asks for the sum of the squares.'),
      ],
    });
  }, 30),
  verify(q) {
    const m = /= (\d+) \+ √(\d+), find the value of \S+?(²?) \+/.exec(q.prompt.text);
    if (!m) return false;
    const a = Number(m[1]) + Math.sqrt(Number(m[2]));
    return answerIs(q, m[3] === '²' ? a * a + 1 / (a * a) : a + 1 / a);
  },
};

/** Numbers whose cube root stays a surd. */
const CUBE_BASES = [2, 6, 7, 9, 10, 11, 12] as const;

export const cubeOfIndexSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('cube-of-index-sum', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick(CUBE_BASES);
    const x = rng.pick(['a', 'x', 'y']);
    const plus = rng.bool();
    const [same, other] = plus ? ['+', '−'] : ['−', '+'];
    const value = k * k + (plus ? 1 : -1);
    const asked = `${k}${x}³ ${other} ${3 * k}${x}`;
    return valueMcq(rng, {
      prompt: rich(`If ${x} = ${k}^(1/3) ${same} ${k}^(−1/3), find the value of ${asked}.`),
      conventions: [`${x} is a real number.`],
      hints: [`Cube both sides: (p ${same} q)³ = p³ ${same} q³ ${same} 3pq(p ${same} q).`, `Here pq = ${k}^(1/3) × ${k}^(−1/3) = 1.`],
      working: [
        { title: 'Cube', text: `${x}³ = ${k} ${same} 1/${k} ${same} 3 × 1 × ${x}` },
        { title: 'Rearrange', text: `${x}³ ${other} 3${x} = ${k} ${same} 1/${k}` },
        { title: `Multiply by ${k}`, text: `${asked} = ${k * k} ${same} 1 = ${value}` },
      ],
      explanation: `Cubing gives ${x}³ ${other} 3${x} = ${k} ${same} 1/${k}, and ${k} times that is ${value}.`,
      answer: whole(value),
      errors: [
        err(frac(value, k), `Stopped at ${x}³ ${other} 3${x}.`, `The expression asked for is ${k} times that.`, true),
        err(whole(k * k), `Left out the term 1/${k}.`, `The cube of ${k}^(−1/3) is 1/${k}, and ${k} times it is 1.`),
        err(whole(k * k + (plus ? -1 : 1)), `Used the wrong sign on 1/${k}.`, `The cube of the second term keeps the sign ${same}.`),
      ],
    });
  }),
  verify(q) {
    const m = /= (\d+)\^\(1\/3\) ([+−]) \d+\^\(−1\/3\), find the value of \d+\S+ ([+−]) (\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const k = Number(m[1]);
    const c = Math.cbrt(k);
    const x = m[2] === '+' ? c + 1 / c : c - 1 / c;
    return answerIs(q, k * x ** 3 + (m[3] === '+' ? 1 : -1) * Number(m[4]) * x);
  },
};

// ---------------------------------------------------------------- c3: exponential equations

export const sameBaseTemplate: Template<McqQuestion> = {
  ...mcqMeta('equation-same-base', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([2, 3, 5]);
    const [x, p, c] = [rng.int(1, 4), rng.int(2, 3), rng.pick([-3, -2, -1, 1, 2, 3])];
    const r = p * x + c;
    if (r < 2 || b ** r > 3125) return null;
    const N = b ** r;
    return valueMcq(rng, {
      prompt: rich(`Solve for x: ${b}^(${linear(p, c)}) = ${N}.`),
      conventions: ['x is a real number.'],
      hints: [`Write ${N} as a power of ${b}.`, 'When the bases are equal, the indices are equal.'],
      working: [
        { title: 'Same base', text: `${N} = ${pow(b, r)}` },
        { title: 'Equate the indices', text: `${linear(p, c)} = ${r}` },
        { title: 'Solve', text: `${p}x = ${r - c}, so x = ${x}` },
      ],
      explanation: `${b}^(${linear(p, c)}) = ${pow(b, r)} gives ${linear(p, c)} = ${r}, so x = ${x}.`,
      answer: whole(x),
      errors: [
        err(exact(N - c, p), `Set the index equal to ${N}.`, `${N} is the value of the power; its index is ${r}.`, true),
        err(exact(r + c, p), `Moved ${Math.abs(c)} across without changing its sign.`, 'A term changes sign when it crosses the equals sign.'),
        err(exact(r, p), `Forgot the ${c < 0 ? '−' : '+'} ${Math.abs(c)} in the index.`, `The whole of ${linear(p, c)} equals ${r}.`),
        err(whole(r - c), `Forgot to divide by ${p}.`, `${r - c} is ${p}x, not x.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /(\d+)\^\((\d+)x ([+−]) (\d+)\) = (\d+)\./.exec(q.prompt.text);
    const x = answerVal(q);
    if (!m || !x) return false;
    const idx = Number(m[2]) * x.toNumber() + (m[3] === '+' ? 1 : -1) * Number(m[4]);
    return close(Number(m[1]) ** idx, Number(m[5]));
  },
};

const PAIRS: [number, number, number, number][] = [
  // A = t^u and B = t^v
  [4, 8, 2, 3],
  [8, 4, 3, 2],
  [9, 27, 2, 3],
  [27, 9, 3, 2],
  [25, 125, 2, 3],
  [125, 25, 3, 2],
  [16, 8, 4, 3],
  [8, 16, 3, 4],
];

export const bothSidesTemplate: Template<McqQuestion> = {
  ...mcqMeta('equation-related-bases', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [A, B, u, v] = rng.pick(PAIRS);
    const [x, c] = [rng.int(1, 7), rng.int(-3, 4)];
    const d = (u * (x + c)) / v - x;
    if (!Number.isInteger(d) || c === d || x + c <= 0) return null;
    const t = Math.round(A ** (1 / u));
    return valueMcq(rng, {
      prompt: rich(`Solve for x: ${raised(A, c)} = ${raised(B, d)}.`),
      conventions: ['x is a real number.'],
      hints: [`Write ${A} and ${B} as powers of ${t}.`, 'Then equate the indices.'],
      working: [
        { title: 'Same base', text: `${t}^(${timesIndex(u, c)}) = ${t}^(${timesIndex(v, d)})` },
        { title: 'Equate the indices', text: `${linear(u, u * c)} = ${linear(v, v * d)}` },
        { title: 'Solve', text: `x = ${x}` },
      ],
      explanation: `With both sides as powers of ${t}, the indices must match, which gives x = ${x}.`,
      answer: whole(x),
      errors: [
        err(exact(d - c, u - v), 'Multiplied x but not the number in the bracket.', `Each outer index multiplies the whole of its bracket: ${u} and ${v}.`, true),
        err(exact(u * d - v * c, v - u), 'Swapped the two multipliers.', `${A} is ${pow(t, u)}, so ${u} goes with the index of ${A}.`),
        err(whole(u * (x + c)), 'Gave the common index instead of x.', `${u * (x + c)} is the index on each side; x is ${x}.`),
        err(whole(-x), 'Lost the sign when solving.', `Collecting terms gives x = +${x}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /x: (.+) = (.+)\.$/.exec(q.prompt.text);
    const x = answerVal(q)?.toNumber();
    if (!m || x === undefined) return false;
    /** The logarithm of one side at the offered x. */
    const side = (s: string | undefined) => {
      const t = /^(\d+)(?:ˣ|\^\(x ([+−]) (\d+)\))$/.exec(s ?? '');
      return t ? (x + (t[2] === '−' ? -1 : 1) * Number(t[3] ?? 0)) * Math.log(Number(t[1])) : NaN;
    };
    return close(side(m[1]), side(m[2]));
  },
};

const CHAIN_PAIRS = [[2, 5], [3, 5], [2, 7], [3, 7], [5, 7]] as const;
const CHAIN_PRIMES = [2, 3, 5, 7] as const;

export const indexChainTemplate: Template<McqQuestion> = {
  ...mcqMeta('index-chain-product', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c] = rng.shuffle(CHAIN_PRIMES);
    const k = rng.pick([2, 3, 4]);
    if (a === undefined || b === undefined || c === undefined || a ** k > 700) return null;
    const N = a ** k;
    return valueMcq(rng, {
      prompt: rich(`If ${a}ˣ = ${b}, ${b}ʸ = ${c} and ${c}ᶻ = ${N}, find the value of xyz.`),
      conventions: ['x, y and z are real numbers.'],
      hints: ['Put each equation into the next one, so that only powers of one base are left.'],
      working: [
        { title: 'First two', text: `${b}ʸ = ${c} becomes ${a}^(xy) = ${c}` },
        { title: 'All three', text: `${c}ᶻ = ${N} becomes ${a}^(xyz) = ${N} = ${pow(a, k)}` },
        { title: 'Equate the indices', text: `xyz = ${k}` },
      ],
      explanation: `Putting each equation into the next gives ${a}^(xyz) = ${pow(a, k)}, so xyz = ${k}.`,
      answer: whole(k),
      errors: [
        err(whole(1), 'Took the chain to close on itself.', `It would close only if ${c}ᶻ were ${a}; here it is ${pow(a, k)}.`, true),
        err(whole(N), `Gave the number ${N}.`, `${N} is the value of the power; xyz is its index.`),
        err(frac(1, k), 'Turned the answer upside down.', `${a}^(xyz) = ${pow(a, k)}, so the index is ${k}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /If (\d)ˣ = (\d), (\d)ʸ = (\d) and (\d)ᶻ = (\d+),/.exec(q.prompt.text);
    if (!m) return false;
    const L = (s: string | undefined) => Math.log(Number(s));
    return answerIs(q, (L(m[2]) / L(m[1])) * (L(m[4]) / L(m[3])) * (L(m[6]) / L(m[5])));
  },
};

export const equalPowersTemplate: Template<McqQuestion> = {
  ...mcqMeta('equal-powers-relation', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = rng.pick(CHAIN_PAIRS);
    const flip = rng.bool();
    const c = a * b;
    const z = flip ? '−z' : 'z';
    const last = flip ? `${c}^(−z)` : `${c}ᶻ`;
    const sign = flip ? '−' : '';
    const correct = `z = ${sign}xy/(x + y)`;
    return textMcq(rng, {
      prompt: rich(`If ${a}ˣ = ${b}ʸ = ${last}, with x, y and z not zero, which relation is true?`),
      conventions: ['x, y and z are non-zero real numbers.'],
      hints: ['Call the common value k.', `Then ${a} = k^(1/x) and ${b} = k^(1/y). Use ${a} × ${b} = ${c}.`],
      working: [
        { title: 'Common value', text: `${a} = k^(1/x), ${b} = k^(1/y), ${c} = k^(1/${z === 'z' ? 'z' : '(−z)'})` },
        { title: 'Multiply', text: `k^(1/x + 1/y) = k^(1/${z === 'z' ? 'z' : '(−z)'}), so 1/x + 1/y = ${sign}1/z` },
        { title: 'Rearrange', text: `(x + y)/(xy) = ${sign}1/z, so ${correct}` },
      ],
      explanation: `${a} × ${b} = ${c} turns the equal powers into 1/x + 1/y = ${sign}1/z, and so ${correct}.`,
      correct,
      errors: [
        err(`z = ${sign}(x + y)/(xy)`, 'Stopped at 1/z and forgot to turn it over.', '(x + y)/(xy) is the value of 1/z, not of z.', true),
        err(`z = ${flip ? '−(x + y)' : 'x + y'}`, 'Added the indices directly.', 'It is the reciprocals of the indices that add.'),
        err(`z = ${sign}xy`, 'Multiplied the indices.', `${a} × ${b} multiplies the bases; the reciprocals of the indices add.`),
        err(`z = ${flip ? '' : '−'}xy/(x + y)`, 'Got the sign of z wrong.', `The index on ${c} is ${z}, which fixes the sign.`),
      ],
    });
  }),
  verify(q) {
    const m = /If (\d+)ˣ = (\d+)ʸ = (\d+)(?:ᶻ|\^\((−)z\))/.exec(q.prompt.text);
    if (!m) return false;
    // Take a common value of 30 and work out x, y and z from it.
    const L = Math.log(30);
    const [x, y] = [L / Math.log(Number(m[1])), L / Math.log(Number(m[2]))];
    const z = (L / Math.log(Number(m[3]))) * (m[4] === '−' ? -1 : 1);
    const opt: Record<string, number> = {
      'z = xy/(x + y)': (x * y) / (x + y),
      'z = −xy/(x + y)': (-x * y) / (x + y),
    };
    const shown = opt[answerText(q)];
    return shown !== undefined && close(shown, z);
  },
};
