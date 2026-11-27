/**
 * Q10 infinite geometric progression templates (c6): the sum to infinity, when it exists, recurring
 * decimals, the ratio from the sum, and a bouncing ball. Each verify adds the terms one by one until
 * they are negligible, instead of using a ÷ (1 − r).
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import { addForEver, gpTerms } from './Q10.math';
import {
  COUNT,
  FOR_EVER,
  GP_RULE,
  METRES,
  answerText,
  answerValue,
  cellsOf,
  count,
  err,
  frac,
  lcm,
  mcqMeta,
  numbersIn,
  numericMcq,
  person,
  readSigned,
  seqIn,
  seqText,
  textMcq,
  wholeSlips,
  withRetries,
  type McqBody,
} from './Q10.shared';

const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));

// ---------------------------------------------------------------- c6: sum to infinity

/** Positive ratios below 1 (not ½, where a ÷ r would equal the answer). */
const RATIOS: [number, number][] = [
  [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5],
];

export const infiniteSumTemplate: Template<McqQuestion> = {
  ...mcqMeta('infinite-gp-sum', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick(RATIOS);
    const unit = [q * q, q - p, q + p, p].reduce(lcm, 1);
    const m = rng.int(1, Math.max(1, Math.floor(5000 / unit)));
    const a = unit * m;
    const r = p / q;
    const shown = gpTerms(a, r, 3).map((x) => Math.round(x));
    const ans = (a * q) / (q - p);
    const text = rng.pick([
      `What is the sum to infinity of the geometric progression ${seqText(shown)}?`,
      `The geometric progression ${seqText(shown)} goes on for ever. What is the sum of all its terms?`,
      `${person(rng)} keeps adding the terms of the geometric progression ${seqText(shown)} without end. What total do the sums approach?`,
    ]);
    const oneMinus = frac(q - p, q);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE, FOR_EVER],
      hints: ['When −1 < r < 1, the sum to infinity is a ÷ (1 − r).', `Here r = ${frac(p, q)}.`],
      working: [
        { title: 'Ratio', text: `r = ${count(shown[1] ?? 0)} ÷ ${count(a)} = ${frac(p, q)}, so 1 − r = ${oneMinus}` },
        { title: 'Sum to infinity', text: `${count(a)} ÷ ${oneMinus} = ${count(ans)}` },
      ],
      explanation: `The terms shrink by a factor of ${frac(p, q)} each time, so the sums approach ${count(a)} ÷ ${oneMinus} = ${count(ans)}.`,
      answer: ans,
      errors: wholeSlips([
        err(a / r, 'Divided by r instead of 1 − r.', `The sum to infinity is a ÷ (1 − r), and 1 − r = ${oneMinus}.`, true),
        err(a / (1 + r), 'Used 1 + r instead of 1 − r.', `r is positive here, so 1 − r = ${oneMinus}.`),
        err((a * r) / (1 - r), 'Left out the first term.', `a ÷ (1 − r) starts from the first term, ${count(a)}.`),
        err(shown.reduce((s, x) => s + x, 0), 'Added only the three terms shown.', 'The terms go on for ever; their sum keeps growing towards a ÷ (1 − r).'),
      ]),
      format: COUNT,
    });
  }),
  verify(q) {
    const terms = seqIn(q.prompt.text);
    if (terms.length < 3) return false;
    return close(answerValue(q), addForEver(terms[0] ?? 0, (terms[1] ?? 0) / (terms[0] ?? 1)));
  },
};

/** Ratios for the progression that does have a sum to infinity. */
const SUMMABLE: [number, number][] = [[1, 2], [1, 3], [2, 3], [3, 4], [-1, 2], [-1, 3], [-2, 3]];

