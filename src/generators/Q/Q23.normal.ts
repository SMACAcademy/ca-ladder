/**
 * Q23 normal-distribution templates: properties of the curve, points of inflexion, quartiles and the
 * relations between the measures of spread (c5); areas under the standard normal curve read from a
 * printed table (c6); and working back from an area to a value, a mean or a standard deviation (c7).
 * Every area the answer needs is printed in a small table in the question, to four decimal places.
 * Each verify reads the figures and the table back from the printed question and works the answer
 * out a different way, for example through the area below a value, Φ(z) = 0.5 + area(0 to z), or by
 * solving the two equations of a working-back question by Cramer's rule.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, numericMcq, roundSafe, shows, textMcq, withRetries, type McqBody } from '../shared/objective';
import {
  DEC2,
  DEC4,
  DP2,
  DP4,
  MD_QD_RULE,
  QUARTILE_RULE,
  WHOLE,
  WHOLE_COUNT,
  Z_TABLE,
  after,
  areasIn,
  fig,
  bulbFirm,
  foodFirm,
  fixed,
  mcqMeta,
  num,
  person,
  tableArea,
  town,
  zForArea,
  zTable,
  probabilities,
} from './Q23.shared';

// ---------------------------------------------------------------- settings

type Side = 'below' | 'above';

interface Scene {
  what(rng: Rng): string;
  /** 'a packet', for 'a packet chosen at random'. */
  one: string;
  /** 'packets'. */
  noun: string;
  mus: number[];
  sds: number[];
  /** True when σ is small enough (under 10) for questions that state the variance. */
  small: boolean;
  /** One item on one side of x: 'weighs less than 490 grams'. */
  single(side: Side, x: string): string;
  /** Several items on one side of x: 'weigh less than 490 grams'. */
  plural(side: Side, x: string): string;
  between(a: string, b: string): string;
}

const range = (lo: number, hi: number, step: number) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => roundTo(lo + i * step, 4));

const SCENES: Scene[] = [
  {
    what: (rng) => `The weights (in grams) of packets of flour filled at ${foodFirm(rng)}`,
    one: 'a packet',
    noun: 'packets',
    mus: range(480, 520, 5),
    sds: [4, 5, 6, 8],
    small: true,
    single: (s, x) => `weighs ${s === 'below' ? 'less' : 'more'} than ${x} grams`,
    plural: (s, x) => `weigh ${s === 'below' ? 'less' : 'more'} than ${x} grams`,
    between: (a, b) => `weighs between ${a} and ${b} grams`,
  },
  {
    what: (rng) => `The heights (in cm) of students at a college in ${town(rng)}`,
    one: 'a student',
    noun: 'students',
    mus: range(150, 170, 1),
    sds: [4, 5, 6, 8],
    small: true,
    single: (s, x) => `is ${s === 'below' ? 'shorter' : 'taller'} than ${x} cm`,
    plural: (s, x) => `are ${s === 'below' ? 'shorter' : 'taller'} than ${x} cm`,
    between: (a, b) => `is between ${a} cm and ${b} cm tall`,
  },
  {
    what: (rng) => `The marks of candidates in an entrance test held in ${town(rng)}`,
    one: 'a candidate',
    noun: 'candidates',
    mus: range(50, 70, 1),
    sds: [4, 5, 6],
    small: true,
    single: (s, x) => `scores ${s === 'below' ? 'less' : 'more'} than ${x} marks`,
    plural: (s, x) => `score ${s === 'below' ? 'less' : 'more'} than ${x} marks`,
    between: (a, b) => `scores between ${a} and ${b} marks`,
  },
  {
    what: (rng) => `The lives (in hours) of bulbs made at ${bulbFirm(rng)}`,
    one: 'a bulb',
    noun: 'bulbs',
    mus: range(900, 1500, 50),
    sds: [40, 50, 60, 80, 100, 120],
    small: false,
    single: (s, x) => `lasts ${s === 'below' ? 'less' : 'more'} than ${x} hours`,
    plural: (s, x) => `last ${s === 'below' ? 'less' : 'more'} than ${x} hours`,
    between: (a, b) => `lasts between ${a} and ${b} hours`,
  },
  {
    what: (rng) => `The times (in minutes) that ${person(rng)} takes to reach work on different days`,
    one: 'a journey',
    noun: 'journeys',
    mus: range(40, 60, 1),
    sds: [4, 5, 6],
    small: true,
    single: (s, x) => `takes ${s === 'below' ? 'less' : 'more'} than ${x} minutes`,
    plural: (s, x) => `take ${s === 'below' ? 'less' : 'more'} than ${x} minutes`,
    between: (a, b) => `takes between ${a} and ${b} minutes`,
  },
  {
    what: (rng) => `The daily milk yields (in litres) of cows at a dairy in ${town(rng)}`,
    one: 'a cow',
    noun: 'cows',
    mus: range(14, 22, 1),
    sds: [2.5, 3],
    small: true,
    single: (s, x) => `yields ${s === 'below' ? 'less' : 'more'} than ${x} litres a day`,
    plural: (s, x) => `yield ${s === 'below' ? 'less' : 'more'} than ${x} litres a day`,
    between: (a, b) => `yields between ${a} and ${b} litres a day`,
  },
];

const SMALL = SCENES.filter((s) => s.small);

/** 'X are normally distributed with mean 500 and standard deviation 8.' (or 'and variance 64.') */
function stated(rng: Rng, s: Scene, mu: number, sd: number, byVariance: boolean): string {
  const spread = byVariance ? `and variance ${fig(sd * sd)}` : `and standard deviation ${fig(sd)}`;
  return `${s.what(rng)} are normally distributed with mean ${fig(mu)} ${spread}.`;
}

/** μ and σ back from a prompt written by `stated`. */
function muSigma(text: string): { mu: number; sd: number } {
  const mu = after(text, 'with mean ');
  const sd = text.includes('and variance ') ? Math.sqrt(after(text, 'and variance ')) : after(text, 'and standard deviation ');
  return { mu, sd };
}

