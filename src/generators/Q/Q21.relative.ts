/**
 * Q21 templates on change of origin and scale (c6), the coefficient of variation (c7) and the
 * relations and properties of the measures (c8). Each verify reads the rule, figures or statement back
 * from the printed question and works the answer out on its own.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, numericMcq, roundSafe, shows, textMcq, withRetries, type McqBody } from '../shared/objective';
import {
  DEC2,
  DP2,
  FIRMS,
  PCT2,
  PCT_DP2,
  RELATION,
  SCENES,
  SD_POP,
  TOWNS,
  WHOLE,
  cellsOf,
  dataIn,
  dataLine,
  fig,
  mcqMeta,
  mean,
  meanDeviation,
  median,
  num,
  person,
  rowsOf,
  sampleSd,
  sd,
  sum,
  twoPeople,
  valuesWithWholeMean,
} from './Q21.shared';

// ---------------------------------------------------------------- c6: y = a + bx written out

/** 'y = 3x + 10', 'y = 3x − 10' or 'y = 40 − 2x'. */
function ruleText(a: number, b: number): string {
  if (b < 0) return `y = ${fig(a)} − ${fig(-b)}x`;
  return a >= 0 ? `y = ${fig(b)}x + ${fig(a)}` : `y = ${fig(b)}x − ${fig(-a)}`;
}

/** a and b back from a rule written by `ruleText`. */
function ruleIn(text: string): { a: number; b: number } {
  let m = /y = ([\d.]+) − ([\d.]+)x/.exec(text);
  if (m) return { a: Number(m[1]), b: -Number(m[2]) };
  m = /y = ([\d.]+)x ([+−]) ([\d.]+)/.exec(text);
  if (m) return { b: Number(m[1]), a: (m[2] === '−' ? -1 : 1) * Number(m[3]) };
  return { a: NaN, b: NaN };
}

const SHIFT_LEADS = [
  (rng: Rng) => `The marks x of the students of a class in ${rng.pick(TOWNS)} have a standard deviation of`,
  (rng: Rng) => `The daily output x of the workers at a garment unit in ${rng.pick(TOWNS)} has a standard deviation of`,
  () => 'A variable x has a standard deviation of',
  (rng: Rng) => `The weekly sales x recorded by ${person(rng)} have a standard deviation of`,
];

export const sdShiftScaleTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-change-origin-scale', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.int(2, 20);
    const b = rng.pick([-5, -4, -3, -2, 2, 3, 4, 5]);
    const bs = Math.abs(b) * s;
    // The key slip puts the standard deviation through the rule itself, b × SD + a, so keep it positive.
    const a = b < 0 ? rng.step(bs + 10, bs + 60, 5) : rng.step(5, 60, 5) * (rng.bool() && b * s > 60 ? -1 : 1);
    const rule = ruleText(a, b);
    return numericMcq(rng, {
      prompt: rich(`${rng.pick(SHIFT_LEADS)(rng)} ${s}. Find the standard deviation of ${rule}.`),
      conventions: [],
      hints: ['Adding or subtracting a constant moves every figure by the same amount and leaves the spread alone.', 'Multiplying by b multiplies the standard deviation by |b|.'],
      working: [
        { title: 'Change of origin', text: `The constant ${fig(Math.abs(a))} does not change the standard deviation.` },
        { title: 'Change of scale', text: `|${fig(b)}| × ${s} = ${bs}` },
      ],
      explanation: `Only the multiplier matters, and only its size: the standard deviation of y is |${fig(b)}| × ${s} = ${bs}.`,
      answer: bs,
      errors: [
        err(b * s + a, 'Put the standard deviation through the same rule as the figures.', 'Adding a constant shifts every figure equally, so it does not change the standard deviation.', true),
        err(b * b * s, 'Multiplied by the square of the multiplier.', 'Only the variance is multiplied by b²; the standard deviation is multiplied by |b|.'),
        err(s, 'Ignored the change of scale.', `Multiplying every figure by ${fig(b)} stretches the spread by ${Math.abs(b)}.`),
        err(s / Math.abs(b), 'Divided by the multiplier.', `The figures are multiplied by ${fig(b)}, so the spread grows by ${Math.abs(b)}.`),
      ],
      format: WHOLE,
    });
  }),
  verify(q) {
    const s = num(/standard deviation of ([\d.]+)\./.exec(q.prompt.text)?.[1]);
    const { a, b } = ruleIn(q.prompt.text);
    // Two figures one SD either side of a mean have this SD; push both through the rule.
    const y1 = a + b * (100 - s);
    const y2 = a + b * (100 + s);
    return shows(q, Math.abs(y2 - y1) / 2);
  },
};

// ---------------------------------------------------------------- c6: effect in words

const MEASURES = ['standard deviation', 'variance', 'range', 'quartile deviation', 'mean deviation'] as const;

/** 'multiplied by −3 and then 5 is added' as said in the prompt. */
function changeWords(a: number, b: number): string {
  return `multiplied by ${fig(b)} and then ${fig(Math.abs(a))} is ${a > 0 ? 'added' : 'subtracted'}`;
}

const by = (k: number) => `It is multiplied by ${fig(k)}`;

