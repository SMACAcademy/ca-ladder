/**
 * Q03 simultaneous equations: two unknowns (c3), three unknowns (c4) and word problems that lead to
 * them (c5). Each verify substitutes the printed options into the printed equations or conditions.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { Fraction } from '@/engine/math/fraction';
import type { Rng } from '../rng';
import type { Template } from '../api';
import {
  NOT_ZERO,
  WHOLE_ANSWER,
  answerText,
  equationsIn,
  err,
  evaluate,
  holds,
  lin,
  mcqMeta,
  nonZero,
  par,
  show,
  showFraction,
  signed,
  slipMcq,
  solution,
  twoPeople,
  valuesIn,
  withRetries,
  type McqBody,
} from './Q03.shared';

const X = ['x', 'y'];
const XYZ = ['x', 'y', 'z'];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** True when the option's values satisfy every equation. */
function satisfies(equations: readonly string[], option: string): boolean {
  const [x = NaN, y = NaN, z = NaN] = valuesIn(option);
  return equations.every((e) => holds(e, { x, y, z }));
}

const onlyAnswerFits = (q: McqQuestion) => {
  const equations = equationsIn(q.prompt.text);
  return equations.length >= 2 && q.options.every((o) => satisfies(equations, o.text) === (o.id === q.answer));
};

/** The three pairwise sums: x + y, y + z and z + x. */
export const pairwiseSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('pairwise-sums', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y, z] = [rng.int(1, 20), rng.int(1, 20), rng.int(1, 20)];
    const [a, b, c] = [x + y, y + z, z + x];
    const total = x + y + z;
    const text = rng.pick([`If x + y = ${a}, y + z = ${b} and z + x = ${c}, what is x + y + z?`, `Three numbers satisfy x + y = ${a}, y + z = ${b} and z + x = ${c}. Find x + y + z.`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['Add the three equations.', 'Each letter appears twice in the total.'],
        working: [
          { title: 'Add all three', text: `2x + 2y + 2z = ${a} + ${b} + ${c} = ${2 * total}` },
          { title: 'Halve', text: `x + y + z = ${total}` },
        ],
        explanation: `Adding the equations counts each letter twice, so x + y + z = ${2 * total} ÷ 2 = ${total}.`,
        correct: show(total),
        errors: [
          err(show(2 * total), 'Added the three equations but did not halve.', `The sum ${2 * total} is 2x + 2y + 2z.`, true),
          err(show(2 * total, 3), 'Divided the sum by 3.', 'Each letter appears twice in the sum, so divide by 2.'),
          err(show(a + b - c), 'Added two equations and took away the third.', `That gives 2y, which is ${2 * y}, not x + y + z.`),
        ],
      },
      (o) => valuesIn(o)[0] === total,
    );
  }),
  verify(q) {
    const [a = NaN, b = NaN, c = NaN] = valuesIn(q.prompt.text);
    const x = (a - b + c) / 2;
    const y = a - x;
    const z = c - x;
    return Math.abs((valuesIn(answerText(q))[0] ?? NaN) - (x + y + z)) < 1e-9 && y + z === b;
  },
};

// ---------------------------------------------------------------- c3: elimination

