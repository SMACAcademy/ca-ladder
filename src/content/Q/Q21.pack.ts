/**
 * Q21 Measures of dispersion: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Paper 3 conventions: standard deviation and variance are in the population form
 * (divide by n), quartiles of raw data sit at the (n + 1) ÷ 4 and 3(n + 1) ÷ 4 positions, and the
 * range of a grouped distribution is measured between class boundaries.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question, Table } from '../types';

const T = 'Q21';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Range and its coefficient',
    oneLiner: 'Range is the largest value less the smallest; its coefficient (L − S) ÷ (L + S) × 100 compares series in different units.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Quartile deviation',
    oneLiner: 'Half the gap between the quartiles, (Q3 − Q1) ÷ 2, with coefficient (Q3 − Q1) ÷ (Q3 + Q1) × 100.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Mean deviation',
    oneLiner: 'The average distance of the figures from a centre, signs ignored; it is least when measured from the median.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Standard deviation and variance',
    oneLiner: 'The square root of the mean squared deviation from the mean, found from deviations, from Σx² ÷ n − mean², or from an assumed mean.',
    links: ['c5', 'c6', 'c7'],
  },
  {
    id: 'c5',
    title: 'Combined standard deviation',
    oneLiner: 'Groups combine through their variances plus the squared gaps between each group mean and the combined mean.',
    links: ['c4'],
  },
  {
    id: 'c6',
    title: 'Change of origin and scale',
    oneLiner: 'Adding a constant leaves every measure of spread alone; multiplying by b multiplies it by |b| and the variance by b².',
    links: ['c4', 'c7'],
  },
  {
    id: 'c7',
    title: 'Coefficient of variation',
    oneLiner: 'Standard deviation ÷ mean × 100: the lower it is, the more consistent the series.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c8',
    title: 'Relations and properties of the measures',
    oneLiner: 'SD is never below MD; roughly 4 SD = 5 MD = 6 QD for near-symmetric data; the SD of 1 to n is √((n² − 1) ÷ 12).',
    links: ['c1', 'c3', 'c4'],
  },
];

// ---------------------------------------------------------------- lesson

/** Cups of tea sold on five days at two stalls with the same average of 100 cups. */
const KIRAN = [98, 102, 100, 97, 103];
const TANVI = [60, 150, 90, 130, 70];

