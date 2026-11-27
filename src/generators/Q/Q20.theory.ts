/**
 * Q20 recognition templates (c8): choosing the average that suits a situation, and statements about
 * the properties of the averages (which one is correct, and which one is not). Each wrong option is a
 * named slip. Verify classifies the prompt or the statements independently, by marker words or by the
 * statement bank, rather than trusting the generator's choice.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { PEOPLE, TOWNS, TRADERS, answerText, err, mcqMeta, textMcq, withRetries, type McqBody } from './Q20.shared';

// ---------------------------------------------------------------- choosing an average

type Measure = 'Arithmetic mean' | 'Median' | 'Mode' | 'Geometric mean' | 'Harmonic mean';

const MEASURES: Measure[] = ['Arithmetic mean', 'Median', 'Mode', 'Geometric mean', 'Harmonic mean'];

/** What each average suits, said when a learner picks it for a situation it does not suit. */
const SUITS: Record<Measure, string> = {
  'Arithmetic mean': 'The arithmetic mean suits a total shared equally among the observations, and it is pulled by extreme values.',
  Median: 'The median suits a typical middle value when there are extreme values or open-ended classes.',
  Mode: 'The mode suits the most frequent or most popular value.',
  'Geometric mean': 'The geometric mean suits rates of growth and ratios that multiply together.',
  'Harmonic mean': 'The harmonic mean suits rates such as speeds or prices when the distance covered or the money spent is the same each time.',
};

interface Situation {
  text: (who: string, place: string, trader: string) => string;
  correct: Measure;
  key: Measure;
  keyMistake: string;
  keyWhy: string;
  /** Averages that are also defensible here and so are never offered as wrong. */
  exclude: Measure[];
  /** Words in the prompt that identify the situation, for verify. */
  marker: RegExp;
}

const SITUATIONS: Situation[] = [
  {
    text: (who) => `${who} cycles the same 12 km to college each day, at a different speed each day. Which average of the daily speeds gives the average speed over all the days?`,
    correct: 'Harmonic mean',
    key: 'Arithmetic mean',
    keyMistake: 'Averaged the speeds directly.',
    keyWhy: 'The slow days take longer, so with equal distances the average speed is the harmonic mean of the speeds.',
    exclude: [],
    marker: /same 12 km/,
  },
  {
    text: (_who, _place, trader) => `The profit of ${trader} grew by a different percentage in each of the last five years. Which average of the yearly growth rates gives the average rate of growth?`,
    correct: 'Geometric mean',
    key: 'Arithmetic mean',
    keyMistake: 'Averaged the growth rates directly.',
    keyWhy: 'Each year’s growth works on the previous year’s figure, so the growth factors multiply and their geometric mean gives the average rate.',
    exclude: [],
    marker: /average rate of growth/,
  },
  {
    text: (_who, place) => `A readymade-garments shop in ${place} wants to know which shirt size its customers buy most often, so that it can stock more of it. Which average should it use?`,
    correct: 'Mode',
    key: 'Median',
    keyMistake: 'Chose the middle size.',
    keyWhy: 'The middle size need not be the one bought most often; the most popular size is the mode.',
    exclude: [],
    marker: /buy most often/,
  },
  {
    text: (_who, place) => `The family incomes in a village near ${place} include a few very large incomes. Which average gives a typical income that those few large incomes do not distort?`,
    correct: 'Median',
    key: 'Arithmetic mean',
    keyMistake: 'Chose the arithmetic mean.',
    keyWhy: 'The arithmetic mean is pulled up by the few very large incomes; the median is not.',
    exclude: ['Mode'],
    marker: /few very large incomes/,
  },
  {
    text: () => 'A wage table has open-ended classes “below ₹ 300” and “₹ 900 and above”. Which average can be found without assuming limits for those two classes and gives the middle wage?',
    correct: 'Median',
    key: 'Arithmetic mean',
    keyMistake: 'Chose the arithmetic mean.',
    keyWhy: 'The arithmetic mean needs a mid-value for every class, and the open-ended classes have none.',
    exclude: ['Mode'],
    marker: /open-ended classes/,
  },
  {
    text: (who) => `${who} invests the same sum in a mutual fund every month, at a different unit price each month. Which average of the unit prices gives the average price paid per unit?`,
    correct: 'Harmonic mean',
    key: 'Arithmetic mean',
    keyMistake: 'Averaged the unit prices directly.',
    keyWhy: 'The same sum buys more units when the price is low, so the average price per unit is the harmonic mean of the prices.',
    exclude: [],
    marker: /same sum in a mutual fund/,
  },
  {
    text: (who) => `${who} buys the same quantity of rice every month, at a different price each month. Which average of the monthly prices gives the average price paid per kg?`,
    correct: 'Arithmetic mean',
    key: 'Harmonic mean',
    keyMistake: 'Chose the harmonic mean.',
    keyWhy: 'With equal quantities each price counts equally, so the average price is the arithmetic mean; the harmonic mean is for equal sums of money.',
    exclude: [],
    marker: /same quantity of rice/,
  },
  {
    text: (_who, place) => `A school in ${place} wants the score each student would get if the total marks of the class were shared equally among the students. Which average is this?`,
    correct: 'Arithmetic mean',
    key: 'Median',
    keyMistake: 'Chose the middle score.',
    keyWhy: 'Sharing a total equally is exactly what the arithmetic mean does.',
    exclude: [],
    marker: /shared equally among the students/,
  },
  {
    text: () => 'The price relatives of several items are to be averaged for an index number, so that a doubling and a halving of prices balance each other. Which average should be used?',
    correct: 'Geometric mean',
    key: 'Arithmetic mean',
    keyMistake: 'Chose the arithmetic mean.',
    keyWhy: 'Relatives of 200 and 50 average to 125 arithmetically but to 100 geometrically; the geometric mean treats ratios evenly.',
    exclude: [],
    marker: /price relatives/,
  },
];