export const eliminationTemplate: Template<McqQuestion> = {
  ...mcqMeta('elimination-pair', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const x = nonZero(rng, 9);
    const y = nonZero(rng, 9);
    if (Math.abs(x) === Math.abs(y)) return null;
    const [a1, a2] = [rng.int(1, 7), rng.int(1, 7)];
    const [b1, b2] = [rng.int(1, 7), nonZero(rng, 7)];
    if (a1 * b2 - a2 * b1 === 0) return null;
    const [c1, c2] = [a1 * x + b1 * y, a2 * x + b2 * y];
    const first = `${lin([[a1, 'x'], [b1, 'y']])} = ${signed(c1)}`;
    const second = `${lin([[a2, 'x'], [b2, 'y']])} = ${signed(c2)}`;
    const text = rng.pick([`Solve the simultaneous equations ${first} and ${second}.`, `Find x and y: ${first} and ${second}.`]);
    // The multipliers that make the y terms the same size.
    const [m, n] = [Math.abs(b2), b1];
    const add = b2 < 0;
    const wrongTop = add ? m * a1 - n * a2 : m * a1 + n * a2;
    const wrongRight = add ? m * c1 - n * c2 : m * c1 + n * c2;
    // Kept only when both its fractions are of a size a learner could reach by hand.
    const below = wrongTop === 0 ? 1 : wrongTop;
    const wrongX = new Fraction(wrongRight, below);
    const wrongY = new Fraction(c1 * below - a1 * wrongRight, b1 * below);
    const wrong = wrongTop === 0 || wrongX.denominator > 12 || wrongY.denominator > 12 ? '' : solution(X, [showFraction(wrongX), showFraction(wrongY)]);
    const rightTop = add ? m * a1 + n * a2 : m * a1 - n * a2;
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['Multiply the equations so that the y terms have the same size.', 'Like signs: subtract. Unlike signs: add.'],
        working: [
          { title: 'Same y term', text: `First × ${m}, second × ${n}, then ${add ? 'add' : 'subtract'}` },
          { title: 'Eliminate y', text: `${signed(rightTop)}x = ${signed(rightTop * x)}, so x = ${signed(x)}` },
          { title: 'Substitute', text: `${lin([[b1, 'y']])} = ${signed(c1)} − ${par(a1 * x)}, so y = ${signed(y)}` },
        ],
        explanation: `x = ${signed(x)} and y = ${signed(y)} satisfy both equations: ${a1} × ${par(x)} + ${b1} × ${par(y)} = ${signed(c1)}.`,
        correct: solution(X, [show(x), show(y)]),
        errors: [
          err(solution(X, [show(x), show(-y)]), 'Lost the sign of y when substituting back.', `Putting x = ${signed(x)} into the first equation gives y = ${signed(y)}.`, true),
          err(solution(X, [show(y), show(x)]), 'Swapped the values of x and y.', `Check in the first equation: ${a1} × ${par(y)} + ${b1} × ${par(x)} is not ${signed(c1)}.`),
          err(wrong, `${add ? 'Subtracted' : 'Added'} the equations when the y terms needed ${add ? 'adding' : 'subtracting'}.`, `The y terms have ${add ? 'unlike' : 'like'} signs, so ${add ? 'adding' : 'subtracting'} removes them.`),
          err(solution(X, [show(-x), show(y)]), 'Lost the sign of x in the last step.', `The elimination gives x = ${signed(x)}, with that sign.`),
        ],
      },
      (o) => satisfies([first, second], o),
    );
  }, 40),
  verify: onlyAnswerFits,
};

// ---------------------------------------------------------------- c3: cross-multiplication

