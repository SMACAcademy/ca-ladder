/**
 * Q12 templates on the meaning of a limit (c1), the rules (c2), cancelling a factor (c3) and
 * rationalising (c4). Each verify reads the printed question and tests the limit numerically.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { answerText } from '../shared/objective';
import { answerStates, asked, checkPrintedLimit, limitAsked, number, parse, pieces } from './Q12.check';
import {
  FINITE,
  NO_LIMIT,
  ROOT,
  SIDES,
  err,
  exactMcq,
  fr,
  int,
  lim,
  mcqMeta,
  poly,
  reduced,
  val,
  whole,
  withRetries,
  type McqBody,
} from './Q12.shared';

/** A decimal printed with a true minus sign. */
const dec = (v: number) => (v < 0 ? `−${(-v).toFixed(3)}` : v.toFixed(3));
const CASES = ['Values of x', 'f(x)'];
const signed = (n: number) => (n < 0 ? `(${int(n)})` : `${n}`);

// ---------------------------------------------------------------- c1: the meaning of a limit

export const oneSidedTemplate: Template<McqQuestion> = {
  ...mcqMeta('left-or-right-limit', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 5);
    const [p, q] = [rng.pick([-3, -2, 2, 3, 4, 5]), rng.int(-6, 6)];
    const [r, s] = [rng.int(2, 4), rng.int(-6, 8)];
    const left = p * a + q;
    const right = r * a * a + s;
    const v = rng.int(-5, 12);
    if (left === right || v === left || v === right || (left + right) % 2 !== 0) return null;
    const below = rng.bool();
    const side = below ? '⁻' : '⁺';
    const asked_ = below ? left : right;
    const other = below ? right : left;
    const formula = below ? poly([p, q]) : poly([r, 0, s]);
    return exactMcq(rng, {
      prompt: rich(
        `A function f is defined in parts as shown. Find ${lim(a, 'f(x)', side)}.`,
        [table(CASES, [[`x < ${a}`, poly([p, q])], [`x = ${a}`, int(v)], [`x > ${a}`, poly([r, 0, s])]])],
      ),
      conventions: [SIDES],
      hints: [below ? `x stays below ${a}, so use the formula for x < ${a}.` : `x stays above ${a}, so use the formula for x > ${a}.`],
      working: [
        { title: 'Choose the part', text: `On this side f(x) = ${formula}` },
        { title: 'Let x reach the point', text: `The formula comes to ${int(asked_)} at x = ${a}` },
      ],
      explanation: `A one-sided limit looks only at values on that side, so it uses the formula ${formula}. The value f(${a}) = ${int(v)} plays no part.`,
      answer: whole(asked_),
      errors: [
        err(whole(other), 'Used the formula for the other side.', `That is the limit from the ${below ? 'right' : 'left'}.`, true),
        err(whole(v), `Gave the value f(${a}).`, 'A limit is about values near the point, not at it.'),
        err(fr(left + right, 2), 'Averaged the left-hand and right-hand limits.', 'The question asks for one side only.'),
      ],
    });
  }),
  verify(q) {
    const { at, side } = asked(q);
    return answerStates(q, limitAsked(pieces(q), at, side));
  },
};

