/**
 * Q04 inequalities in one variable: reading a solution space on a number line (c1), counting whole
 * numbers in a range (c1), and solving by moving terms and dividing (c2). Each verify substitutes
 * numbers into the printed question instead of repeating the algebra.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { ALL_OPS, compare, frac, isUpper, lhs, opposite, otherEnd, sgn, type Op } from './Q04.math';
import { CIRCLES, REAL, answerText, err, mcqMeta, textMcq, withRetries, type McqBody } from './Q04.shared';

const nonZero = (rng: Rng, lo: number, hi: number) => {
  const v = rng.int(lo, hi);
  return v === 0 ? hi : v;
};

const signed = (s: string | undefined) => Number((s ?? '').replace('−', '-'));

/** Read 'x ≤ 7/2' as sign and value. */
function readSolved(s: string): { op: Op; value: number } | null {
  const m = /^x (≤|<|≥|>) (−?)(\d+)(?:\/(\d+))?$/.exec(s);
  if (!m) return null;
  return { op: m[1] as Op, value: ((m[2] === '−' ? -1 : 1) * Number(m[3])) / (m[4] === undefined ? 1 : Number(m[4])) };
}

/** True when `x op value` holds at exactly the same trial numbers as the printed inequality. */
function sameSolutions(s: string, test: (x: number) => boolean): boolean {
  const solved = readSolved(s);
  if (solved === null) return false;
  for (let t = -600; t <= 600; t++) {
    const x = t / 12;
    if (compare(x, solved.op, solved.value) !== test(x)) return false;
  }
  return true;
}

// ---------------------------------------------------------------- c1: read the solution space from a number line

export const readNumberLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('read-number-line', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(-6, 12);
    const op = rng.pick(ALL_OPS);
    const circle = op === '<' || op === '>' ? 'hollow' : 'filled';
    const way = isUpper(op) ? 'left' : 'right';
    const text = rng.pick([
      `On a number line the solution space starts at ${sgn(a)}, marked with a ${circle} circle, and the thick line runs to the ${way} without end. Which inequality does it show?`,
      `A number line has a ${circle} circle at ${sgn(a)} with a thick line going to the ${way} from it without end. Which inequality has this solution space?`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [REAL, CIRCLES],
      hints: ['Numbers to the right are larger; numbers to the left are smaller.', 'The circle tells you whether the end point is included.'],
      working: [
        { title: 'Direction', text: `A line going to the ${way} means x is ${way === 'right' ? 'larger' : 'smaller'} than ${sgn(a)}.` },
        { title: 'End point', text: `A ${circle} circle ${circle === 'hollow' ? 'leaves' : 'keeps'} ${sgn(a)} ${circle === 'hollow' ? 'out' : 'in'}, so the sign is ${op}.` },
      ],
      explanation: `The solution space is every x to the ${way} of ${sgn(a)}, ${circle === 'hollow' ? 'without' : 'with'} ${sgn(a)} itself: x ${op} ${sgn(a)}.`,
      correct: `x ${op} ${sgn(a)}`,
      errors: [
        err(`x ${otherEnd(op)} ${sgn(a)}`, 'Mixed up the hollow and the filled circle.', `A ${circle} circle ${circle === 'hollow' ? 'leaves the end point out' : 'keeps the end point in'}.`, true),
        err(`x ${opposite(op)} ${sgn(a)}`, 'Read the direction the wrong way.', `Going to the ${way} on a number line, the numbers get ${way === 'right' ? 'larger' : 'smaller'}.`),
        err(`x ${opposite(otherEnd(op))} ${sgn(a)}`, 'Read both the direction and the circle the wrong way.', `The line goes to the ${way} and the circle is ${circle}.`),
      ],
    });
  }),
  verify(q) {
    const text = q.prompt.text;
    const a = signed(/(?:starts at|circle at) (−?\d+)/.exec(text)?.[1]);
    const hollow = text.includes('hollow');
    const right = text.includes('to the right');
    const test = (x: number) => (hollow ? (right ? x > a : x < a) : right ? x >= a : x <= a);
    return sameSolutions(answerText(q), test);
  },
};

// ---------------------------------------------------------------- c1: how many whole numbers lie in a range

