/**
 * Q15 number series templates: difference series (c1), ratio and mixed-operation series (c2),
 * square and cube series (c3) and alternating series (c4). Every question is kept only when the
 * common series rules give one answer among its options (`oneAnswer` in Q15.shared). Each verify
 * reads the series back from the printed prompt, rebuilds the rule from the terms by a route of
 * its own (differences, ratios, square roots, sub-series), and then checks again that no wrong
 * option fits any common rule.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ONE_RULE,
  PRIMES,
  SERIES_RULES,
  answerText,
  diffs,
  err,
  fitsAnyRule,
  filled,
  mcqMeta,
  numberMcq,
  oneAnswer,
  seriesIn,
  seriesText,
  split,
  withRetries,
  wrongTexts,
  type McqBody,
  type Seq,
} from './Q15.shared';

// ---------------------------------------------------------------- shared shape

const NEXT_LEADS = ['Which number comes next in this series', 'Find the next term of this series', 'What is the next number in this series'];
const GAP_LEADS = [
  'Which number should replace the question mark in this series',
  'Find the missing term of this series',
  'What number goes in place of the question mark in this series',
];

const minus = (n: number) => (n < 0 ? `− ${-n}` : `+ ${n}`);
const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);
const list = (xs: readonly number[]) => xs.map(signed).join(', ');

function seriesBody(
  rng: Rng,
  p: {
    terms: (number | null)[];
    answer: number;
    errors: Parameters<typeof numberMcq>[1]['errors'];
    hints: string[];
    working: McqQuestion['working'];
    explanation: string;
  },
): McqBody | null {
  const lead = rng.pick(p.terms.at(-1) === null ? NEXT_LEADS : GAP_LEADS);
  return numberMcq(rng, {
    prompt: rich(`${lead}: ${seriesText(p.terms)}`),
    conventions: [ONE_RULE],
    hints: p.hints,
    working: p.working,
    explanation: p.explanation,
    answer: p.answer,
    errors: p.errors,
    accept: (wrong) => oneAnswer(p.terms, p.answer, wrong),
  });
}

/** The printed series, the answer and the wrong options of a series question. */
function read(q: McqQuestion) {
  const terms = seriesIn(q.prompt.text);
  return { terms, answer: Number(answerText(q)), others: wrongTexts(q).map(Number) };
}

/** The terms before the question mark, when the question mark is last. */
function givenOf(terms: readonly (number | null)[]): number[] | null {
  if (terms.at(-1) !== null || terms.slice(0, -1).some((t) => t === null || !Number.isFinite(t))) return null;
  return terms.slice(0, -1) as number[];
}

const constant = (xs: Seq) => xs.length > 0 && xs.every((x) => x === xs[0]);

// ---------------------------------------------------------------- c1 easy: constant difference