export const tableTemplate: Template<McqQuestion> = {
  ...mcqMeta('limit-from-a-table', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const m = rng.pick([-4, -3, -2, 2, 3, 4, 5, 6]);
    const c = rng.int(-5, 9);
    const L = m * a + c;
    const jump = rng.pick([0, 0, -4, 4, 6]);
    const R = L + jump;
    if (L === a || L === 0 || R === a || R === 0) return null;
    const hasValue = rng.bool();
    const d = L + rng.pick([-4, -3, 3, 5, 7]);
    if (d === a || d === R) return null;
    const fromLeft = (x: number) => dec(m * x + c);
    const fromRight = (x: number) => dec(m * x + c + jump);
    const [lo, hi] = [fromLeft(a - 0.001), fromRight(a + 0.001)];
    const entry = hasValue ? int(d) : 'not defined';
    const prompt = rich(`The table shows f(x) for values of x near ${a}. Find ${lim(a, 'f(x)')}.`, [
      table(
        ['x', (a - 0.01).toFixed(2), (a - 0.001).toFixed(3), `${a}`, (a + 0.001).toFixed(3), (a + 0.01).toFixed(2)],
        [['f(x)', fromLeft(a - 0.01), lo, entry, hi, fromRight(a + 0.01)]],
      ),
    ]);
    const conventions = ['The values keep to the same steady pattern as x comes closer on each side.', FINITE];
    const hints = ['Follow the f(x) row inward from both ends, and ignore the entry at the point itself.'];
    const working = [
      { title: 'From the left', text: `${fromLeft(a - 0.01)}, then ${lo}: closing in on ${int(L)}` },
      { title: 'From the right', text: `${fromRight(a + 0.01)}, then ${hi}: closing in on ${int(R)}` },
    ];
    if (jump !== 0) {
      return exactMcq(rng, {
        prompt,
        conventions,
        hints,
        working,
        explanation: `The left side closes in on ${int(L)} and the right side on ${int(R)}. They differ, so the limit does not exist.`,
        answer: NO_LIMIT,
        errors: [
          err(whole(L), 'Followed the left side only.', 'Both sides must close in on the same number.', true),
          err(whole(R), 'Followed the right side only.', 'Both sides must close in on the same number.'),
          err(fr(L + R, 2), 'Averaged the two sides.', 'Unequal one-sided limits are not averaged.'),
          err(`${a}`, 'Gave the number x approaches.', 'The limit is what f(x) approaches.'),
        ],
      });
    }
    return exactMcq(rng, {
      prompt,
      conventions,
      hints,
      working,
      explanation: `Both sides close in on ${int(L)}, so the limit is ${int(L)}. What happens at x = ${a} itself does not change it.`,
      answer: whole(L),
      errors: hasValue
        ? [
            err(int(d), `Read the entry at x = ${a}.`, 'That is the value f(a), and a limit looks at values near the point.', true),
            err(`${a}`, 'Gave the number x approaches.', 'The limit is what f(x) approaches.'),
            err(lo, 'Stopped at the last printed value on the left.', 'That value is near the limit, not the limit.'),
            err(hi, 'Stopped at the last printed value on the right.', 'That value is near the limit, not the limit.'),
          ]
        : [
            err(`${a}`, 'Gave the number x approaches.', 'The limit is what f(x) approaches.', true),
            err(NO_LIMIT, `Took the gap at x = ${a} to mean no limit.`, 'A limit does not need a value at the point.'),
            err(lo, 'Stopped at the last printed value on the left.', 'That value is near the limit, not the limit.'),
            err(hi, 'Stopped at the last printed value on the right.', 'That value is near the limit, not the limit.'),
          ],
    });
  }),
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows[0] ?? [];
    const [lo, hi] = [number(row[2] ?? ''), number(row[4] ?? '')];
    // A step between neighbours is under 0.1, so a wider gap across the point is a jump.
    if (Math.abs(hi - lo) > 1) return answerText(q) === NO_LIMIT;
    return answerText(q) !== NO_LIMIT && Math.abs(number(answerText(q)) - (lo + hi) / 2) < 1e-9;
  },
};