export const chooseMeasureTemplate: Template<McqQuestion> = {
  ...mcqMeta('choose-measure', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(SITUATIONS);
    const others = MEASURES.filter((m) => m !== s.correct && m !== s.key && !s.exclude.includes(m));
    const errors: CommonError<string>[] = [
      err(s.key, s.keyMistake, s.keyWhy, true),
      ...rng.shuffle(others).slice(0, 2).map((m) => err(m, `Chose the ${m.toLowerCase()}.`, SUITS[m])),
    ];
    return textMcq(rng, {
      prompt: rich(s.text(rng.pick(PEOPLE), rng.pick(TOWNS), rng.pick(TRADERS))),
      conventions: [],
      hints: ['Ask what is being averaged and what stays the same each time.'],
      working: [{ title: 'Choice', text: `${s.correct}: ${SUITS[s.correct].charAt(0).toLowerCase()}${SUITS[s.correct].slice(1)}` }],
      explanation: `${s.correct}. ${s.keyWhy}`,
      correct: s.correct,
      errors,
    });
  }),
  verify(q) {
    // Identify the situation from its marker words, then check the chosen average.
    const s = SITUATIONS.find((x) => x.marker.test(q.prompt.text));
    return s !== undefined && answerText(q) === s.correct;
  },
};

// ---------------------------------------------------------------- properties of the averages

interface Pair {
  /** A correct statement and why it holds. */
  truth: string;
  truthWhy: string;
  /** Its incorrect twin, the slip that produces it, and why it fails. */
  slip: string;
  slipMistake: string;
  slipWhy: string;
}

