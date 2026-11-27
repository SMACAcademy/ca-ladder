/**
 * Q03 simple equations: the idea of an equation and solving in one unknown (c1), and word problems
 * in one unknown (c2). Each verify substitutes the options into the printed equation or condition.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  WHOLE_ANSWER,
  answerText,
  equationsIn,
  err,
  evaluate,
  gapOf,
  holds,
  lin,
  mcqMeta,
  nonZero,
  numericMcq,
  par,
  person,
  show,
  signed,
  slipMcq,
  valuesIn,
  withRetries,
  type McqBody,
  type OptionFormat,
} from './Q03.shared';

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

// ---------------------------------------------------------------- c1: solving ax + b = cx + d

export const linearSolveTemplate: Template<McqQuestion> = {
  ...mcqMeta('linear-solve', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(3, 9);
    const c = rng.int(1, a - 1);
    const x = nonZero(rng, 12);
    const b = nonZero(rng, 20);
    const d = (a - c) * x + b;
    if (d === 0 || d === b) return null;
    const equation = `${lin([[a, 'x'], [b, '']])} = ${lin([[c, 'x'], [d, '']])}`;
    const text = rng.pick([`Solve for x: ${equation}.`, `What value of x satisfies this equation: ${equation}?`, `Find the root of the simple equation: ${equation}.`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['Collect the x terms on one side and the numbers on the other.', 'A term changes sign when it crosses the equals sign.'],
        working: [
          { title: 'Collect terms', text: `${a}x − ${lin([[c, 'x']])} = ${signed(d)} − ${par(b)}, so ${lin([[a - c, 'x']])} = ${signed(d - b)}` },
          { title: 'Divide', text: `x = ${signed(d - b)} ÷ ${a - c} = ${signed(x)}` },
        ],
        explanation: `Moving the terms across gives ${lin([[a - c, 'x']])} = ${signed(d - b)}, so x = ${signed(x)}.`,
        correct: show(x),
        errors: [
          err(show(d + b, a - c), 'Moved the number across without changing its sign.', `${signed(b)} changes sign when it crosses, so the right side is ${signed(d)} − ${par(b)} = ${signed(d - b)}.`, true),
          err(show(d - b, a + c), 'Added the x terms instead of subtracting.', `${c}x crosses as −${c}x, so the left side is ${lin([[a - c, 'x']])}, not ${a + c}x.`),
          err(show(a - c, d - b), 'Divided the wrong way round.', `${lin([[a - c, 'x']])} = ${signed(d - b)} means x = ${signed(d - b)} ÷ ${a - c}.`),
          err(show(-x), 'Lost the sign in the last step.', `${lin([[a - c, 'x']])} = ${signed(d - b)} gives x = ${signed(x)}, with that sign.`),
        ],
      },
      (o) => holds(equation, { x: valuesIn(o)[0] ?? NaN }),
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    return q.options.every((o) => holds(eq, { x: valuesIn(o.text)[0] ?? NaN }) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c1: identity or conditional equation

export const identityTemplate: Template<McqQuestion> = {
  ...mcqMeta('identity-or-conditional', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const b = rng.int(2, 9);
    const c = rng.int(1, 9);
    if (a === c || a + b === a * b) return null;
    const left = `${a}(x + ${b}) + ${lin([[c, 'x']])}`;
    const eq = (coef: number, n: number) => `${left} = ${lin([[coef, 'x'], [n, '']])}`;
    const text = rng.pick([
      'Which of these equations is an identity, true for every value of x?',
      'An equation that holds for every value of the variable is an identity. Which of these is one?',
      'Only one of these equations is true whatever x is. Which one?',
    ]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: ['Open the bracket on the left and collect the x terms.', 'An identity has the same x term and the same number on both sides.'],
        working: [
          { title: 'Open the bracket', text: `${left} = ${a}x + ${a * b} + ${lin([[c, 'x']])}` },
          { title: 'Collect', text: `This is ${lin([[a + c, 'x'], [a * b, '']])}, the same on both sides for every x` },
        ],
        explanation: `The left side always equals ${lin([[a + c, 'x'], [a * b, '']])}, so only the equation with that right side holds for every x; the others are not identities.`,
        correct: eq(a + c, a * b),
        errors: [
          err(eq(a + c, b), `Multiplied only x by ${a} when opening the bracket.`, `${a} multiplies both terms in the bracket, so the number is ${a} × ${b} = ${a * b}. This equation has no solution at all.`, true),
          err(eq(a + c, a + b), `Added ${a} and ${b} instead of multiplying them.`, `Opening the bracket gives ${a} × ${b} = ${a * b}, not ${a + b}.`),
          err(eq(a, a * b), `Left out the ${lin([[c, 'x']])} term.`, `This is true only for x = 0, because the ${lin([[c, 'x']])} on the left has no match on the right.`),
          err(eq(Math.abs(a - c), a * b), 'Subtracted the x terms instead of adding them.', `The x terms add: ${a}x + ${lin([[c, 'x']])} = ${lin([[a + c, 'x']])}. This is true only for one value of x.`),
        ],
      },
      (o) => [1, 2, 5, 11].every((x) => holds(o, { x })),
    );
  }, 40),
  verify(q) {
    return q.options.every((o) => [1, 2, 5, 11].every((x) => holds(o.text, { x })) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c1: the degree of an equation

const LINEAR = 'Linear (degree 1)';
const QUADRATIC = 'Quadratic (degree 2)';
const CUBIC = 'Cubic (degree 3)';
const IDENTITY = 'An identity, true for every x';

/** The degree of an equation from its values, by finite differences; −1 when the two sides always agree. */
function degreeOf(equation: string): number {
  const f = gapOf(equation);
  let row = [0, 1, 2, 3, 4].map(f);
  let degree = -1;
  for (let order = 0; order <= 3; order++) {
    if (row.some((v) => Math.abs(v) > 1e-9)) degree = order;
    row = row.slice(1).map((v, i) => v - (row[i] as number));
  }
  return degree;
}

