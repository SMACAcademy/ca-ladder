/**
 * Q20 Measures of central tendency: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Paper 3 conventions: grouped classes include their lower limit but not their
 * upper limit, a class is represented by its mid-value for the mean, the grouped median is located
 * from N/2, raw partition values from k(n + 1)/4, and every rounding is stated.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question, Table } from '../types';

const T = 'Q20';
const HW = 'hw';
/** Stated wherever an option shows a figure rounded from a longer one. */
const ROUNDED = 'Figures in the options are rounded to two decimal places.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Arithmetic mean',
    oneLiner: 'The total shared equally: Σx ÷ n for raw figures, Σfx ÷ N for a table, with mid-values standing for classes.',
    links: ['c2', 'c3', 'c4'],
  },
  {
    id: 'c2',
    title: 'Shortcuts and change of origin and scale',
    oneLiner: 'Mean = A + (Σfu ÷ N) × c; and if every observation follows y = a + bx, so do the mean, median and mode.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c3',
    title: 'Combined, corrected and missing figures',
    oneLiner: 'Work through totals: total = number × mean; combine or correct the totals, then divide again.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Weighted mean',
    oneLiner: 'Σwx ÷ Σw: figures that matter more count more, while the simple mean weights every figure equally.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c5',
    title: 'Median and partition values',
    oneLiner: 'The middle of the ordered data; quartiles, deciles and percentiles cut it into 4, 10 and 100 parts.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c6',
    title: 'Mode and the empirical relation',
    oneLiner: 'The most frequent value, interpolated within the modal class; for moderate skew, mode = 3 median − 2 mean.',
    links: ['c5', 'c1'],
  },
  {
    id: 'c7',
    title: 'Geometric and harmonic means',
    oneLiner: 'The GM averages growth factors and ratios, the HM averages speeds and prices over equal distances or sums; AM ≥ GM ≥ HM.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c8',
    title: 'Choosing and comparing averages',
    oneLiner: 'Each average suits a different job: know their properties and which one a situation calls for.',
    links: ['c5', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The worked table: marks of 40 students. */
const MARKS = { lows: [0, 10, 20, 30, 40], f: [5, 8, 15, 7, 5] };

/** "Less than" ogive of the worked table, drawn in the text colour, with the median read at N/2 = 20. */
function ogiveDiagram(): string {
  const x = (v: number) => Math.round((60 + v * 5) * 10) / 10;
  const y = (c: number) => Math.round((190 - c * 3.75) * 10) / 10;
  const cf = [0, 5, 13, 28, 35, 40];
  const points = cf.map((c, i) => `${x(i * 10)},${y(c)}`).join(' ');
  const median = 20 + (7 / 15) * 10;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="none" stroke="currentColor">',
    `<line x1="${x(0)}" y1="${y(0)}" x2="${x(50) + 6}" y2="${y(0)}" stroke-width="1"/>`,
    `<line x1="${x(0)}" y1="${y(0)}" x2="${x(0)}" y2="${y(42)}" stroke-width="1"/>`,
    `<polyline points="${points}" stroke-width="2"/>`,
    `<line x1="${x(0)}" y1="${y(20)}" x2="${x(median)}" y2="${y(20)}" stroke-width="1" stroke-dasharray="4 3"/>`,
    `<line x1="${x(median)}" y1="${y(20)}" x2="${x(median)}" y2="${y(0)}" stroke-width="1" stroke-dasharray="4 3"/>`,
    '</g>',
    '<g fill="currentColor" font-size="13">',
    ...cf.map((_, i) => `<text x="${x(i * 10)}" y="${y(0) + 16}" text-anchor="middle">${i * 10}</text>`),
    `<text x="${x(0) - 6}" y="${y(0) + 4}" text-anchor="end">0</text>`,
    `<text x="${x(0) - 6}" y="${y(20) + 4}" text-anchor="end">20</text>`,
    `<text x="${x(0) - 6}" y="${y(40) + 4}" text-anchor="end">40</text>`,
    `<text x="${x(median) + 4}" y="${y(20) - 8}">Median ≈ 24.67</text>`,
    `<text x="${x(25)}" y="${y(0) + 34}" text-anchor="middle">Marks</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q20:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Kiran’s cups sold on eight days, in order, are 38, 40, 41, 42, 44, 45, 46 and 124. What is the median number of cups?' },
    conventions: ['With an even number of figures, the median is the mean of the two middle figures.'],
    hints: ['The two middle figures are the 4th and the 5th.'],
    working: [['Middle figures', '42 and 44'], ['Median', '(42 + 44) ÷ 2 = 43']].map(([title = '', text = '']) => ({ title, text })),
    explanation: 'The middle of eight ordered figures lies between the 4th and 5th, so the median is (42 + 44) ÷ 2 = 43 cups.',
    options: [
      { id: 'a', text: '52.5' },
      { id: 'b', text: '43' },
      { id: 'c', text: '42' },
      { id: 'd', text: '81' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Worked out the arithmetic mean.', why: 'The mean, 420 ÷ 8 = 52.5, is pulled up by the festival day; the median is the middle figure.', key: true },
      { value: 'c', mistake: 'Took only the 4th figure.', why: 'With eight figures, the median is the mean of the 4th and 5th.' },
      { value: 'd', mistake: 'Took the middle of the smallest and the largest figures.', why: '(38 + 124) ÷ 2 is the mid-range, not the median.' },
    ],
  },
  {
    id: 'lesson:Q20:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Kiran rides 6 km to the wholesale market at 12 km/h and rides the same 6 km back at 6 km/h. What is the average speed for the round trip?' },
    conventions: ['Average speed = total distance ÷ total time.', ROUNDED],
    hints: ['Find the time for each half of the trip.'],
    working: [['Times', '6 ÷ 12 = 0.5 h and 6 ÷ 6 = 1 h'], ['Average speed', '12 km ÷ 1.5 h = 8 km/h']].map(([title = '', text = '']) => ({ title, text })),
    explanation: 'More time is spent at the slower speed, so the average speed is the harmonic mean 2 × 12 × 6 ÷ (12 + 6) = 8 km/h, not 9 km/h.',
    options: [
      { id: 'a', text: '8 km/h' },
      { id: 'b', text: '4 km/h' },
      { id: 'c', text: '8.49 km/h' },
      { id: 'd', text: '9 km/h' },
    ],
    answer: 'a',
    errors: [
      { value: 'd', mistake: 'Took the arithmetic mean of the two speeds.', why: 'The slow half takes twice as long, so the two speeds are not weighted equally.', key: true },
      { value: 'b', mistake: 'Used 6 km as the whole distance.', why: 'The round trip is 12 km.' },
      { value: 'c', mistake: 'Took the geometric mean of the two speeds.', why: 'For equal distances the average speed is the harmonic mean.' },
    ],
  },
];

const workedTable: Table = {
  caption: 'Marks of 40 students: the working for the mean and the median',
  head: ['Marks', 'Students (f)', 'Mid-value (m)', 'fm', 'Cumulative f'],
  rows: MARKS.lows.map((lo, i) => {
    const f = MARKS.f[i] as number;
    const cf = MARKS.f.slice(0, i + 1).reduce((s, v) => s + v, 0);
    return [`${lo}–${lo + 10}`, String(f), String(lo + 5), String(f * (lo + 5)), String(cf)];
  }),
};

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Eight days at a tea stall**',
      'Kiran runs a tea stall outside a bus depot in Hubballi and notes the cups sold each day for eight days: 40, 44, 38, 45, 41, 42, 46 and, on a festival day, 124.',
      '',
      'Kiran wants one figure for “a usual day”. Sharing all 420 cups equally over the eight days gives 52.5 cups a day. Yet only one day ever came near that: the festival day lifted the figure above seven of the eight days.',
      '',
      'Lining the days up from smallest to largest, the middle falls between 42 and 44, so 43 cups is a truer picture of a usual day. And when Kiran asks which cup size customers order most, neither figure helps: the answer is the size ordered most often.',
      '',
      'Three questions, three different averages: the arithmetic mean shares a total, the median finds the middle, and the mode finds the most frequent value.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why one festival day moves the mean but not the median**',
      'Every figure enters the mean, so one very large figure pulls it up. The median depends only on the order of the figures: make the festival day 500 cups and the median is still 43.',
      'That is why the median is preferred for incomes, house prices and any data with a few extreme values or open-ended classes, while the mean is preferred when a total really is to be shared.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The rules**',
      '• **Arithmetic mean**: x̄ = Σx ÷ n; for a table x̄ = Σfx ÷ N, with each class at its mid-value. Shortcut: x̄ = A + (Σfu ÷ N) × c, where u = (m − A) ÷ c.',
      '• **Combined mean**: (n₁x̄₁ + n₂x̄₂) ÷ (n₁ + n₂). For a corrected mean, rebuild the total (n × x̄), correct it, and divide again.',
      '• **Weighted mean**: Σwx ÷ Σw.',
      '• **Median**: the ((n + 1)/2)-th value of the ordered data. Grouped: l + ((N/2 − F) ÷ f) × c, where F is the cumulative frequency before the median class.',
      '• **Partition values**: quartiles at k(n + 1)/4 for raw data, kN/4 for grouped; deciles at kN/10 and percentiles at kN/100, by the same interpolation.',
      '• **Mode**: the most frequent value. Grouped: l + ((f₁ − f₀) ÷ (2f₁ − f₀ − f₂)) × c. For moderate skew, mean − mode = 3 × (mean − median), so mode = 3 median − 2 mean.',
      '• **GM and HM**: GM = n-th root of the product; HM = n ÷ Σ(1/x). For positive figures not all equal, AM > GM > HM; for two numbers, GM² = AM × HM.',
      '• **Change of origin and scale**: if y = a + bx for every observation, the mean, median and mode of y are a + b times those of x.',
    ].join('\n'),
  },
  { type: 'table', table: workedTable },
  {
    type: 'steps',
    title: 'Worked example: mean, median and mode of the marks table',
    steps: [
      { title: 'Mean', md: 'Σfm = 25 + 120 + 375 + 245 + 225 = 990, and N = 40, so the mean is 990 ÷ 40 = 24.75 marks.' },
      { title: 'Median class', md: 'N/2 = 20. The cumulative frequencies are 5, 13, 28, 35, 40, so the 20th student is in 20–30, with F = 13 and f = 15.' },
      { title: 'Median', md: '20 + ((20 − 13) ÷ 15) × 10 = 20 + 4.67 = 24.67 marks.' },
      { title: 'Mode', md: 'The modal class is 20–30 (f₁ = 15), with f₀ = 8 before it and f₂ = 7 after it: 20 + (7 ÷ (30 − 8 − 7)) × 10 = 24.67 marks.' },
      { title: 'Check', md: 'Mean, median and mode are almost equal because the table is nearly symmetrical about the 20–30 class.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'diagram',
    svg: ogiveDiagram(),
    alt: 'A “less than” ogive for the marks table: cumulative frequency rises from 0 at 0 marks through 5, 13, 28 and 35 to 40 at 50 marks. A dashed line across from a cumulative frequency of 20 meets the curve and drops to the marks axis at about 24.67, the median.',
  },
  {
    type: 'why',
    md: [
      '**Why average speed is not the average of the speeds**',
      'Riding 6 km at 12 km/h takes half an hour; riding 6 km back at 6 km/h takes a whole hour. The slow speed lasts twice as long, so it must count twice as much. Total distance ÷ total time gives 12 ÷ 1.5 = 8 km/h, the harmonic mean, not 9 km/h.',
      'The same reasoning makes the harmonic mean the average price when the same sum is spent each time, and the geometric mean the average rate when growth compounds year on year.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q20.card-${String(n).padStart(2, '0')}`,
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
    'Arithmetic mean of a frequency table',
    'x̄ = Σfx ÷ N, where N = Σf. For classes, use each class’s mid-value as x.',
    'Values 1, 2, 3 with frequencies 4, 10, 6: Σfx = 4 + 20 + 18 = 42, N = 20, mean = 2.1.',
    'Dividing Σfx by the number of different values instead of by N.',
  ),
  card(
    2,
    'c2',
    'Step-deviation shortcut',
    'x̄ = A + (Σfu ÷ N) × c, with u = (m − A) ÷ c, A a convenient mid-value and c the class width.',
    'A = 25, c = 10, Σfu = −1, N = 40: x̄ = 25 + (−1 ÷ 40) × 10 = 24.75.',
    'Forgetting to multiply Σfu ÷ N by c.',
  ),
  card(
    3,
    'c2',
    'Change of origin and scale',
    'If y = a + bx for every observation, then mean, median and mode of y = a + b × (those of x).',
    'Median of x = 18 and 3x + 2y = 100: y = (100 − 3x) ÷ 2, so the median of y is (100 − 54) ÷ 2 = 23.',
    'Applying the multiplier but forgetting the constant, or flipping a sign when making y the subject.',
  ),
  card(
    4,
    'c3',
    'Combined mean',
    'x̄ = (n₁x̄₁ + n₂x̄₂) ÷ (n₁ + n₂). It lies nearer the mean of the larger group.',
    '30 students averaging 60 and 20 averaging 70: (1,800 + 1,400) ÷ 50 = 64, not 65.',
    'Taking the simple average of the two means when the groups differ in size.',
  ),
  card(
    5,
    'c3',
    'Correcting a mean',
    'Rebuild the total (n × x̄), take out the wrong figures, put in the right ones, then divide by the number of observations left.',
    'Mean of 25 figures is 36 but 48 was read as 84: (900 − 84 + 48) ÷ 25 = 34.56.',
    'Correcting the total the wrong way round, or not dividing the correction by n.',
  ),
  card(
    6,
    'c4',
    'Weighted mean',
    'x̄w = Σwx ÷ Σw. Use it when the figures do not all count equally: credits, quantities, numbers of students.',
    'Pass rates 80% of 200 students and 60% of 50: (160 + 30) ÷ 250 = 76%, not 70%.',
    'Averaging the percentages without weighting them by the group sizes.',
  ),
  card(
    7,
    'c5',
    'Median of raw and discrete data',
    'Arrange in order; the median is the ((n + 1)/2)-th value. With n even, average the two middle values. For a discrete table, find the first cumulative frequency that reaches (N + 1)/2.',
    '7, 3, 9, 4, 12, 8 ordered is 3, 4, 7, 8, 9, 12: median = (7 + 8) ÷ 2 = 7.5.',
    'Taking the middle figure before arranging the data in order, or giving the position instead of the value.',
  ),
  card(
    8,
    'c5',
    'Grouped median',
    'Median = l + ((N/2 − F) ÷ f) × c, where l is the lower limit of the median class, F the cumulative frequency before it, f its frequency and c its width.',
    'N = 50, median class 30–40 with F = 16 and f = 16: 30 + (9 ÷ 16) × 10 = 35.63.',
    'Using the cumulative frequency up to and including the median class as F.',
  ),
  card(
    9,
    'c5',
    'Quartiles, deciles and percentiles',
    'Raw data: Q₁ at (n + 1)/4, Q₃ at 3(n + 1)/4, interpolating for a fraction. Grouped: positions kN/4, kN/10 and kN/100, with the median’s interpolation.',
    '11 ordered values: Q₁ is the 3rd value and Q₃ the 9th. For N = 80, D₇ is at 56 and P₂₅ at 20.',
    'Using n/4 for raw data, or confusing a decile position with a percentile position.',
  ),
  card(
    10,
    'c6',
    'Grouped mode',
    'Mode = l + ((f₁ − f₀) ÷ (2f₁ − f₀ − f₂)) × c, with f₁ the modal frequency, f₀ the class before and f₂ the class after.',
    'Modal class 20–30 with f₀ = 9, f₁ = 16, f₂ = 11: 20 + (7 ÷ 12) × 10 = 25.83.',
    'Swapping f₀ and f₂, which pulls the mode towards the wrong neighbour.',
  ),
  card(
    11,
    'c6',
    'Empirical relation',
    'For a moderately skewed distribution, mean − mode = 3 × (mean − median), so mode = 3 median − 2 mean.',
    'Mean 40 and median 37: mode = 111 − 80 = 31.',
    'Writing mode = 3 mean − 2 median, which swaps the mean and the median.',
  ),
  card(
    12,
    'c7',
    'Geometric mean and growth',
    'GM = n-th root of the product. The average rate of growth is the GM of the growth factors (1 + r/100), less 1.',
    'Growth of 44% then 0%: √(1.44 × 1.00) = 1.20, an average of 20% a year, not 22%.',
    'Averaging the yearly rates arithmetically.',
  ),
  card(
    13,
    'c7',
    'Harmonic mean and average speed',
    'HM = n ÷ Σ(1/x). Over equal distances the average speed is the HM of the speeds; spending equal sums, the average price is the HM of the prices.',
    '40 km/h out and 60 km/h back: 2 × 40 × 60 ÷ 100 = 48 km/h, not 50 km/h.',
    'Taking the arithmetic mean of the speeds.',
  ),
  card(
    14,
    'c8',
    'Which average when?',
    'Mean for sharing a total; median for extreme values and open-ended classes; mode for the most popular value; GM for growth rates and ratios; HM for rates over equal distances or sums.',
    'Shirt sizes sold 38, 40, 40, 40, 42, 44: restock the mode, 40. Incomes of ₹ 2, 3, 3, 4 and 60 lakh: the median, ₹ 3 lakh, is typical; the mean, ₹ 14.4 lakh, is not.',
    'Using the arithmetic mean by habit when the situation calls for another average.',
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

const CLASSES = 'Each class includes its lower limit but not its upper limit, so the classes are continuous.';
const DP2 = 'Give the answer correct to two decimal places.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'A batter scores 34, 52, 18, 61 and 45 runs in five matches. What is the mean score?',
    conventions: [],
    hints: ['Add the five scores and divide by 5.'],
    working: [['Total', '34 + 52 + 18 + 61 + 45 = 210'], ['Mean', '210 ÷ 5 = 42']],
    explanation: 'The mean shares the total of 210 runs equally over the five matches: 42 runs.',
    options: ['45', '42', '52.5', '39.5'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the middle score of the ordered list.', why: '45 is the median; the mean shares the total equally.', key: true },
      c: { mistake: 'Divided the total by 4.', why: 'There are five matches.' },
      d: { mistake: 'Averaged only the lowest and highest scores.', why: '(18 + 61) ÷ 2 uses two scores; the mean uses all five.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Find the median of 7, 3, 9, 4, 12 and 8.',
    conventions: ['With an even number of values, the median is the mean of the two middle values.', ROUNDED],
    hints: ['Arrange the values in order first.'],
    working: [['In order', '3, 4, 7, 8, 9, 12'], ['Median', '(7 + 8) ÷ 2 = 7.5']],
    explanation: 'In order the two middle values are 7 and 8, so the median is 7.5.',
    options: ['7', '7.17', '6.5', '7.5'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took only the 3rd value.', why: 'With six values the median is the mean of the 3rd and 4th.' },
      b: { mistake: 'Worked out the arithmetic mean.', why: '43 ÷ 6 = 7.17 is the mean, not the middle value.' },
      c: { mistake: 'Took the middle two values without arranging them in order.', why: '9 and 4 are in the middle only of the unordered list.', key: true },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'In a moderately skewed distribution, the mean is 40 and the median is 37. What is the mode?',
    conventions: ['The distribution is moderately skewed, so the empirical relation between the mean, median and mode holds.'],
    hints: ['Mode = 3 × median − 2 × mean.'],
    working: [['Mode', '3 × 37 − 2 × 40 = 111 − 80 = 31']],
    explanation: 'Mean − mode = 3 × (mean − median) gives mode = 3 × 37 − 2 × 40 = 31.',
    options: ['46', '49', '31', '39'],
    answer: 'c',
    errors: {
      a: { mistake: 'Swapped the mean and the median: 3 × 40 − 2 × 37.', why: 'Mode = 3 × median − 2 × mean.', key: true },
      b: { mistake: 'Wrote mode − mean = 3 × (mean − median).', why: 'The relation is mean − mode = 3 × (mean − median).' },
      d: { mistake: 'Put the 3 on the wrong side: mean − median = 3 × (mean − mode).', why: 'The mean–mode gap is three times the mean–median gap, not the other way round.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'A van goes from Salem to Erode at 40 km/h and returns along the same road at 60 km/h. What is its average speed for the whole journey?',
    conventions: ['Average speed = total distance ÷ total time.', ROUNDED],
    hints: ['Over two equal distances, the average speed is the harmonic mean of the speeds.'],
    working: [['Harmonic mean', '2 × 40 × 60 ÷ (40 + 60) = 4,800 ÷ 100 = 48']],
    explanation: 'The slower leg takes longer, so the average speed is the harmonic mean, 48 km/h, below the arithmetic mean of 50 km/h.',
    options: ['50 km/h', '48.99 km/h', '24 km/h', '48 km/h'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the arithmetic mean of the two speeds.', why: 'More time is spent at 40 km/h, so the two speeds are not weighted equally.', key: true },
      b: { mistake: 'Took the geometric mean of the two speeds.', why: 'For equal distances the average speed is the harmonic mean.' },
      c: { mistake: 'Left out the 2 in 2ab ÷ (a + b).', why: 'The journey is the distance there and back.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'The mean of 25 observations is 36. It is later found that the observation 48 was copied as 84. What is the correct mean?',
    conventions: [DP2],
    hints: ['Rebuild the total: 25 × 36.', 'Take out 84 and put in 48.'],
    working: [['Wrong total', '25 × 36 = 900'], ['Correct total', '900 − 84 + 48 = 864'], ['Correct mean', '864 ÷ 25 = 34.56']],
    explanation: 'Correcting the total from 900 to 864 lowers the mean by 36 ÷ 25 = 1.44, to 34.56.',
    options: ['34.56', '37.44', '32.64', '36.00'],
    answer: 'a',
    errors: {
      b: { mistake: 'Applied the correction the wrong way round.', why: 'The wrong figure 84 comes out and the right figure 48 goes in, so the total falls.', key: true },
      c: { mistake: 'Took out 84 but did not put 48 back.', why: 'The observation is still there; only its value changes.' },
      d: { mistake: 'Divided the corrected total by 24.', why: 'No observation is removed; there are still 25.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'A student scores 60 in a 4-credit paper, 75 in a 3-credit paper and 90 in a 1-credit paper. What is the mean mark weighted by credits?',
    conventions: [DP2],
    hints: ['Multiply each mark by its credits and add.', 'Divide by the total credits, 8.'],
    working: [['Σwx', '60 × 4 + 75 × 3 + 90 × 1 = 555'], ['Weighted mean', '555 ÷ 8 = 69.375, that is 69.38']],
    explanation: 'The 4-credit paper counts four times as much as the 1-credit paper, pulling the weighted mean down to 69.38.',
    options: ['75.00', '80.63', '69.38', '67.50'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the simple mean of the three marks.', why: 'The papers carry different credits, so the marks are weighted.', key: true },
      b: { mistake: 'Paired the credits with the marks in reverse order.', why: 'The 60 belongs to the 4-credit paper.' },
      d: { mistake: 'Weighted only the first paper.', why: 'Every mark is multiplied by its own credits: 4, 3 and 1.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'The table shows the ages of the members of a yoga club. Find the median age.',
    tables: [
      {
        head: ['Age (years)', 'Number of members'],
        rows: [
          ['10–20', '6'],
          ['20–30', '10'],
          ['30–40', '16'],
          ['40–50', '12'],
          ['50–60', '6'],
        ],
      },
    ],
    conventions: [CLASSES, 'For grouped data, the median class is located from N/2 and the median is found by interpolation within that class.', DP2],
    hints: ['N = 50, so N/2 = 25. The cumulative frequencies are 6, 16, 32, 44, 50.'],
    working: [['Median class', '30–40: l = 30, F = 16, f = 16, c = 10'], ['Median', '30 + ((25 − 16) ÷ 16) × 10 = 35.63']],
    explanation: 'The 25th member is in the 30–40 class; interpolating 9 of its 16 members gives a median of 35.63 years.',
    options: ['25.63 years', '35.63 years', '35.00 years', '45.63 years'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took F as the cumulative frequency up to and including the median class.', why: 'F counts the 16 members in the classes before 30–40.', key: true },
      c: { mistake: 'Gave the mid-value of the median class.', why: 'The median is interpolated within its class.' },
      d: { mistake: 'Used the upper limit 40 as l.', why: 'l is the lower limit of the median class.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'For two positive numbers, the arithmetic mean is 25 and the harmonic mean is 16. What is their geometric mean?',
    conventions: [DP2],
    hints: ['For two positive numbers, GM² = AM × HM.'],
    working: [['GM', '√(25 × 16) = √400 = 20']],
    explanation: 'GM² = AM × HM = 400, so the GM is 20. (The numbers are 10 and 40.)',
    options: ['20.50', '19.51', '20.00', '6.40'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the GM as the average of the AM and the HM.', why: 'The GM is the square root of AM × HM, not their average.', key: true },
      b: { mistake: 'Took the harmonic mean of the AM and the HM.', why: 'The relation for two numbers is GM² = AM × HM.' },
      d: { mistake: 'Took the square root of the sum of the AM and the HM.', why: 'Multiply the two means, then take the square root.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'A bus covers 60 km at 30 km/h, then 90 km at 45 km/h and then 50 km at 25 km/h. What is its average speed for the whole trip?',
    conventions: ['Average speed = total distance ÷ total time.', DP2],
    hints: ['Find the time for each part.', 'Divide the total distance by the total time.'],
    working: [['Times', '60 ÷ 30 = 2 h; 90 ÷ 45 = 2 h; 50 ÷ 25 = 2 h'], ['Average speed', '200 ÷ 6 = 33.33 km/h']],
    explanation: 'Each part takes 2 hours, so the speeds are weighted equally by time and the average speed is their arithmetic mean, 33.33 km/h. The harmonic mean applies when the distances, not the times, are equal.',
    options: ['31.40 km/h', '35.50 km/h', '30.00 km/h', '33.33 km/h'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the harmonic mean of the speeds as if the distances were equal.', why: 'The distances differ; here the times are equal, so total distance ÷ total time is the arithmetic mean of the speeds.', key: true },
      b: { mistake: 'Weighted the speeds by the distances in an arithmetic mean.', why: 'An arithmetic mean of speeds must be weighted by time, not distance.' },
      c: { mistake: 'Took the middle speed.', why: 'Average speed is total distance ÷ total time.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'The table shows the daily earnings of the autorickshaw drivers at a stand. Find the modal daily earning.',
    tables: [
      {
        head: ['Daily earning (₹ hundred)', 'Number of drivers'],
        rows: [
          ['0–10', '4'],
          ['10–20', '9'],
          ['20–30', '16'],
          ['30–40', '11'],
          ['40–50', '6'],
        ],
      },
    ],
    conventions: [CLASSES, 'For grouped data, the mode is found by interpolation, using the modal class and the classes on either side of it.', DP2],
    hints: ['The modal class is 20–30, with f₁ = 16, f₀ = 9 and f₂ = 11.'],
    working: [['Mode', '20 + ((16 − 9) ÷ (32 − 9 − 11)) × 10 = 20 + (7 ÷ 12) × 10 = 25.83']],
    explanation: 'The class before the modal class has fewer drivers than the class after it, so the mode sits above the middle of 20–30: ₹ 25.83 hundred.',
    options: ['24.17', '25.83', '35.83', '25.00'],
    answer: 'b',
    errors: {
      a: { mistake: 'Swapped f₀ and f₂.', why: 'f₀ = 9 is the class before the modal class and goes in f₁ − f₀.', key: true },
      c: { mistake: 'Used the upper limit 30 as l.', why: 'l is the lower limit of the modal class.' },
      d: { mistake: 'Gave the mid-value of the modal class.', why: 'The mode is interpolated from the neighbouring frequencies.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'Two variables are related by 3x + 2y = 100. The median of x is 18. What is the median of y?',
    conventions: ['The same rule is applied to every observation.', ROUNDED],
    hints: ['Make y the subject: y = (100 − 3x) ÷ 2.'],
    working: [['Median of y', '(100 − 3 × 18) ÷ 2 = 46 ÷ 2 = 23']],
    explanation: 'The median follows the same rule as the observations, so it is (100 − 54) ÷ 2 = 23.',
    options: ['23', '77', '46', '21.33'],
    answer: 'a',
    errors: {
      b: { mistake: 'Added 3x instead of subtracting it when making y the subject.', why: '2y = 100 − 3x.', key: true },
      c: { mistake: 'Did not divide by 2.', why: 'The relation gives 2y; y is half of it.' },
      d: { mistake: 'Swapped the coefficients of x and y.', why: 'x carries 3 and y carries 2.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'Which of the following statements is correct?',
    conventions: [],
    hints: ['Recall which average each least-deviation property belongs to.'],
    working: [['Property', 'The sum of absolute deviations is least about the median.']],
    explanation: 'Absolute deviations are least about the median; squared deviations are least about the mean, and deviations sum to zero only about the mean.',
    options: [
      'The sum of the absolute deviations is least when they are taken from the arithmetic mean.',
      'The sum of the deviations from the median is always zero.',
      'For positive numbers not all equal, HM > GM > AM.',
      'The sum of the absolute deviations is least when they are taken from the median.',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Mixed up the property of the median with the least-squares property of the mean.', why: 'Absolute deviations are least about the median.', key: true },
      b: { mistake: 'Gave the median a property of the mean.', why: 'Deviations sum to zero only about the arithmetic mean.' },
      c: { mistake: 'Reversed the order of the three means.', why: 'AM > GM > HM for positive figures not all equal.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: eight days at a tea stall'),
  cardsLevel(T, 2, 'Cards: formulas and properties'),
  questionLevel(T, 3, 'recognition', 'Spot the right average', 10, 0.8, {
    templateIds: ['Q20.choose-measure', 'Q20.property-true', 'Q20.property-false', 'Q20.mode-discrete', 'Q20.empirical-relation'],
    handwrittenIds: hwIds(3, 12),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(1, 2, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(11) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Combined, corrected and weighted means', 10, 0.7, {
    templateIds: ['Q20.am-step-deviation', 'Q20.origin-scale-relation', 'Q20.corrected-mean', 'Q20.combined-find-other', 'Q20.weighted-pass-percent'],
    handwrittenIds: hwIds(5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Median, quartiles and mode from tables', 10, 0.7, {
    templateIds: ['Q20.median-grouped', 'Q20.quartile-raw', 'Q20.quartile-grouped', 'Q20.mode-grouped'],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 8, 'medium', 'Geometric and harmonic means at work', 10, 0.7, {
    templateIds: ['Q20.gm-growth-rate', 'Q20.average-price', 'Q20.am-gm-hm-two-numbers', 'Q20.hm-average-speed'],
    handwrittenIds: hwIds(8),
  }),
  questionLevel(T, 9, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 10, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 10) }),
  questionLevel(T, 11, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 60 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Arithmetic mean', definition: 'The total of the observations divided by their number: the value each would have if the total were shared equally.' },
  { term: 'Weighted mean', definition: 'A mean in which each figure is multiplied by a weight showing how much it counts, divided by the total of the weights.' },
  { term: 'Median', definition: 'The middle value of the observations arranged in order, with as many observations below it as above it.' },
  { term: 'Quartiles', definition: 'The three values that split ordered data into four equal parts; the second quartile is the median.' },
  { term: 'Deciles and percentiles', definition: 'The values that split ordered data into ten and a hundred equal parts.' },
  { term: 'Mode', definition: 'The value that occurs most often; for grouped data, a value interpolated within the class with the highest frequency.' },
  { term: 'Geometric mean', definition: 'The n-th root of the product of n positive observations; the right average for growth rates and ratios.' },
  { term: 'Harmonic mean', definition: 'The number of observations divided by the sum of their reciprocals; the right average for speeds over equal distances.' },
  { term: 'Ogive', definition: 'A graph of cumulative frequencies against class limits; the “less than” and “more than” ogives cross at the median.' },
  { term: 'Empirical relation', definition: 'For a moderately skewed distribution, mean − mode = 3 × (mean − median).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U14',
    unitTitle: 'Measures of Central Tendency and Dispersion',
    title: 'Measures of central tendency',
    summary:
      'The averages of Paper 3 statistics: the arithmetic mean and its shortcuts, combined, corrected and weighted means, the median and partition values, the mode and the empirical relation, the geometric and harmonic means, and how to choose between them.',
    order: 20,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
