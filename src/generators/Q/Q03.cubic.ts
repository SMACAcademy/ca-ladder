/**
 * Q03 cubic equations (c9): finding a root by trial, factorising to find all three, and a missing
 * coefficient from a known root. Each verify substitutes into the printed cubic.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  answerText,
  equationsIn,
  err,
  evaluate,
  gapOf,
  holds,
  mcqMeta,
  nonZero,
  poly,
  show,
  signed,
  slipMcq,
  valuesIn,
  withRetries,
  type McqBody,
} from './Q03.shared';

/** Three different whole roots other than zero, no two of them opposite. */
function threeRoots(rng: Rng, size: number): [number, number, number] | null {
  const [r, s, t] = [nonZero(rng, size), nonZero(rng, size), nonZero(rng, size)];
  return new Set([Math.abs(r), Math.abs(s), Math.abs(t)]).size === 3 ? [r, s, t] : null;
}

/** The coefficients of (x − r)(x − s)(x − t). */
const cubicOf = (r: number, s: number, t: number) => [1, -(r + s + t), r * s + r * t + s * t, -r * s * t];

/** 'x = −1, 2 or 5', the values in ascending order. */
function threeValues(values: readonly number[]): string {
  const [a, b, c] = [...values].sort((p, q) => p - q).map(signed);
  return `x = ${a}, ${b} or ${c}`;
}

export const rootByTrialTemplate: Template<McqQuestion> = {
  ...mcqMeta('root-by-trial', 'c9', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const roots = threeRoots(rng, 6);
    if (roots === null) return null;
    const [r, s, t] = roots;
    const equation = `${poly(cubicOf(r, s, t))} = 0`;
    const value = (x: number) => (x - r) * (x - s) * (x - t);
    const [, second = 0, , constant = 0] = cubicOf(r, s, t);
    const fail = (x: number, mistake: string, key?: true) =>
      key ? err(show(x), mistake, `Putting x = ${signed(x)} gives ${signed(value(x))}, not 0.`, true) : err(show(x), mistake, `Putting x = ${signed(x)} gives ${signed(value(x))}, not 0.`);
    const text = `Trying values one at a time, which of these is a root of ${equation}?`;
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['A root makes the left side exactly 0.', 'Put each option in for x.'],
        working: [{ title: 'Substitute', text: `Putting x = ${signed(r)} makes the left side 0, so (${poly([1, -r])}) is a factor` }],
        explanation: `x = ${signed(r)} makes the left side 0, and the other three values do not.`,
        correct: show(r),
        errors: [
          fail(-r, 'Took the factor (x − m) as giving the root −m.', true),
          ...(Math.abs(constant) <= 30 ? [fail(constant, 'Took the constant term as a root without trying it.')] : []),
          fail(1, 'Assumed x = 1 works without putting it in.'),
          fail(-1, 'Assumed x = −1 works without putting it in.'),
          ...(second === 0 ? [] : [fail(second, 'Took the coefficient of x² as a root without trying it.')]),
        ].filter((e) => value(valuesIn(e.value)[0] ?? 0) !== 0),
      },
      (o) => holds(equation, { x: valuesIn(o)[0] ?? NaN }),
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    return q.options.every((o) => holds(eq, { x: valuesIn(o.text)[0] ?? NaN }) === (o.id === q.answer));
  },
};

