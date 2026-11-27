/**
 * Q02 logarithm-table templates (c7): characteristic and mantissa, the bar form, antilogarithms and
 * counting digits with a logarithm. Numbers are held as digit strings so a decimal point never
 * picks up floating-point noise. Each verify rebuilds the result from the printed figures; the
 * digit-counting verify multiplies the power out exactly with big integers.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  BAR,
  BASE_10,
  USE_GIVEN,
  answerText,
  answerVal,
  err,
  mcqMeta,
  numIn,
  pow,
  textMcq,
  val,
  valueMcq,
  whole,
  withRetries,
  type McqBody,
} from './Q02.shared';

/**
 * A logarithm with a positive mantissa: '3.6250', or '−2 + 0.6250' for a negative characteristic.
 * The bar of printed tables is not used: the app's font has no anchor for a combining macron on 1
 * or on 4 to 9, so the bar lands on the decimal point and an option would misread as positive.
 */
export function barForm(c: number, mantissa: string): string {
  return c < 0 ? `−${-c} + 0.${mantissa}` : `${c}.${mantissa}`;
}

/** The value of a text written by `barForm`. */
export function readBar(s: string): number {
  const neg = /^−(\d+) \+ 0\.(\d+)$/.exec(s);
  if (neg) return -Number(neg[1]) + Number(`0.${neg[2] ?? ''}`);
  return /^\d+\.\d+$/.test(s) ? Number(s) : NaN;
}

/** The four significant digits `digits` placed so that the logarithm has characteristic `c`: 2936 at 2 is 293.6. */
export function placed(digits: number, c: number): string {
  const d = String(digits);
  if (c >= d.length - 1) return d + '0'.repeat(c - d.length + 1);
  if (c >= 0) return `${d.slice(0, c + 1)}.${d.slice(c + 1)}`;
  return `0.${'0'.repeat(-c - 1)}${d}`;
}

/** Four significant digits with no 0 at the end, so every placed number shows them all. */
const fourDigits = (rng: { int(a: number, b: number): number }) => rng.int(1001, 9999);

export const characteristicTemplate: Template<McqQuestion> = {
  ...mcqMeta('read-the-characteristic', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const d = fourDigits(rng);
    if (d % 10 === 0) return null;
    const c = rng.pick([1, 2, 3, 4, 5, -1, -2, -3, -4]);
    const shown = placed(d, c);
    const big = c >= 0;
    const zeros = -c - 1;
    return valueMcq(rng, {
      prompt: rich(`What is the characteristic of log ${shown}?`),
      conventions: [BASE_10, 'The characteristic is the whole-number part of the logarithm when the decimal part is kept positive.'],
      hints: big ? ['Count the digits before the decimal point and take one less.'] : ['Count the zeros just after the decimal point and add one; the result is negative.'],
      working: [
        big
          ? { title: 'Digits before the point', text: `${c + 1} digits, so the characteristic is ${c + 1} − 1 = ${c}` }
          : { title: 'Zeros after the point', text: `${zeros} ${zeros === 1 ? 'zero' : 'zeros'}, so the characteristic is −(${zeros} + 1) = ${val(whole(c))}` },
      ],
      explanation: big
        ? `${shown} lies between ${pow(10, c)} and ${pow(10, c + 1)}, so its logarithm is ${c} and a decimal.`
        : `${shown} lies between ${pow(10, c)} and ${pow(10, c + 1)}, so its logarithm is ${val(whole(c))} plus a positive decimal.`,
      answer: whole(c),
      errors: big
        ? [
            err(whole(c + 1), 'Gave the number of digits.', 'The characteristic is one less than the digits before the decimal point.', true),
            err(whole(-c), 'Made the characteristic negative.', 'A number above 1 has a logarithm above 0.'),
            err(whole(c - 1), 'Took off 2 instead of 1.', 'The characteristic is one less than the number of digits.'),
          ]
        : [
            err(whole(-zeros), 'Gave the number of zeros as it stands.', 'The characteristic is numerically one more than the number of zeros.', true),
            err(whole(-c), 'Left out the minus sign.', 'A number below 1 has a negative characteristic.'),
            err(whole(c - 1), 'Added 2 to the number of zeros.', 'The characteristic is numerically one more than the number of zeros.'),
          ],
    });
  }, 30),
  verify(q) {
    const n = Number(/log ([\d.]+)\?/.exec(q.prompt.text)?.[1]);
    return answerVal(q)?.eq(whole(Math.floor(Math.log10(n)))) === true;
  },
};

/** A mantissa to four places for digits d.ddd: an honest table entry. */
const mantissaOf = (digits: number) => (Math.log10(digits / 1000)).toFixed(4).slice(2);