export const degreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('degree-after-simplifying', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(2, 9);
    const q = rng.int(1, 9);
    const r = rng.int(1, 15);
    if (p === q) return null;
    const lower = rng.bool();
    const equation = lower ? `x(x + ${p}) − x² = ${q}x + ${r}` : `x²(x + ${p}) − x³ = ${q}x + ${r}`;
    const simplified = lower ? `${lin([[p - q, 'x'], [-r, '']])} = 0` : `${lin([[p, 'x²'], [-q, 'x'], [-r, '']])} = 0`;
    const looks = lower ? QUADRATIC : CUBIC;
    const correct = lower ? LINEAR : QUADRATIC;
    const other = lower ? CUBIC : LINEAR;
    const text = rng.pick([`After simplifying, what kind of equation is ${equation}?`, `Classify this equation by its degree once it is simplified: ${equation}.`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: ['The degree is the highest power of x left after both sides are simplified.'],
        hints: ['Open the bracket first.', 'Check whether the highest power cancels.'],
        working: [
          { title: 'Open the bracket', text: lower ? `x² + ${p}x − x² = ${p}x` : `x³ + ${p}x² − x³ = ${p}x²` },
          { title: 'Simplified equation', text: simplified },
        ],
        explanation: `The ${lower ? 'x²' : 'x³'} terms cancel, leaving ${simplified}, so the highest power left is ${lower ? 1 : 2}.`,
        correct,
        errors: [
          err(looks, 'Judged the degree before simplifying.', `The ${lower ? 'x²' : 'x³'} terms cancel, so that power is not in the equation.`, true),
          err(other, lower ? 'Added the powers 1 and 2 in x(x + …) and x².' : 'Looked only at the right side of the equation.', `After simplifying, the highest power of x is ${lower ? 1 : 2}: ${simplified}.`),
          err(IDENTITY, 'Thought the whole equation cancels.', `Only the highest power cancels; ${simplified} still holds for particular x only.`),
        ],
      },
      (o) => o === (degreeOf(equation) === 1 ? LINEAR : QUADRATIC),
    );
  }, 40),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    const names = [IDENTITY, '', LINEAR, QUADRATIC, CUBIC];
    return answerText(q) === names[degreeOf(eq) + 1];
  },
};

// ---------------------------------------------------------------- c1: an equation with fractions

