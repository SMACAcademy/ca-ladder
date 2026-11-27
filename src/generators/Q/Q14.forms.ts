/**
 * Q14 standard forms (c3), integration by parts (c4) and partial fractions (c5). Each verify reads
 * the printed integrand and differentiates every option numerically; the partial-fraction constants
 * are checked by putting a number in for x on both sides of the printed identity.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  CONSTANT,
  F,
  LOG_E,
  WITH_LOG,
  answerText,
  eax,
  err,
  linear,
  mcqMeta,
  plusC,
  readExpression,
  same,
  sum,
  textMcq,
  val,
  verifyIndefinite,
  withRetries,
  xp,
  type McqBody,
  type Term,
} from './Q14.shared';

const quadratic = (b: number, d: number) => sum([[1, 'x²'], [b, 'x'], [d, '']]);

// ---------------------------------------------------------------- c3: standard forms

export const numeratorIsDerivativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('numerator-is-the-derivative', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 5);
    const useCube = rng.pick([true, false]);
    const d = rng.int(1, 9);
    const b = rng.int(1, 6);
    const den = useCube ? sum([[1, 'x³'], [d, '']]) : quadratic(b, d);
    const top = useCube ? sum([[3 * k, 'x²']]) : linear(2 * k, k * b);
    const prime = useCube ? '3x²' : linear(2, b);
    const r = `log (${den})`;
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${useCube ? top : `(${top})`}/(${den}) dx.`),
      conventions: WITH_LOG,
      hints: ['Differentiate the bottom and compare it with the top.', '∫ f′(x)/f(x) dx = log f(x) + c.'],
      working: [
        { title: 'Derivative of the bottom', text: prime },
        { title: 'Compare', text: `The top is ${k} × (${prime})` },
        { title: 'Result', text: plusC(sum([[k, r]])) },
      ],
      explanation: `The top is ${k} times the derivative of the bottom, so the integral is ${k} times the logarithm of the bottom.`,
      correct: plusC(sum([[k, r]])),
      errors: [
        err(plusC(r), `Dropped the multiplier ${k}.`, `The top is ${k} times the derivative, not the derivative itself.`, true),
        err(plusC(sum([[F(1, k), r]])), `Divided by the multiplier ${k}.`, 'A constant multiplier stays outside the integral as it is.'),
        err(plusC(`${useCube ? top : `(${top})`} log (${den})`), 'Kept the whole top in front of the logarithm.', 'The top goes into dt when the bottom is put equal to t, so no x is left in front.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const differenceOfSquaresTemplate: Template<McqQuestion> = {
  ...mcqMeta('difference-of-squares', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const sq = a * a;
    const first = rng.pick([true, false]);
    const low = first ? `x − ${a}` : `${a} − x`;
    const high = first ? `x + ${a}` : `${a} + x`;
    const top = first ? low : high;
    const bottom = first ? high : low;
    const r = (p: string, q: string) => `log ((${p})/(${q}))`;
    const right = sum([[F(1, 2 * a), r(top, bottom)]]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ 1/(${first ? `x² − ${sq}` : `${sq} − x²`}) dx.`),
      conventions: [CONSTANT, LOG_E, first ? `x is greater than ${a}.` : `x lies between 0 and ${a}.`],
      hints: [`${sq} is ${a}², so a = ${a}.`, first ? '∫ 1/(x² − a²) dx = (1/2a) log ((x − a)/(x + a)) + c.' : '∫ 1/(a² − x²) dx = (1/2a) log ((a + x)/(a − x)) + c.'],
      working: [
        { title: 'Match the form', text: `a = ${a}, so 1/(2a) = 1/${2 * a}` },
        { title: 'Result', text: plusC(right) },
      ],
      explanation: `Splitting 1/(${first ? `x² − ${sq}` : `${sq} − x²`}) into partial fractions gives this form, with the factor 1/(2a) in front. Differentiating the answer gives the integrand back.`,
      correct: plusC(right),
      errors: [
        err(plusC(sum([[F(1, 2 * a), r(bottom, top)]])), 'Turned the fraction inside the logarithm upside down.', 'That changes the sign of the whole answer: its derivative is the integrand with the opposite sign.', true),
        err(plusC(sum([[F(1, a), r(top, bottom)]])), `Used 1/a, which is 1/${a}, in place of 1/(2a).`, `The factor is 1/(2a), which is 1/${2 * a}.`),
        err(plusC(sum([[F(1, 2), r(top, bottom)]])), `Left out a, so the factor is 1/2.`, `The factor is 1/(2a), which is 1/${2 * a}.`),
        err(plusC(sum([[F(1, 2 * sq), first ? r(`x − ${sq}`, `x + ${sq}`) : r(`${sq} + x`, `${sq} − x`)]])), `Took a as ${sq}.`, `${sq} is a², so a is ${a}.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const rootOnTheBottomTemplate: Template<McqQuestion> = {
  ...mcqMeta('root-on-the-bottom', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, k] = [rng.int(2, 7), rng.int(1, 5)];
    const sq = a * a;
    const s = rng.pick([1, -1]);
    const inner = (t: number) => `x² ${t === 1 ? '+' : '−'} ${sq}`;
    const lg = (t: number) => `log (x + √(${inner(t)}))`;
    const top = (body: string, c: number | ReturnType<typeof F>) => plusC(sum([[c, body]]));
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${k}/√(${inner(s)}) dx.`),
      conventions: [CONSTANT, LOG_E, s === 1 ? 'x is positive.' : `x is greater than ${a}.`],
      hints: [`${sq} is ${a}², so a = ${a}.`, `∫ 1/√(x² ${s === 1 ? '+' : '−'} a²) dx = log (x + √(x² ${s === 1 ? '+' : '−'} a²)) + c.`],
      working: [
        { title: 'Match the form', text: `A root of x² ${s === 1 ? '+' : '−'} a² on the bottom, with a = ${a}` },
        { title: 'Result', text: top(lg(s), k) },
      ],
      explanation: 'This form has no multiplier in front of the logarithm, and the sign inside the root stays as it is.',
      correct: top(lg(s), k),
      errors: [
        err(top(lg(-s), k), 'Changed the sign inside the root.', 'The form keeps the sign that the integrand has.', true),
        err(top(lg(s), F(k, a)), `Put 1/a, which is 1/${a}, in front.`, 'This form has no multiplier in front of the logarithm.'),
        err(top(`√(${inner(s)})`, 2 * k), 'Treated the root as a plain power.', `The derivative of ${inner(s)} is not on top, so t = ${inner(s)} does not work.`),
        err(top(`log ((x − ${a})/(x + ${a}))`, F(k, 2 * a)), 'Used the form for 1/(x² − a²).', 'That form has no root on the bottom.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const exponentialFormTemplate: Template<McqQuestion> = {
  ...mcqMeta('exponential-over-a-difference-of-squares', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, k] = [rng.int(3, 7), rng.int(2, 6)];
    const sq = a * a;
    const r = (p: string, q: string) => `log ((${p})/(${q}))`;
    const [low, high] = [`eˣ − ${a}`, `eˣ + ${a}`];
    const right = plusC(sum([[F(k, 2 * a), r(low, high)]]));
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${k}eˣ/(e²ˣ − ${sq}) dx.`),
      conventions: [CONSTANT, LOG_E, `eˣ is greater than ${a}.`],
      hints: ['Put t = eˣ, so dt = eˣ dx.', `Then ∫ 1/(t² − ${a}²) dt is a standard form.`],
      working: [
        { title: 'Substitute', text: `${k} ∫ 1/(t² − ${a}²) dt` },
        { title: 'Standard form', text: `${k} × (1/${2 * a}) log ((t − ${a})/(t + ${a}))` },
        { title: 'Back to x', text: right },
      ],
      explanation: `eˣ dx is exactly dt, and e²ˣ is t², so the form for 1/(t² − a²) applies with a = ${a}.`,
      correct: right,
      errors: [
        err(plusC(sum([[F(k, 2 * a), r(high, low)]])), 'Turned the fraction inside the logarithm upside down.', 'That changes the sign of the whole answer.', true),
        err(plusC(sum([[F(k, a), r(low, high)]])), `Used 1/a, which is 1/${a}, in place of 1/(2a).`, `The factor is 1/(2a), which is 1/${2 * a}.`),
        err(plusC(sum([[F(1, 2 * a), r(low, high)]])), `Dropped the multiplier ${k}.`, `The ${k} on top stays as a multiplier.`),
        err(plusC(sum([[k, `log (e²ˣ − ${sq})`]])), 'Took the top as the derivative of the bottom.', 'The derivative of e²ˣ is 2e²ˣ, not eˣ.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const rootOfSquaresTemplate: Template<McqQuestion> = {
  ...mcqMeta('root-of-a-sum-or-difference-of-squares', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const sq = a * a;
    const s = rng.pick([1, -1]);
    const inner = s === 1 ? `x² + ${sq}` : `x² − ${sq}`;
    const root = `√(${inner})`;
    const lg = `log (x + ${root})`;
    const half = '(x/2)' + root;
    const with2 = (coef: number | ReturnType<typeof F>, front = half): string => plusC(sum([[1, front], [coef, lg]]));
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${root} dx.`),
      conventions: [CONSTANT, LOG_E, s === 1 ? 'x is positive.' : `x is greater than ${a}.`],
      hints: [`${sq} is ${a}², so a = ${a}.`, s === 1 ? 'The form with + inside the root has + before the logarithm.' : 'The form with − inside the root has − before the logarithm.'],
      working: [
        { title: 'Standard form', text: `∫ √(x² ${s === 1 ? '+' : '−'} a²) dx = (x/2)√(x² ${s === 1 ? '+' : '−'} a²) ${s === 1 ? '+' : '−'} (a²/2) log (x + √(x² ${s === 1 ? '+' : '−'} a²)) + c` },
        { title: 'Put a = ' + a, text: with2(F(s * sq, 2)) },
      ],
      explanation: `The sign before the logarithm follows the sign inside the root, and a²/2 is ${val(F(sq, 2))}.`,
      correct: with2(F(s * sq, 2)),
      errors: [
        err(with2(F(-s * sq, 2)), 'Took the wrong sign before the logarithm.', `With ${s === 1 ? '+' : '−'} inside the root the logarithm term has ${s === 1 ? '+' : '−'} too.`, true),
        err(with2(s * sq), 'Forgot to halve a².', `The multiplier of the logarithm is a²/2, which is ${val(F(sq, 2))}.`),
        err(with2(F(s * sq, 2), `x${root}`), 'Forgot to halve x.', 'The first term is (x/2) times the root.'),
        err(plusC(half), 'Dropped the logarithm term.', 'The formula has two terms, and the second carries a²/2.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

interface Bracket {
  /** Printed bracket f(x) + f′(x). */
  inside: string;
  f: string;
  fPrime: string;
  /** e to the x times this is what comes from integrating the bracket on its own. */
  integrated: string;
  hasLog: boolean;
}

