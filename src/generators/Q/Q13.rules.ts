/**
 * Q13 templates on the mechanics of differentiation: first principle and gradient (c1), standard
 * derivatives (c2), product and quotient rules (c3), chain rule (c4), implicit and parametric forms
 * (c5), logarithmic differentiation (c6) and second order derivatives (c7). Each verify reads the
 * printed function back and differentiates it numerically.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  EXACT,
  Fraction,
  LN,
  POSITIVE_X,
  after,
  answerFigure,
  answerText,
  between,
  coef,
  err,
  evalExpr,
  exact,
  expOf,
  exprMcq,
  frac,
  isDerivative,
  joinTerms,
  mcqMeta,
  num,
  numIn,
  poly,
  slopeOf,
  sup,
  val,
  valueMcq,
  whole,
  withRetries,
  xp,
  type McqBody,
} from './Q13.shared';

const rule = (title: string, text: string) => ({ title, text });
const signed = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);
/** The derivative check for prompts ending 'y = <function>.' */
const derivativeOfPrinted = (q: McqQuestion) => isDerivative(after(q.prompt.text, 'y = '), answerText(q));
const close = (a: number, b: number, tol = 1e-3) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a));

// ---------------------------------------------------------------- c1: first principle and gradient

export const quotientTemplate: Template<McqQuestion> = {
  ...mcqMeta('first-principle-quotient', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 9);
    const b = rng.pick([-7, -5, -4, -3, 3, 4, 5, 7]);
    const fx = poly([[k, 2], [b, 1]]);
    const correct = joinTerms([`${2 * k}x`, `${k}h`, num(b)]);
    return exprMcq(rng, {
      prompt: rich(`For f(x) = ${fx} and h not 0, simplify [f(x + h) − f(x)]/h.`),
      conventions: ['h is a non-zero number. The limit as h tends to 0 is not taken yet.'],
      hints: ['Write f(x + h) in full, cancel f(x), then divide every term by h.'],
      working: [
        rule('f(x + h)', `${k}x² + ${2 * k}xh + ${k}h² ${signed(b)}x ${b < 0 ? '−' : '+'} ${Math.abs(b)}h`),
        rule('Subtract f(x)', joinTerms([`${2 * k}xh`, `${k}h²`, coef(b, 'h')])),
        rule('Divide by h', correct),
      ],
      explanation: `The terms of f(x) cancel and every term left has a factor h. Letting h tend to 0 afterwards gives the derivative ${joinTerms([`${2 * k}x`, num(b)])}.`,
      correct,
      errors: [
        err(joinTerms([`${2 * k}x`, num(b)]), 'Took the limit before being asked.', `That is the derivative. The quotient itself still has the term ${k}h while h is not 0.`, true),
        err(joinTerms([`${2 * k}xh`, `${k}h²`, coef(b, 'h')]), 'Did not divide by h.', 'This is f(x + h) − f(x), the top of the fraction only.'),
        err(joinTerms([`${2 * k}x`, 'h', num(b)]), 'Lost the coefficient of h².', `(x + h)² is multiplied by ${k}, so its h² term is ${k}h².`),
        err(joinTerms([`${2 * k}x`, `${2 * k}h`, num(b)]), 'Doubled the h² term.', `Only the middle term of (x + h)² carries a 2; the h² term stays ${k}h².`),
      ],
      vars: { h: 0.37 },
    });
  }),
  verify(q) {
    const f = between(q.prompt.text, 'f(x) = ', ' and h');
    return [1.3, 2.6].every((x) => {
      const h = 0.37;
      const direct = (evalExpr(f, { x: x + h }) - evalExpr(f, { x })) / h;
      return close(direct, evalExpr(answerText(q), { x, h }), 1e-6);
    });
  },
};

export const gradientTemplate: Template<McqQuestion> = {
  ...mcqMeta('gradient-at-a-point', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 4);
    const b = rng.pick([-6, -5, -4, -2, 2, 4, 5, 6]);
    const c = rng.pick([-9, -7, -5, 3, 5, 7, 9]);
    const d = rng.int(1, 12);
    const x0 = rng.pick([-2, -1, 1, 2, 3]);
    const f = (x: number) => a * x ** 3 + b * x ** 2 + c * x + d;
    const g = (x: number) => 3 * a * x ** 2 + 2 * b * x + c;
    const answer = g(x0);
    if (answer === 0) return null;
    const y = poly([[a, 3], [b, 2], [c, 1], [d, 0]]);
    return valueMcq(rng, {
      prompt: rich(`Find the gradient of the curve y = ${y} at x = ${num(x0)}.`),
      conventions: ['The gradient of a curve at a point is the value of dy/dx there.'],
      hints: ['Differentiate first, then put the value of x in.'],
      working: [
        rule('Differentiate', `dy/dx = ${poly([[3 * a, 2], [2 * b, 1], [c, 0]])}`),
        rule('Substitute', `At x = ${num(x0)}, dy/dx = ${num(answer)}`),
      ],
      explanation: `The gradient is the slope of the tangent, so it comes from dy/dx at x = ${num(x0)}, not from y.`,
      answer: whole(answer),
      errors: [
        err(whole(f(x0)), 'Put x into y instead of dy/dx.', 'That gives the height of the curve at the point, not its slope.', true),
        err(whole(g(-x0)), 'Changed the sign of x.', `The value to use is x = ${num(x0)}.`),
        err(whole(3 * a * x0 + 2 * b * x0 + c), 'Did not square x in the first term.', `The first term of dy/dx is ${coef(3 * a, 'x²')}, with x squared.`),
        err(whole(answer + d), 'Kept the constant term.', 'A constant has derivative 0.'),
      ],
    });
  }),
  verify(q) {
    const f = between(q.prompt.text, 'y = ', ' at x');
    const x0 = numIn(q.prompt.text, /at x = (−?\d+)/);
    return close(slopeOf((v) => evalExpr(f, { x: v }), x0), answerFigure(q));
  },
};