export const modulusStepTemplate: Template<McqQuestion> = {
  ...mcqMeta('modulus-over-its-inside', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 9);
    const k = rng.int(2, 9);
    const expr = `${k}|x − ${a}|/(x − ${a})`;
    const side = rng.pick(['⁻', '⁺', ''] as const);
    const working = [
      { title: 'Above the point', text: `x > ${a}: |x − ${a}| = x − ${a}, so f(x) = ${k}` },
      { title: 'Below the point', text: `x < ${a}: |x − ${a}| = −(x − ${a}), so f(x) = −${k}` },
    ];
    const common = {
      prompt: rich(`Find ${lim(a, expr, side)}.`),
      conventions: [SIDES, FINITE],
      hints: [`Write |x − ${a}| without the bars on each side of ${a}.`],
      working,
    };
    if (side === '') {
      return exactMcq(rng, {
        ...common,
        explanation: `The left-hand limit is −${k} and the right-hand limit is ${k}. They differ, so the limit does not exist.`,
        answer: NO_LIMIT,
        errors: [
          err(whole(k), 'Gave the right-hand limit only.', 'Both sides must agree.', true),
          err(whole(-k), 'Gave the left-hand limit only.', 'Both sides must agree.'),
          err(whole(0), 'Averaged the two one-sided limits.', 'Unequal one-sided limits are not averaged.'),
        ],
      });
    }
    const v = side === '⁺' ? k : -k;
    return exactMcq(rng, {
      ...common,
      explanation: `On this side the modulus opens with a ${v > 0 ? 'plus' : 'minus'} sign and x − ${a} cancels, leaving ${int(v)}.`,
      answer: whole(v),
      errors: [
        err(whole(-v), 'Opened the modulus with the wrong sign.', `Here x is ${v > 0 ? 'above' : 'below'} ${a}, so x − ${a} is ${v > 0 ? 'positive' : 'negative'}.`, true),
        err(whole(0), 'Took 0/0 as 0.', 'Open the modulus and cancel before letting x reach the point.'),
        err(NO_LIMIT, 'Used the two-sided test on a one-sided limit.', 'One side is asked for, and it has one value.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const piecewiseLimitTemplate: Template<McqQuestion> = {
  ...mcqMeta('limit-of-a-function-in-parts', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 6);
    const [p, r] = [rng.int(2, 6), rng.pick([-3, -2, 1, 2, 3, 7])];
    const q = rng.int(-5, 7);
    const left = p * a + q;
    const meets = rng.bool();
    const right = meets ? left : left + rng.pick([-4, -3, -2, 2, 3, 4]);
    const s = right - r * a;
    if (p === r || (p === 3 && r === 2)) return null;
    const v = left + rng.pick([-5, -3, 3, 5, 6]);
    if (v === right) return null;
    const prompt = rich(`A function f is defined in parts as shown. Find ${lim(a, 'f(x)')}.`, [
      table(CASES, [[`x < ${a}`, poly([p, q])], [`x = ${a}`, int(v)], [`x > ${a}`, poly([r, s])]]),
    ]);
    const working = [
      { title: 'Left-hand limit', text: `${poly([p, q])} comes to ${int(left)} at x = ${a}` },
      { title: 'Right-hand limit', text: `${poly([r, s])} comes to ${int(right)} at x = ${a}` },
    ];
    if (meets) {
      return exactMcq(rng, {
        prompt,
        conventions: [FINITE],
        hints: ['Work out both one-sided limits. The value at the point is not part of the limit.'],
        working: [...working, { title: 'Compare', text: `Both are ${int(left)}, so the limit is ${int(left)}` }],
        explanation: `The two sides agree at ${int(left)}. The different value f(${a}) = ${int(v)} would matter for continuity, not for the limit.`,
        answer: whole(left),
        errors: [
          err(whole(v), `Gave the value f(${a}).`, 'A limit looks at values near the point, not at it.', true),
          err(NO_LIMIT, `Took a value f(${a}) different from the sides to mean no limit.`, 'The limit needs only the two sides to agree.'),
          err(fr(left + v, 2), `Averaged the one-sided limit with f(${a}).`, 'The value at the point is left out altogether.'),
          err(whole(2 * left), 'Added the two one-sided limits.', 'When they agree, the limit is that common value.'),
        ],
      });
    }
    return exactMcq(rng, {
      prompt,
      conventions: [FINITE],
      hints: ['Work out both one-sided limits and compare them.'],
      working: [...working, { title: 'Compare', text: `${int(left)} and ${int(right)} differ, so there is no limit` }],
      explanation: `The left-hand limit ${int(left)} and the right-hand limit ${int(right)} differ, so the limit does not exist, whatever f(${a}) is.`,
      answer: NO_LIMIT,
      errors: [
        err(whole(left), 'Gave the left-hand limit only.', 'Both sides must agree.', true),
        err(whole(right), 'Gave the right-hand limit only.', 'Both sides must agree.'),
        err(whole(v), `Gave the value f(${a}).`, 'The value at the point cannot settle a limit.'),
        err(fr(left + right, 2), 'Averaged the two one-sided limits.', 'Unequal one-sided limits are not averaged.'),
      ],
    });
  }),
  verify(q) {
    const { at, side } = asked(q);
    return answerStates(q, limitAsked(pieces(q), at, side));
  },
};

export const modulusRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('ratio-with-modulus-at-zero', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q, r] = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9)];
    if (q === r) return null;
    const right = fr(p, q - r);
    const left = fr(p, q + r);
    if (right === null || left === null) return null;
    const expr = `(x² + ${p}|x|)/(${q}|x| − ${r}x)`;
    const side = rng.pick(['⁻', '⁺', ''] as const);
    const conv = [SIDES, FINITE];
    const hint = 'For x above 0, |x| = x. For x below 0, |x| = −x. Then x cancels, and the x left from x² goes to 0.';
    const above = { title: 'Above 0', text: `(x² + ${p}x)/(${q}x − ${r}x) = (x + ${p})/(${q} − ${r}), which comes to ${val(right)}` };
    const beneath = { title: 'Below 0', text: `(x² − ${p}x)/(−${q}x − ${r}x) = (x − ${p})/(−${q} − ${r}), which comes to ${val(left)}` };
    const dropped = err(fr(p, q), 'Dropped the x term below.', 'That term is the same size as |x| and does not vanish after dividing by x.');
    const prompt = rich(`Find ${lim(0, expr, side)}.`);
    if (side === '') {
      return exactMcq(rng, {
        prompt,
        conventions: conv,
        hints: [hint],
        working: [above, beneath],
        explanation: `The right-hand limit ${val(right)} and the left-hand limit ${val(left)} differ, so the limit does not exist.`,
        answer: NO_LIMIT,
        errors: [
          err(right, 'Took x as positive and gave the right-hand limit.', 'x comes to 0 from both sides.', true),
          err(left, 'Gave the left-hand limit only.', 'Both sides must agree.'),
          dropped,
        ],
      });
    }
    const below = side === '⁻';
    return exactMcq(rng, {
      prompt,
      conventions: conv,
      hints: [hint],
      working: [below ? beneath : above],
      explanation: below
        ? `Below 0, |x| = −x changes the signs in the fraction, which gives ${val(left)}.`
        : `Above 0, |x| = x, which gives ${val(right)}.`,
      answer: below ? left : right,
      errors: below
        ? [
            err(right, 'Opened |x| as x.', 'x is negative on this side, so |x| = −x.', true),
            err(fr(-p, q + r), 'Opened |x| as x on top only.', 'The modulus on top is −x as well.'),
            dropped,
            err(whole(0), 'Took 0/0 as 0.', 'Open the modulus and cancel x before letting x reach 0.'),
          ]
        : [
            err(left, 'Opened |x| as −x.', 'x is positive on this side, so |x| = x.', true),
            err(fr(-p, q - r), 'Opened |x| as −x on top only.', 'The modulus on top is x as well.'),
            dropped,
            err(whole(0), 'Took 0/0 as 0.', 'Open the modulus and cancel x before letting x reach 0.'),
          ],
    });
  }),
  verify: checkPrintedLimit,
};