export const crossMultiplicationTemplate: Template<McqQuestion> = {
  ...mcqMeta('cross-multiplication', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const x = nonZero(rng, 7);
    const y = nonZero(rng, 7);
    const [a1, b1, a2, b2] = [rng.int(1, 6), nonZero(rng, 6), rng.int(1, 6), nonZero(rng, 6)];
    const c1 = -(a1 * x + b1 * y);
    const c2 = -(a2 * x + b2 * y);
    if (c1 === 0 || c2 === 0) return null;
    const dx = b1 * c2 - b2 * c1;
    const dy = c1 * a2 - c2 * a1;
    const d1 = a1 * b2 - a2 * b1;
    if (d1 === 0 || dx === 0 || dy === 0) return null;
    const first = `${lin([[a1, 'x'], [b1, 'y'], [c1, '']])} = 0`;
    const second = `${lin([[a2, 'x'], [b2, 'y'], [c2, '']])} = 0`;
    const which = rng.pick(['x', 'y', '1'] as const);
    const rows = {
      x: { value: dx, plus: b1 * c2 + b2 * c1, label: 'b₁c₂ − b₂c₁', sum: `${par(b1)} × ${par(c2)} − ${par(b2)} × ${par(c1)}`, others: [['y', dy], ['1', d1]] },
      y: { value: dy, plus: c1 * a2 + c2 * a1, label: 'c₁a₂ − c₂a₁', sum: `${par(c1)} × ${par(a2)} − ${par(c2)} × ${par(a1)}`, others: [['x', dx], ['1', d1]] },
      '1': { value: d1, plus: a1 * b2 + a2 * b1, label: 'a₁b₂ − a₂b₁', sum: `${par(a1)} × ${par(b2)} − ${par(a2)} × ${par(b1)}`, others: [['x', dx], ['y', dy]] },
    } as const;
    const row = rows[which];
    const text = `The equations ${first} and ${second} are solved by cross-multiplication, as set out in the conventions. What is the denominator under ${which}?`;
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: ['For a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0, cross-multiplication writes x/(b₁c₂ − b₂c₁) = y/(c₁a₂ − c₂a₁) = 1/(a₁b₂ − a₂b₁).'],
        hints: [`The denominator under ${which} is ${row.label}.`, 'Keep the sign of every coefficient.'],
        working: [
          { title: 'Coefficients', text: `a₁ = ${signed(a1)}, b₁ = ${signed(b1)}, c₁ = ${signed(c1)}; a₂ = ${signed(a2)}, b₂ = ${signed(b2)}, c₂ = ${signed(c2)}` },
          { title: 'Denominator', text: `${row.label} = ${row.sum} = ${signed(row.value)}` },
          { title: 'Check', text: `x = ${signed(dx)} ÷ ${par(d1)} = ${signed(x)} and y = ${signed(dy)} ÷ ${par(d1)} = ${signed(y)}` },
        ],
        explanation: `${row.label} = ${signed(row.value)}; the three denominators give x = ${signed(x)} and y = ${signed(y)}.`,
        correct: show(row.value),
        errors: [
          err(show(-row.value), 'Took the two products in the wrong order.', `The denominator is ${row.label}, and swapping the products changes its sign.`, true),
          err(show(row.plus), 'Added the two products.', `The denominator is a difference: ${row.label}.`),
          ...row.others.map(([name, value]) => err(show(value as number), `Gave the denominator under ${name}.`, `The denominator under ${which} is ${row.label}.`)),
        ],
      },
      (o) => valuesIn(o)[0] === row.value,
    );
  }, 40),
  verify(q) {
    const [first = '', second = ''] = equationsIn(q.prompt.text);
    const co = (e: string) => {
      const left = (x: number, y: number) => evaluate(e.replace('= 0', ''), { x, y });
      const c = left(0, 0);
      return [left(1, 0) - c, left(0, 1) - c, c] as [number, number, number];
    };
    const [a1, b1, c1] = co(first);
    const [a2, b2, c2] = co(second);
    const d = a1 * b2 - a2 * b1;
    const x = (b1 * c2 - b2 * c1) / d;
    const y = (c1 * a2 - c2 * a1) / d;
    if (!Number.isInteger(x) || !Number.isInteger(y) || !satisfies([first, second], `${x} ${y}`)) return false;
    const which = /under (x|y|1)\?/.exec(q.prompt.text)?.[1];
    const want = which === 'x' ? x * d : which === 'y' ? y * d : d;
    return valuesIn(answerText(q))[0] === want;
  },
};

// ---------------------------------------------------------------- c3: equations in 1/x and 1/y

export const reciprocalPairTemplate: Template<McqQuestion> = {
  ...mcqMeta('reciprocal-pair', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const u = rng.int(2, 7);
    const v = rng.int(2, 7);
    if (u === v) return null;
    const [a, b, c, d] = [rng.int(1, 5), rng.int(1, 5), rng.int(1, 5), rng.int(1, 5)];
    const [r1, r2] = [a * u + b * v, c * u - d * v];
    if (a * d + b * c === 0 || r2 === 0) return null;
    const term = (k: number, name: string) => `${k}/${name}`;
    const first = `${term(a, 'x')} + ${term(b, 'y')} = ${r1}`;
    const second = `${term(c, 'x')} − ${term(d, 'y')} = ${signed(r2)}`;
    const text = rng.pick([`Solve for x and y: ${first} and ${second}.`, `Find the pair x, y that satisfies ${first} and ${second}.`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: ['x and y are not zero, so that every fraction in the question is defined.'],
        hints: ['Put u = 1/x and v = 1/y; the equations become linear.', 'Turn u and v back into x and y at the end.'],
        working: [
          { title: 'Substitute', text: `${lin([[a, 'u'], [b, 'v']])} = ${r1} and ${lin([[c, 'u'], [-d, 'v']])} = ${signed(r2)}` },
          { title: 'Solve', text: `u = ${u} and v = ${v}` },
          { title: 'Turn back', text: `x = 1/${u} and y = 1/${v}` },
        ],
        explanation: `With u = 1/x and v = 1/y the equations give u = ${u}, v = ${v}, so x = 1/${u} and y = 1/${v}.`,
        correct: solution(X, [show(1, u), show(1, v)]),
        errors: [
          err(solution(X, [show(u), show(v)]), 'Stopped at u and v.', `u = ${u} is the value of 1/x, so x = 1/${u}.`, true),
          err(solution(X, [show(1, v), show(1, u)]), 'Swapped the values of x and y.', `u = 1/x = ${u}, so x = 1/${u}.`),
          err(solution(X, [show(v), show(u)]), 'Stopped at u and v, and swapped them.', `u = 1/x = ${u} and v = 1/y = ${v}.`),
          err(solution(X, [show(-1, u), show(1, v)]), 'Lost a sign when turning u back into x.', `u = ${u} is positive, so x = 1/${u} is positive too.`),
        ],
      },
      (o) => satisfies([first, second], o),
    );
  }, 40),
  verify: onlyAnswerFits,
};

