/**
 * Q25 Regression: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 3 conventions: byx is the regression coefficient of y on x and bxy that of x on y;
 * the line of y on x is used to estimate y and the line of x on y to estimate x; every answer states
 * its rounding.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question, Table } from '../types';

const T = 'Q25';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The two regression lines',
    oneLiner: 'The line of y on x, y − ȳ = byx(x − x̄), estimates y; the line of x on y, x − x̄ = bxy(y − ȳ), estimates x.',
    links: ['c2', 'c4', 'c6'],
  },
  {
    id: 'c2',
    title: 'Finding the regression coefficients',
    oneLiner: 'byx = Σdxdy ÷ Σdx² = r × σy ÷ σx and bxy = Σdxdy ÷ Σdy² = r × σx ÷ σy.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Properties of the coefficients',
    oneLiner: 'Both share the sign of r; byx × bxy = r², so r = ±√(byx × bxy) and both cannot exceed 1 together.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c4',
    title: 'The lines meet at the means',
    oneLiner: 'Both regression lines pass through (x̄, ȳ), so solving them together gives the two means.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c5',
    title: 'Telling the two lines apart',
    oneLiner: 'Read byx from one line and bxy from the other; the right way round gives byx × bxy at most 1.',
    links: ['c3', 'c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Estimating from a regression line',
    oneLiner: 'Estimate y from the line of y on x and x from the line of x on y, never the other way round.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c7',
    title: 'Change of origin and scale',
    oneLiner: 'With u = (x − A) ÷ h and v = (y − B) ÷ k, bvu = byx × h ÷ k and buv = bxy × k ÷ h; the origins have no effect.',
    links: ['c2', 'c3'],
  },
];

// ---------------------------------------------------------------- lesson

/** Two regression lines crossing at the point of means, drawn in the text colour. */
function linesDiagram(): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 220">',
    '<g fill="none" stroke="currentColor">',
    '<line x1="40" y1="190" x2="320" y2="190" stroke-width="1"/>',
    '<line x1="40" y1="190" x2="40" y2="20" stroke-width="1"/>',
    '<line x1="50" y1="150" x2="310" y2="70" stroke-width="2"/>',
    '<line x1="125" y1="188" x2="235" y2="32" stroke-width="2" stroke-dasharray="6 4"/>',
    '<line x1="180" y1="110" x2="180" y2="190" stroke-width="1" stroke-dasharray="2 3"/>',
    '<line x1="40" y1="110" x2="180" y2="110" stroke-width="1" stroke-dasharray="2 3"/>',
    '</g>',
    '<g fill="currentColor">',
    '<circle cx="180" cy="110" r="5"/>',
    '</g>',
    '<g fill="currentColor" font-size="13">',
    '<text x="262" y="76">y on x</text>',
    '<text x="242" y="36">x on y</text>',
    '<text x="188" y="128">(x̄, ȳ)</text>',
    '<text x="174" y="207">x̄</text>',
    '<text x="24" y="114">ȳ</text>',
    '<text x="306" y="207">x</text>',
    '<text x="24" y="28">y</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const storyTable: Table = {
  caption: 'Advertising spend x (₹ thousand) and sales y (₹ lakh) of five branches; x̄ = 6, ȳ = 10',
  head: ['x', 'y', 'dx = x − 6', 'dy = y − 10', 'dx × dy', 'dx²', 'dy²'],
  rows: [
    ['2', '5', '−4', '−5', '20', '16', '25'],
    ['4', '9', '−2', '−1', '2', '4', '1'],
    ['6', '8', '0', '−2', '0', '0', '4'],
    ['8', '13', '2', '3', '6', '4', '9'],
    ['10', '15', '4', '5', '20', '16', '25'],
    ['Total', '—', '0', '0', '48', '40', '64'],
  ],
};

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q25:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: 'For the five branches, the line of y on x is y = 2.8 + 1.2x and the line of x on y is x = −1.5 + 0.75y. A new branch plans to spend ₹ 7 thousand on advertising. Estimate its sales.',
    },
    conventions: ['Give the answer in ₹ lakh, correct to two decimal places.'],
    hints: ['Sales y are estimated from the line of y on x.'],
    working: [{ title: 'Estimate', text: 'y = 2.8 + 1.2 × 7 = 2.8 + 8.4 = 11.20' }],
    explanation: 'The line of y on x gives y = 2.8 + 1.2 × 7 = ₹ 11.20 lakh.',
    options: [
      { id: 'a', text: '8.40' },
      { id: 'b', text: '11.20' },
      { id: 'c', text: '11.33' },
      { id: 'd', text: '18.40' },
    ],
    answer: 'b',
    errors: [
      { value: 'c', mistake: 'Estimated y from the line of x on y, solved for y: (7 + 1.5) ÷ 0.75.', why: 'That line is fitted to estimate x; sales are estimated from the line of y on x.', key: true },
      { value: 'a', mistake: 'Left out the constant 2.8.', why: 'The constant is part of the line: y = 2.8 + 1.2x.' },
      { value: 'd', mistake: 'Added 1.2 × 7 to the mean sales of 10.', why: 'Starting from ȳ = 10 needs the deviation 7 − 6, not 7 itself.' },
    ],
  },
  {
    id: 'lesson:Q25:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: {
      text: 'The two regression lines of a data set are 4x − 5y = −35 and 20x − 9y = 65. Find the correlation coefficient r.',
    },
    conventions: ['Give the answer correct to two decimal places.'],
    hints: ['Try 4x − 5y = −35 as the line of y on x and check that byx × bxy is at most 1.'],
    working: [
      { title: 'One way', text: 'byx = 4 ÷ 5 = 0.8 and bxy = 9 ÷ 20 = 0.45; product 0.36, at most 1' },
      { title: 'r', text: '√0.36 = 0.60, positive like the coefficients' },
    ],
    explanation: 'With 4x − 5y = −35 as the line of y on x, byx × bxy = 0.36, so r = 0.60.',
    options: [
      { id: 'a', text: '0.36' },
      { id: 'b', text: '0.63' },
      { id: 'c', text: '1.67' },
      { id: 'd', text: '0.60' },
    ],
    answer: 'd',
    errors: [
      { value: 'c', mistake: 'Assigned the lines the wrong way round.', why: 'Then byx × bxy = (20 ÷ 9) × (5 ÷ 4) = 2.78, and r would exceed 1, which is impossible.', key: true },
      { value: 'a', mistake: 'Gave the product of the coefficients, which is r².', why: 'r is the square root of byx × bxy.' },
      { value: 'b', mistake: 'Took the arithmetic mean of 0.8 and 0.45.', why: 'r is the geometric mean of the coefficients, not their average.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Five branches, one question**',
      'A shop chain spends different amounts on advertising at its five branches, and the branches with bigger spends tend to sell more. The owner wants two things from the figures.',
      '',
      'First, a forecast: if a new branch spends a certain amount, what sales can it expect? Second, a target: to reach a certain level of sales, roughly how much should it spend?',
      '',
      'Correlation said how closely the two move together. Regression goes further and gives a line to read estimates from. The surprise is that the two questions need two different lines.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why there are two lines, not one**',
      'The points never lie exactly on a line, so any line misses them by something. The line of y on x is drawn to make the misses in y, measured up and down, as small as possible. That is the right line for estimating y.',
      'The line of x on y makes the misses in x, measured sideways, as small as possible, so it is the right line for estimating x. The two lines are the same only when the correlation is perfect, r = ±1.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Line of y on x**: y − ȳ = byx(x − x̄). **Line of x on y**: x − x̄ = bxy(y − ȳ). Estimate y from the first and x from the second.',
      '• **Coefficients**: with dx = x − x̄ and dy = y − ȳ, byx = Σdxdy ÷ Σdx² and bxy = Σdxdy ÷ Σdy². From summary figures, byx = r × σy ÷ σx = cov ÷ σx² and bxy = r × σx ÷ σy = cov ÷ σy². From raw sums, byx = (nΣxy − ΣxΣy) ÷ (nΣx² − (Σx)²).',
      '• **Properties**: byx, bxy and r have the same sign; byx × bxy = r², so r = ±√(byx × bxy) and both coefficients cannot exceed 1 together; byx ÷ bxy = σy² ÷ σx², since r cancels.',
      '• **Means**: both lines pass through (x̄, ȳ), so solving the two equations together gives the means.',
      '• **Which line is which**: read byx from one line (solved for y) and bxy from the other (solved for x). If the product is more than 1, swap them.',
      '• **Change of origin and scale**: with u = (x − A) ÷ h and v = (y − B) ÷ k, bvu = byx × h ÷ k and buv = bxy × k ÷ h. A and B have no effect, and r keeps its size; r changes sign only if exactly one of h and k is negative.',
      '• **Special cases**: r = 0 gives the lines y = ȳ and x = x̄, at right angles; r = ±1 makes the two lines one.',
    ].join('\n'),
  },
  { type: 'table', table: storyTable },
  {
    type: 'diagram',
    svg: linesDiagram(),
    alt: 'Two straight lines on x and y axes. The solid line of y on x rises gently; the dashed line of x on y rises steeply. They cross at a single marked point, labelled (x̄, ȳ), with dotted guides dropping to x̄ on the x-axis and across to ȳ on the y-axis.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: two lines, no labels',
    steps: [
      { title: 'The facts', md: 'The two regression lines of a data set are 4x − 5y = −35 and 20x − 9y = 65. Find the means, r, and the estimate of y when x = 20.' },
      { title: 'Means', md: 'Multiply the first equation by 5: 20x − 25y = −175. Subtract it from the second: 16y = 240, so ȳ = 15; then 4x = −35 + 75 = 40, so x̄ = 10.' },
      { title: 'Try one way', md: 'Take 4x − 5y = −35 as y on x: y = 7 + 0.8x, so byx = 0.8. Take 20x − 9y = 65 as x on y: x = 3.25 + 0.45y, so bxy = 0.45. Product 0.36, at most 1: this assignment works.' },
      { title: 'The other way fails', md: 'Swapped, byx = 20 ÷ 9 = 2.22 and bxy = 5 ÷ 4 = 1.25, product 2.78. Since r² cannot exceed 1, that assignment is impossible.' },
      { title: 'r and the estimate', md: 'r = √0.36 = 0.6, positive like the coefficients. For y at x = 20 use the line of y on x: y = 7 + 0.8 × 20 = 23.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the product test works**',
      'byx = r × σy ÷ σx and bxy = r × σx ÷ σy. Multiplying them cancels both standard deviations and leaves r², which can never exceed 1.',
      'Swapping the two lines turns both coefficients upside down, so their product becomes 1 ÷ r², which is more than 1 whenever the correlation is not perfect. Exactly one of the two readings can therefore be right.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q25.card-${String(n).padStart(2, '0')}`,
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
    'Regression line of y on x',
    'y − ȳ = byx(x − x̄). It is used to estimate y for a given x, and it passes through the means.',
    'With x̄ = 6, ȳ = 10 and byx = 1.2: y − 10 = 1.2(x − 6), that is y = 2.8 + 1.2x.',
    'Forgetting the term byx × x̄ when the bracket is opened, and writing y = 10 + 1.2x.',
  ),
  card(
    2,
    'c1',
    'Regression line of x on y',
    'x − x̄ = bxy(y − ȳ). It is used to estimate x for a given y, and it passes through the means.',
    'With x̄ = 6, ȳ = 10 and bxy = 0.75: x − 6 = 0.75(y − 10), that is x = −1.5 + 0.75y.',
    'Putting bxy into the line of y on x, or writing the line with the means swapped.',
  ),
  card(
    3,
    'c1',
    'Reading a coefficient off an equation',
    'For the line of y on x, solve for y: the coefficient of x is byx. For the line of x on y, solve for x: the coefficient of y is bxy.',
    'Line of y on x: 3x − 4y = −10 gives y = 2.5 + 0.75x, so byx = 0.75.',
    'Solving the line of y on x for x, which gives 4 ÷ 3 instead of 3 ÷ 4.',
  ),
  card(
    4,
    'c2',
    'Coefficients from deviations',
    'With dx = x − x̄ and dy = y − ȳ: byx = Σdxdy ÷ Σdx² and bxy = Σdxdy ÷ Σdy².',
    'Σdxdy = 48, Σdx² = 40, Σdy² = 64: byx = 1.2 and bxy = 0.75.',
    'Dividing by the wrong sum of squares, which swaps byx and bxy.',
  ),
  card(
    5,
    'c2',
    'Coefficients from r and the standard deviations',
    'byx = r × σy ÷ σx and bxy = r × σx ÷ σy. Equivalently byx = cov ÷ σx² and bxy = cov ÷ σy².',
    'r = 0.6, σx = 4, σy = 5: byx = 0.6 × 5 ÷ 4 = 0.75 and bxy = 0.6 × 4 ÷ 5 = 0.48.',
    'Putting the wrong standard deviation on top, or leaving out r.',
  ),
  card(
    6,
    'c2',
    'Coefficients from raw sums',
    'byx = (nΣxy − ΣxΣy) ÷ (nΣx² − (Σx)²) and bxy = (nΣxy − ΣxΣy) ÷ (nΣy² − (Σy)²).',
    'n = 5, Σx = 30, Σy = 50, Σx² = 220, Σxy = 348: byx = (1,740 − 1,500) ÷ (1,100 − 900) = 1.2.',
    'Dividing Σxy by Σx² straight away, without correcting for the means.',
  ),
  card(
    7,
    'c3',
    'r from the two coefficients',
    'byx × bxy = r², so r = ±√(byx × bxy), taking the sign the two coefficients share.',
    'byx = −0.8 and bxy = −0.45: r² = 0.36, so r = −0.6.',
    'Giving the product 0.36 as r, or dropping the minus sign.',
  ),
  card(
    8,
    'c3',
    'Signs and sizes of the coefficients',
    'byx, bxy and r always have the same sign. Their product is r² ≤ 1, so if one coefficient is above 1 the other must be below 1.',
    'byx = 1.6 is possible, but then bxy must be positive and at most 1 ÷ 1.6 = 0.625.',
    'Accepting figures such as byx = 1.6 and bxy = 0.9, whose product 1.44 exceeds 1.',
  ),
  card(
    9,
    'c3',
    'Ratio of the two regression coefficients',
    'byx ÷ bxy = (r × σy ÷ σx) ÷ (r × σx ÷ σy) = σy² ÷ σx²: r cancels, leaving the ratio of the variances.',
    'byx = 0.9, bxy = 0.4 and σx = 4: σy² ÷ σx² = 2.25, so σy = 4 × √2.25 = 6.',
    'Forgetting the square root and taking σy ÷ σx = 2.25.',
  ),
  card(
    10,
    'c4',
    'The lines meet at the means',
    'Both regression lines pass through (x̄, ȳ), so solving the two equations together gives the means.',
    'Lines x − 2y = −4 and 5x − 4y = 16 meet at (8, 6), so x̄ = 8 and ȳ = 6.',
    'Taking the constant term of a line as a mean.',
  ),
  card(
    11,
    'c5',
    'Telling the two lines apart',
    'Take one line as y on x (solve for y, read byx) and the other as x on y (solve for x, read bxy). If byx × bxy is more than 1, swap the lines.',
    '3x + 4y = 116 and 3x + y = 56: byx = −0.75, bxy = −1 ÷ 3, product 0.25, so the first is y on x and r = −0.5.',
    'Assuming the first line printed is always the line of y on x.',
  ),
  card(
    12,
    'c6',
    'Which line to estimate with',
    'To estimate y for a given x use the line of y on x; to estimate x for a given y use the line of x on y.',
    'y = 2.8 + 1.2x and x = −1.5 + 0.75y: for sales of 12, x = −1.5 + 0.75 × 12 = 7.5, not (12 − 2.8) ÷ 1.2 = 7.67.',
    'Rearranging the line of y on x to estimate x.',
  ),
  card(
    13,
    'c7',
    'Change of origin and scale',
    'With u = (x − A) ÷ h and v = (y − B) ÷ k: bvu = byx × h ÷ k and buv = bxy × k ÷ h. A and B have no effect; r keeps its size.',
    'byx = 1.6, u = (x − 30) ÷ 5, v = (y − 50) ÷ 2: bvu = 1.6 × 5 ÷ 2 = 4.',
    'Using the ratio of the scales the wrong way up, or thinking the coefficients do not change.',
  ),
  card(
    14,
    'c3',
    'The lines when r = 0 and r = ±1',
    'If r = 0, both coefficients are 0 and the lines are y = ȳ and x = x̄, at right angles. If r = ±1, the two lines coincide.',
    'With x̄ = 12, ȳ = 40 and r = 0 the lines are y = 40 and x = 12, crossing at right angles at (12, 40).',
    'Mixing the two cases up: thinking r = 0 makes the lines one.',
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
const NOTATION = 'byx is the regression coefficient of y on x, and bxy that of x on y.';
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
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'For the rainfall x and the wheat yield y of the farms of a village near Sangli, the regression coefficients are byx = 0.9 and bxy = 0.4. Find the correlation coefficient r.',
    conventions: [NOTATION, DP2],
    hints: ['r² = byx × bxy.'],
    working: [
      ['r²', '0.9 × 0.4 = 0.36'],
      ['r', '√0.36 = 0.60, positive like the coefficients'],
    ],
    explanation: 'r is the geometric mean of the coefficients: √(0.9 × 0.4) = 0.60.',
    options: ['0.36', '0.65', '0.60', '1.50'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took r as the product of the coefficients, not its square root.', why: 'The product of the coefficients is r².', key: true },
      b: { mistake: 'Took the arithmetic mean of the coefficients.', why: 'r is their geometric mean, not their arithmetic mean.' },
      d: { mistake: 'Divided the coefficients instead of multiplying them.', why: 'byx ÷ bxy gives σy² ÷ σx², not r².' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'The regression line of y on x is y = 12 + 0.5x, and the regression line of x on y is x = 4 + 1.2y. Estimate x when y = 40.',
    conventions: [DP2],
    hints: ['To estimate x, use the line of x on y.'],
    working: [['Estimate', 'x = 4 + 1.2 × 40 = 4 + 48 = 52']],
    explanation: 'The line of x on y gives x = 4 + 1.2 × 40 = 52.00.',
    options: ['52.00', '56.00', '32.00', '48.00'],
    answer: 'a',
    errors: {
      b: { mistake: 'Estimated x from the line of y on x, solved for x: (40 − 12) ÷ 0.5.', why: 'That line is fitted to estimate y; x is estimated from the line of x on y.', key: true },
      c: { mistake: 'Put 40 into the line of y on x in place of x.', why: '40 is a value of y, and the line for estimating x is the line of x on y.' },
      d: { mistake: 'Left out the constant term 4.', why: 'The line is x = 4 + 1.2y; the constant is part of the estimate.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'The two regression lines of a data set are x − 2y = −4 and 5x − 4y = 16. Find the mean of x.',
    conventions: [DP2],
    hints: ['Both lines pass through (x̄, ȳ): solve them together.'],
    working: [
      ['Eliminate y', 'Double the first: 2x − 4y = −8. Subtract from the second: 3x = 24'],
      ['Means', 'x̄ = 8; then 8 − 2y = −4 gives ȳ = 6'],
    ],
    explanation: 'The lines meet at (8, 6), the point of means, so x̄ = 8.00.',
    options: ['6.00', '−4.00', '3.20', '8.00'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave the mean of y.', why: 'The point of means is (x̄, ȳ) = (8, 6); the x-value is the mean of x.', key: true },
      b: { mistake: 'Put y = 0 in the first equation.', why: 'The means satisfy both equations at once; y is not 0 there.' },
      c: { mistake: 'Put y = 0 in the second equation.', why: 'Solve the two equations together rather than setting a variable to 0.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'For two variables x and y, byx = 1.6. The figures are coded as u = (x − 30) ÷ 5 and v = (y − 50) ÷ 2. Find bvu, the regression coefficient of v on u.',
    conventions: [NOTATION, DP2],
    hints: ['The origins 30 and 50 have no effect.', 'bvu = byx × h ÷ k, where u = (x − A) ÷ h and v = (y − B) ÷ k.'],
    working: [['bvu', '1.6 × 5 ÷ 2 = 4']],
    explanation: 'Only the scales matter: bvu = 1.6 × 5 ÷ 2 = 4.00.',
    options: ['0.64', '4.00', '1.60', '16.00'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the ratio of the scales the wrong way up: 1.6 × 2 ÷ 5.', why: 'Dividing x by 5 makes each unit of u worth 5 units of x, so the slope of v on u grows by 5 and shrinks by 2.', key: true },
      c: { mistake: 'Thought a change of scale leaves the coefficient alone.', why: 'Only a change of origin leaves a regression coefficient unchanged.' },
      d: { mistake: 'Multiplied by both scales.', why: 'The coefficient changes by the ratio h ÷ k, not by h × k.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'The two regression lines of a data set are 3x + 4y = 116 and 3x + y = 56. Find the correlation coefficient r.',
    conventions: [NOTATION, DP2],
    hints: ['Try 3x + 4y = 116 as the line of y on x and check that byx × bxy is at most 1.', 'r takes the sign of the coefficients.'],
    working: [
      ['One way', 'y on x: 3x + 4y = 116 gives byx = −0.75; x on y: 3x + y = 56 gives bxy = −1 ÷ 3; product 0.25'],
      ['The other way', 'byx = −3 and bxy = −4 ÷ 3; product 4, more than 1, so impossible'],
      ['r', '−√0.25 = −0.50'],
    ],
    explanation: 'Only the first assignment keeps byx × bxy at most 1; it gives r² = 0.25 and r = −0.50, negative like the coefficients.',
    options: ['−0.50', '−2.00', '0.25', '0.50'],
    answer: 'a',
    errors: {
      b: { mistake: 'Assigned the lines the wrong way round.', why: 'Then byx × bxy = 4, and r would be −2, outside −1 to 1.', key: true },
      c: { mistake: 'Gave the product of the coefficients, which is r².', why: 'r is the square root of the product, with the common sign.' },
      d: { mistake: 'Dropped the minus sign.', why: 'Both coefficients are negative, so r is negative.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'For 10 pairs of values of x and y, with dx = x − x̄ and dy = y − ȳ: Σdx² = 50, Σdy² = 72 and Σdxdy = 45. Find byx.',
    conventions: [NOTATION, DP2],
    hints: ['byx = Σdxdy ÷ Σdx².'],
    working: [['byx', '45 ÷ 50 = 0.90']],
    explanation: 'byx = Σdxdy ÷ Σdx² = 45 ÷ 50 = 0.90.',
    options: ['0.63', '4.50', '0.90', '0.75'],
    answer: 'c',
    errors: {
      a: { mistake: 'Divided by Σdy², which gives bxy.', why: 'For byx the denominator is Σdx².', key: true },
      b: { mistake: 'Stopped at the covariance, Σdxdy ÷ n.', why: 'The covariance must still be divided by the variance of x.' },
      d: { mistake: 'Divided by √(Σdx² × Σdy²): that is r.', why: 'A regression coefficient divides by the squared deviations of one variable.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'For the heights x (in cm) and weights y (in kg) of a group of adults, byx = 0.8, σx = 3 and σy = 5. Find bxy.',
    conventions: [NOTATION, DP2],
    hints: ['byx ÷ bxy = σy² ÷ σx².', 'So bxy = byx × σx² ÷ σy².'],
    working: [
      ['r', 'r = byx × σx ÷ σy = 0.8 × 3 ÷ 5 = 0.48'],
      ['bxy', 'r × σx ÷ σy = 0.48 × 3 ÷ 5 = 0.288, that is 0.29'],
    ],
    explanation: 'bxy = byx × σx² ÷ σy² = 0.8 × 9 ÷ 25 = 0.288, which is 0.29 to two decimal places.',
    options: ['0.48', '0.29', '2.22', '0.80'],
    answer: 'b',
    errors: {
      a: { mistake: 'Found r = byx × σx ÷ σy and stopped there.', why: 'r must be multiplied by σx ÷ σy once more to give bxy.', key: true },
      c: { mistake: 'Used byx × σy² ÷ σx².', why: 'The ratio of the variances is the other way up: bxy = byx × σx² ÷ σy².' },
      d: { mistake: 'Took bxy equal to byx.', why: 'The two coefficients are equal only when σx = σy.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A courier office noted the number of delivery staff on duty (x) and the parcels delivered (in tens) in the day (y) on five days. Using the appropriate regression line, estimate y when x = 6.',
    tables: [{ head: ['Staff on duty (x)', '1', '2', '3', '4', '5'], rows: [['Parcels delivered (y)', '2', '5', '4', '7', '7']] }],
    conventions: [NOTATION, DP2],
    hints: ['Estimate y from the line of y on x.', 'byx = Σdxdy ÷ Σdx², and the line passes through (x̄, ȳ).'],
    working: [
      ['Means', 'x̄ = 15 ÷ 5 = 3; ȳ = 25 ÷ 5 = 5'],
      ['Sums', 'dx: −2, −1, 0, 1, 2; dy: −3, 0, −1, 2, 2; Σdxdy = 12; Σdx² = 10; Σdy² = 18'],
      ['byx', '12 ÷ 10 = 1.2'],
      ['Estimate', 'y = 5 + 1.2 × (6 − 3) = 8.60'],
    ],
    explanation: 'The line of y on x through (3, 5) with byx = 1.2 gives y = 5 + 1.2 × 3 = 8.60.',
    options: ['9.50', '7.00', '3.60', '8.60'],
    answer: 'd',
    errors: {
      a: { mistake: 'Estimated y from the line of x on y, solved for y: 5 + 3 ÷ (12 ÷ 18).', why: 'That line is fitted to estimate x; for y use the line of y on x.', key: true },
      b: { mistake: 'Used bxy = 12 ÷ 18 as the slope of the line of y on x.', why: 'The slope of the line of y on x is byx = Σdxdy ÷ Σdx².' },
      c: { mistake: 'Forgot to add the mean of y.', why: 'The line is y = ȳ + byx(x − x̄).' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: five branches, two lines'),
  cardsLevel(T, 2, 'Cards: lines, coefficients and rules'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q25.regression-properties', 'Q25.coefficient-from-equation', 'Q25.line-from-means-and-coefficient'],
    handwrittenIds: hwIds(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Coefficients and their properties', 10, 0.7, {
    templateIds: [
      'Q25.line-from-r-and-sds',
      'Q25.coefficient-from-deviation-sums',
      'Q25.coefficient-from-raw-data',
      'Q25.possible-other-coefficient',
      'Q25.sd-from-coefficients',
    ],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Lines, means and estimates', 10, 0.7, {
    templateIds: [
      'Q25.means-from-solved-lines',
      'Q25.identify-lines',
      'Q25.r-from-two-lines',
      'Q25.estimate-y-from-two-lines',
      'Q25.estimate-x-from-two-lines',
      'Q25.r-from-coded-coefficient',
    ],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 8),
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
  { term: 'Regression', definition: 'A method of estimating the value of one variable from a given value of another, using a line fitted to paired data.' },
  { term: 'Regression line of y on x', definition: 'The line y − ȳ = byx(x − x̄), fitted to make the errors in y as small as possible; used to estimate y from x.' },
  { term: 'Regression line of x on y', definition: 'The line x − x̄ = bxy(y − ȳ), fitted to make the errors in x as small as possible; used to estimate x from y.' },
  { term: 'Regression coefficient', definition: 'The slope of a regression line: byx is the change in y estimated for one unit of x, and bxy the change in x for one unit of y.' },
  { term: 'Point of means', definition: 'The point (x̄, ȳ), through which both regression lines pass.' },
  { term: 'Least squares', definition: 'The rule that fixes a regression line: the sum of the squared errors in the estimated variable is as small as possible.' },
  { term: 'Covariance', definition: 'The mean of the products of paired deviations, Σ(x − x̄)(y − ȳ) ÷ n; its sign gives the sign of r and of both coefficients.' },
  { term: 'Change of origin', definition: 'Subtracting the same constant from every value of a variable; it leaves the regression coefficients and r unchanged.' },
  { term: 'Change of scale', definition: 'Dividing every value of a variable by the same non-zero constant; it changes a regression coefficient by the ratio of the two scales.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U17',
    unitTitle: 'Correlation and Regression',
    title: 'Regression',
    summary:
      'Estimating one variable from another: the regression lines of y on x and of x on y, finding the regression coefficients, their properties (common sign, r² = byx × bxy, at most one of them above 1), the point of means where the lines cross, telling the two lines apart, estimating from the right line, and the effect of a change of origin and scale.',
    order: 25,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
