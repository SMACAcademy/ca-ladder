/**
 * Q25 templates on the regression coefficients: finding them (c2) and their properties (c3). Each
 * verify reads the printed figures back and works by another route: through the covariance where
 * the generator used r and the standard deviations, through Σx² ÷ n − x̄² where it used deviations,
 * or through r where it used the ratio of the coefficients.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { figureMcq, roundSafe, textMcq, withRetries, type McqBody } from '../shared/objective';
import {
  DECIMALS,
  DP2,
  EXACT,
  NOTATION,
  SIGNED2,
  answerText,
  decimalPair,
  err,
  exactAt,
  fig,
  fixed,
  gcd,
  identify,
  lineText,
  linesIn,
  mcqMeta,
  num,
  paren,
  scene,
  showsSigned,
  showsText,
  signSlip,
  sum,
  valueOf,
  xOnY,
  yOnX,
  type Frac,
} from './Q25.shared';

const RS = [0.25, 0.3, 0.4, 0.45, 0.5, 0.6, 0.64, 0.7, 0.75, 0.8, 0.85, 0.9] as const;

// ---------------------------------------------------------------- c2: byx or bxy from r and the standard deviations

export const coefficientFromRTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-r-and-sds', 'c2', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const r = s.sign * rng.pick(RS);
    const sx = rng.int(2, 15);
    const sy = rng.int(2, 15);
    if (sx === sy) return null;
    const yx = rng.bool();
    const answer = yx ? (r * sy) / sx : (r * sx) / sy;
    const other = yx ? (r * sx) / sy : (r * sy) / sx;
    if (roundSafe(answer, 2) === null) return null;
    const name = yx ? 'the regression coefficient of y on x (byx)' : 'the regression coefficient of x on y (bxy)';
    const formula = yx ? 'byx = r × σy ÷ σx' : 'bxy = r × σx ÷ σy';
    const [top, bottom] = yx ? [sy, sx] : [sx, sy];
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The correlation coefficient is r = ${fig(r)}, with σx = ${sx} and σy = ${sy}. Find ${name}.`),
      conventions: [NOTATION, DP2],
      hints: [yx ? 'The coefficient of y on x puts σy, the spread of the variable being estimated, on top.' : 'The coefficient of x on y puts σx, the spread of the variable being estimated, on top.', formula],
      working: [{ title: yx ? 'byx' : 'bxy', text: `${fig(r)} × ${top} ÷ ${bottom} = ${fixed(answer)}` }],
      explanation: `${formula} = ${fig(r)} × ${top} ÷ ${bottom} = ${fixed(answer)}. The coefficient takes the sign of r.`,
      answer,
      errors: [
        err(other, yx ? 'Used σx ÷ σy, which gives bxy.' : 'Used σy ÷ σx, which gives byx.', `For ${yx ? 'y on x' : 'x on y'} the standard deviation of ${yx ? 'y' : 'x'} goes on top.`, true),
        err(top / bottom, 'Left out r.', 'The ratio of the standard deviations is multiplied by r.'),
        err(r * sx * sy, 'Multiplied r by both standard deviations: that is the covariance.', 'The coefficient divides the covariance by the variance of one variable.'),
        err(r, 'Took the regression coefficient to be r itself.', 'A regression coefficient equals r only when σx = σy.'),
        ...signSlip(answer, 'r'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const r = valueOf(t, 'r');
    const sx = valueOf(t, 'σx');
    const sy = valueOf(t, 'σy');
    const cov = r * sx * sy;
    return showsSigned(q, t.includes('(byx)') ? cov / (sx * sx) : cov / (sy * sy));
  },
};

// ---------------------------------------------------------------- c3: one coefficient from r and the other

export const otherCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('other-coefficient-from-r', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const r = s.sign * rng.pick([0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]);
    const b = s.sign * rng.pick(DECIMALS);
    const answer = (r * r) / b;
    if (Math.abs(answer) > 4 || roundSafe(answer, 2) === null) return null;
    const givenYx = rng.bool();
    const [given, wanted] = givenYx ? ['byx', 'bxy'] : ['bxy', 'byx'];
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The correlation coefficient is r = ${fig(r)} and ${given} = ${fig(b)}. Find ${wanted}.`),
      conventions: [NOTATION, DP2],
      hints: ['The product of the two regression coefficients is r².', `${wanted} = r² ÷ ${given}.`],
      working: [
        { title: 'r²', text: `(${fig(r)})² = ${fig(r * r, 4)}` },
        { title: wanted, text: `${fig(r * r, 4)} ÷ ${paren(b)} = ${fixed(answer)}` },
      ],
      explanation: `Since byx × bxy = r², ${wanted} = ${fig(r * r, 4)} ÷ ${paren(b)} = ${fixed(answer)}, with the same sign as r.`,
      answer,
      errors: [
        err(r / b, `Divided r, not r², by ${given}.`, 'It is the square of r that equals the product of the coefficients.', true),
        err(r * r * b, `Multiplied r² by ${given} instead of dividing.`, `r² = byx × bxy, so ${wanted} = r² ÷ ${given}.`),
        err(1 / b, `Took ${wanted} as the reciprocal of ${given}.`, 'The coefficients are reciprocals only when r = ±1, and then the two lines coincide.'),
        err(b / (r * r), `Divided ${given} by r².`, `The fraction is the other way up: ${wanted} = r² ÷ ${given}.`),
        ...signSlip(answer, wanted),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const r = valueOf(t, 'r');
    const b = Number.isFinite(valueOf(t, 'byx')) ? valueOf(t, 'byx') : valueOf(t, 'bxy');
    // r = √(byx × bxy) with the common sign, so the other coefficient is r × (r ÷ b).
    return showsSigned(q, r * (r / b));
  },
};

// ---------------------------------------------------------------- c3: r from the two coefficients

export const rFromCoefficientsTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-coefficients', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const pair = decimalPair(rng, s.sign);
    if (pair === null) return null;
    const { byx, bxy } = pair;
    const answer = s.sign * Math.sqrt(byx * bxy);
    if (roundSafe(answer, 2) === null) return null;
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The regression coefficients are byx = ${fig(byx)} and bxy = ${fig(bxy)}. Find the correlation coefficient r.`),
      conventions: [NOTATION, DP2],
      hints: ['r² = byx × bxy.', 'r takes the common sign of the two coefficients.'],
      working: [
        { title: 'r²', text: `${fig(byx)} × ${paren(bxy)} = ${fig(byx * bxy, 4)}` },
        { title: 'r', text: `${s.sign < 0 ? '−' : ''}√${fig(byx * bxy, 4)} = ${fixed(answer)}` },
      ],
      explanation: `r is the geometric mean of the coefficients: ${s.sign < 0 ? '−' : ''}√(${fig(byx)} × ${paren(bxy)}) = ${fixed(answer)}, with the sign the coefficients share.`,
      answer,
      errors: [
        err(byx * bxy, 'Took r as the product of the coefficients, not its square root.', 'The product of the coefficients is r²; r is its square root.', true),
        err((byx + bxy) / 2, 'Took the arithmetic mean of the coefficients.', 'r is the geometric mean of the coefficients, not their arithmetic mean.'),
        err(s.sign * Math.sqrt(byx / bxy), 'Divided the coefficients instead of multiplying them.', 'byx ÷ bxy gives σy² ÷ σx², not r².'),
        ...signSlip(answer, 'r'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const byx = valueOf(t, 'byx');
    const bxy = valueOf(t, 'bxy');
    return showsSigned(q, Math.sign(byx) * Math.sqrt(Math.abs(byx) * Math.abs(bxy)));
  },
};

// ---------------------------------------------------------------- c3: properties in words

interface Fact {
  /** Text that only this fact's prompt contains. */
  marker: string;
  build(rng: Rng): { ask: string; wrong: CommonError<string>[]; numbers: boolean };
  correct: string;
  reason: string;
}