/** A z with two decimals from lo to hi, such that z × σ has at most one decimal; null when none fits. */
function drawZ(rng: Rng, sd: number, lo: number, hi: number): number | null {
  for (let i = 0; i < 30; i++) {
    const z = rng.int(Math.round(lo * 100), Math.round(hi * 100)) / 100;
    const d = z * sd;
    if (Math.abs(roundTo(d, 1) - d) < 1e-9) return z;
  }
  return null;
}

/** One or two decoy values of z for the printed table, away from `keep`. */
function decoys(rng: Rng, keep: number[]): number[] {
  const out: number[] = [];
  while (out.length < 2) {
    const z = rng.int(10, 290) / 100;
    if ([...keep, ...out].every((k) => Math.abs(k - z) >= 0.05)) out.push(z);
  }
  return out.slice(0, rng.int(1, 2));
}

const q4 = (x: number) => fixed(x, 4);
const z2 = (z: number) => z.toFixed(2);
/** Φ(z): the area below z, from the printed table. */
function below(q: McqQuestion, z: number): number {
  const a = areasIn(q).get(roundTo(Math.abs(z), 2));
  if (a === undefined) return NaN;
  return z >= 0 ? 0.5 + a : 0.5 - a;
}

// ---------------------------------------------------------------- c5: points of inflexion

export const normalInflexionTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-points-of-inflexion', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SMALL);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const v = sd * sd;
    if (mu - v <= 0) return null;
    const pair = (k: number) => `${fig(mu - k)} and ${fig(mu + k)}`;
    const errors: CommonError<string>[] = [
      err(pair(v), 'Used the variance in place of the standard deviation.', `The points of inflexion are one standard deviation from the mean, and σ = √${fig(v)} = ${fig(sd)}.`, true),
      err(pair(2 * sd), 'Went two standard deviations from the mean.', 'The curve changes its bend at μ − σ and μ + σ.'),
      err(pair(3 * sd), 'Gave the practical limits μ ± 3σ.', 'Almost all the area lies within μ ± 3σ, but the bend changes at μ ± σ.'),
    ];
    // The quartiles μ ± 0.6745σ, offered only when they print exactly at four places.
    const qd = 0.6745 * sd;
    if (Math.abs(qd * 1e4 - Math.round(qd * 1e4)) < 1e-6) {
      errors.push(err(pair(qd), 'Gave the quartiles μ ± 0.6745σ.', 'The quartiles hold the middle half of the area; the curve changes its bend further out, at μ ± σ.'));
    }
    return textMcq(rng, {
      prompt: rich(`${stated(rng, s, mu, sd, true)} At which two values does the normal curve of this distribution have its points of inflexion?`),
      conventions: [],
      hints: ['The points of inflexion of a normal curve are at μ − σ and μ + σ.', 'Take the square root of the variance to get σ.'],
      working: [
        { title: 'Standard deviation', text: `σ = √${fig(v)} = ${fig(sd)}` },
        { title: 'Points of inflexion', text: `${fig(mu)} − ${fig(sd)} = ${fig(mu - sd)}; ${fig(mu)} + ${fig(sd)} = ${fig(mu + sd)}` },
      ],
      explanation: `The curve changes from bending down to bending up one standard deviation either side of the mean: at ${pair(sd)}.`,
      correct: pair(sd),
      errors,
    });
  }),
  verify(q) {
    const { mu, sd } = muSigma(q.prompt.text);
    const [lo, hi] = answerText(q).split(' and ').map(num) as [number, number];
    return Math.abs(lo - (mu - sd)) < 1e-9 && Math.abs(hi - (mu + sd)) < 1e-9;
  },
};

// ---------------------------------------------------------------- c5: properties

interface Property {
  ask: string;
  correct: string;
  wrong: [string, string, string][];
}

const PROPERTIES: Property[] = [
  {
    ask: 'How are the mean, the median and the mode of a normal distribution related?',
    correct: 'Mean = median = mode',
    wrong: [
      ['Mean > median > mode', 'Gave the order for a distribution skewed to the right.', 'The normal curve is symmetric, so all three sit together at its centre.'],
      ['Mean < median < mode', 'Gave the order for a distribution skewed to the left.', 'The normal curve is symmetric, so all three sit together at its centre.'],
      ['Mean = median, but the mode is larger', 'Thought only two of the three coincide.', 'The peak of the curve, the mode, is at the centre too.'],
    ],
  },
  {
    ask: 'About what share of the area under a normal curve lies within one standard deviation of the mean?',
    correct: 'About 68.27%',
    wrong: [
      ['About 95.45%', 'Gave the share within two standard deviations.', 'μ ± σ holds about 68.27%; μ ± 2σ holds about 95.45%.'],
      ['About 99.73%', 'Gave the share within three standard deviations.', 'μ ± σ holds about 68.27%; μ ± 3σ holds about 99.73%.'],
      ['About 50%', 'Took the share on one side of the mean.', 'Half the area lies on each side of the mean; μ ± σ holds about 68.27%.'],
    ],
  },
  {
    ask: 'About what share of the area under a normal curve lies within two standard deviations of the mean?',
    correct: 'About 95.45%',
    wrong: [
      ['About 68.27%', 'Gave the share within one standard deviation.', 'μ ± 2σ holds about 95.45%.'],
      ['About 99.73%', 'Gave the share within three standard deviations.', 'μ ± 2σ holds about 95.45%.'],
      ['Exactly 95%', 'Took the 95% figure, which belongs to μ ± 1.96σ.', 'Two full standard deviations hold a little more, about 95.45%.'],
    ],
  },
  {
    ask: 'What is the total area under a normal curve?',
    correct: 'Exactly 1',
    wrong: [
      ['Exactly 0.5', 'Took the area on one side of the mean.', 'Each side holds 0.5, so the whole curve holds 1.'],
      ['It is infinite, because the curve never meets the axis', 'Thought an endless curve must enclose an endless area.', 'The curve falls so fast that the whole area adds up to 1.'],
      ['It depends on the standard deviation', 'Thought a wider curve encloses more area.', 'A wider curve is also lower; the total area is always 1.'],
    ],
  },
  {
    ask: 'Where does a normal curve meet the horizontal axis?',
    correct: 'Nowhere: it comes closer and closer to the axis on both sides',
    wrong: [
      ['At μ − 3σ and μ + 3σ', 'Took the practical limits as the ends of the curve.', 'Almost all the area lies within μ ± 3σ, but the curve goes on beyond.'],
      ['At μ − σ and μ + σ', 'Took the points of inflexion as the ends of the curve.', 'At μ ± σ the curve changes its bend; it does not stop.'],
      ['At the mean', 'Confused the peak with a meeting point.', 'The curve is highest at the mean.'],
    ],
  },
  {
    ask: 'Where are the points of inflexion of a normal curve?',
    correct: 'At μ − σ and μ + σ',
    wrong: [
      ['At μ − 2σ and μ + 2σ', 'Went two standard deviations from the mean.', 'The bend of the curve changes one standard deviation from the mean.'],
      ['At μ − 3σ and μ + 3σ', 'Gave the practical limits of the curve.', 'The bend changes at μ ± σ.'],
      ['At the mean', 'Took the peak as the point of inflexion.', 'At the peak the curve is level; the bend changes at μ ± σ.'],
    ],
  },
  {
    ask: 'Which of these describes the shape of a normal curve?',
    correct: 'Bell-shaped and symmetric about the mean',
    wrong: [
      ['Bell-shaped but skewed to the right', 'Thought the curve has a longer tail on the right.', 'The two halves of a normal curve are mirror images.'],
      ['Symmetric with two peaks', 'Thought the curve has more than one mode.', 'A normal curve has a single peak at the mean.'],
      ['J-shaped, highest at the left', 'Confused it with a falling frequency curve.', 'A normal curve rises to a single peak at the mean and falls away on both sides.'],
    ],
  },
];