const PAIRS: Pair[] = [
  {
    truth: 'The sum of the deviations of the observations from their arithmetic mean is zero.',
    truthWhy: 'The mean is the balance point: deviations above it exactly cancel those below it.',
    slip: 'The sum of the deviations of the observations from their median is zero.',
    slipMistake: 'Gave the median a property that belongs to the mean.',
    slipWhy: 'Deviations cancel exactly only about the arithmetic mean.',
  },
  {
    truth: 'The sum of the squares of the deviations is least when the deviations are taken from the arithmetic mean.',
    truthWhy: 'Squared deviations are smallest about the mean.',
    slip: 'The sum of the squares of the deviations is least when the deviations are taken from the median.',
    slipMistake: 'Mixed up the least-squares property of the mean with the property of the median.',
    slipWhy: 'Squared deviations are least about the mean; absolute deviations are least about the median.',
  },
  {
    truth: 'The sum of the absolute deviations is least when the deviations are taken from the median.',
    truthWhy: 'Ignoring signs, deviations add up to the least about the median.',
    slip: 'The sum of the absolute deviations is least when the deviations are taken from the arithmetic mean.',
    slipMistake: 'Mixed up the property of the median with the least-squares property of the mean.',
    slipWhy: 'Absolute deviations are least about the median; squared deviations are least about the mean.',
  },
  {
    truth: 'For positive observations that are not all equal, AM > GM > HM.',
    truthWhy: 'The arithmetic mean is the largest of the three and the harmonic mean the smallest; they are equal only when all observations are equal.',
    slip: 'For positive observations that are not all equal, HM > GM > AM.',
    slipMistake: 'Reversed the order of the three means.',
    slipWhy: 'The order is AM ≥ GM ≥ HM, with equality only when all observations are equal.',
  },
  {
    truth: 'For two positive numbers, GM² = AM × HM.',
    truthWhy: 'For a and b, AM × HM = ((a + b) ÷ 2) × (2ab ÷ (a + b)) = ab = GM².',
    slip: 'For two positive numbers, GM = (AM + HM) ÷ 2.',
    slipMistake: 'Took the GM as the average of the AM and the HM.',
    slipWhy: 'GM is the square root of AM × HM, which is below their average unless the numbers are equal.',
  },
  {
    truth: 'The median can be read off a graph as the value where the “less than” and “more than” ogives cross.',
    truthWhy: 'At that value half the observations lie below and half above.',
    slip: 'The mode can be read off a graph as the value where the “less than” and “more than” ogives cross.',
    slipMistake: 'Gave the mode a graphical property that belongs to the median.',
    slipWhy: 'The ogives cross at the median; the mode is located from a histogram.',
  },
  {
    truth: 'If every observation is multiplied by 3 and then increased by 5, the mean is also multiplied by 3 and then increased by 5.',
    truthWhy: 'The mean follows any change of origin and scale applied to every observation.',
    slip: 'If every observation is multiplied by 3 and then increased by 5, the mean is multiplied by 3 but is not affected by the 5.',
    slipMistake: 'Thought the mean ignores a change of origin.',
    slipWhy: 'The mean is affected by both a change of scale and a change of origin.',
  },
  {
    truth: 'For a moderately skewed distribution, mean − mode = 3 × (mean − median).',
    truthWhy: 'This is the empirical relation, so mode = 3 × median − 2 × mean.',
    slip: 'For a moderately skewed distribution, mean − median = 3 × (mean − mode).',
    slipMistake: 'Put the factor 3 on the wrong side of the empirical relation.',
    slipWhy: 'The gap between the mean and the mode is three times the gap between the mean and the median.',
  },
  {
    truth: 'In a positively skewed distribution, the mean is greater than the median, and the median is greater than the mode.',
    truthWhy: 'The long tail on the right pulls the mean up the most.',
    slip: 'In a positively skewed distribution, the mode is greater than the median, and the median is greater than the mean.',
    slipMistake: 'Reversed the order of the averages for positive skew.',
    slipWhy: 'A long right tail pulls the mean up most, so mean > median > mode.',
  },
  {
    truth: 'The median is not affected by how extreme the largest and smallest observations are.',
    truthWhy: 'The median depends only on the middle position, not on how far the extremes lie.',
    slip: 'The arithmetic mean is not affected by how extreme the largest and smallest observations are.',
    slipMistake: 'Gave the mean a property that belongs to the median.',
    slipWhy: 'Every observation enters the mean, so extreme values pull it.',
  },
  {
    truth: 'In a symmetrical distribution, the mean, median and mode are equal.',
    truthWhy: 'Symmetry puts all three at the centre of the distribution.',
    slip: 'The mean, median and mode can be equal only when all the observations are equal.',
    slipMistake: 'Thought the three averages coincide only for identical observations.',
    slipWhy: 'In any symmetrical distribution they coincide.',
  },
  {
    truth: 'The combined mean of two groups is (n₁x̄₁ + n₂x̄₂) ÷ (n₁ + n₂).',
    truthWhy: 'The combined total is n₁x̄₁ + n₂x̄₂, shared among n₁ + n₂ observations.',
    slip: 'The combined mean of two groups is always the simple average of the two group means.',
    slipMistake: 'Ignored the sizes of the groups.',
    slipWhy: 'Each group mean is weighted by its size; the simple average is right only when the groups are the same size.',
  },
];