export const countWholeNumbersTemplate: Template<McqQuestion> = {
  ...mcqMeta('count-whole-numbers', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const lo = rng.int(2, 20);
    const hi = lo + rng.int(4, 15);
    const left = rng.pick<Op>(['≤', '<']);
    const right = rng.pick<Op>(['≤', '<']);
    const both = hi - lo + 1;
    const ends = (left === '≤' ? 1 : 0) + (right === '≤' ? 1 : 0);
    const answer = hi - lo - 1 + ends;
    const name = (v: number) => String(v);
    const pool =
      ends === 1
        ? [
            err(name(both), 'Counted both end numbers.', `${left === '<' ? lo : hi} has a strict sign beside it, so it is left out.`, true),
            err(name(hi - lo - 1), 'Left out both end numbers.', `${left === '≤' ? lo : hi} has ≤ beside it, so it is in.`),
            err(name(hi), 'Took the upper end as the count.', `The count starts from ${lo}, not from 1.`),
          ]
        : ends === 2
          ? [
              err(name(hi - lo), 'Subtracted the ends and stopped.', `${hi} − ${lo} counts the gaps between the numbers; both ends are in, so add 1.`, true),
              err(name(hi - lo - 1), 'Left out both end numbers.', 'The sign ≤ keeps an end number in.'),
              err(name(hi), 'Took the upper end as the count.', `The count starts from ${lo}, not from 1.`),
            ]
          : [
              err(name(both), 'Counted both end numbers.', 'The sign < leaves an end number out.', true),
              err(name(hi - lo), 'Subtracted the ends and stopped.', `${hi} − ${lo} leaves one end in; both ends are out here, so take 1 more off.`),
              err(name(hi), 'Took the upper end as the count.', `The count starts just after ${lo}, not from 1.`),
            ];
    const first = left === '≤' ? lo : lo + 1;
    const last = right === '≤' ? hi : hi - 1;
    return textMcq(rng, {
      prompt: rich(`How many whole numbers x satisfy ${lo} ${left} x ${right} ${hi}?`),
      conventions: ['Whole numbers are 0, 1, 2, 3 and so on.'],
      hints: ['Write down the first and the last whole number allowed.', 'Count = last − first + 1.'],
      working: [
        { title: 'First and last', text: `First ${first}, last ${last}` },
        { title: 'Count', text: `${last} − ${first} + 1 = ${answer}` },
      ],
      explanation: `The whole numbers run from ${first} to ${last}, which is ${answer} numbers.`,
      correct: name(answer),
      errors: pool,
    });
  }),
  verify(q) {
    const m = /satisfy (\d+) (≤|<) x (≤|<) (\d+)\?/.exec(q.prompt.text);
    if (!m) return false;
    const [lo, hi] = [Number(m[1]), Number(m[4])];
    let n = 0;
    for (let x = 0; x <= hi + 2; x++) if (compare(lo, m[2] as Op, x) && compare(x, m[3] as Op, hi)) n += 1;
    return answerText(q) === String(n);
  },
};

// ---------------------------------------------------------------- c1: the common solution space of two limits