export const coefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('find-coefficient-from-gradient', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 5);
    const u = rng.int(1, 4);
    const p = rng.pick([-7, -5, -3, -2, 2, 3, 5, 7]);
    const q = rng.pick([-8, -6, -4, -1, 1, 4, 6, 8]);
    const g = 2 * a * u + p;
    const v = a * u * u + p * u + q;
    if (g === 0) return null;
    const askP = rng.bool();
    const stem = `The curve y = ${a}x² + px + q passes through (${u}, ${num(v)}), and its gradient there is ${num(g)}.`;
    const common = {
      conventions: ['p and q are constants.', 'The gradient of a curve at a point is the value of dy/dx there.'],
      hints: ['dy/dx gives an equation for p. The point on the curve then gives q.'],
      working: [
        rule('Gradient', `dy/dx = ${2 * a}x + p, so ${2 * a * u} + p = ${num(g)} and p = ${num(p)}`),
        rule('Point', `${num(v)} = ${a * u * u} ${signed(p * u)} + q, so q = ${num(q)}`),
      ],
    };
    return askP
      ? valueMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find p.`),
          explanation: `Only the gradient condition holds p alone, because q has gone from dy/dx. So p = ${num(g)} − ${2 * a * u} = ${num(p)}.`,
          answer: whole(p),
          errors: [
            err(whole(g), 'Took p as the gradient.', `dy/dx also has the term ${2 * a}x, which is ${2 * a * u} at x = ${u}.`, true),
            err(whole(g + 2 * a * u), 'Added the term instead of subtracting.', `${2 * a * u} + p = ${num(g)}, so ${2 * a * u} is taken away.`),
            err(whole(g - a * u), `Differentiated ${a}x² as ${a}x.`, `The derivative of ${a}x² is ${2 * a}x.`),
            err(whole(v - a * u * u), `Took the rest of the height at x = ${u} as p.`, `That figure is ${u === 1 ? 'p' : `${u}p`} + q, a relation between p and q, not p alone.`),
          ],
        })
      : valueMcq(rng, {
          ...common,
          prompt: rich(`${stem} Find q.`),
          explanation: `Find p from the gradient first, then put the point into the curve: q = ${num(v)} − ${a * u * u} − (${num(p * u)}) = ${num(q)}.`,
          answer: whole(q),
          errors: [
            err(whole(v - a * u * u - g * u), 'Took p as the gradient.', `p is ${num(p)}, because dy/dx also has the term ${2 * a}x.`, true),
            err(whole(v - a * u * u), 'Left p out of the point equation.', `The term px is ${num(p * u)} at x = ${u}.`),
            err(whole(v + a * u * u + p * u), 'Added the known terms instead of subtracting.', 'They move across the equals sign, so their signs change.'),
            err(whole(v - a * u * u + p * u), 'Took the wrong sign on px.', `The term is ${num(p * u)}, which moves across with its sign changed.`),
          ],
        });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const a = numIn(t, /y = (\d+)x²/);
    const u = numIn(t, /\((\d+), /);
    const v = numIn(t, /, (−?\d+)\)/);
    const g = numIn(t, /there is (−?\d+)\./);
    const p = g - 2 * a * u;
    const want = t.endsWith('Find p.') ? p : v - a * u * u - p * u;
    return answerFigure(q) === want;
  },
};

// ---------------------------------------------------------------- c2: standard derivatives

export const powerTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-rule', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 7);
    const m = rng.int(2, n - 1);
    const a = rng.int(2, 6);
    const b = rng.pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 7]);
    const c = rng.pick([-11, -8, -3, 5, 6, 9, 13]);
    const y = poly([[a, n], [b, m], [c, 0]]);
    const correct = poly([[a * n, n - 1], [b * m, m - 1]]);
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${y}.`),
      conventions: ['x is the variable; every number is a constant.'],
      hints: ['Bring the index down as a multiplier, then lower the index by 1. A constant has derivative 0.'],
      working: [
        rule('First term', `${coef(a, xp(n))} gives ${coef(a * n, xp(n - 1))}`),
        rule('Second term', `${coef(b, xp(m))} gives ${coef(b * m, xp(m - 1))}`),
        rule('Constant', `${num(c)} gives 0`),
      ],
      explanation: `Each power obeys d(xⁿ)/dx = nxⁿ⁻¹, a constant multiplier stays, and the constant ${num(c)} does not change with x, so its derivative is 0.`,
      correct,
      errors: [
        err(poly([[a * n, n], [b * m, m]]), 'Did not lower the index.', 'The index comes down as a multiplier and also falls by 1.', true),
        err(poly([[a, n - 1], [b, m - 1]]), 'Lowered the index but did not bring it down.', 'The old index multiplies the coefficient.'),
        err(joinTerms([poly([[a * n, n - 1], [b * m, m - 1]]), num(c)]), 'Kept the constant.', 'The derivative of a constant is 0.'),
        err(poly([[a * n, n + 1], [b * m, m + 1]]), 'Raised the index.', 'Differentiating lowers the index by 1.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const expTemplate: Template<McqQuestion> = {
  ...mcqMeta('e-to-the-ax', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    const m = rng.int(2, 6);
    const p = m * Math.abs(a);
    const ax = coef(a, 'x');
    const E = expOf(ax);
    const correct = coef(p * a, E);
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${coef(p, E)}.`),
      conventions: ['e is the base of natural logarithms.'],
      hints: ['d(e^(ax))/dx = ae^(ax): the power stays and its coefficient of x comes down.'],
      working: [rule('Rule', `d(${E})/dx = ${coef(a, E)}`), rule('Multiplier', `${p} × ${a < 0 ? `(${num(a)})` : a} = ${num(p * a)}, so dy/dx = ${correct}`)],
      explanation: `The power of e stays exactly as it was, and the coefficient of x in the power, ${num(a)}, multiplies the term.`,
      correct,
      errors: [
        err(coef(p, E), 'Left the coefficient of x out.', `The rule brings down ${num(a)}.`, true),
        err(coef(Math.sign(a) * m, E), 'Divided by the coefficient of x.', 'Dividing belongs to the reverse process. Differentiating multiplies.'),
        err(coef(p * a, `xe^(${ax})`), 'Brought down the whole power.', `Only the coefficient ${num(a)} comes down, not ${ax}.`),
        err(coef(p * a, `e^(${ax} − 1)`), 'Lowered the index as for xⁿ.', 'The power rule is for a variable base. Here the base is the constant e.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const baseAxTemplate: Template<McqQuestion> = {
  ...mcqMeta('a-to-the-x', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 3, 5, 6, 7, 9, 10]);
    const k = rng.pick([3, 4, 5, 6, 8]);
    const ax = `${a}ˣ`;
    const tail = coef(k, 'x²');
    const dTail = `${2 * k}x`;
    const y = `${ax} + ${tail}`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${y}.`),
      conventions: [LN],
      hints: ['In aˣ the variable is in the index, so the rule is d(aˣ)/dx = aˣ log a. In x² the variable is the base.'],
      working: [rule('First term', `d(${ax})/dx = ${ax} log ${a}`), rule('Second term', `d(${tail})/dx = ${dTail}`)],
      explanation: `The variable's place decides the rule: ${a}ˣ has x in the index and x² has x in the base. The two rules are different.`,
      correct: `${ax} log ${a} + ${dTail}`,
      errors: [
        err(`x·${a}^(x − 1) + ${dTail}`, `Used the power rule on ${a}ˣ.`, 'The power rule needs a constant index. Here the index is the variable.', true),
        err(`${ax} + ${dTail}`, `Left out log ${a}.`, `Only eˣ is its own derivative. ${a}ˣ picks up the factor log ${a}.`),
        err(`${ax}/log ${a} + ${dTail}`, `Divided by log ${a}.`, `That is the reverse process. Differentiating multiplies by log ${a}.`),
        err(`${ax} log ${a} + ${k}x`, `Differentiated ${tail} as ${k}x.`, `The index 2 comes down, giving ${dTail}.`),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const logRootTemplate: Template<McqQuestion> = {
  ...mcqMeta('log-and-root', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const m = rng.int(1, 8);
    const c = rng.pick([-7, -4, 3, 5, 8, 11]);
    const y = joinTerms([`${a} log x`, `${2 * m}√x`, num(c)]);
    const root = (t: number) => `${t}/√x`;
    const onTop = coef(m, '√x');
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${y}.`),
      conventions: [LN, POSITIVE_X],
      hints: ['d(log x)/dx = 1/x and d(√x)/dx = 1/(2√x).'],
      working: [
        rule('Logarithm', `d(${a} log x)/dx = ${a}/x`),
        rule('Root', `d(${2 * m}√x)/dx = ${2 * m}/(2√x) = ${root(m)}`),
        rule('Constant', `${num(c)} gives 0`),
      ],
      explanation: `√x is x^(1/2), so the power rule gives (1/2)x^(−1/2), which is 1/(2√x). The factor 2 under the line halves the coefficient ${2 * m}.`,
      correct: `${a}/x + ${root(m)}`,
      errors: [
        err(`${a}/x + ${root(2 * m)}`, 'Left the 1/2 out of the root.', 'd(√x)/dx is 1/(2√x), not 1/√x.', true),
        err(`${a} log x + ${root(m)}`, 'Left the logarithm as it was.', 'Only eˣ is its own derivative. log x gives 1/x.'),
        err(`${a}/x + ${onTop}`, 'Halved the root but kept it on top.', 'The power falls from 1/2 to −1/2, which moves the root under the line.'),
        err(`${a}/x + ${root(m)} ${signed(c)}`, 'Kept the constant.', 'The derivative of a constant is 0.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const negativePowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-under-the-line', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const n = rng.int(2, 5);
    const b = rng.pick([-7, -5, -4, 3, 4, 6, 8]);
    const y = joinTerms([`${a}/${xp(n)}`, coef(b, 'x')]);
    const low = `${a * n}/${xp(n + 1)}`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${y}.`),
      conventions: [POSITIVE_X],
      hints: [`Write ${a}/${xp(n)} as ${a}x${sup(-n)} first, then use the power rule.`],
      working: [
        rule('Rewrite', `${a}/${xp(n)} = ${a}x${sup(-n)}`),
        rule('Power rule', `The index −${n} comes down and falls to −${n + 1}: −${a * n}x${sup(-n - 1)} = −${low}`),
        rule('Second term', `${coef(b, 'x')} gives ${num(b)}`),
      ],
      explanation: `A negative index falls further from 0 when lowered, so −${n} becomes −${n + 1}, and the power under the line rises.`,
      correct: joinTerms([`−${low}`, num(b)]),
      errors: [
        err(joinTerms([`−${a * n}/${xp(n - 1)}`, num(b)]), 'Lowered the power under the line.', `The index is −${n}, and lowering it gives −${n + 1}, so the power under the line rises.`, true),
        err(joinTerms([low, num(b)]), 'Lost the minus sign.', `The index −${n} comes down with its sign.`),
        err(joinTerms([`−${a}/${xp(n + 1)}`, num(b)]), 'Lowered the index but did not bring it down.', `The old index ${n} multiplies the ${a}.`),
        err(joinTerms([coef(a * n, xp(n - 1)), num(b)]), 'Treated the power as if it were on top.', `${a}/${xp(n)} is ${a}x${sup(-n)}, not ${a}${xp(n)}.`),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

// ---------------------------------------------------------------- c3: product and quotient

export const productTemplate: Template<McqQuestion> = {
  ...mcqMeta('product-rule', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 6);
    const a = rng.int(1, 4);
    const u = `${coef(a, xp(k))}`;
    const du = coef(a * k, xp(k - 1));
    const first = `${du}eˣ`;
    const second = `${u}eˣ`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${u}eˣ.`),
      conventions: ['e is the base of natural logarithms.'],
      hints: ['d(uv)/dx = u dv/dx + v du/dx. Take u as the power and v as eˣ.'],
      working: [rule('Parts', `u = ${u}, du/dx = ${du}; v = eˣ, dv/dx = eˣ`), rule('Product rule', `dy/dx = ${u} × eˣ + eˣ × ${du}`)],
      explanation: 'Each factor is differentiated in turn while the other stays as it is, and the two results are added.',
      correct: `${second} + ${first}`,
      errors: [
        err(first, 'Multiplied the two derivatives.', 'The derivative of a product is not the product of the derivatives.', true),
        err(`${first} − ${second}`, 'Used the minus sign of the quotient rule.', 'The product rule adds the two terms.'),
        err(second, 'Differentiated only eˣ.', `The factor ${u} changes with x as well.`),
        err(`${first} + ${coef(a * k, xp(k))}eˣ`, 'Multiplied by the index in both terms.', `The term ${u} × eˣ keeps its coefficient ${a}.`),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const quotientRuleTemplate: Template<McqQuestion> = {
  ...mcqMeta('quotient-rule', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const b = rng.pick([-5, -3, -1, 1, 2, 3, 4, 5]);
    const c = rng.int(2, 7);
    const d = rng.pick([1, 2, 3, 4, 5, 6, 7, 9]);
    const N = a * d - b * c;
    if (N === 0 || a === c) return null;
    const top = poly([[a, 1], [b, 0]]);
    const bottom = poly([[c, 1], [d, 0]]);
    const over = `/(${bottom})²`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = (${top})/(${bottom}).`),
      conventions: [`x is such that ${bottom} is not 0.`],
      hints: ['d(u/v)/dx = (v du/dx − u dv/dx)/v². The denominator comes first on the top line.'],
      working: [
        rule('Quotient rule', `dy/dx = [(${bottom})(${a}) − (${top})(${c})]/(${bottom})²`),
        rule('Top line', `${a * c}x ${signed(a * d)} − ${a * c}x ${signed(-b * c)} = ${num(N)}`),
      ],
      explanation: `The x terms on the top line cancel, leaving ${a} × ${d} − ${b < 0 ? `(${num(b)})` : b} × ${c} = ${num(N)}.`,
      correct: `${num(N)}${over}`,
      errors: [
        err(`${num(-N)}${over}`, 'Took the two parts of the top line in the wrong order.', 'The rule is v du/dx − u dv/dx, with the denominator first.', true),
        err(`${num(N)}/(${bottom})`, 'Forgot to square the denominator.', 'The bottom line of the rule is v².'),
        err(`(${poly([[2 * a * c, 1], [a * d + b * c, 0]])})${over}`, 'Added on the top line.', 'The quotient rule has a minus sign on the top line, which is what cancels the x terms.'),
        err(val(frac(a, c)), 'Divided the two derivatives.', 'The derivative of a quotient is not the quotient of the derivatives.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const productOfThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('product-of-three-functions', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 6);
    const a = rng.int(1, 4);
    const u = coef(a, xp(k));
    const du = coef(a * k, xp(k - 1));
    const low = coef(a, xp(k - 1));
    const t1 = `${du}eˣ log x`;
    const t2 = `${u}eˣ log x`;
    const t3 = `${low}eˣ`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${u}eˣ log x.`),
      conventions: [LN, POSITIVE_X],
      hints: ['Treat two of the factors as one, or differentiate one factor at a time while the other two stay.'],
      working: [
        rule('Parts', `u = ${u}, du/dx = ${du}; v = eˣ, dv/dx = eˣ; w = log x, dw/dx = 1/x`),
        rule('Three terms', `dy/dx = ${du} × eˣ × log x + ${u} × eˣ × log x + ${u} × eˣ × 1/x`),
        rule('Simplify', `dy/dx = ${t1} + ${t2} + ${t3}`),
      ],
      explanation: 'The product rule extends by taking the functions two at a time: each factor is differentiated once while the other two stay, so three factors give three terms.',
      correct: `${t1} + ${t2} + ${t3}`,
      errors: [
        err(`${t1} + ${t2}`, 'Stopped after two of the three terms.', 'log x changes with x as well, which gives the third term.', true),
        err(`${du}eˣ/x`, 'Multiplied the three derivatives.', 'The derivative of a product is not the product of the derivatives.'),
        err(`${t1} + ${t3}`, 'Left out the term from eˣ.', `eˣ is differentiated while ${u} and log x stay.`),
        err(`${t1} − ${t2} − ${t3}`, 'Used the minus sign of the quotient rule.', 'The product rule adds every term.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

// ---------------------------------------------------------------- c4: chain rule

export const chainPowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-rule-power', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const b = rng.pick([-7, -5, -3, -2, 1, 2, 3, 4, 5, 7]);
    const n = rng.int(3, 8);
    const inner = poly([[a, 1], [b, 0]]);
    const pow = (i: number) => `(${inner})${i === 1 ? '' : sup(i)}`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${pow(n)}.`),
      conventions: ['Give the answer in the bracket form, not expanded.'],
      hints: ['Put z for the bracket: dy/dx = dy/dz × dz/dx.'],
      working: [
        rule('Outer', `With z = ${inner}, d(z${sup(n)})/dz = ${n}z${sup(n - 1)}`),
        rule('Inner', `dz/dx = ${a}`),
        rule('Multiply', `dy/dx = ${n} × ${a} × ${pow(n - 1)} = ${a * n}${pow(n - 1)}`),
      ],
      explanation: `The bracket is a function inside a function, so the derivative of the outside is multiplied by the derivative of the inside, ${a}.`,
      correct: `${a * n}${pow(n - 1)}`,
      errors: [
        err(`${n}${pow(n - 1)}`, 'Forgot the derivative of the bracket.', `The inside changes at rate ${a}, which multiplies the result.`, true),
        err(`${a}${pow(n - 1)}`, 'Forgot to bring the index down.', `The outer power gives the factor ${n}.`),
        err(`${a * n}${pow(n)}`, 'Did not lower the index.', 'The index on the bracket falls by 1.'),
        err(`${a * n}x${pow(n - 1)}`, 'Kept x with the coefficient.', `The derivative of ${inner} is ${a}, with no x.`),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const chainExpTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-rule-exponential', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 5);
    const b = rng.pick([-7, -5, -3, 2, 3, 5, 7]);
    const c = rng.pick([-4, -1, 1, 3, 4, 5]);
    const inner = poly([[a, 2], [b, 1], [c, 0]]);
    const E = `e^(${inner})`;
    const dz = poly([[2 * a, 1], [b, 0]]);
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${E}.`),
      conventions: ['e is the base of natural logarithms.'],
      hints: ['The power of e stays as it is, and its derivative multiplies the whole.'],
      working: [rule('Inner', `dz/dx = ${dz} for z = ${inner}`), rule('Chain rule', `dy/dx = e^z × dz/dx = (${dz})${E}`)],
      explanation: 'd(e^z)/dx = e^z × dz/dx: the power of e never changes, and the derivative of the power comes in front.',
      correct: `(${dz})${E}`,
      errors: [
        err(E, 'Forgot the derivative of the power.', 'e^z is its own derivative only with respect to z.', true),
        err(`${dz}`, 'Dropped the exponential.', 'The factor e^z stays in the answer.'),
        err(`(${poly([[2 * a, 1], [b + c, 0]])})${E}`, 'Kept the constant in the power.', `The ${num(c)} in the power has derivative 0.`),
        err(`(${inner})${E}`, 'Multiplied by the power itself.', 'The derivative of the power comes in front, not the power.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const chainLogRootTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-rule-log-or-root', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const b = rng.pick([3, 4, 5, 6, 7, 8, 9, 11]);
    const inner = poly([[a, 2], [b, 0]]);
    if (rng.bool()) {
      return exprMcq(rng, {
        prompt: rich(`Find dy/dx for y = log (${inner}).`),
        conventions: [LN],
        hints: ['d(log z)/dx = (1/z) × dz/dx.'],
        working: [rule('Inner', `dz/dx = ${2 * a}x for z = ${inner}`), rule('Chain rule', `dy/dx = ${2 * a}x/(${inner})`)],
        explanation: 'The derivative of log z is 1/z, and the chain rule then multiplies by the derivative of what is inside the logarithm.',
        correct: `${2 * a}x/(${inner})`,
        errors: [
          err(`1/(${inner})`, 'Forgot the derivative of the inside.', `The inside changes at rate ${2 * a}x, which multiplies the result.`, true),
          err(`${2 * a}x`, 'Differentiated only the inside.', 'The factor 1/z from the logarithm is still needed.'),
          err(`${2 * a}x log (${inner})`, 'Kept the logarithm.', 'log z becomes 1/z when differentiated.'),
          err(`${a}x/(${inner})`, `Differentiated ${a}x² as ${a}x.`, `The index 2 comes down, giving ${2 * a}x.`),
        ],
      });
    }
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = √(${inner}).`),
      conventions: ['√ means the positive square root.'],
      hints: ['d(√z)/dx = (1/(2√z)) × dz/dx.'],
      working: [rule('Inner', `dz/dx = ${2 * a}x for z = ${inner}`), rule('Chain rule', `dy/dx = ${2 * a}x/(2√(${inner})) = ${a}x/√(${inner})`)],
      explanation: 'The root gives 1/(2√z), and the derivative of the inside brings a factor that cancels the 2.',
      correct: `${a}x/√(${inner})`,
      errors: [
        err(`1/(2√(${inner}))`, 'Forgot the derivative of the inside.', `The inside changes at rate ${2 * a}x, which multiplies the result.`, true),
        err(`${2 * a}x/√(${inner})`, 'Left the 1/2 out.', 'd(√z)/dz is 1/(2√z).'),
        err(`${a}x√(${inner})`, 'Kept the root on top.', 'The power falls from 1/2 to −1/2, so the root goes under the line.'),
        err(`${a}x/(${inner})`, 'Dropped the root under the line.', 'The denominator is √z, not z.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const chainThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-rule-three-layers', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const b = rng.int(1, 9);
    const n = rng.int(3, 6);
    const inner = poly([[a, 1], [b, 0]]);
    const L = `log (${inner})`;
    const pw = (i: number) => `[${L}]${sup(i)}`;
    const low = pw(n - 1);
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${pw(n)}.`),
      conventions: [LN, `x is positive, so that ${L} is defined and positive.`],
      hints: ['There are three layers: the power, the logarithm and the bracket inside it. Multiply one derivative for each.'],
      working: [
        rule('Power', `${n}${low}`),
        rule('Logarithm', `1/(${inner})`),
        rule('Inside', `${a}`),
        rule('Multiply', `dy/dx = ${a * n}${low}/(${inner})`),
      ],
      explanation: 'Work from the outside in: one factor for the power, one for the logarithm and one for the bracket.',
      correct: `${a * n}${low}/(${inner})`,
      errors: [
        err(`${n}${low}/(${inner})`, 'Stopped before the last layer.', `The bracket ${inner} still gives a factor ${a}.`, true),
        err(`${a * n}${low}`, 'Skipped the logarithm layer.', `log z gives the factor 1/(${inner}).`),
        err(`${a * n}/(${inner})`, 'Dropped the power.', `The outer power leaves ${low} in the answer.`),
        err(`${a * n}${pw(n)}/(${inner})`, 'Did not lower the index.', 'The index on the bracket falls by 1.'),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

// ---------------------------------------------------------------- c5: implicit and parametric

export const implicitTemplate: Template<McqQuestion> = {
  ...mcqMeta('implicit-at-a-point', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 4);
    const b = rng.pick([2, 3, 4, 5, 6]);
    const c = rng.int(1, 3);
    const p = rng.int(1, 4);
    const q = rng.int(1, 4);
    const k = a * p * p + b * p * q + c * q * q;
    const Fx = 2 * a * p + b * q;
    const Fy = b * p + 2 * c * q;
    const curve = joinTerms([coef(a, 'x²'), coef(b, 'xy'), coef(c, 'y²')]);
    return valueMcq(rng, {
      prompt: rich(`Find dy/dx at the point (${p}, ${q}) on the curve ${curve} = ${k}.`),
      conventions: [EXACT, 'y is a function of x, so each term in y carries dy/dx when differentiated.'],
      hints: ['Differentiate every term with respect to x. The term in xy needs the product rule, and y² gives 2y dy/dx.'],
      working: [
        rule('Differentiate', `${2 * a}x + ${b}(x dy/dx + y) + ${2 * c}y dy/dx = 0`),
        rule('Collect', `(${b}x + ${2 * c}y) dy/dx = −(${2 * a}x + ${b}y)`),
        rule('Substitute', `dy/dx = −${Fx}/${Fy} = ${val(frac(-Fx, Fy))}`),
      ],
      explanation: 'No attempt is made to write y in terms of x. Both sides are differentiated, then the equation is solved for dy/dx.',
      answer: frac(-Fx, Fy),
      errors: [
        err(frac(Fx, Fy), 'Lost the minus sign on moving the terms across.', 'The terms without dy/dx go to the other side, so their sign changes.', true),
        err(frac(-Fy, Fx), 'Turned the fraction upside down.', 'The terms with dy/dx are the ones it is divided by.'),
        err(exact(-Fx, 2 * c * q), 'Differentiated xy as y alone.', `The term ${coef(b, 'xy')} gives ${b}(x dy/dx + y), so x dy/dx is needed as well.`),
        err(exact(-(2 * a * p), Fy), 'Differentiated xy as x dy/dx alone.', `The term ${coef(b, 'xy')} gives ${b}(x dy/dx + y), so y is needed as well.`),
        err(exact(-(2 * a * p), 2 * c * q), 'Left the term in xy out.', 'It changes with x as well, by the product rule.'),
      ],
    });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const p = numIn(t, /\((\d+), /);
    const y0 = numIn(t, /, (\d+)\)/);
    const k = numIn(t, /= (\d+)\.$/);
    const lhs = between(t, 'curve ', ' = ');
    const F = (x: number, y: number) => evalExpr(lhs, { x, y });
    const slope = -slopeOf((x) => F(x, y0), p) / slopeOf((y) => F(p, y), y0);
    return F(p, y0) === k && close(slope, answerFigure(q));
  },
};

export const parametricTemplate: Template<McqQuestion> = {
  ...mcqMeta('parametric-at-t', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 5);
    const b = rng.pick([1, 2, 3, 4, 7]);
    const c = rng.int(1, 4);
    const d = rng.pick([-5, -3, -2, 1, 2, 4, 5]);
    const t = rng.int(1, 4);
    const dx = 2 * a * t + b;
    const dy = 3 * c * t * t + d;
    if (dy === 0) return null;
    const xt = poly([[a, 2], [b, 1]], 't');
    const yt = poly([[c, 3], [d, 1]], 't');
    const xv = a * t * t + b * t;
    const yv = c * t ** 3 + d * t;
    return valueMcq(rng, {
      prompt: rich(`Given x = ${xt} and y = ${yt}, find dy/dx at t = ${t}.`),
      conventions: [EXACT, 't is the parameter.'],
      hints: ['dy/dx = (dy/dt) ÷ (dx/dt).'],
      working: [
        rule('dy/dt', `${poly([[3 * c, 2], [d, 0]], 't')} = ${num(dy)} at t = ${t}`),
        rule('dx/dt', `${poly([[2 * a, 1], [b, 0]], 't')} = ${dx} at t = ${t}`),
        rule('Divide', frac(dy, dx).denominator === dx ? `dy/dx = ${val(frac(dy, dx))}` : `dy/dx = ${num(dy)}/${dx} = ${val(frac(dy, dx))}`),
      ],
      explanation: 'Both x and y are differentiated with respect to t, and the rate for y is divided by the rate for x.',
      answer: frac(dy, dx),
      errors: [
        err(frac(dx, dy), 'Turned the fraction upside down.', 'That is dx/dy. The rate of y goes on top.', true),
        err(whole(dy), 'Stopped at dy/dt.', 'dy/dx also needs the division by dx/dt.'),
        err(whole(dx), 'Gave dx/dt.', 'dy/dx is the rate of y against x, not of x against t.'),
        err(frac(yv, xv), 'Divided y by x.', 'y/x is the slope of the line from the origin, not of the curve.'),
      ],
    });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const xt = between(t, 'x = ', ' and y');
    const yt = between(t, 'y = ', ',');
    const t0 = numIn(t, /at t = (\d+)/);
    const slope = slopeOf((v) => evalExpr(yt, { t: v }), t0) / slopeOf((v) => evalExpr(xt, { t: v }), t0);
    return close(slope, answerFigure(q));
  },
};

export const parametricLogTemplate: Template<McqQuestion> = {
  ...mcqMeta('parametric-with-a-log', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = rng.int(2, 9);
    const t = rng.pick([-3, -2, 2, 3, 4, 5]);
    const w = 1 + t * t;
    return valueMcq(rng, {
      prompt: rich(`Given x = log (1 + t²) and y = ${c}t², find dy/dx at t = ${num(t)}.`),
      conventions: [LN, EXACT],
      hints: ['Find dx/dt by the chain rule, then divide dy/dt by it and cancel t.'],
      working: [
        rule('dx/dt', '2t/(1 + t²)'),
        rule('dy/dt', `${2 * c}t`),
        rule('Divide', `dy/dx = ${2 * c}t × (1 + t²)/(2t) = ${c}(1 + t²)`),
        rule('Substitute', `At t = ${num(t)}, dy/dx = ${c} × ${w} = ${c * w}`),
      ],
      explanation: 'The t cancels on dividing, so dy/dx is a simple expression in t before any number goes in.',
      answer: whole(c * w),
      errors: [
        err(frac(1, c * w), 'Turned the fraction upside down.', 'That is dx/dy. The rate of y goes on top.', true),
        err(whole(2 * c * t), 'Stopped at dy/dt.', 'dy/dx also needs the division by dx/dt.'),
        err(frac(4 * c * t * t, w), 'Took dx/dt as (1 + t²)/(2t).', 'The derivative of log z is 1/z, so 1 + t² goes under the line.'),
        err(whole(2 * c * t * w), 'Forgot the derivative of the inside in dx/dt.', 'dx/dt is (1/z) × dz/dt, and dz/dt is 2t.'),
        err(frac(2 * t, w), 'Gave dx/dt.', 'dy/dx is the rate of y against x, not of x against t.'),
      ],
    });
  }, 30),
  verify(q) {
    const t = q.prompt.text;
    const c = numIn(t, /y = (\d+)t²/);
    const t0 = numIn(t, /at t = (−?\d+)/);
    const slope = slopeOf((v) => c * v * v, t0) / slopeOf((v) => Math.log(1 + v * v), t0);
    return close(slope, answerFigure(q));
  },
};

// ---------------------------------------------------------------- c6: logarithmic differentiation

export const logDiffPowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('variable-base-and-index', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 7);
    const m = rng.pick([0, 1, 2, 3, 5]);
    const base = `x^(${k}x)`;
    const y = m === 0 ? base : `${base}${expOf(coef(m, 'x'))}`;
    const logForm = m === 0 ? `${k}x log x` : `${k}x log x + ${coef(m, 'x')}`;
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for y = ${y}.`),
      conventions: [LN, POSITIVE_X],
      hints: ['The variable is in the base and in the index. Take logarithms first, then differentiate both sides.'],
      working: [
        rule('Take logarithms', `log y = ${logForm}`),
        rule('Differentiate', `(1/y) dy/dx = ${k} log x + ${k + m}`),
        rule('Multiply by y', `dy/dx = ${y}(${k} log x + ${k + m})`),
      ],
      explanation: `Taking logarithms brings the index down, and ${k}x log x then needs the product rule. Neither the power rule nor the rule for aˣ fits a variable in both places.`,
      correct: `${y}(${k} log x + ${k + m})`,
      errors: [
        err(m === 0 ? `${k}x·x^(${k}x − 1)` : `${k}x·x^(${k}x − 1)${expOf(coef(m, 'x'))} + ${coef(m, y)}`, 'Used the power rule on the variable index.', 'The power rule needs a constant index.', true),
        err(`${k} log x + ${k + m}`, 'Stopped at (1/y) dy/dx.', 'The result still has to be multiplied by y.'),
        err(m === 0 ? `${y}(${k} log x)` : `${y}(${k} log x + ${m})`, `Differentiated ${k}x log x without the product rule.`, `The product rule also gives ${k}x × 1/x = ${k}.`),
        err(`${y}(log x + ${m + 1})`, `Left out the ${k} in the index.`, `The index is ${k}x, so ${k} multiplies both terms of the product rule.`),
      ],
    });
  }),
  verify: derivativeOfPrinted,
};

export const logDiffQuotientTemplate: Template<McqQuestion> = {
  ...mcqMeta('logarithmic-quotient-at-a-point', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const u = rng.int(1, 5);
    const v = rng.int(1, 5);
    const x0 = rng.int(1, 3);
    const a = u - x0;
    const b = v - x0;
    if (a === 0 || b === 0 || u === v) return null;
    const m = rng.int(2, 4);
    const n = rng.int(2, 3);
    const yv = new Fraction(u ** m, v ** n);
    const rate = frac(m, u).sub(frac(n, v));
    if (rate.numerator === 0 || yv.numerator > 700 || yv.denominator > 125) return null;
    const top = poly([[1, 1], [a, 0]]);
    const bottom = poly([[1, 1], [b, 0]]);
    const answer = yv.mul(rate);
    const y = `(${top})${sup(m)}/(${bottom})${sup(n)}`;
    return valueMcq(rng, {
      prompt: rich(`For y = ${y}, find dy/dx at x = ${x0}.`),
      conventions: [LN, EXACT],
      hints: ['Take logarithms: log y turns the quotient into a difference, which is easy to differentiate. Multiply by y at the end.'],
      working: [
        rule('Take logarithms', `log y = ${m} log (${top}) − ${n} log (${bottom})`),
        rule('Differentiate', `(1/y) dy/dx = ${m}/(${top}) − ${n}/(${bottom})`),
        rule('At the point', `y = ${val(yv)} and (1/y) dy/dx = ${m}/${u} − ${n}/${v} = ${val(rate)}`),
        rule('Multiply', `dy/dx = ${val(yv)} × ${rate.numerator < 0 ? `(${val(rate)})` : val(rate)} = ${val(answer)}`),
      ],
      explanation: 'A quotient of powers is a difference of logarithms, so logarithmic differentiation saves a long quotient rule.',
      answer,
      errors: [
        err(yv.mul(frac(m, u).add(frac(n, v))), 'Added the two rates.', 'The logarithm of a quotient is a difference.', true),
        err(rate, 'Stopped at (1/y) dy/dx.', 'The result still has to be multiplied by y.'),
        err(yv.mul(frac(1, u).sub(frac(1, v))), 'Left the indices out of the rates.', `log (${top})${sup(m)} is ${m} log (${top}), so the index multiplies.`),
        err(yv, 'Gave y instead of dy/dx.', `y is ${val(yv)} at the point; dy/dx is y times the rate.`),
      ],
    });
  }, 40),
  verify(q) {
    const t = q.prompt.text;
    const f = between(t, 'y = ', ', find');
    const x0 = numIn(t, /at x = (\d+)/);
    return close(slopeOf((v) => evalExpr(f, { x: v }), x0, 1e-5), answerFigure(q), 1e-4);
  },
};

export const logImplicitTemplate: Template<McqQuestion> = {
  ...mcqMeta('logarithms-on-an-implicit-relation', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.int(2, 5);
    const n = rng.int(2, 5);
    const a = rng.int(1, 4);
    const b = rng.int(1, 4);
    if (m === n) return null;
    const power = joinTerms([coef(a, 'x'), coef(b, 'y')]);
    const over = (top: string, bottom: string) => `y(${top})/[x(${bottom})]`;
    const ax = (t: number) => joinTerms([coef(t, 'x'), num(-m)]);
    const by = joinTerms([num(n), coef(-b, 'y')]);
    const correct = over(ax(a), by);
    return exprMcq(rng, {
      prompt: rich(`Find dy/dx for the relation x${sup(m)}y${sup(n)} = e^(${power}).`),
      conventions: [LN, 'x and y are positive, and y is a function of x.'],
      hints: ['Take logarithms of both sides first. log y then gives (1/y) dy/dx.'],
      working: [
        rule('Take logarithms', `${m} log x + ${n} log y = ${power}`),
        rule('Differentiate', `${m}/x + (${n}/y) dy/dx = ${a} + ${b} dy/dx`),
        rule('Collect', `(${n}/y − ${b}) dy/dx = ${a} − ${m}/x`),
        rule('Solve', `dy/dx = ${correct}`),
      ],
      explanation: 'The logarithm turns the product on the left into a sum and brings down the power of e on the right, so the relation can be differentiated term by term.',
      correct,
      errors: [
        err(over(joinTerms([num(m), coef(-a, 'x')]), by), 'Lost the minus sign on moving the terms across.', 'The terms with dy/dx are collected on one side, and the others on the other side.', true),
        err(`x(${by})/[y(${ax(a)})]`, 'Turned the fraction upside down.', 'The terms with dy/dx are the ones it is divided by.'),
        err(over(joinTerms([coef(a, 'x'), num(-1)]), joinTerms([num(1), coef(-b, 'y')])), 'Left the indices out of the logarithms.', `log x${sup(m)} is ${m} log x, and log y${sup(n)} is ${n} log y.`),
        err(`y(${ax(a + b)})/(${n}x)`, 'Left dy/dx off the term in y on the right.', `${coef(b, 'y')} gives ${b} dy/dx, not ${b}.`),
      ],
      vars: { y: 2.3 },
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const m = 'x⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(t.charAt(t.indexOf(' relation x') + 11));
    const n = 'y⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(t.charAt(t.indexOf('y', t.indexOf(' relation x')) + 1));
    const power = between(t, 'e^(', ').');
    const F = (x: number, y: number) => (m - 1) * Math.log(x) + (n - 1) * Math.log(y) - evalExpr(power, { x, y });
    const [x, y] = [1.4, 2.3];
    const slope = -slopeOf((v) => F(v, y), x) / slopeOf((v) => F(x, v), y);
    return close(slope, evalExpr(answerText(q), { x, y }), 1e-5);
  },
};

// ---------------------------------------------------------------- c7: second order

export const secondPolyTemplate: Template<McqQuestion> = {
  ...mcqMeta('second-derivative-polynomial', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 3);
    const b = rng.pick([-5, -4, -2, 2, 3, 4, 5]);
    const c = rng.pick([-6, -3, 2, 3, 5, 6]);
    const d = rng.pick([-8, -5, 4, 7, 9]);
    const y = poly([[a, 4], [b, 3], [c, 2], [d, 1], [rng.int(2, 9), 0]]);
    return exprMcq(rng, {
      prompt: rich(`Find d²y/dx² for y = ${y}.`),
      conventions: ['d²y/dx² is the derivative of dy/dx.'],
      hints: ['Differentiate once to get dy/dx, then differentiate that result.'],
      working: [
        rule('First', `dy/dx = ${poly([[4 * a, 3], [3 * b, 2], [2 * c, 1], [d, 0]])}`),
        rule('Second', `d²y/dx² = ${poly([[12 * a, 2], [6 * b, 1], [2 * c, 0]])}`),
      ],
      explanation: 'The second derivative is found by differentiating the first derivative, so the x term of y drops out at this stage.',
      correct: poly([[12 * a, 2], [6 * b, 1], [2 * c, 0]]),
      errors: [
        err(poly([[4 * a, 3], [3 * b, 2], [2 * c, 1], [d, 0]]), 'Stopped at the first derivative.', 'd²y/dx² needs a second differentiation.', true),
        err(poly([[24 * a, 1], [6 * b, 0]]), 'Went one step too far.', 'That is the third derivative.'),
        err(poly([[4 * a, 2], [3 * b, 1], [2 * c, 0]]), 'Lowered the index twice but brought it down once.', 'Each differentiation brings the index down as a multiplier.'),
        err(poly([[12 * a, 2], [6 * b, 1], [2 * c + d, 0]]), 'Kept the term from x.', `${coef(d, 'x')} gives ${num(d)} at the first step and 0 at the second.`),
      ],
    });
  }),
  verify(q) {
    const f = after(q.prompt.text, 'y = ');
    return [1.3, 2.4].every((x) => {
      const h = 1e-3;
      const v = (t: number) => evalExpr(f, { x: t });
      return close((v(x + h) - 2 * v(x) + v(x - h)) / (h * h), evalExpr(answerText(q), { x }), 1e-3);
    });
  },
};

export const secondExpTemplate: Template<McqQuestion> = {
  ...mcqMeta('second-derivative-at-zero', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const k = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5]);
    const b = rng.pick([-6, -5, -3, -2, 2, 3, 5, 6]);
    const c = rng.pick([-7, -4, 3, 5, 8]);
    const answer = a * k * k + 2 * b;
    if (answer === 0) return null;
    const E = expOf(coef(k, 'x'));
    const y = joinTerms([coef(a, E), coef(b, 'x²'), coef(c, 'x')]);
    return valueMcq(rng, {
      prompt: rich(`For y = ${y}, find the value of d²y/dx² at x = 0.`),
      conventions: ['e⁰ = 1.'],
      hints: ['Differentiate twice before putting x = 0.'],
      working: [
        rule('First', `dy/dx = ${joinTerms([coef(a * k, E), coef(2 * b, 'x'), num(c)])}`),
        rule('Second', `d²y/dx² = ${joinTerms([coef(a * k * k, E), num(2 * b)])}`),
        rule('At x = 0', `${a * k * k} ${signed(2 * b)} = ${num(answer)}`),
      ],
      explanation: `Each differentiation of e^(kx) brings down k, so two of them bring down k², which is ${k * k} here.`,
      answer: whole(answer),
      errors: [
        err(whole(a * k + c), 'Stopped at dy/dx.', 'The value asked for is of the second derivative.', true),
        err(whole(a * k + 2 * b), `Brought ${num(k)} down only once.`, `Two differentiations bring down ${num(k)} twice.`),
        err(whole(a * k * k + b), `Left the 2 out when differentiating ${coef(b, 'x²')}.`, `Its second derivative is ${num(2 * b)}.`),
        err(whole(a), 'Put x = 0 into y.', 'That is the value of y, not of d²y/dx².'),
        err(whole(answer + c), 'Kept the term from x.', `${coef(c, 'x')} has second derivative 0.`),
      ],
    });
  }),
  verify(q) {
    const f = between(q.prompt.text, 'y = ', ', find');
    const h = 1e-3;
    const v = (t: number) => evalExpr(f, { x: t });
    return close((v(h) - 2 * v(0) + v(-h)) / (h * h), answerFigure(q), 1e-3);
  },
};