export const fractionsTemplate: Template<McqQuestion> = {
  ...mcqMeta('fractions-in-equation', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [4, 6], [3, 8], [5, 6]] as const);
    const l = (p * q) / gcd(p, q);
    const [m, n] = [l / p, l / q];
    const x = rng.int(5, 45);
    const a = rng.int(1, 12);
    const b = rng.int(1, 12);
    const c = (x + a) / p - (x - b) / q;
    if (!Number.isInteger(c) || c <= 0 || c > 12) return null;
    const equation = `(x + ${a})/${p} − (x − ${b})/${q} = ${c}`;
    const right = c * l - m * a - n * b;
    const text = rng.pick([`Solve for x: ${equation}.`, `What value of x satisfies ${equation}?`]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: [`Multiply every term by ${l}, the LCM of ${p} and ${q}.`, 'The minus sign before the second fraction applies to all of its top line.'],
        working: [
          { title: `Multiply by ${l}`, text: `${m}(x + ${a}) − ${n}(x − ${b}) = ${c * l}` },
          { title: 'Open the brackets', text: `${m}x + ${m * a} − ${n}x + ${n * b} = ${c * l}` },
          { title: 'Solve', text: m - n === 1 ? `x = ${x}` : `${lin([[m - n, 'x']])} = ${signed(right)}, so x = ${x}` },
        ],
        explanation: m - n === 1 ? `Clearing the fractions gives x = ${x}.` : `Clearing the fractions gives ${lin([[m - n, 'x']])} = ${signed(right)}, so x = ${x}.`,
        correct: show(x),
        errors: [
          err(show(c * l - m * a + n * b, m - n), `Opened −${n}(x − ${b}) as −${n}x − ${n * b}.`, `A minus before the bracket changes both signs: −${n}(x − ${b}) = −${n}x + ${n * b}.`, true),
          err(show(c - m * a - n * b, m - n), `Did not multiply the right side by ${l}.`, `Every term is multiplied by the LCM, so ${c} becomes ${c * l}.`),
          err(show(c * l - n * a - m * b, n - m), `Multiplied the fractions by each other’s factors.`, `(x + ${a})/${p} is multiplied by ${l} ÷ ${p} = ${m}, and (x − ${b})/${q} by ${l} ÷ ${q} = ${n}.`),
          err(show(c * p * q - m * a - n * b, m - n), `Used ${p} × ${q} on one side and the LCM on the other.`, `The same multiplier, ${l}, goes on both sides.`),
        ],
      },
      (o) => holds(equation, { x: valuesIn(o)[0] ?? NaN }),
    );
  }, 60),
  verify(q) {
    const [eq = ''] = equationsIn(q.prompt.text);
    return q.options.every((o) => holds(eq, { x: valuesIn(o.text)[0] ?? NaN }) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- c2: part of a number

const PARTS: Record<number, string> = { 2: 'half', 3: 'third', 4: 'fourth', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 10: 'tenth' };
const partSize = (word: string) => Number(Object.keys(PARTS).find((k) => PARTS[Number(k)] === word));

export const partOfNumberTemplate: Template<McqQuestion> = {
  ...mcqMeta('part-of-number', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick([[2, 3], [2, 7], [3, 4], [3, 5], [3, 7], [4, 5], [3, 8], [5, 6], [2, 8], [4, 10], [5, 8]] as const);
    const l = (p * q) / gcd(p, q);
    const n = l * rng.int(1, 9);
    const d = n / p - n / q;
    const who = person(rng);
    const text = rng.pick([
      `The gap between one ${PARTS[p]} of a positive number and one ${PARTS[q]} of the same number is ${d}. What is the number?`,
      `${who} notices that one ${PARTS[p]} of a number is ${d} more than one ${PARTS[q]} of the same number. What is the number?`,
    ]);
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [],
        hints: [`Let the number be x, so x/${p} − x/${q} = ${d}.`, `Multiply by ${l}, the LCM of ${p} and ${q}.`],
        working: [
          { title: 'Equation', text: `x/${p} − x/${q} = ${d}` },
          { title: `Multiply by ${l}`, text: `${l / p}x − ${l / q}x = ${d * l}, so ${(l / p - l / q) === 1 ? '' : l / p - l / q}x = ${d * l}` },
          { title: 'Number', text: `x = ${n}` },
        ],
        explanation: `One ${PARTS[p]} of ${n} is ${n / p} and one ${PARTS[q]} is ${n / q}; the gap is ${d}.`,
        correct: show(n),
        errors: [
          err(show(d * p * q, p + q), 'Added the two parts instead of subtracting.', `The gap of ${d} is a difference: x/${p} − x/${q}, not x/${p} + x/${q}.`, true),
          err(show(d * (q - p)), `Took x/${p} − x/${q} as x/${q - p}.`, `Fractions are subtracted over a common denominator, not by subtracting the denominators.`),
          err(show(d * (p + q)), `Took x/${p} − x/${q} as x/${p + q}.`, `Fractions are subtracted over a common denominator, not by adding the denominators.`),
          err(show(-n), 'Subtracted the parts the wrong way round.', `The ${PARTS[p]} is the larger part, so the equation is x/${p} − x/${q} = ${d}.`),
        ],
      },
      (o) => {
        const v = valuesIn(o)[0] ?? NaN;
        return Math.abs(v / p - v / q - d) < 1e-9;
      },
    );
  }, 40),
  verify(q) {
    const words = [...q.prompt.text.matchAll(/one (half|third|fourth|fifth|sixth|seventh|eighth|tenth)/gi)].map((m) => partSize((m[1] ?? '').toLowerCase()));
    const [p = NaN, r = NaN] = words;
    const d = valuesIn(q.prompt.text)[0] ?? NaN;
    return q.options.every((o) => {
      const v = valuesIn(o.text)[0] ?? NaN;
      return (Math.abs(v / p - v / r - d) < 1e-9) === (o.id === q.answer);
    });
  },
};

