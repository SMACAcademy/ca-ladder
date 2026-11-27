/**
 * Q02 logarithm templates: the meaning of a logarithm (c4), the laws (c5), change of base (c6) and
 * logarithmic equations (c8). Each verify works the question again from the printed text, mostly
 * in floating point with Math.log, where the generators work in exact indices.
 */
import type { McqQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  BASE_10,
  BASE_SHOWN,
  Fraction,
  POSITIVE,
  USE_GIVEN,
  answerIs,
  answerText,
  answerVal,
  err,
  exact,
  frac,
  logOf,
  logsIn,
  mcqMeta,
  numIn,
  numericMcq,
  pow,
  powerMcq,
  readPow,
  roundSafe,
  textMcq,
  val,
  valueMcq,
  whole,
  withRetries,
  type McqBody,
  type OptionFormat,
} from './Q02.shared';

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const lb = (base: number, x: number) => Math.log(x) / Math.log(base);
/** 'log 5' or '2 log 5': a multiplier of 1 is not printed. */
const nLog = (n: number, m: number) => `${n === 1 ? '' : `${n} `}log ${m}`;
/** '0.6990' or '2 × 0.6990'. */
const nTimes = (n: number, v: string) => `${n === 1 ? '' : `${n} × `}${v}`;

/** Decimal figures shown to `dp` places. */
const decimals = (dp: number): OptionFormat => ({
  dp,
  text: (n) => n.toFixed(dp),
  roundingNote: `Figures in the options are rounded to ${dp} decimal places.`,
});

/** The given values of log 2 and log 3, to four places. */
const L2 = 0.301;
const L3 = 0.4771;
const GIVEN = 'log 2 = 0.3010 and log 3 = 0.4771';

// ---------------------------------------------------------------- c4: what a logarithm means

