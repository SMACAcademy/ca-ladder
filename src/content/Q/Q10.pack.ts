/**
 * Q10 Arithmetic and geometric progressions: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Paper 3 conventions: a progression's kind is stated, its terms
 * continue in the pattern shown, n counts terms from the first, and a sum to infinity is asked only
 * of a geometric progression whose ratio lies between −1 and 1.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q10';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Arithmetic progression and its n-th term',
    oneLiner: 'Each term adds the same common difference d, so the n-th term is a + (n − 1)d.',
    links: ['c2', 'c3', 'c5'],
  },
  {
    id: 'c2',
    title: 'Sum of an arithmetic progression',
    oneLiner: 'n terms add up to n ÷ 2 × [2a + (n − 1)d], which is n times the average of the first and last terms.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c3',
    title: 'Geometric progression and its n-th term',
    oneLiner: 'Each term is multiplied by the same common ratio r, so the n-th term is a × r^(n − 1).',
    links: ['c1', 'c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'Sum of a geometric progression',
    oneLiner: 'n terms add up to a(r^n − 1) ÷ (r − 1), written a(1 − r^n) ÷ (1 − r) when r is below 1.',
    links: ['c3', 'c6'],
  },
  {
    id: 'c5',
    title: 'Arithmetic and geometric means',
    oneLiner: 'The AM of a and b is (a + b) ÷ 2 and the GM is √(ab); inserting k means makes k + 1 equal steps.',
    links: ['c1', 'c3', 'c7'],
  },
  {
    id: 'c6',
    title: 'Sum to infinity of a GP',
    oneLiner: 'When −1 < r < 1 the sums settle at a ÷ (1 − r); recurring decimals and bouncing balls are such sums.',
    links: ['c4'],
  },
  {
    id: 'c7',
    title: 'AM ≥ GM and least values',
    oneLiner: 'For positive numbers the AM is never below the GM, so a + b ≥ 2√(ab), with equality when a = b.',
    links: ['c5'],
  },
  {
    id: 'c8',
    title: 'Sums of n, n² and n³',
    oneLiner: 'Σn = n(n + 1) ÷ 2, Σn² = n(n + 1)(2n + 1) ÷ 6 and Σn³ = [n(n + 1) ÷ 2]².',
    links: ['c2'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: two ten-week savings plans. */
const WEEKS = 10;
const planA = Array.from({ length: WEEKS }, (_, k) => 500 + 100 * k);
const planB = Array.from({ length: WEEKS }, (_, k) => 10 * 2 ** k);
const totalA = planA.reduce((s, x) => s + x, 0);
const totalB = planB.reduce((s, x) => s + x, 0);