// ---------------------------------------------------------------- c4: three unknowns

type Row = [number, number, number, number];

/** A row times `m` plus another times `n`. */
const combine = (r: Row, m: number, s: Row, n: number) => r.map((v, i) => v * m + (s[i] as number) * n) as Row;

const rowText = (r: Row, names = XYZ) => `${lin(names.map((name, i) => [r[i] as number, name] as const))} = ${signed(r[3])}`;

function coefficientRow(rng: Rng, x: number, y: number, z: number): Row {
  const [a, b, c] = [rng.int(1, 4), nonZero(rng, 4), nonZero(rng, 4)];
  return [a, b, c, a * x + b * y + c * z];
}

export const threeUnknownsTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-unknowns', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y, z] = [nonZero(rng, 6), nonZero(rng, 6), nonZero(rng, 6)];
    if (new Set([Math.abs(x), Math.abs(y), Math.abs(z)]).size < 3) return null;
    const rows = [coefficientRow(rng, x, y, z), coefficientRow(rng, x, y, z), coefficientRow(rng, x, y, z)] as [Row, Row, Row];
    const [r1, r2, r3] = rows;
    // Eliminate z from two pairs of equations, then y.
    const p = combine(r1, r2[2], r2, -r1[2]);
    const q = combine(r1, r3[2], r3, -r1[2]);
    const det = p[0] * q[1] - q[0] * p[1];
    if (det === 0 || p[1] === 0 || q[1] === 0) return null;
    const equations = rows.map((r) => rowText(r));
    const pair = [rowText(p, ['x', 'y', '']).replace(/ = .*/, ''), rowText(q, ['x', 'y', '']).replace(/ = .*/, '')];
    return slipMcq(
      rng,
      {
        prompt: rich(`Solve for x, y and z: ${equations[0]}, ${equations[1]} and ${equations[2]}.`),
        conventions: [],
        hints: ['Use two pairs of equations to remove the same unknown.', 'That leaves two equations in two unknowns; solve them, then substitute back.'],
        working: [
          { title: 'Remove z', text: `First with second: ${pair[0]} = ${signed(p[3])}. First with third: ${pair[1]} = ${signed(q[3])}` },
          { title: 'Solve the pair', text: `x = ${signed(x)} and y = ${signed(y)}` },
          { title: 'Substitute back', text: `The first equation then gives z = ${signed(z)}` },
        ],
        explanation: `x = ${signed(x)}, y = ${signed(y)} and z = ${signed(z)} satisfy all three equations.`,
        correct: solution(XYZ, [show(x), show(y), show(z)]),
        errors: [
          err(solution(XYZ, [show(x), show(y), show(-z)]), 'Lost the sign of z when substituting back.', `Putting x and y into the first equation gives z = ${signed(z)}.`, true),
          err(solution(XYZ, [show(y), show(x), show(z)]), 'Swapped the values of x and y.', `Check in the first equation: the left side does not come to ${signed(r1[3])}.`),
          err(solution(XYZ, [show(z), show(x), show(y)]), 'Wrote the values against the wrong letters.', `The values belong to x, y and z in that order: ${signed(x)}, ${signed(y)}, ${signed(z)}.`),
          err(solution(XYZ, [show(x), show(-y), show(z)]), 'Lost the sign of y while solving the pair.', `The pair of equations in x and y gives y = ${signed(y)}.`),
        ],
      },
      (o) => satisfies(equations, o),
    );
  }, 40),
  verify: onlyAnswerFits,
};

// ---------------------------------------------------------------- c4: xy/(x + y) = a and its like