/** Dot plot of the two stalls’ daily sales on one scale, drawn in the text colour. */
function dotPlot(): string {
  const x = (v: number) => Math.round((30 + (v - 50) * 2.6) * 10) / 10;
  const dots = (xs: number[], y: number) => xs.map((v) => `<circle cx="${x(v)}" cy="${y}" r="4"/>`).join('');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 170">',
    '<g fill="none" stroke="currentColor">',
    `<line x1="${x(50)}" y1="132" x2="${x(160)}" y2="132" stroke-width="1"/>`,
    ...[50, 100, 150].map((v) => `<line x1="${x(v)}" y1="128" x2="${x(v)}" y2="136" stroke-width="1"/>`),
    `<line x1="${x(100)}" y1="30" x2="${x(100)}" y2="128" stroke-width="1" stroke-dasharray="4 3"/>`,
    '</g>',
    '<g fill="currentColor">',
    dots(KIRAN, 52),
    dots(TANVI, 104),
    '</g>',
    '<g fill="currentColor" font-size="13">',
    `<text x="${x(50)}" y="36">Kiran</text>`,
    `<text x="${x(50)}" y="88">Tanvi</text>`,
    `<text x="${x(100) + 4}" y="24">Mean 100</text>`,
    ...[50, 100, 150].map((v) => `<text x="${x(v)}" y="152" text-anchor="middle">${v}</text>`),
    `<text x="${x(105)}" y="168" text-anchor="middle">Cups sold in a day</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q21:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: 'Kiran’s sales on the five days are 98, 102, 100, 97 and 103 cups, with a mean of 100. The squared deviations from the mean add up to 26. What is the standard deviation?',
    },
    conventions: ['Standard deviation is in the population form: divide by the number of observations, n.', 'Give the answer correct to two decimal places.'],
    hints: ['Divide 26 by the number of days, then take the square root.'],
    working: [
      { title: 'Variance', text: '26 ÷ 5 = 5.2' },
      { title: 'Standard deviation', text: '√5.2 = 2.28' },
    ],
    explanation: 'The variance is 26 ÷ 5 = 5.2 and the standard deviation is its square root, 2.28 cups.',
    options: [
      { id: 'a', text: '5.20' },
      { id: 'b', text: '2.55' },
      { id: 'c', text: '2.00' },
      { id: 'd', text: '2.28' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Did not take the square root: that is the variance.', why: 'The standard deviation is the square root of the variance, so it is back in cups.', key: true },
      { value: 'b', mistake: 'Divided by n − 1 = 4.', why: 'The population form divides by the number of observations, 5.' },
      { value: 'c', mistake: 'Gave the mean deviation.', why: 'The absolute deviations 2, 2, 0, 3 and 3 average 2; the standard deviation squares them first.' },
    ],
  },
  {
    id: 'lesson:Q21:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: 'Batter Rohan averages 50 runs with a standard deviation of 10. Batter Salim averages 25 runs with a standard deviation of 7. Which batter is more consistent?',
    },
    conventions: ['Compare consistency by the coefficient of variation.'],
    hints: ['Coefficient of variation = standard deviation ÷ mean × 100.'],
    working: [
      { title: 'Rohan', text: '10 ÷ 50 × 100 = 20%' },
      { title: 'Salim', text: '7 ÷ 25 × 100 = 28%' },
    ],
    explanation: 'Rohan’s runs vary by 20% of the mean against Salim’s 28%, so Rohan is more consistent even though Rohan’s standard deviation is larger.',
    options: [
      { id: 'a', text: 'Salim, whose standard deviation is lower' },
      { id: 'b', text: 'Rohan, whose coefficient of variation is lower' },
      { id: 'c', text: 'Salim, whose coefficient of variation is higher' },
      { id: 'd', text: 'Neither: with different means the two cannot be compared' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Compared the standard deviations.', why: 'The means differ, so the spread must be judged relative to the mean.', key: true },
      { value: 'c', mistake: 'Took a higher coefficient of variation as more consistent.', why: 'A higher coefficient of variation means more variation for the size of the mean.' },
      { value: 'd', mistake: 'Thought different means rule out a comparison.', why: 'The coefficient of variation exists to compare series whose means differ.' },
    ],
  },
];

const measuresTable: Table = {
  caption: 'Cups of tea sold on five days at Kiran’s and Tanvi’s stalls',
  head: ['Measure', 'Kiran', 'Tanvi'],
  rows: [
    ['Mean', '100', '100'],
    ['Range', '103 − 97 = 6', '150 − 60 = 90'],
    ['Coefficient of range', '6 ÷ 200 × 100 = 3.00%', '90 ÷ 210 × 100 = 42.86%'],
    ['Quartile deviation', '(102.5 − 97.5) ÷ 2 = 2.5', '(140 − 65) ÷ 2 = 37.5'],
    ['Mean deviation about the mean', '10 ÷ 5 = 2', '160 ÷ 5 = 32'],
    ['Standard deviation', '√(26 ÷ 5) = 2.28', '√(6,000 ÷ 5) = 34.64'],
    ['Coefficient of variation', '2.28%', '34.64%'],
  ],
};

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Two stalls, one average**',
      'Kiran and Tanvi run tea stalls on the same street. Over five days each sells 500 cups, an average of 100 cups a day.',
      '',
      'Kiran’s days are steady: 98, 102, 100, 97 and 103 cups. Tanvi’s swing about: 60, 150, 90, 130 and 70 cups. Kiran can boil the same amount of milk every morning and waste almost none. Tanvi either runs out by noon or throws milk away.',
      '',
      'The average is the same, so the average alone cannot tell the two stalls apart. What differs is how far the days stray from the average. That straying is called dispersion, and this topic is about measuring it.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why we need more than one measure**',
      'The simplest measure, the range, looks only at the best and worst days, so one unusual day can change it completely. The quartile deviation ignores the top and bottom quarters, which makes it steady but blind to the extremes.',
      'The mean deviation and the standard deviation use every day. The standard deviation squares the deviations, so it weighs big misses more heavily, and its algebra (combining groups, changing units) is the neatest. That is why it is the measure used most.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Range** = L − S, the largest value less the smallest. Coefficient of range = (L − S) ÷ (L + S) × 100. For a grouped distribution, L and S are the outer class boundaries.',
      '• **Quartile deviation** QD = (Q3 − Q1) ÷ 2; coefficient = (Q3 − Q1) ÷ (Q3 + Q1) × 100. For raw data Q1 is the ((n + 1) ÷ 4)th value and Q3 the (3(n + 1) ÷ 4)th, after arranging in order; for grouped data, Q = l + (position − cf) ÷ f × c at N ÷ 4 and 3N ÷ 4.',
      '• **Mean deviation** about A = Σ|x − A| ÷ n, with A the mean or the median; coefficient = MD ÷ A × 100. It is least about the median.',
      '• **Standard deviation** σ = √(Σ(x − mean)² ÷ n) = √(Σx² ÷ n − mean²); variance = σ². With deviations d = x − A from an assumed mean, σ = √(Σd² ÷ n − (Σd ÷ n)²); with u = (x − A) ÷ c, multiply the result by c. With frequencies, weight every term by f and divide by N.',
      '• **Combined** σ² = (n1(σ1² + d1²) + n2(σ2² + d2²)) ÷ (n1 + n2), where d is each group mean less the combined mean.',
      '• **Change of origin and scale**: if y = a + bx, every measure of spread of y is |b| times that of x, the variance is b² times, and a has no effect.',
      '• **Coefficient of variation** = σ ÷ mean × 100. The series with the lower value is the more consistent.',
      '• **Relations**: SD ≥ MD always; for near-symmetric data roughly 4 SD = 5 MD = 6 QD; for two figures SD = half their difference; for 1, 2, …, n, SD = √((n² − 1) ÷ 12).',
    ].join('\n'),
  },
  { type: 'table', table: measuresTable },
  {
    type: 'diagram',
    svg: dotPlot(),
    alt: 'Dot plot of cups sold on five days at two stalls on one scale from 50 to 160. Kiran’s five dots sit in a tight cluster between 97 and 103, close to the dashed line at the mean of 100. Tanvi’s five dots are spread out at 60, 70, 90, 130 and 150.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: combining two sections',
    steps: [
      {
        title: 'The facts',
        md: 'Section A has 40 students with mean mark 60 and standard deviation 8. Section B has 60 students with mean mark 50 and standard deviation 6. Find the standard deviation of all 100 students, to two decimal places.',
      },
      { title: 'Combined mean', md: '(40 × 60 + 60 × 50) ÷ 100 = (2,400 + 3,000) ÷ 100 = 54.' },
      { title: 'Gaps of the means', md: 'd1 = 60 − 54 = 6; d2 = 50 − 54 = −4.' },
      { title: 'Combined variance', md: '(40 × (8² + 6²) + 60 × (6² + 4²)) ÷ 100 = (40 × 100 + 60 × 52) ÷ 100 = (4,000 + 3,120) ÷ 100 = 71.2.' },
      { title: 'Combined standard deviation', md: '√71.2 = 8.44. Leaving out d1² and d2² would give √((40 × 64 + 60 × 36) ÷ 100) = √47.2 = 6.87, too small, because it ignores the gap between the two sections.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the coefficient of variation, not the standard deviation, measures consistency**',
      'A standard deviation of 10 runs is large for a batter who averages 25 but small for one who averages 80. The standard deviation is in the unit of the data and grows with the size of the figures.',
      'Dividing by the mean removes the unit and the size, so two series can be compared fairly: the one with the lower coefficient of variation is the more consistent.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q21.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'Range and coefficient of range',
    'Range = L − S. Coefficient of range = (L − S) ÷ (L + S) × 100, where L and S are the largest and smallest values.',
    'Daily wages from ₹ 420 to ₹ 780: range ₹ 360; coefficient 360 ÷ 1,200 × 100 = 30%.',
    'Taking the first and last figures of an unordered list as the extremes.',
  ),
  card(
    2,
    'c1',
    'Range of a grouped distribution',
    'Measure from the lower boundary of the first class to the upper boundary of the last. With inclusive classes such as 10–19, each boundary is half a unit beyond the limit.',
    'Classes 10–19 up to 50–59: boundaries 9.5 and 59.5, range 50, coefficient 50 ÷ 69 × 100 = 72.46%.',
    'Using the class limits 10 and 59 instead of the boundaries.',
  ),
  card(
    3,
    'c2',
    'Quartile deviation and its coefficient',
    'QD = (Q3 − Q1) ÷ 2. Coefficient of QD = (Q3 − Q1) ÷ (Q3 + Q1) × 100.',
    'Rents with Q1 = ₹ 2,400 and Q3 = ₹ 3,600: QD = ₹ 600; coefficient 1,200 ÷ 6,000 × 100 = 20%.',
    'Not halving Q3 − Q1, or putting the QD rather than Q3 − Q1 over Q3 + Q1.',
  ),
  card(
    4,
    'c2',
    'Finding the quartiles',
    'Raw data: arrange in order; Q1 is the ((n + 1) ÷ 4)th value and Q3 the (3(n + 1) ÷ 4)th. Grouped data: Q = l + (position − cf) ÷ f × c at positions N ÷ 4 and 3N ÷ 4.',
    'Eleven daily wages in order, from ₹ 410 to ₹ 690: Q1 is the 3rd wage and Q3 the 9th.',
    'Reading the positions off the list before arranging it in order.',
  ),
  card(
    5,
    'c3',
    'Mean deviation and its coefficient',
    'MD about A = Σ|x − A| ÷ n, with A the mean or the median. Coefficient of MD = MD ÷ A × 100.',
    'Fares of ₹ 4, ₹ 6, ₹ 9 and ₹ 13 (mean ₹ 8): deviations 4, 2, 1, 5; MD = 12 ÷ 4 = ₹ 3; coefficient 37.5%.',
    'Adding the deviations with their signs, which always gives 0 about the mean.',
  ),
  card(
    6,
    'c3',
    'The median gives the least mean deviation',
    'The sum of absolute deviations Σ|x − A| is least when A is the median. The sum of squared deviations is least when A is the mean.',
    'Prices of ₹ 2, ₹ 3 and ₹ 10: about the median ₹ 3 the absolute deviations total 8; about the mean ₹ 5 they total 10.',
    'Thinking the mean gives the least mean deviation.',
  ),
  card(
    7,
    'c4',
    'Standard deviation and variance',
    'σ = √(Σ(x − mean)² ÷ n) = √(Σx² ÷ n − mean²). The variance is σ². Both use n, the number of observations.',
    'Pocket money of ₹ 2, ₹ 4, ₹ 6 and ₹ 8: mean ₹ 5; squared deviations 9, 1, 1, 9 total 20; variance 5; σ = ₹ 2.24.',
    'Dividing by n − 1 (the sample form) or forgetting the square root.',
  ),
  card(
    8,
    'c4',
    'Shortcut and step-deviation methods',
    'With d = x − A: σ = √(Σd² ÷ n − (Σd ÷ n)²). With u = (x − A) ÷ c: work out the standard deviation of u and multiply by c.',
    'Wages coded as d = x − ₹ 500 with n = 10, Σd = 20, Σd² = 140: σ = √(14 − 4) = ₹ 3.16.',
    'Leaving out (Σd ÷ n)², or forgetting to multiply by the class width c.',
  ),
  card(
    9,
    'c4',
    'Correcting a wrongly copied figure',
    'Rebuild Σx = n × mean and Σx² = n(σ² + mean²). Swap the wrong figure for the right one in both totals, then find the new mean and variance.',
    'Ten bills with mean ₹ 20 and σ ₹ 3: Σx = 200, Σx² = 4,090. If ₹ 25 should be ₹ 15: Σx = 190, Σx² = 4,090 − 625 + 225 = 3,690; mean 19; variance 369 − 361 = 8; σ = ₹ 2.83.',
    'Correcting Σx² but keeping the old mean.',
  ),
  card(
    10,
    'c5',
    'Combined standard deviation',
    'σ² = (n1(σ1² + d1²) + n2(σ2² + d2²)) ÷ (n1 + n2), where d1 and d2 are the group means less the combined mean.',
    'Twenty shops selling a mean of 50 units a day (σ 4) and thirty selling a mean of 60 (σ 6): combined mean 56; d1 = −6, d2 = 4; σ² = (20 × 52 + 30 × 52) ÷ 50 = 52; σ = 7.21 units.',
    'Leaving out d1² and d2², or simply averaging the two standard deviations.',
  ),
  card(
    11,
    'c6',
    'Change of origin and scale',
    'If y = a + bx: the SD, range, QD and MD of y are |b| times those of x; the variance is b² times; the constant a has no effect.',
    'Wages x with SD ₹ 4, and y = 10 − 3x: SD of y = ₹ 12, variance 144.',
    'Adding a to the standard deviation, or keeping the minus sign of b.',
  ),
  card(
    12,
    'c7',
    'Coefficient of variation',
    'CV = σ ÷ mean × 100. It has no unit. The series with the lower CV is the more consistent (less variable).',
    'Shop A sells ₹ 60 thousand a day on average with σ ₹ 9 thousand (15%); shop B sells ₹ 30 thousand with σ ₹ 6 thousand (20%). A is more consistent although its σ is larger.',
    'Comparing standard deviations when the means differ.',
  ),
  card(
    13,
    'c8',
    'Relations between the measures',
    'SD ≥ MD about the mean, always. For near-symmetric data, roughly 4 SD = 5 MD = 6 QD. For two figures, SD = half their difference. For 1, 2, …, n, SD = √((n² − 1) ÷ 12).',
    'Fees with QD ₹ 20: SD ≈ 6 × 20 ÷ 4 = ₹ 30 and MD ≈ 6 × 20 ÷ 5 = ₹ 24. The SD of the token numbers 1 to 9 is √(80 ÷ 12) = 2.58.',
    'Turning the relation upside down, for example taking SD = 4 × QD ÷ 6.',
  ),
  card(
    14,
    'c8',
    'Which measure suits which data',
    'Range: quick, uses only the extremes. QD: works with open-end classes and ignores extremes. MD: uses every figure, signs dropped. SD: uses every figure, squares the deviations, and combines neatly; the most used.',
    'Incomes grouped with a top class of “₹ 1,00,000 and above” have no upper boundary, so use the quartile deviation.',
    'Using the range for data with a few extreme values.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  tables?: Table[];
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];
const SD_POP = 'Standard deviation and variance are in the population form: divide by the number of observations, n.';
const DP2 = 'Give the answer correct to two decimal places.';

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: s.tables ? { text: s.text, tables: s.tables } : { text: s.text },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'In a crate of mangoes at a market in Ratnagiri, the heaviest mango weighs 340 g and the lightest 260 g. What is the coefficient of range of the weights?',
    conventions: ['Give the answer as a percentage correct to two decimal places.'],
    hints: ['Coefficient of range = (L − S) ÷ (L + S) × 100.'],
    working: [['Coefficient of range', '(340 − 260) ÷ (340 + 260) × 100 = 80 ÷ 600 × 100 = 13.33%']],
    explanation: 'The range of 80 g is 13.33% of the sum of the extremes, 600 g.',
    options: ['23.53%', '6.67%', '13.33%', '30.77%'],
    answer: 'c',
    errors: {
      a: { mistake: 'Divided the range by the largest value only.', why: 'The coefficient divides L − S by L + S.', key: true },
      b: { mistake: 'Halved the coefficient, as if it were a quartile deviation.', why: 'Only the quartile deviation halves a spread.' },
      d: { mistake: 'Divided the range by the smallest value only.', why: 'The coefficient divides L − S by L + S.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'The marks of the candidates in a district quiz have Q1 = 45 and Q3 = 75. What is the quartile deviation?',
    conventions: [],
    hints: ['QD = (Q3 − Q1) ÷ 2.'],
    working: [['Quartile deviation', '(75 − 45) ÷ 2 = 15']],
    explanation: 'Half the gap between the quartiles: (75 − 45) ÷ 2 = 15 marks.',
    options: ['30', '15', '60', '7.5'],
    answer: 'b',
    errors: {
      a: { mistake: 'Did not halve Q3 − Q1.', why: 'Q3 − Q1 is the interquartile range; the quartile deviation is half of it.', key: true },
      c: { mistake: 'Gave the mid-quartile (Q1 + Q3) ÷ 2.', why: 'That is a measure of position, not of spread.' },
      d: { mistake: 'Divided Q3 − Q1 by 4.', why: 'The quartile deviation is (Q3 − Q1) ÷ 2.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'A variable x has a standard deviation of 5. Find the standard deviation of y = 2 − 3x.',
    conventions: [],
    hints: ['The constant 2 has no effect; the multiplier −3 changes the spread by its size, 3.'],
    working: [['Standard deviation of y', '|−3| × 5 = 15']],
    explanation: 'Adding 2 moves every figure equally; multiplying by −3 stretches the spread three times and flips it, so the standard deviation is 15.',
    options: ['15', '17', '45', '−15'],
    answer: 'a',
    errors: {
      b: { mistake: 'Let the constant 2 change the standard deviation.', why: 'Adding a constant shifts every figure equally and leaves the spread alone.', key: true },
      c: { mistake: 'Multiplied by the square of the multiplier.', why: 'Only the variance is multiplied by b² = 9.' },
      d: { mistake: 'Kept the minus sign.', why: 'A standard deviation is never negative; it is multiplied by |b| = 3.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'Find the mean deviation about the mean of the daily overtime hours of a worker: 3, 5, 8, 12 and 17.',
    conventions: [DP2],
    hints: ['The mean is 45 ÷ 5 = 9.', 'Average the absolute deviations from 9.'],
    working: [
      ['Absolute deviations', '6 + 4 + 1 + 3 + 8 = 22'],
      ['Mean deviation', '22 ÷ 5 = 4.40'],
    ],
    explanation: 'The hours lie on average 4.40 away from their mean of 9.',
    options: ['0.00', '5.50', '4.20', '4.40'],
    answer: 'd',
    errors: {
      a: { mistake: 'Added the deviations with their signs.', why: 'Deviations from the mean always total zero; the mean deviation drops the signs.', key: true },
      b: { mistake: 'Divided by n − 1 = 4.', why: 'The mean deviation divides by the number of figures, 5.' },
      c: { mistake: 'Measured the deviations from the median, 8.', why: 'The question asks about the mean, 9.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'For the scores of 10 players in a shooting event, Σx = 120 and Σx² = 1,600. Find the standard deviation.',
    conventions: [SD_POP, DP2],
    hints: ['Mean = Σx ÷ n.', 'Variance = Σx² ÷ n − mean².'],
    working: [
      ['Mean', '120 ÷ 10 = 12'],
      ['Variance', '1,600 ÷ 10 − 12² = 160 − 144 = 16'],
      ['Standard deviation', '√16 = 4'],
    ],
    explanation: 'The mean of the squares less the square of the mean gives a variance of 16, so the standard deviation is 4.',
    options: ['4.00', '12.65', '16.00', '4.22'],
    answer: 'a',
    errors: {
      b: { mistake: 'Did not subtract the square of the mean.', why: 'Variance = Σx² ÷ n − mean²; √160 is far too large.', key: true },
      c: { mistake: 'Did not take the square root: that is the variance.', why: 'The standard deviation is the square root of the variance.' },
      d: { mistake: 'Divided by n − 1 = 9.', why: 'The question uses the population form: divide by 10.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Two groups of trainees at a call centre have the same mean handling time of 40 seconds. Group P has 30 trainees with a standard deviation of 6 seconds; group Q has 20 trainees with a standard deviation of 9 seconds. Find the standard deviation of all 50 trainees.',
    conventions: [SD_POP, DP2],
    hints: ['With equal means, combine the variances weighted by the group sizes.'],
    working: [
      ['Combined variance', '(30 × 36 + 20 × 81) ÷ 50 = (1,080 + 1,620) ÷ 50 = 54'],
      ['Combined standard deviation', '√54 = 7.35'],
    ],
    explanation: 'With equal means there is no gap between the groups, so the combined variance is the weighted average of the variances, 54, and the standard deviation is 7.35 seconds.',
    options: ['7.20', '7.50', '7.35', '10.82'],
    answer: 'c',
    errors: {
      a: { mistake: 'Weighted the standard deviations by the group sizes instead of the variances.', why: 'Standard deviations do not combine directly; weight the variances and take the root.', key: true },
      b: { mistake: 'Took the simple average of the two standard deviations.', why: 'Weight the variances by the group sizes and then take the root.' },
      d: { mistake: 'Added the two variances.', why: 'The combined variance is a weighted average of the variances, not their total.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'The daily output of a machine has a mean of 80 units and a variance of 64. What is the coefficient of variation?',
    conventions: ['Give the answer as a percentage correct to two decimal places.'],
    hints: ['The standard deviation is the square root of the variance.'],
    working: [
      ['Standard deviation', '√64 = 8'],
      ['Coefficient of variation', '8 ÷ 80 × 100 = 10%'],
    ],
    explanation: 'The standard deviation of 8 units is 10% of the mean of 80 units.',
    options: ['80.00%', '10.00%', '0.10%', '8.00%'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the variance in place of the standard deviation.', why: 'The coefficient of variation puts the standard deviation over the mean.', key: true },
      c: { mistake: 'Did not multiply by 100.', why: '8 ÷ 80 = 0.10 is a ratio; as a percentage it is 10%.' },
      d: { mistake: 'Gave the standard deviation itself as a percentage.', why: 'The standard deviation must be divided by the mean.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'For the waiting times at a ration shop, the mean deviation about the mean is 12 minutes. Find the quartile deviation.',
    conventions: ['Take the approximate relation 4 × SD = 5 × MD = 6 × QD between the standard deviation, the mean deviation about the mean and the quartile deviation.'],
    hints: ['5 × MD = 6 × QD.'],
    working: [['Quartile deviation', '5 × 12 ÷ 6 = 10 minutes']],
    explanation: 'From 5 × 12 = 6 × QD, the quartile deviation is 10 minutes.',
    options: ['14.4', '15', '12', '10'],
    answer: 'd',
    errors: {
      a: { mistake: 'Turned the relation upside down.', why: '5 × MD = 6 × QD, so QD = 5 × MD ÷ 6.', key: true },
      b: { mistake: 'Gave the standard deviation, 5 × 12 ÷ 4.', why: 'The quartile deviation carries the multiplier 6.' },
      c: { mistake: 'Took the measures as equal.', why: 'The relation says 5 times one equals 6 times the other.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'The mean and standard deviation of the marks of 25 students were worked out as 60 and 6. It was later found that one mark had been copied as 45 instead of 70. Find the correct standard deviation.',
    conventions: [SD_POP, DP2],
    hints: ['Σx = 25 × 60 and Σx² = 25 × (6² + 60²) from the wrong figures.', 'Take out 45, put in 70, in both totals.'],
    working: [
      ['Wrong totals', 'Σx = 1,500; Σx² = 25 × 3,636 = 90,900'],
      ['Correct totals', 'Σx = 1,500 − 45 + 70 = 1,525; Σx² = 90,900 − 2,025 + 4,900 = 93,775'],
      ['Correct mean', '1,525 ÷ 25 = 61'],
      ['Correct standard deviation', '√(93,775 ÷ 25 − 61²) = √(3,751 − 3,721) = √30 = 5.48'],
    ],
    explanation: 'Correcting both Σx and Σx² gives a mean of 61 and a standard deviation of 5.48.',
    options: ['12.29', '5.48', '6.00', '5.59'],
    answer: 'b',
    errors: {
      a: { mistake: 'Corrected Σx² but kept the old mean of 60.', why: 'Changing 45 to 70 raises the mean to 61 as well.', key: true },
      c: { mistake: 'Left the standard deviation unchanged.', why: 'A changed figure changes the spread as well as the mean.' },
      d: { mistake: 'Divided by n − 1 = 24.', why: 'The question uses the population form: divide by 25.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'The marks of the students of a coaching class are grouped below. Find the quartile deviation.',
    tables: [
      {
        head: ['Marks', 'Number of students'],
        rows: [
          ['0–10', '6'],
          ['10–20', '8'],
          ['20–30', '12'],
          ['30–40', '10'],
          ['40–50', '4'],
        ],
      },
    ],
    conventions: ['Classes are exclusive: a class such as 10–20 includes 10 but not 20.', 'For grouped data, Q1 and Q3 are found by interpolation at the (N ÷ 4)th and (3N ÷ 4)th values.', DP2],
    hints: ['Cumulative frequencies: 6, 14, 26, 36, 40.', 'Q = l + (position − cf) ÷ f × c.'],
    working: [
      ['Q1', 'N ÷ 4 = 10, in class 10–20: 10 + (10 − 6) ÷ 8 × 10 = 15'],
      ['Q3', '3N ÷ 4 = 30, in class 30–40: 30 + (30 − 26) ÷ 10 × 10 = 34'],
      ['Quartile deviation', '(34 − 15) ÷ 2 = 9.5'],
    ],
    explanation: 'Interpolating within the quartile classes gives Q1 = 15 and Q3 = 34, so the quartile deviation is 9.50 marks.',
    options: ['9.50', '19.00', '9.72', '25.00'],
    answer: 'a',
    errors: {
      b: { mistake: 'Did not halve Q3 − Q1.', why: 'Q3 − Q1 is the interquartile range; the quartile deviation is half of it.', key: true },
      c: { mistake: 'Placed the quartiles at (N + 1) ÷ 4 and 3(N + 1) ÷ 4, as for raw data.', why: 'For a grouped distribution the quartiles are at N ÷ 4 and 3N ÷ 4.' },
      d: { mistake: 'Took half the range of the distribution.', why: 'The quartile deviation uses Q1 and Q3, not the ends of the distribution.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: two stalls, one average'),
  cardsLevel(T, 2, 'Cards: measures and rules'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q21.dispersion-properties', 'Q21.origin-scale-effect', 'Q21.qd-from-quartiles'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Range, quartiles and mean deviation', 10, 0.7, {
    templateIds: [
      'Q21.range-grouped-boundaries',
      'Q21.range-largest-from-coefficient',
      'Q21.qd-raw-data',
      'Q21.md-about-median',
      'Q21.md-coefficient',
    ],
  }),
  questionLevel(T, 7, 'medium', 'Standard deviation at work', 10, 0.7, {
    templateIds: [
      'Q21.sd-from-sums',
      'Q21.sd-assumed-mean',
      'Q21.sd-discrete-frequency',
      'Q21.combined-sd-equal-means',
      'Q21.variance-coded-data',
      'Q21.spread-after-conversion',
      'Q21.cv-raw-data',
      'Q21.cv-compare-consistency',
      'Q21.sd-first-n-natural',
      'Q21.relation-sd-md-qd',
    ],
    handwrittenIds: hwIds(6, 7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 9),
  }),
  questionLevel(
    T,
    10,
    'challenge',
    'Challenge: exam pace',
    20,
    0.6,
    { kinds: ['mcq'], difficulty: ['medium', 'complex'] },
    { timerSeconds: 45 },
  ),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Dispersion', definition: 'How far the observations of a series are spread out from one another or from a central value.' },
  { term: 'Absolute measure', definition: 'A measure of dispersion in the unit of the data, such as the range, quartile deviation, mean deviation or standard deviation.' },
  { term: 'Relative measure', definition: 'A measure of dispersion with no unit, found by dividing an absolute measure by an average or a similar figure; used to compare series.' },
  { term: 'Range', definition: 'The largest observation less the smallest.' },
  { term: 'Quartile deviation', definition: 'Half the difference between the upper and lower quartiles, (Q3 − Q1) ÷ 2; also called the semi-interquartile range.' },
  { term: 'Mean deviation', definition: 'The mean of the absolute deviations of the observations from a central value, usually the mean or the median.' },
  { term: 'Standard deviation', definition: 'The square root of the mean of the squared deviations of the observations from their mean.' },
  { term: 'Variance', definition: 'The square of the standard deviation: the mean of the squared deviations from the mean.' },
  { term: 'Coefficient of variation', definition: 'The standard deviation as a percentage of the mean; the lower it is, the more consistent the series.' },
  { term: 'Change of origin', definition: 'Adding or subtracting the same constant to every observation; it moves the average but leaves every measure of dispersion unchanged.' },
  { term: 'Change of scale', definition: 'Multiplying or dividing every observation by the same non-zero constant; measures of dispersion change by its size, the variance by its square.' },
  { term: 'Class boundary', definition: 'The point halfway between the upper limit of one class and the lower limit of the next, used to measure grouped data without gaps.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U14',
    unitTitle: 'Measures of Central Tendency and Dispersion',
    title: 'Measures of dispersion',
    summary:
      'How spread out a set of figures is: the range, quartile deviation, mean deviation, standard deviation and variance, the combined standard deviation of groups, the effect of a change of origin and scale, the coefficient of variation for comparing consistency, and the relations between the measures.',
    order: 21,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