const pairText = (byx: number, bxy: number) => `byx = ${fig(byx)} and bxy = ${fig(bxy)}`;

const FACTS: Fact[] = [
  {
    marker: 'the two regression lines cut each other',
    build: () => ({
      ask: 'At which point do the two regression lines cut each other?',
      numbers: false,
      wrong: [
        err('At the origin (0, 0)', 'Thought regression lines pass through the origin.', 'Both lines pass through the point of means, which is the origin only if both means are 0.', true),
        err('At the point (ȳ, x̄)', 'Swapped the means in the point.', 'The x-coordinate is the mean of x and the y-coordinate the mean of y.'),
        err('At the point (σx, σy)', 'Used the standard deviations in place of the means.', 'Each line is written through the means: y − ȳ = byx(x − x̄) and x − x̄ = bxy(y − ȳ).'),
      ],
    }),
    correct: 'At the point (x̄, ȳ)',
    reason: 'Both lines are written through the means, y − ȳ = byx(x − x̄) and x − x̄ = bxy(y − ȳ), so both pass through (x̄, ȳ).',
  },
  {
    marker: 'If r = 0, the two regression lines',
    build: () => ({
      ask: 'If r = 0, the two regression lines are',
      numbers: false,
      wrong: [
        err('one and the same line', 'Mixed up r = 0 with r = ±1.', 'The lines coincide when r = ±1; when r = 0 they are as far apart as they can be.', true),
        err('parallel to each other', 'Thought no correlation means the lines never meet.', 'Regression lines always meet at the means.'),
        err('both through the origin', 'Thought r = 0 sends the lines through (0, 0).', 'They pass through (x̄, ȳ) whatever r is.'),
      ],
    }),
    correct: 'perpendicular to each other',
    reason: 'With r = 0 both coefficients are 0, so the lines are y = ȳ and x = x̄: one horizontal, one vertical.',
  },
  {
    marker: 'If r = ±1, the two regression lines',
    build: () => ({
      ask: 'If r = ±1, the two regression lines',
      numbers: false,
      wrong: [
        err('are perpendicular to each other', 'Mixed up r = ±1 with r = 0.', 'Perpendicular lines go with r = 0; with perfect correlation the lines coincide.', true),
        err('are parallel to each other', 'Thought perfect correlation keeps the lines apart.', 'Regression lines always share the point of means, so they cannot be parallel and distinct.'),
        err('cut each other at the origin', 'Thought perfect correlation sends the lines through (0, 0).', 'Both lines pass through the means, wherever those are.'),
      ],
    }),
    correct: 'coincide',
    reason: 'With r = ±1, byx × bxy = 1, so the slope of y on x equals the slope of the line of x on y; both pass through the means, so they are one line.',
  },
  {
    marker: 'In relation to byx and bxy, r is their',
    build: () => ({
      ask: 'In relation to byx and bxy, r is their',
      numbers: false,
      wrong: [
        err('arithmetic mean', 'Took r as the average of the coefficients.', 'byx × bxy = r², so r is the square root of their product, not their average.', true),
        err('product', 'Took r as the product of the coefficients.', 'The product of the coefficients is r², not r.'),
        err('difference', 'Took r as the gap between the coefficients.', 'r² = byx × bxy, so r is the square root of their product.'),
      ],
    }),
    correct: 'geometric mean, with their common sign',
    reason: 'byx × bxy = r², so r = ±√(byx × bxy): the geometric mean of the coefficients, carrying their sign.',
  },
  {
    marker: 'If r = 0, the two regression coefficients',
    build: () => ({
      ask: 'If r = 0, the two regression coefficients are',
      numbers: false,
      wrong: [
        err('σy ÷ σx and σx ÷ σy', 'Left r out of byx = r × σy ÷ σx and bxy = r × σx ÷ σy.', 'Each coefficient is r times a ratio of standard deviations, so r = 0 makes both 0.', true),
        err('reciprocals of each other', 'Took the coefficients as reciprocals.', 'They are reciprocals only when r = ±1.'),
        err('of opposite signs', 'Thought no correlation lets the coefficients differ in sign.', 'Both coefficients are the covariance divided by a variance; with r = 0 the covariance is 0.'),
      ],
    }),
    correct: 'both 0',
    reason: 'byx = r × σy ÷ σx and bxy = r × σx ÷ σy, so with r = 0 both coefficients are 0.',
  },
  {
    marker: 'About the signs of byx, bxy and r',
    build: () => ({
      ask: 'About the signs of byx, bxy and r, which is true?',
      numbers: false,
      wrong: [
        err('byx and bxy always have opposite signs', 'Thought the two lines slope in opposite directions.', 'Both coefficients have the sign of the covariance, so they share a sign.', true),
        err('byx and bxy are always positive', 'Forgot that the coefficients can be negative.', 'With negative correlation both coefficients are negative.'),
        err('The signs of byx and bxy have nothing to do with r', 'Thought the sign of r is separate from the coefficients.', 'byx = r × σy ÷ σx and bxy = r × σx ÷ σy, and the standard deviations are positive.'),
      ],
    }),
    correct: 'All three have the same sign',
    reason: 'Each coefficient is the covariance divided by a variance, and r is the covariance divided by σx × σy; the denominators are positive, so all three share the sign of the covariance.',
  },
  {
    marker: 'If byx is greater than 1, then bxy',
    build: () => ({
      ask: 'If byx is greater than 1, then bxy',
      numbers: false,
      wrong: [
        err('must also be greater than 1', 'Thought both coefficients can exceed 1.', 'Their product is r², which is at most 1, so both cannot exceed 1.', true),
        err('must equal 1 ÷ byx', 'Took the coefficients as reciprocals.', 'They are reciprocals only when r = ±1.'),
        err('must be negative', 'Thought one large coefficient forces the other to change sign.', 'The two coefficients always share a sign.'),
      ],
    }),
    correct: 'must be less than 1',
    reason: 'byx × bxy = r² ≤ 1, so if byx is above 1 the other coefficient must be below 1.',
  },
  {
    marker: 'To estimate x for a given value of y',
    build: () => ({
      ask: 'To estimate x for a given value of y, which line is used?',
      numbers: false,
      wrong: [
        err('The regression line of y on x', 'Used the line of y on x to estimate x.', 'The line of y on x is fitted to estimate y; estimating x needs the line of x on y.', true),
        err('Either line, since both give the same estimate', 'Thought the two lines are interchangeable.', 'The two lines differ unless r = ±1, so they give different estimates.'),
        err('The line joining the origin and the point of means', 'Thought a regression line passes through the origin.', 'The line of x on y passes through the means with slope bxy, not through the origin.'),
      ],
    }),
    correct: 'The regression line of x on y',
    reason: 'The line of x on y makes the errors in x as small as possible, so it is the line for estimating x from y.',
  },
  {
    marker: 'Can these be the two regression coefficients',
    build: (rng) => {
      const sign = rng.bool() ? 1 : -1;
      const p = rng.pick([1.2, 1.25, 1.5, 1.6, 1.8, 2, 2.4]);
      const q = rng.pick([0.9, 1.2, 1.25, 1.5, 0.8, 0.75].filter((x) => x * p > 1.05));
      const root = Math.sqrt(p * q);
      return {
        ask: `For two variables, the figures worked out were ${pairText(sign * p, sign * q)}. Can these be the two regression coefficients?`,
        numbers: true,
        wrong: [
          err(`Yes, and r = ${fixed(sign * root)}`, 'Took the square root without checking that it can be at most 1.', `r² = ${fig(p * q, 4)} would exceed 1, and r can never exceed 1 in size.`, true),
          err(`Yes, and r = ${fixed((sign * (p + q)) / 2)}`, 'Took r as the average of the coefficients.', 'r² = byx × bxy, and here that product is above 1.'),
          err('Yes: each coefficient may be greater than 1', 'Thought both coefficients can exceed 1 together.', 'One coefficient may exceed 1, but then the other must be below 1.'),
        ],
      };
    },
    correct: 'No: their product would make r² greater than 1',
    reason: 'byx × bxy = r², and r² can never exceed 1.',
  },
  {
    marker: 'Are these figures possible as the two regression coefficients',
    build: (rng) => {
      const p = rng.pick([0.4, 0.5, 0.6, 0.8, 0.9]);
      const q = rng.pick([0.4, 0.5, 0.6, 0.8, 0.9].filter((x) => x !== p));
      const root = Math.sqrt(p * q);
      return {
        ask: `For two variables, the figures worked out were ${pairText(-p, q)}. Are these figures possible as the two regression coefficients?`,
        numbers: true,
        wrong: [
          err(`Yes, and r = ${fixed(-root)}`, 'Took the square root without checking the signs.', 'The coefficients must share a sign; a negative and a positive figure cannot both be right.', true),
          err(`Yes, and r = ${fixed(root)}`, 'Ignored the signs altogether.', 'The coefficients and r all share one sign, so mixed signs show an error.'),
          err(`Yes, and r = ${fixed(-p * q)}`, 'Took r as the product of the coefficients.', 'The product is r², and here the mixed signs already rule the figures out.'),
        ],
      };
    },
    correct: 'No: the two coefficients must have the same sign',
    reason: 'Both coefficients have the sign of the covariance, so one negative and one positive figure cannot both be right.',
  },
];

