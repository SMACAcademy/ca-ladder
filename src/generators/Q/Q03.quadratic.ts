/**
 * Q03 quadratic equations. Solving and word problems (c6), the nature of the roots (c7), and sum,
 * product and forming equations (c8). Each verify reads the printed equation and works from the
 * root formula or by substitution, never from the numbers the generator began with.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  MONIC,
  POWER,
  REAL,
  SQUARE_ROOT,
  WHOLE_ANSWER,
  answerText,
  eitherRoot,
  equationsIn,
  err,
  gapOf,
  holds,
  mcqMeta,
  nonZero,
  par,
  poly,
  quadraticOf,
  realRoots,
  show,
  showFraction,
  signed,
  slipMcq,
  smallest,
  valuesIn,
  withRetries,
  type McqBody,
} from './Q03.shared';

/** True when both values read from an option are roots and they differ. */
function bothRoots(equation: string, option: string): boolean {
  const [p = NaN, q = NaN] = valuesIn(option);
  return p !== q && holds(equation, { x: p }) && holds(equation, { x: q });
}

const rootsAnswerOnly = (q: McqQuestion) => {
  const [eq = ''] = equationsIn(q.prompt.text);
  return q.options.every((o) => bothRoots(eq, o.text) === (o.id === q.answer));
};

const isSquare = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));

/** The working line that prints a discriminant. */
const discriminantLine = (a: number, b: number, c: number) => `b² − 4ac = ${par(b)}² − 4 × ${a} × ${par(c)} = ${signed(b * b - 4 * a * c)}`;

/** A whole amount of rupees or a count with Indian grouping. */
const grouped = (v: number) => v.toLocaleString('en-IN');

// ---------------------------------------------------------------- c6: roots by factors

export const factorRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('factor-roots', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = nonZero(rng, 9);
    const q = nonZero(rng, 12);
    if (p === q || p === -q) return null;
    const equation = `${poly([1, -(p + q), p * q])} = 0`;
    const text = rng.pick([`Solve for x: ${equation}.`, `What are the roots of the quadratic equation ${equation}?`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: [`Look for two numbers whose product is ${signed(p * q)} and whose sum is ${signed(p + q)}.`, 'If (x − m)(x − n) = 0, the roots are m and n.'],
        working: [
          { title: 'Factors', text: `${equation.replace(' = 0', '')} = (${poly([1, -p])})(${poly([1, -q])})` },
          { title: 'Roots', text: `${poly([1, -p])} = 0 or ${poly([1, -q])} = 0, so x = ${signed(p)} or x = ${signed(q)}` },
        ],
        explanation: `The numbers ${signed(p)} and ${signed(q)} add up to ${signed(p + q)} and multiply to ${signed(p * q)}, so they are the roots.`,
        correct: eitherRoot(p, q),
        errors: [
          err(eitherRoot(-p, -q), 'Read the roots off the brackets without changing sign.', `(${poly([1, -p])}) = 0 gives x = ${signed(p)}, the opposite sign to the number in the bracket.`, true),
          err(eitherRoot(p, -q), 'Changed the sign of one root only.', `The roots must add up to ${signed(p + q)}.`),
          err(eitherRoot(-p, q), 'Changed the sign of one root only.', `The roots must add up to ${signed(p + q)}.`),
          err(p * q === 1 ? '' : eitherRoot(1, p * q), 'Picked factors of the constant term without checking their sum.', `1 and ${signed(p * q)} multiply correctly but do not add up to ${signed(p + q)}.`),
        ],
      },
      (o) => bothRoots(equation, o),
    );
  }, 40),
  verify: rootsAnswerOnly,
};

// ---------------------------------------------------------------- c6: a word problem with a rejected root