// ---------------------------------------------------------------- c2: rules and substitution

export const substitutePolynomialTemplate: Template<McqQuestion> = {
  ...mcqMeta('substitute-in-a-polynomial', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6]);
    const [p, q, r] = [rng.int(2, 5), rng.pick([-7, -5, -3, -2, 2, 3, 4, 6]), rng.pick([-9, -6, -4, -1, 1, 5, 7, 8])];
    const answer = p * a * a + q * a + r;
    const expr = `(${poly([p, q, r])})`;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(a, expr)}.`),
      conventions: ['A polynomial has the limit given by putting x = a.'],
      hints: [`Nothing goes wrong at x = ${int(a)}, so put it in. Square first.`],
      working: [
        { title: 'Substitute', text: `${p} × ${signed(a)}² + ${signed(q)} × ${signed(a)} + ${signed(r)}` },
        { title: 'Work out', text: `${int(p * a * a)} + ${signed(q * a)} + ${signed(r)} = ${int(answer)}` },
      ],
      explanation: `A polynomial has no break, so its limit at ${int(a)} is its value there, ${int(answer)}.`,
      answer: whole(answer),
      errors: [
        err(whole(p * 2 * a + q * a + r), 'Doubled x instead of squaring it.', `${signed(a)}² is ${a * a}, not ${int(2 * a)}.`, true),
        err(whole(p * a * a + q * a), 'Left out the constant term.', `The limit of the constant ${int(r)} is ${int(r)}, and it stays in the sum.`),
        err(whole(p * a * a - q * a + r), 'Changed the sign of the x term.', `That term is ${signed(q)} × ${signed(a)} = ${int(q * a)}.`),
        err(whole(p + q + r), 'Added the coefficients.', 'That is the value at x = 1.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const substituteQuotientTemplate: Template<McqQuestion> = {
  ...mcqMeta('substitute-in-a-quotient', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const [p, q, r, s] = [rng.int(2, 6), rng.pick([-5, -3, -1, 1, 2, 7]), rng.int(2, 6), rng.pick([-6, -4, -1, 1, 3, 5])];
    const top = p * a + q;
    const bottom = r * a + s;
    if (top === 0 || bottom === 0 || p === r) return null;
    const answer = fr(top, bottom);
    if (answer === null) return null;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(a, `(${poly([p, q])})/(${poly([r, s])})`)}.`),
      conventions: ['The limit of a quotient is the quotient of the limits when the limit below is not 0.'],
      hints: [`Check the denominator at x = ${a} first. It is not 0, so substitute.`],
      working: [
        { title: 'Top', text: `${p} × ${a} + ${signed(q)} = ${int(top)}` },
        { title: 'Bottom', text: `${r} × ${a} + ${signed(s)} = ${int(bottom)}` },
        { title: 'Quotient', text: reduced(top, bottom, answer) },
      ],
      explanation: `The denominator is ${int(bottom)} at x = ${a}, not 0, so the quotient rule applies directly.`,
      answer,
      errors: [
        err(fr(bottom, top), 'Turned the fraction upside down.', 'The top limit goes on top.', true),
        err(fr(p, r), 'Cancelled x and kept the coefficients.', 'x cannot be cancelled from a sum.'),
        err(whole(top), 'Stopped at the limit of the top.', 'The limit below still has to divide it.'),
        err(whole(top - bottom), 'Subtracted the limits.', 'A quotient divides them.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

const givenLimits = (a: number, l: number, m: number) =>
  `As x→${a}, f(x) has the limit ${l} and g(x) has the limit ${m}.`;

export const rulesTemplate: Template<McqQuestion> = {
  ...mcqMeta('rules-on-given-limits', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 9);
    const [l, m] = [rng.int(2, 9), rng.int(2, 9)];
    const p = rng.int(2, 5);
    const q = rng.int(2, 5);
    if (l === m) return null;
    const conv = ['The limits of a sum, difference, product and quotient are the sum, difference, product and quotient of the limits, with a limit below that is not 0.'];
    if (rng.bool()) {
      const top = p * l - q * m;
      if (top === 0) return null;
      const answer = fr(top, l * m);
      if (answer === null) return null;
      return exactMcq(rng, {
        prompt: rich(`${givenLimits(a, l, m)} Find the limit of [${p}f(x) − ${q}g(x)]/[f(x)g(x)] as x→${a}.`),
        conventions: conv,
        hints: ['Replace each function by its limit, keeping every multiplier.'],
        working: [
          { title: 'Top', text: `${p} × ${l} − ${q} × ${m} = ${int(top)}` },
          { title: 'Bottom', text: `${l} × ${m} = ${l * m}` },
        ],
        explanation: `Each rule lets a function be replaced by its limit, so the answer is ${reduced(top, l * m, answer)}.`,
        answer,
        errors: [
          err(fr(top, l + m), 'Added the limits below the line.', 'f(x)g(x) is a product, so the limits multiply.', true),
          err(fr(l - m, l * m), 'Left out the multipliers on top.', `The limit of ${p}f(x) is ${p} × ${l}.`),
          err(fr(p * l + q * m, l * m), 'Added on top.', 'The sign between the terms is minus.'),
          err(fr(l * m, top), 'Turned the fraction upside down.', 'The product is below the line.'),
        ],
      });
    }
    const answer = l * l - p * m;
    return exactMcq(rng, {
      prompt: rich(`${givenLimits(a, l, m)} Find the limit of [f(x)]² − ${p}g(x) as x→${a}.`),
      conventions: conv,
      hints: ['[f(x)]² is f(x) × f(x), so its limit is the limit of f(x) squared.'],
      working: [
        { title: 'Square', text: `${l}² = ${l * l}` },
        { title: 'Subtract', text: `${l * l} − ${p} × ${m} = ${int(answer)}` },
      ],
      explanation: `By the product rule the limit of [f(x)]² is ${l} × ${l}, and ${p}g(x) has the limit ${p * m}.`,
      answer: whole(answer),
      errors: [
        err(whole(2 * l - p * m), 'Doubled the limit instead of squaring it.', `${l}² is ${l * l}.`, true),
        err(whole(l * l - m), `Left out the multiplier ${p}.`, `The limit of ${p}g(x) is ${p} × ${m}.`),
        err(whole(l * l + p * m), 'Added the two terms.', 'The sign between them is minus.'),
        err(whole((l - p * m) ** 2), 'Squared the whole difference.', 'Only f(x) is squared.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = /As x→\d+, f\(x\) has the limit (\d+) and g\(x\) has the limit (\d+)\./.exec(t);
    const e = /Find the limit of (.+) as x→/.exec(t);
    if (m === null || e === null) return false;
    const [l, g] = [Number(m[1]), Number(m[2])];
    const text = (e[1] ?? '').replaceAll('f(x)', `(${l})`).replaceAll('g(x)', `(${g})`);
    return answerStates(q, parse(text)(0));
  },
};

// ---------------------------------------------------------------- c3: cancelling a common factor

export const differenceOfSquaresTemplate: Template<McqQuestion> = {
  ...mcqMeta('cancel-a-difference-of-squares', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 4, 5, 6, 7, 8, 9, 11, 12]);
    const k = rng.int(1, 4);
    const answer = fr(2 * a, k);
    if (answer === null) return null;
    const below = poly([k, -k * a]);
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(a, `(${poly([1, 0, -a * a])})/(${below})`)}.`),
      conventions: ['While x→a, x is not equal to a, so a common factor x − a can be cancelled.'],
      hints: ['Putting x in gives 0/0. Factor the top as a difference of squares.'],
      working: [
        { title: 'Factor', text: `(x − ${a})(x + ${a})/${k === 1 ? `(x − ${a})` : `[${k}(x − ${a})]`}` },
        { title: 'Cancel', text: k === 1 ? `x + ${a}` : `(x + ${a})/${k}` },
        { title: 'Substitute', text: `${val(answer)}` },
      ],
      explanation: '0/0 is not a value; it says a common factor is hiding. Cancel it, then put x in.',
      answer,
      errors: [
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; it means the expression must be simplified first.', true),
        err(fr(a, k), 'Took the ratio of the constant terms.', 'That is the value at x = 0, not near the point.'),
        err(whole(1), 'Took 0/0 as 1.', '0/0 has no value; it means the expression must be simplified first.'),
        err(whole(2 * a), `Left out the ${k} below.`, `The denominator is ${k}(x − ${a}).`),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const commonFactorTemplate: Template<McqQuestion> = {
  ...mcqMeta('cancel-a-common-factor', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([-4, -3, -2, 2, 3, 4, 5]);
    const s = rng.pick([-5, -2, -1, 1, 2, 6, 7]);
    const t = rng.pick([-6, -3, -1, 1, 3, 4, 8]);
    if (s === t || s === r || t === r) return null;
    if (r + s === 5 && r * s === 6) return null;
    if (r + t === 5 && r * t === 6) return null;
    const answer = fr(r - s, r - t);
    if (answer === null) return null;
    const top = poly([1, -(r + s), r * s]);
    const bottom = poly([1, -(r + t), r * t]);
    const facT = poly([1, -s]);
    const facB = poly([1, -t]);
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(r, `(${top})/(${bottom})`)}.`),
      conventions: ['While x→a, x is not equal to a, so a common factor x − a can be cancelled.'],
      hints: [`Putting x = ${int(r)} gives 0/0, so ${poly([1, -r])} is a factor of both top and bottom.`],
      working: [
        { title: 'Factor', text: `(${poly([1, -r])})(${facT})/[(${poly([1, -r])})(${facB})]` },
        { title: 'Cancel', text: `(${facT})/(${facB})` },
        { title: 'Substitute', text: reduced(r - s, r - t, answer) },
      ],
      explanation: `Both top and bottom vanish at x = ${int(r)}, so they share the factor ${poly([1, -r])}. After cancelling, the denominator is no longer 0.`,
      answer,
      errors: [
        err(fr(s, t), 'Took the ratio of the constant terms.', 'That is the value at x = 0, not near the point.', true),
        err(fr(r - t, r - s), 'Turned the fraction upside down.', 'The factor from the top stays on top.'),
        err(fr(r + s, r + t), 'Changed the signs in the factors.', `The factors left are ${facT} and ${facB}.`),
        err(whole(1), 'Took 0/0 as 1.', '0/0 has no value; it means the expression must be simplified first.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

// ---------------------------------------------------------------- c4: rationalising

export const rationaliseTopTemplate: Template<McqQuestion> = {
  ...mcqMeta('rationalise-the-top', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick([2, 3, 4, 5, 6, 7]);
    const c = rng.int(1, 15);
    const p = m * m - c;
    if (p <= 0) return null;
    const k = rng.int(1, 3);
    const answer = fr(1, 2 * m * k);
    if (answer === null) return null;
    const below = poly([k, -k * c]);
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(c, `(√(x + ${p}) − ${m})/(${below})`)}.`),
      conventions: [ROOT],
      hints: [`Multiply top and bottom by √(x + ${p}) + ${m}.`],
      working: [
        { title: 'Conjugate', text: `Top becomes (x + ${p}) − ${m * m} = x − ${c}` },
        { title: 'Cancel', text: k === 1 ? `1/(√(x + ${p}) + ${m})` : `1/[${k}(√(x + ${p}) + ${m})]` },
        { title: 'Substitute', text: `1/${k === 1 ? '' : `(${k} × `}(${m} + ${m})${k === 1 ? '' : ')'} = ${val(answer)}` },
      ],
      explanation: `Multiplying by the conjugate turns the top into x − ${c}, which cancels. The conjugate then comes to ${m} + ${m} = ${2 * m}.`,
      answer,
      errors: [
        err(fr(1, m * k), 'Took the conjugate as one root only.', `The conjugate comes to ${m} + ${m}, not ${m}.`, true),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; it means the expression must be simplified first.'),
        err(fr(2 * m, k), 'Left the conjugate on top.', 'It ends up below the line.'),
        err(fr(1, m * m * k), 'Multiplied the two terms of the conjugate.', `The conjugate is a sum: ${m} + ${m}.`),
        err(fr(1, 2 * m), `Left out the ${k} below.`, `The denominator is ${k}(x − ${c}).`),
        err(whole(1), 'Took 0/0 as 1.', '0/0 has no value; it means the expression must be simplified first.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const rationaliseBottomTemplate: Template<McqQuestion> = {
  ...mcqMeta('rationalise-the-bottom', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.pick([2, 3, 4, 5, 6]);
    const c = rng.int(1, 12);
    const p = m * m - c;
    if (p <= 0) return null;
    const k = rng.int(2, 4);
    const answer = 2 * m * k;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(c, `(${poly([k, -k * c])})/(√(x + ${p}) − ${m})`)}.`),
      conventions: [ROOT],
      hints: [`Multiply top and bottom by √(x + ${p}) + ${m}.`],
      working: [
        { title: 'Conjugate', text: `Bottom becomes (x + ${p}) − ${m * m} = x − ${c}` },
        { title: 'Cancel', text: `${k}(√(x + ${p}) + ${m})` },
        { title: 'Substitute', text: `${k} × (${m} + ${m}) = ${answer}` },
      ],
      explanation: `The conjugate clears the root from below and leaves x − ${c}, which cancels with the ${k}(x − ${c}) on top.`,
      answer: whole(answer),
      errors: [
        err(whole(m * k), 'Took the conjugate as one root only.', `The conjugate comes to ${m} + ${m}, not ${m}.`, true),
        err(fr(k, 2 * m), 'Put the conjugate below the line.', 'When the root is below, the conjugate ends up on top.'),
        err(whole(m * m * k), 'Multiplied the two terms of the conjugate.', `The conjugate is a sum: ${m} + ${m}.`),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; it means the expression must be simplified first.'),
        err(whole(2 * m), `Left out the ${k} on top.`, `The top is ${k}(x − ${c}).`),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const twoRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('difference-of-two-roots', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.int(2, 7);
    const t = rng.pick([2, 3, 5]);
    const c = rng.int(1, 7);
    const p = m * m - c;
    const q = m * m - t * c;
    if (p <= 0 || q <= 0) return null;
    const answer = fr(1 - t, 2 * m);
    if (answer === null) return null;
    const [u, w] = [`√(x + ${p})`, `√(${t}x + ${q})`];
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(c, `(${u} − ${w})/(x − ${c})`)}.`),
      conventions: [ROOT],
      hints: [`Both roots equal ${m} at x = ${c}. Multiply top and bottom by their sum.`],
      working: [
        { title: 'Top', text: `(x + ${p}) − (${t}x + ${q}) = ${t === 2 ? '−' : int(1 - t)}(x − ${c})` },
        { title: 'Cancel', text: `${int(1 - t)}/(${u} + ${w})` },
        { title: 'Substitute', text: `${int(1 - t)}/(${m} + ${m}) = ${val(answer)}` },
      ],
      explanation: `The sum of the roots clears both of them. The top collapses to ${t === 2 ? '−' : int(1 - t)}(x − ${c}), and the sum below comes to ${2 * m}.`,
      answer,
      errors: [
        err(fr(t - 1, 2 * m), 'Subtracted the two expressions the wrong way round.', `The first root comes first: (x + ${p}) − (${t}x + ${q}).`, true),
        err(fr(1 - t, m), 'Took the conjugate as one root only.', `The conjugate comes to ${m} + ${m}.`),
        err(fr(-1 - t, 2 * m), `Took −${t}x together with −x.`, `The top has +x − ${t}x, which is ${int(1 - t)}x.`),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; it means the expression must be simplified first.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};