const FACT_LEADS = [
  'A statement about the two lines of regression:',
  (rng: Rng) => `${rng.pick(['Kavya', 'Imran', 'Tenzin', 'Lakshmi', 'Joseph', 'Ananya'])} is revising regression before a test.`,
  'Choose the correct answer.',
  'A question from a revision sheet on regression:',
];

export const propertiesTemplate: Template<McqQuestion> = {
  ...mcqMeta('regression-properties', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const fact = rng.pick(FACTS);
    const built = fact.build(rng);
    const lead = rng.pick(FACT_LEADS);
    return textMcq(rng, {
      prompt: rich(`${typeof lead === 'string' ? lead : lead(rng)}\n\n${built.ask}`),
      conventions: built.numbers ? [NOTATION, 'Figures in the options are rounded to two decimal places.'] : [NOTATION],
      hints: ['Use r² = byx × bxy, the common sign of the coefficients, and the fact that both lines pass through the means.'],
      working: [{ title: fact.correct, text: fact.reason }],
      explanation: fact.reason,
      correct: fact.correct,
      errors: built.wrong,
    });
  }),
  verify(q) {
    const facts = FACTS.filter((f) => q.prompt.text.includes(f.marker));
    if (facts.length !== 1) return false;
    const fact = facts[0] as Fact;
    if (fact.marker.startsWith('Can these')) {
      const byx = valueOf(q.prompt.text, 'byx');
      const bxy = valueOf(q.prompt.text, 'bxy');
      if (!(byx * bxy > 1)) return false;
    }
    if (fact.marker.startsWith('Are these')) {
      const byx = valueOf(q.prompt.text, 'byx');
      const bxy = valueOf(q.prompt.text, 'bxy');
      if (!(byx * bxy < 0)) return false;
    }
    return showsText(q, fact.correct);
  },
};