export const logValueTemplate: Template<McqQuestion> = {
  ...mcqMeta('value-of-a-logarithm', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([2, 3, 4, 5, 6, 7, 10]);
    const v = rng.pick([-4, -3, -2, 2, 3, 4, 5]);
    const size = b ** Math.abs(v);
    if (size > 20000 || size < 8) return null;
    if ((b === 2 && (v === 3 || v === 4)) || (b === 5 && v === -3) || (b === 10 && v === 3)) return null;
    const arg = v > 0 ? String(size) : b === 10 ? (1 / size).toFixed(Math.abs(v)) : `(1/${size})`;
    const shown = logOf(b, arg);
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${shown}.`),
      conventions: [BASE_10],
      hints: [`Ask what power of ${b} gives the number.`],
      working: [
        { title: 'As a power', text: `${arg} = ${pow(b, v)}` },
        { title: 'Logarithm', text: `${shown} = ${v < 0 ? '−' : ''}${Math.abs(v)}` },
      ],
      explanation: `The logarithm is the index: ${pow(b, v)} = ${arg.replace(/[()]/g, '')}, so the value is ${val(whole(v))}.`,
      answer: whole(v),
      errors:
        v > 0
          ? [
              err(whole(size / b), 'Divided the number by the base.', 'A logarithm is an index, not a quotient.', true),
              err(whole(-v), `Worked out the logarithm of 1/${size}.`, `The number is ${size}, which is above 1, so with a base above 1 the logarithm is positive.`),
              err(whole(b * v), 'Multiplied the base by the index.', `The base is raised to the index; ${b} × ${v} is not ${size}.`),
              err(frac(1, v), 'Swapped the base and the number.', `1/${v} is ${logOf(size, b)}; here the base is ${b} and the number is ${size}.`),
            ]
          : [
              err(whole(-v), 'Dropped the minus sign.', `The number is below 1, so the logarithm to a base above 1 is negative.`, true),
              err(frac(1, v), 'Turned the index upside down.', `${b} to the power 1/${v} is a root; the number is ${pow(b, v)}.`),
              err(frac(-1, v), 'Turned the index upside down and dropped its sign.', `The number is ${pow(b, v)}, so the logarithm is ${val(whole(v))}.`),
              err(whole(b * v), 'Multiplied the base by the index.', `The base is raised to the index.`),
            ],
    });
  }, 30),
  verify(q) {
    const l = logsIn(q.prompt.text)[0];
    return l !== undefined && answerIs(q, Math.round(lb(l.base, l.arg)));
  },
};

/** Base and index pairs where bᵛ is not also vᵇ, so no wrong statement is accidentally true. */
export const convertFormsTemplate: Template<McqQuestion> = {
  ...mcqMeta('index-and-log-forms', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [b, v] = [rng.int(2, 7), rng.int(2, 5)];
    const N = b ** v;
    if (N > 3200 || v ** b === N || b === v) return null;
    const toLog = rng.bool();
    const log = `${logOf(b, N)} = ${v}`;
    const idx = `${pow(b, v)} = ${N}`;
    const common = {
      conventions: ['Exactly one option is a correct statement.'],
      hints: ['bˣ = N and log_b N = x say the same thing: the base stays the base, and the index is the logarithm.'],
      working: [{ title: 'Match the parts', text: `Base ${b}, index ${v}, number ${N}: ${idx} is the same as ${log}` }],
      explanation: `The base of the power is the base of the logarithm, and the index is the value of the logarithm: ${idx} and ${log} are one fact.`,
    };
    return toLog
      ? textMcq(rng, {
          ...common,
          prompt: rich(`Which statement is the logarithmic form of ${idx}?`),
          correct: log,
          errors: [
            err(`${logOf(v, N)} = ${b}`, 'Swapped the base and the index.', `The base of the power, ${b}, is the base of the logarithm.`, true),
            err(`${logOf(N, b)} = ${v}`, 'Swapped the base and the number.', `The logarithm is taken of ${N}, to base ${b}.`),
            err(`${logOf(b, v)} = ${N}`, 'Swapped the index and the number.', `The logarithm equals the index, ${v}.`),
          ],
        })
      : textMcq(rng, {
          ...common,
          prompt: rich(`Which statement is the index form of ${log}?`),
          correct: idx,
          errors: [
            err(`${pow(v, b)} = ${N}`, 'Swapped the base and the index.', `${b} is the base and ${v} the index.`, true),
            err(`${pow(N, v)} = ${b}`, 'Raised the number to the index.', `The base is raised to the logarithm to give the number.`),
            err(`${pow(b, N)} = ${v}`, 'Swapped the index and the number.', `The index is the value of the logarithm, ${v}.`),
          ],
        });
  }, 30),
  verify(q) {
    const toLog = q.prompt.text.includes('logarithmic form');
    const m = toLog ? /form of (\d+)(\S+) = (\d+)\?/.exec(q.prompt.text) : null;
    const a = answerText(q);
    if (toLog) {
      const given = readPow(`${m?.[1] ?? ''}${m?.[2] ?? ''}`);
      const l = logsIn(a)[0];
      const v = Number(a.split(' = ')[1]);
      return given !== null && l !== undefined && l.base === Number(given.base) && l.arg === Number(m?.[3]) && close(lb(l.base, l.arg), v);
    }
    const l = logsIn(q.prompt.text)[0];
    const v = Number(/ = (\d+)\?/.exec(q.prompt.text)?.[1]);
    const p = readPow(a.split(' = ')[0] ?? '');
    return l !== undefined && p !== null && Number(p.base) === l.base && close(p.index.toNumber(), v) && Number(a.split(' = ')[1]) === l.arg;
  },
};

export const findBaseOrNumberTemplate: Template<McqQuestion> = {
  ...mcqMeta('find-base-or-number', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([2, 3, 4, 5, 6, 7]);
    const [p, q] = rng.pick([[3, 2], [2, 3], [4, 3], [5, 2], [3, 4], [5, 3]] as const);
    const [big, small] = [r ** q, r ** p];
    if (big > 2500 || small > 2500) return null;
    const findBase = rng.bool();
    const idx = frac(p, q);
    return findBase
      ? valueMcq(rng, {
          prompt: rich(`If log_x ${small} = ${p}/${q}, find x.`),
          conventions: [POSITIVE],
          hints: [`Write it in index form: x^(${p}/${q}) = ${small}.`],
          working: [
            { title: 'Index form', text: `x^(${p}/${q}) = ${small} = ${pow(r, p)}` },
            { title: `Raise to ${q}/${p}`, text: `x = ${pow(r, q)} = ${big}` },
          ],
          explanation: `x^(${p}/${q}) = ${pow(r, p)}, so x = ${pow(r, q)} = ${big}.`,
          answer: whole(big),
          errors: [
            err(frac(small * p, q), `Multiplied ${small} by ${p}/${q}.`, 'The fraction is an index on x, so the number must be raised, not multiplied.', true),
            err(frac(small * q, p), `Multiplied ${small} by ${q}/${p}.`, `x^(${p}/${q}) is a power of x, so the step is to raise both sides to ${q}/${p}.`),
            err(whole(r), 'Gave the root of the power.', `${r} is the common root; x itself is ${pow(r, q)}.`),
            err(whole(small), 'Gave the number itself.', `${small} is x^(${p}/${q}), not x.`),
          ],
        })
      : valueMcq(rng, {
          prompt: rich(`If ${logOf(big, 'x')} = ${p}/${q}, find x.`),
          conventions: ['x is a positive number. Take the positive root.'],
          hints: [`Write it in index form: x = ${pow(big, idx)}.`],
          working: [
            { title: 'Index form', text: `x = ${pow(big, idx)}` },
            { title: 'Root, then power', text: `${big} = ${pow(r, q)}, so x = ${pow(r, p)} = ${small}` },
          ],
          explanation: `By definition x = ${pow(big, idx)} = ${pow(r, p)} = ${small}.`,
          answer: whole(small),
          errors: [
            err(frac(big * p, q), `Multiplied the base by ${p}/${q}.`, 'The logarithm is the index on the base.', true),
            err(whole(r), 'Took the root and forgot the power.', `The top of the index raises ${r} to ${p}.`),
            err(whole(big), 'Gave the base.', `${big} is the base, and x is ${pow(big, idx)}.`),
            err(whole(r * p), `Multiplied the root by ${p}.`, `${r} is raised to the power ${p}.`),
          ],
        });
  }, 30),
  verify(q) {
    const a = answerVal(q)?.toNumber();
    if (a === undefined) return false;
    const m = /log_x (\d+) = (\d+)\/(\d+),/.exec(q.prompt.text);
    if (m) return close(lb(a, Number(m[1])), Number(m[2]) / Number(m[3]));
    const l = /log([₀-₉]+) x = (\d+)\/(\d+),/.exec(q.prompt.text);
    const base = logsIn(`log${l?.[1] ?? ''} 2`)[0]?.base ?? NaN;
    return l !== null && close(lb(base, a), Number(l[2]) / Number(l[3]));
  },
};

export const specialValuesTemplate: Template<McqQuestion> = {
  ...mcqMeta('log-of-one-and-of-the-base', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c, k] = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 7), rng.int(3, 20)];
    if (a === b || c === k || new Set([a, b, c]).size < 3) return null;
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${logOf(a, 1)} + ${logOf(b, b)} + ${c}^(${logOf(c, k)}).`),
      conventions: [BASE_SHOWN],
      hints: ['The logarithm of 1 to any base is 0, and of the base itself is 1.', `${c} raised to a logarithm to base ${c} gives the number back.`],
      working: [
        { title: 'First term', text: `${logOf(a, 1)} = 0, since ${a}⁰ = 1` },
        { title: 'Second term', text: `${logOf(b, b)} = 1, since ${b}¹ = ${b}` },
        { title: 'Third term', text: `${c}^(${logOf(c, k)}) = ${k}` },
        { title: 'Add', text: `0 + 1 + ${k} = ${k + 1}` },
      ],
      explanation: `The three terms are 0, 1 and ${k}, so the sum is ${k + 1}.`,
      answer: whole(k + 1),
      errors: [
        err(whole(k + 2), `Took ${logOf(a, 1)} as 1.`, `${a}⁰ = 1, so the logarithm of 1 is 0.`, true),
        err(whole(k), `Took ${logOf(b, b)} as 0.`, `${b}¹ = ${b}, so the logarithm is 1.`),
        err(whole(c + 1), `Took ${c}^(${logOf(c, k)}) as ${c}.`, `The power and the logarithm undo each other and leave ${k}.`),
        err(whole(k * c + 1), `Multiplied ${k} by ${c}.`, `The power and the logarithm undo each other and leave ${k}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /value of log\S+ 1 \+ log\S+ \d+ \+ (\d+)\^\(log\S+ (\d+)\)\./.exec(q.prompt.text);
    return m !== null && answerIs(q, 1 + Number(m[2]));
  },
};

// ---------------------------------------------------------------- c5: the laws

export const combineLogsTemplate: Template<McqQuestion> = {
  ...mcqMeta('combine-logs', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c] = [rng.int(2, 30), rng.int(2, 12), rng.int(2, 12)];
    const r = (a * b) / c;
    if (!Number.isInteger(r) || r < 2 || a === c || b === c || a === b || a + b - c < 2) return null;
    const single = (n: number) => `log ${n}`;
    return textMcq(rng, {
      prompt: rich(`Write log ${a} + log ${b} − log ${c} as a single logarithm.`),
      conventions: [BASE_10],
      hints: ['A sum of logs is the log of a product; a difference is the log of a quotient.'],
      working: [
        { title: 'Product', text: `log ${a} + log ${b} = log ${a * b}` },
        { title: 'Quotient', text: `log ${a * b} − log ${c} = log (${a * b} ÷ ${c}) = log ${r}` },
      ],
      explanation: `Adding logs multiplies the numbers and subtracting divides: ${a} × ${b} ÷ ${c} = ${r}.`,
      correct: single(r),
      errors: [
        err(single(a + b - c), 'Added and subtracted the numbers.', 'log m + log n is log (mn), not log (m + n).', true),
        err(single(a * b * c), 'Multiplied all three numbers.', `The minus sign means dividing by ${c}.`),
        err(single(a * b - c), `Took ${c} from the product.`, `log ${a * b} − log ${c} is the log of the quotient.`),
      ],
    });
  }, 30),
  verify(q) {
    const [a, b, c] = logsIn(q.prompt.text);
    const r = logsIn(answerText(q))[0];
    return a !== undefined && b !== undefined && c !== undefined && r !== undefined && close(Math.log10(a.arg) + Math.log10(b.arg) - Math.log10(c.arg), Math.log10(r.arg));
  },
};

/** Exact text of a power of ten times a whole number: 72, 7.2, 0.72, 720. */
function scaled(n: number, e: number): string {
  if (e >= 0) return String(n * 10 ** e);
  const digits = String(n).padStart(-e + 1, '0');
  const cut = digits.length + e;
  return `${digits.slice(0, cut)}.${digits.slice(cut)}`;
}

export const givenValuesTemplate: Template<McqQuestion> = {
  ...mcqMeta('log-from-given-values', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const fives = rng.bool(0.4);
    const [a, b] = [rng.int(1, 3), rng.int(1, 2)];
    if (fives) {
      const N = 5 ** a * 3 ** b;
      const answer = a * (1 - L2) + b * L3;
      return numericMcq(rng, {
        prompt: rich(`Given ${GIVEN}, find log ${N}.`),
        conventions: [BASE_10, USE_GIVEN, 'Give the result to four decimal places.'],
        hints: ['Split the number into powers of 3 and 5.', 'log 5 = log (10 ÷ 2) = 1 − log 2.'],
        working: [
          { title: 'Factors', text: `${N} = ${pow(5, a)} × ${pow(3, b)}` },
          { title: 'log 5', text: `log 5 = 1 − 0.3010 = 0.6990` },
          { title: 'Add', text: `${nTimes(a, '0.6990')} + ${nTimes(b, '0.4771')} = ${answer.toFixed(4)}` },
        ],
        explanation: `log ${N} = ${nLog(a, 5)} + ${nLog(b, 3)}, with log 5 = 1 − log 2 = 0.6990, which gives ${answer.toFixed(4)}.`,
        answer,
        errors: [
          err(a * (1 + L2) + b * L3, 'Took log 5 as 1 + log 2.', 'log 5 = log (10 ÷ 2), which is 1 − log 2.', true),
          err(a * L2 + b * L3, 'Took log 2 in place of log 5.', 'The factor here is 5, so log 5 = 0.6990 is needed.'),
          err(1 - L2 + L3, 'Left out the indices.', `${N} has ${pow(5, a)} and ${pow(3, b)}, so the logs carry the multipliers ${a} and ${b}.`),
          err(b * (1 - L2) + a * L3, 'Swapped the indices.', `5 has index ${a} and 3 has index ${b}.`),
        ],
        format: decimals(4),
        minGap: 0.01,
      });
    }
    const e = rng.pick([-2, -1, 1, 2]);
    const base = 2 ** a * 3 ** b;
    const shown = scaled(base, e);
    const plain = a * L2 + b * L3;
    const answer = plain + e;
    if (answer < 0.2) return null;
    return numericMcq(rng, {
      prompt: rich(`Given ${GIVEN}, find log ${shown}.`),
      conventions: [BASE_10, USE_GIVEN, 'Give the result to four decimal places.'],
      hints: [`${shown} = ${base} ${e > 0 ? '×' : '÷'} ${10 ** Math.abs(e)}.`, `Split ${base} into powers of 2 and 3.`],
      working: [
        { title: 'Factors', text: `${shown} = ${pow(2, a)} × ${pow(3, b)} ${e > 0 ? '×' : '÷'} ${10 ** Math.abs(e)}` },
        { title: 'Add the logs', text: `${nTimes(a, '0.3010')} + ${nTimes(b, '0.4771')} ${e > 0 ? '+' : '−'} ${Math.abs(e)} = ${answer.toFixed(4)}` },
      ],
      explanation: `log ${shown} = ${nLog(a, 2)} + ${nLog(b, 3)} ${e > 0 ? '+' : '−'} ${Math.abs(e)} = ${answer.toFixed(4)}.`,
      answer,
      errors: [
        err(L2 + L3 + e, 'Left out the indices.', `${base} has ${pow(2, a)} and ${pow(3, b)}, so the logs carry the multipliers ${a} and ${b}.`, ...(e > 0 ? ([true] as const) : [])),
        err(plain, `Left out the power of 10.`, `${shown} is not ${base}: the power of 10 changes the logarithm by ${Math.abs(e)}.`, ...(e > 0 ? [] : ([true] as const))),
        err(plain - e, 'Used the wrong sign for the power of 10.', `${e > 0 ? 'Multiplying by' : 'Dividing by'} ${10 ** Math.abs(e)} ${e > 0 ? 'adds' : 'takes away'} ${Math.abs(e)}.`),
        err(b * L2 + a * L3 + e, 'Swapped the indices.', `2 has index ${a} and 3 has index ${b}.`),
      ],
      format: decimals(4),
      minGap: 0.01,
    });
  }, 30),
  verify(q) {
    const N = logsIn(q.prompt.text.split('find ')[1] ?? '')[0]?.arg ?? NaN;
    // Divide out 2, 3 and 5 by trial on the exact number scaled to a whole number.
    let w = Math.round(N * 1000);
    const count = (f: number) => {
      let c = 0;
      while (w % f === 0) {
        w /= f;
        c += 1;
      }
      return c;
    };
    const [two, three, five] = [count(2), count(3), count(5)];
    if (w !== 1) return false;
    const value = two * L2 + three * L3 + five * (1 - L2) - 3;
    return Math.abs(Number(answerText(q)) - value) < 1e-4;
  },
};

export const toWholeTemplate: Template<McqQuestion> = {
  ...mcqMeta('simplify-log-expression', 'c5', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const [s, t, k] = [rng.int(2, 15), rng.int(2, 9), rng.pick([1, 2])];
    const w = (s * t * t) / 10 ** k;
    if (!Number.isInteger(w) || w < 2 || w % 10 === 0 || s === t || w === s || w === t || s === 5) return null;
    const noCoeff = s * s * t;
    const forgot = exact(noCoeff, w);
    if (forgot === null) return null;
    const logText = (f: Fraction) => (f.denominator === 1 ? `log ${val(f)}` : `log (${val(f)})`);
    return textMcq(rng, {
      prompt: rich(`Simplify ½ log ${s * s} + 2 log ${t} − log ${w}.`),
      conventions: [BASE_10],
      hints: ['First move each multiplier up as an index.', 'Then combine into one logarithm.'],
      working: [
        { title: 'Indices', text: `½ log ${s * s} = log ${s} and 2 log ${t} = log ${t * t}` },
        { title: 'One logarithm', text: `log (${s} × ${t * t} ÷ ${w}) = log ${10 ** k}` },
        { title: 'Value', text: `log ${10 ** k} = ${k}` },
      ],
      explanation: `The multipliers become indices, the logs combine into log ${10 ** k}, and that is ${k}.`,
      correct: String(k),
      errors: [
        err(String(10 ** k), `Gave the number ${10 ** k} instead of its logarithm.`, `The expression equals log ${10 ** k}, which is ${k}.`, true),
        err(logText(forgot), 'Left the multipliers 2 and ½ off the logs.', 'n log m is log mⁿ, so the multipliers become indices first.'),
        err(`log ${s * t * t * w}`, `Multiplied by ${w} instead of dividing.`, `The minus sign means dividing by ${w}.`),
        // 2 log t read as log 2t gives log (s × 2t ÷ w) = log (2 × 10ᵏ ÷ t), below k whenever t > 2.
        ...(t === 2
          ? []
          : [err(logText(new Fraction(2 * 10 ** k, t)), `Took 2 log ${t} as log ${2 * t}.`, `2 log ${t} is log ${t}², which is log ${t * t}.`)]),
      ],
    });
  }, 60),
  verify(q) {
    const [a, b, c] = logsIn(q.prompt.text);
    if (!a || !b || !c) return false;
    return answerIs(q, 0.5 * Math.log10(a.arg) + 2 * Math.log10(b.arg) - Math.log10(c.arg));
  },
};

const LETTERS = [['a', 'b', 'c'], ['l', 'm', 'n'], ['p', 'q', 'r']] as const;

export const logsInIndexTemplate: Template<McqQuestion> = {
  ...mcqMeta('logs-in-the-index', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const lettered = rng.bool();
    const hints = ['Take the logarithm of the whole expression.', 'Each index comes down and multiplies a logarithm.'];
    const zero = err('0', 'Stopped at the logarithm of the expression.', 'The logarithm of the expression is 0, so the expression itself is 1.', true);
    if (lettered) {
      const [a, b, c] = rng.pick(LETTERS);
      return textMcq(rng, {
        prompt: rich(`Simplify ${a}^(log ${b} − log ${c}) × ${b}^(log ${c} − log ${a}) × ${c}^(log ${a} − log ${b}).`),
        conventions: [BASE_10, POSITIVE],
        hints,
        working: [
          { title: 'Take logs', text: `(log ${b} − log ${c}) log ${a} + (log ${c} − log ${a}) log ${b} + (log ${a} − log ${b}) log ${c}` },
          { title: 'Multiply out', text: 'Every product appears once with + and once with −, so the sum is 0' },
          { title: 'Back from the log', text: 'The logarithm is 0, so the expression is 1' },
        ],
        explanation: 'The logarithm of the expression is 0, and the number whose logarithm is 0 is 1.',
        correct: '1',
        errors: [
          zero,
          err(`${a}${b}${c}`, 'Dropped the indices.', 'The indices are there, and they cancel the bases out altogether.'),
          err(`log ${a}${b}${c}`, 'Took the log of the bases.', 'The logarithm of the expression is 0, not the log of the product.'),
        ],
      });
    }
    const [p, q] = rng.shuffle([2, 3, 5, 7, 11]);
    if (p === undefined || q === undefined) return null;
    return textMcq(rng, {
      prompt: rich(`Find the value of ${p}^(log ${q}) ÷ ${q}^(log ${p}).`),
      conventions: [BASE_10],
      hints,
      working: [
        { title: 'Take logs', text: `log ${q} × log ${p} − log ${p} × log ${q} = 0` },
        { title: 'Back from the log', text: 'The logarithm is 0, so the value is 1' },
      ],
      explanation: `${p}^(log ${q}) and ${q}^(log ${p}) have the same logarithm, so they are equal and the quotient is 1.`,
      correct: '1',
      errors: [
        zero,
        err(`${p}/${q}`, 'Dropped the indices.', 'The two indices are what make the numerator and the denominator equal.'),
        err(`log (${p}/${q})`, 'Took the log of the bases.', 'The logarithm of the expression is 0, not the log of the quotient.'),
      ],
    });
  }),
  verify(q) {
    const m = /value of (\d+)\^\(log (\d+)\) ÷ (\d+)\^\(log (\d+)\)\./.exec(q.prompt.text);
    if (m) {
      const [p, r] = [Number(m[1]), Number(m[2])];
      return answerIs(q, p ** Math.log10(r) / r ** Math.log10(p));
    }
    const [a, b, c] = [2, 3, 7];
    const L = Math.log10;
    return /^Simplify /.test(q.prompt.text) && answerIs(q, a ** (L(b) - L(c)) * b ** (L(c) - L(a)) * c ** (L(a) - L(b)));
  },
};

export const relationOfTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('log-relation-of-two-numbers', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = rng.pick([['a', 'b'], ['p', 'q'], ['x', 'y']] as const);
    const k = rng.pick([4, 5, 6, 7, 8]);
    const K = k * k;
    return valueMcq(rng, {
      prompt: rich(`If log ((${a} + ${b})/${k}) = ½ (log ${a} + log ${b}), find the value of ${a}/${b} + ${b}/${a}.`),
      conventions: [BASE_10, `${a} and ${b} are positive numbers.`],
      hints: [`½ (log ${a} + log ${b}) = log √(${a}${b}).`, 'Drop the logs, square, and divide by the product of the two numbers.'],
      working: [
        { title: 'Drop the logs', text: `(${a} + ${b})/${k} = √(${a}${b})` },
        { title: 'Square', text: `(${a} + ${b})² = ${K}${a}${b}, so ${a}² + ${b}² = ${K - 2}${a}${b}` },
        { title: `Divide by ${a}${b}`, text: `${a}/${b} + ${b}/${a} = ${K - 2}` },
      ],
      explanation: `Squaring gives ${a}² + 2${a}${b} + ${b}² = ${K}${a}${b}, and so ${a}/${b} + ${b}/${a} = ${K - 2}.`,
      answer: whole(K - 2),
      errors: [
        err(whole(K), `Stopped at (${a} + ${b})² ÷ ${a}${b}.`, `(${a} + ${b})² still holds 2${a}${b}, which has to be taken away.`, true),
        err(whole(K + 2), `Took ${a}² + ${b}² as (${a} + ${b})² + 2${a}${b}.`, `${a}² + ${b}² = (${a} + ${b})² − 2${a}${b}.`),
        err(whole(k - 2), `Did not square ${k}.`, `Squaring the left side squares the ${k} too.`),
      ],
    });
  }),
  verify(q) {
    const k = numIn(q.prompt.text, /\)\/(\d+)\) =/);
    // With b = 1: (a + 1)/k = √a, so √a is the larger root of t² − kt + 1 = 0.
    const t = (k + Math.sqrt(k * k - 4)) / 2;
    return answerIs(q, t * t + 1 / (t * t));
  },
};

// ---------------------------------------------------------------- c6: change of base

const PRIMES = [2, 3, 5, 7] as const;

export const chainTemplate: Template<McqQuestion> = {
  ...mcqMeta('chain-of-logs', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c] = rng.shuffle(PRIMES);
    const k = rng.pick([2, 4, 5]);
    if (a === undefined || b === undefined || c === undefined || a ** k > 3200) return null;
    const N = a ** k;
    const expr = `${logOf(a, b)} × ${logOf(b, c)} × ${logOf(c, N)}`;
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${expr}.`),
      conventions: [BASE_SHOWN],
      hints: ['log_b a × log_c b = log_c a: the middle number cancels.'],
      working: [
        { title: 'Base 10 on each', text: `(log ${b} ÷ log ${a}) × (log ${c} ÷ log ${b}) × (log ${N} ÷ log ${c})` },
        { title: 'Cancel', text: `log ${N} ÷ log ${a} = ${logOf(a, N)}` },
        { title: 'Value', text: `${N} = ${pow(a, k)}, so the value is ${k}` },
      ],
      explanation: `Each number cancels against the next base, leaving ${logOf(a, N)} = ${k}.`,
      answer: whole(k),
      errors: [
        err(whole(1), 'Took the chain to cancel down to 1.', `The chain closes only when the last number is the first base; here ${N} is ${pow(a, k)}, so ${k} survives.`, true),
        err(whole(3), 'Counted the logs.', 'The logs multiply, and their value does not depend on how many there are.'),
        err(whole(N), `Gave the number ${N}.`, `The value is the index of ${a} in ${N}.`),
        err(frac(1, k), 'Turned the answer upside down.', `The chain leaves ${logOf(a, N)}, not ${logOf(N, a)}.`),
      ],
    });
  }, 30),
  verify(q) {
    const [x, y, z] = logsIn(q.prompt.text);
    return x !== undefined && y !== undefined && z !== undefined && answerIs(q, lb(x.base, x.arg) * lb(y.base, y.arg) * lb(z.base, z.arg));
  },
};