/** Triples x < y < z whose three xy/(x + y) values are all whole numbers. */
const TRIPLES: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  const whole = (a: number, b: number) => (a * b) % (a + b) === 0;
  for (let x = 2; x <= 150; x++) {
    for (let y = x + 1; y <= 240; y++) {
      if (!whole(x, y)) continue;
      for (let z = y + 1; z <= 240; z++) if (whole(y, z) && whole(x, z)) out.push([x, y, z]);
    }
  }
  // One well-known worked set of values is left out, so the figures stay our own.
  return out.filter(([x, y, z]) => !(x === 30 && y === 60 && z === 120));
})();

export const reciprocalThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('reciprocal-three', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [x, y, z] = rng.shuffle(rng.pick(TRIPLES)) as [number, number, number];
    const [a, b, c] = [(x * y) / (x + y), (y * z) / (y + z), (z * x) / (z + x)];
    const equations = [`xy/(x + y) = ${a}`, `yz/(y + z) = ${b}`, `zx/(z + x) = ${c}`];
    const one = (n: number) => new Fraction(1, n);
    const half = one(a).add(one(b)).add(one(c));
    return slipMcq(
      rng,
      {
        prompt: rich(`Solve for x, y and z: ${equations.join(', ')}.`),
        conventions: [NOT_ZERO],
        hints: ['Turn each equation over: (x + y)/xy = 1/x + 1/y.', 'Add the three new equations; each reciprocal appears twice.'],
        working: [
          { title: 'Turn over', text: `1/x + 1/y = 1/${a}, 1/y + 1/z = 1/${b}, 1/z + 1/x = 1/${c}` },
          { title: 'Add and halve', text: `1/x + 1/y + 1/z = ½ × ${showFraction(half)} = ${showFraction(half.div(new Fraction(2, 1)))}` },
          { title: 'Take each pair away', text: `1/x = 1/${x}, 1/y = 1/${y}, 1/z = 1/${z}` },
        ],
        explanation: `Working with the reciprocals gives x = ${x}, y = ${y} and z = ${z}.`,
        correct: solution(XYZ, [show(x), show(y), show(z)]),
        errors: [
          err(solution(XYZ, [show(1, x), show(1, y), show(1, z)]), 'Stopped at the reciprocals.', `The working gives 1/x = 1/${x}, so x = ${x}.`, true),
          err(solution(XYZ, [show(z), show(x), show(y)]), 'Took the first equation from the total to get x, the second to get y and the third to get z.', `The equation to take away is the one without that letter: 1/x is the total less (1/y + 1/z), which is 1/${b}.`),
          err(solution(XYZ, [show(a), show(b), show(c)]), 'Took the right sides as the values of x, y and z.', 'The right sides are xy/(x + y) and the like, not the unknowns themselves.'),
        ],
      },
      (o) => satisfies(equations, o),
    );
  }, 12),
  verify: onlyAnswerFits,
};

// ---------------------------------------------------------------- c5: ages at two dates

const years = (n: number) => (Number.isInteger(n) && n > 0 ? `${n} years` : '');