export const sumExistsTemplate: Template<McqQuestion> = {
  ...mcqMeta('infinite-sum-exists', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick(SUMMABLE);
    const m = rng.int(1, 6);
    const good = gpTerms(m * q * q, p / q, 3).map((x) => Math.round(x));
    const c = rng.int(2, 3);
    const b = rng.int(1, 9);
    const negative = gpTerms(b, -c, 3);
    const e = rng.int(3, 20);
    const constant = [e, e, e];
    const s = rng.int(2, 5);
    const f = rng.int(1, 4);
    const upside = [f * s * s, f * s * (s + 1), f * (s + 1) * (s + 1)];
    const show = (xs: number[]) => seqText(xs);
    const text = rng.pick([
      'Which of these geometric progressions has a sum to infinity?',
      'Only one of these geometric progressions, continued for ever, adds up to a finite total. Which one?',
    ]);
    const errors: CommonError<string>[] = [
      err(show(negative), `Took r = −${c} as less than 1.`, `A sum to infinity needs −1 < r < 1; here r = −${c}, so the terms grow in size.`, true),
      err(show(constant), 'Took r = 1 as allowed.', 'With r = 1 every term is the same, so the sums grow without limit.'),
      err(show(upside), 'Worked out the ratio as first term ÷ second term.', `r = second ÷ first = ${frac(s + 1, s)}, which is more than 1.`),
    ];
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE, FOR_EVER],
      hints: ['A GP has a sum to infinity only when −1 < r < 1.', 'r = second term ÷ first term.'],
      working: [{ title: 'Ratios', text: `${show(good)}: r = ${frac(p, q)}, which lies between −1 and 1.` }],
      explanation: `Only ${show(good)} has −1 < r < 1 (r = ${frac(p, q)}), so only its terms shrink fast enough to add up to a finite total.`,
      correct: show(good),
      errors,
    });
  }),
  verify(q) {
    const fits = q.options.filter((o) => {
      const [x, y] = numbersIn(o.text);
      return x !== undefined && y !== undefined && x !== 0 && Math.abs(y / x) < 1;
    });
    return fits.length === 1 && fits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c6: recurring decimals

export const recurringDecimalTemplate: Template<McqQuestion> = {
  ...mcqMeta('recurring-decimal', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const pure = rng.bool();
    if (pure) {
      const x = rng.int(0, 9);
      const y = rng.int(1, 9);
      if (x === y) return null;
      const n = 10 * x + y;
      const block = `${x}${y}`;
      const shown = `0.${block}${block}${block}…`;
      return textMcq(rng, {
        prompt: rich(`Write ${shown} as a fraction in its lowest terms.`, [table(['Decimal', 'Digits before the repeat', 'Repeating block'], [[shown, '—', block]])]),
        conventions: [`The block ${block} repeats for ever.`],
        hints: [`${shown} = ${n}/100 + ${n}/10,000 + …, a GP with r = 1/100.`, 'Sum to infinity = a ÷ (1 − r).'],
        working: [
          { title: 'As a GP', text: `a = ${n}/100, r = 1/100` },
          { title: 'Sum to infinity', text: `(${n}/100) ÷ (99/100) = ${n}/99${frac(n, 99) === `${n}/99` ? '' : ` = ${frac(n, 99)}`}` },
        ],
        explanation: `Each block is worth one hundredth of the block before, so the decimal is (${n}/100) ÷ (1 − 1/100) = ${frac(n, 99)}.`,
        correct: frac(n, 99),
        errors: [
          err(frac(n, 100), `Treated it as the ending decimal 0.${block}.`, 'The block repeats for ever, so the infinite GP must be summed.', true),
          err(frac(n, 90), 'Used 90 instead of 99.', `A two-digit repeating block sits over 99, from 1 − 1/100 = 99/100.`),
          err(frac(n, 999), 'Used 999 for a two-digit block.', 'Three nines belong to a three-digit repeating block.'),
        ],
      });
    }
    const a = rng.int(1, 9);
    const b = rng.int(1, 8);
    if (a === b) return null;
    const shown = `0.${a}${b}${b}${b}…`;
    return textMcq(rng, {
      prompt: rich(`Write ${shown} as a fraction in its lowest terms.`, [table(['Decimal', 'Digits before the repeat', 'Repeating block'], [[shown, String(a), String(b)]])]),
      conventions: [`The digit ${b} repeats for ever after the first digit ${a}.`],
      hints: [`${shown} = ${a}/10 + ${b}/100 + ${b}/1,000 + …; after ${a}/10 the terms form a GP with r = 1/10.`, 'Sum the GP part with a ÷ (1 − r), then add the first part.'],
      working: [
        { title: 'Repeating part', text: `(${b}/100) ÷ (9/10) = ${b}/90` },
        { title: 'Whole decimal', text: `${a}/10 + ${b}/90 = ${9 * a + b}/90${frac(9 * a + b, 90) === `${9 * a + b}/90` ? '' : ` = ${frac(9 * a + b, 90)}`}` },
      ],
      explanation: `The repeating ${b}s are a GP worth ${b}/90; with ${a}/10 in front the decimal is ${frac(9 * a + b, 90)}.`,
      correct: frac(9 * a + b, 90),
      errors: [
        err(frac(10 * a + b, 99), 'Treated both digits as repeating.', `Only ${b} repeats; ${a} appears once.`, true),
        err(frac(10 * a + b, 90), `Did not take off the non-repeating digit.`, `The numerator is ${10 * a + b} − ${a} = ${9 * a + b}.`),
        err(frac(9 * a + 10 * b, 90), 'Started the repeating part one place too early.', `The first ${b} is in the hundredths place: ${b}/100, not ${b}/10.`),
      ],
    });
  }),
  verify(q) {
    const [, before, block] = cellsOf(q);
    if (before === undefined || block === undefined) return false;
    const len = block.length;
    const lead = before === '—' ? 0 : Number(before) / 10;
    const start = before === '—' ? Number(block) / 10 ** len : Number(block) / 10 ** (len + 1);
    const value = lead + addForEver(start, 1 / 10 ** len);
    return close(readSigned(answerText(q)), value) && q.options.filter((o) => close(readSigned(o.text), value)).length === 1;
  },
};