const POWERS = [[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [3, 4], [5, 2], [5, 3], [7, 2]] as const;

export const basePowerTemplate: Template<McqQuestion> = {
  ...mcqMeta('base-and-number-powers', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [t, p] = rng.pick(POWERS);
    const q = rng.int(2, 6);
    const N = t ** q;
    if (N > 7000 || p === q) return null;
    const useRoot = rng.bool(0.3);
    if (useRoot) {
      const shown = `the logarithm of ${N} to the base √${t}`;
      return valueMcq(rng, {
        prompt: rich(`Find ${shown}.`),
        conventions: ['Give the exact value.'],
        hints: [`√${t} = ${t}^(1/2) and ${N} = ${pow(t, q)}.`],
        working: [
          { title: 'Same base', text: `${N} = ${pow(t, q)} = √${t} to the power ${2 * q}` },
          { title: 'Index', text: `The value is ${2 * q}` },
        ],
        explanation: `${t} is (√${t})², so ${pow(t, q)} is (√${t}) to the power ${2 * q}.`,
        answer: whole(2 * q),
        errors: [
          err(frac(q, 2), 'Halved the index instead of doubling it.', `The base is ${t}^(1/2), so the index divides by 1/2.`, true),
          err(whole(q), 'Ignored the root on the base.', `${q} is the logarithm to base ${t}, not to base √${t}.`),
          err(frac(1, 2 * q), 'Turned the answer upside down.', `It is the logarithm of ${N}, to base √${t}.`),
        ],
      });
    }
    const base = t ** p;
    const shown = logOf(base, N);
    const answer = frac(q, p);
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${shown}.`),
      conventions: ['Give the exact value, as a fraction in lowest terms where needed.'],
      hints: [`Write ${base} and ${N} as powers of ${t}.`, 'The value is the index of the number divided by the index of the base.'],
      working: [
        { title: 'Same base', text: `${base} = ${pow(t, p)} and ${N} = ${pow(t, q)}` },
        { title: 'Divide the indices', text: `${q} ÷ ${p} = ${val(answer)}` },
      ],
      explanation: `If (${pow(t, p)})ˣ = ${pow(t, q)} then ${p}x = ${q}, so x = ${val(answer)}.`,
      answer,
      errors: [
        err(frac(p, q), 'Turned the fraction upside down.', 'The index of the number goes on top.', true),
        err(whole(p * q), 'Multiplied the two indices.', `${p}x = ${q} is solved by dividing.`),
        err(whole(q), `Worked to base ${t} instead of base ${base}.`, `${q} is ${logOf(t, N)}; the base here is ${base}.`),
        err(whole(q - p), 'Subtracted the indices.', `${p}x = ${q} is solved by dividing.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /logarithm of (\d+) to the base √(\d+)\./.exec(q.prompt.text);
    if (m) return answerIs(q, lb(Math.sqrt(Number(m[2])), Number(m[1])));
    const l = logsIn(q.prompt.text)[0];
    return l !== undefined && answerIs(q, lb(l.base, l.arg));
  },
};

const LOGS: Record<number, number> = { 2: L2, 3: L3, 5: 1 - L2 };

export const givenBaseTemplate: Template<McqQuestion> = {
  ...mcqMeta('change-base-with-given-logs', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [t, s] = rng.pick([[2, 3], [3, 2], [2, 5], [5, 2], [3, 5], [5, 3]] as const);
    const [u, v] = [rng.int(1, 3), rng.int(1, 3)];
    if (u === v) return null;
    const [base, N] = [t ** u, s ** v];
    if (base === 1) return null;
    const [Lt, Ls] = [LOGS[t] ?? NaN, LOGS[s] ?? NaN];
    const raw = (v * Ls) / (u * Lt);
    const answer = roundSafe(raw, 2);
    const trueValue = roundSafe((v * Math.log(s)) / (u * Math.log(t)), 2);
    if (answer === null || trueValue !== answer) return null;
    const uses5 = t === 5 || s === 5;
    return numericMcq(rng, {
      prompt: rich(`Given ${GIVEN}, find ${logOf(base, N)}.`),
      conventions: [BASE_10, USE_GIVEN, 'Give the result to two decimal places.'],
      hints: [`${logOf(base, N)} = log ${N} ÷ log ${base}.`, ...(uses5 ? ['log 5 = 1 − log 2.'] : [])],
      working: [
        { title: 'Change of base', text: `${logOf(base, N)} = log ${N} ÷ log ${base}` },
        { title: 'Indices', text: `= ${nLog(v, s)} ÷ ${nLog(u, t)}` },
        { title: 'Value', text: `= ${(v * Ls).toFixed(4)} ÷ ${(u * Lt).toFixed(4)} = ${raw.toFixed(2)}` },
      ],
      explanation: `Take both to base 10 and divide: ${(v * Ls).toFixed(4)} ÷ ${(u * Lt).toFixed(4)} = ${raw.toFixed(2)}.`,
      answer: raw,
      errors: [
        err(1 / raw, 'Turned the division upside down.', `The number’s log goes on top: log ${N} ÷ log ${base}.`, true),
        err(Ls / Lt, 'Left out the indices.', `The indices count: the value is ${nLog(v, s)} ÷ ${nLog(u, t)}.`),
        err(Math.abs(v * Ls - u * Lt), 'Subtracted the logs.', 'A change of base divides the two logs.'),
        err((v * Ls) / Lt, `Left out the index of the base.`, `The base brings its index: log ${base} is ${u} log ${t}.`),
      ],
      format: decimals(2),
      minGap: 0.05,
    });
  }, 40),
  verify(q) {
    const l = logsIn(q.prompt.text.split('find ')[1] ?? '')[0];
    if (!l) return false;
    const log = (n: number) => {
      let [w, s] = [n, 0];
      for (const p of [2, 3, 5]) {
        while (w % p === 0) {
          w /= p;
          s += LOGS[p] ?? NaN;
        }
      }
      return w === 1 ? s : NaN;
    };
    return Math.abs(Number(answerText(q)) - log(l.arg) / log(l.base)) < 0.0051;
  },
};