export const allRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('cubic-all-roots', 'c9', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const roots = threeRoots(rng, 7);
    if (roots === null) return null;
    const [r, s, t] = roots;
    const equation = `${poly(cubicOf(r, s, t))} = 0`;
    const given = rng.bool();
    const text = given ? `Given that ${signed(r)} is one root, find all the roots of ${equation}.` : `Solve for x: ${equation}.`;
    const quotient = poly([1, -(s + t), s * t]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['Find one root by trial, starting with small numbers.', 'Divide out that factor to leave a quadratic, then factorise it.'],
        working: [
          { title: 'One root', text: `x = ${signed(r)} makes the left side 0, so (${poly([1, -r])}) is a factor` },
          { title: 'The other factor', text: `The cubic = (${poly([1, -r])})(${quotient})` },
          { title: 'Quadratic', text: `${quotient} = 0 gives x = ${signed(s)} or x = ${signed(t)}` },
        ],
        explanation: `The cubic factorises as (${poly([1, -r])})(${poly([1, -s])})(${poly([1, -t])}), so its roots are ${signed(r)}, ${signed(s)} and ${signed(t)}.`,
        correct: threeValues([r, s, t]),
        errors: [
          err(threeValues([-r, -s, -t]), 'Read the roots off the factors without changing sign.', `The factor (${poly([1, -r])}) gives x = ${signed(r)}.`, true),
          err(threeValues([r, -s, t]), 'Changed the sign of one root.', `The roots must add up to ${signed(r + s + t)}.`),
          err(threeValues([r, s, -t]), 'Changed the sign of one root.', `The roots must add up to ${signed(r + s + t)}.`),
          err(threeValues([-r, s, t]), 'Changed the sign of one root.', `The roots must add up to ${signed(r + s + t)}.`),
        ],
      },
      (o) => valuesIn(o).every((x) => holds(equation, { x })),
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    return q.options.every((o) => {
      const v = valuesIn(o.text);
      return (new Set(v).size === 3 && v.every((x) => holds(eq, { x }))) === (o.id === q.answer);
    });
  },
};

export const missingCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('cubic-missing-coefficient', 'c9', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const roots = threeRoots(rng, 6);
    if (roots === null) return null;
    const [r, s, t] = roots;
    if (Math.abs(r) < 2) return null;
    const [, k = 0, b = 0, c = 0] = cubicOf(r, s, t);
    if (k === 0 || b === 0) return null;
    const rest = poly([b, c]);
    const equation = `x³ + kx² ${rest.startsWith('−') ? `− ${rest.slice(1)}` : `+ ${rest}`} = 0`;
    const kText = (v: string) => (v === '' ? '' : `k = ${v}`);
    const part = r ** 3 + b * r + c;
    return slipMcq(
      rng,
      {
        prompt: rich(`If ${signed(r)} is a root of ${equation}, what is k?`),
        conventions: [],
        hints: [`Put x = ${signed(r)} into the equation.`, `That gives a simple equation in k, with k multiplied by ${r * r}.`],
        working: [
          { title: 'Substitute', text: `${signed(r ** 3)} + ${r * r}k ${b * r < 0 ? '−' : '+'} ${Math.abs(b * r)} ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0` },
          { title: 'Collect', text: `${r * r}k = ${signed(-part)}` },
          { title: 'Value', text: `k = ${signed(k)}` },
        ],
        explanation: `A root makes the left side 0, so ${r * r}k = ${signed(-part)} and k = ${signed(k)}.`,
        correct: kText(show(k)),
        errors: [
          err(kText(show(-k)), 'Lost the sign when moving the numbers across.', `${r * r}k = ${signed(-part)}, so k = ${signed(k)}.`, true),
          err(kText(show(-part, r)), `Took x² as ${signed(r)} rather than ${r * r}.`, `x² at x = ${signed(r)} is ${r * r}.`),
          err(kText(show(-part, 2 * r)), `Doubled ${signed(r)} instead of squaring it.`, `x² at x = ${signed(r)} is ${r * r}, not ${signed(2 * r)}.`),
          err(kText(show(-(-(r ** 3) - b * r + c), r * r)), `Put in x = ${signed(-r)} instead of x = ${signed(r)}.`, `The root is ${signed(r)}, so that is the value to substitute.`),
        ],
      },
      (o) => holds(equation, { x: r, k: valuesIn(o)[0] ?? NaN }),
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const r = valuesIn(q.prompt.text)[0] ?? NaN;
    const f = (k: number) => gapOf(eq, k)(r);
    // The left side is a straight line in k, so two values fix it.
    const slope = f(1) - f(0);
    const k = -f(0) / slope;
    const a = valuesIn(answerText(q))[0] ?? NaN;
    return Math.abs(a - k) < 1e-9 && evaluate('x²', { x: r }) === slope;
  },
};