// ---------------------------------------------------------------- c6: the ratio from the sum

const RATIO_CHOICES: [number, number][] = [[1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [-1, 2], [-1, 3], [-1, 4], [-2, 3]];

export const infiniteRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('infinite-gp-ratio', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick(RATIO_CHOICES);
    const step = q - p;
    const m = rng.int(1, Math.floor(400 / step));
    const a = step * m;
    const sum = q * m;
    const text = rng.pick([
      `A geometric progression has first term ${count(a)} and sum to infinity ${count(sum)}. What is its common ratio?`,
      `The sum to infinity of a geometric progression is ${count(sum)}, and its first term is ${count(a)}. Find the common ratio.`,
    ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [GP_RULE, FOR_EVER],
      hints: ['Sum to infinity = a ÷ (1 − r).', 'So 1 − r = a ÷ sum, and r = 1 − a ÷ sum.'],
      working: [
        { title: '1 − r', text: `${count(a)} ÷ ${count(sum)} = ${frac(a, sum)}` },
        { title: 'r', text: `1 − ${frac(a, sum)} = ${frac(p, q)}` },
      ],
      explanation: `With r = ${frac(p, q)}, a ÷ (1 − r) = ${count(a)} ÷ ${frac(q - p, q)} = ${count(sum)}, as given.`,
      correct: frac(p, q),
      errors: [
        err(frac(a, sum), 'Took r = a ÷ sum.', 'a ÷ sum is 1 − r; r is 1 minus it.', true),
        err(frac(a - sum, sum), 'Took r = a ÷ sum − 1, which reverses the sign.', 'From 1 − r = a ÷ sum, r = 1 − a ÷ sum.'),
        err(frac(sum - a, a), 'Divided by the first term instead of the sum.', 'r = (sum − a) ÷ sum.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = readSigned(/first term (?:is )?(\d[\d,]*)/.exec(t)?.[1]);
    const sum = readSigned(/infinity (?:of a geometric progression )?(?:is )?(\d[\d,]*)/.exec(t)?.[1]);
    const r = readSigned(answerText(q));
    return Math.abs(r) < 1 && close(addForEver(a, r), sum);
  },
};

// ---------------------------------------------------------------- c6: a bouncing ball

const BOUNCE: [number, number][] = [[1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5]];

export const bouncingBallTemplate: Template<McqQuestion> = {
  ...mcqMeta('bouncing-ball', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [p, q] = rng.pick(BOUNCE);
    const unit = lcm(q - p, q);
    const h = unit * rng.int(1, Math.max(1, Math.floor(60 / unit)));
    if (h < 4) return null;
    const ans = (h * (q + p)) / (q - p);
    const who = person(rng);
    const text = rng.pick([
      `A ball is dropped from a height of ${h} m. Each time it hits the ground it rises to ${frac(p, q)} of the height it fell from. What total distance does it travel before it comes to rest?`,
      `${who} drops a rubber ball from a balcony ${h} m above the ground. After each bounce it rises to ${frac(p, q)} of the height of its last fall. Find the total distance it travels up and down.`,
    ]);
    const errors = [
      err((h * q) / (q - p), 'Counted each rebound height once.', 'After every rise the ball falls the same height again, so each rebound height is travelled twice.', true),
      err((2 * h * q) / (q - p), 'Counted the first drop twice as well.', `The ball does not rise to ${h} m before the first drop.`),
      err((2 * h * p) / (q - p), 'Left out the first drop.', `The ${h} m fall at the start is part of the distance.`),
    ];
    const once = h + 2 * h * (p / q);
    if (isWhole(once)) errors.push(err(once, 'Stopped after the first rebound.', 'The ball keeps bouncing, each time to a smaller height.'));
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['The ball moves straight up and down, and the bounces go on for ever, getting smaller.'],
      hints: [`Rebound heights: ${h} × ${frac(p, q)}, ${h} × (${frac(p, q)})², …, a GP with r = ${frac(p, q)}.`, 'Each rebound height is travelled twice: up and down.'],
      working: [
        { title: 'Rebound heights', text: `${count((h * p) / q)} ÷ (1 − ${frac(p, q)}) = ${count((h * p) / (q - p))} m in all` },
        { title: 'Total distance', text: `${h} + 2 × ${count((h * p) / (q - p))} = ${count(ans)} m` },
      ],
      explanation: `The ball falls ${h} m once and then travels every rebound height twice; the rebounds add up to ${count((h * p) / (q - p))} m, so the total is ${count(ans)} m.`,
      answer: ans,
      errors: wholeSlips(errors),
      format: METRES,
    });
  }),
  verify(q) {
    const nums = numbersIn(q.prompt.text);
    const h = nums[0];
    const r = nums[1];
    if (h === undefined || r === undefined) return false;
    let distance = h;
    let height = h;
    for (let k = 0; k < 10000 && height > 1e-12; k++) {
      height *= r;
      distance += 2 * height;
    }
    return Math.abs(answerValue(q) - distance) < 1e-6;
  },
};