export const secondAsMultipleTemplate: Template<McqQuestion> = {
  ...mcqMeta('second-derivative-as-a-multiple-of-y', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const b = rng.int(2, 9);
    const k = rng.int(2, 7);
    if (a === b) return null;
    const up = expOf(`${k}x`);
    const down = expOf(`−${k}x`);
    const sign = rng.bool() ? 1 : -1;
    const y = joinTerms([coef(a, up), coef(sign * b, down)]);
    const first = joinTerms([coef(a * k, up), coef(-sign * b * k, down)]);
    const second = joinTerms([coef(a * k * k, up), coef(sign * b * k * k, down)]);
    return valueMcq(rng, {
      prompt: rich(`For y = ${y}, d²y/dx² is what multiple of y?`),
      conventions: ['e is the base of natural logarithms.'],
      hints: ['Differentiate twice. Compare the result with y term by term.'],
      working: [rule('First', `dy/dx = ${first}`), rule('Second', `d²y/dx² = ${second} = ${k * k}y`)],
      explanation: `Each term brings down its coefficient of x twice, and ${k} × ${k} and (−${k}) × (−${k}) are both ${k * k}, so the whole of y is multiplied by ${k * k}.`,
      answer: whole(k * k),
      errors: [
        err(whole(k), `Brought ${k} down only once.`, `Two differentiations bring down ${k} twice.`, true),
        err(whole(2 * k), `Doubled ${k} in place of squaring it.`, `The coefficient multiplies each time, so ${k} × ${k}.`),
        err(whole(-(k * k)), 'Kept a minus sign from the second term.', `(−${k}) × (−${k}) is positive.`),
        err(whole(k * k * k), `Brought ${k} down three times.`, 'd²y/dx² is two differentiations.'),
      ],
    });
  }),
  verify(q) {
    const f = between(q.prompt.text, 'y = ', ', d²y');
    const h = 1e-3;
    const v = (t: number) => evalExpr(f, { x: t });
    return close((v(0.4 + h) - 2 * v(0.4) + v(0.4 - h)) / (h * h) / v(0.4), answerFigure(q), 1e-3);
  },
};