// ---------------------------------------------------------------- c2: a two-digit number

const reversedDigits = (n: number) => 10 * (n % 10) + Math.floor(n / 10);

/** The value as an option, only when it could be a two-digit number. */
const twoDigits = (v: number) => (v >= 10 && v <= 99 ? show(v) : '');

export const twoDigitTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-digit-number', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 4);
    const t = rng.int(1, Math.floor(9 / k));
    const u = k * t;
    const n = 10 * t + u;
    const rev = reversedDigits(n);
    const d = rev - n;
    const times = k === 2 ? 'twice' : k === 3 ? 'three times' : 'four times';
    const text = rng.pick([
      `A locker code is a two-digit number whose units digit is ${times} its tens digit. Adding ${d} to the code swaps its two digits. What is the code?`,
      `The units digit of a two-digit number is ${times} its tens digit. Add ${d} to the number and its digits change places. What is the number?`,
    ]);
    const fits = (v: number) => {
      const tens = Math.floor(v / 10);
      return v >= 10 && v <= 99 && v % 10 === k * tens && v + d === reversedDigits(v);
    };
    return slipMcq(
      rng,
      {
        prompt: rich(text),
        conventions: [WHOLE_ANSWER],
        hints: ['Let the tens digit be x, so the units digit is written in terms of x.', 'A number with tens digit t and units digit u is 10t + u.'],
        working: [
          { title: 'Number', text: `Tens x, units ${k}x: the number is 10x + ${k}x = ${10 + k}x` },
          { title: 'Digits swapped', text: `10(${k}x) + x = ${10 * k + 1}x` },
          { title: 'Equation', text: `${10 + k}x + ${d} = ${10 * k + 1}x, so ${9 * k - 9}x = ${d} and x = ${t}` },
        ],
        explanation: `The tens digit is ${t} and the units digit ${u}, so the number is ${n}; ${n} + ${d} = ${rev}, which has the same digits swapped.`,
        correct: show(n),
        errors: [
          err(show(rev), 'Gave the number after its digits changed places.', `${rev} is what the addition gives; the number asked for is the one before it.`, true),
          err(twoDigits(t + u), 'Gave the sum of the digits.', `${t} + ${u} is the digit sum; the number itself is 10 × ${t} + ${u}.`),
          err(twoDigits(10 * (t + u)), 'Multiplied both digits by 10.', `Only the tens digit is multiplied by 10: 10 × ${t} + ${u} = ${n}.`),
          err(twoDigits(n - d), `Took ${d} away instead of adding it.`, `${d} is added to the number, and ${n} is the number before the addition.`),
          ...[t - 1, t + 1]
            .filter((v) => v >= 1 && k * v <= 9)
            .map((v) => err(show(10 * v + k * v), 'Checked only the rule linking the digits.', `The digits of ${10 * v + k * v} fit that rule, but adding ${d} does not swap them.`)),
        ],
      },
      (o) => fits(valuesIn(o)[0] ?? NaN),
    );
  }, 40),
  verify(q) {
    const k = /twice/.test(q.prompt.text) ? 2 : /three times/.test(q.prompt.text) ? 3 : 4;
    const d = valuesIn(q.prompt.text.replace('two-digit', ''))[0] ?? NaN;
    const found: number[] = [];
    for (let v = 10; v <= 99; v++) if (v % 10 === k * Math.floor(v / 10) && v + d === reversedDigits(v)) found.push(v);
    return found.length === 1 && valuesIn(answerText(q))[0] === found[0];
  },
};