export const shareFallsTemplate: Template<McqQuestion> = {
  ...mcqMeta('share-falls', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(4, 20);
    const k = rng.int(2, 6);
    const r = rng.step(20, 300, 10);
    const total = (r * n * (n + k)) / k;
    if (!Number.isInteger(total) || total < 2000 || total > 40000) return null;
    const hire = rng.pick(['a van for a day trip', 'a hall for a reunion', 'a bus for a pilgrimage', 'a boat for an afternoon', 'a cottage for a weekend']);
    const fmt = (v: number) => `₹ ${grouped(v)}`;
    const sum = grouped(total);
    const friends = (v: number) => (Number.isInteger(v) && v > 0 ? `${v} friends` : '');
    const fits = (v: number) => Math.abs(total / v - total / (v + k) - r) < 1e-9;
    return slipMcq(
      rng,
      {
        prompt: rich(`A group of friends hires ${hire} for ${fmt(total)} and shares the cost equally. If ${k} more friends joined, each would pay ${fmt(r)} less. How many friends are in the group?`),
        conventions: ['The group counts everyone sharing the cost.', WHOLE_ANSWER],
        hints: [`If x share, each pays ${sum}/x; with ${k} more, each pays ${sum}/(x + ${k}).`, 'The difference is the fall in each share. The negative root cannot be a group size.'],
        working: [
          { title: 'Equation', text: `${sum}/x − ${sum}/(x + ${k}) = ${r}` },
          { title: 'Quadratic', text: `${sum} × ${k} = ${r}x(x + ${k}), so ${poly([1, k, -n * (n + k)])} = 0` },
          { title: 'Roots', text: `(x − ${n})(x + ${n + k}) = 0, so x = ${n} or x = −${n + k}` },
          { title: 'Keep the sensible root', text: `A group cannot have −${n + k} people, so x = ${n}` },
        ],
        explanation: `With ${n} friends each pays ${fmt(total / n)}; with ${n + k} each pays ${fmt(total / (n + k))}, which is ${fmt(r)} less.`,
        correct: friends(n),
        errors: [
          err(friends(n + k), 'Gave the size of the larger group.', `${n + k} is how many would share after ${k} more joined; the group now has ${n}.`, true),
          err(friends(n - k), `Took ${k} away from the group size at the end.`, `x is the group now, and the root x = ${n} needs no change.`),
          err(friends(total / r), 'Divided the total by the fall in the share.', `${sum} ÷ ${r} is not a head count: the fall comes from two different shares.`),
          err(friends(n + 2 * k), `Added ${k} twice.`, `The larger group is x + ${k}, and the question asks for x.`),
        ],
      },
      (o) => fits(valuesIn(o.replace(/,/g, ''))[0] ?? NaN),
    );
  }, 60),
  verify(q) {
    const money = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const [total = NaN, fall = NaN] = money;
    const k = Number(/If (\d+) more/.exec(q.prompt.text)?.[1]);
    const [, big = NaN] = realRoots(1, k, (-total * k) / fall);
    return q.options.every((o) => (Math.abs((valuesIn(o.text)[0] ?? NaN) - big) < 1e-9) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c6: a plot from its area and fence

export const plotFencingTemplate: Template<McqQuestion> = {
  ...mcqMeta('plot-from-area-and-fence', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.int(6, 40);
    const l = rng.int(w + 3, 60);
    const [area, half] = [l * w, l + w];
    const fence = 2 * half;
    if (area === 2000 && fence === 180) return null;
    const metres = (v: number) => `${v} m`;
    const text = `A rectangular plot of ${grouped(area)} sq m takes ${fence} m of fencing to go once around all four sides. What is the length of its longer side?`;
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: [`The two sides add up to ${fence} ÷ 2 = ${half} m, so call them x and ${half} − x.`, 'Length × width is the area; that gives a quadratic in x.'],
        working: [
          { title: 'Equation', text: `x(${half} − x) = ${area}, so ${poly([1, -half, area])} = 0` },
          { title: 'Factors', text: `(x − ${l})(x − ${w}) = 0, so x = ${l} or x = ${w}` },
          { title: 'Longer side', text: `The two roots are the two sides; the longer is ${l} m` },
        ],
        explanation: `The sides are ${l} m and ${w} m: ${l} × ${w} = ${area} and 2 × (${l} + ${w}) = ${fence}.`,
        correct: metres(l),
        errors: [
          err(metres(w), 'Gave the shorter side.', `Both roots are sides, and the question asks for the longer, ${l} m.`, true),
          err(metres(half), 'Stopped at the sum of the two sides.', `${half} m is half the fence, which is length plus width.`),
          err(metres(half / 2), 'Treated the plot as a square.', `${fence} ÷ 4 would be the side of a square, but this plot’s sides differ.`),
          err(metres(l - w), 'Gave the difference between the sides.', `${l} − ${w} is the gap between the sides, not a side.`),
        ],
      },
      (o) => valuesIn(o)[0] === l,
    );
  }, 40),
  verify(q) {
    const [area = NaN, fence = NaN] = valuesIn(q.prompt.text.replace(/,/g, ''));
    const [, longer = NaN] = realRoots(1, -fence / 2, area);
    return q.options.every((o) => (Math.abs((valuesIn(o.text)[0] ?? NaN) - longer) < 1e-9) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c6: an equation in 2^x

export const exponentialTemplate: Template<McqQuestion> = {
  ...mcqMeta('exponential-substitution', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(0, 4);
    const q = rng.int(p + 1, 5);
    const [m, n] = [2 ** p, 2 ** q];
    const [b, c] = [m + n, m * n];
    const equation = `4^x − ${b} × 2^x + ${c} = 0`;
    return slipMcq(
      rng,
      {
        prompt: rich(`Solve for x: ${equation}.`),
        conventions: [REAL, POWER],
        hints: ['4^x is (2^x)². Put y = 2^x.', 'Solve the quadratic in y, then ask what power of 2 each value is.'],
        working: [
          { title: 'Substitute', text: `y = 2^x gives ${poly([1, -b, c]).replace(/x/g, 'y')} = 0` },
          { title: 'Roots in y', text: `(y − ${m})(y − ${n}) = 0, so y = ${m} or y = ${n}` },
          { title: 'Back to x', text: `2^x = ${m} gives x = ${p}; 2^x = ${n} gives x = ${q}` },
        ],
        explanation: `y = 2^x takes the values ${m} and ${n}, which are 2^${p} and 2^${q}, so x = ${p} or x = ${q}.`,
        correct: eitherRoot(p, q),
        errors: [
          err(eitherRoot(m, n), 'Stopped at the values of y.', `${m} and ${n} are values of 2^x, not of x.`, true),
          err(eitherRoot(-p, -q), 'Changed the signs of the powers.', `${m} = 2^${p}, so x = ${p}.`),
          err(eitherRoot(new Fraction(m, 2), new Fraction(n, 2)), 'Read 2^x as 2 × x.', `2^x is a power of 2, so x is found by asking which power, not by dividing by 2.`),
          err(eitherRoot(p + 1, q + 1), 'Counted the powers of 2 from 1.', `2^${p} = ${m}, and 2^${p + 1} = ${2 * m}.`),
        ],
      },
      (o) => bothRoots(equation, o),
    );
  }, 20),
  verify: rootsAnswerOnly,
};

// ---------------------------------------------------------------- c6: an equation in x + 1/x

export const xPlusReciprocalTemplate: Template<McqQuestion> = {
  ...mcqMeta('x-plus-reciprocal', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(2, 6);
    const other = rng.pick([-1, 1]);
    const top = n * n + 1;
    // n(p − top/n)(p − other) = np² − (top + n × other)p + top × other.
    const [b, c] = [top + n * other, top * other];
    const equation = `${n}(x + 1/x)² − ${b}(x + 1/x) ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0`;
    const roots = eitherRoot(new Fraction(1, n), n);
    return slipMcq(
      rng,
      {
        prompt: rich(`Find all the real values of x that satisfy ${equation}.`),
        conventions: [REAL, 'x is not zero.'],
        hints: ['Put p = x + 1/x; the equation is a quadratic in p.', 'For real x, x + 1/x is never between −2 and 2, so one value of p gives no real x.'],
        working: [
          { title: 'Quadratic in p', text: `${n}p² − ${b}p ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0, so p = ${show(top, n)} or p = ${signed(other)}` },
          { title: 'First value', text: `x + 1/x = ${show(top, n)} gives ${n}x² − ${top}x + ${n} = 0, so x = ${n} or x = 1/${n}` },
          { title: 'Second value', text: `x + 1/x = ${signed(other)} gives ${poly([1, -other, 1])} = 0, whose discriminant is −3, so its roots are imaginary` },
        ],
        explanation: `Only p = ${show(top, n)} gives real x: x = ${n} or x = 1/${n}.`,
        correct: roots,
        errors: [
          err(eitherRoot(new Fraction(top, n), other), 'Stopped at the values of p.', `Those are values of x + 1/x, not of x.`, true),
          err(eitherRoot(new Fraction(-1, n), -n), 'Changed the signs of the roots.', `x = −${n} gives x + 1/x = −${show(top, n)}, which is not a root in p.`),
          err(eitherRoot(-n, n), 'Took the roots as equal and opposite.', `The two roots of ${n}x² − ${top}x + ${n} = 0 multiply to 1, so they are reciprocals.`),
          err(eitherRoot(1, n), 'Took 1 as the partner of the root.', `The partner of ${n} is its reciprocal 1/${n}, as the roots multiply to 1.`),
        ],
      },
      (o) => o === roots,
    );
  }, 20),
  verify(q) {
    const m = /(\d+)\(x \+ 1\/x\)² − (\d+)\(x \+ 1\/x\) ([+−]) (\d+) = 0/.exec(q.prompt.text);
    if (!m) return false;
    const [n, b, c] = [Number(m[1]), Number(m[2]), Number(m[4]) * (m[3] === '−' ? -1 : 1)];
    const real = realRoots(n, -b, c).flatMap((p) => realRoots(1, -p, 1));
    const same = (text: string) => {
      const v = valuesIn(text).sort((s, t) => s - t);
      const r = [...real].sort((s, t) => s - t);
      return v.length === r.length && v.every((x, i) => Math.abs(x - (r[i] ?? NaN)) < 1e-9);
    };
    return q.options.every((o) => same(o.text) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c6: an equation in √x

export const squareRootTemplate: Template<McqQuestion> = {
  ...mcqMeta('square-root-substitution', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(3, 15);
    const b = rng.int(1, a - 1);
    const [k, m] = [a - b, a * b];
    const equation = `x − ${k === 1 ? '' : k}√x = ${m}`;
    const text = rng.pick([`Solve for x: ${equation}.`, `What value of x satisfies ${equation}?`]);
    const fits = (o: string) => holds(equation, { x: valuesIn(o)[0] ?? NaN });
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [SQUARE_ROOT],
        hints: ['Put y = √x, so x = y².', 'y is a positive square root, so a negative value of y is rejected.'],
        working: [
          { title: 'Substitute', text: `${poly([1, -k, -m]).replace(/x/g, 'y')} = 0` },
          { title: 'Roots in y', text: `(y − ${a})(y + ${b}) = 0, so y = ${a} or y = −${b}` },
          { title: 'Reject', text: `√x cannot be −${b}, so √x = ${a} and x = ${a * a}` },
        ],
        explanation: `√x = ${a} gives x = ${a * a}, and ${a * a} − ${k === 1 ? '' : `${k} × `}${a} = ${m}.`,
        correct: show(a * a),
        errors: [
          err(show(b * b), `Squared the rejected root −${b}.`, `√x is never negative, and x = ${b * b} gives ${b * b} − ${k === 1 ? '' : `${k} × `}${b} = ${signed(b * b - k * b)}, not ${m}.`, true),
          err(show(a), 'Stopped at the value of y.', `y = ${a} is √x, so x = ${a}² = ${a * a}.`),
          err(show(m * m), `Squared the right side only.`, `Both sides would have to be squared as wholes; the substitution y = √x avoids that.`),
          err(show(m + k), `Took √x as 1.`, `√x is found from the quadratic, and it is ${a}.`),
        ],
      },
      fits,
    );
  }, 20),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    return q.options.every((o) => holds(eq, { x: valuesIn(o.text)[0] ?? NaN }) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c7: the value of the discriminant

export const discriminantTemplate: Template<McqQuestion> = {
  ...mcqMeta('discriminant-value', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 6);
    const [b, c] = [nonZero(rng, 11), nonZero(rng, 9)];
    const d = b * b - 4 * a * c;
    if (d === 0) return null;
    const equation = `${poly([a, b, c])} = 0`;
    const correct = show(d);
    return slipMcq(
      rng,
      {
        prompt: rich(`What is the discriminant of ${equation}?`),
        conventions: [],
        hints: ['The discriminant of ax² + bx + c = 0 is b² − 4ac.', 'Keep the signs of b and c.'],
        working: [
          { title: 'Read the coefficients', text: `a = ${a}, b = ${signed(b)}, c = ${signed(c)}` },
          { title: 'Discriminant', text: discriminantLine(a, b, c) },
        ],
        explanation: `b² − 4ac = ${b * b} ${c > 0 ? '−' : '+'} ${Math.abs(4 * a * c)} = ${correct}.`,
        correct,
        errors: [
          err(show(b * b + 4 * a * c), 'Lost the minus sign in b² − 4ac.', 'The discriminant is b² minus 4ac.', true),
          err(show(b * b - 2 * a * c), 'Used 2ac instead of 4ac.', 'The discriminant has 4ac; the 2 belongs to the 2a under the root formula.'),
          err(show(b - 4 * a * c), 'Did not square b.', `b² = ${b * b}, not ${signed(b)}.`),
          err(show(-b * b - 4 * a * c), 'Took b² as a negative number.', `The square of a number of either sign is positive: b² = ${b * b}.`),
        ],
      },
      (o) => o === correct,
    );
  }, 20),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const [a, b, c] = quadraticOf(eq);
    return q.options.every((o) => (Math.abs((valuesIn(o.text)[0] ?? NaN) - (b * b - 4 * a * c)) < 1e-7) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c7: nature of the roots

const EQUAL = 'Real and equal';
const RATIONAL = 'Real, rational and unequal';
const IRRATIONAL = 'Real, irrational and unequal';
const IMAGINARY = 'Imaginary';

function natureOf(a: number, b: number, c: number): string {
  const d = b * b - 4 * a * c;
  if (d < 0) return IMAGINARY;
  if (d === 0) return EQUAL;
  return isSquare(d) ? RATIONAL : IRRATIONAL;
}

export const natureTemplate: Template<McqQuestion> = {
  ...mcqMeta('nature-of-roots', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const want = rng.pick([EQUAL, RATIONAL, IRRATIONAL, IMAGINARY]);
    let [a, b, c] = [0, 0, 0];
    if (want === EQUAL) {
      const [m, n] = [rng.int(1, 4), nonZero(rng, 7)];
      [a, b, c] = [m * m, 2 * m * n, n * n];
    } else if (want === RATIONAL) {
      const [m, n, s] = [rng.int(1, 4), nonZero(rng, 7), nonZero(rng, 7)];
      [a, b, c] = [m, -(m * s + n), n * s];
    } else {
      [a, b, c] = [rng.int(1, 6), nonZero(rng, 11), nonZero(rng, 11)];
    }
    if (natureOf(a, b, c) !== want || b === 0 || c === 0) return null;
    const d = b * b - 4 * a * c;
    const equation = `${poly([a, b, c])} = 0`;
    const verdict = d < 0 ? 'negative' : d === 0 ? 'zero' : isSquare(d) ? 'positive and a perfect square' : 'positive and not a perfect square';
    const why = (shown: string) => {
      if (shown === EQUAL) return `Equal roots need a discriminant of 0; here it is ${signed(d)}.`;
      if (shown === RATIONAL) return `Rational unequal roots need a positive perfect square; here the discriminant is ${signed(d)}.`;
      if (shown === IRRATIONAL) return `Irrational roots need a positive discriminant that is not a perfect square; here it is ${signed(d)}.`;
      return `Imaginary roots need a negative discriminant; here it is ${signed(d)}.`;
    };
    const mistakes: Record<string, string> = {
      [EQUAL]: 'Took the discriminant to be zero.',
      [RATIONAL]: 'Took the discriminant to be a perfect square.',
      [IRRATIONAL]: 'Took the discriminant to be positive and not a perfect square.',
      [IMAGINARY]: 'Took the discriminant to be negative.',
    };
    const next: Record<string, string> = { [EQUAL]: RATIONAL, [RATIONAL]: IRRATIONAL, [IRRATIONAL]: RATIONAL, [IMAGINARY]: IRRATIONAL };
    const keySlip = next[want] as string;
    return slipMcq(
      rng,
      {
        prompt: rich(`What is the nature of the roots of ${equation}?`),
        conventions: [],
        hints: ['Work out the discriminant b² − 4ac.', 'Check its sign, then whether it is a perfect square.'],
        working: [
          { title: 'Discriminant', text: discriminantLine(a, b, c) },
          { title: 'Reading it', text: `The discriminant is ${verdict}` },
        ],
        explanation: `The discriminant is ${signed(d)}, which is ${verdict}, so the roots are: ${want.toLowerCase()}.`,
        correct: want,
        errors: [EQUAL, RATIONAL, IRRATIONAL, IMAGINARY].filter((s) => s !== want).map((s) => (s === keySlip ? err(s, mistakes[s] as string, why(s), true) : err(s, mistakes[s] as string, why(s)))),
      },
      (o) => o === want,
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const [a, b, c] = quadraticOf(eq);
    return answerText(q) === natureOf(Math.round(a), Math.round(b), Math.round(c));
  },
};

// ---------------------------------------------------------------- c7: a constant that makes the roots equal

const kText = (v: string) => (v === '' ? '' : `k = ${v}`);

export const equalRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('equal-roots-constant', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 6);
    const m = nonZero(rng, 7);
    const b = 2 * a * m;
    const k = a * m * m;
    const equation = `${poly([a, b, 0])} + k = 0`;
    const text = rng.pick([`The roots of ${equation} are equal. What is k?`, `For what value of k does ${equation} have equal roots?`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['Equal roots mean b² − 4ac = 0.', `Here c is k, so ${b * b} − ${4 * a}k = 0.`],
        working: [
          { title: 'Equal roots', text: `b² − 4ac = 0, so ${par(b)}² − 4 × ${a} × k = 0` },
          { title: 'Solve', text: `${b * b} = ${4 * a}k, so k = ${k}` },
        ],
        explanation: `With k = ${k} the discriminant is ${b * b} − ${4 * a * k} = 0, so the roots are equal.`,
        correct: kText(show(k)),
        errors: [
          err(kText(show(-k)), 'Took the discriminant as b² + 4ac.', `The discriminant is b² − 4ac, so ${b * b} − ${4 * a}k = 0.`, true),
          err(kText(show(2 * k)), 'Used 2a in place of 4a.', `The discriminant has 4ac: k = ${b * b} ÷ ${4 * a}.`),
          err(kText(show(4 * k)), 'Forgot to multiply by 4.', `The discriminant has 4ac, so k = ${b * b} ÷ ${4 * a}, not ${b * b} ÷ ${a}.`),
          err(kText(show(-m)), 'Gave the root instead of k.', `The repeated root is ${signed(-m)}; k is the constant term.`),
        ],
      },
      (o) => {
        const v = valuesIn(o)[0] ?? NaN;
        return b * b - 4 * a * v === 0;
      },
    );
  }, 30),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    return q.options.every((o) => {
      const [a, b, c] = quadraticOf(eq, valuesIn(o.text)[0] ?? NaN);
      return (Math.abs(b * b - 4 * a * c) < 1e-6) === (o.id === q.answer);
    });
  },
};

