/**
 * Q12 templates on continuity at a point (c8) and on making a function continuous (c9). Each verify
 * reads the printed function and tests it numerically at the point.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { answerText } from '../shared/objective';
import { number, parse, pieces, pointOf, same } from './Q12.check';
import {
  AS_WRITTEN,
  err,
  exactMcq,
  fr,
  int,
  mcqMeta,
  poly,
  textMcq,
  times,
  whole,
  withRetries,
  type McqBody,
} from './Q12.shared';

const RANGE = ['Values of x', 'f(x)'];
const THREE = 'f is continuous at x = a when f(a) is defined, the left-hand and right-hand limits are equal, and that limit equals f(a).';

// ---------------------------------------------------------------- c8: continuity at a point

const IS_CONTINUOUS = 'f is continuous at this point';
const DIFFERS = 'The limit exists but differs from the value of f';
const JUMP = 'The limit does not exist, as the two sides differ';
const MISSING = 'The limit exists but f has no value here';

export const threeConditionsTemplate: Template<McqQuestion> = {
  ...mcqMeta('the-three-conditions', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 9);
    const l = rng.int(-4, 9);
    const gap = rng.pick([-3, -2, 2, 3, 4]);
    const kind = rng.pick(['continuous', 'differs', 'jump', 'missing'] as const);
    const r = kind === 'jump' ? l + gap : l;
    const v = kind === 'continuous' ? l : kind === 'differs' ? l + gap : kind === 'jump' ? rng.pick([l, r]) : null;
    const slip = (mistake: string, why: string) => ({ mistake, why });
    const options: Record<typeof kind, [string, Record<string, { mistake: string; why: string }>]> = {
      continuous: [
        IS_CONTINUOUS,
        {
          [DIFFERS]: slip('Compared the value with a number other than the limit.', `The limit and f(${a}) are both ${int(l)}.`),
          [JUMP]: slip('Took the two equal sides for different ones.', `Both sides give ${int(l)}.`),
          [MISSING]: slip('Overlooked the value given for f.', `f(${a}) is given as ${int(l)}.`),
        },
      ],
      differs: [
        DIFFERS,
        {
          [IS_CONTINUOUS]: slip('Stopped once the two sides agreed.', 'The limit must also equal the value of f.'),
          [JUMP]: slip('Took the odd value for a difference between the sides.', 'The two sides agree; only the value is different.'),
          [MISSING]: slip('Treated a wrong value as no value.', `f(${a}) is defined; it is just not ${int(l)}.`),
        },
      ],
      jump: [
        JUMP,
        {
          [IS_CONTINUOUS]: slip('Compared the value of f with one side only.', 'Both sides have to match the value.'),
          [DIFFERS]: slip('Took one side as the limit.', 'A limit needs both sides to agree.'),
          [MISSING]: slip('Overlooked the value given for f.', `f(${a}) is given as ${int(v ?? 0)}.`),
        },
      ],
      missing: [
        MISSING,
        {
          [IS_CONTINUOUS]: slip('Stopped once the two sides agreed.', `f(${a}) must exist as well.`),
          [DIFFERS]: slip('Took a missing value as a different value.', `f(${a}) has no value at all.`),
          [JUMP]: slip('Took the missing value to mean no limit.', 'A limit does not need a value at the point.'),
        },
      ],
    };
    const [correct, wrongs] = options[kind];
    const entries = Object.entries(wrongs);
    return textMcq(rng, {
      prompt: rich(`The table describes a function f at x = ${a}. Which statement is true at this point?`, [
        table(['Left-hand limit', 'Right-hand limit', `f(${a})`], [[int(l), int(r), v === null ? 'not defined' : int(v)]]),
      ]),
      conventions: [THREE],
      hints: ['Test in order: is f(a) defined, do the two sides agree, and does the limit equal f(a)?'],
      working: [
        { title: 'Value', text: v === null ? `f(${a}) is not defined` : `f(${a}) = ${int(v)}` },
        { title: 'Sides', text: l === r ? `Both are ${int(l)}, so the limit is ${int(l)}` : `${int(l)} and ${int(r)} differ` },
      ],
      explanation: `Exactly one statement fits the table: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}.`,
      correct,
      errors: entries.map(([value, s], i) => err(value, s.mistake, s.why, ...(i === 0 ? ([true] as const) : []))),
    });
  }),
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows[0] ?? [];
    const [l, r] = [number(row[0] ?? ''), number(row[1] ?? '')];
    const value = row[2] === 'not defined' ? null : number(row[2] ?? '');
    const truth = l !== r ? JUMP : value === null ? MISSING : value === l ? IS_CONTINUOUS : DIFFERS;
    return answerText(q) === truth;
  },
};

const orderTwo = (r: number, s: number) => (r < s ? [r, s] : [s, r]) as [number, number];

export const discontinuityPointsTemplate: Template<McqQuestion> = {
  ...mcqMeta('points-of-discontinuity', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.int(1, 9);
    const c = rng.int(1, 5);
    const top = poly([c, 0, b]);
    const conventions = ['A quotient of two polynomials is continuous wherever its denominator is not 0.', AS_WRITTEN];
    const hints = ['The top never reaches 0. Find where the bottom does.'];
    const ask = (bottom: string) => rich(`At which points is f(x) = (${top})/(${bottom}) discontinuous?`);
    const two = (u: number, w: number) => `x = ${int(u)} and x = ${int(w)} only`;
    const one = (u: number) => `x = ${int(u)} only`;
    const none = 'At no point';
    const shape = rng.pick(['two', 'two', 'two', 'repeated', 'none'] as const);
    if (shape === 'none') {
      const n = rng.pick([2, 3, 4, 5]);
      const bottom = poly([1, 0, n * n]);
      const asSquares = `Took ${bottom} as a difference of squares`;
      return exactMcq(rng, {
        prompt: ask(bottom),
        conventions,
        hints,
        working: [
          { title: 'The bottom', text: `x² is 0 or more, so ${bottom} is at least ${n * n}` },
          { title: 'Zeros', text: 'The bottom is never 0' },
        ],
        explanation: `${bottom} is never 0, so the quotient has a value and joins up at every x.`,
        answer: none,
        errors: [
          err(two(-n, n), `${asSquares}.`, 'A sum of two squares does not factor that way; it is never 0.', true),
          err(one(n), `${asSquares} and kept the root ${n}.`, 'The bottom is never 0.'),
          err(one(-n), `${asSquares} and kept the root ${int(-n)}.`, 'The bottom is never 0.'),
        ],
      });
    }
    if (shape === 'repeated') {
      const r = rng.pick([-4, -3, -2, 2, 3, 4, 5]);
      const bottom = poly([1, -2 * r, r * r]);
      return exactMcq(rng, {
        prompt: ask(bottom),
        conventions,
        hints,
        working: [
          { title: 'Factor the bottom', text: `${bottom} = (${poly([1, -r])})²` },
          { title: 'Zeros', text: `x = ${int(r)}, which is the only one` },
        ],
        explanation: `The bottom is a perfect square, so it is 0 at x = ${int(r)} and nowhere else.`,
        answer: one(r),
        errors: [
          err(one(-r), 'Read the zero off the factor with its sign changed.', `x − k = 0 at x = k. The factor here gives ${int(r)}.`, true),
          err(two(Math.min(r, -r), Math.max(r, -r)), `Took the bottom as x² − ${r * r}.`, `The bottom has a middle term, so it is (${poly([1, -r])})².`),
          err(none, 'Took every fraction of polynomials as continuous.', 'That holds only where the denominator is not 0.'),
        ],
      });
    }
    const [r, s] = orderTwo(rng.pick([-4, -3, -2, 1, 2, 3]), rng.pick([-1, 4, 5, 6, 7]));
    if (r === s || r + s === 0) return null;
    const bottom = poly([1, -(r + s), r * s]);
    const [m, n] = orderTwo(-r, -s);
    return exactMcq(rng, {
      prompt: ask(bottom),
      conventions,
      hints,
      working: [
        { title: 'Factor the bottom', text: `${bottom} = (${poly([1, -r])})(${poly([1, -s])})` },
        { title: 'Zeros', text: `x = ${int(r)} and x = ${int(s)}` },
      ],
      explanation: `f has no value where the denominator is 0, so it fails the first condition at x = ${int(r)} and x = ${int(s)}, and only there.`,
      answer: two(r, s),
      errors: [
        err(two(m, n), 'Read the zeros off the factors with their signs changed.', `x − k = 0 at x = k. The factors here give ${int(r)} and ${int(s)}.`, true),
        err(one(r), 'Stopped after one root.', 'The bottom is 0 at both roots.'),
        err(one(s), 'Stopped after one root.', 'The bottom is 0 at both roots.'),
        err(none, 'Took every fraction of polynomials as continuous.', 'That holds only where the denominator is not 0.'),
      ],
    });
  }),
  verify(q) {
    const m = /f\(x\) = (.+) discontinuous/.exec(q.prompt.text);
    if (m === null) return false;
    const f = parse(m[1] ?? '');
    const bad: number[] = [];
    for (let x = -12; x <= 12; x++) if (!pointOf(f, x).continuous) bad.push(x);
    const shown = bad.length === 0 ? 'At no point' : `x = ${bad.map(int).join(' and x = ')} only`;
    return answerText(q) === shown;
  },
};

export const oneContinuousTemplate: Template<McqQuestion> = {
  ...mcqMeta('pick-the-continuous-function', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 4, 5, 6, 7, 8, 9]);
    const k = rng.int(2, 7);
    const fn = (t: string) => `f(x) = ${t}`;
    const correct = fn(rng.pick([`|x − ${a}|`, `${k}|x − ${a}| + 1`, `(x − ${a})²`, `(x + ${k})/(x + ${a})`]));
    return textMcq(rng, {
      prompt: rich(`Exactly one of these functions is continuous at x = ${a}. Which one?`),
      conventions: [AS_WRITTEN],
      hints: ['For each function ask: is there a value at the point, and do both sides lead to it?'],
      working: [
        { title: 'Test', text: `${correct}: the value at x = ${a} exists, and both sides lead to it` },
        { title: 'The others', text: 'Each of the others has no value at the point' },
      ],
      explanation: `A function with x − ${a} below the line has no value at x = ${a}, even when a factor cancels. The function without that has a value and joins up.`,
      correct,
      errors: [
        err(fn(`(${poly([1, 0, -a * a])})/(x − ${a})`), `Cancelled the factor and tested x + ${a}.`, `The function as written has no value at x = ${a}, though its limit exists.`, true),
        err(fn(`|x − ${a}|/(x − ${a})`), 'Took the modulus as harmless.', `The two sides lead to −1 and 1, and the function has no value at x = ${a}.`),
        err(fn(`${k}/(x − ${a})`), 'Overlooked the 0 below the line.', 'The values run away on both sides of the point.'),
      ],
    });
  }),
  verify(q) {
    const a = Number(/at x = (\d+)\./.exec(q.prompt.text)?.[1]);
    const right = q.options.filter((o) => pointOf(parse(o.text.replace('f(x) = ', '')), a).continuous);
    return right.length === 1 && right[0]?.id === q.answer;
  },
};

export const whichJoinTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-join-breaks', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const u = rng.int(1, 4);
    const v = u + rng.int(2, 4);
    const [m, c] = [rng.pick([-2, 1, 2, 3, 4]), rng.int(-4, 6)];
    const atU = m * u + c;
    const atV = m * v + c;
    const kind = rng.pick(['u', 'v', 'both', 'neither'] as const);
    const shiftU = kind === 'v' || kind === 'neither' ? 0 : rng.pick([-3, -2, 2, 3, 4]);
    const shiftV = kind === 'u' || kind === 'neither' ? 0 : rng.pick([-4, -2, 2, 3, 5]);
    const low = rng.int(2, 3);
    const high = rng.pick([-2, 1, 2, 3, 5]);
    if (high === m || low === m || high === low) return null;
    const c1 = atU + shiftU - low * u;
    const c3 = atV + shiftV - high * v;
    const [first, last] = [poly([low, c1]), poly([high, c3])];
    const outerGap = (x: number) => low * x + c1 - (high * x + c3);
    if (kind === 'neither' && (outerGap(u) === 0 || outerGap(v) === 0)) return null;
    const mid = poly([m, c]);
    const [onlyU, onlyV] = [`At x = ${u} only`, `At x = ${v} only`];
    const both = 'At both points';
    const neither = 'At neither point';
    const said = (l: number, r: number) => `Left ${int(l)}, right ${int(r)}`;
    const assumed = err(neither, 'Assumed a function given in parts joins up.', 'Each join has to be tested.', true);
    const everyJoin = err(both, 'Took every change of formula as a break.', 'A change of formula is no break when the values meet.');
    const swapped = err(kind === 'u' ? onlyV : onlyU, 'Swapped the two joins.', 'Test each join with its own two formulas.');
    const answer = kind === 'u' ? onlyU : kind === 'v' ? onlyV : kind === 'both' ? both : neither;
    const outer = (x: number, shown: string) =>
      err(shown, `Compared the first and last formulas at x = ${x}.`, `At x = ${x} the middle formula is one of the two that meet.`);
    return exactMcq(rng, {
      prompt: rich(`A function f is defined in parts as shown. At which of x = ${u} and x = ${v} is f discontinuous?`, [
        table(RANGE, [[`x ≤ ${u}`, first], [`${u} < x ≤ ${v}`, mid], [`x > ${v}`, last]]),
      ]),
      conventions: [THREE],
      hints: ['At each join, put the point into the formula on each side and compare.'],
      working: [
        { title: `Join at ${u}`, text: said(atU + shiftU, atU) },
        { title: `Join at ${v}`, text: said(atV, atV + shiftV) },
      ],
      explanation: 'Each formula is a polynomial, so trouble can come only at a join. A join breaks exactly when the two formulas give different values there.',
      answer,
      errors:
        kind === 'both'
          ? [
              assumed,
              err(onlyU, `Tested x = ${u} and stopped.`, `x = ${v} needs its own test.`),
              err(onlyV, `Tested x = ${v} and skipped x = ${u}.`, `x = ${u} needs its own test.`),
            ]
          : kind === 'neither'
            ? [{ ...everyJoin, key: true as const }, outer(u, onlyU), outer(v, onlyV)]
            : [assumed, everyJoin, swapped],
    });
  }),
  verify(q) {
    const f = pieces(q);
    const m = /of x = (\d+) and x = (\d+) is/.exec(q.prompt.text);
    const [u, v] = [Number(m?.[1]), Number(m?.[2])];
    const [bu, bv] = [!pointOf(f, u).continuous, !pointOf(f, v).continuous];
    const truth = bu && bv ? 'At both points' : bu ? `At x = ${u} only` : bv ? `At x = ${v} only` : 'At neither point';
    return answerText(q) === truth;
  },
};

// ---------------------------------------------------------------- c9: making a function continuous

export const missingValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('value-that-fills-the-gap', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([-4, -2, 2, 3, 4, 5, 6]);
    const s = rng.pick([-5, -3, -1, 1, 2, 7]);
    if (r === s || r === -s) return null;
    const top = poly([1, -(r + s), r * s]);
    const factor = poly([1, -r]);
    const other = poly([1, -s]);
    const answer = r - s;
    if (answer === 0) return null;
    return exactMcq(rng, {
      prompt: rich(`f(x) = (${top})/(${factor}) when x is not ${int(r)}, and f(${int(r)}) = k. f is continuous at x = ${int(r)}. Find k.`),
      conventions: [THREE],
      hints: [`For continuity k must equal the limit at x = ${int(r)}.`],
      working: [
        { title: 'Factor', text: `(${factor})(${other})/(${factor}) = ${other}` },
        { title: 'Limit', text: `${int(r)} ${s < 0 ? `+ ${-s}` : `− ${s}`} = ${int(answer)}` },
      ],
      explanation: `Near x = ${int(r)} the function equals ${other}, so its limit is ${int(answer)}. Giving k that value fills the gap.`,
      answer: whole(answer),
      errors: [
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; the limit gives the value needed.', true),
        err(whole(r + s), 'Changed the sign inside the leftover factor.', `The factor left is ${other}.`),
        err(whole(s - r), 'Changed the sign of the limit.', `${other} is worked out at x = ${int(r)}.`),
        err(whole(r), `Gave the point x = ${int(r)} itself.`, 'The value needed is the limit of f, not the point.'),
      ],
    });
  }),
  verify(q) {
    const m = /f\(x\) = (.+) when x is not (−?\d+),/.exec(q.prompt.text);
    if (m === null) return false;
    const r = number(m[2] ?? '');
    const lim = pointOf(parse(m[1] ?? ''), r).limit;
    return lim !== null && same(number(answerText(q)), lim);
  },
};

export const joinConstantTemplate: Template<McqQuestion> = {
  ...mcqMeta('constant-that-joins-two-parts', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 5);
    const k = rng.pick([-3, -2, 2, 3, 4, 5, 6]);
    const p = rng.pick([-7, -4, -1, 2, 3, 5]);
    const q = rng.int(1, 3);
    const r = k * a + p - q * a * a;
    if (r === 0) return null;
    const rhs = q * a * a + r;
    const below = poly([q, 0, r]);
    return exactMcq(rng, {
      prompt: rich(`f is continuous at x = ${a}. Find the constant k.`, [
        table(RANGE, [[`x ≤ ${a}`, `kx ${p < 0 ? '−' : '+'} ${Math.abs(p)}`], [`x > ${a}`, below]]),
      ]),
      conventions: [THREE],
      hints: [`Continuity makes the two formulas equal at x = ${a}.`],
      working: [
        { title: 'Right side', text: `${q === 1 ? '' : `${q} × `}${a}² ${r < 0 ? '−' : '+'} ${Math.abs(r)} = ${int(rhs)}` },
        { title: 'Equate', text: `${a}k ${p < 0 ? '−' : '+'} ${Math.abs(p)} = ${int(rhs)}` },
        { title: 'Solve', text: `${a}k = ${int(rhs - p)}, so k = ${int(k)}` },
      ],
      explanation: `Both formulas must reach the same value at x = ${a}, and that one equation fixes k.`,
      answer: whole(k),
      errors: [
        err(fr(q * 2 * a + r - p, a), 'Doubled instead of squaring.', `${a}² is ${a * a}.`, true),
        err(fr(rhs, a), `Left out the ${int(p)} in the first formula.`, 'It has to be moved across.'),
        err(fr(rhs + p, a), `Moved ${int(p)} across without changing its sign.`, 'A term changes sign when it crosses the equals sign.'),
        err(whole(rhs - p), `Forgot to divide by ${a}.`, `The equation gives ${a}k, not k.`),
      ],
    });
  }),
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows ?? [];
    const a = number((row[0]?.[0] ?? '').replace('x ≤ ', ''));
    const k = number(answerText(q));
    const left = parse((row[0]?.[1] ?? '').replace('kx', `${k < 0 ? `(${k})`.replace('-', '−') : k}x`));
    return same(left(a), parse(row[1]?.[1] ?? '')(a));
  },
};

const pair = (a: number, b: number) => `a = ${int(a)}, b = ${int(b)}`;

export const twoConstantsTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-constants-at-two-joins', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const u = rng.int(1, 3);
    const v = u + rng.int(1, 3);
    const a = rng.pick([-3, -2, 2, 3, 4, 5]);
    const b = rng.pick([-6, -4, -1, 1, 3, 7]);
    const P = a * u + b;
    const Q = a * v + b;
    const c1 = P - u * u;
    const c3 = Q - 2 * v;
    if (c1 === 0 || c3 === 0) return null;
    const first = poly([1, 0, c1]);
    const last = poly([2, c3]);
    const b2 = Q + a * u;
    return exactMcq(rng, {
      prompt: rich('f is continuous at both joins. Find the constants a and b.', [
        table(RANGE, [[`x < ${u}`, first], [`${u} ≤ x ≤ ${v}`, 'ax + b'], [`x > ${v}`, last]]),
      ]),
      conventions: ['f is continuous at a join when the formulas on the two sides give the same value there.', 'Each option gives both constants, and both must be right.'],
      hints: ['Each join gives one equation in a and b. Subtract one from the other.'],
      working: [
        { title: `Join at ${u}`, text: `${times(u, 'a')} + b = ${int(P)}` },
        { title: `Join at ${v}`, text: `${times(v, 'a')} + b = ${int(Q)}` },
        { title: 'Subtract', text: `${times(v - u, 'a')} = ${int(Q - P)}, so ${v - u === 1 ? '' : `a = ${int(a)} and `}b = ${int(b)}` },
      ],
      explanation: `At each join the middle line must reach the value of the outer formula, which gives two equations and fixes both constants.`,
      answer: pair(a, b),
      errors: [
        err(pair(-a, b2), 'Matched the middle line to the wrong outer formula at each join.', `At x = ${u} the line meets the formula for x < ${u}.`, true),
        err(pair(a, P + a * u), `Found a, then added ${int(a)} × ${u} when finding b.`, `b = ${int(P)} − ${times(u, 'a')}.`),
        err(pair(a, -b), 'Found a, then changed the sign of b.', 'Put a back into either equation and keep the signs.'),
        err(pair(a, Q - a * u), `Found a, then used the value at x = ${v} with x = ${u}.`, 'Each join pairs its own x with its own value.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const m = /^a = (−?\d+), b = (−?\d+)$/.exec(answerText(q));
    const j = /^(\d+) ≤ x ≤ (\d+)$/.exec(rows[1]?.[0] ?? '');
    if (m === null || j === null) return false;
    const [a, b, u, v] = [number(m[1] ?? ''), number(m[2] ?? ''), Number(j[1]), Number(j[2])];
    return same(a * u + b, parse(rows[0]?.[1] ?? '')(u)) && same(a * v + b, parse(rows[2]?.[1] ?? '')(v));
  },
};