/** Bars for the two plans, week by week: Plan A outlined, Plan B filled. */
function plansDiagram(): string {
  const base = 160;
  const scale = 130 / 5120;
  const x = (w: number) => 40 + 29 * (w - 1);
  const bars = planA.flatMap((a, k) => {
    const w = k + 1;
    const b = planB[k] ?? 0;
    const ha = Math.max(1, Math.round(a * scale));
    const hb = Math.max(1, Math.round(b * scale));
    return [
      `<rect x="${x(w)}" y="${base - ha}" width="11" height="${ha}" fill="none" stroke="currentColor" stroke-width="1.2"/>`,
      `<rect x="${x(w) + 12}" y="${base - hb}" width="11" height="${hb}"/>`,
      `<text x="${x(w) + 11}" y="${base + 16}" text-anchor="middle">${w}</text>`,
    ];
  });
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200">',
    '<g fill="currentColor" font-size="12">',
    `<line x1="34" y1="${base}" x2="334" y2="${base}" stroke="currentColor" stroke-width="1"/>`,
    ...bars,
    '<rect x="40" y="14" width="11" height="11" fill="none" stroke="currentColor" stroke-width="1.2"/>',
    `<text x="56" y="24">Plan A: ${r(100)} more each week</text>`,
    '<rect x="40" y="32" width="11" height="11"/>',
    '<text x="56" y="42">Plan B: double each week</text>',
    `<text x="334" y="194" text-anchor="end">Week</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q10:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Ritu writes the arithmetic progression 8, 11, 14, … and continues it. What is its 25th term?' },
    conventions: ['The progression is arithmetic: each term is the one before it plus the same common difference.'],
    hints: ['n-th term = a + (n − 1)d.'],
    working: [
      { title: 'First term and common difference', text: 'a = 8; d = 11 − 8 = 3' },
      { title: 'The 25th term', text: '8 + 24 × 3 = 80' },
    ],
    explanation: 'The first term is term 1, so 24 steps of 3 are added to 8, giving 80.',
    options: [
      { id: 'a', text: '83' },
      { id: 'b', text: '80' },
      { id: 'c', text: '72' },
      { id: 'd', text: '−64' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Used n in place of n − 1.', why: 'The first term is already term 1, so only 24 differences are added.', key: true },
      { value: 'c', mistake: 'Left out the first term.', why: 'The 24 differences are added on to the first term, 8.' },
      { value: 'd', mistake: 'Took d as first term − second term.', why: 'd = second term − first term = 3; the other way round flips its sign.' },
    ],
  },
  {
    id: 'lesson:Q10:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'What is the sum to infinity of the geometric progression 48, 12, 3, …?' },
    conventions: ['The progression is geometric: each term is the one before it times the same common ratio.', 'The terms go on for ever.'],
    hints: ['Sum to infinity = a ÷ (1 − r) when −1 < r < 1.'],
    working: [
      { title: 'Ratio', text: 'r = 12 ÷ 48 = 1/4, so 1 − r = 3/4' },
      { title: 'Sum to infinity', text: '48 ÷ 3/4 = 64' },
    ],
    explanation: 'Each term is a quarter of the one before, so the sums settle at 48 ÷ 3/4 = 64.',
    options: [
      { id: 'a', text: '192' },
      { id: 'b', text: '38.4' },
      { id: 'c', text: '16' },
      { id: 'd', text: '64' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Divided by r instead of 1 − r.', why: 'The sum to infinity is a ÷ (1 − r), and 1 − r = 3/4.', key: true },
      { value: 'b', mistake: 'Used 1 + r instead of 1 − r.', why: 'r is positive here, so 1 − r = 3/4.' },
      { value: 'c', mistake: 'Left out the first term.', why: 'a ÷ (1 − r) starts from the first term, 48.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Two ways to save**',
      `Tenzin wants to save for ten weeks and is choosing between two plans. Plan A starts with ${r(500)} in the first week and adds ${r(100)} more every week after. Plan B starts with only ${r(10)} and doubles the amount every week.`,
      '',
      `Plan A looks far better at first: ${r(500)} against ${r(10)}, and after five weeks it is still well ahead. But doubling catches up. By the tenth week Plan A puts in ${r(planA[WEEKS - 1] ?? 0)} while Plan B puts in ${r(planB[WEEKS - 1] ?? 0)}.`,
      '',
      `Over the ten weeks Plan A saves ${r(totalA)} and Plan B saves ${r(totalB)}. Adding a fixed amount each week and multiplying by a fixed number each week are the two patterns of this topic.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the n-th term uses n − 1**',
      'The first term is already term 1. To reach term 2 you take one step, to reach term 3 two steps, so to reach term n you take n − 1 steps.',
      'In an AP each step adds d, so the n-th term is a + (n − 1)d. In a GP each step multiplies by r, so the n-th term is a × r^(n − 1). Using n instead of n − 1 is the commonest slip in this topic.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules** (a is the first term, n the number of terms)',
      '• **Arithmetic progression (AP)**: common difference d = any term − the one before. n-th term = a + (n − 1)d. Sum of n terms = n ÷ 2 × [2a + (n − 1)d] = n ÷ 2 × (first + last).',
      '• **Geometric progression (GP)**: common ratio r = any term ÷ the one before. n-th term = a × r^(n − 1). Sum of n terms = a(r^n − 1) ÷ (r − 1), or a(1 − r^n) ÷ (1 − r) when r < 1.',
      '• **Sum to infinity** of a GP, only when −1 < r < 1: a ÷ (1 − r).',
      '• **Means** of a and b: AM = (a + b) ÷ 2, GM = √(ab). Inserting k means between a and b makes k + 2 terms and k + 1 equal steps.',
      '• **AM ≥ GM** for positive numbers, so a + b ≥ 2√(ab); the least value is reached when the two parts are equal.',
      '• **Special series**: 1 + 2 + … + n = n(n + 1) ÷ 2; 1² + 2² + … + n² = n(n + 1)(2n + 1) ÷ 6; 1³ + 2³ + … + n³ = [n(n + 1) ÷ 2]².',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Tenzin’s two savings plans, week by week',
      head: ['Week', 'Plan A', 'Plan B'],
      rows: [...planA.map((a, k) => [String(k + 1), r(a), r(planB[k] ?? 0)]), ['Total', r(totalA), r(totalB)]],
    },
  },
  {
    type: 'diagram',
    svg: plansDiagram(),
    alt: `A bar chart of ten weeks. Plan A's outlined bars rise slowly and evenly from ${r(500)} to ${r(1400)}. Plan B's filled bars are tiny at first, then double each week and shoot up to ${r(5120)} in week 10.`,
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: a recurring decimal as a fraction',
    steps: [
      { title: 'The question', md: 'Write 0.454545…, where the block 45 repeats for ever, as a fraction.' },
      { title: 'See the GP', md: '0.454545… = 45/100 + 45/10,000 + 45/1,000,000 + …, a GP with a = 45/100 and r = 1/100.' },
      { title: 'Sum to infinity', md: '(45/100) ÷ (1 − 1/100) = (45/100) ÷ (99/100) = 45/99.' },
      { title: 'Lowest terms', md: '45/99 = 5/11. Check: 5 ÷ 11 = 0.4545…' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a sum to infinity needs −1 < r < 1**',
      'If r lies between −1 and 1, each term is a smaller part of the one before, and the terms shrink towards zero; the running total closes in on a ÷ (1 − r).',
      'If r is 1 or more, or −1 or less, the terms never shrink, so the running total grows without limit or swings for ever. Then there is no sum to infinity at all. Check the size of r, ignoring its sign, before using a ÷ (1 − r).',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q10.card-${String(n).padStart(2, '0')}`,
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
    'n-th term of an arithmetic progression',
    'In an AP each term is the one before plus the common difference d. The n-th term is a + (n − 1)d, where a is the first term.',
    'In 6, 13, 20, …, d = 7, so the 20th term is 6 + 19 × 7 = 139.',
    'Using a + nd, which gives the next term after the one asked.',
  ),
  card(
    2,
    'c1',
    'Common difference of a falling AP',
    'd = second term − first term, with its sign. A falling AP has a negative d, and every step takes away.',
    'In 50, 46, 42, …, d = 46 − 50 = −4, so the 15th term is 50 + 14 × (−4) = −6.',
    'Taking d as first − second, which flips the sign and makes the AP rise.',
  ),
  card(
    3,
    'c1',
    'An AP from two of its terms',
    'The p-th and q-th terms of an AP are q − p steps apart, so d = (q-th term − p-th term) ÷ (q − p). Then a = p-th term − (p − 1)d.',
    'The 4th term is 17 and the 10th is 41: d = 24 ÷ 6 = 4, a = 17 − 12 = 5, so the 20th term is 5 + 19 × 4 = 81.',
    'Treating the p-th term as the first term.',
  ),
  card(
    4,
    'c2',
    'Sum of n terms of an AP',
    'The sum of the first n terms of an AP is n ÷ 2 × [2a + (n − 1)d], or n ÷ 2 × (first term + last term).',
    'First 12 terms of 3, 7, 11, …: 12 ÷ 2 × (6 + 11 × 4) = 6 × 50 = 300.',
    'Forgetting to halve, which doubles the sum.',
  ),
  card(
    5,
    'c2',
    'Counting the terms of an AP',
    'An AP from a to l with common difference d has (l − a) ÷ d + 1 terms. This counts multiples in a range too.',
    'The multiples of 6 between 100 and 200 run 102 to 198: (198 − 102) ÷ 6 + 1 = 17 terms, adding up to 17 × 300 ÷ 2 = 2,550.',
    'Leaving out the + 1, so one term too few.',
  ),
  card(
    6,
    'c2',
    'The n-th term from the sum',
    'If the sum of n terms is given as S(n) for every n, the n-th term is S(n) − S(n − 1).',
    'If S(n) = 3n² + n, the 10th term is S(10) − S(9) = 310 − 252 = 58.',
    'Working out S(n + 1) − S(n), which is the next term.',
  ),
  card(
    7,
    'c3',
    'n-th term of a geometric progression',
    'In a GP each term is the one before times the common ratio r = second term ÷ first term. The n-th term is a × r^(n − 1).',
    'In 3, 6, 12, …, r = 2, so the 9th term is 3 × 2^8 = 768.',
    'Raising r to the power n instead of n − 1.',
  ),
  card(
    8,
    'c4',
    'Sum of n terms of a GP',
    'The sum of the first n terms of a GP is a(r^n − 1) ÷ (r − 1) when r > 1, or a(1 − r^n) ÷ (1 − r) when r < 1. The two forms are equal.',
    'First 5 terms of 2, 6, 18, …: 2 × (243 − 1) ÷ 2 = 242.',
    'Dividing by r instead of r − 1 (or 1 − r).',
  ),
  card(
    9,
    'c5',
    'Arithmetic and geometric mean of two numbers',
    'For two positive numbers a and b, AM = (a + b) ÷ 2 and GM = √(ab). a, AM, b form an AP; a, GM, b form a GP.',
    'For 4 and 36: AM = 20, GM = √144 = 12.',
    'Giving the AM when the GM is asked, or the other way round.',
  ),
  card(
    10,
    'c5',
    'Inserting means',
    'Putting k means between a and b gives k + 2 terms. Arithmetic means: d = (b − a) ÷ (k + 1). Geometric means: r^(k + 1) = b ÷ a.',
    '3 arithmetic means between 5 and 25: d = 20 ÷ 4 = 5, so 10, 15, 20. 2 geometric means between 2 and 54: r³ = 27, r = 3, so 6, 18.',
    'Dividing by k, the number of means, instead of k + 1.',
  ),
  card(
    11,
    'c6',
    'Sum to infinity of a GP',
    'Only when −1 < r < 1 do the sums settle; the sum to infinity is then a ÷ (1 − r). With r of 1 or more in size there is no sum.',
    '20, 10, 5, …: r = 1/2, so the sum to infinity is 20 ÷ 1/2 = 40. 2, 4, 8, … has none.',
    'Dividing by r instead of 1 − r, or using the rule when r is −2.',
  ),
  card(
    12,
    'c6',
    'Recurring decimal as a fraction',
    'A repeating block is a GP: a block of one digit repeats with r = 1/10, a block of two digits with r = 1/100. A pure two-digit block AB becomes AB/99.',
    '0.272727… = 27/99 = 3/11. 0.4777… = 4/10 + 7/90 = 43/90.',
    'Writing 0.2727… as 27/100, which ends the decimal after two places.',
  ),
  card(
    13,
    'c7',
    'AM ≥ GM and least values',
    'For positive a and b, (a + b) ÷ 2 ≥ √(ab), so a + b ≥ 2√(ab). When the product of two positive parts is fixed, their sum is least when the parts are equal.',
    'For x > 0, x + 36/x ≥ 2√36 = 12, reached at x = 6.',
    'Leaving out the 2 and giving √(ab) as the least sum.',
  ),
  card(
    14,
    'c8',
    'Sums of n, n² and n³',
    'The first n numbers add up to n(n + 1) ÷ 2, their squares to n(n + 1)(2n + 1) ÷ 6 and their cubes to [n(n + 1) ÷ 2]².',
    'For n = 10: 55, 385 and 3,025.',
    'Mixing up the square and cube formulas.',
  ),
  card(
    15,
    'c8',
    'Special series over a range',
    'A sum from m to n is the sum from 1 to n less the sum from 1 to m − 1. A term like k(k + 1) splits into k² + k.',
    '5² + 6² + … + 10² = 385 − 30 = 355; 1 × 2 + 2 × 3 + … + 10 × 11 = 385 + 55 = 440.',
    'Taking away the sum up to m, which removes the first term too.',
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

const AP = 'The progression is arithmetic: each term is the one before it plus the same common difference.';
const GP = 'The progression is geometric: each term is the one before it times the same common ratio.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'What is the 30th term of the arithmetic progression 7, 12, 17, …?',
    conventions: [AP],
    hints: ['n-th term = a + (n − 1)d.'],
    working: [
      ['Common difference', 'd = 12 − 7 = 5'],
      ['The 30th term', '7 + 29 × 5 = 152'],
    ],
    explanation: 'From the first term to the 30th there are 29 steps of 5, so the term is 7 + 145 = 152.',
    options: ['157', '152', '−138', '145'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used n in place of n − 1.', why: 'The first term is already term 1, so only 29 differences are added.', key: true },
      c: { mistake: 'Took d as first term − second term.', why: 'd = 12 − 7 = 5; the other way round flips its sign.' },
      d: { mistake: 'Left out the first term.', why: 'The 29 differences are added on to 7.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Find the sum of the first 20 terms of the arithmetic progression 4, 10, 16, …',
    conventions: [AP],
    hints: ['Sum = n ÷ 2 × [2a + (n − 1)d].'],
    working: [
      ['Inside the bracket', '2 × 4 + 19 × 6 = 122'],
      ['Sum', '20 ÷ 2 × 122 = 1,220'],
    ],
    explanation: 'The first term is 4 and the 20th is 118; twenty terms averaging 61 add up to 1,220.',
    options: ['1,102', '1,280', '1,220', '2,440'],
    answer: 'c',
    errors: {
      a: { mistake: 'Added only 19 terms.', why: 'The question asks for 20 terms.' },
      b: { mistake: 'Used n in place of n − 1 inside the bracket.', why: 'The last term is a + 19d, so the bracket is 2a + 19d.', key: true },
      d: { mistake: 'Did not halve.', why: 'The sum is n ÷ 2 times the bracket.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'What is the 7th term of the geometric progression 4, 8, 16, …?',
    conventions: [GP],
    hints: ['n-th term = a × r^(n − 1).'],
    working: [
      ['Common ratio', 'r = 8 ÷ 4 = 2'],
      ['The 7th term', '4 × 2^6 = 4 × 64 = 256'],
    ],
    explanation: 'Six doublings take 4 to the 7th term: 4 × 64 = 256.',
    options: ['64', '512', '28', '256'],
    answer: 'd',
    errors: {
      a: { mistake: 'Left out the first term.', why: '2^6 must be multiplied by the first term, 4.' },
      b: { mistake: 'Used the power n in place of n − 1.', why: 'The 7th term is a × r^6.', key: true },
      c: { mistake: 'Treated it as an arithmetic progression.', why: 'The terms double; they do not rise by a fixed 4.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'What do the first 6 terms of the geometric progression 2, 6, 18, … add up to?',
    conventions: [GP],
    hints: ['Sum = a(r^n − 1) ÷ (r − 1).'],
    working: [
      ['Power', '3^6 = 729'],
      ['Sum', '2 × (729 − 1) ÷ (3 − 1) = 728'],
    ],
    explanation: 'The six terms are 2, 6, 18, 54, 162 and 486, which add up to 728.',
    options: ['242', '728', '486', '2,186'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used r^(n − 1) in the sum formula.', why: 'That adds only 5 terms; 6 terms use 3^6.', key: true },
      c: { mistake: 'Gave the 6th term, not the sum.', why: 'The sum adds every term up to the 6th.' },
      d: { mistake: 'Added 7 terms.', why: 'The question asks for 6 terms.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Four arithmetic means are inserted between 6 and 31. What is the second of these means?',
    conventions: [AP],
    hints: ['With the two ends there are 6 terms, so 5 equal steps.'],
    working: [
      ['Common difference', '(31 − 6) ÷ 5 = 5'],
      ['The means', '11, 16, 21, 26; the second is 16'],
    ],
    explanation: 'Five steps of 5 take 6 to 31, and the second mean is two steps in: 16.',
    options: ['18.5', '21', '16', '11'],
    answer: 'c',
    errors: {
      a: { mistake: 'Divided the gap by 4, the number of means.', why: 'Four means make five equal steps from 6 to 31.', key: true },
      b: { mistake: 'Counted the means from 31 downwards.', why: 'The second mean is counted from 6.' },
      d: { mistake: 'Counted 6 as the first mean.', why: 'The means come after 6; the second mean is two steps from it.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'What is the geometric mean of 9 and 49?',
    conventions: ['The geometric mean of two positive numbers is the positive square root of their product.'],
    hints: ['GM = √(ab).'],
    working: [
      ['Product', '9 × 49 = 441'],
      ['Square root', '√441 = 21'],
    ],
    explanation: '9, 21, 49 have the same ratio at each step, so the geometric mean is 21.',
    options: ['21', '29', '10', '20'],
    answer: 'a',
    errors: {
      b: { mistake: 'Found the arithmetic mean instead.', why: 'The geometric mean is √(ab), not (a + b) ÷ 2.', key: true },
      c: { mistake: 'Added the square roots.', why: '√(ab) = √a × √b, not √a + √b.' },
      d: { mistake: 'Halved the difference.', why: 'Neither mean is half the difference.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'What is the sum to infinity of the geometric progression 18, 6, 2, …?',
    conventions: [GP, 'The terms go on for ever.'],
    hints: ['Sum to infinity = a ÷ (1 − r).'],
    working: [
      ['Ratio', 'r = 6 ÷ 18 = 1/3, so 1 − r = 2/3'],
      ['Sum to infinity', '18 ÷ 2/3 = 27'],
    ],
    explanation: 'Each term is a third of the one before, so the sums settle at 18 ÷ 2/3 = 27.',
    options: ['13.5', '54', '9', '27'],
    answer: 'd',
    errors: {
      a: { mistake: 'Used 1 + r instead of 1 − r.', why: 'r is positive here, so 1 − r = 2/3.' },
      b: { mistake: 'Divided by r instead of 1 − r.', why: 'The sum to infinity is a ÷ (1 − r).', key: true },
      c: { mistake: 'Left out the first term.', why: 'a ÷ (1 − r) starts from the first term, 18.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Write 0.181818…, where the block 18 repeats for ever, as a fraction in its lowest terms.',
    conventions: ['The block 18 repeats for ever.'],
    hints: ['0.1818… = 18/100 + 18/10,000 + …, a GP with r = 1/100.'],
    working: [
      ['Sum to infinity', '(18/100) ÷ (99/100) = 18/99'],
      ['Lowest terms', '18/99 = 2/11'],
    ],
    explanation: 'The repeating block is a GP whose sum is 18/99, which is 2/11.',
    options: ['9/50', '1/5', '2/11', '2/111'],
    answer: 'c',
    errors: {
      a: { mistake: 'Treated it as the ending decimal 0.18.', why: 'The block repeats for ever, so the infinite GP must be summed.', key: true },
      b: { mistake: 'Used 90 instead of 99.', why: 'A two-digit repeating block sits over 99.' },
      d: { mistake: 'Used 999 for a two-digit block.', why: 'Three nines belong to a three-digit block.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'For x > 0, what is the least value of 4x + 25/x?',
    conventions: ['x is a positive real number.'],
    hints: ['a + b ≥ 2√(ab) for positive a and b.'],
    working: [
      ['AM ≥ GM', '4x + 25/x ≥ 2√(4 × 25) = 2√100 = 20'],
      ['When it is reached', '4x = 25/x gives x = 2.5'],
    ],
    explanation: 'The two parts multiply to 100 whatever x is, so their sum is at least 20, reached at x = 2.5.',
    options: ['10', '20', '29', '2.5'],
    answer: 'b',
    errors: {
      a: { mistake: 'Left out the 2 in a + b ≥ 2√(ab).', why: '√100 bounds the average of the parts; the sum is at least twice that.', key: true },
      c: { mistake: 'Put x = 1 and stopped.', why: 'Other values of x give less than 29.' },
      d: { mistake: 'Gave the value of x at which the least value occurs.', why: 'The question asks for the value of the expression.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Find the value of 1² + 2² + 3² + … + 15².',
    conventions: ['Every whole number from 1 to 15 is included.'],
    hints: ['1² + 2² + … + n² = n(n + 1)(2n + 1) ÷ 6.'],
    working: [['Sum of squares', '15 × 16 × 31 ÷ 6 = 1,240']],
    explanation: 'With n = 15, n(n + 1)(2n + 1) ÷ 6 = 7,440 ÷ 6 = 1,240.',
    options: ['1,240', '14,400', '1,015', '2,480'],
    answer: 'a',
    errors: {
      b: { mistake: 'Used the rule for the sum of cubes.', why: '[n(n + 1) ÷ 2]² adds cubes, not squares.', key: true },
      c: { mistake: 'Stopped at 14².', why: 'The last term, 15², is included.' },
      d: { mistake: 'Divided by 3 instead of 6.', why: 'The rule divides n(n + 1)(2n + 1) by 6.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'The sum of the first n terms of a progression is 2n² + 3n, for every value of n. What is its 10th term?',
    conventions: ['n stands for the number of terms added.'],
    hints: ['The 10th term is the sum of 10 terms minus the sum of 9 terms.'],
    working: [
      ['Sum of 10 terms', '2 × 100 + 30 = 230'],
      ['Sum of 9 terms', '2 × 81 + 27 = 189'],
      ['The 10th term', '230 − 189 = 41'],
    ],
    explanation: 'Adding the 10th term takes the sum from 189 to 230, so that term is 41.',
    options: ['45', '23', '41', '37'],
    answer: 'c',
    errors: {
      a: { mistake: 'Worked out the sum of 11 terms minus the sum of 10.', why: 'That difference is the 11th term.', key: true },
      b: { mistake: 'Divided the sum of 10 terms by 10.', why: 'That is the average of the first ten terms.' },
      d: { mistake: 'Worked out the sum of 9 terms minus the sum of 8.', why: 'That difference is the 9th term; the 10th term is S(10) − S(9).' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'Arif has 60 m of fencing to enclose a rectangular plot along a long wall. No fence is needed along the wall. What is the largest area that can be enclosed?',
    conventions: ['The two sides at right angles to the wall are equal; the third fenced side runs parallel to it.'],
    hints: ['If each side at right angles to the wall is x m, the side along it is 60 − 2x m.'],
    working: [
      ['AM ≥ GM', '2x × (60 − 2x) ≤ 30² = 900, equal when 2x = 30'],
      ['Largest area', '½ × 900 = 450 sq m (15 m by 30 m)'],
    ],
    explanation: 'The best plot is 15 m deep and 30 m along the wall, with an area of 450 sq m.',
    options: ['450 sq m', '225 sq m', '900 sq m', '400 sq m'],
    answer: 'a',
    errors: {
      b: { mistake: 'Fenced all four sides: a square of side 15 m.', why: 'The wall needs no fence, so only three sides share the fencing.', key: true },
      c: { mistake: 'Maximised 2x × (length) and did not halve.', why: 'The area is half of 2x times the length.' },
      d: { mistake: 'Made all three fenced sides equal, 20 m each.', why: 'The side along the wall should be twice each other side.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: two ways to save'),
  cardsLevel(T, 2, 'Cards: terms, sums and means'),
  questionLevel(T, 3, 'recognition', 'Spot the progression', 10, 0.8, {
    templateIds: ['Q10.ap-or-gp', 'Q10.infinite-sum-exists', 'Q10.am-or-gm-of-two'],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 4, 'practice', 'First terms and sums', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(1, 2, 3, 7),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Progressions at work', 10, 0.7, {
    templateIds: ['Q10.ap-from-two-terms', 'Q10.ap-sum-multiples', 'Q10.ap-savings', 'Q10.gp-sum-rounds', 'Q10.gp-from-two-terms'],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 7, 'medium', 'Means, infinite sums and series', 10, 0.7, {
    templateIds: [
      'Q10.insert-arithmetic-means',
      'Q10.insert-geometric-means',
      'Q10.am-gm-least-value',
      'Q10.recurring-decimal',
      'Q10.infinite-gp-ratio',
      'Q10.sum-of-k-times-k-plus-c',
    ],
    handwrittenIds: hwIds(8, 9, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(11, 12),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 11),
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
  { term: 'Sequence', definition: 'A list of numbers in a definite order, each made from its position by a rule.' },
  { term: 'Series', definition: 'The sum of the terms of a sequence.' },
  { term: 'Arithmetic progression', definition: 'A sequence in which each term is the one before it plus a fixed number.' },
  { term: 'Common difference', definition: 'The fixed number added at each step of an arithmetic progression: any term minus the one before.' },
  { term: 'Geometric progression', definition: 'A sequence in which each term is the one before it times a fixed number.' },
  { term: 'Common ratio', definition: 'The fixed number multiplied in at each step of a geometric progression: any term divided by the one before.' },
  { term: 'Arithmetic mean', definition: 'Of two numbers, half their sum; the middle term when the two numbers and the mean form an arithmetic progression.' },
  { term: 'Geometric mean', definition: 'Of two positive numbers, the positive square root of their product; the middle term of a geometric progression of three terms.' },
  { term: 'Sum to infinity', definition: 'The value the sums of a geometric progression settle at as more and more terms are added, which exists only when the ratio lies between −1 and 1.' },
  { term: 'Recurring decimal', definition: 'A decimal in which a digit or block of digits repeats for ever.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U6',
    unitTitle: 'Sequence and Series',
    title: 'Arithmetic and geometric progressions',
    summary:
      'Arithmetic and geometric progressions: the n-th term and the sum of n terms, arithmetic and geometric means and inserting means, the sum to infinity of a geometric progression, the inequality AM ≥ GM, and the sums of the first n numbers, squares and cubes.',
    order: 10,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