const TRIPLES = [[2, 3, 5], [2, 3, 7], [2, 5, 7], [3, 5, 7]] as const;

export const reciprocalSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('sum-of-reciprocal-logs', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const form = rng.int(0, 4);
    if (form >= 3) {
      const [p, q, r] = rng.pick(LETTERS);
      const closed = form === 3;
      return valueMcq(rng, {
        prompt: rich(
          closed
            ? `Find the value of 1/(1 + log_${p} ${q}${r}) + 1/(1 + log_${q} ${r}${p}) + 1/(1 + log_${r} ${p}${q}).`
            : `Find the value of 1/log_${p}${q} (${p}${q}${r}) + 1/log_${q}${r} (${p}${q}${r}) + 1/log_${r}${p} (${p}${q}${r}).`,
        ),
        conventions: ['Every letter stands for a positive number, and no letter or product of letters is 1.'],
        hints: closed
          ? [`1 + log_${p} ${q}${r} = log_${p} ${p} + log_${p} ${q}${r} = log_${p} ${p}${q}${r}.`, '1/log_a N = log_N a.']
          : ['1/log_a N = log_N a.', `Then add the logs, all to base ${p}${q}${r}.`],
        working: closed
          ? [
              { title: 'Join in each denominator', text: `The denominators become log_${p} ${p}${q}${r}, log_${q} ${p}${q}${r} and log_${r} ${p}${q}${r}` },
              { title: 'Turn over', text: `Each fraction is a log to base ${p}${q}${r}: of ${p}, of ${q} and of ${r}` },
              { title: 'Add', text: `log_${p}${q}${r} ${p}${q}${r} = 1` },
            ]
          : [
              { title: 'Turn over', text: `Each fraction is a log to base ${p}${q}${r}: of ${p}${q}, of ${q}${r} and of ${r}${p}` },
              { title: 'Add', text: `The numbers multiply to (${p}${q}${r})², so the sum is 2` },
            ],
        explanation: closed
          ? `Turned over, the three terms are logs to base ${p}${q}${r} of ${p}, ${q} and ${r}, and they add to 1.`
          : `Turned over, the three terms add to the log of (${p}${q}${r})² to base ${p}${q}${r}, which is 2.`,
        answer: whole(closed ? 1 : 2),
        errors: closed
          ? [
              err(whole(3), 'Took each fraction to be 1.', `Each fraction is a log of one letter to base ${p}${q}${r}.`, true),
              err(whole(0), 'Took the terms to cancel.', 'The turned-over logs are added, and they add to the log of the base.'),
              err(frac(1, 3), 'Divided the sum by the number of terms.', 'The terms are added, and nothing divides them afterwards.'),
            ]
          : [
              err(whole(3), 'Took each fraction to be 1.', `Each fraction is a log of a part of ${p}${q}${r}.`, true),
              err(whole(1), 'Counted each letter once.', `${p}${q} × ${q}${r} × ${r}${p} holds each letter twice.`),
              err(frac(1, 2), 'Turned the answer upside down.', `The sum is the log of the square, to base ${p}${q}${r}.`),
            ],
      });
    }
    const [a, b, c] = rng.pick(TRIPLES);
    const abc = a * b * c;
    const j = form === 1 ? 2 : 1;
    const N = abc ** j;
    const expr =
      form === 2
        ? `1/(1 + ${logOf(a, b * c)}) + 1/(1 + ${logOf(b, c * a)}) + 1/(1 + ${logOf(c, a * b)})`
        : `1/${logOf(a, N)} + 1/${logOf(b, N)} + 1/${logOf(c, N)}`;
    const answer = frac(1, j);
    return valueMcq(rng, {
      prompt: rich(`Find the value of ${expr}.`),
      conventions: ['Give the exact value.'],
      hints:
        form === 2
          ? [`1 + ${logOf(a, b * c)} = ${logOf(a, a)} + ${logOf(a, b * c)} = ${logOf(a, abc)}.`, '1/log_a N = log_N a.']
          : ['1/log_a N = log_N a.', 'Then add the logs, all to base N.'],
      working:
        form === 2
          ? [
              { title: 'Join in each denominator', text: `The denominators become ${logOf(a, abc)}, ${logOf(b, abc)} and ${logOf(c, abc)}` },
              { title: 'Turn over', text: `Each fraction is a log to base ${abc}: of ${a}, of ${b} and of ${c}` },
              { title: 'Add', text: `${logOf(abc, abc)} = 1` },
            ]
          : [
              { title: 'Turn over', text: `Each fraction is a log to base ${N}: of ${a}, of ${b} and of ${c}` },
              { title: 'Add', text: `${logOf(N, abc)} = ${val(answer)}` },
            ],
      explanation: `Turned over, the three terms are logs to one base, and they add to the log of ${abc} to base ${form === 2 ? abc : N}, which is ${val(answer)}.`,
      answer,
      errors: [
        err(whole(3), 'Took each fraction to be 1.', 'Each fraction is a log of one factor, so it is less than 1.', true),
        err(whole(0), 'Took the terms to cancel.', 'All three terms are positive, so they cannot add to 0.'),
        err(frac(1, 3 * j), 'Divided the sum by the number of terms.', 'The terms are added, and nothing divides them afterwards.'),
        ...(j === 2 ? [err(whole(1), `Took ${N} as ${abc}.`, `${N} is ${pow(abc, 2)}, so the base of the logs is ${abc} squared.`)] : []),
      ],
    });
  }),
  verify(q) {
    if (q.prompt.text.includes('log_')) {
      // Put 2, 3 and 7 for the letters, in the order they appear.
      const L = Math.log;
      const [A, B, C] = [L(2), L(3), L(7)];
      const closed = 1 / (1 + (B + C) / A) + 1 / (1 + (C + A) / B) + 1 / (1 + (A + B) / C);
      const open = (A + B) / (A + B + C) + (B + C) / (A + B + C) + (C + A) / (A + B + C);
      return answerIs(q, q.prompt.text.includes('1/(1 +') ? closed : open);
    }
    const ls = logsIn(q.prompt.text);
    if (ls.length !== 3) return false;
    const plusOne = q.prompt.text.includes('1/(1 +');
    return answerIs(q, ls.reduce((sum, l) => sum + 1 / ((plusOne ? 1 : 0) + lb(l.base, l.arg)), 0));
  },
};