export const normalPropertiesTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-properties', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const item = rng.pick(PROPERTIES);
    const lead = rng.bool() ? `${rng.pick(SCENES).what(rng)} are normally distributed. ` : '';
    return textMcq(rng, {
      prompt: rich(`${lead}${item.ask}`),
      conventions: [],
      hints: ['A normal curve is bell-shaped and symmetric about its mean.'],
      working: [{ title: 'Property', text: item.correct }],
      explanation: `${item.correct}. This holds for every normal distribution, whatever its mean and standard deviation.`,
      correct: item.correct,
      errors: item.wrong.map(([v, mistake, why], i) => err(v, mistake, why, i === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const item = PROPERTIES.find((p) => q.prompt.text.endsWith(p.ask));
    return item !== undefined && answerText(q) === item.correct;
  },
};

// ---------------------------------------------------------------- c5: quartiles

export const normalQuartilesTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-quartiles', 'c5', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SMALL);
    const mu = rng.pick(s.mus);
    // Only a standard deviation for which the rounder factor 0.675 gives the same two-place quartiles,
    // so the key holds under either form of the rule.
    const agrees = (x: number) => [1, -1].every((k) => fixed(mu + k * 0.6745 * x, 2) === fixed(mu + k * 0.675 * x, 2));
    const sds = s.sds.filter(agrees);
    if (sds.length === 0) return null;
    const sd = rng.pick(sds);
    const v = sd * sd;
    const upper = rng.bool();
    const sign = upper ? 1 : -1;
    const answer = mu + sign * 0.6745 * sd;
    if (roundSafe(answer, 2) === null) return null;
    const name = upper ? 'upper quartile Q3' : 'lower quartile Q1';
    const errors: CommonError<number>[] = [
      err(mu + sign * 0.6745 * v, 'Multiplied the variance by 0.6745.', `The quartiles are 0.6745 standard deviations from the mean, and σ = √${fig(v)} = ${fig(sd)}.`, true),
      err(mu - sign * 0.6745 * sd, `Gave the ${upper ? 'lower' : 'upper'} quartile.`, `The ${name} is ${upper ? 'above' : 'below'} the mean.`),
      err(mu + sign * sd, 'Went a whole standard deviation from the mean.', 'μ ± σ are the points of inflexion; the quartiles are at μ ± 0.6745σ.'),
      err(mu + sign * 0.6745, 'Moved 0.6745 from the mean without multiplying by σ.', 'The distance is 0.6745 × σ.'),
    ];
    return numericMcq(rng, {
      prompt: rich(`${stated(rng, s, mu, sd, true)} Find the ${name} of the distribution.`),
      conventions: [QUARTILE_RULE, DP2],
      hints: ['Take the square root of the variance to get σ.', `Q${upper ? 3 : 1} = μ ${upper ? '+' : '−'} 0.6745σ.`],
      working: [
        { title: 'Standard deviation', text: `σ = √${fig(v)} = ${fig(sd)}` },
        { title: `Q${upper ? 3 : 1}`, text: `${fig(mu)} ${upper ? '+' : '−'} 0.6745 × ${fig(sd)} = ${fixed(answer, 2)}` },
      ],
      explanation: `The quartiles of a normal distribution lie 0.6745σ either side of the mean, so Q${upper ? 3 : 1} = ${fixed(answer, 2)}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const { mu, sd } = muSigma(q.prompt.text);
    const upper = /upper quartile/.test(q.prompt.text);
    // The quartile cuts off a quarter of the area: half the spread between the quartiles, either side.
    const qd = 0.6745 * sd;
    return shows(q, upper ? mu + qd : mu - qd);
  },
};

// ---------------------------------------------------------------- c5: QD, MD and SD

const FACTOR: Record<string, number> = { 'quartile deviation': 2 / 3, 'mean deviation': 4 / 5, 'standard deviation': 1 };

export const normalMdQdTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-qd-md-sd', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const given = rng.pick(['quartile deviation', 'mean deviation']);
    const target = rng.pick(['standard deviation', given === 'quartile deviation' ? 'mean deviation' : 'quartile deviation']);
    const g = rng.int(6, 60);
    const a = FACTOR[given] as number;
    const b = FACTOR[target] as number;
    const answer = (g * b) / a;
    if (roundSafe(answer, 2) === null) return null;
    const s = rng.pick(SCENES);
    const other = given === 'quartile deviation' ? 4 / 5 : 2 / 3;
    const errors: CommonError<number>[] =
      target === 'standard deviation'
        ? [
            err(g * a, `Multiplied by the factor of the ${given} instead of dividing by it.`, `${given} = ${given === 'quartile deviation' ? '(2/3)' : '(4/5)'}σ, so σ = ${given} ÷ ${given === 'quartile deviation' ? '(2/3)' : '(4/5)'}.`, true),
            err(g, `Took σ equal to the ${given}.`, `The ${given} is only part of σ.`),
            err(g / other, `Used the factor of the ${given === 'quartile deviation' ? 'mean deviation' : 'quartile deviation'}.`, `The ${given} is ${given === 'quartile deviation' ? '(2/3)' : '(4/5)'}σ.`),
          ]
        : [
            err(g * a * b, `Multiplied the ${given} by its own factor instead of dividing to get σ.`, `First σ = ${given} ÷ ${given === 'quartile deviation' ? '(2/3)' : '(4/5)'}, then multiply by the factor of the ${target}.`, true),
            err(g * b, `Took the ${given} as σ.`, `The ${given} must be turned into σ first.`),
            err((g * a) / b, 'Turned the ratio of the two factors upside down.', `${target} ÷ ${given} = ${target === 'mean deviation' ? '(4/5) ÷ (2/3) = 6/5' : '(2/3) ÷ (4/5) = 5/6'}.`),
          ];
    return numericMcq(rng, {
      prompt: rich(`${s.what(rng)} are normally distributed, and the ${given} is ${fig(g)}. Find the ${target}.`),
      conventions: [MD_QD_RULE, DP2],
      hints: [`Find σ from the ${given} first.`, target === 'standard deviation' ? 'Divide by the factor.' : `Then multiply σ by the factor for the ${target}.`],
      working: [
        { title: 'σ', text: `${fig(g)} ÷ ${given === 'quartile deviation' ? '(2/3)' : '(4/5)'} = ${fixed(g / a, 2)}` },
        ...(target === 'standard deviation' ? [] : [{ title: target, text: `${target === 'mean deviation' ? '(4/5)' : '(2/3)'} × ${fixed(g / a, 2)} = ${fixed(answer, 2)}` }]),
      ],
      explanation: `With ${given} = ${given === 'quartile deviation' ? '(2/3)' : '(4/5)'}σ, σ = ${fixed(g / a, 2)}${target === 'standard deviation' ? '' : `, and the ${target} is ${target === 'mean deviation' ? '(4/5)' : '(2/3)'}σ = ${fixed(answer, 2)}`}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const m = /the (quartile|mean) deviation is ([\d.]+)\. Find the (\w+) deviation/.exec(q.prompt.text);
    if (!m) return false;
    const g = Number(m[2]);
    // QD : MD : SD = 2/3 : 4/5 : 1 = 10 : 12 : 15.
    const parts: Record<string, number> = { quartile: 10, mean: 12, standard: 15 };
    return shows(q, (g * (parts[m[3] as string] as number)) / (parts[m[1] as string] as number));
  },
};

// ---------------------------------------------------------------- c6: z from a value

export const normalZScoreTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-standard-variate', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SMALL);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z = drawZ(rng, sd, 0.3, 2.8);
    if (z === null || z === 1) return null;
    const d = roundTo(z * sd, 4);
    const x = mu + d;
    const v = sd * sd;
    const errors: CommonError<number>[] = [
      err(d / v, 'Divided by the variance instead of the standard deviation.', `z = (x − μ) ÷ σ, and σ = √${fig(v)} = ${fig(sd)}.`, true),
      err(d, 'Did not divide by the standard deviation.', 'x − μ is in the units of the data; dividing by σ turns it into standard units.'),
      err(sd / d, 'Turned the fraction upside down: divided σ by x − μ.', 'z = (x − μ) ÷ σ.'),
      err(x / sd, 'Did not take the mean away first.', 'z measures the distance from the mean: (x − μ) ÷ σ.'),
    ];
    return numericMcq(rng, {
      prompt: rich(`${stated(rng, s, mu, sd, true)} Find the standard normal variate z that corresponds to a value of ${fig(x)}.`),
      conventions: [DP2],
      hints: ['z = (x − μ) ÷ σ.', 'σ is the square root of the variance.'],
      working: [
        { title: 'Standard deviation', text: `σ = √${fig(v)} = ${fig(sd)}` },
        { title: 'z', text: `(${fig(x)} − ${fig(mu)}) ÷ ${fig(sd)} = ${fig(d)} ÷ ${fig(sd)} = ${z2(z)}` },
      ],
      explanation: `${fig(x)} is ${fig(d)} above the mean, which is ${z2(z)} standard deviations: z = ${z2(z)}.`,
      answer: z,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const { mu, sd } = muSigma(q.prompt.text);
    const x = after(q.prompt.text, 'a value of ');
    return shows(q, (x - mu) / sd);
  },
};

// ---------------------------------------------------------------- c6: one tail of Z

export const normalTailAreaTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-tail-area', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const z = rng.int(10, 130) / 100;
    const a = tableArea(z);
    const kind = rng.pick(['greater', 'less', 'less-negative'] as const);
    const event = kind === 'greater' ? `P(Z > ${z2(z)})` : kind === 'less' ? `P(Z < ${z2(z)})` : `P(Z < −${z2(z)})`;
    const tail = kind !== 'less';
    const answer = tail ? 0.5 - a : 0.5 + a;
    const errors: CommonError<number>[] = tail
      ? [
          err(a, 'Took the table area as the tail area.', `The table gives the area from 0 to ${z2(z)}; the tail beyond it is 0.5 − ${q4(a)}.`, true),
          err(0.5 + a, 'Found the area on the other side of the cut-off.', kind === 'greater' ? `P(Z > ${z2(z)}) is the small tail to the right.` : `P(Z < −${z2(z)}) is the small tail to the left.`),
          err(1 - a, 'Took the table area away from 1 instead of from 0.5.', 'The table area starts at the mean, where half the area lies on each side.'),
        ]
      : [
          err(0.5 - a, 'Found the tail beyond the cut-off instead of the area below it.', `P(Z < ${z2(z)}) includes the whole left half, 0.5, plus the area from 0 to ${z2(z)}.`, true),
          err(a, 'Left out the half below the mean.', 'The area below z = 0 is 0.5.'),
          err(1 - a, 'Took the table area away from 1.', `P(Z < ${z2(z)}) = 0.5 + ${q4(a)}.`),
        ];
    return numericMcq(rng, {
      prompt: rich(`Z is a standard normal variable, with mean 0 and standard deviation 1. Find ${event}.`, [zTable([z, ...decoys(rng, [z])])]),
      conventions: [Z_TABLE, DP4],
      hints: ['Half the area, 0.5, lies on each side of z = 0.', 'Sketch the curve and shade the area asked for.'],
      working: [
        { title: 'Table', text: `Area from 0 to ${z2(z)} = ${q4(a)}` },
        { title: 'Area asked for', text: tail ? `0.5 − ${q4(a)} = ${q4(answer)}` : `0.5 + ${q4(a)} = ${q4(answer)}` },
      ],
      explanation: tail ? `The tail beyond ${kind === 'greater' ? '' : '−'}${z2(z)} is half the curve less the table area: ${q4(answer)}.` : `The area below ${z2(z)} is the left half plus the table area: ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const m = /P\(Z ([<>]) (−?)([\d.]+)\)/.exec(q.prompt.text);
    if (!m) return false;
    const z = Number(m[3]) * (m[2] === '−' ? -1 : 1);
    const phi = below(q, z);
    return shows(q, m[1] === '<' ? phi : 1 - phi);
  },
};

// ---------------------------------------------------------------- c6: between two values

export const normalBetweenSidesTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-between-either-side', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SCENES);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z1 = drawZ(rng, sd, 0.2, 2.5);
    const z2v = drawZ(rng, sd, 0.2, 2.5);
    if (z1 === null || z2v === null) return null;
    const a1 = tableArea(z1);
    const a2 = tableArea(z2v);
    if (Math.abs(a1 - a2) < 0.1 * (a1 + a2)) return null;
    const lo = roundTo(mu - z1 * sd, 4);
    const hi = roundTo(mu + z2v * sd, 4);
    const answer = a1 + a2;
    const errors: CommonError<number>[] = [
      err(Math.abs(a2 - a1), 'Subtracted the two areas although the limits lie on opposite sides of the mean.', 'The mean lies between the two limits, so the areas on its two sides add.', true),
      err(1 - answer, 'Found the area outside the two limits.', 'The question asks for the area between them.'),
      err(a2, 'Found only the area from the mean up to the upper limit.', 'The area from the lower limit up to the mean must be added.'),
      err(a1, 'Found only the area from the lower limit up to the mean.', 'The area from the mean to the upper limit must be added.'),
      err(0.5 + a2, 'Found everything below the upper limit.', 'The tail below the lower limit must be left out.'),
      err(0.5 + a1, 'Found everything above the lower limit.', 'The tail above the upper limit must be left out.'),
    ];
    return numericMcq(rng, {
      prompt: rich(`${stated(rng, s, mu, sd, false)} What is the probability that ${s.one} chosen at random ${s.between(fig(lo), fig(hi))}?`, [zTable([z1, z2v, ...decoys(rng, [z1, z2v])])]),
      conventions: [Z_TABLE, DP4],
      hints: ['Turn each limit into z = (x − μ) ÷ σ.', 'One z is below 0 and the other above it: add the two table areas.'],
      working: [
        { title: 'Lower limit', text: `z = (${fig(lo)} − ${fig(mu)}) ÷ ${fig(sd)} = −${z2(z1)}; area from 0 = ${q4(a1)}` },
        { title: 'Upper limit', text: `z = (${fig(hi)} − ${fig(mu)}) ÷ ${fig(sd)} = ${z2(z2v)}; area from 0 = ${q4(a2)}` },
        { title: 'Between', text: `${q4(a1)} + ${q4(a2)} = ${q4(answer)}` },
      ],
      explanation: `The limits lie on either side of the mean, so the two areas from the mean add: ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const { mu, sd } = muSigma(q.prompt.text);
    const m = /between ([\d,.]+)(?: cm)? and ([\d,.]+)/.exec(q.prompt.text);
    if (!m) return false;
    return shows(q, below(q, (num(m[2]) - mu) / sd) - below(q, (num(m[1]) - mu) / sd));
  },
};

export const normalSameSideTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-between-same-side', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SCENES);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const za = drawZ(rng, sd, 0.2, 1.5);
    const zb = drawZ(rng, sd, 0.6, 2.6);
    if (za === null || zb === null || zb - za < 0.3) return null;
    const aa = tableArea(za);
    const ab = tableArea(zb);
    const answer = ab - aa;
    const up = rng.bool();
    const x1 = roundTo(up ? mu + za * sd : mu - zb * sd, 4);
    const x2 = roundTo(up ? mu + zb * sd : mu - za * sd, 4);
    const errors: CommonError<number>[] = [
      err(aa + ab, 'Added the two areas although both limits lie on the same side of the mean.', 'Both areas start at the mean, so the smaller one must be taken away from the larger.', true),
      err(ab, `Left out the limit nearer the mean: found the area from the mean to ${fig(up ? x2 : x1)}.`, `The part between the mean and ${fig(up ? x1 : x2)} is not wanted.`),
      err(0.5 - aa, `Found the whole tail beyond ${fig(up ? x1 : x2)}.`, `The area beyond ${fig(up ? x2 : x1)} must be left out.`),
      err(1 - answer, 'Found the area outside the two limits.', 'The question asks for the area between them.'),
      err(0.5 - ab, `Found the tail beyond ${fig(up ? x2 : x1)}.`, `The area wanted lies between ${fig(x1)} and ${fig(x2)}, not beyond them.`),
      err(aa, `Found only the area from the mean to ${fig(up ? x1 : x2)}.`, `That part lies between the mean and the nearer limit, outside the range asked for.`),
    ];
    return numericMcq(rng, {
      prompt: rich(`${stated(rng, s, mu, sd, false)} What is the probability that ${s.one} chosen at random ${s.between(fig(x1), fig(x2))}?`, [zTable([za, zb, ...decoys(rng, [za, zb])])]),
      conventions: [Z_TABLE, DP4],
      hints: ['Turn each limit into z = (x − μ) ÷ σ.', 'Both limits are on the same side of the mean: subtract the smaller table area from the larger.'],
      working: [
        { title: 'Nearer limit', text: `z = ${up ? '' : '−'}${z2(za)}; area from 0 = ${q4(aa)}` },
        { title: 'Further limit', text: `z = ${up ? '' : '−'}${z2(zb)}; area from 0 = ${q4(ab)}` },
        { title: 'Between', text: `${q4(ab)} − ${q4(aa)} = ${q4(answer)}` },
      ],
      explanation: `Both limits are ${up ? 'above' : 'below'} the mean, so the area between them is the difference of the two table areas: ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify: (q) => normalBetweenSidesTemplate.verify(q),
};

// ---------------------------------------------------------------- c6: two tails

export const normalTwoTailTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-two-tails', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SCENES);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z = drawZ(rng, sd, 0.2, 1.6);
    if (z === null) return null;
    const a = tableArea(z);
    const d = roundTo(z * sd, 4);
    const outside = rng.bool();
    const answer = outside ? 1 - 2 * a : 2 * a;
    const errors: CommonError<number>[] = outside
      ? [
          err(0.5 - a, 'Read one tail where two were needed.', `A figure can differ from the mean by more than ${fig(d)} on either side: double the tail.`, true),
          err(2 * a, `Found the chance of lying within ${fig(d)} of the mean.`, 'That is the area between the two cut-offs; the question asks for the area outside them.'),
          err(1 - a, 'Took one table area away from 1.', 'Both sides of the mean hold a table area: 1 − 2 × area.'),
        ]
      : [
          err(a, 'Took the area on one side of the mean only.', `Within ${fig(d)} of the mean covers both sides: double the table area.`, true),
          err(1 - 2 * a, `Found the chance of differing from the mean by more than ${fig(d)}.`, 'The question asks for the area between the two cut-offs.'),
          err(0.5 + a, `Found the chance of lying below μ + ${fig(d)}.`, `The left tail below μ − ${fig(d)} must be left out.`),
        ];
    const ask = outside ? `differs from the mean by more than ${fig(d)}` : `lies within ${fig(d)} of the mean`;
    return numericMcq(rng, {
      prompt: rich(`${stated(rng, s, mu, sd, false)} What is the probability that the figure for ${s.one} chosen at random ${ask}?`, [zTable([z, ...decoys(rng, [z])])]),
      conventions: [Z_TABLE, DP4],
      hints: [`The cut-offs are μ − ${fig(d)} and μ + ${fig(d)}, at z = −${z2(z)} and z = ${z2(z)}.`, 'The curve is symmetric, so both sides have the same area.'],
      working: [
        { title: 'z', text: `${fig(d)} ÷ ${fig(sd)} = ${z2(z)}; area from 0 = ${q4(a)}` },
        { title: outside ? 'Two tails' : 'Both sides', text: outside ? `1 − 2 × ${q4(a)} = ${q4(answer)}` : `2 × ${q4(a)} = ${q4(answer)}` },
      ],
      explanation: outside ? `Each tail beyond z = ±${z2(z)} holds 0.5 − ${q4(a)}; the two together hold ${q4(answer)}.` : `Each side of the mean holds ${q4(a)}; together ${q4(answer)}.`,
      answer,
      errors: probabilities(errors),
      format: DEC4,
    });
  }),
  verify(q) {
    const { sd } = muSigma(q.prompt.text);
    const out = /by more than ([\d,.]+)/.exec(q.prompt.text);
    const inn = /within ([\d,.]+) of the mean/.exec(q.prompt.text);
    const d = num((out ?? inn)?.[1]);
    const inside = below(q, d / sd) - below(q, -d / sd);
    return shows(q, out ? 1 - inside : inside);
  },
};

export const normalTwoTailCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-expected-count-two-tails', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SMALL);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z = drawZ(rng, sd, 0.3, 1.3);
    if (z === null) return null;
    const v = sd * sd;
    const d = roundTo(z * sd, 4);
    const zv = roundTo(d / v, 2);
    if (zv < 0.01 || Math.abs(zv - z) < 0.05) return null;
    const n = rng.pick([500, 800, 1000, 1200, 2000, 2500]);
    const a = tableArea(z);
    const av = tableArea(zv);
    const answer = n * (1 - 2 * a);
    if (roundSafe(answer, 0) === null) return null;
    const errors: CommonError<number>[] = [
      err(n * (0.5 - a), 'Read one tail where two were needed.', `A figure can be more than ${fig(d)} from the mean on either side: count both tails.`, true),
      err(n * (1 - 2 * av), `Divided by the variance ${fig(v)} instead of the standard deviation ${fig(sd)} when finding z.`, `z = ${fig(d)} ÷ ${fig(sd)} = ${z2(z)}.`),
      err(n * 2 * a, `Counted those within ${fig(d)} of the mean.`, 'The question asks for those outside the two cut-offs.'),
      err(n * (1 - a), 'Took one table area away from 1.', 'Both sides of the mean hold a table area: 1 − 2 × area.'),
      err(n * a, 'Counted those between the mean and one cut-off.', 'The table area runs from the mean to the cut-off; the question asks for the two tails beyond the cut-offs.'),
    ];
    return numericMcq(rng, {
      prompt: rich(
        `${stated(rng, s, mu, sd, true)} Out of ${fig(n)} ${s.noun}, how many would you expect to have a figure that differs from the mean by more than ${fig(d)}?`,
        [zTable([z, zv, ...decoys(rng, [z, zv])])],
      ),
      conventions: [Z_TABLE, WHOLE_COUNT],
      hints: ['σ is the square root of the variance.', `Find the chance of differing from the mean by more than ${fig(d)} on either side, then multiply by ${n}.`],
      working: [
        { title: 'Standard deviation', text: `σ = √${fig(v)} = ${fig(sd)}` },
        { title: 'z', text: `${fig(d)} ÷ ${fig(sd)} = ${z2(z)}; area from 0 = ${q4(a)}` },
        { title: 'Two tails', text: `1 − 2 × ${q4(a)} = ${q4(1 - 2 * a)}` },
        { title: 'Expected number', text: `${n} × ${q4(1 - 2 * a)} = ${fixed(answer, 1)}, about ${Math.round(answer)}` },
      ],
      explanation: `Both tails beyond z = ±${z2(z)} hold ${q4(1 - 2 * a)} of the area, so about ${Math.round(answer)} of the ${n} ${s.noun}.`,
      answer,
      errors,
      format: WHOLE,
    });
  }),
  verify(q) {
    const { sd } = muSigma(q.prompt.text);
    const n = num(/Out of ([\d,]+)/.exec(q.prompt.text)?.[1]);
    const d = num(/by more than ([\d,.]+)/.exec(q.prompt.text)?.[1]);
    const inside = below(q, d / sd) - below(q, -d / sd);
    return shows(q, n * (1 - inside));
  },
};

// ---------------------------------------------------------------- c7: mean and SD from two tails

const pct = (x: number) => `${fixed(x * 100, 2)}%`;

export const normalFindMeanSdTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-mean-sd-from-tails', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SCENES);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z1 = rng.int(3, 15) / 10;
    const zb = rng.int(5, 20) / 10;
    if (zb - z1 < 0.2) return null;
    const a = roundTo(mu - z1 * sd, 4);
    const b = roundTo(mu + zb * sd, 4);
    const p1 = roundTo(0.5 - tableArea(z1), 4);
    const p2 = roundTo(0.5 - tableArea(zb), 4);
    const pair = (m: number, sigma: number) => `Mean ${fixed(m, 2)}, SD ${fixed(sigma, 2)}`;
    // Both z taken as positive: μ + z1σ = a and μ + z2σ = b.
    const sameSd = (b - a) / (zb - z1);
    // The key slip must still give a believable, positive mean.
    if (a - z1 * sameSd < 0.25 * mu) return null;
    const errors: CommonError<string>[] = [
      err(pair(a - z1 * sameSd, sameSd), `Took both z values as positive, as if ${fig(a)} were above the mean too.`, `Only ${pct(p1)} lie below ${fig(a)}, so ${fig(a)} is below the mean and its z is −${z1.toFixed(2)}.`, true),
      err(pair(a + zb * sd, sd), 'Matched each z to the wrong limit.', `z = −${z1.toFixed(2)} goes with ${fig(a)}, the limit with ${pct(p1)} below it.`),
      err(pair((a + b) / 2, sd), `Took the mean as the midpoint of ${fig(a)} and ${fig(b)}.`, 'The two tails hold different shares, so the mean is not halfway between the limits.'),
    ];
    return textMcq(rng, {
      prompt: rich(
        `${s.what(rng)} are normally distributed. ${pct(p1)} of the ${s.noun} ${s.plural('below', fig(a))}, and ${pct(p2)} ${s.plural('above', fig(b))}. Find the mean and the standard deviation (SD).`,
        [zTable([z1, zb, ...decoys(rng, [z1, zb])])],
      ),
      conventions: [Z_TABLE, DP2],
      hints: ['The area between the mean and a limit is 0.5 less the tail beyond it; find that area in the table to get z.', 'A limit below the mean has a negative z. Write x = μ + zσ for both limits and solve.'],
      working: [
        { title: 'Lower limit', text: `area from 0 = 0.5 − ${q4(p1)} = ${q4(0.5 - p1)}, so z = −${z1.toFixed(2)}: ${fig(a)} = μ − ${z1.toFixed(2)}σ` },
        { title: 'Upper limit', text: `area from 0 = 0.5 − ${q4(p2)} = ${q4(0.5 - p2)}, so z = ${zb.toFixed(2)}: ${fig(b)} = μ + ${zb.toFixed(2)}σ` },
        { title: 'Solve', text: `Subtracting, ${fig(b - a)} = ${fig(z1 + zb)}σ, so σ = ${fixed(sd, 2)} and μ = ${fig(a)} + ${z1.toFixed(2)} × ${fig(sd)} = ${fixed(mu, 2)}` },
      ],
      explanation: `The two limits sit ${z1.toFixed(2)} SD below and ${zb.toFixed(2)} SD above the mean, which gives σ = ${fixed(sd, 2)} and μ = ${fixed(mu, 2)}.`,
      correct: pair(mu, sd),
      errors,
    });
  }),
  verify(q) {
    const t = /([\d.]+)% of the \w+ .*? than ([\d,.]+).*?, and ([\d.]+)% .*? than ([\d,.]+)/.exec(q.prompt.text);
    if (!t) return false;
    const [p1, a, p2, b] = [Number(t[1]) / 100, num(t[2]), Number(t[3]) / 100, num(t[4])];
    const za = -zForArea(q, roundTo(0.5 - p1, 4));
    const zb = zForArea(q, roundTo(0.5 - p2, 4));
    // μ + za σ = a and μ + zb σ = b, by Cramer's rule.
    const det = zb - za;
    const sd = (b - a) / det;
    const mu = (a * zb - b * za) / det;
    return answerText(q) === `Mean ${fixed(mu, 2)}, SD ${fixed(sd, 2)}`;
  },
};

// ---------------------------------------------------------------- c7: a cut-off value from a tail

export const normalCutOffTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-cut-off-value', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SMALL);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z = rng.int(50, 230) / 100;
    const area = tableArea(z);
    const p = roundTo(0.5 - area, 4);
    const top = rng.bool();
    const sign = top ? 1 : -1;
    const v = sd * sd;
    const answer = mu + sign * z * sd;
    if (roundSafe(answer, 2) === null) return null;
    const errors: CommonError<number>[] = [
      err(mu + sign * z * v, 'Multiplied z by the variance instead of the standard deviation.', `x = μ + zσ, and σ = √${fig(v)} = ${fig(sd)}.`, true),
      err(mu - sign * z * sd, `Went ${top ? 'below' : 'above'} the mean instead of ${top ? 'above' : 'below'} it.`, `The ${top ? 'highest' : 'lowest'} ${pct(p)} lie in the ${top ? 'upper' : 'lower'} tail.`),
      err(mu + sign * area * sd, 'Used the table area itself as z.', `The table area ${q4(area)} belongs to z = ${z.toFixed(2)}; it is z that multiplies σ.`),
    ];
    return numericMcq(rng, {
      prompt: rich(
        `${stated(rng, s, mu, sd, true)} Find the value ${top ? 'above' : 'below'} which the ${top ? 'highest' : 'lowest'} ${pct(p)} of the figures lie.`,
        [zTable([z, ...decoys(rng, [z])])],
      ),
      conventions: [Z_TABLE, DP2],
      hints: [`The area between the mean and the cut-off is 0.5 − ${q4(p)}; find it in the table to get z.`, 'σ is the square root of the variance, and x = μ + zσ.'],
      working: [
        { title: 'Area from the mean', text: `0.5 − ${q4(p)} = ${q4(area)}, so z = ${top ? '' : '−'}${z.toFixed(2)}` },
        { title: 'Standard deviation', text: `σ = √${fig(v)} = ${fig(sd)}` },
        { title: 'Cut-off', text: `${fig(mu)} ${top ? '+' : '−'} ${z.toFixed(2)} × ${fig(sd)} = ${fixed(answer, 2)}` },
      ],
      explanation: `The cut-off lies ${z.toFixed(2)} standard deviations ${top ? 'above' : 'below'} the mean: ${fixed(answer, 2)}.`,
      answer,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const { mu, sd } = muSigma(q.prompt.text);
    const t = /(highest|lowest) ([\d.]+)%/.exec(q.prompt.text);
    if (!t) return false;
    const p = Number(t[2]) / 100;
    // Φ(z) for the cut-off is 1 − p at the top and p at the bottom; find z in the table that gives it.
    const target = t[1] === 'highest' ? 1 - p : p;
    for (const z of areasIn(q).keys()) {
      for (const signed of [z, -z]) if (Math.abs(below(q, signed) - target) < 1e-9) return shows(q, mu + signed * sd);
    }
    return false;
  },
};

// ---------------------------------------------------------------- c7: the mean from a tail

export const normalUnknownMeanTemplate: Template<McqQuestion> = {
  ...mcqMeta('normal-mean-from-tail', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SMALL);
    const mu = rng.pick(s.mus);
    const sd = rng.pick(s.sds);
    const z = drawZ(rng, sd, 0.5, 2.3);
    if (z === null) return null;
    const area = tableArea(z);
    const p = roundTo(0.5 - area, 4);
    const side: Side = rng.bool() ? 'above' : 'below';
    const sign = side === 'above' ? 1 : -1;
    const x = roundTo(mu + sign * z * sd, 4);
    const errors: CommonError<number>[] = [
      err(x + sign * z * sd, `Put the mean on the wrong side of ${fig(x)}.`, `Only ${pct(p)} lie ${side} ${fig(x)}, so ${fig(x)} is ${side} the mean.`, true),
      err(x - sign * z, 'Did not multiply z by the standard deviation.', `${fig(x)} is z × σ = ${z.toFixed(2)} × ${fig(sd)} from the mean.`),
      err(x - sign * area * sd, 'Used the table area itself as z.', `The area ${q4(area)} belongs to z = ${z.toFixed(2)}.`),
      err(x - sign * z * sd * sd, 'Multiplied z by the variance instead of the standard deviation.', `σ = √${fig(sd * sd)} = ${fig(sd)}.`),
    ];
    return numericMcq(rng, {
      prompt: rich(
        `${s.what(rng)} are normally distributed with variance ${fig(sd * sd)}. ${pct(p)} of the ${s.noun} ${s.plural(side, fig(x))}. Find the mean.`,
        [zTable([z, ...decoys(rng, [z])])],
      ),
      conventions: [Z_TABLE, DP2],
      hints: [`The area between the mean and ${fig(x)} is 0.5 − ${q4(p)}; find z in the table.`, `σ is the square root of the variance, and ${fig(x)} = μ ${side === 'above' ? '+' : '−'} zσ.`],
      working: [
        { title: 'Area from the mean', text: `0.5 − ${q4(p)} = ${q4(area)}, so z = ${side === 'above' ? '' : '−'}${z.toFixed(2)}` },
        { title: 'Standard deviation', text: `σ = √${fig(sd * sd)} = ${fig(sd)}` },
        { title: 'Mean', text: `μ = ${fig(x)} ${side === 'above' ? '−' : '+'} ${z.toFixed(2)} × ${fig(sd)} = ${fixed(mu, 2)}` },
      ],
      explanation: `${fig(x)} lies ${z.toFixed(2)} standard deviations ${side} the mean, so μ = ${fixed(mu, 2)}.`,
      answer: mu,
      errors,
      format: DEC2,
    });
  }),
  verify(q) {
    const sd = Math.sqrt(after(q.prompt.text, 'with variance '));
    const t = /([\d.]+)% of the \w+ \w+ (less|more|shorter|taller) than ([\d,.]+)/.exec(q.prompt.text);
    if (!t) return false;
    const p = Number(t[1]) / 100;
    const x = num(t[3]);
    const above = t[2] === 'more' || t[2] === 'taller';
    // Φ((x − μ)/σ) is 1 − p when the tail is above x, p when below; search the table for that z.
    const target = above ? 1 - p : p;
    for (const z of areasIn(q).keys()) {
      for (const signed of [z, -z]) if (Math.abs(below(q, signed) - target) < 1e-9) return shows(q, x - signed * sd);
    }
    return false;
  },
};