function bracketFor(kind: number, n: number): Bracket {
  if (kind === 0) {
    return {
      inside: sum([[1, xp(n)], [n, xp(n - 1)]]),
      f: xp(n),
      fPrime: sum([[n, xp(n - 1)]]),
      integrated: sum([[F(1, n + 1), xp(n + 1)], [1, xp(n)]]),
      hasLog: false,
    };
  }
  if (kind === 1) {
    return { inside: 'log x + 1/x', f: 'log x', fPrime: '1/x', integrated: 'x log x − x + log x', hasLog: true };
  }
  return { inside: '1/(x + 2) − 1/(x + 2)²', f: '1/(x + 2)', fPrime: '−1/(x + 2)²', integrated: 'log (x + 2) + 1/(x + 2)', hasLog: true };
}

export const exponentialBracketTemplate: Template<McqQuestion> = {
  ...mcqMeta('e-to-x-with-a-function-and-its-derivative', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.int(0, 2);
    const b = bracketFor(kind, rng.pick([2, 4, 5, 6]));
    const product = (body: string) => {
      if (body === b.f || body === b.fPrime) {
        if (body.startsWith('−1/')) return `−eˣ/${body.slice(3)}`;
        if (body.startsWith('1/')) return `eˣ/${body.slice(2)}`;
      }
      if (/ [+−] /.test(body)) return `eˣ(${body})`;
      return body.startsWith('log') ? `eˣ ${body}` : `${body}eˣ`;
    };
    return textMcq(rng, {
      prompt: rich(`Find ∫ eˣ(${b.inside}) dx.`),
      conventions: b.hasLog ? [CONSTANT, LOG_E, 'x is positive.'] : [CONSTANT],
      hints: ['∫ eˣ{f(x) + f′(x)} dx = eˣ f(x) + c.', 'Find which part of the bracket is the derivative of the other.'],
      working: [
        { title: 'Pick f(x)', text: `f(x) = ${b.f}, and then f′(x) = ${b.fPrime}` },
        { title: 'Result', text: plusC(product(b.f)) },
      ],
      explanation: `The bracket is a function and its derivative, so the answer is eˣ times the function. Differentiating ${product(b.f)} by the product rule gives the integrand back.`,
      correct: plusC(product(b.f)),
      errors: [
        err(plusC(product(b.fPrime)), 'Kept the derivative part instead of the function.', 'The result is eˣ times f(x), the part whose derivative is also in the bracket.', true),
        err(plusC(product(b.inside)), 'Kept the whole bracket.', 'That only drops the integral sign. The derivative part is used up by the product rule.'),
        err(plusC(product(b.integrated)), 'Integrated the bracket alone and kept eˣ.', 'The integral of a product is not eˣ times the integral of the other factor.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

// ---------------------------------------------------------------- c4: integration by parts

export const logByPartsTemplate: Template<McqQuestion> = {
  ...mcqMeta('log-by-parts', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 9);
    const main = `${k}x log x`;
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${k} log x dx.`),
      conventions: [CONSTANT, LOG_E, 'x is positive.'],
      hints: ['Take log x as the first function and 1 as the second.'],
      working: [
        { title: 'By parts', text: '∫ log x dx = x log x − ∫ x × (1/x) dx' },
        { title: 'Simplify', text: 'x log x − ∫ 1 dx = x log x − x' },
        { title: `Multiply by ${k}`, text: plusC(`${main} − ${k}x`) },
      ],
      explanation: `log x has no formula of its own in the list, so it is taken with 1 as a second function. The result is x log x − x, times ${k}.`,
      correct: plusC(`${main} − ${k}x`),
      errors: [
        err(plusC(main), 'Stopped before the second part of the formula.', 'By parts has a second integral to take away: ∫ x × (1/x) dx = x.', true),
        err(plusC(`${main} + ${k}x`), 'Added the second part instead of subtracting.', 'The formula subtracts the second integral.'),
        err(plusC(`${k}/x`), 'Differentiated log x.', `${k}/x is the derivative of ${k} log x, not its integral.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const xExpByPartsTemplate: Template<McqQuestion> = {
  ...mcqMeta('x-times-exponential-by-parts', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 6);
    const E = eax(a);
    const xE = `x${E}`;
    const right = sum([[F(1, a), xE], [F(-1, a * a), E]]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${xE} dx.`),
      conventions: [CONSTANT],
      hints: ['Take x as the first function, since its derivative is simple.', `∫ ${E} dx = ${E}/${a}.`],
      working: [
        { title: 'By parts', text: `x × ${E}/${a} − ∫ 1 × ${E}/${a} dx` },
        { title: 'Second integral', text: `∫ ${E}/${a} dx = ${E}/${a * a}` },
        { title: 'Result', text: plusC(right) },
      ],
      explanation: `Taking x first means the second integral has no x in it. The second term is divided by ${a} twice.`,
      correct: plusC(right),
      errors: [
        err(plusC(sum([[F(1, a), xE], [F(1, a * a), E]])), 'Added the second part instead of subtracting.', 'The formula subtracts the second integral.', true),
        err(plusC(sum([[F(1, a), xE], [F(-1, a), E]])), `Divided the second term by ${a} only once.`, `It is divided by ${a} once for each of the two integrations, which makes ${a * a}.`),
        err(plusC(sum([[F(1, 2 * a), `x²${E}`]])), 'Integrated the two factors separately and multiplied.', 'The integral of a product is not the product of the integrals.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const powerTimesLogTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-times-log-by-parts', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([2, 4, 5, 6]);
    const up = xp(n + 1);
    const first = `(${up}/${n + 1}) log x`;
    const right = sum([[1, first], [F(-1, (n + 1) * (n + 1)), up]]);
    return textMcq(rng, {
      prompt: rich(`Find ∫ ${xp(n)} log x dx.`),
      conventions: [CONSTANT, LOG_E, 'x is positive.'],
      hints: ['Take log x as the first function here: it is the one that can be differentiated but not easily integrated.'],
      working: [
        { title: 'By parts', text: `log x × ${up}/${n + 1} − ∫ (1/x) × ${up}/${n + 1} dx` },
        { title: 'Simplify', text: `∫ ${xp(n)}/${n + 1} dx = ${up}/${(n + 1) * (n + 1)}` },
        { title: 'Result', text: plusC(right) },
      ],
      explanation: `After by parts the 1/x cancels one x, so the second integral is a plain power. It is divided by ${n + 1} a second time.`,
      correct: plusC(right),
      errors: [
        err(plusC(sum([[1, first], [F(-1, n + 1), up]])), `Divided the second term by ${n + 1} only once.`, `The second integral divides by ${n + 1} again, which makes ${(n + 1) * (n + 1)}.`, true),
        err(plusC(sum([[1, first], [F(1, (n + 1) * (n + 1)), up]])), 'Added the second part instead of subtracting.', 'The formula subtracts the second integral.'),
        err(plusC(first), 'Stopped before the second part of the formula.', 'By parts has a second integral to take away.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const parts2Template: Template<McqQuestion> = {
  ...mcqMeta('by-parts-twice', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 4, 5, 6]);
    const E = eax(a);
    const terms = (mid: Term, end: Term) => plusC(sum([[F(1, a), `x²${E}`], mid, end]));
    const mid: Term = [F(-2, a * a), `x${E}`];
    const end: Term = [F(2, a ** 3), E];
    return textMcq(rng, {
      prompt: rich(`Find ∫ x²${E} dx.`),
      conventions: [CONSTANT],
      hints: ['Take x² as the first function, and use by parts twice.', 'The second round is the integral of x times the exponential.'],
      working: [
        { title: 'First round', text: `x² × ${E}/${a} − ∫ 2x × ${E}/${a} dx` },
        { title: 'Second round', text: `∫ x${E} dx = x${E}/${a} − ${E}/${a * a}` },
        { title: 'Put together', text: terms(mid, end) },
      ],
      explanation: 'Each round lowers the power of x by one, so two rounds clear it. The signs run +, −, +.',
      correct: terms(mid, end),
      errors: [
        err(terms(mid, [F(-2, a ** 3), E]), 'Lost the sign on the last term.', 'The second round sits inside a minus, so minus a minus makes the last term positive.', true),
        err(plusC(sum([[F(1, a), `x²${E}`], mid])), 'Stopped after the first step of the second round.', `The second round has its own integral, which gives the last term.`),
        err(terms([F(-1, a * a), `x${E}`], [F(1, a ** 3), E]), 'Lost the factor 2 from the derivative of x².', 'The derivative of x² is 2x, so 2 stays in front of the second round.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

// ---------------------------------------------------------------- c5: partial fractions

/** 'x − 3', or 'x + 3' for a negative root. */
const minusRoot = (r: number) => linear(1, -r);

interface TwoRoots {
  A: number;
  B: number;
  r: number;
  s: number;
  top: string;
  den: string;
}

function twoRoots(rng: Rng): TwoRoots | null {
  const r = rng.int(1, 3);
  const s = r + rng.int(2, 4);
  const A = rng.int(1, 6) * rng.pick([1, -1]);
  const B = rng.int(1, 6) * rng.pick([1, -1]);
  if (A === B || A === -B) return null;
  const p = A + B;
  const q = -(A * s + B * r);
  return { A, B, r, s, top: linear(p, q), den: `(${minusRoot(r)})(${minusRoot(s)})` };
}

export const partialConstantsTemplate: Template<McqQuestion> = {
  ...mcqMeta('partial-fraction-constants', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const t = twoRoots(rng);
    if (t === null) return null;
    const { A, B, r, s, top, den } = t;
    const pair = (a: number, b: number) => `A = ${val(F(a))}, B = ${val(F(b))}`;
    const atR = A * (r - s);
    const atS = B * (s - r);
    return textMcq(rng, {
      prompt: rich(`(${top})/(${den}) = A/(${minusRoot(r)}) + B/(${minusRoot(s)}) for every x other than ${r} and ${s}. Find A and B.`),
      conventions: ['A and B are constants.'],
      hints: ['Multiply through by the denominator.', `Then put x = ${r} and x = ${s} in turn.`],
      working: [
        { title: 'Clear the denominator', text: `${top} = A(${minusRoot(s)}) + B(${minusRoot(r)})` },
        { title: `Put x = ${r}`, text: `${val(F(atR))} = A × (${val(F(r - s))}), so A = ${val(F(A))}` },
        { title: `Put x = ${s}`, text: `${val(F(atS))} = B × (${val(F(s - r))}), so B = ${val(F(B))}` },
      ],
      explanation: 'Putting x equal to a root makes one bracket zero, so one constant is left on its own.',
      correct: pair(A, B),
      errors: [
        err(pair(B, A), 'Swapped A and B.', `A goes with x − ${r}, and x = ${r} is the value that finds it.`, true),
        err(pair(-A, -B), 'Took each bracket the wrong way round, which changes the sign of both constants.', `At x = ${r} the bracket is ${r} − ${s}, and the order matters.`),
        err(pair(atR, atS), 'Stopped at the value of the top.', `The value at each root still has to be divided by the bracket left beside the constant.`),
      ],
    });
  }),
  verify(q) {
    const m = /^\((.+?)\)\/\(\((.+?)\)\((.+?)\)\) = A\//.exec(q.prompt.text);
    const ans = /^A = (−?\d+), B = (−?\d+)$/.exec(answerText(q));
    if (!m || !ans) return false;
    const [top, u, v] = [readExpression(m[1] ?? ''), readExpression(m[2] ?? ''), readExpression(m[3] ?? '')];
    const [A, B] = [Number((ans[1] ?? '').replace('−', '-')), Number((ans[2] ?? '').replace('−', '-'))];
    const holds = (a: number, b: number) => [10.5, 12.25, 20.75].every((x) => same(top(x) / (u(x) * v(x)), a / u(x) + b / v(x)));
    if (!holds(A, B)) return false;
    return q.options.filter((o) => o.id !== q.answer).every((o) => {
      const w = /^A = (−?\d+), B = (−?\d+)$/.exec(o.text);
      return w !== null && !holds(Number((w[1] ?? '').replace('−', '-')), Number((w[2] ?? '').replace('−', '-')));
    });
  },
};

const lg = (c: number | ReturnType<typeof F>, r: number): Term => [c, `log (${minusRoot(r)})`];

export const partialIntegralTemplate: Template<McqQuestion> = {
  ...mcqMeta('partial-fractions-two-factors', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const t = twoRoots(rng);
    if (t === null) return null;
    const { A, B, r, s, top, den } = t;
    const right = plusC(sum([lg(A, r), lg(B, s)]));
    return textMcq(rng, {
      prompt: rich(`Find ∫ (${top})/(${den}) dx.`),
      conventions: [CONSTANT, LOG_E, `x is greater than ${s}.`],
      hints: ['Split into A/(x − first root) + B/(x − second root).', 'Each part then integrates to a logarithm.'],
      working: [
        { title: 'Split', text: `${val(F(A))}/(${minusRoot(r)}) ${B < 0 ? '−' : '+'} ${Math.abs(B)}/(${minusRoot(s)})` },
        { title: 'Integrate each part', text: right },
      ],
      explanation: `The degree of the top is below that of the bottom and the factors are different and linear, so one constant goes over each factor. Here A = ${val(F(A))} and B = ${val(F(B))}.`,
      correct: right,
      errors: [
        err(plusC(sum([lg(B, r), lg(A, s)])), 'Swapped the two constants.', `The constant over x − ${r} is found by putting x = ${r}.`, true),
        err(plusC(sum([lg(-A, r), lg(-B, s)])), 'Got the sign of each constant wrong.', `At x = ${r} the bracket left beside A is ${r} − ${s}, and the order matters.`),
        err(plusC(`(${top}) log ((${minusRoot(r)})(${minusRoot(s)}))`), 'Kept the whole top in front of one logarithm.', 'The top is not the derivative of the bottom, so it does not come out in front.'),
        err(plusC(sum([[A * (r - s), `log (${minusRoot(r)})`], [B * (s - r), `log (${minusRoot(s)})`]])), 'Used the values of the top as the constants.', 'The value of the top at each root has to be divided by the other bracket first.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const repeatedFactorTemplate: Template<McqQuestion> = {
  ...mcqMeta('partial-fractions-repeated-factor', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.int(1, 4);
    const s = r + rng.int(1, 3);
    const [P, Q] = [rng.int(1, 5) * rng.pick([1, -1]), rng.int(1, 6) * rng.pick([1, -1])];
    const R = rng.int(1, 5) * rng.pick([1, -1]);
    if (P === R || P + Q === 0) return null;
    // Top = P(x − r)(x − s) + Q(x − s) + R(x − r)².
    const a2 = P + R;
    const a1 = -P * (r + s) + Q - 2 * R * r;
    const a0 = P * r * s - Q * s + R * r * r;
    const top = sum([[a2, 'x²'], [a1, 'x'], [a0, '']]);
    const u = minusRoot(r);
    const v = minusRoot(s);
    if (a2 === 0 && a1 === 0) return null;
    const inv = (c: number) => (c < 0 ? ` − ${-c}/(${u})` : ` + ${c}/(${u})`);
    const build = (p: number, q: number | null, k: number) => plusC(`${sum([lg(p, r), lg(k, s)])}${q === null ? '' : inv(q)}`);
    const right = build(P, -Q, R);
    return textMcq(rng, {
      prompt: rich(`Find ∫ (${top})/((${u})²(${v})) dx.`),
      conventions: [CONSTANT, LOG_E, `x is greater than ${s}.`],
      hints: [`Use A/(${u}) + B/(${u})² + C/(${v}).`, '1/(x − a)² integrates like a power, not to a logarithm.'],
      working: [
        { title: 'Split', text: `A = ${val(F(P))}, B = ${val(F(Q))}, C = ${val(F(R))}` },
        { title: 'The repeated term', text: `∫ ${val(F(Q))}/(${u})² dx = ${val(F(-Q))}/(${u})` },
        { title: 'Result', text: right },
      ],
      explanation: 'A repeated factor needs one fraction for each power of it. The fraction over the square is a power of x − a with index −2, so it gives a fraction and not a logarithm.',
      correct: right,
      errors: [
        err(build(P, Q, R), 'Took the wrong sign on the integral of the squared term.', 'The index −2 rises to −1 and the division is by −1, so the sign changes.', true),
        err(plusC(sum([lg(P + Q, r), lg(R, s)])), 'Integrated the squared term to a logarithm.', 'Only an index of −1 gives a logarithm. The square has index −2.'),
        err(build(R, -Q, P), `Swapped the constants of the two logarithms.`, `A goes with x − ${r} and C with x − ${s}.`),
        err(build(P, null, R), 'Left out the fraction over the square.', 'A repeated factor needs a fraction for each power of it.'),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};

export const irreducibleFactorTemplate: Template<McqQuestion> = {
  ...mcqMeta('partial-fractions-quadratic-factor', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.int(1, 5);
    const d = rng.int(2, 9);
    const A = rng.int(1, 5);
    const B = 2 * rng.int(1, 3) * rng.pick([1, -1]);
    if (A === B || A === B / 2) return null;
    // Top = A(x² + d) + Bx(x − r).
    const top = sum([[A + B, 'x²'], [-B * r, 'x'], [A * d, '']]);
    const u = minusRoot(r);
    const q = `x² + ${d}`;
    const log1: Term = [A, `log (${u})`];
    const log2 = (c: number): Term => [c, `log (${q})`];
    const right = plusC(sum([log1, log2(B / 2)]));
    return textMcq(rng, {
      prompt: rich(`Find ∫ (${top})/((${u})(${q})) dx.`),
      conventions: [CONSTANT, LOG_E, `x is greater than ${r}.`],
      hints: [`Use A/(${u}) + (Bx + C)/(${q}).`, `2x/(${q}) has its derivative on top, so it gives a logarithm.`],
      working: [
        { title: 'Split', text: `A = ${A}, B = ${val(F(B))}, C = 0` },
        { title: 'The quadratic part', text: `∫ ${val(F(B))}x/(${q}) dx = ${sum([log2(B / 2)])}` },
        { title: 'Result', text: right },
      ],
      explanation: `A quadratic factor that does not split takes Bx + C on top. Here C = 0, and the derivative of ${q} is 2x, so the constant B is halved.`,
      correct: right,
      errors: [
        err(plusC(sum([log1, log2(B)])), 'Forgot to halve B.', `The derivative of ${q} is 2x, so Bx is B/2 times the derivative.`, true),
        err(plusC(sum([[B / 2, `log (${u})`], log2(A)])), 'Swapped the two constants.', `A belongs to x − ${r}, and B to the quadratic.`),
        err(plusC(sum([log1, [B, 'log x']])), `Dropped ${d} from the quadratic, leaving Bx/x² = B/x.`, `${q} is one bottom, and ${d} cannot be left out.`),
      ],
    });
  }),
  verify: (q) => verifyIndefinite(q),
};