export const originScaleWordsTemplate: Template<McqQuestion> = {
  ...mcqMeta('origin-scale-effect', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const measure = rng.pick(MEASURES);
    const b = rng.pick([-4, -3, -2, 2, 3, 4, 5]);
    const a = rng.step(5, 50, 5) * (rng.bool() ? 1 : -1);
    const shift = `${a > 0 ? 'increased' : 'decreased'} by ${fig(Math.abs(a))}`;
    const variance = measure === 'variance';
    const correct = variance ? by(b * b) : by(Math.abs(b));
    const errors: CommonError<string>[] = variance
      ? [
          err(by(Math.abs(b)), 'Used the multiplier itself.', `The variance squares the deviations, so it is multiplied by ${fig(b)}² = ${b * b}.`, true),
          err(`${by(b * b)} and then ${shift}`, 'Let the added constant change the variance.', 'Adding or subtracting a constant shifts every figure equally and leaves the variance alone.'),
          err('It is unchanged', 'Thought a change of scale leaves the spread alone.', 'Only a change of origin leaves the spread alone; multiplying stretches it.'),
          ...(b < 0 ? [err(by(b), 'Kept the minus sign.', 'A variance can never be negative; it is multiplied by b².')] : []),
        ]
      : [
          err(`${by(Math.abs(b))} and then ${shift}`, `Let the added constant change the ${measure}.`, `Adding or subtracting a constant shifts every figure equally and leaves the ${measure} alone.`, true),
          err(by(b * b), 'Squared the multiplier.', `Only the variance is multiplied by b²; the ${measure} is multiplied by |b|.`),
          err('It is unchanged', 'Thought a change of scale leaves the spread alone.', 'Only a change of origin leaves the spread alone; multiplying stretches it.'),
          ...(b < 0 ? [err(by(b), 'Kept the minus sign.', `A measure of spread is never negative, so the ${measure} is multiplied by |${fig(b)}| = ${Math.abs(b)}.`)] : []),
        ];
    const who = person(rng);
    const lead = rng.pick([
      `${who} takes a set of figures in which every figure is ${changeWords(a, b)}.`,
      `Every observation in a data set kept by ${who} is ${changeWords(a, b)}.`,
      `In a data set, every value is ${changeWords(a, b)}.`,
    ]);
    return textMcq(rng, {
      prompt: rich(`${lead} What happens to the ${measure}?`),
      conventions: [],
      hints: ['Adding or subtracting a constant (change of origin) does not change any measure of spread.', 'Multiplying by b (change of scale) multiplies the spread by |b|, and the variance by b².'],
      working: [
        { title: 'Change of origin', text: `Adding or subtracting ${fig(Math.abs(a))} has no effect on the ${measure}.` },
        { title: 'Change of scale', text: variance ? `The variance is multiplied by (${fig(b)})² = ${b * b}.` : `The ${measure} is multiplied by |${fig(b)}| = ${Math.abs(b)}.` },
      ],
      explanation: `${correct.replace('It is', `The ${measure} is`)}; the added or subtracted constant has no effect.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const m = /multiplied by ([−\d.]+) and then ([\d.]+) is (added|subtracted)/.exec(q.prompt.text);
    const b = num(m?.[1]);
    const measure = MEASURES.find((x) => q.prompt.text.includes(`What happens to the ${x}?`));
    if (measure === undefined || !Number.isFinite(b)) return false;
    const factor = measure === 'variance' ? b * b : Math.abs(b);
    const expected = `It is multiplied by ${fig(factor)}`;
    return answerText(q) === expected && q.options.filter((o) => o.text === expected).length === 1;
  },
};

// ---------------------------------------------------------------- c6: step deviations u = (x − A) ÷ h

const STEP_LEADS = [
  (rng: Rng) => `${person(rng)} simplifies a set of marks x by taking`,
  (rng: Rng) => `To simplify the daily wages x (in ₹) of the workers at ${rng.pick(FIRMS)}, the clerk takes`,
  () => 'For a set of figures x, the deviations are taken as',
  (rng: Rng) => `The monthly sales x (in units) of a shop in ${rng.pick(TOWNS)} are coded as`,
];

export const varianceStepChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('variance-coded-data', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const h = rng.pick([2, 4, 5, 10]);
    const A = rng.pick([50, 100, 150, 200, 250]);
    const askSd = rng.bool();
    const r = rng.int(11, 30) / 10;
    const V = askSd ? Math.round(r * r * 100) / 100 : rng.int(100, 900) / 100;
    const what = askSd ? 'standard deviation' : 'variance';
    const answer = askSd ? h * r : h * h * V;
    const errors = askSd
      ? [
          err(Math.sqrt(V), `Did not multiply by h = ${h}.`, `x = ${A} + ${h}u, so the standard deviation of x is ${h} times that of u.`, true),
          err(h * h * V, 'Gave the variance of x instead of its standard deviation.', 'Take the square root of the variance.'),
          err(h * V, 'Multiplied the variance of u by h without taking the root.', `Standard deviation of x = ${h} × √(variance of u).`),
          err(h * r + A, `Added the assumed mean ${A} back.`, 'A change of origin does not affect the spread.'),
        ]
      : [
          err(h * V, `Multiplied by h = ${h} instead of h² = ${h * h}.`, 'The variance changes by the square of the scale factor.', true),
          err(V, 'Left the variance unchanged.', `x = ${A} + ${h}u, so the spread of x is ${h} times that of u.`),
          err(h * h * V + A, `Added the assumed mean ${A} back.`, 'A change of origin does not affect the variance.'),
          err(h * Math.sqrt(V), 'Gave the standard deviation of x instead of its variance.', 'The question asks for the variance.'),
        ];
    return numericMcq(rng, {
      prompt: rich(`${rng.pick(STEP_LEADS)(rng)} u = (x − ${A}) ÷ ${h}. The variance of u is ${fig(V)}. Find the ${what} of x.`),
      conventions: [askSd ? DP2 : DP2],
      hints: [`Write x = ${A} + ${h}u.`, 'The origin A does not affect the spread; the scale h multiplies the standard deviation by h and the variance by h².'],
      working: askSd
        ? [
            { title: 'Standard deviation of u', text: `√${fig(V)} = ${fig(r)}` },
            { title: 'Standard deviation of x', text: `${h} × ${fig(r)} = ${fig(answer)}` },
          ]
        : [{ title: 'Variance of x', text: `${h}² × ${fig(V)} = ${fig(answer)}` }],
      explanation: askSd
        ? `Since x = ${A} + ${h}u, the standard deviation of x is ${h} × √${fig(V)} = ${fig(answer)}.`
        : `Since x = ${A} + ${h}u, the variance of x is ${h}² × ${fig(V)} = ${fig(answer)}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const m = /u = \(x − (\d+)\) ÷ (\d+)\. The variance of u is ([\d.]+)\. Find the (variance|standard deviation) of x/.exec(q.prompt.text);
    if (!m) return false;
    const [A, h, V] = [Number(m[1]), Number(m[2]), Number(m[3])];
    // Two values of u at ±√V have variance V; turn them into x and measure the spread.
    const x1 = A + h * Math.sqrt(V);
    const x2 = A - h * Math.sqrt(V);
    const vx = ((x1 - x2) / 2) ** 2;
    return shows(q, m[4] === 'variance' ? vx : Math.sqrt(vx));
  },
};

// ---------------------------------------------------------------- c6: converting units, and the CV after a change

interface ScaleScene {
  /** The rule as told to the learner, and the a and b of y = a + bx. */
  rule: (rng: Rng) => { text: string; a: number; b: number };
  what: string;
  unit: string;
  meanRange: [number, number];
  sdRange: [number, number];
}

const SCALE_SCENES: ScaleScene[] = [
  {
    rule: () => ({ text: 'The figures are converted to degrees Fahrenheit using °F = 32 + 1.8 × °C.', a: 32, b: 1.8 }),
    what: 'the daily maximum temperatures (in °C) at a weather station',
    unit: '°C',
    meanRange: [18, 36],
    sdRange: [2, 8],
  },
  {
    rule: (rng) => {
      const a = rng.pick([4, 5, 6, 8, 10]);
      return { text: `Each mark is doubled and then ${a} grace marks are added.`, a, b: 2 };
    },
    what: 'the marks out of 50 of the students of a class',
    unit: 'marks',
    meanRange: [22, 38],
    sdRange: [4, 12],
  },
  {
    rule: (rng) => {
      const p = rng.pick([5, 10, 20, 25]);
      const a = rng.step(20, 100, 10);
      return { text: `Each wage is raised by ${p}% and then ₹ ${a} is added.`, a, b: 1 + p / 100 };
    },
    what: 'the daily wages (in ₹) of the workers at a construction site',
    unit: 'rupees',
    meanRange: [400, 800],
    sdRange: [30, 120],
  },
];

/** a and b of the rule, read from the sentence printed in the prompt. */
function scaleRuleIn(text: string): { a: number; b: number } {
  let m = /°F = (\d+) \+ ([\d.]+) × °C/.exec(text);
  if (m) return { a: Number(m[1]), b: Number(m[2]) };
  m = /doubled and then (\d+) grace marks/.exec(text);
  if (m) return { a: Number(m[1]), b: 2 };
  m = /raised by (\d+)% and then ₹ (\d+) is added/.exec(text);
  if (m) return { a: Number(m[2]), b: 1 + Number(m[1]) / 100 };
  return { a: NaN, b: NaN };
}

const SPREADS = [
  { name: 'quartile deviation', short: 'QD' },
  { name: 'mean deviation', short: 'MD' },
  { name: 'standard deviation', short: 'SD' },
  { name: 'range', short: 'range' },
] as const;

export const unitConversionTemplate: Template<McqQuestion> = {
  ...mcqMeta('spread-after-conversion', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCALE_SCENES);
    const { text: ruleSentence, a, b } = scene.rule(rng);
    const spread = rng.pick(SPREADS);
    const [lo, hi] = scene.sdRange;
    const M = (rng.int(lo * 10, hi * 10) / 10) * (spread.short === 'range' ? 4 : 1);
    const answer = b * M;
    // Keep the answer exact to two decimal places.
    if (Math.abs(roundTo(answer, 2) - answer) > 1e-9) return null;
    return numericMcq(rng, {
      prompt: rich(`The ${spread.name} of ${scene.what} is ${fig(M)}. ${ruleSentence} Find the ${spread.name} of the new figures.`),
      conventions: [DP2],
      hints: ['Write the new figure as y = a + b × x.', `The constant a has no effect on the ${spread.name}; it is multiplied by b.`],
      working: [
        { title: 'Rule', text: `y = ${fig(a)} + ${fig(b)} × x` },
        { title: `New ${spread.name}`, text: `${fig(b)} × ${fig(M)} = ${fig(answer)}` },
      ],
      explanation: `The ${spread.name} ignores the added ${fig(a)} and is multiplied by ${fig(b)}: ${fig(answer)}.`,
      answer,
      errors: [
        err(b * M + a, `Added the constant ${fig(a)} to the ${spread.name} as well.`, `Adding a constant shifts every figure equally and leaves the ${spread.name} alone.`, true),
        err(M, 'Left the measure unchanged.', `Every figure is multiplied by ${fig(b)}, so the spread grows by that factor.`),
        err(b * b * M, 'Multiplied by the square of the factor.', `Only a variance changes by b²; the ${spread.name} changes by b.`),
        err(M + a, 'Added the constant and ignored the factor.', 'The constant has no effect; the factor multiplies the spread.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const M = num(/ is ([\d.]+)\. /.exec(q.prompt.text)?.[1]);
    const { a, b } = scaleRuleIn(q.prompt.text);
    // Push two figures M apart through the rule and measure their new gap.
    return shows(q, roundTo(a + b * (50 + M) - (a + b * 50), 6));
  },
};

export const cvAfterTransformTemplate: Template<McqQuestion> = {
  ...mcqMeta('cv-after-change', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCALE_SCENES);
    const { text: ruleSentence, a, b } = scene.rule(rng);
    const m = rng.int(...scene.meanRange);
    const s = rng.int(...scene.sdRange);
    const my = a + b * m;
    const sy = b * s;
    const answer = roundSafe((sy / my) * 100, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`For ${scene.what}, the mean is ${fig(m)} and the standard deviation is ${fig(s)}. ${ruleSentence} Find the coefficient of variation of the new figures.`),
      conventions: [PCT_DP2],
      hints: ['The new mean is a + b × old mean.', 'The new standard deviation is b × old standard deviation; the constant a does not affect it.'],
      working: [
        { title: 'New mean', text: `${fig(a)} + ${fig(b)} × ${fig(m)} = ${fig(my)}` },
        { title: 'New standard deviation', text: `${fig(b)} × ${fig(s)} = ${fig(sy)}` },
        { title: 'Coefficient of variation', text: `${fig(sy)} ÷ ${fig(my)} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The constant raises the mean but not the standard deviation, so the coefficient of variation changes: ${answer.toFixed(2)}%.`,
      answer,
      errors: [
        err((s / m) * 100, 'Assumed the coefficient of variation does not change.', 'Adding a constant raises the mean but leaves the standard deviation alone, so the ratio changes.', true),
        err(((sy + a) / my) * 100, 'Added the constant to the standard deviation as well.', 'A change of origin does not affect the standard deviation.'),
        err((s / my) * 100, 'Changed the mean but not the standard deviation.', `Multiplying by ${fig(b)} multiplies the standard deviation by ${fig(b)} too.`),
        err((sy / m) * 100, 'Changed the standard deviation but not the mean.', `The new mean is ${fig(a)} + ${fig(b)} × ${fig(m)} = ${fig(my)}.`),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const m = num(/the mean is ([\d.,]+)/.exec(q.prompt.text)?.[1]);
    const s = num(/standard deviation is ([\d.,]+)\./.exec(q.prompt.text)?.[1]);
    const { a, b } = scaleRuleIn(q.prompt.text);
    // Two figures at m ± s, pushed through the rule.
    const y1 = a + b * (m - s);
    const y2 = a + b * (m + s);
    return shows(q, (Math.abs(y2 - y1) / 2 / ((y1 + y2) / 2)) * 100);
  },
};

// ---------------------------------------------------------------- c7: coefficient of variation from a summary

const SUMMARY_SCENES = [
  { text: (rng: Rng) => `The monthly sales (in units) of a product at ${rng.pick(FIRMS)} are summarised below.`, lo: 60, hi: 200 },
  { text: (rng: Rng) => `The marks of the students of a school in ${rng.pick(TOWNS)} in a test are summarised below.`, lo: 40, hi: 80 },
  { text: (rng: Rng) => `The daily output (in units) of the workers at ${rng.pick(FIRMS)} is summarised below.`, lo: 50, hi: 150 },
  { text: (rng: Rng) => `The weights (in kg) of the members of a gym in ${rng.pick(TOWNS)} are summarised below.`, lo: 55, hi: 85 },
];

export const cvFromSummaryTemplate: Template<McqQuestion> = {
  ...mcqMeta('cv-from-summary', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SUMMARY_SCENES);
    const m = rng.int(scene.lo, scene.hi);
    const s = rng.int(30, 99) / 10;
    const md = Math.round(s * 8 + rng.int(-3, 3)) / 10;
    const med = m - rng.int(1, 5);
    const answer = roundSafe((s / m) * 100, 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(`${scene.text(rng)} Find the coefficient of variation.`, [table(['Mean', 'Median', 'Mean deviation', 'Standard deviation'], [[fig(m), fig(med), fig(md), fig(s)]])]),
      conventions: [PCT_DP2],
      hints: ['Coefficient of variation = standard deviation ÷ mean × 100.'],
      working: [{ title: 'Coefficient of variation', text: `${fig(s)} ÷ ${fig(m)} × 100 = ${answer.toFixed(2)}%` }],
      explanation: `The standard deviation ${fig(s)} is ${answer.toFixed(2)}% of the mean ${fig(m)}.`,
      answer,
      errors: [
        err((s * s * 100) / m, 'Used the variance in place of the standard deviation.', 'The coefficient of variation puts the standard deviation, not its square, over the mean.', true),
        err((s / med) * 100, 'Divided by the median.', 'The coefficient of variation divides by the mean.'),
        err((md / m) * 100, 'Used the mean deviation in place of the standard deviation.', 'That gives the coefficient of mean deviation; the coefficient of variation uses the standard deviation.'),
        err(s, 'Gave the standard deviation itself as the percentage.', `The standard deviation must be divided by the mean, ${fig(m)}, before multiplying by 100.`),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const [m, , , s] = cellsOf(q).map(num) as [number, number, number, number];
    return shows(q, 100 / (m / s));
  },
};

// ---------------------------------------------------------------- c7: coefficient of variation of raw data

export const cvRawTemplate: Template<McqQuestion> = {
  ...mcqMeta('cv-raw-data', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(SCENES);
    const n = rng.int(5, 8);
    const xs = valuesWithWholeMean(rng, n, scene.lo, scene.hi);
    if (xs === null) return null;
    const m = mean(xs);
    const s = sd(xs);
    const answer = roundSafe((s / m) * 100, 2);
    if (answer === null) return null;
    const sq = xs.map((x) => (x - m) ** 2);
    return numericMcq(rng, {
      prompt: rich(`Find the coefficient of variation.\n\n${dataLine(scene.caption(rng, n), xs)}`),
      conventions: [SD_POP, PCT_DP2],
      hints: ['Find the mean and the standard deviation first.', 'Coefficient of variation = standard deviation ÷ mean × 100.'],
      working: [
        { title: 'Mean', text: `${fig(sum(xs))} ÷ ${n} = ${m}` },
        { title: 'Standard deviation', text: `√(${fig(sum(sq))} ÷ ${n}) = ${fig(s, 4)}` },
        { title: 'Coefficient of variation', text: `${fig(s, 4)} ÷ ${m} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The standard deviation ${fig(s, 4)} is ${answer.toFixed(2)}% of the mean ${m}.`,
      answer,
      errors: [
        err((meanDeviation(xs, m) / m) * 100, 'Used the mean deviation in place of the standard deviation.', 'That gives the coefficient of mean deviation; the coefficient of variation uses the standard deviation.', true),
        err((sampleSd(xs) / m) * 100, 'Divided by n − 1 when finding the standard deviation.', `The question uses the population form: divide by n = ${n}.`),
        err((s / median(xs)) * 100, 'Divided by the median.', 'The coefficient of variation divides by the mean.'),
        err((meanDeviation(xs, median(xs)) / m) * 100, 'Used the mean deviation about the median in place of the standard deviation.', 'The coefficient of variation uses the standard deviation.'),
        err((((Math.max(...xs) - Math.min(...xs)) / 2) / m) * 100, 'Used half the range in place of the standard deviation.', 'The coefficient of variation uses the standard deviation.'),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const xs = dataIn(q);
    const n = xs.length;
    const m = sum(xs) / n;
    const v = sum(xs.map((x) => x * x)) / n - m * m;
    return shows(q, (Math.sqrt(v) / m) * 100);
  },
};

// ---------------------------------------------------------------- c7: which is more consistent

const COMPARE_SCENES = [
  { what: 'runs scored per innings', who: 'batter' },
  { what: 'units made per day', who: 'worker' },
  { what: 'marks in monthly tests', who: 'student' },
  { what: 'calls answered per shift', who: 'agent' },
];

export const cvCompareTemplate: Template<McqQuestion> = {
  ...mcqMeta('cv-compare-consistency', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const scene = rng.pick(COMPARE_SCENES);
    const [X, Y] = twoPeople(rng);
    // X has the larger mean and the larger SD; Y the smaller SD but the larger CV.
    const mX = rng.int(50, 90);
    const sX = rng.int(8, 18);
    const mY = rng.int(Math.ceil(0.35 * mX), Math.floor(0.7 * mX));
    const sLo = Math.ceil((sX * mY) / mX) + 1;
    if (sLo > sX - 2) return null;
    const sY = rng.int(sLo, sX - 2);
    if (sY / mY - sX / mX < 0.02) return null;
    const askConsistent = rng.bool();
    const cvX = (sX / mX) * 100;
    const cvY = (sY / mY) * 100;
    const rows = rng.bool()
      ? [
          [X, String(mX), String(sX)],
          [Y, String(mY), String(sY)],
        ]
      : [
          [Y, String(mY), String(sY)],
          [X, String(mX), String(sX)],
        ];
    const correct = askConsistent ? `${X}, whose coefficient of variation is lower` : `${Y}, whose coefficient of variation is higher`;
    const neither = err('Neither: with different means the two cannot be compared', 'Thought different means rule out a comparison.', 'The coefficient of variation exists to compare series whose means differ.');
    const upsideDown = 'Worked out mean ÷ standard deviation, the coefficient of variation upside down.';
    const upsideWhy = `The coefficient of variation is standard deviation ÷ mean × 100: ${Y}’s is ${cvY.toFixed(2)}% and ${X}’s ${cvX.toFixed(2)}%.`;
    // The upside-down slip always shows, so two options pair "coefficient of variation" with the
    // same word and the learner has to work the two coefficients out to choose.
    const errors = askConsistent
      ? [
          err(`${Y}, whose standard deviation is lower`, 'Compared the standard deviations.', 'The means differ, so compare the spread relative to the mean: the coefficient of variation.', true),
          err(`${Y}, whose coefficient of variation is lower`, upsideDown, upsideWhy),
          rng.bool()
            ? err(`${Y}, whose coefficient of variation is higher`, 'Took a higher coefficient of variation as more consistent.', 'A higher coefficient of variation means more variation relative to the mean, so less consistency.')
            : neither,
        ]
      : [
          err(`${X}, whose standard deviation is higher`, 'Compared the standard deviations.', 'The means differ, so compare the spread relative to the mean: the coefficient of variation.', true),
          err(`${X}, whose coefficient of variation is higher`, upsideDown, upsideWhy),
          rng.bool()
            ? err(`${X}, whose coefficient of variation is lower`, 'Took a lower coefficient of variation as more variable.', 'A lower coefficient of variation means less variation relative to the mean.')
            : neither,
        ];
    return textMcq(rng, {
      prompt: rich(`The ${scene.what} of ${rows[0]?.[0]} and ${rows[1]?.[0]} are summarised below. Which ${scene.who} is ${askConsistent ? 'more consistent' : 'less consistent'}?`, [
        table(['Name', 'Mean', 'Standard deviation'], rows),
      ]),
      conventions: [],
      hints: ['When the means differ, compare the coefficients of variation, not the standard deviations.', 'Coefficient of variation = standard deviation ÷ mean × 100.'],
      working: [
        { title: X, text: `${sX} ÷ ${mX} × 100 = ${cvX.toFixed(2)}%` },
        { title: Y, text: `${sY} ÷ ${mY} × 100 = ${cvY.toFixed(2)}%` },
      ],
      explanation: askConsistent
        ? `${X}’s coefficient of variation (${cvX.toFixed(2)}%) is below ${Y}’s (${cvY.toFixed(2)}%), so ${X} is the more consistent, even though ${Y}’s standard deviation is smaller.`
        : `${Y}’s coefficient of variation (${cvY.toFixed(2)}%) is above ${X}’s (${cvX.toFixed(2)}%), so ${Y} is the less consistent, even though ${Y}’s standard deviation is smaller.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const rows = rowsOf(q).map((r) => ({ name: r[0] ?? '', cv: num(r[2]) / num(r[1]) }));
    const sorted = [...rows].sort((p, r) => p.cv - r.cv);
    const wanted = (/less consistent/.test(q.prompt.text) ? sorted[sorted.length - 1] : sorted[0])?.name ?? '';
    const answer = answerText(q);
    return answer.startsWith(`${wanted},`) && /coefficient of variation/.test(answer);
  },
};

// ---------------------------------------------------------------- c7: coefficient of variation from Σx and Σx²

export const cvFromSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('cv-from-sums', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([10, 12, 15, 20, 25, 30, 40, 50]);
    const s = rng.int(3, 15);
    const m = rng.int(Math.max(12, s + 2), 6 * s);
    const sx = n * m;
    const sxx = n * (s * s + m * m);
    const answer = roundSafe((s / m) * 100, 2);
    if (answer === null) return null;
    const rms = Math.sqrt(sxx / n);
    const thing = rng.pick([
      `the monthly sales (in units) of ${n} outlets of ${rng.pick(FIRMS)}`,
      `the marks of ${n} students of a school in ${rng.pick(TOWNS)}`,
      `the daily output (in units) of ${n} workers`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`For ${thing}, the totals below were worked out. Find the coefficient of variation.`, [table(['n', 'Σx', 'Σx²'], [[String(n), fig(sx), fig(sxx)]])]),
      conventions: [SD_POP, PCT_DP2],
      hints: ['Mean = Σx ÷ n; variance = Σx² ÷ n − mean².', 'Coefficient of variation = standard deviation ÷ mean × 100.'],
      working: [
        { title: 'Mean', text: `${fig(sx)} ÷ ${n} = ${m}` },
        { title: 'Standard deviation', text: `√(${fig(sxx)} ÷ ${n} − ${m}²) = √${s * s} = ${s}` },
        { title: 'Coefficient of variation', text: `${s} ÷ ${m} × 100 = ${answer.toFixed(2)}%` },
      ],
      explanation: `The mean is ${m} and the standard deviation ${s}, so the coefficient of variation is ${answer.toFixed(2)}%.`,
      answer,
      errors: [
        err((rms / m) * 100, 'Did not subtract the square of the mean when finding the variance.', 'Variance = Σx² ÷ n − mean²; without the subtraction the standard deviation is far too large.', true),
        err(((s * s) / m) * 100, 'Used the variance in place of the standard deviation.', 'The coefficient of variation puts the standard deviation over the mean.'),
        err((Math.sqrt((sxx - n * m * m) / (n - 1)) / m) * 100, 'Divided by n − 1 when finding the variance.', `The question uses the population form: divide by n = ${n}.`),
        err(((rms - m) / m) * 100, 'Took the square root of each term separately: √(Σx² ÷ n) − mean.', 'The square root is taken of the whole variance, Σx² ÷ n − mean², not term by term.'),
      ],
      format: PCT2,
    });
  }),
  verify(q) {
    const [n, sx, sxx] = cellsOf(q).map(num) as [number, number, number];
    const v = (n * sxx - sx * sx) / (n * n);
    return shows(q, (Math.sqrt(v) * n * 100) / sx);
  },
};

// ---------------------------------------------------------------- c8: properties of the measures

interface Fact {
  /** Words that appear only in this fact's question, for verify. */
  marker: string;
  ask: (rng: Rng) => string;
  correct: string;
  /** Why the correct answer is right. */
  reason: string;
  wrong: { text: string; mistake: string; why: string; key?: true }[];
}

const FACTS: Fact[] = [
  {
    marker: 'depends only on the largest and smallest observations',
    ask: () => 'Which measure of dispersion depends only on the largest and smallest observations?',
    correct: 'Range',
    reason: 'The range is the largest observation less the smallest; nothing else enters it.',
    wrong: [
      { text: 'Quartile deviation', mistake: 'Picked the quartile deviation.', why: 'The quartile deviation uses Q1 and Q3, which ignore the extremes.', key: true },
      { text: 'Mean deviation', mistake: 'Picked the mean deviation.', why: 'The mean deviation uses every observation.' },
      { text: 'Standard deviation', mistake: 'Picked the standard deviation.', why: 'The standard deviation uses every observation.' },
    ],
  },
  {
    marker: 'least affected by a few extreme observations',
    ask: () => 'Which measure of dispersion is least affected by a few extreme observations?',
    correct: 'Quartile deviation',
    reason: 'The quartile deviation uses only Q1 and Q3, so the lowest and highest quarters of the data, extremes included, do not enter it.',
    wrong: [
      { text: 'Range', mistake: 'Picked the range.', why: 'The range is built from the two extremes, so it is the most affected.', key: true },
      { text: 'Standard deviation', mistake: 'Picked the standard deviation.', why: 'Squaring makes large deviations count heavily, so extremes affect the standard deviation a lot.' },
      { text: 'Mean deviation', mistake: 'Picked the mean deviation.', why: 'Every observation, extremes included, enters the mean deviation.' },
    ],
  },
  {
    marker: 'mean deviation of a set of observations is the least',
    ask: () => 'The mean deviation of a set of observations is the least when the deviations are measured from the',
    correct: 'median',
    reason: 'The sum of absolute deviations is least about the median, so the mean deviation is least there.',
    wrong: [
      { text: 'mean', mistake: 'Picked the mean.', why: 'The mean makes the sum of squared deviations least; the sum of absolute deviations is least about the median.', key: true },
      { text: 'mode', mistake: 'Picked the mode.', why: 'The sum of absolute deviations is least about the median.' },
      { text: 'mid-point of the range', mistake: 'Picked the mid-point of the range.', why: 'The sum of absolute deviations is least about the median.' },
    ],
  },
  {
    marker: 'sum of the squares of the deviations',
    ask: () => 'The sum of the squares of the deviations of a set of observations is the least when the deviations are measured from the',
    correct: 'mean',
    reason: 'The sum of squared deviations is least about the mean, which is why the standard deviation is measured from it.',
    wrong: [
      { text: 'median', mistake: 'Picked the median.', why: 'The median makes the sum of absolute deviations least; the sum of squared deviations is least about the mean.', key: true },
      { text: 'mode', mistake: 'Picked the mode.', why: 'The sum of squared deviations is least about the mean, which is why the standard deviation is measured from it.' },
      { text: 'largest observation', mistake: 'Picked the largest observation.', why: 'Deviations from an extreme are large; the sum of squares is least about the mean.' },
    ],
  },
  {
    marker: 'relative measure of dispersion',
    ask: () => 'Which of these is a relative measure of dispersion, free of the unit of the data?',
    correct: 'Coefficient of variation',
    reason: 'The coefficient of variation divides the standard deviation by the mean, so the unit cancels.',
    wrong: [
      { text: 'Standard deviation', mistake: 'Picked the standard deviation.', why: 'The standard deviation is in the unit of the data; dividing it by the mean gives the coefficient of variation.', key: true },
      { text: 'Variance', mistake: 'Picked the variance.', why: 'The variance is in the square of the unit of the data.' },
      { text: 'Quartile deviation', mistake: 'Picked the quartile deviation.', why: 'The quartile deviation is in the unit of the data; its coefficient is the relative measure.' },
    ],
  },
  {
    marker: 'square of the standard deviation is called',
    ask: () => 'The square of the standard deviation is called the',
    correct: 'variance',
    reason: 'The variance is the mean of the squared deviations; the standard deviation is its square root.',
    wrong: [
      { text: 'coefficient of variation', mistake: 'Mixed up the variance with the coefficient of variation.', why: 'The coefficient of variation is the standard deviation as a percentage of the mean.', key: true },
      { text: 'mean deviation', mistake: 'Picked the mean deviation.', why: 'The mean deviation averages absolute deviations; no squaring is involved.' },
      { text: 'quartile deviation', mistake: 'Picked the quartile deviation.', why: 'The quartile deviation is (Q3 − Q1) ÷ 2.' },
    ],
  },
  {
    marker: 'What is their standard deviation?',
    ask: (rng) => {
      const v = rng.pick([16, 25, 36, 49, 64, 81]);
      return `Every one of the 12 observations in a set is equal to ${v}. What is their standard deviation?`;
    },
    correct: '0',
    reason: 'Every observation equals the mean, so every deviation, and hence the standard deviation, is 0.',
    wrong: [
      { text: 'VALUE', mistake: 'Gave the common value.', why: 'Every observation equals the mean, so every deviation is 0.', key: true },
      { text: 'ROOT', mistake: 'Took the square root of the common value.', why: 'The standard deviation measures spread; with no spread it is 0.' },
      { text: '12', mistake: 'Gave the number of observations.', why: 'With every deviation 0, the standard deviation is 0 whatever the count.' },
    ],
  },
  {
    marker: 'open-end classes',
    ask: () => 'For a set of observations with open-end classes at both ends, which measure of dispersion can still be found?',
    correct: 'Quartile deviation',
    reason: 'The quartiles can be found from the cumulative frequencies without the end classes having limits, so the quartile deviation can be found.',
    wrong: [
      { text: 'Range', mistake: 'Picked the range.', why: 'The range needs the two ends of the data, which open-end classes do not give.', key: true },
      { text: 'Standard deviation', mistake: 'Picked the standard deviation.', why: 'The end classes have no mid-points, so the standard deviation cannot be worked out.' },
      { text: 'Mean deviation', mistake: 'Picked the mean deviation.', why: 'The end classes have no mid-points, so the mean deviation cannot be worked out.' },
    ],
  },
  {
    marker: 'square of the unit of the observations',
    ask: () => 'Which measure of dispersion is in the square of the unit of the observations?',
    correct: 'Variance',
    reason: 'The variance averages squared deviations, so its unit is the square of the data’s unit.',
    wrong: [
      { text: 'Standard deviation', mistake: 'Picked the standard deviation.', why: 'Taking the square root brings the standard deviation back to the unit of the data.', key: true },
      { text: 'Coefficient of variation', mistake: 'Picked the coefficient of variation.', why: 'The coefficient of variation has no unit; it is a percentage.' },
      { text: 'Quartile deviation', mistake: 'Picked the quartile deviation.', why: 'The quartile deviation is in the unit of the data.' },
    ],
  },
  {
    marker: 'how does the standard deviation (SD) compare',
    ask: () => 'For any set of observations, how does the standard deviation (SD) compare with the mean deviation about the mean (MD)?',
    correct: 'SD is never less than MD',
    reason: 'The root of the mean square is never below the mean of the absolute values, so SD ≥ MD, with equality only when every deviation has the same size.',
    wrong: [
      { text: 'MD is never less than SD', mistake: 'Reversed the order.', why: 'Squaring gives more weight to large deviations, so the SD is at least the MD.', key: true },
      { text: 'SD and MD are always equal', mistake: 'Took the two measures as always equal.', why: 'They are equal only when every deviation has the same size.' },
      { text: 'SD is always exactly 1.25 times MD', mistake: 'Treated an approximate relation as exact for all data.', why: 'SD ≈ 1.25 MD holds only roughly, for near-symmetric data; in general SD is only known to be at least MD.' },
    ],
  },
  {
    marker: 'removes the signs of the deviations',
    ask: () => 'Which measure of dispersion removes the signs of the deviations by taking their absolute values?',
    correct: 'Mean deviation',
    reason: 'The mean deviation averages |x − A|, the deviations without their signs.',
    wrong: [
      { text: 'Standard deviation', mistake: 'Picked the standard deviation.', why: 'The standard deviation removes signs by squaring, not by taking absolute values.', key: true },
      { text: 'Range', mistake: 'Picked the range.', why: 'The range uses no deviations, only the two extremes.' },
      { text: 'Quartile deviation', mistake: 'Picked the quartile deviation.', why: 'The quartile deviation uses only Q1 and Q3.' },
    ],
  },
];

const FACT_LEADS = [
  (rng: Rng) => `${person(rng)} meets this question in a revision quiz.`,
  (rng: Rng) => `A statistics worksheet set by ${person(rng)} asks:`,
  () => 'Answer this question on measures of dispersion.',
  (rng: Rng) => `${person(rng)} is checking a set of notes and asks:`,
];

export const propertiesTemplate: Template<McqQuestion> = {
  ...mcqMeta('dispersion-properties', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const fact = rng.pick(FACTS);
    const ask = fact.ask(rng);
    const v = num(/equal to (\d+)/.exec(ask)?.[1]);
    const fill = (t: string) => (t === 'VALUE' ? String(v) : t === 'ROOT' ? String(Math.sqrt(v)) : t);
    return textMcq(rng, {
      prompt: rich(`${rng.pick(FACT_LEADS)(rng)}\n\n${ask}`),
      conventions: [],
      hints: ['Think about which observations, and which kind of deviation, each measure uses.'],
      working: [{ title: fact.correct.charAt(0).toUpperCase() + fact.correct.slice(1), text: fact.reason }],
      explanation: fact.reason,
      correct: fact.correct,
      errors: fact.wrong.map((w) => err(fill(w.text), w.mistake, w.why, w.key)),
    });
  }),
  verify(q) {
    const facts = FACTS.filter((f) => q.prompt.text.includes(f.marker));
    if (facts.length !== 1) return false;
    const correct = (facts[0] as Fact).correct;
    return answerText(q) === correct && q.options.filter((o) => o.text === correct).length === 1;
  },
};

// ---------------------------------------------------------------- c8: standard deviation of the first n natural numbers

const NATURAL_LEADS = [
  (n: number) => `The roll numbers of a class run from 1 to ${n}. Find the standard deviation of the roll numbers.`,
  (n: number) => `Tokens numbered 1, 2, 3, …, ${n} are issued at a bank counter. Find the standard deviation of the token numbers.`,
  (n: number) => `Find the standard deviation of the first ${n} natural numbers.`,
  (n: number) => `The seats in a row of an auditorium are numbered 1 to ${n}. Find the standard deviation of the seat numbers.`,
];

export const sdFirstNTemplate: Template<McqQuestion> = {
  ...mcqMeta('sd-first-n-natural', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.int(5, 30);
    const v = (n * n - 1) / 12;
    const answer = roundSafe(Math.sqrt(v), 2);
    if (answer === null) return null;
    return numericMcq(rng, {
      prompt: rich(rng.pick(NATURAL_LEADS)(n)),
      conventions: [SD_POP, DP2],
      hints: ['For 1, 2, …, n the variance is (n² − 1) ÷ 12.'],
      working: [
        { title: 'Variance', text: `(${n}² − 1) ÷ 12 = ${fig(n * n - 1)} ÷ 12 = ${fig(v, 4)}` },
        { title: 'Standard deviation', text: `√${fig(v, 4)} = ${answer.toFixed(2)}` },
      ],
      explanation: `For the numbers 1 to ${n}, the standard deviation is √((n² − 1) ÷ 12) = ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err(v, 'Did not take the square root: that is the variance.', 'The standard deviation is √((n² − 1) ÷ 12).', true),
        err(Math.sqrt(((n + 1) * (2 * n + 1)) / 6), 'Did not subtract the square of the mean.', 'Σx² ÷ n = (n + 1)(2n + 1) ÷ 6; subtracting ((n + 1) ÷ 2)² leaves (n² − 1) ÷ 12.'),
        err(Math.sqrt((n * (n + 1)) / 12), 'Divided by n − 1, the sample form.', `The question uses the population form: divide by n = ${n}.`),
        err(Math.sqrt(n * n - 1) / 12, 'Took the square root of n² − 1 before dividing by 12.', 'The root is taken of the whole fraction (n² − 1) ÷ 12.'),
        err((n - 1) / 2, 'Took half the range.', 'The standard deviation uses every number, not just the ends.'),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const n = Math.max(...[...q.prompt.text.matchAll(/\d+/g)].map((m) => Number(m[0])));
    const xs = Array.from({ length: n }, (_, i) => i + 1);
    const m = sum(xs) / n;
    return shows(q, Math.sqrt(sum(xs.map((x) => (x - m) ** 2)) / n));
  },
};

// ---------------------------------------------------------------- c8: 4 SD = 5 MD = 6 QD

const COEF = { 'standard deviation': 4, 'mean deviation': 5, 'quartile deviation': 6 } as const;
type Named = keyof typeof COEF;
const NAMES = Object.keys(COEF) as Named[];

export const relationTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-sd-md-qd', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [given, asked] = rng.shuffle(NAMES) as [Named, Named];
    const third = NAMES.find((x) => x !== given && x !== asked) as Named;
    const t = rng.int(1, 12);
    const value = { 'standard deviation': 15 * t, 'mean deviation': 12 * t, 'quartile deviation': 10 * t };
    const G = value[given];
    const answer = value[asked];
    const [cg, ca, c3] = [COEF[given], COEF[asked], COEF[third]];
    const thing = rng.pick([
      `the marks of the candidates in a recruitment test`,
      `the daily sales (in units) of the outlets of ${rng.pick(FIRMS)}`,
      `the heights (in mm) of the saplings in a nursery in ${rng.pick(TOWNS)}`,
    ]);
    return numericMcq(rng, {
      prompt: rich(`For ${thing}, the ${given} is ${G}. Find the ${asked}.`),
      conventions: [RELATION],
      hints: [`${cg} × ${given} = ${ca} × ${asked}.`],
      working: [{ title: asked.charAt(0).toUpperCase() + asked.slice(1), text: `${cg} × ${G} ÷ ${ca} = ${fig(answer)}` }],
      explanation: `From ${cg} × ${G} = ${ca} × the ${asked}, the ${asked} is ${fig(answer)}.`,
      answer,
      errors: [
        err((G * ca) / cg, 'Turned the relation upside down.', `${cg} × ${given} = ${ca} × ${asked}, so the ${asked} is ${G} × ${cg} ÷ ${ca}.`, true),
        err(G, 'Took the measures as equal.', `The relation says ${cg} times one equals ${ca} times the other, not that they are equal.`),
        err((G * c3) / ca, `Used the multiplier of the ${third} for the ${given}.`, `The ${given} carries the multiplier ${cg}.`),
        err((G * cg) / c3, `Used the multiplier of the ${third} for the ${asked}.`, `The ${asked} carries the multiplier ${ca}.`),
      ],
      format: DEC2,
    });
  }),
  verify(q) {
    const m = /the (standard deviation|mean deviation|quartile deviation) is (\d+)\. Find the (standard deviation|mean deviation|quartile deviation)\./.exec(q.prompt.text);
    if (!m) return false;
    const G = Number(m[2]);
    // Scale to the common value 4 SD = 5 MD = 6 QD, then divide by the asked measure's multiplier.
    const common = G * COEF[m[1] as Named];
    return shows(q, common / COEF[m[3] as Named]);
  },
};