export const agesTemplate: Template<McqQuestion> = {
  ...mcqMeta('ages-at-two-dates', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(3, 6);
    const q = rng.int(2, p - 1);
    const s = rng.int(6, 30);
    const thenB = ((q - 1) * s) / (p - q);
    if (!Number.isInteger(thenB) || thenB < 3) return null;
    const m = rng.int(2, s - 2);
    const n = s - m;
    // The one set of figures that a well-known example uses.
    if (p === 4 && q === 2 && m === 10 && n === 10) return null;
    const [a, b] = [p * thenB + m, thenB + m];
    if (a > 75 || a < 18) return null;
    const [who, other] = twoPeople(rng);
    const fits = (age: number) => age + n === q * ((age - m) / p + m + n);
    const noAge = (a2: number) => (Number.isInteger(a2) ? a2 : NaN);
    const oneSided = (p * s) / (p - q) + m;
    return slipMcq(
      rng,
      {
        prompt: rich(`${m} years ago, ${who} was ${p} times as old as ${other}. ${n} years from now, ${who} will be ${q} times as old as ${other}. What is ${who}’s age now?`),
        conventions: [WHOLE_ANSWER, 'Ages are in completed years.'],
        hints: [`Let the ages now be x and y, so x − ${m} = ${p}(y − ${m}).`, `Both people age: x + ${n} = ${q}(y + ${n}).`],
        working: [
          { title: 'Equations', text: `x − ${p}y = ${signed(m - p * m)} and x − ${q}y = ${q * n - n}` },
          { title: 'Subtract', text: `${lin([[p - q, 'y']])} = ${q * n - n - (m - p * m)}, so y = ${b}` },
          { title: 'Substitute', text: `x = ${q * n - n} + ${q} × ${b} = ${a}` },
        ],
        explanation: `${who} is ${a} and ${other} is ${b}: ${m} years ago they were ${a - m} and ${b - m}, and in ${n} years they will be ${a + n} and ${b + n}.`,
        correct: years(a),
        errors: [
          err(years(b), `Gave ${other}’s age.`, `The question asks for ${who}’s age; ${other} is ${b}.`, true),
          err(years(a - m), `Gave ${who}’s age ${m} years ago.`, `${a - m} is the age then; add ${m} for the age now.`),
          err(years(a + n), `Gave ${who}’s age ${n} years from now.`, `${a + n} is the future age; take away ${n} for the age now.`),
          err(years(noAge(oneSided)), `Aged ${who} but not ${other} between the two dates.`, `Both people grow ${s} years older between the two dates.`),
        ],
      },
      (o) => fits(valuesIn(o)[0] ?? NaN),
    );
  }, 60),
  verify(q) {
    const [m = NaN, p = NaN, n = NaN, r = NaN] = valuesIn(q.prompt.text);
    const fits = (age: number) => {
      const y = (age - m) / p + m;
      return Math.abs(age + n - r * (y + n)) < 1e-9;
    };
    return q.options.every((o) => fits(valuesIn(o.text)[0] ?? NaN) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c5: a fraction from two conditions

export const fractionTwoConditionsTemplate: Template<McqQuestion> = {
  ...mcqMeta('fraction-two-conditions', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.int(5, 30);
    const n = rng.int(2, d - 1);
    if (gcd(n, d) !== 1) return null;
    const [a, b, e, g] = [rng.int(1, 9), rng.int(1, 9), rng.int(1, n), rng.int(1, 9)];
    if (n - e < 1 || d - g < 2) return null;
    const [t1, b1] = [n + a, d + b];
    const [t2, b2] = [n - e, d - g];
    if (t1 >= b1 || t2 >= b2) return null;
    const [g1, g2] = [gcd(t1, b1), gcd(t2, b2)];
    const [p, q] = [t1 / g1, b1 / g1];
    const [r, s] = [t2 / g2, b2 / g2];
    if (b1 / g1 > 12 || b2 / g2 > 12 || g1 === 1 || g2 === 1 || p * s === q * r) return null;
    // An option equal in value to the answer is treated as right, so it can never be offered as wrong.
    const fits = (top: number, bottom: number) => top * d === bottom * n || (q * (top + a) === p * (bottom + b) && s * (top - e) === r * (bottom - g));
    const asPair = (top: number, bottom: number) => (Number.isInteger(top) && Number.isInteger(bottom) && bottom > 0 && top > 0 ? `${top}/${bottom}` : '');
    const body = slipMcq(
      rng,
      {
        prompt: rich(`If ${a} is added to the numerator of a fraction and ${b} is added to its denominator, it becomes ${p}/${q}. If ${e} is taken from the numerator and ${g} from the denominator, it becomes ${r}/${s}. What is the fraction?`),
        conventions: ['The fraction is written with the numerator and denominator the question starts from.'],
        hints: ['Let the fraction be x/y and cross-multiply each condition.', 'That gives two linear equations in x and y.'],
        working: [
          { title: 'First condition', text: `${q}(x + ${a}) = ${p}(y + ${b}), so ${lin([[q, 'x'], [-p, 'y']])} = ${signed(p * b - q * a)}` },
          { title: 'Second condition', text: `${s}(x − ${e}) = ${r}(y − ${g}), so ${lin([[s, 'x'], [-r, 'y']])} = ${signed(s * e - r * g)}` },
          { title: 'Solve', text: `x = ${n} and y = ${d}` },
        ],
        explanation: `The fraction is ${n}/${d}: (${n} + ${a})/(${d} + ${b}) = ${t1}/${b1} = ${p}/${q}, and (${n} − ${e})/(${d} − ${g}) = ${t2}/${b2} = ${r}/${s}.`,
        correct: asPair(n, d),
        errors: [
          err(asPair(d, n), 'Wrote the fraction upside down.', `x is the numerator and y the denominator, so the fraction is ${n}/${d}.`, true),
          err(asPair(t1, b1), 'Gave the fraction after the first change.', `${t1}/${b1} already has ${a} and ${b} added.`),
          err(asPair(t2, b2), 'Gave the fraction after the second change.', `${t2}/${b2} already has ${e} and ${g} taken away.`),
          err(asPair(n + a - e, d + b - g), 'Applied both changes to the fraction found.', `The two changes are separate; neither is part of the fraction itself.`),
        ],
      },
      (o) => {
        const [top = NaN, bottom = NaN] = [...o.matchAll(/\d+/g)].map((m) => Number(m[0]));
        return fits(top, bottom);
      },
    );
    // Two options of equal value (6/12 and 4/8) would be a tie, so that draw is dropped.
    const shown = (body?.options ?? []).map((o) => valuesIn(o.text)[0]);
    return new Set(shown).size === 4 ? body : null;
  }, 80),
  verify(q) {
    const [a = 0, b = 0, p = 0, r0 = 0, e = 0, g = 0, r = 0, s = 0] = [...q.prompt.text.matchAll(/\d+/g)].map((m) => Number(m[0]));
    const fits = (o: string) => {
      const [top = NaN, bottom = NaN] = [...o.matchAll(/\d+/g)].map((m) => Number(m[0]));
      return r0 * (top + a) === p * (bottom + b) && s * (top - e) === r * (bottom - g);
    };
    return q.options.every((o) => fits(o.text) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c5: digits reversed

const digitSum = (v: number) => Math.floor(v / 10) + (v % 10);

export const digitsReversedTemplate: Template<McqQuestion> = {
  ...mcqMeta('digits-reversed', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const t = rng.int(1, 8);
    const u = rng.int(t + 1, 9);
    const n = 10 * t + u;
    const rev = 10 * u + t;
    const [sum, gain] = [t + u, rev - n];
    const undivided = (sum - gain) / 2;
    const reads = (v: number) => {
      const [tens, units] = [Math.floor(v / 10), v % 10];
      return v >= 10 && v <= 99 && tens + units === sum && v + gain === 10 * units + tens;
    };
    return slipMcq(
      rng,
      {
        prompt: rich(`The digits of a two-digit number add up to ${sum}. If ${gain} is added to the number, the digits are reversed. What is the number?`),
        conventions: [WHOLE_ANSWER],
        hints: ['Let the tens digit be x and the units digit y; the number is 10x + y.', `(10y + x) − (10x + y) = 9(y − x).`],
        working: [
          { title: 'Digit sum', text: `x + y = ${sum}` },
          { title: 'Reversal', text: `9(y − x) = ${gain}, so y − x = ${gain / 9}` },
          { title: 'Solve', text: `y = ${u} and x = ${t}, so the number is ${n}` },
        ],
        explanation: `${t} + ${u} = ${sum} and ${n} + ${gain} = ${rev}, which is ${n} reversed.`,
        correct: show(n),
        errors: [
          err(show(rev), 'Gave the number after its digits were reversed.', `${rev} is the result of adding ${gain}; the number asked for is the one before.`, true),
          ...[n + 9, n - 9]
            .filter((v) => digitSum(v) === sum)
            .map((v) => err(show(v), 'Checked only the digit sum.', `${v} has digit sum ${sum} too, but adding ${gain} to it does not reverse its digits.`)),
          ...[n + 11, n - 11]
            .filter((v) => v >= 10 && v <= 99 && v % 10 - Math.floor(v / 10) === u - t)
            .map((v) => err(show(v), 'Checked only the gap between the digits.', `${v} has the same gap between its digits, but they do not add up to ${sum}.`)),
          err(Number.isInteger(undivided) && undivided >= 1 && sum - undivided <= 9 ? show(10 * undivided + (sum - undivided)) : '', `Took ${gain} as the gap between the digits.`, `The number changes by 9 × (gap between the digits), so the gap is ${gain} ÷ 9.`),
        ],
      },
      (o) => reads(valuesIn(o)[0] ?? NaN),
    );
  }),
  verify(q) {
    const [sum = NaN, gain = NaN] = valuesIn(q.prompt.text.replace('two-digit', ''));
    const found: number[] = [];
    for (let v = 10; v <= 99; v++) {
      const [tens, units] = [Math.floor(v / 10), v % 10];
      if (tens + units === sum && v + gain === 10 * units + tens) found.push(v);
    }
    return found.length === 1 && valuesIn(answerText(q))[0] === found[0];
  },
};
