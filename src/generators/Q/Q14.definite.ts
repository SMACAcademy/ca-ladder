/**
 * Q14 definite integrals (c6) and their properties (c7). Stems that print an integrand are checked
 * by Simpson's rule on the printed text. Stems that give values of an unnamed function are checked
 * with a sample function that has those values.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  F,
  LOG_E,
  NO_CONSTANT,
  answerText,
  err,
  frac,
  mcqMeta,
  readExpression,
  same,
  simpson,
  sum,
  sup,
  textMcq,
  val,
  valueMcq,
  verifyDefinite,
  withRetries,
  type McqBody,
} from './Q14.shared';

const range = (a: number, b: number) => `from x = ${val(F(a))} to x = ${val(F(b))}`;

// ---------------------------------------------------------------- c6: definite integrals

export const definitePolynomialTemplate: Template<McqQuestion> = {
  ...mcqMeta('definite-polynomial', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q, r] = [rng.int(1, 3) * 3, rng.int(1, 4) * 2, rng.int(1, 9)];
    const a = rng.int(1, 3);
    const b = a + rng.int(1, 3);
    const G = (x: number) => (p / 3) * x ** 3 + (q / 2) * x ** 2 + r * x;
    const f = (x: number) => p * x * x + q * x + r;
    const anti = sum([[p / 3, 'x³'], [q / 2, 'x²'], [r, 'x']]);
    return valueMcq(rng, {
      prompt: rich(`Evaluate ∫ (${sum([[p, 'x²'], [q, 'x'], [r, '']])}) dx ${range(a, b)}.`),
      conventions: [NO_CONSTANT],
      hints: ['Integrate, then take the value at the upper limit minus the value at the lower limit.'],
      working: [
        { title: 'Integrate', text: anti },
        { title: `Value at ${b}`, text: `${G(b)}` },
        { title: `Value at ${a}`, text: `${G(a)}` },
        { title: 'Subtract', text: `${G(b)} − ${G(a)} = ${G(b) - G(a)}` },
      ],
      explanation: 'A definite integral is F(upper limit) − F(lower limit). Any constant would cancel in the subtraction, so none is written.',
      answer: frac(G(b) - G(a)),
      errors: [
        err(frac(G(b) + G(a)), 'Added the two values.', 'The value at the lower limit is subtracted.', true),
        err(frac(G(b)), 'Left out the lower limit.', `The lower limit is ${a}, not 0, so its value has to be taken away.`),
        err(frac(f(b) - f(a)), 'Put the limits into the integrand without integrating.', 'The limits go into the integrated function.'),
      ],
    });
  }),
  verify: verifyDefinite,
};

export const definiteLogExpTemplate: Template<McqQuestion> = {
  ...mcqMeta('definite-log-or-exponential', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 9);
    const kind = rng.int(0, 2);
    if (kind === 0) {
      const a = rng.int(2, 5);
      const b = a + rng.int(1, 6);
      const lg = (n: ReturnType<typeof F>) => `log ${n.denominator === 1 ? val(n) : `(${val(n)})`}`;
      const correct = sum([[k, lg(F(b, a))]]);
      return textMcq(rng, {
        prompt: rich(`Evaluate ∫ ${k}/x dx ${range(a, b)}.`),
        conventions: [NO_CONSTANT, LOG_E],
        hints: [`Integrate ${k}/x to ${k} log x.`, 'log b − log a = log (b/a).'],
        working: [
          { title: 'Integrate', text: `${k} log x` },
          { title: 'Limits', text: `${k}(log ${b} − log ${a})` },
          { title: 'One logarithm', text: correct },
        ],
        explanation: 'The difference of two logarithms is the logarithm of the quotient.',
        correct,
        errors: [
          err(sum([[k, lg(F(a, b))]]), 'Subtracted the upper value from the lower.', 'The order is upper limit minus lower limit.', true),
          err(sum([[k, lg(F(a * b))]]), 'Added the two logarithms.', 'The lower limit is subtracted, and a difference of logarithms is a quotient.'),
          err(sum([[k, lg(F(b))]]), 'Left out the lower limit.', `The lower limit is ${a}, and log ${a} is not 0.`),
          err(sum([[F(k * (b - a), a * b), '']]), 'Took the integral of 1/x as −1/x.', 'The integral of 1/x is log x.'),
        ],
      });
    }
    if (kind === 1) {
      const b = rng.int(2, 7);
      const bracket = (end: number) => `${k}(${b} log ${b} − ${end})`;
      return textMcq(rng, {
        prompt: rich(`Evaluate ∫ ${k} log x dx ${range(1, b)}.`),
        conventions: [NO_CONSTANT, LOG_E],
        hints: ['By parts, ∫ log x dx = x log x − x.', 'log 1 = 0.'],
        working: [
          { title: 'Integrate', text: `${k}(x log x − x)` },
          { title: 'Upper limit', text: `${k}(${b} log ${b} − ${b})` },
          { title: 'Lower limit', text: `${k}(0 − 1) = −${k}` },
          { title: 'Subtract', text: bracket(b - 1) },
        ],
        explanation: 'At the lower limit log 1 is 0 but the −x term gives −1, and taking that away adds 1 inside the bracket.',
        correct: bracket(b - 1),
        errors: [
          err(bracket(b), 'Took the value at the lower limit as 0.', 'log 1 is 0, but the −x term gives −1 there.', true),
          err(bracket(b + 1), 'Added the value at the lower limit.', 'The value at the lower limit is subtracted.'),
          err(`${k * b} log ${b}`, 'Stopped before the second part of by parts.', 'The −x term is part of the integral.'),
        ],
      });
    }
    const a = rng.int(2, 5);
    const b = rng.int(1, 3);
    const m = a * b;
    if (m > 8) return null;
    const power = `e${sup(m)}`;
    const coef = F(k, a);
    const show = (c: ReturnType<typeof F>, inner: string) => (c.denominator === 1 ? (c.numerator === 1 ? inner : `${c.numerator}(${inner})`) : `(${val(c)})(${inner})`);
    return textMcq(rng, {
      prompt: rich(`Evaluate ∫ ${k}e^(${a}x) dx ${range(0, b)}.`),
      conventions: [NO_CONSTANT],
      hints: [`∫ e^(ax) dx = e^(ax)/a.`, 'e⁰ = 1, not 0.'],
      working: [
        { title: 'Integrate', text: sum([[coef, `e^(${a}x)`]]) },
        { title: 'Limits', text: `${val(coef)} × (${power} − e⁰)` },
        { title: 'Result', text: show(coef, `${power} − 1`) },
      ],
      explanation: `At the lower limit the index is 0, and e⁰ = 1, so 1 is taken away inside the bracket.`,
      correct: show(coef, `${power} − 1`),
      errors: [
        err(sum([[coef, power]]), 'Took e⁰ as 0.', 'Any non-zero number to the power 0 is 1.', true),
        err(`${k}(${power} − 1)`, `Forgot to divide by ${a}.`, `∫ e^(${a}x) dx has ${a} in the denominator.`),
        err(show(coef, `${power} + 1`), 'Added the value at the lower limit.', 'The value at the lower limit is subtracted.'),
      ],
    });
  }),
  verify: verifyDefinite,
};

export const definiteSubstitutionTemplate: Template<McqQuestion> = {
  ...mcqMeta('definite-by-substitution', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = [rng.int(1, 4), rng.int(1, 6)];
    const top = a * a + b;
    return valueMcq(rng, {
      prompt: rich(`Evaluate ∫ x(x² + ${b})² dx ${range(0, a)}.`),
      conventions: [NO_CONSTANT],
      hints: [`Put t = x² + ${b}, so x dx = dt/2.`, 'Change the limits to values of t as well.'],
      working: [
        { title: 'New limits', text: `x = 0 gives t = ${b}; x = ${a} gives t = ${top}` },
        { title: 'Integrate in t', text: `(1/2) × t³/3 = t³/6` },
        { title: 'Limits', text: `(${top}³ − ${b}³)/6 = ${val(frac(top ** 3 - b ** 3, 6))}` },
      ],
      explanation: 'When the variable changes, the limits change with it. Then there is no need to go back to x.',
      answer: frac(top ** 3 - b ** 3, 6),
      errors: [
        err(frac(a ** 3, 6), `Kept the old limits 0 and ${a} for t.`, `The limits in t are ${b} and ${top}.`, true),
        err(frac(top ** 3 - b ** 3, 3), 'Forgot the 1/2 from dt = 2x dx.', 'x dx is dt/2.'),
        err(frac(top ** 3, 6), `Took the lower limit in t as 0.`, `At x = 0, t = ${b}, not 0.`),
      ],
    });
  }),
  verify: verifyDefinite,
};

// ---------------------------------------------------------------- c7: properties

const WHOLE_F = 'f is a function whose integrals below exist.';

export const givenValuesTemplate: Template<McqQuestion> = {
  ...mcqMeta('property-from-given-values', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.int(0, 2);
    if (kind === 0) {
      const a = rng.int(0, 3);
      const b = a + rng.int(2, 5);
      const p = rng.int(3, 15);
      const k = rng.int(2, 5);
      return valueMcq(rng, {
        prompt: rich(`Given ∫ f(x) dx ${range(a, b)} is ${p}, find ∫ ${k}f(t) dt from t = ${b} to t = ${a}.`),
        conventions: [WHOLE_F, 'The answer may be negative.'],
        hints: ['The letter used for the variable makes no difference.', 'Swapping the limits changes the sign.'],
        working: [
          { title: 'Change of letter', text: `∫ f(t) dt from ${a} to ${b} is also ${p}` },
          { title: 'Swap the limits', text: `∫ f(t) dt from ${b} to ${a} is −${p}` },
          { title: `Multiply by ${k}`, text: `${k} × (−${p}) = −${k * p}` },
        ],
        explanation: 'The variable of integration is only a label, and swapping the limits changes the sign.',
        answer: frac(-k * p),
        errors: [
          err(frac(k * p), 'Kept the sign when the limits were swapped.', 'Swapping the limits changes the sign.', true),
          err(frac(-p), `Forgot the multiplier ${k}.`, `The constant ${k} stays outside the integral as a multiplier.`),
          err(frac(p), `Forgot the multiplier ${k} and kept the sign.`, 'Both the multiplier and the swapped limits count.'),
        ],
      });
    }
    if (kind === 1) {
      const a = rng.int(0, 2);
      const c = a + rng.int(1, 3);
      const b = c + rng.int(1, 3);
      const q = rng.int(3, 12);
      const rest = rng.int(2, 12);
      if (q === rest) return null;
      const p = q + rest;
      return valueMcq(rng, {
        prompt: rich(`Given ∫ f(x) dx ${range(a, b)} is ${p} and ∫ f(x) dx ${range(a, c)} is ${q}, find ∫ f(x) dx ${range(c, b)}.`),
        conventions: [WHOLE_F],
        hints: [`The interval ${a} to ${b} is split at ${c}.`],
        working: [
          { title: 'Split', text: `${p} = ${q} + (the part from ${c} to ${b})` },
          { title: 'Subtract', text: `${p} − ${q} = ${rest}` },
        ],
        explanation: 'An integral over an interval is the sum of the integrals over its two parts.',
        answer: frac(rest),
        errors: [
          err(frac(p + q), 'Added the two given values.', `The value ${p} is already the whole, so ${q} is a part of it.`, true),
          err(frac(q - p), 'Subtracted the whole from the part.', 'The part left is the whole minus the known part.'),
          err(frac(p), 'Gave the whole interval.', `The question asks only for the part from ${c} to ${b}.`),
        ],
      });
    }
    const a = rng.int(2, 4);
    const n = rng.int(2, 5);
    const p = rng.int(3, 9);
    return valueMcq(rng, {
      prompt: rich(`f(x + ${a}) = f(x) for every x, and ∫ f(x) dx ${range(0, a)} is ${p}. Find ∫ f(x) dx ${range(0, n * a)}.`),
      conventions: [WHOLE_F],
      hints: [`f repeats every ${a}, so ${n * a} is ${n} repeats.`],
      working: [
        { title: 'Count the repeats', text: `${n * a} ÷ ${a} = ${n}` },
        { title: 'Multiply', text: `${n} × ${p} = ${n * p}` },
      ],
      explanation: `Over 0 to na the same stretch of f comes n times, so the integral is n times the integral from 0 to a.`,
      answer: frac(n * p),
      errors: [
        err(frac(n * a * p), `Multiplied by the upper limit ${n * a}.`, `The multiplier is the number of repeats, ${n}.`, true),
        err(frac(p), 'Took the integral over one repeat only.', `There are ${n} repeats in the interval.`),
        err(frac(n + p), 'Added the number of repeats.', 'Each repeat adds the whole of the integral, so it is a multiplication.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const ans = readExpression(answerText(q))(0);
    const n = (s: string | undefined) => Number((s ?? '').replace('−', '-'));
    const m0 = /^Given ∫ f\(x\) dx from x = (\d+) to x = (\d+) is (\d+), find ∫ (\d+)f\(t\) dt from t = (\d+) to t = (\d+)\.$/.exec(t);
    if (m0) {
      // f constant at p/(b − a) has the given integral.
      const [a, b, p, k, u, v] = [n(m0[1]), n(m0[2]), n(m0[3]), n(m0[4]), n(m0[5]), n(m0[6])];
      return u === b && v === a && same(ans, (k * (p / (b - a)) * (v - u)));
    }
    const m1 = /^Given ∫ f\(x\) dx from x = (\d+) to x = (\d+) is (\d+) and ∫ f\(x\) dx from x = (\d+) to x = (\d+) is (\d+), find ∫ f\(x\) dx from x = (\d+) to x = (\d+)\.$/.exec(t);
    if (m1) {
      // f is one constant on each part, so the two given values fix it.
      const [a, b, p, , c, q2, u, v] = [n(m1[1]), n(m1[2]), n(m1[3]), n(m1[4]), n(m1[5]), n(m1[6]), n(m1[7]), n(m1[8])];
      const later = (p - q2) / (b - c);
      return u === c && v === b && a < c && c < b && same(ans, later * (v - u));
    }
    const m2 = /^f\(x \+ (\d+)\) = f\(x\) for every x, and ∫ f\(x\) dx from x = 0 to x = (\d+) is (\d+)\. Find ∫ f\(x\) dx from x = 0 to x = (\d+)\.$/.exec(t);
    if (!m2) return false;
    const [a, a2, p, top] = [n(m2[1]), n(m2[2]), n(m2[3]), n(m2[4])];
    if (a !== a2) return false;
    // A sample with that period and that integral.
    const f = (x: number) => (p / a) * (1 + Math.sin((2 * Math.PI * x) / a));
    return Math.abs(simpson(f, 0, top) - ans) < 1e-6;
  },
};

export const oddEvenTemplate: Template<McqQuestion> = {
  ...mcqMeta('odd-and-even-parts', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 4);
    const [o, q] = [4 * rng.int(1, 3), 2 * rng.int(1, 5)];
    if (rng.pick([true, false])) {
      const [p, r] = [3 * rng.int(1, 3), rng.int(1, 9)];
      const even = 2 * ((p / 3) * a ** 3 + r * a);
      const oddPart = 2 * ((o / 4) * a ** 4 + (q / 2) * a ** 2);
      return valueMcq(rng, {
        prompt: rich(`Evaluate ∫ (${sum([[o, 'x³'], [p, 'x²'], [q, 'x'], [r, '']])}) dx ${range(-a, a)}.`),
        conventions: [NO_CONSTANT],
        hints: ['Odd powers of x are odd functions, so over −a to a they give 0.', 'Even powers and the constant give twice the integral from 0 to a.'],
        working: [
          { title: 'Odd part', text: `${sum([[o, 'x³'], [q, 'x']])} gives 0` },
          { title: 'Even part', text: `2 × ∫ (${sum([[p, 'x²'], [r, '']])}) dx ${range(0, a)} = ${even}` },
        ],
        explanation: 'Over limits −a and a, an odd function cancels and an even function doubles its integral from 0 to a.',
        answer: frac(even),
        errors: [
          err(frac(even + oddPart), 'Doubled the whole function, odd powers included.', 'Doubling is only for an even function. The odd powers cancel.', true),
          err(frac(even / 2), `Kept the even part from 0 to ${a} without doubling.`, 'The even part counts on both sides of 0.'),
          err(frac(0), 'Took the whole function as odd.', 'The x² term and the constant are even, so they do not cancel.'),
        ],
      });
    }
    const half = (o / 4) * a ** 4 + (q / 2) * a ** 2;
    return valueMcq(rng, {
      prompt: rich(`Evaluate ∫ (${sum([[o, 'x³'], [q, 'x']])}) dx ${range(-a, a)}.`),
      conventions: [NO_CONSTANT],
      hints: ['Test f(−x) against f(x).'],
      working: [
        { title: 'Test', text: 'f(−x) = −f(x), so the function is odd' },
        { title: 'Property', text: 'The integral from −a to a of an odd function is 0' },
      ],
      explanation: 'An odd function takes equal and opposite values on either side of 0, so the two parts cancel.',
      answer: frac(0),
      errors: [
        err(frac(2 * half), 'Took the function as even and doubled.', 'f(−x) = −f(x) here, so it is odd.', true),
        err(frac(half), `Used only the part from 0 to ${a}.`, 'The part from −a to 0 is there too and cancels it.'),
        err(frac(2 * (o * a ** 3 + q * a)), 'Put the limits into the integrand without integrating.', 'The limits go into the integrated function, and here the two sides cancel.'),
      ],
    });
  }),
  verify: verifyDefinite,
};

export const reflectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('reflection-a-minus-x', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 9);
    const g = rng.pick([
      { u: '√x', v: `√(${n} − x)` },
      { u: '√(x + 1)', v: `√(${n + 1} − x)` },
      { u: 'x³', v: `(${n} − x)³` },
    ] as const);
    return valueMcq(rng, {
      prompt: rich(`Evaluate ∫ ${g.u}/(${g.u} + ${g.v}) dx ${range(0, n)}.`),
      conventions: [NO_CONSTANT],
      hints: [`Use ∫ f(x) dx = ∫ f(${n} − x) dx over 0 to ${n}.`, 'Call the integral I and add the two forms.'],
      working: [
        { title: 'Call it I', text: `I = ∫ ${g.u}/(${g.u} + ${g.v}) dx` },
        { title: `Replace x by ${n} − x`, text: `I = ∫ ${g.v}/(${g.v} + ${g.u}) dx` },
        { title: 'Add', text: `2I = ∫ 1 dx ${range(0, n)} = ${n}` },
        { title: 'Halve', text: `I = ${val(frac(n, 2))}` },
      ],
      explanation: 'Adding the integral to its reflection makes the top equal the bottom. The integrand becomes 1, which gives 2I, so the value is half the length of the interval.',
      answer: frac(n, 2),
      errors: [
        err(frac(n), 'Stopped at 2I.', 'The sum of the two forms is 2I, so it still has to be halved.', true),
        err(frac(n, 4), 'Halved a second time.', `2I = ${n}, and one halving gives I.`),
        err(frac(1), 'Gave the sum of the two integrands as the answer.', `The sum 1 is what is integrated for 2I. It still runs from 0 to ${n}.`),
        err(frac(0), 'Took the two forms to cancel.', 'They are added and both are positive.'),
      ],
    });
  }),
  verify: verifyDefinite,
};

export const absoluteValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('split-at-the-corner', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.int(0, 4);
    const left = rng.int(1, 4);
    const right = left + rng.int(1, 4);
    const [a, b] = [m - left, m + right];
    const inner = sum([[1, 'x'], [-m, '']]);
    return valueMcq(rng, {
      prompt: rich(`Evaluate ∫ |${inner}| dx ${range(a, b)}.`),
      conventions: [NO_CONSTANT, '|t| means t when t is positive or zero, and −t when t is negative.'],
      hints: [`The sign of ${inner} changes at x = ${m}, so split the integral there.`],
      working: [
        { title: `Left of ${m}`, text: `|${inner}| = ${m === 0 ? '−x' : `${m} − x`}, which gives ${val(frac(left * left, 2))}` },
        { title: `Right of ${m}`, text: `|${inner}| = ${inner}, which gives ${val(frac(right * right, 2))}` },
        { title: 'Add', text: val(frac(left * left + right * right, 2)) },
      ],
      explanation: `The bars change the rule at x = ${m}, so the interval is split there and each part is worked with its own rule.`,
      answer: frac(left * left + right * right, 2),
      errors: [
        err(frac(right * right - left * left, 2), 'Dropped the bars.', `Left of ${m}, ${inner} is negative but the bars make the value positive, so that part adds.`, true),
        err(frac(right * right, 2), 'Kept only the part to the right.', `The part from ${val(F(a))} to ${m} counts as well.`),
        err(frac((left + right) ** 2, 2), `Put the corner at the lower limit ${val(F(a))} and used one triangle.`, `The corner is at x = ${m}, so there are two triangles, one on each side of it.`),
      ],
    });
  }),
  verify: verifyDefinite,
};