// ---------------------------------------------------------------- c8: logarithmic equations

export const coefficientEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('equation-with-multipliers', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q, a] = [rng.int(2, 4), rng.pick([4, 6, 8, 9, 12]), rng.int(2, 7)];
    const m = q / p;
    if (!Number.isInteger(m) || m < 2 || a ** m > 3000 || (p === 2 && q === 4 && a === 3)) return null;
    const x = a ** m;
    return valueMcq(rng, {
      prompt: rich(`Solve for x: ${p} log x = ${q} log ${a}.`),
      conventions: [BASE_10, 'x is a positive number.'],
      hints: ['Divide both sides by the multiplier of log x.', 'n log m = log mⁿ.'],
      working: [
        { title: 'Divide', text: `log x = ${m} log ${a}` },
        { title: 'Index', text: `log x = log ${pow(a, m)}` },
        { title: 'Solve', text: `x = ${x}` },
      ],
      explanation: `${p} log x = ${q} log ${a} gives log x = ${m} log ${a} = log ${pow(a, m)}, so x = ${x}.`,
      answer: whole(x),
      errors: [
        err(whole(a * m), `Multiplied ${a} by ${m}.`, `${m} log ${a} is log of ${a} to the power ${m}.`, true),
        err(whole(a), 'Cancelled the logs and ignored the multipliers.', 'The multipliers are indices on x and on the number.'),
        err(exact(a ** (q - p)), 'Subtracted the multipliers.', 'Dividing both sides gives the ratio of the multipliers.'),
        err(whole(a + m), `Added ${m} to ${a}.`, `${m} is an index on ${a}.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /(\d+) log x = (\d+) log (\d+)\./.exec(q.prompt.text);
    const x = answerVal(q)?.toNumber();
    return m !== null && x !== undefined && close(Number(m[1]) * Math.log10(x), Number(m[2]) * Math.log10(Number(m[3])));
  },
};

/** x(x − k) = 10ᵐ with whole roots: [m, x, x − k]. */
const SUMS = [
  [3, 200, 5], [1, 10, 1], [2, 20, 5], [2, 25, 4], [2, 50, 2], [3, 40, 25], [3, 50, 20], [3, 100, 10], [3, 125, 8], [2, 100, 1],
] as const;

export const sumEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('equation-with-two-logs', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [m, x, y] = rng.pick(SUMS);
    const k = x - y;
    const T = 10 ** m;
    return valueMcq(rng, {
      prompt: rich(`Solve for x: log x + log (x − ${k}) = ${m}.`),
      conventions: [BASE_10, 'A logarithm is defined only for a positive number.'],
      hints: ['Join the two logs into one.', `Then x(x − ${k}) = ${pow(10, m)}. Both x and x − ${k} must be positive.`],
      working: [
        { title: 'One logarithm', text: `log x(x − ${k}) = ${m}, so x(x − ${k}) = ${T}` },
        { title: 'Roots', text: `x² − ${k}x − ${T} = 0 gives x = ${x} or x = −${y}` },
        { title: 'Check', text: `The logarithm of a negative number does not exist, so x = −${y} is rejected and x = ${x}` },
      ],
      explanation: `The quadratic has roots ${x} and −${y}, and only ${x} leaves both logs defined.`,
      answer: whole(x),
      errors: [
        err(whole(-y), 'Kept the negative root.', 'log x needs x to be positive, so this root is rejected.', true),
        err(exact(T + k, 2), 'Added the two numbers instead of multiplying.', 'log p + log q is log (pq), not log (p + q).'),
        err(whole(y), `Gave x − ${k} instead of x.`, `${y} is the value of x − ${k}.`),
        err(whole(T), `Stopped at ${T}.`, `${T} is x(x − ${k}), not x.`),
      ],
    });
  }, 30),
  verify(q) {
    const m = /log \(x − (\d+)\) = (\d+)\./.exec(q.prompt.text);
    const x = answerVal(q)?.toNumber();
    if (!m || x === undefined || x <= Number(m[1])) return false;
    return close(Math.log10(x) + Math.log10(x - Number(m[1])), Number(m[2]));
  },
};

const NESTED = [
  // outer base, value, inner base
  [2, 1, 3], [2, 1, 5], [2, 2, 2], [2, 2, 3], [2, 2, 5], [2, 3, 2], [2, 3, 5], [3, 1, 2], [3, 1, 3], [3, 1, 5], [2, 1, 7],
] as const;

export const nestedEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('log-of-a-log', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [a, v, b] = rng.pick(NESTED);
    const inner = a ** v;
    const x = b ** inner;
    return valueMcq(rng, {
      prompt: rich(`Solve for x: ${logOf(a, `(${logOf(b, 'x')})`)} = ${v}.`),
      conventions: ['x is a positive number.'],
      hints: ['Peel off the outer logarithm first.'],
      working: [
        { title: 'Outer log', text: `${logOf(b, 'x')} = ${pow(a, v)} = ${inner}` },
        { title: 'Inner log', text: `x = ${pow(b, inner)} = ${x}` },
      ],
      explanation: `The outer logarithm gives ${logOf(b, 'x')} = ${inner}, and then x = ${pow(b, inner)} = ${x}.`,
      answer: whole(x),
      errors: [
        err(whole(inner), 'Stopped after the outer logarithm.', `${inner} is the value of ${logOf(b, 'x')}, not of x.`, true),
        err(whole(b * inner), `Multiplied ${b} by ${inner}.`, `${b} is raised to the power ${inner}.`),
        err(whole(b ** v), 'Used the value directly on the inner base.', `The outer logarithm has to be undone first, which gives ${inner}.`),
        err(whole(a * v * b), 'Multiplied the three numbers.', 'Each logarithm is undone by raising its base to a power.'),
        err(exact(inner ** b), `Raised ${inner} to the power ${b}.`, `x is ${b} raised to the power ${inner}, not ${inner} raised to the power ${b}.`),
      ],
    });
  }),
  verify(q) {
    const m = /log([₀-₉]+) \(log([₀-₉]+) x\) = (\d+)\./.exec(q.prompt.text);
    const x = answerVal(q)?.toNumber();
    if (!m || x === undefined || x <= 1) return false;
    const base = (s: string | undefined) => logsIn(`log${s ?? ''} 2`)[0]?.base ?? NaN;
    return close(lb(base(m[1]), lb(base(m[2]), x)), Number(m[3]));
  },
};

export const mixedBaseEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('equation-mixed-bases', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 3, 5]);
    const set = rng.pick([[1, 2, 4], [1, 2, 3], [1, 3, 9]] as const);
    if (a ** (set[2] ?? 1) > 7000 || (a === 2 && set[2] === 4)) return null;
    const scale = rng.int(1, 3);
    const [p, q, r] = set;
    const lcm = p * q * r === 8 ? 4 : p * q * r === 6 ? 6 : 9;
    const v = lcm * scale;
    const sumFrac = frac(v, p).add(frac(v, q)).add(frac(v, r));
    const S = sumFrac.toNumber();
    const bases = [a ** p, a ** q, a ** r];
    const coeffs = `${val(frac(1, p))} + ${val(frac(1, q))} + ${val(frac(1, r))}`;
    const allAdd = frac(1, p).add(frac(1, q)).add(frac(1, r));
    return powerMcq(rng, {
      prompt: rich(`Solve for x: ${bases.map((b) => logOf(b, 'x')).join(' + ')} = ${S}. Give x as a power of ${a}.`),
      conventions: ['x is a positive number.'],
      hints: [`Write every term with base ${a}.`, 'A base bⁿ divides the log to base b by n.'],
      working: [
        { title: `All to base ${a}`, text: `(${coeffs}) × ${logOf(a, 'x')} = ${S}` },
        { title: 'Add', text: `${val(allAdd)} × ${logOf(a, 'x')} = ${S}` },
        { title: 'Solve', text: `${logOf(a, 'x')} = ${v}, so x = ${pow(a, v)}` },
      ],
      explanation: `Taken to base ${a} the left side is ${val(allAdd)} × ${logOf(a, 'x')}, so ${logOf(a, 'x')} = ${v} and x = ${pow(a, v)}.`,
      base: a,
      answer: whole(v),
      errors: [
        err(frac(S, 3), 'Treated all three logs as having the same base.', `Only the first has base ${a}; the others have to be changed.`, true),
        err(frac(S, p + q + r), 'Multiplied by the powers of the base instead of dividing.', 'A larger base makes the logarithm smaller, so its multiplier is 1/n, not n.'),
        err(whole(S), 'Stopped at the right-hand side.', `${S} is the sum of the three logs, not ${logOf(a, 'x')}.`),
      ],
    });
  }),
  verify(q) {
    const ls = [...q.prompt.text.matchAll(/log([₀-₉]+) x/g)].map((m) => logsIn(`log${m[1] ?? ''} 2`)[0]?.base ?? NaN);
    const S = numIn(q.prompt.text, /= (\d+)\./);
    const p = readPow(answerText(q));
    if (ls.length !== 3 || !p) return false;
    const x = Number(p.base) ** p.index.toNumber();
    return close(ls.reduce((s, b) => s + lb(b, x), 0), S);
  },
};

/** Yearly growth factors, with their logs to four places. */
const GROWTH = [
  [1.05, 0.0212], [1.06, 0.0253], [1.08, 0.0334], [1.1, 0.0414], [1.12, 0.0492], [1.25, 0.0969],
] as const;
const MULT = [
  [2, 0.301, 0.4771], [3, 0.4771, 0.6021], [4, 0.6021, 0.699],
] as const;

export const growthTemplate: Template<McqQuestion> = {
  ...mcqMeta('time-by-logarithms', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [g, lg] = rng.pick(GROWTH);
    const [m, lm, lNext] = rng.pick(MULT);
    const P = rng.step(20000, 90000, 5000);
    const what = rng.pick(['yearly revenue of a shop', 'yearly fee income of a firm', 'yearly turnover of a stall']);
    const n = lm / lg;
    const answer = roundSafe(n, 1);
    if (answer === null || roundSafe(Math.log(m) / Math.log(g), 1) !== answer) return null;
    return numericMcq(rng, {
      prompt: rich(
        `The ${what} after n years is modelled as ${formatRupees(P)} × (${g.toFixed(2)})ⁿ. After how many years does it reach ${m} times its starting value? Take log ${g.toFixed(2)} = ${lg.toFixed(4)} and log ${m} = ${lm.toFixed(4)}.`,
      ),
      conventions: [BASE_10, USE_GIVEN, 'n need not be a whole number of years. Give the result to one decimal place.'],
      hints: [`Set (${g.toFixed(2)})ⁿ = ${m} and take logs of both sides.`],
      working: [
        { title: 'Equation', text: `${formatRupees(P)} × (${g.toFixed(2)})ⁿ = ${m} × ${formatRupees(P)}, so (${g.toFixed(2)})ⁿ = ${m}` },
        { title: 'Take logs', text: `n × ${lg.toFixed(4)} = ${lm.toFixed(4)}` },
        { title: 'Solve', text: `n = ${n.toFixed(1)} years` },
      ],
      explanation: `Taking logs brings n down from the index: n = ${lm.toFixed(4)} ÷ ${lg.toFixed(4)} = ${n.toFixed(1)} years.`,
      answer: n,
      errors: [
        err((m - 1) / (g - 1), 'Took the growth as the same amount every year.', 'The growth is multiplied each year, so n is an index and needs logs.', true),
        err(lm / (g - 1), `Divided by ${(g - 1).toFixed(2)} instead of log ${g.toFixed(2)}.`, 'Both sides of the equation must be logs.'),
        err(lNext / lg, `Read “${m} times” as “${m} times more”.`, `Reaching ${m} times the start means the factor is ${m}, not ${m + 1}.`),
      ],
      format: { dp: 1, text: (y) => `${y.toFixed(1)} years`, roundingNote: 'Figures in the options are rounded to one decimal place.' },
      minGap: 0.3,
    });
  }, 30),
  verify(q) {
    const lg = numIn(q.prompt.text, /Take log \d\.\d+ = (\d\.\d+)/);
    const lm = numIn(q.prompt.text, /and log \d = (\d\.\d+)\./);
    return Math.abs(Number.parseFloat(answerText(q)) - lm / lg) < 0.0501;
  },
};