export const shiftPointTemplate: Template<McqQuestion> = {
  ...mcqMeta('same-digits-same-mantissa', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.int(1001, 9999);
    if (d % 10 === 0) return null;
    const mant = mantissaOf(d);
    if (mant.startsWith('0') || mant.endsWith('0')) return null;
    const c0 = rng.pick([0, 1, 2, 3]);
    const c = rng.pick([-1, -2, -3, -4, 0, 1, 2, 3, 4]);
    if (c === c0) return null;
    const correct = barForm(c, mant);
    const neg = c < 0;
    return textMcq(rng, {
      prompt: rich(`Given log ${placed(d, c0)} = ${barForm(c0, mant)}, find log ${placed(d, c)}.`),
      conventions: [BASE_10, BAR],
      hints: ['The same digits give the same mantissa.', 'Only the characteristic changes with the place of the decimal point.'],
      working: [
        { title: 'Mantissa', text: `Same digits, so the mantissa stays .${mant}` },
        { title: 'Characteristic', text: `${placed(d, c)} has characteristic ${val(whole(c))}` },
      ],
      explanation: `Moving the decimal point changes only the characteristic, so the logarithm is ${correct}.`,
      correct,
      errors: neg
        ? [
            err(`−${-c}.${mant}`, 'Put the minus sign on the whole logarithm.', `Only the characteristic is negative; the mantissa 0.${mant} stays positive.`, true),
            err(barForm(c + 1, mant), 'Took the number of zeros as the characteristic.', 'The characteristic is numerically one more than the number of zeros.'),
            err(`${-c}.${mant}`, 'Dropped the minus sign of the characteristic.', 'A number below 1 has a negative characteristic.'),
          ]
        : [
            err(barForm(c + 1, mant), 'Gave the number of digits as the characteristic.', 'The characteristic is one less than the digits before the point.', true),
            err(barForm(c === 0 ? -1 : -c, mant), 'Made the characteristic negative.', 'A number above 1 has a positive logarithm.'),
            err(barForm(c0, mant), 'Kept the given characteristic.', 'The characteristic follows the place of the decimal point, which has moved.'),
            err(`${c + 2}.${mant}`, 'Added 1 to the number of digits.', 'The characteristic is one less than the digits before the point.'),
          ],
    });
  }, 40),
  verify(q) {
    const m = /Given log ([\d.]+) = \S+, find log ([\d.]+)\./.exec(q.prompt.text);
    const given = /= (\S+), find/.exec(q.prompt.text)?.[1] ?? '';
    if (!m) return false;
    // Shift the given logarithm by the power of ten between the two numbers.
    const shift = Math.round(Math.log10(Number(m[2]) / Number(m[1])));
    return Math.abs(readBar(answerText(q)) - (readBar(given) + shift)) < 1e-6;
  },
};

export const antilogTemplate: Template<McqQuestion> = {
  ...mcqMeta('antilogarithm', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const d = rng.int(1001, 9999);
    if (d % 10 === 0) return null;
    const mant = mantissaOf(d);
    if (mant.startsWith('0')) return null;
    const m = Number(`0.${mant}`);
    const form = rng.pick(['positive', 'bar', 'minus'] as const);
    const c = form === 'positive' ? rng.int(1, 4) : -rng.int(1, 4);
    const text = form === 'minus' ? `−${(-c - m).toFixed(4)}` : barForm(c, mant);
    const correct = placed(d, c);
    const given = `antilog 0.${mant} = ${placed(d, 0)}`;
    return textMcq(rng, {
      prompt: rich(`Given ${given}, find the number whose logarithm is ${text}.`),
      conventions: [BASE_10, BAR],
      hints:
        form === 'minus'
          ? [`Make the decimal part positive: subtract from the next whole number down.`, 'Then read the characteristic.']
          : ['The mantissa fixes the digits; the characteristic fixes the decimal point.'],
      working: [
        ...(form === 'minus' ? [{ title: 'Positive mantissa', text: `${text} = ${barForm(c, mant)}` }] : []),
        { title: 'Digits', text: `Mantissa .${mant} gives the digits ${d}` },
        { title: 'Decimal point', text: `Characteristic ${val(whole(c))}, so the number is ${correct}` },
      ],
      explanation: `The mantissa gives the digits ${d} and the characteristic ${val(whole(c))} places the point: ${correct}.`,
      correct,
      errors:
        form === 'positive'
          ? [
              err(placed(d, c - 1), 'Took the characteristic as the number of digits.', `Characteristic ${c} means ${c + 1} digits before the point.`, true),
              err(placed(d, c + 1), 'Put one digit too many before the point.', `Characteristic ${c} means ${c + 1} digits before the point.`),
              err(placed(d, -c), 'Read the characteristic as negative.', 'A positive characteristic gives a number above 1.'),
            ]
          : [
              err(placed(d, c + 1), form === 'minus' ? `Took the characteristic as ${val(whole(c + 1))}, the whole part as printed.` : `Took the characteristic as ${val(whole(c + 1))}.`, form === 'minus' ? `The decimal part is made positive first, which moves the characteristic down to ${val(whole(c))}.` : `Characteristic ${val(whole(c))} means ${-c - 1} zeros after the point.`, true),
              err(placed(d, c - 1), 'Used one zero too many.', `Characteristic ${val(whole(c))} means ${-c - 1} zeros after the point.`),
              err(placed(d, -c), 'Read the characteristic as positive.', 'A negative characteristic gives a number below 1.'),
            ],
    });
  }, 30),
  verify(q) {
    const m = /whose logarithm is (.+)\.$/.exec(q.prompt.text);
    const raw = m?.[1] ?? '';
    const lg = /^−\d+\.\d+$/.test(raw) ? -Number(raw.slice(1)) : readBar(raw);
    const a = Number(answerText(q).replace(/,/g, ''));
    return Math.abs(Math.log10(a) - lg) < 0.0003;
  },
};

