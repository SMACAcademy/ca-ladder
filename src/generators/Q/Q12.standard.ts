/**
 * Q12 templates on the standard limits (c5), the number e (c6) and limits at infinity (c7). Each
 * verify reads the printed limit and tests it numerically.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { answerStates, checkPrintedLimit, parse, same } from './Q12.check';
import { answerText } from '../shared/objective';
import {
  FINITE,
  Fraction,
  NATURAL,
  NO_LIMIT,
  ePow,
  err,
  exactMcq,
  fr,
  int,
  lim,
  mcqMeta,
  poly,
  reduced,
  sup,
  val,
  whole,
  withRetries,
  type McqBody,
} from './Q12.shared';

const STANDARD = 'Standard limits may be used.';
/** ' + 3/x' or ' − 3/x': one more term of a sum divided by a power of x. */
const tail = (c: number, below: string) => ` ${c < 0 ? '−' : '+'} ${Math.abs(c)}/${below}`;
/** e raised to bx, or to −bx when `i` is −1: e^x, e^(3x), e^(−2x). */
const gapPower = (b: number, i: number) => (b === 1 && i === 1 ? 'e^x' : `e^(${i === -1 ? '−' : ''}${b === 1 ? 'x' : `${b}x`})`);

// ---------------------------------------------------------------- c5: the standard limits

