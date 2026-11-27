/**
 * Q24 Correlation: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 3 conventions: covariance and standard deviation in the population form (divide
 * by n), Spearman's coefficient with the tie correction m(m² − 1) ÷ 12 when ranks are tied, rank 1
 * for the highest value, and answers to the decimal places each question states.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q24';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Scatter diagrams and kinds of correlation',
    oneLiner: 'Points rising from left to right show positive correlation, falling points negative; points on one straight line give r = ±1, and r = 0 rules out only a straight-line relation.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Karl Pearson’s r by deviations',
    oneLiner: 'r = Cov(x, y) ÷ (σx σy) = Σdxdy ÷ √(Σdx² × Σdy²), with deviations taken from the actual means.',
    links: ['c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'Karl Pearson’s r by the direct method',
    oneLiner: 'r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)), worked from the sums without finding the means.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Change of origin and scale',
    oneLiner: 'r does not change when constants are added or when a series is multiplied by a positive number; a negative factor on one series reverses the sign.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c5',
    title: 'Spearman’s rank correlation',
    oneLiner: 'R = 1 − 6Σd² ÷ (n(n² − 1)), where d is the difference between the two ranks of each item.',
    links: ['c6', 'c1'],
  },
  {
    id: 'c6',
    title: 'Rank correlation with tied ranks',
    oneLiner: 'Tied values share the average of their places, and each group of m ties adds m(m² − 1) ÷ 12 to Σd².',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Concurrent deviation',
    oneLiner: 'r_c = ±√(±(2c − m) ÷ m): c concurrent changes out of m, one fewer than the observations, with the sign of 2c − m.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c8',
    title: 'Properties of r and determination',
    oneLiner: 'r lies from −1 to +1, has no unit and is symmetric in x and y; r² is the share of the variation explained and 1 − r² the share left unexplained.',
    links: ['c1', 'c2'],
  },
];

// ---------------------------------------------------------------- lesson

/** Scatter of the tea-stall data: temperature 14 to 30 °C against cups 70 to 48, drawn in the text colour. */
function scatterDiagram(): string {
  const pts: [number, number][] = [
    [60, 40],
    [120, 78],
    [180, 116],
    [240, 167],
    [300, 180],
  ];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="none" stroke="currentColor" stroke-width="1.5">',
    '<line x1="40" y1="200" x2="320" y2="200"/>',
    '<line x1="40" y1="200" x2="40" y2="20"/>',
    '<line x1="60" y1="44" x2="300" y2="184" stroke-dasharray="4 4"/>',
    '</g>',
    '<g fill="currentColor" font-size="12">',
    ...pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`),
    '<text x="180" y="222" text-anchor="middle">Temperature (°C): 14 to 30</text>',
    '<text x="48" y="16">Cups sold: 70 down to 48</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q24:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Two judges ranked 5 rangoli entries with no ties. The sum of the squares of the rank differences is Σd² = 8. What is Spearman’s rank correlation coefficient?' },
    conventions: ['Use R = 1 − 6Σd² ÷ (n(n² − 1)).', 'Give the answer correct to three decimal places.'],
    hints: ['n(n² − 1) = 5 × 24 = 120.'],
    working: [
      { title: 'Fraction', text: '6 × 8 ÷ 120 = 0.4' },
      { title: 'Coefficient', text: 'R = 1 − 0.4 = 0.600' },
    ],
    explanation: 'R = 1 − 6Σd² ÷ (n(n² − 1)) = 1 − 48 ÷ 120 = 0.600.',
    options: [
      { id: 'a', text: '0.400' },
      { id: 'b', text: '0.616' },
      { id: 'c', text: '0.600' },
      { id: 'd', text: '−1.400' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Stopped at 6Σd² ÷ (n(n² − 1)) and did not take it away from 1.', why: 'R = 1 − 6Σd² ÷ (n(n² − 1)).', key: true },
      { value: 'b', mistake: 'Used n³ = 125 in place of n³ − n = 120.', why: 'The denominator is n(n² − 1).' },
      { value: 'd', mistake: 'Wrote n(n − 1) = 20 in place of n(n² − 1).', why: 'The denominator is n(n² − 1) = n³ − n.' },
    ],
  },
  {
    id: 'lesson:Q24:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Between the hours of study and the marks of a class, r = 0.8. What percentage of the variation in marks is explained by the hours of study?' },
    conventions: ['The share explained is the coefficient of determination, r².'],
    hints: ['Square r.'],
    working: [{ title: 'Coefficient of determination', text: 'r² = 0.8² = 0.64, that is 64%' }],
    explanation: 'The coefficient of determination r² = 0.64, so 64% of the variation in marks is explained.',
    options: [
      { id: 'a', text: '80%' },
      { id: 'b', text: '64%' },
      { id: 'c', text: '36%' },
      { id: 'd', text: '20%' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took r itself as the share explained.', why: 'The share explained is r², not r.', key: true },
      { value: 'c', mistake: 'Gave the share left unexplained, 1 − r².', why: 'The question asks for the share explained.' },
      { value: 'd', mistake: 'Took 1 − r.', why: 'The share explained is r².' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Hot days at a tea stall**',
      'Ravi runs a tea stall outside a bus stand. On cool mornings the queue is long; on hot afternoons it is short. Ravi suspects that the two figures, the temperature and the cups sold, move together in opposite directions.',
      '',
      'Plotting each day as a point, with temperature across and cups up, gives a scatter diagram. If the points drift downwards from left to right, the correlation is negative; if they drift upwards, positive; if they show no drift, there is little or no linear correlation.',
      '',
      'A picture shows the direction, but not how strong the link is. For that we need one number, the coefficient of correlation, which runs from minus one for a perfect falling line to plus one for a perfect rising line.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: scatterDiagram(),
    alt: 'Scatter diagram of five days at the tea stall. Temperature rises from 14 to 30 degrees along the horizontal axis and cups sold fall from 70 to 48 up the vertical axis. The five points fall from the top left to the bottom right, close to a dashed straight line: a strong negative correlation.',
  },
  {
    type: 'text',
    md: [
      '**From the picture to the formulas**',
      '• **Covariance**: Cov(x, y) = Σ(x − x̄)(y − ȳ) ÷ n. It is positive when x and y tend to be above their means together.',
      '• **Karl Pearson’s coefficient**: r = Cov(x, y) ÷ (σx σy) = Σdxdy ÷ √(Σdx² × Σdy²), with dx = x − x̄ and dy = y − ȳ.',
      '• **Direct method**: r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)).',
      '• **Origin and scale**: if u = (x − a) ÷ h and v = (y − b) ÷ k, then r(u, v) = r(x, y) when h and k have the same sign, and −r(x, y) when they differ.',
      '• **Spearman’s rank correlation**: R = 1 − 6Σd² ÷ (n(n² − 1)); with ties, add m(m² − 1) ÷ 12 to Σd² for each group of m tied values.',
      '• **Concurrent deviation**: r_c = ±√(±(2c − m) ÷ m), with m one fewer than the number of observations and both signs those of 2c − m.',
      '• **Coefficients of determination and non-determination**: r², the share of the variation in y explained by x, and 1 − r², the share left unexplained.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Ravi’s five days, worked by deviations from the means (x̄ = 22, ȳ = 58)',
      head: ['Temperature x (°C)', 'Cups y', 'dx', 'dy', 'dx²', 'dy²', 'dxdy'],
      rows: [
        ['14', '70', '−8', '12', '64', '144', '−96'],
        ['18', '64', '−4', '6', '16', '36', '−24'],
        ['22', '58', '0', '0', '0', '0', '0'],
        ['26', '50', '4', '−8', '16', '64', '−32'],
        ['30', '48', '8', '−10', '64', '100', '−80'],
        ['Total', '—', '0', '0', '160', '344', '−232'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why the deviations are taken from the means**',
      'A product dx × dy is positive when a day is above both means or below both, and negative when it is above one and below the other. Adding the products shows which happens more. Here every product is negative or zero: hot days sell fewer cups.',
      'Dividing by √(Σdx² × Σdy²) removes the units and the size of the figures, so r = −232 ÷ √(160 × 344) = −0.99 whether temperature is measured in degrees Celsius or Fahrenheit.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: rank correlation with a tie',
    steps: [
      { title: 'The data', md: 'Six students score 80, 72, 72, 65, 60 and 54 in Accounts, and 70, 75, 62, 58, 64 and 50 in Economics.' },
      { title: 'Rank each subject from the highest', md: 'Accounts: 1, 2.5, 2.5, 4, 5, 6 (the two 72s share places 2 and 3). Economics: 2, 1, 4, 5, 3, 6.' },
      { title: 'Differences', md: 'd = −1, 1.5, −1.5, −1, 2, 0, so Σd² = 1 + 2.25 + 2.25 + 1 + 4 + 0 = 10.5.' },
      { title: 'Tie correction', md: 'One group of m = 2 ties adds 2(2² − 1) ÷ 12 = 0.5, so the corrected total is 11.' },
      { title: 'Coefficient', md: 'R = 1 − 6 × 11 ÷ (6 × 35) = 1 − 66 ÷ 210 = 0.686.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why correlation is not cause**',
      'A high r says that two series move together, not that one moves the other. Sales of umbrellas and of raincoats are highly correlated because rain drives both.',
      'A low r is not proof of no link either: r measures only a straight-line relation, and a curved relation can give r = 0.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q24.card-${String(n).padStart(2, '0')}`,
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
    'Reading a scatter diagram',
    'Points rising from left to right show positive correlation; falling points show negative correlation; points on one straight line give r = +1 or −1; no drift means r near 0.',
    'Five points on one line falling from (2, 40) to (10, 8) give r = −1.',
    'Calling a tight band of points perfect correlation: r = ±1 needs every point on one line.',
  ),
  card(
    2,
    'c1',
    'r = 0 and curved relations',
    'r measures only straight-line relation. A curved relation, such as y = (x − 3)² for x = 1 to 5, gives r = 0 although y depends exactly on x.',
    'x: 1, 2, 3, 4, 5 and y: 4, 1, 0, 1, 4 give Σdxdy = 0, so r = 0.',
    'Reading r = 0 as proof that x and y are unrelated.',
  ),
  card(
    3,
    'c2',
    'Covariance',
    'Cov(x, y) = Σ(x − x̄)(y − ȳ) ÷ n = Σxy ÷ n − x̄ȳ. Its sign gives the direction of the relation; its size depends on the units.',
    'Σ(x − x̄)(y − ȳ) = 48 for 6 pairs gives Cov(x, y) = 8.',
    'Dividing by n − 1 when the question uses the population form.',
  ),
  card(
    4,
    'c2',
    'Karl Pearson’s coefficient by deviations',
    'r = Cov(x, y) ÷ (σx σy) = Σdxdy ÷ √(Σdx² × Σdy²), with dx and dy taken from the actual means.',
    'Σdx² = 40, Σdy² = 90 and Σdxdy = 48 give r = 48 ÷ √3,600 = 48 ÷ 60 = 0.8.',
    'Dividing by Σdx² alone, or squaring the result and giving r².',
  ),
  card(
    5,
    'c3',
    'Direct method from sums',
    'r = (nΣxy − ΣxΣy) ÷ √((nΣx² − (Σx)²)(nΣy² − (Σy)²)). It avoids decimal means.',
    'n = 5, Σx = 15, Σy = 25, Σx² = 55, Σy² = 135, Σxy = 81: r = (405 − 375) ÷ √(50 × 50) = 0.6.',
    'Using Σxy ÷ √(Σx² × Σy²) with no correction for the means.',
  ),
  card(
    6,
    'c2',
    'r from the variance of a sum or difference',
    'Var(x ± y) = σx² + σy² ± 2r σx σy, so r can be found when the three variances are known.',
    'Var x = 25, Var y = 16 and Var(x − y) = 9: 9 = 41 − 40r, so r = 0.8.',
    'Leaving out the 2 in 2r σx σy, which doubles r.',
  ),
  card(
    7,
    'c4',
    'Change of origin and scale',
    'If u = (x − a) ÷ h and v = (y − b) ÷ k, then r(u, v) = r(x, y) when h and k have the same sign and −r(x, y) when their signs differ.',
    'r(x, y) = 0.45, u = (x − 10) ÷ 2 and v = (50 − y) ÷ 3: v reverses y, so r(u, v) = −0.45.',
    'Rescaling r by h ÷ k, or missing the sign change hidden in (b − y).',
  ),
  card(
    8,
    'c4',
    'Covariance after a change of scale',
    'Cov(u, v) = Cov(x, y) ÷ (h × k) for u = (x − a) ÷ h and v = (y − b) ÷ k. The origins drop out; the scale factors do not.',
    'Cov(x, y) = 60, u = (x − 5) ÷ 2, v = (y − 8) ÷ 5: Cov(u, v) = 60 ÷ 10 = 6.',
    'Leaving the covariance unchanged, as if it were free of scale like r.',
  ),
  card(
    9,
    'c5',
    'Spearman’s rank correlation',
    'R = 1 − 6Σd² ÷ (n(n² − 1)), where d is the difference between the two ranks of each item. Rank 1 goes to the highest value in both series.',
    'n = 7 and Σd² = 14: R = 1 − 84 ÷ 336 = 0.75.',
    'Stopping at 6Σd² ÷ (n(n² − 1)), or writing n(n − 1) for n(n² − 1).',
  ),
  card(
    10,
    'c6',
    'Tied ranks',
    'Tied values share the average of the places they occupy. For each group of m tied values add m(m² − 1) ÷ 12 to Σd² before using the formula.',
    'Two values tied for 2nd and 3rd place each get rank 2.5, and the group adds 2(4 − 1) ÷ 12 = 0.5; three tied values add 3(9 − 1) ÷ 12 = 2.',
    'Averaging the ranks but leaving out the correction.',
  ),
  card(
    11,
    'c7',
    'Coefficient of concurrent deviation',
    'Mark each change + or −, count c, the changes whose signs agree, out of m = number of observations − 1. Then r_c = ±√(±(2c − m) ÷ m), both signs those of 2c − m.',
    '12 observations give m = 11; with c = 8, r_c = +√(5 ÷ 11) = 0.67.',
    'Taking m as the number of observations rather than the number of changes.',
  ),
  card(
    12,
    'c8',
    'Properties of r',
    'r lies from −1 to +1, has no unit, is the same for x on y as for y on x, and is unchanged by a change of origin and by a positive change of scale.',
    'Converting heights from cm to inches and weights from kg to pounds leaves r = 0.62 unchanged.',
    'Treating a high r as proof that one series causes the other.',
  ),
  card(
    13,
    'c8',
    'Coefficient of determination',
    'r² is the share of the variation in y explained by x; 1 − r² is the share left unexplained. r takes the sign of the covariance.',
    'r = −0.7 gives r² = 0.49: 49% of the variation is explained and 51% is not.',
    'Reading r = 0.7 as 70% of the variation explained.',
  ),
  card(
    14,
    'c2',
    'A missing standard deviation or variance',
    'From r = Cov(x, y) ÷ (σx σy), σy = Cov(x, y) ÷ (r σx). Take σx as the square root of the variance of x, and square σy if the variance of y is asked.',
    'Cov(x, y) = 27, r = 0.75 and Var(x) = 16: σy = 27 ÷ (0.75 × 4) = 9, so Var(y) = 81.',
    'Stopping at σy when the variance is asked, or using Var(x) in place of σx.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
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
    prompt: { text: s.text },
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

const DP2 = 'Give the answer correct to two decimal places.';
const DP3 = 'Give the answer correct to three decimal places.';
const SPEARMAN = 'Use R = 1 − 6Σd² ÷ (n(n² − 1)).';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'On a scatter diagram of the price of a cold drink and the bottles sold at a canteen in Udupi, every point lies on one straight line that falls from left to right. What is the coefficient of correlation?',
    conventions: [],
    hints: ['A falling line means negative correlation; one exact line means perfect correlation.'],
    working: [['Reading', 'Falling and exactly on one line: perfect negative correlation, r = −1.']],
    explanation: 'Every point lies on a falling straight line, so the correlation is perfect and negative: r = −1.',
    options: ['+1', '−1', '0', 'Between −1 and 0'],
    answer: 'b',
    errors: {
      a: { mistake: 'Read the direction backwards.', why: 'Points falling from left to right show negative correlation.', key: true },
      c: { mistake: 'Took a clear straight-line pattern for no correlation.', why: 'Points on one line show the strongest possible correlation.' },
      d: { mistake: 'Missed that every point lies exactly on the line.', why: 'When all points are on one straight line, r is exactly ±1.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'For the rainfall x and the crop yield y of a district, Cov(x, y) = −12, σx = 4 and σy = 5. Find Karl Pearson’s coefficient of correlation.',
    conventions: ['Use r = Cov(x, y) ÷ (σx σy).', DP2],
    hints: ['Divide the covariance by the product of the standard deviations.'],
    working: [['Coefficient', 'r = −12 ÷ (4 × 5) = −12 ÷ 20 = −0.60']],
    explanation: 'r = Cov(x, y) ÷ (σx σy) = −12 ÷ 20 = −0.60.',
    options: ['0.60', '−0.60', '−1.33', '−0.03'],
    answer: 'b',
    errors: {
      a: { mistake: 'Dropped the minus sign of the covariance.', why: 'r takes the sign of the covariance.', key: true },
      c: { mistake: 'Divided by σx + σy = 9.', why: 'The standard deviations are multiplied, not added.' },
      d: { mistake: 'Divided by the product of the variances, 16 × 25 = 400.', why: 'r uses the standard deviations, not their squares.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'The coefficient of correlation between x and y is 0.45. If u = (x − 10) ÷ 2 and v = (50 − y) ÷ 3, what is the coefficient of correlation between u and v?',
    conventions: [DP2],
    hints: ['Look at the sign each change puts on the deviations.'],
    working: [
      ['u', 'u = (x − 10) ÷ 2 multiplies the deviations of x by +1/2.'],
      ['v', 'v = (50 − y) ÷ 3 multiplies the deviations of y by −1/3.'],
      ['Result', 'The factors have opposite signs, so r(u, v) = −0.45.'],
    ],
    explanation: 'r ignores changes of origin and size of scale; only the opposite signs of the two factors matter: r(u, v) = −0.45.',
    options: ['−0.30', '0.45', '−0.68', '−0.45'],
    answer: 'd',
    errors: {
      b: { mistake: 'Kept the sign although (50 − y) reverses y.', why: 'Writing (b − y) multiplies the deviations of y by a negative number, which reverses the sign of r.', key: true },
      a: { mistake: 'Multiplied r by 2 ÷ 3.', why: 'r has no unit: a change of scale does not change its size.' },
      c: { mistake: 'Multiplied r by 3 ÷ 2.', why: 'r has no unit: a change of scale does not change its size.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'Which of these cannot be the value of a coefficient of correlation?',
    conventions: [],
    hints: ['r lies from −1 to +1, both ends included.'],
    working: [['Rule', 'Every coefficient of correlation lies from −1 to +1.']],
    explanation: '1.2 is greater than 1, so it cannot be a coefficient of correlation; −0.95, 0 and 1 all lie from −1 to +1.',
    options: ['−0.95', '0', '1', '1.2'],
    answer: 'd',
    errors: {
      a: { mistake: 'Thought r cannot be negative.', why: 'Negative values show negative correlation, down to −1.', key: true },
      b: { mistake: 'Thought r cannot be 0.', why: 'r = 0 shows no linear correlation.' },
      c: { mistake: 'Thought r cannot reach 1.', why: 'r = 1 shows perfect positive correlation.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Two interviewers ranked 7 candidates with no ties, and the sum of the squares of the rank differences is 14. Find Spearman’s rank correlation coefficient.',
    conventions: [SPEARMAN, DP3],
    hints: ['n(n² − 1) = 7 × 48 = 336.'],
    working: [
      ['Fraction', '6 × 14 ÷ 336 = 84 ÷ 336 = 0.25'],
      ['Coefficient', 'R = 1 − 0.25 = 0.750'],
    ],
    explanation: 'R = 1 − 6Σd² ÷ (n(n² − 1)) = 1 − 0.25 = 0.750.',
    options: ['0.250', '0.750', '0.755', '−1.000'],
    answer: 'b',
    errors: {
      a: { mistake: 'Did not take 6Σd² ÷ (n(n² − 1)) away from 1.', why: 'R = 1 − 6Σd² ÷ (n(n² − 1)).', key: true },
      c: { mistake: 'Used n³ = 343 in place of n³ − n = 336.', why: 'The denominator is n(n² − 1).' },
      d: { mistake: 'Wrote n(n − 1) = 42 in place of n(n² − 1).', why: 'The denominator is n(n² − 1) = n³ − n.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Five students scored 60, 55, 55, 48 and 40 in Mathematics and 58, 60, 50, 45 and 42 in Statistics (in the same order). Find Spearman’s rank correlation coefficient.',
    conventions: ['In each series, rank 1 goes to the highest value.', 'Tied values share the average of their ranks, and each group of m tied values adds m(m² − 1) ÷ 12 to Σd².', DP3],
    hints: ['The two 55s share ranks 2 and 3.', 'Add the tie correction to Σd² before using the formula.'],
    working: [
      ['Ranks', 'Mathematics: 1, 2.5, 2.5, 4, 5; Statistics: 2, 1, 3, 4, 5'],
      ['Σd²', '1 + 2.25 + 0.25 + 0 + 0 = 3.5'],
      ['Tie correction', '2(2² − 1) ÷ 12 = 0.5'],
      ['Coefficient', 'R = 1 − 6 × 4 ÷ 120 = 0.800'],
    ],
    explanation: 'With the tie correction, R = 1 − 6 × (3.5 + 0.5) ÷ (5 × 24) = 0.800.',
    options: ['0.825', '0.200', '0.800', '0.808'],
    answer: 'c',
    errors: {
      a: { mistake: 'Left out the tie correction.', why: 'The tied pair adds 2(2² − 1) ÷ 12 = 0.5 to Σd².', key: true },
      b: { mistake: 'Did not take the fraction away from 1.', why: 'R = 1 − 6(Σd² + correction) ÷ (n(n² − 1)).' },
      d: { mistake: 'Used n³ = 125 in place of n³ − n = 120.', why: 'The denominator is n(n² − 1).' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'From 12 pairs of observations of the price and the supply of a vegetable, 8 of the changes from one observation to the next were concurrent. Find the coefficient of concurrent deviation.',
    conventions: ['Use r_c = ±√(±(2c − m) ÷ m), where m is one fewer than the number of pairs of observations; both signs are those of 2c − m.', DP2],
    hints: ['12 observations give 11 changes.'],
    working: [
      ['m', '12 − 1 = 11'],
      ['Inside the root', '(2 × 8 − 11) ÷ 11 = 5 ÷ 11 = 0.4545'],
      ['Coefficient', 'r_c = +√0.4545 = 0.67'],
    ],
    explanation: 'With m = 11 and c = 8, 2c − m = 5 is positive, so r_c = +√(5 ÷ 11) = 0.67.',
    options: ['0.58', '0.45', '0.67', '−0.67'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took m as 12, the number of observations.', why: '12 observations give only 11 changes.', key: true },
      b: { mistake: 'Did not take the square root.', why: 'r_c = ±√(±(2c − m) ÷ m).' },
      d: { mistake: 'Gave the coefficient the negative sign.', why: '2c − m = 5 is positive, so r_c is positive.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'For two variables x and y, the covariance is 16, the coefficient of correlation is 0.8 and the variance of x is 25. Find the variance of y.',
    conventions: ['Use r = Cov(x, y) ÷ (σx σy).', DP2],
    hints: ['σx = √25 = 5.', 'Solve for σy, then square it.'],
    working: [
      ['σy', 'σy = 16 ÷ (0.8 × 5) = 4'],
      ['Variance of y', 'σy² = 4² = 16'],
    ],
    explanation: 'σy = Cov(x, y) ÷ (r σx) = 16 ÷ 4 = 4, so the variance of y is 16.',
    options: ['4.00', '16.00', '10.24', '6.55'],
    answer: 'b',
    errors: {
      a: { mistake: 'Stopped at σy and did not square it.', why: 'The question asks for the variance, σy².', key: true },
      c: { mistake: 'Left out r: took σy = 16 ÷ 5.', why: 'σy = Cov(x, y) ÷ (r σx).' },
      d: { mistake: 'Multiplied the covariance by r instead of dividing by it.', why: 'σy = Cov(x, y) ÷ (r σx), so r divides.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'For two series x and y, the variance of x is 25, the variance of y is 16 and the variance of x − y is 9. Find the coefficient of correlation between x and y.',
    conventions: ['Use Var(x − y) = Var(x) + Var(y) − 2r σx σy.', DP2],
    hints: ['σx = 5 and σy = 4.'],
    working: [
      ['Equation', '9 = 25 + 16 − 2r × 5 × 4 = 41 − 40r'],
      ['Coefficient', '40r = 32, so r = 0.80'],
    ],
    explanation: 'Solving 9 = 41 − 40r gives r = 0.80.',
    options: ['1.60', '−0.80', '0.80', '0.78'],
    answer: 'c',
    errors: {
      a: { mistake: 'Left out the 2 in 2r σx σy.', why: 'The variance of a difference has the cross term 2r σx σy.', key: true },
      b: { mistake: 'Used the formula for x + y.', why: 'For x − y the cross term is subtracted.' },
      d: { mistake: 'Divided the cross term by the sum of the variances, 41.', why: 'Divide by 2σx σy = 40 to leave r.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'The coefficient of determination between the age of a machine and its daily output is 0.81, and the output tends to fall as the machine gets older. Find the coefficient of correlation.',
    conventions: [DP2],
    hints: ['The coefficient of determination is r²; the sign comes from the direction.'],
    working: [
      ['Size', '√0.81 = 0.90'],
      ['Sign', 'Output falls with age, so r = −0.90.'],
    ],
    explanation: 'r is the square root of r² with the sign of the relation: r = −0.90.',
    options: ['−0.81', '0.90', '−0.44', '−0.90'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave r² as r.', why: 'The coefficient of determination is r²; take its square root.', key: true },
      b: { mistake: 'Gave r the wrong sign.', why: 'Output falls as age rises, so the correlation is negative.' },
      c: { mistake: 'Took the square root of 1 − r², the unexplained share.', why: 'r is the square root of r² itself.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: hot days at a tea stall'),
  cardsLevel(T, 2, 'Cards: formulas and slips'),
  questionLevel(T, 3, 'recognition', 'Read the signs', 10, 0.8, {
    templateIds: ['Q24.scatter-pattern', 'Q24.properties-of-r', 'Q24.origin-scale-sign', 'Q24.determination-percent'],
    handwrittenIds: hwIds(1, 4),
  }),
  questionLevel(T, 4, 'practice', 'First coefficients', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 3) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Pearson and Spearman from data', 10, 0.7, {
    templateIds: [
      'Q24.pearson-deviation-data',
      'Q24.covariance-from-data',
      'Q24.pearson-direct-sums',
      'Q24.pearson-direct-data',
      'Q24.origin-scale-coded-sums',
      'Q24.spearman-d2-from-r',
      'Q24.spearman-corrected-difference',
      'Q24.spearman-one-tie',
    ],
    handwrittenIds: hwIds(5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Patterns, concurrence and spread', 10, 0.7, {
    templateIds: ['Q24.scatter-from-data', 'Q24.concurrent-from-series', 'Q24.r-from-determination', 'Q24.variance-from-covariance'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(6, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 60 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Bivariate data', definition: 'Pairs of values of two variables observed together, such as the price and the sales of an item on each day.' },
  { term: 'Scatter diagram', definition: 'A chart with one point for each pair of values, used to see the direction and closeness of a relation.' },
  { term: 'Positive correlation', definition: 'The two variables tend to rise and fall together.' },
  { term: 'Negative correlation', definition: 'One variable tends to fall as the other rises.' },
  { term: 'Covariance', definition: 'The mean of the products of the deviations of two variables from their means: Σ(x − x̄)(y − ȳ) ÷ n.' },
  { term: 'Karl Pearson’s coefficient of correlation', definition: 'r = Cov(x, y) ÷ (σx σy), a pure number from −1 to +1 measuring straight-line relation.' },
  { term: 'Spearman’s rank correlation', definition: 'R = 1 − 6Σd² ÷ (n(n² − 1)), the correlation between the ranks of two series.' },
  { term: 'Tied ranks', definition: 'Equal values that share the average of the places they occupy in a ranking.' },
  { term: 'Concurrent deviation', definition: 'A change from one observation to the next in which both series move in the same direction.' },
  { term: 'Coefficient of determination', definition: 'r², the share of the variation in one variable explained by the other.' },
  { term: 'Coefficient of non-determination', definition: '1 − r², the share of the variation in one variable left unexplained by the other.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U17',
    unitTitle: 'Correlation and Regression',
    title: 'Correlation',
    summary:
      'Scatter diagrams, Karl Pearson’s coefficient by deviations and by the direct method, the effect of a change of origin and scale, Spearman’s rank correlation with tied ranks, concurrent deviation, the properties of r, and the coefficients of determination and non-determination.',
    order: 24,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
