/**
 * Q14 basic integrals (c1) and the method of substitution (c2). Each verify reads the printed
 * integrand and differentiates every option numerically.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  CONSTANT,
  F,
  LOG_E,
  WITH_LOG,
  answerText,
  blocked,
  bracketPow,
  eax,
  err,
  isAntiderivative,
  linear,
  mcqMeta,
  plusC,
  readExpression,
  same,
  sum,
  sup,
  textMcq,
  val,
  verifyIndefinite,
  withRetries,
  xf,
  xp,
  type McqBody,
} from './Q14.shared';

// ---------------------------------------------------------------- c1: basic formulas

export const powerRuleTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-rule', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [a, n] = [rng.int(2, 9), rng.int(2, 7)];
    if (blocked([a, n], [5, 2])) return null;
    const expr = sum([[a, xp(n)]]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${expr} dx.`),
      conventions: [CONSTANT],
      hints: ['Raise the index by 1, then divide by the new index.'],
      working: [
        { title: 'New index', text: `${n} + 1 = ${n + 1}` },
        { title: 'Divide', text: `∫ ${expr} dx = ${plusC(sum([[F(a, n + 1), xp(n + 1)]]))}` },
      ],
      explanation: `The power rule raises the index to ${n + 1} and divides by ${n + 1}. Differentiating the result gives ${expr} back.`,
      correct: plusC(sum([[F(a, n + 1), xp(n + 1)]])),
      errors: [
        err(plusC(sum([[a * n, xp(n - 1)]])), 'Differentiated instead of integrating.', 'That gives the derivative. Integration raises the index, it does not lower it.', true),
        err(plusC(sum([[a, xp(n + 1)]])), 'Raised the index and did not divide.', `The result must be divided by the new index, ${n + 1}.`),
        err(plusC(sum([[F(a, n), xp(n + 1)]])), 'Divided by the old index.', `The divisor is the new index, ${n + 1}, not ${n}.`),
        err(plusC(sum([[F(a, n + 1), xp(n)]])), 'Divided by the new index but left the index as it was.', 'Both steps are needed: the index goes up as well.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const sumWithReciprocalTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-with-reciprocal', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q, k] = [3 * rng.int(1, 4), rng.int(2, 9), rng.int(2, 9)];
    const expr = `${sum([[p, 'x²'], [q, '']])} + ${k}/x`;
    const right = sum([[p / 3, 'x³'], [q, 'x'], [k, 'log x']]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ (${expr}) dx.`),
      conventions: WITH_LOG,
      hints: ['Integrate term by term.', 'The power rule cannot be used on 1/x: ∫ 1/x dx = log x + c.'],
      working: [
        { title: 'Term by term', text: `${p}x² gives ${sum([[p / 3, 'x³']])}; ${q} gives ${q}x; ${k}/x gives ${k} log x` },
        { title: 'One constant', text: plusC(right) },
      ],
      explanation: `Each term is integrated on its own and one constant c covers them all. The term ${k}/x gives a logarithm because the power rule would divide by 0.`,
      correct: plusC(right),
      errors: [
        err(plusC(`${sum([[p / 3, 'x³'], [q, 'x']])} − ${k % 2 === 0 ? k / 2 : k}/${k % 2 === 0 ? '' : '('}${k % 2 === 0 ? 'x²' : '2x²)'}`), 'Took the index of 1/x down to −2 and divided by −2.', 'The index of 1/x is −1, and the power rule would raise it to 0 and divide by 0. So 1/x has its own rule: log x.', true),
        err(plusC(sum([[p / 3, 'x³'], [k, 'log x']])), `Integrated the constant ${q} to 0.`, `It is the derivative of a constant that is 0. The integral of ${q} is ${q}x.`),
        err(plusC(`${sum([[2 * p, 'x']])} − ${k}/x²`), 'Differentiated every term.', 'The constant vanishes and the indices fall: that is the derivative.'),
        err(plusC(sum([[p / 3, 'x³'], [q, 'x'], [F(1, k), 'log x']])), `Divided by the multiplier ${k}.`, 'A constant multiplier stays outside the integral as it is.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const exponentialTemplate: Template<McqQuestion> = {
  ...mcqMeta('exponential-and-power-of-a-number', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    if (rng.pick([true, false])) {
      const k = rng.int(2, 9);
      const a = rng.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const E = eax(a);
      const expr = sum([[k, E]]);
      return textMcq(rng, {
        prompt: rich(`Find ∫ ${expr} dx.`),
        conventions: [CONSTANT],
        hints: [`∫ e^(ax) dx = e^(ax)/a + c, here with a = ${val(F(a))}.`],
        working: [
          { title: 'Divide by the coefficient of x', text: `${k} × ${E}/${a < 0 ? `(${val(F(a))})` : a}` },
          { title: 'Result', text: plusC(sum([[F(k, a), E]])) },
        ],
        explanation: `Differentiating ${E} brings down ${val(F(a))}, so integrating divides by ${val(F(a))}.`,
        correct: plusC(sum([[F(k, a), E]])),
        errors: [
          err(plusC(sum([[k * a, E]])), `Multiplied by ${val(F(a))} instead of dividing.`, 'Multiplying by the coefficient of x is what differentiation does.', true),
          err(plusC(sum([[k, E]])), 'Left the exponential as it stood.', `∫ eˣ dx = eˣ + c works only when the coefficient of x is 1; here it is ${val(F(a))}.`),
          err(plusC(sum([[k, `e^(${linear(a, 1)})/(${linear(a, 1)})`]])), 'Used the power rule on the index of e.', 'The power rule is for a variable base and a fixed index. Here the variable is in the index.'),
        ],
      });
    }
    const b = rng.pick([2, 5, 6, 7, 10]);
    const pw = `${b}ˣ`;
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${pw} dx.`),
      conventions: [CONSTANT, LOG_E],
      hints: ['∫ aˣ dx = aˣ/log a + c, with the logarithm to base e.'],
      working: [{ title: 'Formula', text: `∫ ${pw} dx = ${plusC(`${pw}/log ${b}`)}` }],
      explanation: `The derivative of ${pw} is ${pw} log ${b}, so integrating divides by log ${b}.`,
      correct: plusC(`${pw}/log ${b}`),
      errors: [
        err(plusC(`${pw} log ${b}`), `Multiplied by log ${b} instead of dividing.`, `${pw} log ${b} is the derivative of ${pw}, not its integral.`, true),
        err(plusC(`${b}^(x + 1)/(x + 1)`), 'Used the power rule with x as the index.', 'The power rule is for a variable base and a fixed index. Here the base is fixed.'),
        err(plusC(pw), `Left ${pw} as it stood, as for eˣ.`, `Only eˣ is its own integral; ${b}ˣ also needs the division by log ${b}.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

const ROOT_SHAPES = [
  { show: (k: number) => `${k}√x`, p: F(1, 2) },
  { show: (k: number) => `${k}/√x`, p: F(-1, 2) },
  { show: (k: number) => `${k}x√x`, p: F(3, 2) },
  { show: (k: number) => `${k}x²√x`, p: F(5, 2) },
] as const;

export const fractionalPowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('fractional-index', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const shape = rng.pick(ROOT_SHAPES);
    const k = rng.int(2, 9);
    const { p } = shape;
    const m = p.add(F(1));
    const right = sum([[F(k).div(m), xf(m)]]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${shape.show(k)} dx.`),
      conventions: [CONSTANT, 'x is positive.'],
      hints: ['Write the root as an index first: √x = x^(1/2).', 'Then raise the index by 1 and divide by the new index.'],
      working: [
        { title: 'As an index', text: `${shape.show(k)} = ${k}${xf(p)}` },
        { title: 'New index', text: `${val(p)} + 1 = ${val(m)}` },
        { title: 'Divide by it', text: plusC(right) },
      ],
      explanation: `The power rule works for a fractional index. Dividing by ${val(m)} is the same as multiplying by ${val(F(1).div(m))}.`,
      correct: plusC(right),
      errors: [
        err(plusC(sum([[F(k).mul(m), xf(m)]])), `Multiplied by the new index ${val(m)} instead of dividing.`, `Dividing by ${val(m)} means multiplying by ${val(F(1).div(m))}.`, true),
        err(plusC(sum([[F(k).mul(p), xf(p.sub(F(1)))]])), 'Differentiated instead of integrating.', 'That lowers the index by 1. Integration raises it.'),
        err(plusC(sum([[F(k).div(p), xf(m)]])), `Divided by the old index ${val(p)}.`, `The divisor is the new index, ${val(m)}.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const simplifyFirstTemplate: Template<McqQuestion> = {
  ...mcqMeta('simplify-before-integrating', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    if (rng.pick([true, false])) {
      const [p, r] = [3 * rng.int(1, 2), rng.int(1, 4)];
      const [q, s] = [rng.int(1, 6) * rng.pick([1, -1]), rng.int(1, 6) * rng.pick([1, -1])];
      const mid = p * s + q * r;
      if (mid === 0 || mid % 2 !== 0 || blocked([p, q, r, s], [3, -1, 1, 1])) return null;
      const right = sum([[(p * r) / 3, 'x³'], [mid / 2, 'x²'], [q * s, 'x']]);
      return textMcq(rng, {
        prompt: rich(`Find ∫ (${linear(p, q)})(${linear(r, s)}) dx.`),
        conventions: [CONSTANT],
        hints: ['Multiply the brackets out first.', 'Then integrate term by term.'],
        working: [
          { title: 'Multiply out', text: sum([[p * r, 'x²'], [mid, 'x'], [q * s, '']]) },
          { title: 'Integrate each term', text: plusC(right) },
        ],
        explanation: 'There is no product rule for integrals, so the brackets are multiplied out and each term is integrated on its own.',
        correct: plusC(right),
        errors: [
          err(plusC(`(${sum([[F(p, 2), 'x²'], [q, 'x']])})(${sum([[F(r, 2), 'x²'], [s, 'x']])})`), 'Integrated the two brackets separately and multiplied.', 'The integral of a product is not the product of the integrals. Multiply out first.', true),
          err(plusC(sum([[(p * r) / 3, 'x³'], [q * s, 'x']])), 'Left out the x term when multiplying out.', `The x term of the product is ${sum([[mid, 'x']])}.`),
          err(plusC(sum([[p * r, 'x³'], [mid, 'x²'], [q * s, 'x']])), 'Raised the indices and did not divide.', 'Each term is divided by its new index.'),
          err(plusC(sum([[2 * p * r, 'x'], [mid, '']])), 'Multiplied out, then differentiated.', 'That lowers each index. Integration raises it.'),
        ],
      });
    }
    const [p, q, r] = [3 * rng.int(1, 3), rng.int(2, 6), rng.int(2, 9)];
    const right = sum([[p / 3, 'x³'], [q, 'x'], [r, 'log x']]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ (${sum([[p, 'x³'], [q, 'x'], [r, '']])})/x dx.`),
      conventions: [CONSTANT, LOG_E, 'x is positive.'],
      hints: ['Divide every term on top by x first.', `That leaves ${sum([[p, 'x²'], [q, '']])} + ${r}/x.`],
      working: [
        { title: 'Divide by x', text: `${sum([[p, 'x²'], [q, '']])} + ${r}/x` },
        { title: 'Integrate each term', text: plusC(right) },
      ],
      explanation: `Every term on top is divided by x, so the last term becomes ${r}/x, which integrates to a logarithm.`,
      correct: plusC(right),
      errors: [
        err(plusC(sum([[p / 3, 'x³'], [F(q, 2), 'x²'], [r, 'x']])), 'Divided only the first term by x.', 'The x below divides every term on top.', true),
        err(plusC(sum([[p / 3, 'x³'], [q + r, 'x']])), 'Did not divide the last term by x.', `The last term is ${r}/x, not ${r}.`),
        err(plusC(`${sum([[p / 3, 'x³'], [q, 'x']])} − ${r}/x²`), `Differentiated ${r}/x instead of integrating it.`, `${r}/x integrates to ${r} log x.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const curveFromSlopeTemplate: Template<McqQuestion> = {
  ...mcqMeta('curve-from-its-slope', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = [rng.int(1, 5), rng.int(1, 6) * rng.pick([1, -1])];
    const [h, c0] = [rng.int(1, 3), rng.int(1, 9) * rng.pick([1, -1])];
    const part = a * h * h + b * h;
    const y0 = part + c0;
    if (part === 0 || y0 === 0) return null;
    const curve = (k: number) => `y = ${sum([[a, 'x²'], [b, 'x'], [k, '']])}`;
    return textMcq(rng, {
      prompt: rich(`A curve y = f(x) has dy/dx = ${linear(2 * a, b)} at every point and passes through (${h}, ${val(F(y0))}). Find its equation.`),
      conventions: ['dy/dx is the slope of the curve at x.'],
      hints: ['Integrate dy/dx, keeping the constant c.', 'Then put in the point to find c.'],
      working: [
        { title: 'Integrate', text: `y = ${sum([[a, 'x²'], [b, 'x']])} + c` },
        { title: 'Use the point', text: `${val(F(y0))} = ${val(F(part))} + c, so c = ${val(F(c0))}` },
      ],
      explanation: 'Integrating gives a family of curves, one for each c, and the point picks out one of them.',
      correct: curve(c0),
      errors: [
        err(curve(0), 'Took c as 0.', 'c is 0 only when the curve passes through the origin.', true),
        err(curve(y0), 'Took c as the y of the point.', `c is what is left after the integrated part at x = ${h} is taken from y.`),
        err(curve(y0 + part), 'Added the integrated part at the point instead of taking it away.', `c = ${val(F(y0))} − (${val(F(part))}).`),
        err(`y = ${sum([[2 * a, 'x'], [y0 - 2 * a * h, '']])}`, 'Took the slope as the curve and fitted the point.', 'dy/dx has to be integrated to give y.'),
      ],
    });
  }),
  verify(q) {
    const m = /dy\/dx = (.+?) at every point and passes through \((\d+), (−?\d+)\)/.exec(q.prompt.text);
    if (!m) return false;
    const slope = readExpression(m[1] ?? '');
    const [h, y0] = [Number(m[2]), Number((m[3] ?? '').replace('−', '-'))];
    const ok = (t: string) => {
      const y = readExpression(t);
      return isAntiderivative(y, slope) && same(y(h), y0);
    };
    return ok(answerText(q)) && q.options.filter((o) => o.id !== q.answer).every((o) => !ok(o.text));
  },
};

export const divideFirstTemplate: Template<McqQuestion> = {
  ...mcqMeta('divide-before-integrating', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7) * rng.pick([1, -1]);
    const den = linear(1, a);
    const r = `log (${den})`;
    const right = sum([[F(1, 2), 'x²'], [-a, 'x'], [a * a, r]]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ x²/(${den}) dx.`),
      conventions: WITH_LOG,
      hints: ['The top has the higher degree, so divide first.', `x² ÷ (${den}) gives a quotient and a remainder.`],
      working: [
        { title: 'Divide', text: `x²/(${den}) = ${linear(1, -a)} + ${a * a}/(${den})` },
        { title: 'Integrate each part', text: plusC(right) },
      ],
      explanation: `Dividing leaves ${linear(1, -a)} with remainder ${a * a}, and the remainder over ${den} integrates to a logarithm.`,
      correct: plusC(right),
      errors: [
        err(plusC(`(x³/3)/(${sum([[F(1, 2), 'x²'], [a, 'x']])})`), 'Integrated the top and the bottom separately.', 'There is no quotient rule for integrals. A fraction with the higher degree on top is divided out first.', true),
        err(plusC(sum([[F(1, 2), 'x²'], [-a, 'x']])), 'Dropped the remainder.', `The remainder ${a * a} over ${den} must be integrated too.`),
        err(plusC(sum([[F(1, 2), 'x²'], [-a, 'x'], [Math.abs(a), r]])), `Took the remainder as ${Math.abs(a)}.`, `The remainder is the square of ${Math.abs(a)}: ${a * a}.`),
        err(plusC(sum([[F(1, 2), 'x²'], [a, 'x'], [a * a, r]])), 'Took the wrong sign on the middle term of the quotient.', `The quotient is ${linear(1, -a)}, so its integral has ${sum([[-a, 'x']])}.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

// ---------------------------------------------------------------- c2: substitution

export const linearSubstitutionTemplate: Template<McqQuestion> = {
  ...mcqMeta('linear-substitution', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, n] = [rng.int(2, 7), rng.int(1, 9) * rng.pick([1, -1]), rng.int(2, 8)];
    if (blocked([a, b, n], [2, 3, 7], [4, 5, 6])) return null;
    const inner = linear(a, b);
    const up = bracketPow(inner, n + 1);
    return textMcq(rng, {
      prompt: rich(`Find ∫ (${inner})${sup(n)} dx.`),
      conventions: [CONSTANT],
      hints: [`Put t = ${inner}, so dt = ${a} dx.`],
      working: [
        { title: 'Substitute', text: `t = ${inner}, dx = dt/${a}` },
        { title: 'Integrate in t', text: `(1/${a}) × t${sup(n + 1)}/${n + 1}` },
        { title: 'Back to x', text: plusC(sum([[F(1, a * (n + 1)), up]])) },
      ],
      explanation: `The power rule gives the division by ${n + 1}, and dx = dt/${a} gives the division by ${a}.`,
      correct: plusC(sum([[F(1, a * (n + 1)), up]])),
      errors: [
        err(plusC(sum([[F(1, n + 1), up]])), `Forgot to divide by ${a}, the coefficient of x.`, `With t = ${inner}, dx is dt/${a}, not dt.`, true),
        err(plusC(sum([[F(a, n + 1), up]])), `Multiplied by ${a} instead of dividing.`, `dt = ${a} dx gives dx = dt/${a}, so ${a} divides.`),
        err(plusC(sum([[F(1, a * n), up]])), `Divided by the old index ${n}.`, `The divisor is the new index, ${n + 1}.`),
        err(plusC(sum([[a * n, bracketPow(inner, n - 1)]])), 'Differentiated instead of integrating.', 'That is the chain rule for the derivative.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const xTimesPowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('x-beside-a-function-of-x-squared', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(1, 6);
    const front = sum([[k, 'x']]);
    if (rng.pick([true, false])) {
      const [b, n] = [rng.int(1, 9), rng.int(2, 6)];
      if (b === 4 && n === 5) return null;
      const inner = `x² + ${b}`;
      const up = bracketPow(inner, n + 1);
      const scaled = (m: number | ReturnType<typeof F>) => plusC(sum([[m, up]]));
      return textMcq(rng, {
        prompt: rich(`Find ∫ ${front}(${inner})${sup(n)} dx.`),
        conventions: [CONSTANT],
        hints: [`Put t = ${inner}, so dt = 2x dx.`],
        working: [
          { title: 'Substitute', text: `t = ${inner}, x dx = dt/2` },
          { title: 'Integrate in t', text: `(${k}/2) × t${sup(n + 1)}/${n + 1}` },
          { title: 'Back to x', text: scaled(F(k, 2 * (n + 1))) },
        ],
        explanation: `The x in front is what makes the substitution work: it joins dx to form dt/2.`,
        correct: scaled(F(k, 2 * (n + 1))),
        errors: [
          err(scaled(F(k, n + 1)), 'Forgot the 1/2 from dt = 2x dx.', 'x dx is dt/2, so a factor 1/2 stays.', true),
          err(plusC(sum([[F(k, n + 1), `x${up}`]])), 'Held x outside as if it were a constant.', 'x is the variable, so it has to go into the substitution.'),
          err(plusC(sum([[F(k, 2 * (n + 1)), `x²${up}`]])), 'Integrated the two factors separately and multiplied.', 'The integral of a product is not the product of the integrals.'),
          err(scaled(F(2 * k, n + 1)), 'Multiplied by 2 instead of dividing.', 'dt = 2x dx gives x dx = dt/2.'),
        ],
      });
    }
    const E = 'e^(x²)';
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${front}${E} dx.`),
      conventions: [CONSTANT],
      hints: ['Put t = x², so dt = 2x dx.'],
      working: [
        { title: 'Substitute', text: 't = x², x dx = dt/2' },
        { title: 'Integrate in t', text: `(${k}/2) ∫ eᵗ dt = ${sum([[F(k, 2), 'eᵗ']])}` },
        { title: 'Back to x', text: plusC(sum([[F(k, 2), E]])) },
      ],
      explanation: 'The x in front joins dx to form dt/2, and eᵗ is its own integral.',
      correct: plusC(sum([[F(k, 2), E]])),
      errors: [
        err(plusC(sum([[k, E]])), 'Forgot the 1/2 from dt = 2x dx.', 'x dx is dt/2, so a factor 1/2 stays.', true),
        err(plusC(sum([[2 * k, E]])), 'Multiplied by 2 instead of dividing.', 'dt = 2x dx gives x dx = dt/2.'),
        err(plusC(sum([[F(k, 2), `x²${E}`]])), 'Integrated the two factors separately and multiplied.', 'The integral of a product is not the product of the integrals.'),
        err(plusC(sum([[k, `x${E}`]])), 'Held x outside as if it were a constant.', 'x is the variable, so it has to go into the substitution.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const shiftedPowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('x-beside-a-power-of-x-plus-a', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, n] = [rng.int(1, 6) * rng.pick([1, -1]), rng.int(2, 5)];
    const inner = linear(1, a);
    const hi = bracketPow(inner, n + 2);
    const lo = bracketPow(inner, n + 1);
    const pair = (s: number) => plusC(sum([[F(1, n + 2), hi], [F(s * a, n + 1), lo]]));
    return textMcq(rng, {
      prompt: rich(`Find ∫ x${bracketPow(inner, n)} dx.`),
      conventions: [CONSTANT],
      hints: [`Put t = ${inner}. Then x = t ${a > 0 ? `− ${a}` : `+ ${-a}`} and dx = dt.`],
      working: [
        { title: 'Substitute', text: `∫ (t ${a > 0 ? `− ${a}` : `+ ${-a}`}) t${sup(n)} dt` },
        { title: 'Multiply out', text: `∫ (t${sup(n + 1)} ${a > 0 ? `− ${a}` : `+ ${-a}`}t${sup(n)}) dt` },
        { title: 'Integrate, then back to x', text: pair(-1) },
      ],
      explanation: `Writing the x in front as t ${a > 0 ? `− ${a}` : `+ ${-a}`} turns the product into two plain powers of t.`,
      correct: pair(-1),
      errors: [
        err(plusC(sum([[F(1, n + 1), `x${lo}`]])), 'Held x outside as if it were a constant.', 'x is the variable, so it has to be written in terms of t.', true),
        err(pair(1), `Took x as t ${a > 0 ? `+ ${a}` : `− ${-a}`}.`, `From t = ${inner}, x = t ${a > 0 ? `− ${a}` : `+ ${-a}`}, so the sign of ${Math.abs(a)} changes.`),
        err(plusC(sum([[F(1, n + 2), hi]])), `Took x as t and dropped the ${Math.abs(a)}.`, `x and t differ by ${Math.abs(a)}, and that part gives the second term.`),
        err(plusC(sum([[F(1, 2 * (n + 1)), `x²${lo}`]])), 'Integrated the two factors separately and multiplied.', 'The integral of a product is not the product of the integrals.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};