export const apNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-next', 'c1', 'easy'),
  generate: withRetries((rng) => {
    const up = rng.bool(0.7);
    const d = rng.int(2, 15);
    const step = up ? d : -d;
    const a = up ? rng.int(2, 60) : rng.int(6 * d + 3, 6 * d + 80);
    const given = Array.from({ length: 5 }, (_, i) => a + i * step);
    const last = given[4] ?? 0;
    const answer = last + step;
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(last + 2 * step, 'Counted one place too far: added the difference twice.', `The next term is one step on from ${last}, so the difference ${signed(step)} is applied once.`, true),
        err(
          last - step,
          up ? 'Subtracted the common difference instead of adding it.' : 'Added the difference although the series is falling.',
          `Each term is ${up ? `${d} more` : `${d} less`} than the one before, so the next is ${last} ${minus(step)}.`,
        ),
        err(last + a, 'Added the first term to the last term instead of the common difference.', `The step between neighbours is ${signed(step)}; the first term, ${a}, is not the step.`),
        err(last + 4 * step, 'Used the gap from the first term to the last as the step.', `${a} to ${last} spans four steps; one step is ${signed(step)}.`),
      ],
      hints: ['Subtract each term from the one after it.', 'If the differences are all the same, add that difference once more.'],
      working: [
        { title: 'Differences', text: `${list(diffs(given))}: the same every time` },
        { title: 'Next term', text: `${last} ${minus(step)} = ${answer}` },
      ],
      explanation: `The series has a constant difference of ${signed(step)}, so the next term is ${last} ${minus(step)} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const d = diffs(given);
    return constant(d) && answer === (given.at(-1) ?? NaN) + (d[0] ?? NaN) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c1 easy: differences rising by a fixed step

export const risingDifferenceNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('rising-difference-next', 'c1', 'easy', 2),
  generate: withRetries((rng) => {
    const a = rng.int(1, 30);
    const d0 = rng.int(1, 6);
    const s = rng.pick([1, 2, 3]);
    if ((a === 2 && d0 === 3 && s === 1) || (a === 6 && d0 === 6 && s === 3)) return null; // widely printed series, term for term
    const given = [a];
    for (let i = 0; i < 5; i++) given.push((given[i] ?? 0) + d0 + i * s);
    const last = given[5] ?? 0;
    const lastDiff = d0 + 4 * s;
    const nextDiff = lastDiff + s;
    const answer = last + nextDiff;
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(last + lastDiff, 'Added the last difference again, as if the differences stayed the same.', `The differences grow by ${s} each time, so the next difference is ${lastDiff} + ${s} = ${nextDiff}.`, true),
        err(last + nextDiff + s, 'Skipped a difference: used the one after the next.', `After ${lastDiff} the next difference is ${nextDiff}, not ${nextDiff + s}.`),
        err((given[4] ?? 0) + nextDiff, 'Added the next difference to the term before the last.', `The next difference is added to the last term, ${last}.`),
        err(last + nextDiff + 1, 'Let the difference grow by one more than the pattern shows.', `The differences go up by ${s}, so the next is ${nextDiff}.`),
      ],
      hints: ['Write down the differences between neighbouring terms.', 'See how the differences themselves change.'],
      working: [
        { title: 'Differences', text: `${diffs(given).join(', ')}: each ${s} more than the one before` },
        { title: 'Next difference', text: `${lastDiff} + ${s} = ${nextDiff}` },
        { title: 'Next term', text: `${last} + ${nextDiff} = ${answer}` },
      ],
      explanation: `The differences ${diffs(given).join(', ')} rise by ${s} each time, so the next difference is ${nextDiff} and the next term is ${last} + ${nextDiff} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const d = diffs(given);
    const dd = diffs(d);
    if (!constant(dd) || (dd[0] ?? 0) <= 0) return false;
    return answer === (given.at(-1) ?? NaN) + (d.at(-1) ?? NaN) + (dd[0] ?? NaN) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c2 easy: constant ratio

export const ratioNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('ratio-next', 'c2', 'easy'),
  generate: withRetries((rng) => {
    const r = rng.pick([2, 3, 4, 5]);
    const a = rng.int(1, 9);
    const up = rng.bool(0.65);
    const powers = up ? [0, 1, 2, 3, 4] : [6, 5, 4, 3, 2];
    const given = powers.map((k) => a * r ** k);
    const last = given[4] ?? 0;
    const prev = given[3] ?? 0;
    const answer = up ? last * r : last / r;
    if (answer > 20000 || (given[0] ?? 0) > 20000) return null;
    const errors = up
      ? [
          err(last + (last - prev), 'Treated it as a difference series and added the last difference again.', `Each term is ${r} times the one before; the differences are not equal.`, true),
          err(last * r * r, 'Counted one place too far: multiplied by the ratio twice.', `The next term is one step on: ${last} × ${r}.`),
          err(last + r, 'Added the ratio instead of multiplying by it.', `Each term is the one before multiplied by ${r}.`),
          err(last * (r + 1), 'Multiplied by one more than the ratio.', `${prev} × ${r} = ${last}, so the ratio is ${r}.`),
        ]
      : [
          err(last - r, 'Subtracted the ratio instead of dividing by it.', `Each term is the one before divided by ${r}.`, true),
          err(last / (r * r), 'Counted one place too far: divided by the ratio twice.', `The next term is one step on: ${last} ÷ ${r}.`),
          err(last * r, 'Multiplied by the ratio although the series is falling.', `${prev} ÷ ${r} = ${last}, so each step divides by ${r}.`),
          err(last / 2 === answer ? NaN : last / 2, 'Halved the last term without finding the ratio.', `The ratio is ${prev} ÷ ${last} = ${r}.`),
        ];
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors,
      hints: ['Divide each term by the one before it.', 'If the result is the same each time, apply it once more.'],
      working: up
        ? [
            { title: 'Ratio', text: `${given[1]} ÷ ${given[0]} = ${r}, and the same for every pair` },
            { title: 'Next term', text: `${last} × ${r} = ${answer}` },
          ]
        : [
            { title: 'Ratio', text: `${given[0]} ÷ ${given[1]} = ${r}, and the same for every pair` },
            { title: 'Next term', text: `${last} ÷ ${r} = ${answer}` },
          ],
      explanation: up
        ? `Each term is ${r} times the one before, so the next term is ${last} × ${r} = ${answer}.`
        : `Each term is the one before divided by ${r}, so the next term is ${last} ÷ ${r} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const r = given.slice(1).map((x, i) => x / (given[i] ?? NaN));
    if (!constant(r)) return false;
    return answer === (given.at(-1) ?? NaN) * (r[0] ?? NaN) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c3 easy: squares plus a constant

export const squareSeriesNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('square-series-next', 'c3', 'easy'),
  generate: withRetries((rng) => {
    const n0 = rng.int(1, 9);
    const c = rng.pick([-1, 0, 0, 1, 2, 3]);
    if (n0 ** 2 + c <= 0) return null;
    const given = Array.from({ length: 5 }, (_, i) => (n0 + i) ** 2 + c);
    const n = n0 + 5;
    const answer = n ** 2 + c;
    const last = given[4] ?? 0;
    const lastDiff = last - (given[3] ?? 0);
    const rule = c === 0 ? 'n²' : `n² ${minus(c)}`;
    const sq = (k: number) => (c === 0 ? `${k}²` : `${k}² ${minus(c)}`);
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(last + lastDiff, 'Added the last difference again, as if the differences stayed the same.', `The differences grow by 2 each time (they come from consecutive squares), so the next difference is ${lastDiff + 2}.`, true),
        err((n + 1) ** 2 + c, 'Counted one place too far: used the square of the number after the next.', `The terms use ${n0}, ${n0 + 1}, ... ${n0 + 4}, so the next uses ${n}.`),
        err(c === 0 ? NaN : n ** 2, `Squared ${n} but left out the ${minus(c)}.`, `Every term is a square ${minus(c)}, so the next is ${n}² ${minus(c)}.`),
        err(last + lastDiff + 1, 'Let the difference grow by 1 instead of 2.', `The differences between consecutive squares grow by 2: ${lastDiff} then ${lastDiff + 2}.`),
      ],
      hints: ['Compare each term with the nearest perfect square.', `Try ${n0}², ${n0 + 1}², ${n0 + 2}², ...`],
      working: [
        { title: 'Pattern', text: given.map((_, i) => sq(n0 + i)).join(', ') },
        { title: 'Next term', text: `${sq(n)} = ${answer}` },
      ],
      explanation: `The terms are ${rule} for n = ${n0} to ${n0 + 4}, so the next term is ${sq(n)} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const all = [...given, answer];
    // The first difference of (n0 + i)² + c is 2 n0 + 1.
    const n0 = ((all[1] ?? 0) - (all[0] ?? 0) - 1) / 2;
    if (!Number.isInteger(n0) || n0 < 1) return false;
    const c = (all[0] ?? 0) - n0 ** 2;
    return all.every((x, i) => x === (n0 + i) ** 2 + c) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c4 easy: two interleaved difference series

export const alternatingNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('alternating-next', 'c4', 'easy', 2),
  generate: withRetries((rng) => {
    const a = rng.int(1, 20);
    const d = rng.int(2, 9);
    const e = rng.pick([-1, 1]) * rng.int(2, 9);
    const b = e < 0 ? rng.int(6 * -e + 5, 6 * -e + 60) : rng.int(1, 40);
    const length = rng.pick([6, 7]);
    const given = Array.from({ length }, (_, i) => (i % 2 === 0 ? a + (i / 2) * d : b + ((i - 1) / 2) * e));
    const k = Math.floor(length / 2);
    const mine = length % 2 === 0 ? { first: a, step: d } : { first: b, step: e };
    const other = length % 2 === 0 ? { first: b, step: e } : { first: a, step: d };
    const kOther = length % 2 === 0 ? k : k + 1;
    const answer = mine.first + k * mine.step;
    const sameSub = given.filter((_, i) => i % 2 === length % 2);
    const lastSame = sameSub.at(-1) ?? 0;
    // A sub-series such as 4, 8, 12 also reads as 'add the two before' (next 20), and 3, 5, 7 as the
    // primes (next 11): either would give the sub-series a second next term, so such seeds are left out.
    const p0 = PRIMES.indexOf(sameSub[0] ?? -1);
    if (mine.first === mine.step || (p0 >= 0 && sameSub.every((x, i) => PRIMES[p0 + i] === x))) return null;
    const last = given.at(-1) ?? 0;
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(other.first + kOther * other.step, 'Continued the wrong sub-series.', `The next term is in place ${length + 1}, which belongs to the series ${sameSub.join(', ')}.`, true),
        err(answer + mine.step, 'Counted one place too far in the sub-series.', `The next term of ${sameSub.join(', ')} is ${lastSame} ${minus(mine.step)} = ${answer}.`),
        err(last + (last - (given.at(-2) ?? 0)), 'Treated it as one series and added the last difference again.', 'The terms alternate between two series, so neighbouring terms do not share one rule.'),
      ],
      hints: ['Look at the terms in odd places and in even places separately.', 'Decide which of the two series the next term belongs to.'],
      working: [
        { title: 'Odd places', text: `${split(given)[0].join(', ')}: ${signed(d)} each time` },
        { title: 'Even places', text: `${split(given)[1].join(', ')}: ${signed(e)} each time` },
        { title: 'Next term', text: `Place ${length + 1} is ${length % 2 === 0 ? 'odd' : 'even'}: ${lastSame} ${minus(mine.step)} = ${answer}` },
      ],
      explanation: `Two series alternate: ${split(given)[0].join(', ')} (${signed(d)}) and ${split(given)[1].join(', ')} (${signed(e)}). The next term continues the first of these when its place is odd, here ${lastSame} ${minus(mine.step)} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const sub = split(given)[given.length % 2] ?? [];
    const d = diffs(sub);
    return constant(d) && answer === (sub.at(-1) ?? NaN) + (d[0] ?? NaN) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c1 medium: missing term, differences rising by a fixed step

export const secondDifferenceMissingTemplate: Template<McqQuestion> = {
  ...mcqMeta('second-difference-missing', 'c1', 'medium', 2),
  generate: withRetries((rng) => {
    const a = rng.int(2, 40);
    const d0 = rng.int(1, 8);
    const s = rng.int(2, 5);
    if ((a === 6 && d0 === 5 && s === 5) || (a === 10 && d0 === 8 && s === 2)) return null; // widely printed series, term for term
    const full = [a];
    for (let i = 0; i < 6; i++) full.push((full[i] ?? 0) + d0 + i * s);
    const gap = rng.int(2, 4);
    const answer = full[gap] ?? 0;
    const terms: (number | null)[] = full.map((x, i) => (i === gap ? null : x));
    const before = full[gap - 1] ?? 0;
    const after = full[gap + 1] ?? 0;
    const dBefore = d0 + (gap - 2) * s;
    const dHere = d0 + (gap - 1) * s;
    const mean = (before + after) / 2;
    return seriesBody(rng, {
      terms,
      answer,
      errors: [
        err(before + dBefore, 'Added the difference before the gap again, as if the differences stayed the same.', `The differences grow by ${s}, so after ${dBefore} comes ${dHere}.`, true),
        err(before + dHere + s, 'Used the difference after the gap for the step into the gap.', `Into the gap the difference is ${dHere}; ${dHere + s} is the step out of it.`),
        err(mean, 'Took the average of the two neighbours.', 'The average fits only when the differences are equal; here they grow.'),
        err(after - (dHere + 2 * s), 'Worked back from the term after the gap with the wrong difference.', `From the gap to ${after} the difference is ${dHere + s}.`),
      ],
      hints: ['Find the differences you can, on each side of the gap.', `The differences grow by the same amount each time.`],
      working: [
        { title: 'Differences known', text: `They rise by ${s}: ${d0}, ${d0 + s}, ${d0 + 2 * s}, ...` },
        { title: 'Into the gap', text: `${before} + ${dHere} = ${answer}` },
        { title: 'Check', text: `${answer} + ${dHere + s} = ${after}` },
      ],
      explanation: `The differences ${diffs(full).join(', ')} rise by ${s}. The step into the gap is ${dHere}, so the missing term is ${before} + ${dHere} = ${answer}, and ${answer} + ${dHere + s} = ${after} confirms it.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const all = filled(terms, answer);
    const dd = diffs(diffs(all));
    return terms.filter((t) => t === null).length === 1 && constant(dd) && (dd[0] ?? 0) > 0 && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c1 medium: differences that are squares or primes

export const specialDifferenceNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('special-difference-next', 'c1', 'medium'),
  generate: withRetries((rng) => {
    const kind = rng.pick(['squares', 'primes'] as const);
    const a = rng.int(1, 40);
    const start = kind === 'squares' ? rng.int(1, 4) : rng.int(0, 3);
    const diff = (i: number) => (kind === 'squares' ? (start + i) ** 2 : (PRIMES[start + i] ?? NaN));
    const given = [a];
    for (let i = 0; i < 5; i++) given.push((given[i] ?? 0) + diff(i));
    const last = given[5] ?? 0;
    const lastDiff = diff(4);
    const nextDiff = diff(5);
    const answer = last + nextDiff;
    const name = kind === 'squares' ? 'consecutive squares' : 'consecutive prime numbers';
    const ds = diffs(given);
    const linear = 2 * lastDiff - diff(3);
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(last + linear, 'Took the differences to rise by a fixed amount.', `The differences ${ds.join(', ')} are ${name}, so the next is ${nextDiff}.`, true),
        err(last + diff(6), `Skipped one: used the ${kind === 'squares' ? 'square' : 'prime'} after the next.`, `After ${lastDiff} the next ${kind === 'squares' ? 'square' : 'prime'} is ${nextDiff}.`),
        err(last + lastDiff, 'Added the last difference again.', `The differences change each time: they are ${name}.`),
        err((given[4] ?? 0) + nextDiff, 'Added the next difference to the term before the last.', `The next difference is added to the last term, ${last}.`),
      ],
      hints: ['Write down the differences between neighbouring terms.', 'Ask what kind of numbers the differences are.'],
      working: [
        { title: 'Differences', text: `${ds.join(', ')}: ${name}` },
        { title: 'Next difference', text: `${nextDiff}` },
        { title: 'Next term', text: `${last} + ${nextDiff} = ${answer}` },
      ],
      explanation: `The differences are ${name} (${ds.join(', ')}), so the next difference is ${nextDiff} and the next term is ${last} + ${nextDiff} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const d = diffs([...given, answer]);
    const roots = d.map((x) => Math.sqrt(x));
    const squares = roots.every((r, i) => Number.isInteger(r) && (i === 0 || r === (roots[i - 1] ?? NaN) + 1));
    const at = PRIMES.indexOf(d[0] ?? -1);
    const primes = at >= 0 && d.every((x, i) => x === PRIMES[at + i]);
    return (squares || primes) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c2 medium: multiply, then add or subtract

export const multiplyAddNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('multiply-add-next', 'c2', 'medium', 2),
  generate: withRetries((rng) => {
    const m = rng.pick([2, 3]);
    const b = rng.pick([-3, -2, -1, 1, 2, 3, 4, 5]);
    const s0 = rng.int(2, 9);
    if (s0 === 3 && m === 2 && b === 1) return null; // a widely printed series, term for term
    const given = [s0];
    for (let i = 0; i < 4; i++) given.push(m * (given[i] ?? 0) + b);
    const last = given[4] ?? 0;
    const prev = given[3] ?? 0;
    const answer = m * last + b;
    if (answer > 20000 || given.some((x) => x <= 0)) return null;
    const rule = `× ${m} ${minus(b)}`;
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(m * last, `Multiplied by ${m} but left out the ${minus(b)}.`, `Each term is the one before ${rule}.`, true),
        err(m * (last + b), `Did the two steps in the wrong order: ${minus(b)} first, then × ${m}.`, `${prev} × ${m} ${minus(b)} = ${last}, so the multiplying comes first.`),
        err(last + (last - prev), 'Treated it as a difference series and added the last difference again.', 'The differences are not equal; they grow as the terms are multiplied.'),
        err(m * last - b, `Used ${minus(-b)} instead of ${minus(b)}.`, `${prev} × ${m} = ${m * prev}, and ${last} − ${m * prev} = ${b < 0 ? `−${-b}` : b}.`),
      ],
      hints: ['Compare each term with double or triple the one before.', 'See what is left over each time.'],
      working: [
        { title: 'Rule', text: `${given[0]} × ${m} ${minus(b)} = ${given[1]}; ${given[1]} × ${m} ${minus(b)} = ${given[2]}; and so on` },
        { title: 'Next term', text: `${last} × ${m} ${minus(b)} = ${answer}` },
      ],
      explanation: `Each term is the one before ${rule}, so the next term is ${last} × ${m} ${minus(b)} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const all = [...given, answer];
    const ok = [2, 3].some((m) => {
      const b = (all[1] ?? NaN) - m * (all[0] ?? NaN);
      return all.every((x, i) => i === 0 || x === m * (all[i - 1] ?? NaN) + b);
    });
    return ok && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c2 medium: multipliers 1, 2, 3, ...

export const successiveMultiplierNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('successive-multiplier-next', 'c2', 'medium'),
  generate: withRetries((rng) => {
    const s0 = rng.int(1, 9);
    const m0 = rng.int(1, 3);
    const given = [s0];
    for (let i = 0; i < 4; i++) given.push((given[i] ?? 0) * (m0 + i));
    const last = given[4] ?? 0;
    const m = m0 + 4;
    const answer = last * m;
    if (answer > 50000) return null;
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(last * (m - 1), `Multiplied by ${m - 1} again instead of moving on to ${m}.`, `The multipliers go ${m0}, ${m0 + 1}, ${m0 + 2}, ${m0 + 3}, so the next is ${m}.`, true),
        err(last * (m + 1), `Skipped a multiplier: used ${m + 1}.`, `After × ${m - 1} comes × ${m}.`),
        err(last + m, `Added ${m} instead of multiplying by it.`, 'Each term is the one before multiplied by the next whole number.'),
        err(last + (last - (given[3] ?? 0)), 'Treated it as a difference series and added the last difference again.', 'The differences are not equal; the terms are multiplied by a growing number.'),
      ],
      hints: ['Divide each term by the one before it.', 'Look at how the multipliers change.'],
      working: [
        { title: 'Multipliers', text: `× ${m0}, × ${m0 + 1}, × ${m0 + 2}, × ${m0 + 3}` },
        { title: 'Next term', text: `${last} × ${m} = ${answer}` },
      ],
      explanation: `The terms are multiplied by ${m0}, ${m0 + 1}, ${m0 + 2} and ${m0 + 3} in turn, so the next multiplier is ${m} and the next term is ${last} × ${m} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const all = [...given, answer];
    const r = all.slice(1).map((x, i) => x / (all[i] ?? NaN));
    return r.every((x, i) => Number.isInteger(x) && (i === 0 || x === (r[i - 1] ?? NaN) + 1)) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c3 medium: cubes plus a constant

export const cubeSeriesNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('cube-series-next', 'c3', 'medium'),
  generate: withRetries((rng) => {
    const n0 = rng.int(1, 5);
    const c = rng.pick([-2, -1, 0, 1, 2]);
    if (n0 ** 3 + c <= 0) return null;
    const given = Array.from({ length: 5 }, (_, i) => (n0 + i) ** 3 + c);
    const n = n0 + 5;
    const answer = n ** 3 + c;
    const cube = (k: number) => (c === 0 ? `${k}³` : `${k}³ ${minus(c)}`);
    const d = diffs(given);
    const dd = diffs(d);
    const quadratic = (given[4] ?? 0) + (d.at(-1) ?? 0) + (dd.at(-1) ?? 0);
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(quadratic, 'Took the second differences to stay the same.', `For cubes the second differences grow by 6 (${dd.join(', ')}), so the third differences are what stay the same.`, true),
        err((n + 1) ** 3 + c, 'Counted one place too far: used the cube of the number after the next.', `The terms use ${n0} to ${n0 + 4}, so the next uses ${n}.`),
        err(c === 0 ? n ** 2 : n ** 3, c === 0 ? `Squared ${n} instead of cubing it.` : `Cubed ${n} but left out the ${minus(c)}.`, `Every term is ${c === 0 ? 'a cube' : `a cube ${minus(c)}`}.`),
        err(n ** 2 + c, `Squared ${n} instead of cubing it.`, `The terms are ${given.map((_, i) => cube(n0 + i)).join(', ')}.`),
      ],
      hints: ['Compare each term with the nearest perfect cube.', `Try ${n0}³, ${n0 + 1}³, ${n0 + 2}³, ...`],
      working: [
        { title: 'Pattern', text: given.map((_, i) => cube(n0 + i)).join(', ') },
        { title: 'Next term', text: `${cube(n)} = ${answer}` },
      ],
      explanation: `The terms are ${c === 0 ? 'the cubes' : `cubes ${minus(c)}`} of ${n0} to ${n0 + 4}, so the next term is ${cube(n)} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const all = [...given, answer];
    for (let n0 = 1; n0 <= 12; n0++) {
      const c = (all[0] ?? 0) - n0 ** 3;
      if (Math.abs(c) <= 5 && all.every((x, i) => x === (n0 + i) ** 3 + c)) return oneAnswer(terms, answer, others);
    }
    return false;
  },
};

// ---------------------------------------------------------------- c4 medium: a ratio series and a difference series interleaved

export const alternatingMixedMissingTemplate: Template<McqQuestion> = {
  ...mcqMeta('alternating-mixed-missing', 'c4', 'medium', 2),
  generate: withRetries((rng) => {
    const r = rng.pick([2, 3]);
    const a = rng.int(1, 5);
    const b = rng.int(1, 30);
    const e = rng.int(2, 9);
    const gpFirst = rng.bool();
    // 'Add the two before' also fits the difference sub-series b, b + e, ?, b + 3e when e = 2b (gap
    // 2b + e), and b, b + e, b + 2e, ? when e = b: such seeds would have two answers, so they are left out.
    // 3, 5, 7 also reads as the primes (next 11).
    if (b === e || e === 2 * b || (b === 3 && e === 2)) return null;
    const full = Array.from({ length: 8 }, (_, i) => {
      const k = Math.floor(i / 2);
      const inGp = (i % 2 === 0) === gpFirst;
      return inGp ? a * r ** k : b + k * e;
    });
    const gap = rng.int(3, 7);
    const answer = full[gap] ?? 0;
    const terms: (number | null)[] = full.map((x, i) => (i === gap ? null : x));
    const inGp = (gap % 2 === 0) === gpFirst;
    const before = full[gap - 1] ?? 0;
    const subPrev = full[gap - 2] ?? 0;
    const subPrev2 = full[gap - 4];
    const gpTerms = full.filter((_, i) => (i % 2 === 0) === gpFirst);
    const apTerms = full.filter((_, i) => (i % 2 === 0) !== gpFirst);
    const errors = inGp
      ? [
          err(before + e, 'Applied the other sub-series’ rule to the term just before the gap.', `The gap is in the series ${gpTerms.map((x) => (x === answer ? '?' : x)).join(', ')}, which multiplies by ${r}.`, true),
          err(subPrev + e, `Added ${e} to ${subPrev}: used the rule of the other sub-series.`, `${subPrev} is in the series that multiplies by ${r}.`),
          err(subPrev2 === undefined ? NaN : subPrev + (subPrev - subPrev2), 'Treated the sub-series as a difference series.', `Each term of ${gpTerms.filter((x) => x !== answer).join(', ')} is ${r} times the one before.`),
          err(answer * r, 'Counted one place too far in the sub-series.', `The gap comes straight after ${subPrev} in its sub-series, so it is ${subPrev} × ${r}.`),
        ]
      : [
          err(before * r, 'Applied the other sub-series’ rule to the term just before the gap.', `The gap is in the series ${apTerms.map((x) => (x === answer ? '?' : x)).join(', ')}, which adds ${e}.`, true),
          err(subPrev * r, `Multiplied ${subPrev} by ${r}: used the rule of the other sub-series.`, `${subPrev} is in the series that adds ${e}.`),
          err(answer + e, 'Counted one place too far in the sub-series.', `The gap comes straight after ${subPrev} in its sub-series, so it is ${subPrev} + ${e}.`),
          err(before + e, 'Added the step to the term just before the gap.', `${before} belongs to the other sub-series; the gap is one step after ${subPrev}: ${subPrev} + ${e}.`),
        ];
    return seriesBody(rng, {
      terms,
      answer,
      errors,
      hints: ['Split the series into the terms in odd places and the terms in even places.', 'Find the rule of the sub-series that has the gap.'],
      working: [
        { title: 'One sub-series', text: `${gpTerms.map((x) => (x === answer && inGp ? '?' : x)).join(', ')}: × ${r} each time` },
        { title: 'The other', text: `${apTerms.map((x) => (x === answer && !inGp ? '?' : x)).join(', ')}: + ${e} each time` },
        { title: 'The gap', text: inGp ? `${subPrev} × ${r} = ${answer}` : `${subPrev} + ${e} = ${answer}` },
      ],
      explanation: `Two series alternate: one multiplies by ${r} and the other adds ${e}. The gap is in the ${inGp ? `× ${r}` : `+ ${e}`} series, straight after ${subPrev}, so it is ${answer}.`,
    });
  }, 40),
  verify(q) {
    const { terms, answer, others } = read(q);
    if (terms.filter((t) => t === null).length !== 1) return false;
    const [odd, even] = split(filled(terms, answer));
    const ap = (s: number[]) => constant(diffs(s));
    const gp = (s: number[]) => constant(s.slice(1).map((x, i) => x / (s[i] ?? NaN)));
    const ok = (ap(odd) && gp(even)) || (gp(odd) && ap(even));
    return ok && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c1 complex: the wrong term

/** True when some whole number at place `at` would make the series follow a common rule. */
export function fixable(s: Seq, at: number): boolean {
  const top = 2 * Math.max(...s) + 50;
  for (let v = 0; v <= top; v++) {
    if (v === s[at]) continue;
    const t = s.map((x, i) => (i === at ? v : x));
    if (fitsAnyRule(t)) return true;
  }
  return false;
}

export const wrongTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('wrong-term', 'c1', 'complex'),
  generate: withRetries((rng) => {
    const a = rng.int(2, 30);
    const d0 = rng.int(1, 8);
    const s = rng.int(1, 4);
    const right = [a];
    for (let i = 0; i < 6; i++) right.push((right[i] ?? 0) + d0 + i * s);
    const p = rng.int(2, 4);
    const delta = rng.pick([-3, -2, -1, 1, 2, 3]);
    const shown = right.map((x, i) => (i === p ? x + delta : x));
    const bad = shown[p] ?? 0;
    if (bad <= (shown[p - 1] ?? 0) || bad >= (shown[p + 1] ?? 0)) return null;
    const after = shown[p + 1] ?? 0;
    const before = shown[p - 1] ?? 0;
    const lastT = shown[6] ?? 0;
    if (!fixable(shown, p) || [p - 1, p + 1, 6].some((i) => fixable(shown, i))) return null;
    const lead = rng.pick(['One number in this series is wrong. Which is it', 'Exactly one term of this series does not fit. Which term is it', 'Which number is the wrong one in this series']);
    const ds = diffs(shown);
    return numberMcq(rng, {
      prompt: rich(`${lead}: ${seriesText(shown)}`),
      conventions: ['The series follows one rule, except for one wrong term.'],
      hints: ['Write down the differences, then the differences of the differences.', 'A wrong term upsets the differences on both sides of it.'],
      working: [
        { title: 'Differences', text: ds.join(', ') },
        { title: 'Expected', text: `They should rise by ${s}: ${diffs(right).join(', ')}` },
        { title: 'Correction', text: `${bad} should be ${right[p]}` },
      ],
      explanation: `The differences should rise by ${s} each time: ${diffs(right).join(', ')}. Only ${bad} breaks this; with ${right[p]} in its place every difference fits. The two differences beside ${bad} are both off, which is the mark of a single wrong term.`,
      answer: bad,
      errors: [
        err(after, 'Picked the term after the wrong one.', `A wrong term upsets the differences on both sides of it; putting ${after} right still leaves the differences broken, while correcting ${bad} to ${right[p]} fixes them all.`, true),
        err(before, 'Picked the term before the wrong one.', `The differences up to ${before} rise by ${s} as they should; the first break comes after it.`),
        err(lastT, 'Took the last term to be the wrong one.', `The last difference, ${ds.at(-1)}, already fits the pattern.`),
      ],
    });
  }, 40),
  verify(q) {
    const { terms, answer, others } = read(q);
    if (terms.some((t) => t === null)) return false;
    const s = terms as number[];
    const at = s.indexOf(answer);
    if (at < 0) return false;
    // Fit the rising differences from the terms away from the answer and check every other term.
    const rest = s.map((x, i) => [i, x] as const).filter(([i]) => i !== at);
    const [p0, p1, p2] = rest;
    if (p0 === undefined || p1 === undefined || p2 === undefined) return false;
    const quad = (x: number) =>
      [p0, p1, p2].reduce((sum, [xi, yi], j, pts) => {
        const others3 = pts.filter((_, k) => k !== j);
        return sum + yi * others3.reduce((prod, [xk]) => (prod * (x - xk)) / (xi - xk), 1);
      }, 0);
    const fits = rest.every(([i, y]) => Math.abs(quad(i) - y) < 1e-9);
    const fixed = quad(at);
    return fits && Math.abs(fixed - Math.round(fixed)) < 1e-9 && Math.round(fixed) !== answer && others.every((v) => !fixable(s, s.indexOf(v)));
  },
};

// ---------------------------------------------------------------- c2 complex: multiply and add by turns

export const alternatingOperationsNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('alternating-operations-next', 'c2', 'complex', 2),
  generate: withRetries((rng) => {
    const m = rng.pick([2, 3]);
    const b = rng.int(1, 9);
    const s0 = rng.int(1, 9);
    const multiplyFirst = rng.bool();
    if (s0 === 1 && m === 3 && b === 1 && !multiplyFirst) return null; // a widely printed series, term for term
    const step = (x: number, i: number) => ((i % 2 === 0) === multiplyFirst ? x * m : x + b);
    const given = [s0];
    for (let i = 0; i < 5; i++) given.push(step(given[i] ?? 0, i));
    const last = given[5] ?? 0;
    const nextIsMultiply = (5 % 2 === 0) === multiplyFirst;
    const answer = step(last, 5);
    if (answer > 20000) return null;
    const ops = given.slice(1).map((x, i) => ((i % 2 === 0) === multiplyFirst ? `× ${m}` : `+ ${b}`));
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(nextIsMultiply ? last + b : last * m, 'Repeated the last step instead of switching to the other one.', `The steps take turns: ${ops.join(', ')}, so the next is ${nextIsMultiply ? `× ${m}` : `+ ${b}`}.`, true),
        err(nextIsMultiply ? last * m + b : (last + b) * m, 'Did both steps at once.', 'Each step is one operation; they take turns.'),
        err(nextIsMultiply ? (last + b) * m : NaN, 'Added the last step again before multiplying.', `The last step was + ${b}, so the next step is × ${m} alone.`),
        err(last + (last - (given[4] ?? 0)), 'Treated it as a difference series and added the last difference again.', `The steps alternate between × ${m} and + ${b}.`),
      ],
      hints: ['Look at how you get from each term to the next.', 'The steps may take turns.'],
      working: [
        { title: 'Steps', text: ops.join(', ') },
        { title: 'Next term', text: nextIsMultiply ? `${last} × ${m} = ${answer}` : `${last} + ${b} = ${answer}` },
      ],
      explanation: `The steps take turns between × ${m} and + ${b}. The last step was ${ops.at(-1)}, so the next is ${nextIsMultiply ? `× ${m}` : `+ ${b}`}: ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const all = [...given, answer];
    const rule = SERIES_RULES.find((r) => r.name === 'multiply and add by turns');
    // The steps at even and at odd places: one set all multiplications by one number, the other all additions of one number.
    const steps = all.slice(1).map((x, i) => [x, all[i] ?? NaN] as const);
    const ok = [0, 1].some((ph) => {
      const mul = steps.filter((_, i) => i % 2 === ph).map(([x, y]) => x / y);
      const add = steps.filter((_, i) => i % 2 !== ph).map(([x, y]) => x - y);
      return constant(mul) && Number.isInteger(mul[0]) && constant(add);
    });
    return ok && rule !== undefined && rule.fits(all) && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c3 complex: squares and cubes by turns

export const squareCubeAlternateNextTemplate: Template<McqQuestion> = {
  ...mcqMeta('square-cube-alternate-next', 'c3', 'complex'),
  generate: withRetries((rng) => {
    const n0 = rng.int(1, 4);
    const first = rng.pick([2, 3]);
    const length = rng.pick([5, 6, 7]);
    const power = (j: number) => (j % 2 === 0 ? first : 5 - first);
    const given = Array.from({ length }, (_, j) => (n0 + j) ** power(j));
    const n = n0 + length;
    const e = power(length);
    const answer = n ** e;
    const word = (p: number) => (p === 2 ? 'square' : 'cube');
    const show = given.map((_, j) => `${n0 + j}${power(j) === 2 ? '²' : '³'}`).join(', ');
    return seriesBody(rng, {
      terms: [...given, null],
      answer,
      errors: [
        err(n ** (5 - e), `Took the ${word(5 - e)} of ${n} instead of its ${word(e)}.`, `Squares and cubes take turns; the last term was a ${word(5 - e)}, so the next is a ${word(e)}.`, true),
        err((n + 1) ** e, `Counted one place too far: used ${n + 1}.`, `The numbers run ${n0}, ${n0 + 1}, ... ${n - 1}, so the next is ${n}.`),
        err((n - 1) ** e, `Used the number of the last term, ${n - 1}, again.`, `Each term moves on to the next number: ${n}.`),
      ],
      hints: ['Look for squares and cubes.', 'Check the number being squared or cubed at each place.'],
      working: [
        { title: 'Pattern', text: show },
        { title: 'Next term', text: `${n}${e === 2 ? '²' : '³'} = ${answer}` },
      ],
      explanation: `The terms are ${show}: the numbers ${n0}, ${n0 + 1}, ${n0 + 2}, ... are squared and cubed by turns. The next is ${n}${e === 2 ? '²' : '³'} = ${answer}.`,
    });
  }, 30),
  verify(q) {
    const { terms, answer, others } = read(q);
    const given = givenOf(terms);
    if (given === null) return false;
    const all = [...given, answer];
    const ok = [0, 1].some((which) => {
      const ns = all.map((x, j) => {
        const pw = (j % 2 === 0) === (which === 0) ? 2 : 3;
        const r = pw === 2 ? Math.round(Math.sqrt(x)) : Math.round(Math.cbrt(x));
        return r ** pw === x ? r : NaN;
      });
      return ns.every((r, j) => j === 0 || r === (ns[j - 1] ?? NaN) + 1);
    });
    return ok && oneAnswer(terms, answer, others);
  },
};

// ---------------------------------------------------------------- c4 complex: a far term of an alternating series

const ORDINAL = (n: number) => {
  const tens = n % 100;
  const unit = n % 10;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${unit === 1 ? 'st' : unit === 2 ? 'nd' : unit === 3 ? 'rd' : 'th'}`;
};

/** Every value of the n-th term that a common rule fitting the given terms gives. */
export function nthByAnyRule(given: Seq, n: number): Set<number> {
  const out = new Set<number>();
  for (const r of SERIES_RULES) {
    if (!r.fits(given)) continue;
    let seq = [...given];
    while (seq.length < n) {
      const v = r.next(seq).find((x) => Number.isInteger(x) && r.fits([...seq, x]));
      if (v === undefined) break;
      seq = [...seq, v];
    }
    if (seq.length === n) out.add(seq[n - 1] ?? NaN);
  }
  return out;
}

export const alternatingNthTermTemplate: Template<McqQuestion> = {
  ...mcqMeta('alternating-nth-term', 'c4', 'complex'),
  generate: withRetries((rng) => {
    const a = rng.int(1, 20);
    const d = rng.int(2, 9);
    const e = rng.pick([-1, 1]) * rng.int(2, 6);
    const b = e < 0 ? rng.int(16 * -e + 5, 16 * -e + 60) : rng.int(1, 60);
    const n = rng.int(15, 30);
    const term = (p: number) => (p % 2 === 1 ? a + ((p - 1) / 2) * d : b + (p / 2 - 1) * e);
    const given = Array.from({ length: 8 }, (_, i) => term(i + 1));
    const answer = term(n);
    if (answer <= 0) return null;
    const odd = n % 2 === 1;
    const k = odd ? (n + 1) / 2 : n / 2;
    const mine = odd ? { first: a, step: d, name: 'odd' } : { first: b, step: e, name: 'even' };
    const other = odd ? { first: b, step: e } : { first: a, step: d };
    const all = nthByAnyRule(given, n);
    if (all.size !== 1 || !all.has(answer)) return null;
    return numberMcq(rng, {
      prompt: rich(`What is the ${ORDINAL(n)} term of this series: ${seriesText(given)}`),
      conventions: [ONE_RULE],
      hints: ['Split the series into the terms in odd places and the terms in even places.', `Work out which place the ${ORDINAL(n)} term has in its own sub-series.`],
      working: [
        { title: 'Odd places', text: `${split(given)[0].join(', ')}: ${a} ${minus(d)} each time` },
        { title: 'Even places', text: `${split(given)[1].join(', ')}: ${b} ${minus(e)} each time` },
        { title: 'Place in its sub-series', text: `The ${ORDINAL(n)} term is the ${ORDINAL(k)} term of the ${mine.name}-place series` },
        { title: 'Value', text: `${mine.first} + (${k} − 1) × (${signed(mine.step)}) = ${answer}` },
      ],
      explanation: `The terms in odd places go up by ${d} from ${a}; those in even places change by ${signed(e)} from ${b}. The ${ORDINAL(n)} term is the ${ORDINAL(k)} term of the ${mine.name}-place series: ${mine.first} + (${k} − 1) × (${signed(mine.step)}) = ${answer}.`,
      answer,
      errors: [
        err(other.first + (k - 1) * other.step, 'Used the rule of the wrong sub-series.', `Place ${n} is ${odd ? 'odd' : 'even'}, so the term comes from the ${mine.name}-place series.`, true),
        err(mine.first + k * mine.step, `Took the ${ORDINAL(n)} term as the ${ORDINAL(k + 1)} of its sub-series.`, `Place ${n} is the ${ORDINAL(k)} ${mine.name} place, so the step is applied ${k} − 1 times.`),
        err(mine.first + (n - 1) * mine.step, 'Counted places in the whole series instead of in its own sub-series.', `Only every other term belongs to the sub-series, so the step is applied ${k} − 1 times, not ${n} − 1.`),
        err(mine.first + (k - 2) * mine.step, `Took the ${ORDINAL(n)} term as the ${ORDINAL(k - 1)} of its sub-series.`, `Place ${n} is the ${ORDINAL(k)} ${mine.name} place.`),
      ],
    });
  }, 30),
  verify(q) {
    const text = q.prompt.text;
    const n = Number(/the (\d+)(st|nd|rd|th) term/.exec(text)?.[1]);
    const given = seriesIn(text);
    if (!Number.isInteger(n) || given.some((t) => t === null)) return false;
    const g = given as number[];
    const [odd, even] = split(g);
    const sub = n % 2 === 1 ? odd : even;
    const k = n % 2 === 1 ? (n + 1) / 2 : n / 2;
    const d = diffs(sub);
    if (!constant(d)) return false;
    const answer = Number(answerText(q));
    const value = (sub[0] ?? NaN) + (k - 1) * (d[0] ?? NaN);
    const all = nthByAnyRule(g, n);
    return answer === value && all.size === 1 && all.has(answer) && wrongTexts(q).every((t) => !all.has(Number(t)));
  },
};