export const powerFormTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-difference-form', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(3, 6);
    const a = rng.int(2, 5);
    const p = a ** n;
    if (p > 1100) return null;
    const answer = n * a ** (n - 1);
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(a, `(x${sup(n)} − ${p})/(x − ${a})`)}.`),
      conventions: [STANDARD],
      hints: [`Write ${p} as ${a}${sup(n)}, then use the limit of (xⁿ − aⁿ)/(x − a), which is na^(n − 1).`],
      working: [
        { title: 'Spot the form', text: `n = ${n} and a = ${a}` },
        { title: 'Use it', text: `${n} × ${a}${sup(n - 1)} = ${n} × ${a ** (n - 1)} = ${answer}` },
      ],
      explanation: `(xⁿ − aⁿ)/(x − a) has the limit na^(n − 1), which here is ${answer}.`,
      answer: whole(answer),
      errors: [
        err(whole(a ** (n - 1)), `Left out the multiplier ${n}.`, 'The form is na^(n − 1).', true),
        err(whole(n * p), `Kept the index at ${n}.`, 'The index falls by 1.'),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; the standard form gives the limit.'),
        err(whole(n * a), 'Multiplied n by a.', 'a is raised to the power n − 1.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const expFormTemplate: Template<McqQuestion> = {
  ...mcqMeta('exponential-form', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 9);
    const m = rng.int(1, 5);
    if (k === m) return null;
    const answer = fr(k, m);
    if (answer === null) return null;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(0, `(e^(${k}x) − 1)/${m === 1 ? 'x' : `(${m}x)`}`)}.`),
      conventions: [STANDARD],
      hints: [`(e^x − 1)/x has the limit 1. Make the bottom match the index by writing ${k}x below.`],
      working: [
        { title: 'Match the index', text: `(${k}/${m}) × (e^(${k}x) − 1)/(${k}x)` },
        { title: 'Use the form', text: `${k}/${m} × 1 = ${val(answer)}` },
      ],
      explanation: `With y = ${k}x, (e^y − 1)/y has the limit 1, and the outside multiplier ${k}/${m} stays.`,
      answer,
      errors: [
        err(whole(1), 'Used the form with the index unmatched.', `The bottom must carry ${k}x before the form gives 1.`, true),
        err(fr(m, k), 'Turned the multiplier upside down.', `The index ${k} goes on top.`),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; the standard form gives the limit.'),
        err(whole(k * m), `Multiplied by the ${m} below.`, `A ${m} below the line divides.`),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const baseFormTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-of-a-number-form', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.pick([2, 3, 5, 6, 7, 10]);
    const k = rng.int(2, 6);
    const inIndex = rng.bool();
    const log = `log_e ${a}`;
    const expr = inIndex ? `(${a}^(${k}x) − 1)/x` : `(${a}^x − 1)/(${k}x)`;
    const answer = inIndex ? `${k} log_e ${a}` : `(log_e ${a})/${k}`;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(0, expr)}.`),
      conventions: [NATURAL, STANDARD],
      hints: ['(a^x − 1)/x has the limit log_e a.'],
      working: inIndex
        ? [
            { title: 'Match the index', text: `${k} × (${a}^(${k}x) − 1)/(${k}x)` },
            { title: 'Use the form', text: answer },
          ]
        : [
            { title: 'Take out the multiplier', text: `(1/${k}) × (${a}^x − 1)/x` },
            { title: 'Use the form', text: answer },
          ],
      explanation: `(a^x − 1)/x has the limit log_e a, here ${log}, and the multiplier ${inIndex ? k : `1/${k}`} stays outside.`,
      answer,
      errors: inIndex
        ? [
            err(log, `Left out the multiplier ${k}.`, `The index carries ${k}x.`, true),
            err(`${a * k}`, 'Multiplied the base by the multiplier, with no logarithm.', 'The base belongs inside log_e.'),
            err(`(log_e ${a})/${k}`, `Divided by ${k}.`, `The ${k} in the index multiplies.`),
            err('1', 'Used the form for e with base a.', 'Only base e gives 1.'),
          ]
        : [
            err(log, `Left out the ${k} below.`, `The denominator is ${k}x.`, true),
            err(`${k} log_e ${a}`, `Multiplied by ${k}.`, `A ${k} below the line divides.`),
            err(`${a}/${k}`, 'Used the base with no logarithm.', 'The limit is log_e a, not a.'),
            err(`1/${k}`, 'Used the form for e with base a.', 'Only base e gives 1.'),
          ],
    });
  }),
  verify: checkPrintedLimit,
};

export const logFormTemplate: Template<McqQuestion> = {
  ...mcqMeta('logarithm-form', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(2, 9);
    const q = rng.int(2, 7);
    if (p === q) return null;
    const answer = fr(p, q);
    if (answer === null) return null;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(0, `[log_e (1 + ${p}x)]/(${q}x)`)}.`),
      conventions: [NATURAL, STANDARD],
      hints: [`[log_e (1 + x)]/x has the limit 1. Write ${p}x below to match.`],
      working: [
        { title: 'Match', text: `(${p}/${q}) × [log_e (1 + ${p}x)]/(${p}x)` },
        { title: 'Use the form', text: `${p}/${q} × 1 = ${val(answer)}` },
      ],
      explanation: `With y = ${p}x the form gives 1, and the multiplier ${p}/${q} stays outside.`,
      answer,
      errors: [
        err(fr(q, p), 'Turned the multiplier upside down.', `${p} comes from the top and ${q} from the bottom.`, true),
        err(whole(1), 'Used the form with the inside unmatched.', `The bottom must carry ${p}x before the form gives 1.`),
        err(fr(1, q), `Left out the ${p} inside the logarithm.`, `The form needs ${p}x below, which brings the ${p} out.`),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; the standard form gives the limit.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const binomialFormTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-of-one-plus-x-form', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([3, 4, 5, 8, 9]);
    const p = rng.int(1, 5);
    const q = rng.int(1, 4);
    if (p === q) return null;
    const answer = fr(p * n, q);
    if (answer === null) return null;
    const inside = p === 1 ? 'x' : `${p}x`;
    const below = q === 1 ? 'x' : `(${q}x)`;
    const outside = q === 1 ? `${p}` : `${p}/${q}`;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(0, `[(1 + ${inside})${sup(n)} − 1]/${below}`)}.`),
      conventions: [STANDARD],
      hints: [`[(1 + x)ⁿ − 1]/x has the limit n as x→0. ${p === 1 ? `Take the ${q} below out as a multiplier 1/${q}.` : `Make the bottom carry ${inside}, the term inside the bracket.`}`],
      working: [
        { title: 'Match the inside', text: `${q === 1 ? outside : `(${outside})`} × [(1 + ${inside})${sup(n)} − 1]/${p === 1 ? 'x' : `(${inside})`}` },
        { title: 'Use the form', text: `${outside} × ${n} = ${val(answer)}` },
      ],
      explanation:
        p === 1
          ? `[(1 + x)${sup(n)} − 1]/x has the limit ${n}, and the ${q} below divides it.`
          : `With y = ${inside}, [(1 + y)${sup(n)} − 1]/y has the limit ${n}, and the multiplier ${outside} stays outside.`,
      answer,
      errors: [
        err(whole(n), `Gave the index ${n} alone, leaving out the multiplier ${outside}.`, p === 1 ? `The ${q} below the line divides the ${n} the form gives.` : `The form gives ${n} only once the bottom carries ${inside}.`, true),
        err(fr(p * (n - 1), q), `Used ${n - 1}, one less than the index, in place of ${n}.`, `The form gives the index itself, n = ${n}; the drop to n − 1 belongs to (xⁿ − aⁿ)/(x − a).`),
        err(fr(q, p * n), 'Turned the result upside down.', `The limit is ${outside} × ${n}, not its reciprocal.`),
        err(whole(0), 'Took 0/0 as 0.', '0/0 has no value; the standard form gives the limit.'),
        err(whole(1), 'Gave 1, the limit of the forms for e and for log_e.', `For a power of (1 + x) the form gives the index, ${n}.`),
        ...(q === 1 ? [] : [err(fr(p * n * q), `Multiplied by the ${q} below.`, `A ${q} below the line divides.`)]),
        err(fr((1 + p) * n, q), `Added the 1 in the bracket to the coefficient of x, using ${1 + p} in place of ${p}.`, `Only the coefficient of x, ${p}, is matched by the bottom; the 1 belongs to the form (1 + y)ⁿ.`),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const expDifferenceTemplate: Template<McqQuestion> = {
  ...mcqMeta('difference-of-exponentials', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(2, 9);
    const q = rng.pick([-7, -5, -4, -3, -2, 1, 2, 3, 4]);
    if (p === q || p === -q) return null;
    const m = rng.int(1, 3);
    const answer = fr(p - q, m);
    if (answer === null) return null;
    const expr = `(${gapPower(p, 1)} − ${gapPower(Math.abs(q), q < 0 ? -1 : 1)})/${m === 1 ? 'x' : `(${m}x)`}`;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(0, expr)}.`),
      conventions: [STANDARD],
      hints: ['Take 1 away and add it back on top, so the top splits into two forms of (e^y − 1).'],
      working: [
        { title: 'Split', text: `[(${gapPower(p, 1)} − 1) − (${gapPower(Math.abs(q), q < 0 ? -1 : 1)} − 1)]/${m === 1 ? 'x' : `(${m}x)`}` },
        { title: 'Use the form', text: `${m === 1 ? '' : '('}${p} − ${q < 0 ? `(${int(q)})` : q}${m === 1 ? '' : `)/${m}`} = ${val(answer)}` },
      ],
      explanation: `(e^(kx) − 1)/x has the limit k, so the two parts give ${p} and ${int(q)}, which subtract${m === 1 ? '' : `, and the ${m} below divides`}.`,
      answer,
      errors: [
        err(fr(p + q, m), 'Added the two indices.', 'The two forms are subtracted.', true),
        err(whole(0), 'Took each part as 1 and subtracted.', 'Each part has the limit of its own index, not 1.'),
        err(fr(p * q, m), 'Multiplied the two indices.', 'The two forms are subtracted.'),
        err(fr(q - p, m), 'Subtracted the indices the wrong way round.', 'The first term comes first.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

// ---------------------------------------------------------------- c6: the number e

export const eLimitTemplate: Template<McqQuestion> = {
  ...mcqMeta('limit-giving-a-power-of-e', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8]);
    const size = Math.abs(k);
    const atInfinity = rng.bool();
    const sign = k < 0 ? '−' : '+';
    const prompt = atInfinity
      ? rich(`Find ${lim('∞', `(1 ${sign} ${size}/x)^x`)}.`)
      : rich(`Find ${lim(0, `(1 ${sign} ${size}x)^(1/x)`)}.`);
    const power = whole(k);
    const big = atInfinity && k > 0;
    const y = big ? `x/${k}` : atInfinity ? `${int(k)}/x` : `${int(k)}x`;
    return exactMcq(rng, {
      prompt,
      conventions: [STANDARD],
      hints: [big ? '(1 + 1/y)^y has the limit e as y grows without end.' : '(1 + y)^(1/y) has the limit e as y→0.'],
      working: [
        { title: 'Match the form', text: `Put y = ${y}, then raise to the power ${int(k)}` },
        { title: 'Use the form', text: `e to the power ${int(k)} = ${ePow(power)}` },
      ],
      explanation: `Inside the form the limit is e, and the leftover power ${int(k)} carries through, so the answer is ${ePow(power)}.`,
      answer: ePow(power),
      errors: [
        err('1', 'Took the bracket as 1, so 1 to any power as 1.', 'The index grows as the bracket closes in on 1, so the limit is not 1.', true),
        err('e', 'Used the form and dropped the power.', `The number ${int(k)} comes through as the index of e.`),
        err(ePow(new Fraction(1, k)), 'Turned the index upside down.', `The index is ${int(k)}, not its reciprocal.`),
        err(`${int(k)}e`, 'Multiplied e by the number.', 'The number is the index of e.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const eIndexTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-of-e-with-a-longer-index', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.int(2, 5);
    const m = rng.int(2, 5);
    if (k === m || k * m > 12) return null;
    const atInfinity = rng.bool();
    const expr = atInfinity ? `(1 + ${k}/x)^(${m}x)` : `(1 + ${k}x)^(${m}/x)`;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim(atInfinity ? '∞' : 0, expr)}.`),
      conventions: [STANDARD],
      hints: ['Split the index so that one part matches the form for e. What is left over multiplies.'],
      working: [
        { title: 'Inner limit', text: `The bracket with its matching index gives e^${k}` },
        { title: 'Outer power', text: `(e^${k})^${m} = e^${k * m}` },
      ],
      explanation: `The form gives e^${k}, and the extra power ${m} multiplies the indices, so the limit is e^${k * m}.`,
      answer: ePow(whole(k * m)),
      errors: [
        err(ePow(whole(k)), `Dropped the ${m} in the index.`, `The whole index is ${m} times longer than the form needs.`, true),
        err(ePow(whole(k + m)), 'Added the two numbers.', 'A power of a power multiplies the indices.'),
        err(ePow(new Fraction(k, m)), `Divided ${k} by ${m}.`, 'A power of a power multiplies the indices.'),
        err(ePow(whole(m)), `Dropped the ${k} in the bracket.`, `The ${k} also comes through to the index.`),
        err(`e^${k ** m}`, `Raised ${k} to the power ${m}.`, `(e^${k})^${m} multiplies the indices: ${k} × ${m}.`),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const eRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('power-of-e-from-a-ratio', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.int(1, 9);
    const q = rng.int(1, 9);
    if (p === q) return null;
    const expr = `[(x + ${p})/(x + ${q})]^x`;
    const answer = ePow(whole(p - q));
    return exactMcq(rng, {
      prompt: rich(`Find ${lim('∞', expr)}.`),
      conventions: [STANDARD],
      hints: ['Divide top and bottom of the bracket by x, so that each becomes a form for e.'],
      working: [
        { title: 'Divide by x', text: `(1 + ${p}/x)^x ÷ (1 + ${q}/x)^x` },
        { title: 'Use the form', text: `${ePow(whole(p))} ÷ ${ePow(whole(q))} = ${answer}` },
      ],
      explanation: `Top and bottom give ${ePow(whole(p))} and ${ePow(whole(q))}, and dividing powers of e subtracts the indices.`,
      answer,
      errors: [
        err('1', 'Took the bracket as 1, so 1 to any power as 1.', 'The index grows as the bracket closes in on 1, so the limit is not 1.', true),
        err(ePow(whole(p + q)), 'Added the indices of e.', 'Dividing powers subtracts the indices.'),
        err(ePow(whole(q - p)), 'Subtracted the indices the wrong way round.', 'The top gives the first index.'),
        err(ePow(new Fraction(p, q)), 'Divided the indices of e.', 'Dividing powers subtracts the indices.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

// ---------------------------------------------------------------- c7: infinity

export const equalDegreesTemplate: Template<McqQuestion> = {
  ...mcqMeta('same-highest-power', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [a, d] = [rng.int(2, 9), rng.int(2, 9)];
    const [b, e] = [rng.pick([-5, -3, 1, 2, 4, 7]), rng.pick([-4, -2, 1, 3, 5, 6])];
    const [c, f] = [rng.pick([-6, -2, 1, 3, 5, 8]), rng.pick([-7, -3, 2, 4, 6, 9])];
    const answer = fr(a, d);
    if (a === d || answer === null) return null;
    return exactMcq(rng, {
      prompt: rich(`Find ${lim('∞', `(${poly([a, b, c])})/(${poly([d, e, f])})`)}.`),
      conventions: ['1/x and 1/x² have the limit 0 as x→∞.'],
      hints: ['Divide every term, top and bottom, by x².'],
      working: [
        { title: 'Divide by x²', text: `(${a}${tail(b, 'x')}${tail(c, 'x²')})/(${d}${tail(e, 'x')}${tail(f, 'x²')})` },
        { title: 'Let x grow', text: `Every term with x below it goes to 0: ${reduced(a, d, answer)}` },
      ],
      explanation: 'When the highest powers match, only their coefficients matter as x grows without end.',
      answer,
      errors: [
        err(fr(c, f), 'Took the ratio of the constant terms.', 'That is the value at x = 0.', true),
        err(fr(b, e), 'Took the ratio of the x coefficients.', 'The x² terms lead as x grows.'),
        err(fr(a + b + c, d + e + f), 'Added all the coefficients.', 'That is the value at x = 1.'),
        err(whole(1), 'Took ∞/∞ as 1.', '∞/∞ has no value; divide by the highest power first.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const compareDegreesTemplate: Template<McqQuestion> = {
  ...mcqMeta('compare-the-highest-powers', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [p, r] = [rng.int(2, 9), rng.int(2, 9)];
    const [q, t] = [rng.pick([-5, -3, 1, 4, 7]), rng.pick([-6, -2, 3, 5, 8])];
    const s = rng.pick([-4, 1, 2, 6]);
    if (p === r) return null;
    const lead = fr(p, r);
    const flip = fr(r, p);
    const consts = fr(q, t);
    if (lead === null || flip === null || consts === null) return null;
    const conv = [FINITE, '1/x and 1/x² have the limit 0 as x→∞.'];
    const hint = 'Divide every term, top and bottom, by the highest power of x in the question.';
    const stop = 'Stopped at the form ∞/∞.';
    const stopWhy = '∞/∞ has no value of its own; divide by the highest power and read the result.';
    const kind = rng.pick(['lower', 'higher', 'equal'] as const);
    if (kind === 'lower') {
      return exactMcq(rng, {
        prompt: rich(`Find ${lim('∞', `(${poly([p, q])})/(${poly([r, s, t])})`)}.`),
        conventions: conv,
        hints: [hint],
        working: [
          { title: 'Divide by x²', text: `(${p}/x${tail(q, 'x²')})/(${r}${tail(s, 'x')}${tail(t, 'x²')})` },
          { title: 'Let x grow', text: `0/${r} = 0` },
        ],
        explanation: 'The bottom has the higher power, so it outgrows the top and the fraction shrinks to 0.',
        answer: whole(0),
        errors: [
          err(lead, 'Took the ratio of the leading coefficients.', 'That works only when the highest powers match.', true),
          err(NO_LIMIT, stop, stopWhy),
          err(consts, 'Took the ratio of the constant terms.', 'That is the value at x = 0.'),
        ],
      });
    }
    if (kind === 'higher') {
      return exactMcq(rng, {
        prompt: rich(`Find ${lim('∞', `(${poly([r, s, t])})/(${poly([p, q])})`)}.`),
        conventions: conv,
        hints: [hint],
        working: [
          { title: 'Divide by x²', text: `(${r}${tail(s, 'x')}${tail(t, 'x²')})/(${p}/x${tail(q, 'x²')})` },
          { title: 'Let x grow', text: `The top nears ${r} and the bottom nears 0, so the value grows without end` },
        ],
        explanation: 'The top has the higher power, so the fraction grows without end and no finite limit exists.',
        answer: NO_LIMIT,
        errors: [
          err(whole(0), 'Compared the powers the wrong way round.', 'A higher power on top makes the fraction grow.', true),
          err(flip, 'Took the ratio of the leading coefficients.', 'That works only when the highest powers match.'),
          err(fr(t, q), 'Took the ratio of the constant terms.', 'That is the value at x = 0.'),
        ],
      });
    }
    return exactMcq(rng, {
      prompt: rich(`Find ${lim('∞', `(${poly([p, 0, 0, q])})/(${poly([r, s, 0, t])})`)}.`),
      conventions: conv,
      hints: [hint],
      working: [
        { title: 'Divide by x³', text: `(${p}${tail(q, 'x³')})/(${r}${tail(s, 'x')}${tail(t, 'x³')})` },
        { title: 'Let x grow', text: reduced(p, r, lead) },
      ],
      explanation: 'The highest powers match, so only their coefficients matter as x grows without end.',
      answer: lead,
      errors: [
        err(NO_LIMIT, stop, stopWhy, true),
        err(whole(0), 'Took ∞/∞ as 0.', '∞/∞ has no value of its own; divide by the highest power and read the result.'),
        err(consts, 'Took the ratio of the constant terms.', 'That is the value at x = 0.'),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

export const zeroBelowTemplate: Template<McqQuestion> = {
  ...mcqMeta('zero-below-or-not', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 9);
    const k = rng.int(2, 9);
    const b = rng.pick([a, a, rng.int(1, 12)]);
    const prompt = rich(`Find ${lim(b, `${k}/(x − ${a})`)}.`);
    const conv = [FINITE];
    const expr = `${k}/(x − ${a})`;
    if (b === a) {
      return exactMcq(rng, {
        prompt,
        conventions: conv,
        hints: [`Try x just above ${a} and just below ${a}.`],
        working: [
          { title: 'Just above', text: `x − ${a} is a tiny positive number, so ${expr} is very large and positive` },
          { title: 'Just below', text: `x − ${a} is a tiny negative number, so ${expr} is very large and negative` },
        ],
        explanation: `The top stays at ${k} while the bottom shrinks to 0, so the values run away in opposite directions and no limit exists.`,
        answer: NO_LIMIT,
        errors: [
          err(whole(0), `Took ${k}/0 as 0.`, 'Dividing by a number close to 0 gives a very large value, not 0.', true),
          err(whole(k), `Took ${k}/0 as ${k}.`, 'Dividing by a number close to 0 gives a very large value.'),
          err(fr(k, a), `Dropped the x and worked out ${k}/${a}.`, `x is close to ${a}, so the bottom is close to 0.`),
        ],
      });
    }
    const answer = fr(k, b - a);
    if (answer === null) return null;
    return exactMcq(rng, {
      prompt,
      conventions: conv,
      hints: [`Check the bottom at x = ${b}. It is not 0, so substitute.`],
      working: [
        { title: 'Bottom', text: `${b} − ${a} = ${int(b - a)}` },
        { title: 'Quotient', text: reduced(k, b - a, answer) },
      ],
      explanation: `The bottom is not 0 at x = ${b}, so the limit is the value there.`,
      answer,
      errors: [
        err(NO_LIMIT, 'Assumed any fraction with x below has no limit.', 'The trouble comes only where the bottom reaches 0.', true),
        err(fr(k, b + a), 'Added below the line.', `The bottom is x − ${a}.`),
        err(fr(b - a, k), 'Turned the fraction upside down.', `The ${k} stays on top.`),
        err(fr(k, a), `Dropped the x and worked out ${k}/${a}.`, `x is close to ${b}, which must be put in.`),
      ],
    });
  }),
  verify: checkPrintedLimit,
};

interface SeriesCase {
  d: number;
  top: string;
  formula: string;
  lead: number;
}

const SERIES: SeriesCase[] = [
  { d: 1, top: '1 + 2 + 3 + … + n', formula: 'n(n + 1)/2', lead: 2 },
  { d: 2, top: '1² + 2² + 3² + … + n²', formula: 'n(n + 1)(2n + 1)/6', lead: 3 },
  { d: 3, top: '1³ + 2³ + 3³ + … + n³', formula: '[n(n + 1)/2]²', lead: 4 },
];

export const seriesTemplate: Template<McqQuestion> = {
  ...mcqMeta('limit-of-a-sum', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = rng.pick(SERIES);
    const p = rng.int(c.d === 2 ? 2 : 1, 5);
    const below = `${p === 1 ? '' : p}n${sup(c.d + 1)}`;
    const answer = fr(1, c.lead * p);
    if (answer === null) return null;
    const specific =
      c.d === 1
        ? err(fr(1, p), 'Left out the 2 in the sum formula.', 'The sum is n(n + 1)/2, so the leading term is n²/2.', true)
        : c.d === 2
          ? err(fr(1, 6 * p), 'Lost the 2 from 2n + 1.', 'n × n × 2n is 2n³, which over 6 gives n³/3.', true)
          : err(fr(1, 2 * p), 'Forgot to square the 2.', 'The sum is n²(n + 1)²/4, so the leading term is n⁴/4.', true);
    return exactMcq(rng, {
      prompt: rich(`Find ${lim('∞', `(${c.top})/${p === 1 ? below : `(${below})`}`, '', 'n')}.`),
      conventions: [`The sum on top is ${c.formula}.`],
      hints: ['Put the sum formula on top, then divide top and bottom by the highest power of n.'],
      working: [
        { title: 'Use the sum', text: `Top = ${c.formula}` },
        { title: 'Leading term', text: `The top behaves like n${sup(c.d + 1)}/${c.lead}` },
        { title: 'Divide', text: `(1/${c.lead}) ÷ ${p} = ${val(answer)}` },
      ],
      explanation: `The sum grows like n${sup(c.d + 1)}/${c.lead}, the same power as below, so the limit is the ratio of the coefficients.`,
      answer,
      errors: [
        specific,
        err(whole(0), 'Took each term over the bottom as 0.', 'The number of terms grows too, so the sum of the small terms does not vanish.'),
        err(fr(c.lead, p), 'Turned the leading coefficient upside down.', `The coefficient is 1/${c.lead}, not ${c.lead}.`),
        err(fr(1, c.lead), `Left out the ${p} below.`, `The bottom is ${p}n${sup(c.d + 1)}, so 1/${c.lead} is divided by ${p}.`),
      ],
    });
  }),
  verify(q) {
    const m = /lim n→∞ \((.+?) \+ … \+ n([²³]?)\)\/\(?(\d*)n[²³⁴]\)?/.exec(q.prompt.text);
    if (m === null) return false;
    const d = m[2] === '²' ? 2 : m[2] === '³' ? 3 : 1;
    const p = m[3] === '' ? 1 : Number(m[3]);
    const N = 20000;
    let sum = 0;
    for (let i = 1; i <= N; i++) sum += i ** d;
    const v = sum / (p * N ** (d + 1));
    const a = parse(answerText(q))(0);
    return Math.abs(a - v) < 1e-3 && answerStates(q, a) && same(a, 1 / ((d + 1) * p));
  },
};