const ALL_TRUE = new Set(PAIRS.map((p) => p.truth));
const ALL_FALSE = new Set(PAIRS.map((p) => p.slip));

export const propertyTrueTemplate: Template<McqQuestion> = {
  ...mcqMeta('property-true', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [main, x, y] = rng.shuffle(PAIRS) as [Pair, Pair, Pair];
    return textMcq(rng, {
      prompt: rich(rng.pick(['Which of the following statements is correct?', 'Which one of these statements about averages is true?'])),
      conventions: [],
      hints: ['Wrong statements usually swap the mean, median and mode, or reverse an order.', 'Test a statement on two small numbers, such as 2 and 8.'],
      working: [{ title: 'Correct statement', text: `${main.truth} ${main.truthWhy}` }],
      explanation: `${main.truth} ${main.truthWhy}`,
      correct: main.truth,
      errors: [err(main.slip, main.slipMistake, main.slipWhy, true), err(x.slip, x.slipMistake, x.slipWhy), err(y.slip, y.slipMistake, y.slipWhy)],
    });
  }),
  verify(q) {
    // Exactly the chosen statement is in the bank of correct statements; every other option is a known slip.
    return ALL_TRUE.has(answerText(q)) && q.options.filter((o) => o.id !== q.answer).every((o) => ALL_FALSE.has(o.text));
  },
};

export const propertyFalseTemplate: Template<McqQuestion> = {
  ...mcqMeta('property-false', 'c8', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [main, x, y] = rng.shuffle(PAIRS) as [Pair, Pair, Pair];
    return textMcq(rng, {
      prompt: rich(rng.pick(['Which of the following statements is NOT correct?', 'Three of these statements about averages are true. Which one is false?'])),
      conventions: [],
      hints: ['Look for a statement that swaps the mean, median or mode, or reverses an order.', 'Test a statement on two small numbers, such as 2 and 8.'],
      working: [{ title: 'Incorrect statement', text: `${main.slip} ${main.slipWhy}` }],
      explanation: `The incorrect statement is: ${main.slip} ${main.slipWhy}`,
      correct: main.slip,
      errors: [
        err(main.truth, 'Picked the correct form of the rule as the wrong one.', main.truthWhy, true),
        err(x.truth, 'Took a correct statement to be false.', x.truthWhy),
        err(y.truth, 'Took a correct statement to be false.', y.truthWhy),
      ],
    });
  }),
  verify(q) {
    return ALL_FALSE.has(answerText(q)) && q.options.filter((o) => o.id !== q.answer).every((o) => ALL_TRUE.has(o.text));
  },
};