export const commonOfTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('common-of-two-limits', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const lo = rng.int(-4, 6);
    const hi = lo + rng.int(2, 8);
    const [a1, b1] = [rng.int(2, 5), nonZero(rng, -9, 9)];
    const [a2, b2] = [rng.int(2, 5), nonZero(rng, -9, 9)];
    const [upLo, upHi] = rng.pick<[Op, Op]>([['>', '≤'], ['≥', '<']]);
    const side = (a: number, b: number) => `${lhs(a, 0)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
    const lower = `${side(a1, b1)} ${upLo} ${sgn(a1 * lo + b1)}`;
    const upper = `${side(a2, b2)} ${upHi} ${sgn(a2 * hi + b2)}`;
    const startLo = upLo === '>' ? '<' : '≤';
    const [one, two] = rng.bool() ? [lower, upper] : [upper, lower];
    return textMcq(rng, {
      prompt: rich(`Which of these is the common solution space of ${one} and ${two}?`),
      conventions: [REAL],
      hints: ['Solve each inequality on its own.', 'A common solution must satisfy both, so keep only the overlap.'],
      working: [
        { title: 'First limit', text: `${lower} gives x ${upLo} ${sgn(lo)}` },
        { title: 'Second limit', text: `${upper} gives x ${upHi} ${sgn(hi)}` },
        { title: 'Overlap', text: `${sgn(lo)} ${startLo} x ${upHi} ${sgn(hi)}` },
      ],
      explanation: `x must satisfy x ${upLo} ${sgn(lo)} and x ${upHi} ${sgn(hi)} together, which leaves ${sgn(lo)} ${startLo} x ${upHi} ${sgn(hi)}.`,
      correct: `${sgn(lo)} ${startLo} x ${upHi} ${sgn(hi)}`,
      errors: [
        err(`${sgn(lo)} ${upHi} x ${startLo} ${sgn(hi)}`, 'Swapped which end is kept in and which is left out.', `x ${upLo} ${sgn(lo)} decides the lower end, and x ${upHi} ${sgn(hi)} the upper end.`, true),
        err(`x ${upLo} ${sgn(lo)}`, 'Kept only the lower limit.', `x must also satisfy x ${upHi} ${sgn(hi)}.`),
        err(`x ${upHi} ${sgn(hi)}`, 'Kept only the upper limit.', `x must also satisfy x ${upLo} ${sgn(lo)}.`),
        err(`x ${upHi === '<' ? '<' : '≤'} ${sgn(lo)} or x ${upLo === '>' ? '>' : '≥'} ${sgn(hi)}`, 'Took the numbers outside the two end points.', 'The two limits overlap between the end points.'),
      ],
    });
  }),
  verify(q) {
    const parts = [...q.prompt.text.matchAll(/(\d)x ([+−]) (\d+) (≤|<|≥|>) (−?\d+)/g)];
    const shown = /^(−?\d+) (≤|<) x (≤|<) (−?\d+)$/.exec(answerText(q));
    if (parts.length !== 2 || !shown) return false;
    for (let t = -160; t <= 160; t++) {
      const x = t / 8;
      const given = parts.every((m) => compare(Number(m[1]) * x + (m[2] === '−' ? -1 : 1) * Number(m[3]), m[4] as Op, signed(m[5])));
      const answer = compare(signed(shown[1]), shown[2] as Op, x) && compare(x, shown[3] as Op, signed(shown[4]));
      if (given !== answer) return false;
    }
    return true;
  },
};

// ---------------------------------------------------------------- c2: solve in two steps

export const solveTwoStepTemplate: Template<McqQuestion> = {
  ...mcqMeta('solve-two-step', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 7);
    const b = nonZero(rng, -12, 12);
    const k = nonZero(rng, -6, 12);
    const op = rng.pick(ALL_OPS);
    const c = a * k + b;
    const stem = `${lhs(a, 0)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} ${op} ${sgn(c)}`;
    return textMcq(rng, {
      prompt: rich(rng.pick([`Solve ${stem}.`, `Which of these gives the solution space of ${stem}?`])),
      conventions: [REAL],
      hints: [`Take ${sgn(b)} to the other side, changing its sign.`, 'Dividing both sides by a positive number leaves the inequality sign as it is.'],
      working: [
        { title: 'Move the constant', text: `${lhs(a, 0)} ${op} ${sgn(c)} ${b < 0 ? '+' : '−'} ${Math.abs(b)} = ${sgn(c - b)}` },
        { title: `Divide by ${a}`, text: `x ${op} ${sgn(k)}; ${a} is positive, so the sign stays.` },
      ],
      explanation: `Moving the constant gives ${lhs(a, 0)} ${op} ${sgn(c - b)}, and dividing by the positive number ${a} gives x ${op} ${sgn(k)}.`,
      correct: `x ${op} ${sgn(k)}`,
      errors: [
        err(`x ${opposite(op)} ${sgn(k)}`, 'Turned the sign round without a negative divisor.', `The sign turns only when both sides are multiplied or divided by a negative number, and ${a} is positive.`, true),
        err(`x ${op} ${frac(c + b, a)}`, 'Moved the constant without changing its sign.', `Taken across, ${sgn(b)} becomes ${sgn(-b)}.`),
        err(`x ${op} ${frac(c - a * b, a)}`, 'Divided the right-hand figure by the coefficient first and took the constant off afterwards.', `Move the constant first, then divide the whole of ${sgn(c - b)} by ${a}.`),
        err(`x ${otherEnd(op)} ${sgn(k)}`, 'Changed the strictness of the sign.', `Moving terms and dividing by a positive number leaves ${op} as ${op}.`),
      ],
    });
  }),
  verify(q) {
    const m = /(\d)x ([+−]) (\d+) (≤|<|≥|>) (−?\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const a = Number(m[1]);
    const b = (m[2] === '−' ? -1 : 1) * Number(m[3]);
    return sameSolutions(answerText(q), (x) => compare(a * x + b, m[4] as Op, signed(m[5])));
  },
};

// ---------------------------------------------------------------- c2: dividing by a negative number

export const divideByNegativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('divide-by-negative', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const k = nonZero(rng, -9, 9);
    const op = rng.pick(ALL_OPS);
    const c = -a * k;
    const stem = `−${a}x ${op} ${sgn(c)}`;
    const turned = opposite(op);
    const trial = k + (isUpper(turned) ? -1 : 1);
    return textMcq(rng, {
      prompt: rich(rng.pick([`Solve ${stem}.`, `Find the solution space of ${stem}.`])),
      conventions: [REAL],
      hints: [`Divide both sides by −${a}.`, 'Dividing both sides by a negative number turns the inequality sign round.'],
      working: [{ title: `Divide by −${a}`, text: `The sign turns: x ${turned} ${sgn(c)} ÷ (−${a}) = ${sgn(k)}` }],
      explanation: `Dividing by a negative number turns the sign, so x ${turned} ${sgn(k)}. Try x = ${sgn(trial)}: −${a} × (${sgn(trial)}) = ${sgn(-a * trial)}, and ${sgn(-a * trial)} ${op} ${sgn(c)} holds.`,
      correct: `x ${turned} ${sgn(k)}`,
      errors: [
        err(`x ${op} ${sgn(k)}`, 'Kept the sign when dividing by a negative number.', 'Multiplying or dividing both sides by a negative number turns the sign round.', true),
        err(`x ${turned} ${sgn(-k)}`, 'Dropped a minus sign when working out the figure.', `${sgn(c)} ÷ (−${a}) = ${sgn(k)}.`),
        err(`x ${op} ${sgn(-k)}`, 'Ignored the minus sign altogether, in the figure and in the sign.', `Divide by −${a}, not ${a}, and turn the sign.`),
      ],
    });
  }),
  verify(q) {
    const m = /−(\d)x (≤|<|≥|>) (−?\d+)/.exec(q.prompt.text);
    if (!m) return false;
    const a = Number(m[1]);
    return sameSolutions(answerText(q), (x) => compare(-a * x, m[2] as Op, signed(m[3])));
  },
};

// ---------------------------------------------------------------- c2: a double inequality

export const doubleInequalityTemplate: Template<McqQuestion> = {
  ...mcqMeta('double-inequality', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 5);
    const b = nonZero(rng, -9, 9);
    const k1 = rng.int(-6, 4);
    const k2 = k1 + rng.int(2, 8);
    const [left, right] = rng.pick<[Op, Op]>([['≤', '<'], ['<', '≤']]);
    const lo = a * k1 + b;
    const hi = a * k2 + b;
    const mid = `${lhs(a, 0)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`;
    const show = (l: string, r: string, p: Op = left, s: Op = right) => `${l} ${p} x ${s} ${r}`;
    return textMcq(rng, {
      prompt: rich(`Solve ${sgn(lo)} ${left} ${mid} ${right} ${sgn(hi)}.`),
      conventions: [REAL],
      hints: ['Whatever you do to the middle, do to all three parts.', `Take ${sgn(b)} from all three parts, then divide all three by ${a}.`],
      working: [
        { title: 'All three parts', text: `${sgn(lo - b)} ${left} ${lhs(a, 0)} ${right} ${sgn(hi - b)}` },
        { title: `Divide by ${a}`, text: show(sgn(k1), sgn(k2)) },
      ],
      explanation: `Treating all three parts alike gives ${show(sgn(k1), sgn(k2))}. The signs stay in their places, because ${a} is positive.`,
      correct: show(sgn(k1), sgn(k2)),
      errors: [
        err(show(sgn(k1), sgn(k2), right, left), 'Swapped the two signs over.', `${sgn(k1)} keeps the sign at the left end, ${left}, and ${sgn(k2)} keeps ${right}.`, true),
        err(show(frac(lo, a), frac(hi, a)), 'Changed the middle only, leaving the outer figures without the constant taken off.', 'The constant must be taken from all three parts before dividing.'),
        err(show(frac(lo + b, a), frac(hi + b, a)), 'Added the constant to the outer parts instead of taking it away.', `Removing ${sgn(b)} from the middle changes the outer parts by ${sgn(-b)}.`),
      ],
    });
  }),
  verify(q) {
    const m = /Solve (−?\d+) (≤|<) (\d)x ([+−]) (\d+) (≤|<) (−?\d+)\./.exec(q.prompt.text);
    const shown = /^(−?\d+) (≤|<) x (≤|<) (−?\d+)$/.exec(answerText(q));
    if (!m || !shown) return false;
    const a = Number(m[3]);
    const b = (m[4] === '−' ? -1 : 1) * Number(m[5]);
    for (let t = -240; t <= 240; t++) {
      const x = t / 4;
      const given = compare(signed(m[1]), m[2] as Op, a * x + b) && compare(a * x + b, m[6] as Op, signed(m[7]));
      const answer = compare(signed(shown[1]), shown[2] as Op, x) && compare(x, shown[3] as Op, signed(shown[4]));
      if (given !== answer) return false;
    }
    return true;
  },
};

// ---------------------------------------------------------------- c2: x on both sides

export const xOnBothSidesTemplate: Template<McqQuestion> = {
  ...mcqMeta('x-on-both-sides', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const c = rng.int(2, 9);
    if (a === c) return null;
    const k = nonZero(rng, -5, 9);
    const b = nonZero(rng, -15, 15);
    const d = (a - c) * k + b;
    if (d === 0 || (a > c && rng.bool(0.5))) return null; // more of the seeds need the sign turned
    const op = rng.pick(ALL_OPS);
    const side = (p: number, q: number) => `${lhs(p, 0)} ${q < 0 ? '−' : '+'} ${Math.abs(q)}`;
    const collected = a - c;
    const right = collected > 0 ? op : opposite(op);
    return textMcq(rng, {
      prompt: rich(`Solve ${side(a, b)} ${op} ${side(c, d)}.`),
      conventions: [REAL],
      hints: ['Collect the x terms on the left and the numbers on the right, changing sign as each crosses.', 'If the x coefficient on the left ends up negative, dividing by it turns the sign round.'],
      working: [
        { title: 'Collect', text: `${lhs(collected, 0)} ${op} ${sgn(d - b)}` },
        { title: `Divide by ${sgn(collected)}`, text: `x ${right} ${sgn(k)}${collected < 0 ? '; the divisor is negative, so the sign turns' : ''}` },
      ],
      explanation: `Collecting terms gives ${lhs(collected, 0)} ${op} ${sgn(d - b)}, so x ${right} ${sgn(k)}.`,
      correct: `x ${right} ${sgn(k)}`,
      errors: [
        err(
          `x ${opposite(right)} ${sgn(k)}`,
          collected < 0 ? 'Kept the sign when dividing by a negative number.' : 'Turned the sign round without a negative divisor.',
          collected < 0 ? `The divisor ${sgn(collected)} is negative, so the sign turns.` : `The divisor ${collected} is positive, so the sign stays.`,
          true,
        ),
        err(`x ${op} ${frac(d - b, a + c)}`, 'Added the x coefficients instead of taking them from each other.', `${lhs(c, 0)} changes sign as it crosses, which leaves ${lhs(collected, 0)}.`),
        err(`x ${right} ${frac(d + b, collected)}`, 'Added the two constants instead of taking them from each other.', `The constant on the left changes sign as it crosses, which leaves ${sgn(d - b)}.`),
        err(`x ${otherEnd(right)} ${sgn(k)}`, 'Changed the strictness of the sign.', 'Turning a sign keeps it strict or not strict, as it was.'),
      ],
    });
  }, 40),
  verify(q) {
    const m = /Solve (\d)x ([+−]) (\d+) (≤|<|≥|>) (\d)x ([+−]) (\d+)\./.exec(q.prompt.text);
    if (!m) return false;
    const [a, c] = [Number(m[1]), Number(m[5])];
    const b = (m[2] === '−' ? -1 : 1) * Number(m[3]);
    const d = (m[6] === '−' ? -1 : 1) * Number(m[7]);
    return sameSolutions(answerText(q), (x) => compare(a * x + b, m[4] as Op, c * x + d));
  },
};