// ---------------------------------------------------------------- c2: market price from demand and supply

const PER_KG: OptionFormat = {
  dp: 2,
  text: (n) => `₹ ${n.toFixed(2)} per kg`,
  roundingNote: 'Prices in the options are rounded to two decimal places.',
};

export const marketPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('market-price', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([20, 30, 40, 50, 60, 80, 100, 120, 150]);
    const c = rng.pick([20, 30, 40, 50, 60, 80, 100, 120, 150]);
    if (a === c) return null;
    const e = rng.int(2, 10);
    const b = e + rng.int(6, 20);
    const p = (a * b + c * e) / (a + c);
    if (!Number.isInteger(p * 2)) return null;
    const crop = rng.pick(['wheat', 'onions', 'tomatoes', 'rice', 'potatoes', 'lentils']);
    const text = `At a price of ₹ p per kg, buyers at a mandi want d = ${a}(${b} − p) kg of ${crop} and growers bring s = ${c}(p − ${e}) kg. At the market price the two quantities are equal. What is that price?`;
    // A price outside the brackets gives a negative quantity, and every option is an exact price.
    const sensible = (v: number) => v > e && v < b && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
    const key = (a * b - c * e) / (a + c);
    if (!sensible(key)) return null;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: [`Set ${a}(${b} − p) = ${c}(p − ${e}).`, 'Open both brackets and collect the p terms.'],
      working: [
        { title: 'Demand = supply', text: `${a * b} − ${a}p = ${c}p − ${c * e}` },
        { title: 'Collect', text: `${a + c}p = ${a * b + c * e}` },
        { title: 'Price', text: `p = ${PER_KG.text(p)}, where both demand and supply are ${a * (b - p)} kg` },
      ],
      explanation: `At ${PER_KG.text(p)} demand and supply are both ${a * (b - p)} kg.`,
      answer: p,
      errors: [
        err(key, `Moved −${c * e} across without changing its sign.`, `${a * b} − ${a}p = ${c}p − ${c * e} gives ${a + c}p = ${a * b} + ${c * e}.`, true),
        err((a * b + c * e) / Math.abs(a - c), 'Subtracted the p terms instead of adding them.', `−${a}p moves across as +${a}p, so the p terms add to ${a + c}p.`),
        err((b + e) / 2, `Took the average of ${b} and ${e}.`, 'That ignores how strongly demand and supply respond to the price.'),
        err((b * c + e * a) / (a + c), `Paired ${a} with ${e} and ${c} with ${b}.`, `Opening the brackets gives ${a} × ${b} and ${c} × ${e}.`),
      ].filter((s) => sensible(s.value)),
      format: PER_KG,
    });
  }, 200),
  verify(q) {
    const m = /d = (\d+)\((\d+) − p\).*s = (\d+)\(p − (\d+)\)/.exec(q.prompt.text);
    if (!m) return false;
    const [a, b, c, e] = m.slice(1).map(Number) as [number, number, number, number];
    const gap = (p: number) => evaluate(`${a}(${b} − x)`, { x: p }) - evaluate(`${c}(x − ${e})`, { x: p });
    const p = valuesIn(answerText(q).replace('₹ ', ''))[0] ?? NaN;
    return Math.abs(gap(p)) < 1e-6 && q.options.filter((o) => o.id !== q.answer).every((o) => Math.abs(gap(valuesIn(o.text)[0] ?? NaN)) > 1e-6);
  },
};