// ---------------------------------------------------------------- c8: sum and product of the roots

export const sumProductTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-product-of-roots', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const [b, c] = [nonZero(rng, 13), nonZero(rng, 13)];
    if (b * b - 4 * a * c <= 0 || Math.abs(b) === Math.abs(c)) return null;
    const equation = `${poly([a, b, c])} = 0`;
    const asksSum = rng.bool();
    const correct = asksSum ? show(-b, a) : show(c, a);
    return slipMcq(
      rng,
      {
        prompt: rich(`What is the ${asksSum ? 'sum' : 'product'} of the roots of ${equation}?`),
        conventions: [],
        hints: ['Sum of the roots = −b/a.', 'Product of the roots = c/a.'],
        working: [
          { title: 'Read the coefficients', text: `a = ${a}, b = ${signed(b)}, c = ${signed(c)}` },
          { title: asksSum ? 'Sum' : 'Product', text: asksSum ? `−b/a = ${correct}` : `c/a = ${correct}` },
        ],
        explanation: `For ax² + bx + c = 0 the ${asksSum ? 'sum of the roots is −b/a' : 'product of the roots is c/a'}, which here is ${correct}.`,
        correct,
        errors: asksSum
          ? [
              err(show(b, a), 'Left out the minus sign.', 'The sum of the roots is −b/a, not b/a.', true),
              err(show(c, a), 'Gave the product of the roots.', 'c/a is the product; the sum is −b/a.'),
              err(show(-a, b), 'Turned the fraction upside down.', 'The coefficient of x² goes underneath: −b/a.'),
              err(show(-c, a), 'Used c in place of b.', 'The sum comes from the coefficient of x.'),
            ]
          : [
              err(show(-c, a), 'Added a minus sign to the product.', 'The minus sign belongs to the sum; the product is c/a.', true),
              err(show(-b, a), 'Gave the sum of the roots.', '−b/a is the sum; the product is c/a.'),
              err(show(a, c), 'Turned the fraction upside down.', 'The coefficient of x² goes underneath: c/a.'),
              err(show(c), 'Forgot to divide by a.', 'The product is c/a, not c.'),
            ],
      },
      (o) => o === correct,
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const [a, b, c] = quadraticOf(eq);
    const [p = NaN, r = NaN] = realRoots(a, b, c);
    const want = /sum/.test(q.prompt.text) ? p + r : p * r;
    return q.options.every((o) => (Math.abs((valuesIn(o.text)[0] ?? NaN) - want) < 1e-9) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c8: forming an equation from its roots

export const formFromRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('form-from-roots', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = nonZero(rng, 9);
    const q = nonZero(rng, 9);
    if (p === q || p === -q) return null;
    const [s, m] = [p + q, p * q];
    const eq = (b: number, c: number) => `${poly([1, b, c])} = 0`;
    const text = rng.pick([`Which quadratic equation has the roots ${signed(p)} and ${signed(q)}?`, `Form the quadratic equation whose roots are ${signed(p)} and ${signed(q)}.`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [MONIC],
        hints: ['The equation is x² − (sum of the roots)x + (product of the roots) = 0.'],
        working: [
          { title: 'Sum and product', text: `Sum = ${signed(s)}, product = ${signed(m)}` },
          { title: 'Equation', text: eq(-s, m) },
        ],
        explanation: `With sum ${signed(s)} and product ${signed(m)}, the equation is ${eq(-s, m)}.`,
        correct: eq(-s, m),
        errors: [
          err(eq(s, m), 'Put the sum in with a plus sign.', 'The x term is minus the sum of the roots.', true),
          err(eq(-m, s), 'Swapped the sum and the product.', 'The x term carries the sum and the constant term the product.'),
          err(eq(-s, -m), 'Put the product in with a minus sign.', 'The constant term is plus the product of the roots.'),
          err(eq(s, -m), 'Changed the sign of both terms.', 'The form is x² − (sum)x + (product) = 0.'),
        ],
      },
      (o) => holds(o, { x: p }) && holds(o, { x: q }),
    );
  }, 40),
  verify(q) {
    const [p = NaN, r = NaN] = valuesIn(q.prompt.text);
    return q.options.every((o) => (holds(o.text, { x: p }) && holds(o.text, { x: r })) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c8: reciprocal or opposite roots

export const specialRootsTemplate: Template<McqQuestion> = {
  ...mcqMeta('reciprocal-or-opposite-roots', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const reciprocal = rng.bool();
    if (reciprocal) {
      const a = rng.int(2, 9);
      const b = rng.int(2 * a + 1, 2 * a + 9) * (rng.bool() ? 1 : -1);
      const equation = `${poly([a, b, 0])} + k = 0`;
      const test = (o: string) => (valuesIn(o)[0] ?? NaN) === a;
      return slipMcq(
        rng,
        {
          prompt: rich(`One root of ${equation} is the reciprocal of the other. What is k?`),
          conventions: [],
          hints: ['A root and its reciprocal multiply to 1.', 'The product of the roots is c/a.'],
          working: [
            { title: 'Product of the roots', text: `k/${a} = 1` },
            { title: 'Value', text: `k = ${a}` },
          ],
          explanation: `Reciprocal roots multiply to 1, so c/a = 1, which means c = a: k = ${a}.`,
          correct: kText(show(a)),
          errors: [
            err(kText(show(1)), 'Set k itself equal to 1.', `It is the product of the roots, k/${a}, that equals 1.`, true),
            err(kText(show(-a)), 'Took the product of the roots as −c/a.', `The product is c/a, so k/${a} = 1.`),
            err(kText(show(1, a)), `Took k × ${a} = 1.`, `The product is k ÷ ${a}, not k × ${a}.`),
            err(kText(show(b)), 'Took the coefficient of x as k.', 'The condition concerns the product of the roots, which does not involve b.'),
          ],
        },
        test,
      );
    }
    const r = nonZero(rng, 9);
    const s = rng.int(2, 9);
    if (Math.abs(r) === s || Math.abs(r) === s * s) return null;
    const equation = `x² + (k ${r < 0 ? '+' : '−'} ${Math.abs(r)})x − ${s * s} = 0`;
    const test = (o: string) => (valuesIn(o)[0] ?? NaN) === r;
    return slipMcq(
      rng,
      {
        prompt: rich(`The roots of ${equation} are equal in size and opposite in sign. What is k?`),
        conventions: [],
        hints: ['Roots equal in size and opposite in sign add up to 0.', 'The sum of the roots is −b/a, so b must be 0.'],
        working: [
          { title: 'Sum of the roots', text: `−(k ${r < 0 ? '+' : '−'} ${Math.abs(r)}) = 0` },
          { title: 'Value', text: `k = ${signed(r)}, and the roots are ${s} and −${s}` },
        ],
        explanation: `The sum of the roots is 0, so the coefficient of x is 0: k = ${signed(r)}.`,
        correct: kText(show(r)),
        errors: [
          err(kText(show(-r)), 'Took the wrong sign when solving for k.', `k ${r < 0 ? '+' : '−'} ${Math.abs(r)} = 0 gives k = ${signed(r)}.`, true),
          err(kText(show(0)), 'Set k itself equal to 0.', 'It is the whole coefficient of x that is 0, not k.'),
          err(kText(show(s)), 'Gave a root instead of k.', `The roots are ${s} and −${s}; k is found from the coefficient of x.`),
          err(kText(show(s * s)), 'Used the size of the constant term instead of the coefficient of x.', 'Opposite roots make the sum zero, and the sum comes from the coefficient of x.'),
        ],
      },
      test,
    );
  }, 30),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const want = /reciprocal/.test(q.prompt.text);
    return q.options.every((o) => {
      const [a, b, c] = quadraticOf(eq, valuesIn(o.text)[0] ?? NaN);
      const [p = NaN, r = NaN] = realRoots(a, b, c);
      const fits = want ? Math.abs(p * r - 1) < 1e-7 : Math.abs(p + r) < 1e-7 && p !== 0;
      return fits === (o.id === q.answer);
    });
  },
};

// ---------------------------------------------------------------- c8: α² + β²

export const sumOfSquaresTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-squares-of-roots', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 4);
    const [b, c] = [nonZero(rng, 11), nonZero(rng, 9)];
    if (b * b - 4 * a * c <= 0) return null;
    const equation = `${poly([a, b, c])} = 0`;
    const correct = show(b * b - 2 * a * c, a * a);
    return slipMcq(
      rng,
      {
        prompt: rich(`If α and β are the roots of ${equation}, what is α² + β²?`),
        conventions: [],
        hints: ['α² + β² = (α + β)² − 2αβ.', 'α + β = −b/a and αβ = c/a.'],
        working: [
          { title: 'Sum and product', text: `α + β = ${show(-b, a)} and αβ = ${show(c, a)}` },
          { title: 'Formula', text: `α² + β² = ${-b < 0 || a !== 1 ? `(${show(-b, a)})` : show(-b, a)}² − 2 × ${c < 0 || a !== 1 ? `(${show(c, a)})` : show(c, a)} = ${correct}` },
        ],
        explanation: `Using α² + β² = (α + β)² − 2αβ gives ${correct}, without finding the roots.`,
        correct,
        errors: [
          err(show(b * b, a * a), 'Took α² + β² as (α + β)².', '(α + β)² also holds 2αβ, which has to be taken away.', true),
          err(show(b * b + 2 * a * c, a * a), 'Added 2αβ instead of taking it away.', 'α² + β² = (α + β)² − 2αβ.'),
          err(show(b * b - a * c, a * a), 'Took away αβ instead of 2αβ.', '(α + β)² has 2αβ in it, so 2αβ is taken away.'),
          err(show(-b * a - 2 * c * a, a * a), 'Forgot to square the sum.', 'The formula uses (α + β)², not α + β.'),
        ],
      },
      (o) => o === correct,
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const [a, b, c] = quadraticOf(eq);
    const [p = NaN, r = NaN] = realRoots(a, b, c);
    return q.options.every((o) => (Math.abs((valuesIn(o.text)[0] ?? NaN) - (p * p + r * r)) < 1e-7) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c8: α³ + β³

export const sumOfCubesTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-cubes-of-roots', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 3);
    const [b, c] = [nonZero(rng, 7), nonZero(rng, 6)];
    if (b * b - 4 * a * c <= 0) return null;
    const equation = `${poly([a, b, c])} = 0`;
    const s = new Fraction(-b, a);
    const m = new Fraction(c, a);
    const cube = s.mul(s).mul(s);
    const three = m.mul(s).mul(new Fraction(3, 1));
    const correct = showFraction(cube.sub(three));
    const brackets = (f: Fraction) => (f.numerator < 0 || f.denominator !== 1 ? `(${showFraction(f)})` : showFraction(f));
    return slipMcq(
      rng,
      {
        prompt: rich(`If α and β are the roots of ${equation}, what is α³ + β³?`),
        conventions: [],
        hints: ['α³ + β³ = (α + β)³ − 3αβ(α + β).', 'α + β = −b/a and αβ = c/a.'],
        working: [
          { title: 'Sum and product', text: `α + β = ${showFraction(s)} and αβ = ${showFraction(m)}` },
          { title: 'Formula', text: `α³ + β³ = ${brackets(s)}³ − 3 × ${brackets(m)} × ${brackets(s)} = ${correct}` },
        ],
        explanation: `Using α³ + β³ = (α + β)³ − 3αβ(α + β) gives ${correct}, without finding the roots.`,
        correct,
        errors: [
          err(showFraction(cube), 'Took α³ + β³ as (α + β)³.', '(α + β)³ also holds 3αβ(α + β), which has to be taken away.', true),
          err(showFraction(cube.add(three)), 'Added 3αβ(α + β) instead of taking it away.', 'α³ + β³ = (α + β)³ − 3αβ(α + β).'),
          err(showFraction(cube.sub(m.mul(s))), 'Took away αβ(α + β) without the 3.', 'The term taken away is 3αβ(α + β).'),
          err(showFraction(s.sub(three)), 'Forgot to cube the sum.', 'The formula uses (α + β)³, not α + β.'),
        ],
      },
      (o) => o === correct,
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const [a, b, c] = quadraticOf(eq);
    const [p = NaN, r = NaN] = realRoots(a, b, c);
    return q.options.every((o) => (Math.abs((valuesIn(o.text)[0] ?? NaN) - (p ** 3 + r ** 3)) < 1e-6) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c8: an irrational root and its conjugate

export const conjugateRootTemplate: Template<McqQuestion> = {
  ...mcqMeta('conjugate-root', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.int(1, 7);
    const n = rng.pick([2, 3, 5, 6, 7, 10, 11]);
    const plus = rng.bool();
    if (m * m === n) return null;
    const root = `${m} ${plus ? '+' : '−'} √${n}`;
    const eq = (b: number, c: number) => `${poly([1, b, c])} = 0`;
    const u = m + Math.sqrt(n);
    const v = m - Math.sqrt(n);
    return slipMcq(
      rng,
      {
        prompt: rich(`A quadratic equation with rational coefficients has the root ${root}. Which equation is it?`),
        conventions: ['The coefficient of x² in the equation is 1.'],
        hints: ['Irrational roots come in conjugate pairs: m + √n goes with m − √n.', 'Then use x² − (sum)x + (product) = 0.'],
        working: [
          { title: 'Other root', text: `${m} ${plus ? '−' : '+'} √${n}` },
          { title: 'Sum and product', text: `Sum = ${2 * m}; product = ${m}² − ${n} = ${signed(m * m - n)}` },
          { title: 'Equation', text: eq(-2 * m, m * m - n) },
        ],
        explanation: `The conjugate is also a root, so the sum is ${2 * m}, the product ${signed(m * m - n)}, and the equation is ${eq(-2 * m, m * m - n)}.`,
        correct: eq(-2 * m, m * m - n),
        errors: [
          err(eq(2 * m, m * m - n), 'Put the sum in with a plus sign.', 'The x term is minus the sum of the roots.', true),
          err(eq(-2 * m, m * m + n), `Added ${n} in the product.`, `(m + √n)(m − √n) = m² − n, so the product is ${signed(m * m - n)}.`),
          err(eq(-m, m * m - n), `Took the sum as ${m}.`, `The √${n} parts cancel and the ${m}s add: ${m} + ${m} = ${2 * m}.`),
          err(eq(-2 * m, m - n), `Did not square ${m} in the product.`, `The product is ${m}² − ${n}.`),
        ],
      },
      (o) => holds(o, { x: u }) && holds(o, { x: v }),
    );
  }),
  verify(q) {
    const m = /(\d+) ([+−]) √(\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const [a, n] = [Number(m[1]), Number(m[3])];
    return q.options.every((o) => {
      const f = gapOf(o.text);
      return (Math.abs(f(a + Math.sqrt(n))) < 1e-7 && Math.abs(f(a - Math.sqrt(n))) < 1e-7) === (o.id === q.answer);
    });
  },
};

// ---------------------------------------------------------------- c8: a new equation from the roots of another

export const newEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('new-equation-from-roots', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(1, 4);
    const [b, c] = [nonZero(rng, 9), nonZero(rng, 7)];
    const squares = rng.bool();
    if (b * b - 4 * a * c <= 0 || Math.abs(a) === Math.abs(c) || (!squares && c < 0)) return null;
    const equation = `${poly([a, b, c])} = 0`;
    const eq = (cs: number[]) => `${poly(smallest(cs))} = 0`;
    const [p = NaN, r = NaN] = realRoots(a, b, c);
    const [u, v] = squares ? [p * p, r * r] : [1 / p, 1 / r];
    const fits = (o: string) => holds(o, { x: u }) && holds(o, { x: v });
    if (squares) {
      const correct = eq([a * a, -(b * b - 2 * a * c), c * c]);
      return slipMcq(
        rng,
        {
          prompt: rich(`If α and β are the roots of ${equation}, which equation has the roots α² and β²?`),
          conventions: [MONIC],
          hints: ['The new sum is α² + β² = (α + β)² − 2αβ.', 'The new product is α²β² = (αβ)².'],
          working: [
            { title: 'Old sum and product', text: `α + β = ${show(-b, a)}, αβ = ${show(c, a)}` },
            { title: 'New sum and product', text: `α² + β² = ${show(b * b - 2 * a * c, a * a)}; α²β² = ${show(c * c, a * a)}` },
            { title: 'Equation', text: correct },
          ],
          explanation: `Putting the new sum and product into x² − (sum)x + (product) = 0 gives ${correct}.`,
          correct,
          errors: [
            err(eq([a * a, -(b * b), c * c]), 'Took α² + β² as (α + β)².', 'The new sum is (α + β)² − 2αβ.', true),
            err(eq([a * a, -(b * b + 2 * a * c), c * c]), 'Added 2αβ instead of taking it away.', 'The new sum is (α + β)² − 2αβ.'),
            err(eq([a * a, b * b - 2 * a * c, c * c]), 'Put the new sum in with a plus sign.', 'The x term is minus the sum of the roots.'),
            err(eq([a * a, -(b * b - 2 * a * c), a * c]), 'Did not square αβ.', 'The new product is (αβ)², not αβ.'),
          ],
        },
        fits,
      );
    }
    const correct = eq([c, b, a]);
    return slipMcq(
      rng,
      {
        prompt: rich(`If α and β are the roots of ${equation}, which equation has the roots 1/α and 1/β?`),
        conventions: [MONIC],
        hints: ['The new sum is 1/α + 1/β = (α + β)/αβ.', 'The new product is 1/αβ.'],
        working: [
          { title: 'New sum', text: `(α + β)/αβ = ${show(-b, c)}` },
          { title: 'New product', text: `1/αβ = ${show(a, c)}` },
          { title: 'Equation', text: correct },
        ],
        explanation: `Putting the new sum and product into x² − (sum)x + (product) = 0 and clearing the fractions gives ${correct}: the coefficients of the old equation in reverse order.`,
        correct,
        errors: [
          err(eq([c, -b, a]), 'Put the new sum in with the wrong sign.', 'Reversing the coefficients keeps the sign of b.', true),
          err(eq([a, -b, c]), 'Changed the sign of the x term instead of turning the roots over.', 'That equation has the roots −α and −β.'),
          err(eq([c, b, -a]), 'Changed the sign of the constant term.', `The new product is 1/αβ = ${show(a, c)}, with that sign.`),
          err(eq([a, c, b]), 'Swapped b and c.', 'The roots of the new equation are reciprocals, so the first and last coefficients swap.'),
        ],
      },
      fits,
    );
  }, 40),
  verify(q) {
    const [first = ''] = equationsIn(q.prompt.text);
    const [a, b, c] = quadraticOf(first);
    const [p = NaN, r = NaN] = realRoots(a, b, c);
    const squares = /α² and β²/.test(q.prompt.text);
    const [u, v] = squares ? [p * p, r * r] : [1 / p, 1 / r];
    return q.options.every((o) => {
      const f = gapOf(o.text);
      return (Math.abs(f(u)) < 1e-6 && Math.abs(f(v)) < 1e-6) === (o.id === q.answer);
    });
  },
};