const BASES = [[2, '0.3010'], [3, '0.4771'], [7, '0.8451']] as const;

export const digitsTemplate: Template<McqQuestion> = {
  ...mcqMeta('digits-from-the-characteristic', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [a, l] = rng.pick(BASES);
    const n = rng.int(11, 80);
    const product = n * Number(l);
    const trueProduct = n * Math.log10(a);
    const c = Math.floor(product);
    const part = product - c;
    if (part < 0.02 || part > 0.98 || Math.floor(trueProduct) !== c) return null;
    const P = product.toFixed(4);
    const digitsForm = rng.bool(0.6);
    if (digitsForm) {
      return valueMcq(rng, {
        prompt: rich(`Given log ${a} = ${l}, how many digits does ${pow(a, n)} have?`),
        conventions: [BASE_10, USE_GIVEN],
        hints: [`log ${pow(a, n)} = ${n} log ${a}.`, 'The digits are the characteristic plus 1.'],
        working: [
          { title: 'Logarithm', text: `${n} × ${l} = ${P}` },
          { title: 'Characteristic', text: `${c}, so there are ${c} + 1 = ${c + 1} digits` },
        ],
        explanation: `The logarithm is ${P}, whose characteristic is ${c}, so the number has ${c + 1} digits.`,
        answer: whole(c + 1),
        errors: [
          err(whole(c), 'Stopped at the characteristic.', 'A number with characteristic c has c + 1 digits.', true),
          err(whole(c + 2), 'Rounded the logarithm up, then added 1.', `Only the whole part ${c} is used, so the decimal part is dropped, not rounded.`),
          err(whole(n), 'Took one digit for each factor.', `The product grows more slowly than that: log tells the size.`),
        ],
      });
    }
    return valueMcq(rng, {
      prompt: rich(`Given log ${a} = ${l}, how many zeros come just after the decimal point when ${pow(a, -n)} is written as a decimal?`),
      conventions: [BASE_10, USE_GIVEN],
      hints: [`log ${pow(a, -n)} = −${n} log ${a}.`, 'Make the decimal part positive, then read the characteristic.'],
      working: [
        { title: 'Logarithm', text: `−${n} × ${l} = −${P}` },
        { title: 'Positive mantissa', text: `−${P} = −${c + 1} + ${(1 - part).toFixed(4)}` },
        { title: 'Zeros', text: `Characteristic −${c + 1} means ${c} zeros just after the point` },
      ],
      explanation: `The logarithm is −${P}; its characteristic is −${c + 1}, which is one more in size than the number of zeros, so there are ${c} zeros.`,
      answer: whole(c),
      errors: [
        err(whole(c + 1), 'Gave the size of the characteristic.', 'The number of zeros is one less than the size of the characteristic.', true),
        err(whole(c - 1), `Took the characteristic as −${c}.`, `The decimal part must be made positive first, which gives −${c + 1}.`),
        err(whole(n), 'Took one zero for each factor.', 'The logarithm gives the size of the number.'),
      ],
    });
  }, 40),
  verify(q) {
    const a = numIn(q.prompt.text, /log (\d) =/);
    const ans = answerVal(q)?.toNumber();
    if (ans === undefined) return false;
    const digits = /how many digits does \d(\S+) have/.exec(q.prompt.text);
    if (digits) {
      const n = /does \d(\S+) have/.exec(q.prompt.text)?.[1] ?? '';
      return String(BigInt(a) ** BigInt(unsupN(n))).length === ans;
    }
    const n = /when \d⁻(\S+) is written/.exec(q.prompt.text)?.[1] ?? '';
    // 1/aⁿ: scale by 10^k and count how far the first digit sits from the point.
    const p = BigInt(a) ** BigInt(unsupN(n));
    const k = String(p).length;
    const first = (10n ** BigInt(k + 2)) / p;
    return k + 2 - String(first).length === ans;
  },
};

function unsupN(s: string): number {
  return [...s].reduce((v, c) => v * 10 + '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c), 0);
}