export const secondLogTemplate: Template<McqQuestion> = {
  ...mcqMeta('second-derivative-of-a-product', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 7);
    const m = rng.int(1, 4);
    const withLog = `${coef(m * k * (k - 1), xp(k - 2))} log x`;
    const rest = (c: number) => coef(m * c, xp(k - 2));
    const y = `${coef(m, xp(k))} log x`;
    const first = joinTerms([`${coef(m * k, xp(k - 1))} log x`, coef(m, xp(k - 1))]);
    return exprMcq(rng, {
      prompt: rich(`Find d²y/dx² for y = ${y}.`),
      conventions: [LN, POSITIVE_X],
      hints: ['Use the product rule for dy/dx, and then again on its first term.'],
      working: [
        rule('First', `dy/dx = ${first}`),
        rule('Second', `d²y/dx² = ${joinTerms([withLog, rest(k), rest(k - 1)])}`),
        rule('Collect', `d²y/dx² = ${joinTerms([withLog, rest(2 * k - 1)])}`),
      ],
      explanation: `dy/dx has a product in it, so the second step uses the product rule again; that gives ${rest(k)}, and the other term gives ${rest(k - 1)}.`,
      correct: joinTerms([withLog, rest(2 * k - 1)]),
      errors: [
        err(first, 'Stopped at the first derivative.', 'd²y/dx² needs a second differentiation.', true),
        err(joinTerms([withLog, rest(k - 1)]), 'Forgot the product rule at the second step.', `The term with log x in dy/dx is a product, and gives the extra ${rest(k)}.`),
        err(withLog, 'Kept only the term with log x.', 'The terms without log x stay in the answer.'),
        err(joinTerms([withLog, rest(k)]), `Left out the derivative of ${coef(m, xp(k - 1))}.`, `That term gives ${rest(k - 1)} at the second step.`),
      ],
    });
  }),
  verify(q) {
    const f = after(q.prompt.text, 'y = ');
    return [1.3, 2.4].every((x) => {
      const h = 1e-3;
      const v = (t: number) => evalExpr(f, { x: t });
      return close((v(x + h) - 2 * v(x) + v(x - h)) / (h * h), evalExpr(answerText(q), { x }), 1e-3);
    });
  },
};