// ---------------------------------------------------------------- c2: from the sums of deviations

export const deviationSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-deviation-sums', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const n = rng.int(6, 12);
    const sxx = rng.int(20, 200);
    const syy = rng.int(20, 300);
    if (sxx === syy) return null;
    const root = Math.sqrt(sxx * syy);
    const sxy = s.sign * rng.int(Math.ceil(0.35 * root), Math.floor(0.95 * root));
    const yx = rng.bool();
    const answer = yx ? sxy / sxx : sxy / syy;
    if (roundSafe(answer, 2) === null) return null;
    const what = yx ? 'byx' : 'bxy';
    const den = yx ? 'Σdx²' : 'Σdy²';
    return figureMcq(rng, {
      prompt: rich(
        `${s.lead(rng)} For n = ${n} pairs, with dx = x − x̄ and dy = y − ȳ: Σdx² = ${sxx}, Σdy² = ${syy} and Σdxdy = ${fig(sxy)}. Find ${what}.`,
      ),
      conventions: [NOTATION, DP2],
      hints: [`${what} = Σdxdy ÷ ${den}.`, `The denominator is the sum of squared deviations of ${yx ? 'x' : 'y'}, the variable the estimate is made from.`],
      working: [{ title: what, text: `${fig(sxy)} ÷ ${yx ? sxx : syy} = ${fixed(answer)}` }],
      explanation: `${what} = Σdxdy ÷ ${den} = ${fig(sxy)} ÷ ${yx ? sxx : syy} = ${fixed(answer)}. The n cancels, because the covariance and the variance both divide by it.`,
      answer,
      errors: [
        err(yx ? sxy / syy : sxy / sxx, `Divided by ${yx ? 'Σdy²' : 'Σdx²'}, which gives ${yx ? 'bxy' : 'byx'}.`, `For ${what} the denominator is ${den}.`, true),
        err(sxy / root, 'Divided by √(Σdx² × Σdy²): that is r.', 'A regression coefficient divides by the squared deviations of one variable only.'),
        err(sxy / n, 'Stopped at the covariance, Σdxdy ÷ n.', `The covariance must still be divided by the variance, ${den} ÷ n.`),
        err((yx ? sxx : syy) / sxy, 'Turned the fraction upside down.', `${what} = Σdxdy ÷ ${den}.`),
        ...signSlip(answer, 'Σdxdy'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const n = valueOf(t, 'n');
    const cov = valueOf(t, 'Σdxdy') / n;
    const v = (/Find byx/.test(t) ? valueOf(t, 'Σdx²') : valueOf(t, 'Σdy²')) / n;
    return showsSigned(q, cov / v);
  },
};

// ---------------------------------------------------------------- c2: from a small table of pairs

interface RawScene {
  lead(rng: Rng): string;
  xLabel: string;
  yLabel: string;
  x: [number, number];
  /** Base value of y and its change per unit of x. */
  y0: number;
  slope: number;
}

export const RAW_SCENES: RawScene[] = [
  { lead: (rng) => `${['Meera', 'Tenzin', 'Rahul', 'Zoya'][rng.int(0, 3)]} noted the weekly hours of study (x) and test marks out of 50 (y) of five classmates.`, xLabel: 'Hours of study (x)', yLabel: 'Marks (y)', x: [2, 12], y0: 14, slope: 2.5 },
  { lead: () => 'A shop chain compared the advertising spend (x, in ₹ thousand) and sales (y, in ₹ lakh) of five branches.', xLabel: 'Advertising (x)', yLabel: 'Sales (y)', x: [2, 14], y0: 8, slope: 2 },
  { lead: () => 'A snack counter tried five prices (x, in ₹) for a packet and counted the packets sold (y) at each.', xLabel: 'Price (x)', yLabel: 'Packets sold (y)', x: [5, 16], y0: 70, slope: -3 },
  { lead: () => 'A factory noted the age (x, in years) and yearly repair cost (y, in ₹ thousand) of five machines.', xLabel: 'Age (x)', yLabel: 'Repair cost (y)', x: [1, 10], y0: 3, slope: 1.5 },
  { lead: () => 'A tea stall noted the noon temperature (x, in °C) and the cups of hot tea sold (y) on five days.', xLabel: 'Temperature (x)', yLabel: 'Cups sold (y)', x: [18, 34], y0: 120, slope: -2 },
  { lead: () => 'For five pairs of observations of x and y, the figures are below.', xLabel: 'x', yLabel: 'y', x: [1, 15], y0: 6, slope: 1.2 },
];

/** `n` distinct x values with a whole mean, and y values near a straight line with a whole mean. */
export function rawPairs(rng: Rng, sc: RawScene, n: number): { xs: number[]; ys: number[] } | null {
  const pool: number[] = [];
  for (let x = sc.x[0]; x <= sc.x[1]; x++) pool.push(x);
  const head = rng.shuffle(pool).slice(0, n - 1);
  const fits = pool.filter((x) => !head.includes(x) && (sum(head) + x) % n === 0);
  if (fits.length === 0) return null;
  const xs = [...head, rng.pick(fits)];
  const ys = xs.map((x) => Math.round(sc.y0 + sc.slope * x + rng.int(-3, 3)));
  const extra = sum(ys) % n;
  ys[n - 1] = (ys[n - 1] as number) - extra;
  if (ys.some((y) => y <= 0) || new Set(ys).size < 3) return null;
  return { xs, ys };
}

export const pairsTable = (sc: RawScene, xs: number[], ys: number[]) =>
  table([sc.xLabel, ...xs.map(String)], [[sc.yLabel, ...ys.map(String)]]);

export function pairsIn(q: McqQuestion): { xs: number[]; ys: number[] } {
  const t = q.prompt.tables?.[0];
  return { xs: (t?.head ?? []).slice(1).map(num), ys: (t?.rows[0] ?? []).slice(1).map(num) };
}

/** Sums and deviation sums of paired data. */
export function deviations(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = sum(xs) / n;
  const my = sum(ys) / n;
  const dx = xs.map((x) => x - mx);
  const dy = ys.map((y) => y - my);
  return {
    n,
    mx,
    my,
    dx,
    dy,
    sxx: sum(dx.map((d) => d * d)),
    syy: sum(dy.map((d) => d * d)),
    sxy: sum(dx.map((d, i) => d * (dy[i] as number))),
  };
}

/** byx and bxy by the sums route: (nΣxy − ΣxΣy) ÷ (nΣx² − (Σx)²). */
export function bySums(xs: number[], ys: number[]): { byx: number; bxy: number } {
  const n = xs.length;
  const sx = sum(xs);
  const sy = sum(ys);
  const top = n * sum(xs.map((x, i) => x * (ys[i] as number))) - sx * sy;
  return { byx: top / (n * sum(xs.map((x) => x * x)) - sx * sx), bxy: top / (n * sum(ys.map((y) => y * y)) - sy * sy) };
}

export const rawDataTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-raw-data', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const sc = rng.pick(RAW_SCENES);
    const data = rawPairs(rng, sc, 5);
    if (data === null) return null;
    const { xs, ys } = data;
    const d = deviations(xs, ys);
    if (d.sxy === 0) return null;
    const r = d.sxy / Math.sqrt(d.sxx * d.syy);
    if (Math.abs(r) < 0.4) return null;
    const yx = rng.bool();
    const what = yx ? 'byx' : 'bxy';
    const den = yx ? d.sxx : d.syy;
    const answer = d.sxy / den;
    if (roundSafe(answer, 2) === null) return null;
    const sxyRaw = sum(xs.map((x, i) => x * (ys[i] as number)));
    const sqRaw = sum((yx ? xs : ys).map((v) => v * v));
    return figureMcq(rng, {
      prompt: rich(`${sc.lead(rng)} Find the regression coefficient of ${yx ? 'y on x (byx)' : 'x on y (bxy)'}.`, [pairsTable(sc, xs, ys)]),
      conventions: [NOTATION, DP2],
      hints: ['Find x̄ and ȳ, then the deviations dx = x − x̄ and dy = y − ȳ.', `${what} = Σdxdy ÷ ${yx ? 'Σdx²' : 'Σdy²'}.`],
      working: [
        { title: 'Means', text: `x̄ = ${sum(xs)} ÷ 5 = ${fig(d.mx)}; ȳ = ${sum(ys)} ÷ 5 = ${fig(d.my)}` },
        { title: 'Deviations', text: `dx: ${d.dx.map((v) => fig(v)).join(', ')}; dy: ${d.dy.map((v) => fig(v)).join(', ')}` },
        { title: 'Sums', text: `Σdxdy = ${fig(d.sxy)}; Σdx² = ${fig(d.sxx)}; Σdy² = ${fig(d.syy)}` },
        { title: what, text: `${fig(d.sxy)} ÷ ${fig(den)} = ${fixed(answer)}` },
      ],
      explanation: `${what} = Σdxdy ÷ ${yx ? 'Σdx²' : 'Σdy²'} = ${fig(d.sxy)} ÷ ${fig(den)} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(d.sxy / (yx ? d.syy : d.sxx), `Divided by ${yx ? 'Σdy²' : 'Σdx²'}, which gives ${yx ? 'bxy' : 'byx'}.`, `For ${what} divide by the squared deviations of ${yx ? 'x' : 'y'}.`, true),
        err(sxyRaw / sqRaw, `Divided Σxy by ${yx ? 'Σx²' : 'Σy²'} without taking deviations from the means.`, 'The raw sums must be corrected for the means first.'),
        err(r, 'Gave the correlation coefficient r.', 'r divides by √(Σdx² × Σdy²); a regression coefficient divides by one of them.'),
        err(d.sxy / 5, 'Stopped at the covariance, Σdxdy ÷ n.', 'The covariance must still be divided by the variance of one variable.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const { xs, ys } = pairsIn(q);
    if (xs.length !== 5 || ys.length !== 5) return false;
    const b = bySums(xs, ys);
    return showsSigned(q, /\(byx\)/.test(q.prompt.text) ? b.byx : b.bxy);
  },
};

// ---------------------------------------------------------------- c3: which value could the other coefficient take

export const possibleCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('possible-other-coefficient', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const sign = rng.bool() ? 1 : -1;
    const v = sign * rng.pick(DECIMALS);
    const fitsOk = DECIMALS.filter((c) => Math.abs(v) * c >= 0.15 && Math.abs(v) * c <= 0.9);
    const tooBig = DECIMALS.filter((c) => Math.abs(v) * c >= 1.1 && Math.abs(v) * c <= 4);
    if (fitsOk.length === 0 || tooBig.length === 0) return null;
    const c = sign * rng.pick(fitsOk);
    const big = sign * rng.pick(tooBig);
    const givenYx = rng.bool();
    const [given, wanted] = givenYx ? ['byx', 'bxy'] : ['bxy', 'byx'];
    const wrong: CommonError<string>[] = [
      err(fixed(-c), `Gave ${wanted} the opposite sign to ${given}.`, 'The two coefficients always share the sign of the covariance.', true),
      err(fixed(big), `Chose a value whose product with ${given} is above 1.`, `${given} × ${wanted} = r², which cannot exceed 1; ${fig(v)} × ${paren(big)} = ${fig(v * big, 4)}.`),
      err(fixed(0), `Thought ${wanted} can be 0 while ${given} is not.`, `A non-zero ${given} means r is not 0, so ${wanted} cannot be 0 either.`),
    ];
    if (exactAt(1 / v, 2)) {
      wrong.push(err(fixed(1 / v), `Took ${wanted} as the reciprocal of ${given}.`, 'That would make r² = 1, perfect correlation, which the question rules out.'));
    }
    return textMcq(rng, {
      prompt: rich(`For two variables that are not perfectly correlated, ${given} = ${fig(v)}. Which of these could be the value of ${wanted}?`),
      conventions: [NOTATION, EXACT],
      hints: [`${wanted} has the same sign as ${given}.`, `${given} × ${wanted} = r², which lies between 0 and 1 here.`],
      working: [
        { title: 'Sign', text: `${wanted} must be ${sign > 0 ? 'positive' : 'negative'}, like ${given}.` },
        { title: 'Size', text: `${fig(v)} × ${paren(c)} = ${fig(v * c, 4)}, which lies between 0 and 1.` },
      ],
      explanation: `${fig(c)} has the sign of ${given} and gives r² = ${fig(v * c, 4)}, between 0 and 1, so it is the only possible value.`,
      correct: fixed(c),
      errors: wrong,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const v = Number.isFinite(valueOf(t, 'byx')) ? valueOf(t, 'byx') : valueOf(t, 'bxy');
    const ok = q.options.filter((o) => {
      const prod = v * num(o.text);
      return prod > 0 && prod < 1;
    });
    return ok.length === 1 && ok[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c3: a standard deviation from the coefficients

const SD_PAIRS = (() => {
  const out: { r: number; k: number }[] = [];
  for (const r of [0.3, 0.4, 0.5, 0.6, 0.8, 0.9]) {
    for (const k of [0.4, 0.5, 0.75, 0.8, 1.2, 1.25, 1.5, 2, 2.5]) {
      if (exactAt(r * k, 2) && exactAt(r / k, 2) && r * k <= 2.5) out.push({ r, k });
    }
  }
  return out;
})();

export const sdFromCoefficientsTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-from-coefficients', 'c3', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const { r, k } = rng.pick(SD_PAIRS);
    const byx = s.sign * r * k;
    const bxy = (s.sign * r) / k;
    const sx = rng.int(2, 16);
    const sy = sx * k;
    const findY = rng.bool();
    const answer = findY ? sy : sx;
    const known = findY ? sx : sy;
    const [top, bottom] = findY ? [byx, bxy] : [bxy, byx];
    const knownName = findY ? 'σx' : 'σy';
    const want = findY ? 'σy' : 'σx';
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The regression coefficients are byx = ${fig(byx)} and bxy = ${fig(bxy)}, and ${knownName} = ${fig(known)}. Find ${want}.`),
      conventions: [NOTATION, DP2],
      hints: ['byx ÷ bxy = (r × σy ÷ σx) ÷ (r × σx ÷ σy) = σy² ÷ σx².', `${want} = ${knownName} × √(${findY ? 'byx ÷ bxy' : 'bxy ÷ byx'}).`],
      working: [
        { title: 'Ratio of variances', text: `${want}² ÷ ${knownName}² = ${fig(top)} ÷ ${paren(bottom)} = ${fig(top / bottom, 4)}` },
        { title: want, text: `${fig(known)} × √${fig(top / bottom, 4)} = ${fixed(answer)}` },
      ],
      explanation: `Dividing the coefficients cancels r and leaves the ratio of the variances, so ${want} = ${fig(known)} × √(${fig(top)} ÷ ${paren(bottom)}) = ${fixed(answer)}.`,
      answer,
      errors: [
        err((known * top) / bottom, 'Did not take the square root of the ratio.', 'The ratio of the coefficients is a ratio of variances; its square root gives the ratio of the standard deviations.', true),
        err(known * Math.sqrt(bottom / top), 'Turned the ratio of the coefficients upside down.', `${want} goes with ${findY ? 'byx' : 'bxy'}, the coefficient with ${want} on top.`),
        err(known * Math.abs(top), `Took ${want} = ${findY ? 'byx' : 'bxy'} × ${knownName}, leaving out r.`, `${findY ? 'byx' : 'bxy'} = r × ${want} ÷ ${knownName}, so r must be divided out.`),
        err(known * r, `Multiplied ${knownName} by r.`, 'r cancels when one coefficient is divided by the other.'),
        err((known * Math.abs(top)) / (r * r), `Found r² = byx × bxy but used it as r in ${want} = ${findY ? 'byx' : 'bxy'} × ${knownName} ÷ r.`, 'byx × bxy is r²; r is its square root, so dividing by r² makes the answer too large.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const byx = valueOf(t, 'byx');
    const bxy = valueOf(t, 'bxy');
    const r = Math.sqrt(byx * bxy);
    // byx = r σy ÷ σx, so σy = |byx| σx ÷ r and σx = |bxy| σy ÷ r.
    if (/Find σy/.test(t)) return showsSigned(q, (Math.abs(byx) * valueOf(t, 'σx')) / r);
    return showsSigned(q, (Math.abs(bxy) * valueOf(t, 'σy')) / r);
  },
};

// ---------------------------------------------------------------- c2: from the raw sums

export const rawSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-raw-sums', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const sc = rng.pick(RAW_SCENES);
    const n = rng.int(6, 8);
    const data = rawPairs(rng, sc, n);
    if (data === null) return null;
    const { xs, ys } = data;
    const Sx = sum(xs);
    const Sy = sum(ys);
    const Sxx = sum(xs.map((x) => x * x));
    const Syy = sum(ys.map((y) => y * y));
    const Sxy = sum(xs.map((x, i) => x * (ys[i] as number)));
    const top = n * Sxy - Sx * Sy;
    if (top === 0) return null;
    const yx = rng.bool();
    const what = yx ? 'byx' : 'bxy';
    const bottom = yx ? n * Sxx - Sx * Sx : n * Syy - Sy * Sy;
    const answer = top / bottom;
    const r = top / Math.sqrt((n * Sxx - Sx * Sx) * (n * Syy - Sy * Sy));
    if (Math.abs(r) < 0.4 || roundSafe(answer, 2) === null) return null;
    const sq = yx ? 'Σx²' : 'Σy²';
    const s1 = yx ? 'Σx' : 'Σy';
    return figureMcq(rng, {
      prompt: rich(
        `${sc.lead(rng).replace('For five pairs of observations of x and y, the figures are below.', `${n} pairs of observations of x and y were taken.`).replace('five', String(n)).replace('Five', String(n))} The totals worked out from the figures are: n = ${n}, Σx = ${fig(Sx)}, Σy = ${fig(Sy)}, Σx² = ${fig(Sxx)}, Σy² = ${fig(Syy)} and Σxy = ${fig(Sxy)}. Find ${what}.`,
      ),
      conventions: [NOTATION, DP2],
      hints: [`${what} = (nΣxy − ΣxΣy) ÷ (n${sq} − (${s1})²).`, 'Both brackets correct the raw sums for the means.'],
      working: [
        { title: 'Numerator', text: `${n} × ${fig(Sxy)} − ${fig(Sx)} × ${fig(Sy)} = ${fig(top)}` },
        { title: 'Denominator', text: `${n} × ${fig(yx ? Sxx : Syy)} − ${fig(yx ? Sx : Sy)}² = ${fig(bottom)}` },
        { title: what, text: `${fig(top)} ÷ ${fig(bottom)} = ${fixed(answer)}` },
      ],
      explanation: `${what} = (nΣxy − ΣxΣy) ÷ (n${sq} − (${s1})²) = ${fig(top)} ÷ ${fig(bottom)} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(Sxy / (yx ? Sxx : Syy), `Divided Σxy by ${sq} without correcting for the means.`, 'The raw sums include the means; nΣxy − ΣxΣy and the matching denominator remove them.', true),
        err(top / (yx ? n * Syy - Sy * Sy : n * Sxx - Sx * Sx), `Used n${yx ? 'Σy² − (Σy)²' : 'Σx² − (Σx)²'} in the denominator, which gives ${yx ? 'bxy' : 'byx'}.`, `For ${what} the denominator uses ${sq}.`),
        err(top / (n * (yx ? Sxx : Syy)), `Did not subtract (${s1})² in the denominator.`, `The denominator is n${sq} − (${s1})².`),
        err(r, 'Gave the correlation coefficient r.', 'r divides by the square root of both brackets multiplied; the coefficient divides by one.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const n = valueOf(t, 'n');
    const mx = valueOf(t, 'Σx') / n;
    const my = valueOf(t, 'Σy') / n;
    const cov = valueOf(t, 'Σxy') / n - mx * my;
    const v = /Find byx/.test(t) ? valueOf(t, 'Σx²') / n - mx * mx : valueOf(t, 'Σy²') / n - my * my;
    return showsSigned(q, cov / v);
  },
};

// ---------------------------------------------------------------- c3: a standard deviation from two unnamed lines

const reduce = (n: number, d: number): Frac => {
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};
const R_FRACS: Frac[] = [[1, 2], [3, 5], [4, 5], [2, 5], [3, 4], [2, 3], [9, 10]].map(([n, d]) => ({ n: n as number, d: d as number }));
const K_FRACS: Frac[] = [[1, 2], [2, 3], [3, 4], [4, 3], [3, 2], [2, 1], [5, 4], [4, 5], [5, 3], [3, 5]].map(([n, d]) => ({ n: n as number, d: d as number }));

export const sdFromLinesTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-from-two-lines', 'c3', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const r = rng.pick(R_FRACS);
    const k = rng.pick(K_FRACS);
    const p = reduce(s.sign * r.n * k.n, r.d * k.d);
    const qf = reduce(s.sign * r.n * k.d, r.d * k.n);
    if (Math.max(Math.abs(p.n), p.d, Math.abs(qf.n), qf.d) > 20) return null;
    const m = rng.int(1, 4);
    const sx = k.d * m;
    if (sx < 2) return null;
    const sy = k.n * m;
    const mx = rng.int(5, 40);
    const my = rng.int(5, 60);
    const yx = yOnX(p, mx, my);
    const xy = xOnY(qf, mx, my);
    if (Math.max(Math.abs(yx.c), Math.abs(xy.c)) > 999) return null;
    const lines = rng.bool() ? [yx, xy] : [xy, yx];
    const byx = p.n / p.d;
    const bxy = qf.n / qf.d;
    const answer = sy;
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The two regression lines are ${lineText(lines[0] as typeof yx)} and ${lineText(lines[1] as typeof yx)}, and σx² = ${sx * sx}. Find σy.`),
      conventions: [NOTATION, DP2],
      hints: ['Tell the lines apart: the coefficients must multiply to at most 1.', 'byx ÷ bxy = σy² ÷ σx².'],
      working: [
        { title: 'Which line is which', text: `y on x: ${lineText(yx)}, so byx = ${fig(byx, 4)}; x on y: ${lineText(xy)}, so bxy = ${fig(bxy, 4)}; product ${fig(byx * bxy, 4)}, at most 1.` },
        { title: 'Ratio of variances', text: `σy² ÷ σx² = ${fig(byx, 4)} ÷ ${paren(bxy)} = ${fig(byx / bxy, 4)}` },
        { title: 'σy', text: `√${sx * sx} × √${fig(byx / bxy, 4)} = ${sx} × ${fig(Math.sqrt(byx / bxy), 4)} = ${fixed(answer)}` },
      ],
      explanation: `With byx = ${fig(byx, 4)} and bxy = ${fig(bxy, 4)}, σy = σx × √(byx ÷ bxy) = ${sx} × √${fig(byx / bxy, 4)} = ${fixed(answer)}. Here the ratio comes out the same whichever way the lines are read, because swapping them turns both coefficients upside down.`,
      answer,
      errors: [
        err(sx * Math.sqrt(bxy / byx), 'Turned the ratio of the coefficients upside down.', 'σy² ÷ σx² = byx ÷ bxy, with byx on top.', true),
        err((sx * byx) / bxy, 'Did not take the square root of the ratio.', 'The ratio of the coefficients is a ratio of variances.'),
        err(sx * sx * Math.sqrt(byx / bxy), 'Used the variance of x as its standard deviation.', `σx = √${sx * sx} = ${sx}.`),
        err(sx * Math.abs(byx), 'Took σy = byx × σx, leaving out r.', 'byx = r × σy ÷ σx, so r must be divided out.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const ls = linesIn(t);
    const id = ls.length === 2 ? identify(ls[0] as (typeof ls)[0], ls[1] as (typeof ls)[0]) : null;
    if (id === null) return false;
    const r = Math.sqrt(id.byx * id.bxy);
    return showsSigned(q, (Math.abs(id.byx) * Math.sqrt(valueOf(t, 'σx²'))) / r);
  },
};

// ---------------------------------------------------------------- c2: a standard deviation from one line and r

const TERMINATING_R: Frac[] = [[1, 2], [3, 5], [4, 5], [2, 5], [3, 4], [9, 10], [3, 10]].map(([n, d]) => ({ n: n as number, d: d as number }));

export const sdFromLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-from-line-and-r', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = scene(rng);
    const r = rng.pick(TERMINATING_R);
    const k = rng.pick(K_FRACS);
    const useYx = rng.bool();
    // byx = r × k and bxy = r ÷ k, where k = σy ÷ σx.
    const coef = useYx ? reduce(s.sign * r.n * k.n, r.d * k.d) : reduce(s.sign * r.n * k.d, r.d * k.n);
    if (Math.max(Math.abs(coef.n), coef.d) > 20) return null;
    const m = rng.int(1, 4);
    const sx = k.d * m;
    const sy = k.n * m;
    if (Math.min(sx, sy) < 2) return null;
    const mx = rng.int(5, 40);
    const my = rng.int(5, 60);
    const line = useYx ? yOnX(coef, mx, my) : xOnY(coef, mx, my);
    if (Math.abs(line.c) > 999 || line.c === 0) return null;
    const rv = (s.sign * r.n) / r.d;
    const b = coef.n / coef.d;
    const known = useYx ? sx : sy;
    const answer = useYx ? sy : sx;
    const [knownName, want, bName] = useYx ? ['σx', 'σy', 'byx'] : ['σy', 'σx', 'bxy'];
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The regression line of ${useYx ? 'y on x' : 'x on y'} is ${lineText(line)}. The correlation coefficient is r = ${fig(rv)} and ${knownName} = ${known}. Find ${want}.`),
      conventions: [NOTATION, DP2],
      hints: [useYx ? 'Solve the line for y to read off byx.' : 'Solve the line for x to read off bxy.', `${bName} = r × ${want} ÷ ${knownName}, so ${want} = ${bName} × ${knownName} ÷ r.`],
      working: [
        { title: bName, text: `${lineText(line)} gives ${useYx ? 'y' : 'x'} = ${fig(useYx ? line.c / line.b : line.c / line.a, 4)} ${b < 0 ? '−' : '+'} ${fig(Math.abs(b), 4)}${useYx ? 'x' : 'y'}, so ${bName} = ${fig(b, 4)}` },
        { title: want, text: `${fig(b, 4)} × ${known} ÷ ${paren(rv)} = ${fixed(answer)}` },
      ],
      explanation: `${bName} = ${fig(b, 4)} from the line, and ${want} = ${bName} × ${knownName} ÷ r = ${fig(b, 4)} × ${known} ÷ ${paren(rv)} = ${fixed(answer)}.`,
      answer,
      errors: [
        err(b * known * rv, 'Multiplied by r instead of dividing.', `${bName} = r × ${want} ÷ ${knownName}, so r is divided out.`, true),
        err(Math.abs(b) * known, b < 0 ? `Left out r, and dropped the minus sign of ${bName} × ${knownName}.` : `Took ${want} = ${bName} × ${knownName}, leaving out r.`, 'The coefficient includes r, which must be divided out.'),
        err((known / b) / rv, `Read the coefficient upside down from the line, as if it were the line of ${useYx ? 'x on y' : 'y on x'}.`, `Solve the given line for ${useYx ? 'y' : 'x'}: the coefficient of ${useYx ? 'x' : 'y'} is ${bName}.`),
        err((rv * known) / b, `Rearranged ${bName} = r × ${want} ÷ ${knownName} wrongly, as ${want} = r × ${knownName} ÷ ${bName}.`, `Multiply both sides by ${knownName} and divide by r: ${want} = ${bName} × ${knownName} ÷ r.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const line = linesIn(t)[0];
    if (line === undefined) return false;
    const r = valueOf(t, 'r');
    const yx = t.includes('line of y on x');
    const b = yx ? -line.a / line.b : -line.b / line.a;
    // b = r × want ÷ known; recover want from the covariance: cov = b × known², want = cov ÷ (r × known).
    const known = yx ? valueOf(t, 'σx') : valueOf(t, 'σy');
    const cov = b * known * known;
    return showsSigned(q, cov / (r * known));
  },
};

export { answerText };
