/**
 * Q01 Ratio and proportion: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). It is the free-trial topic of Paper 3, so the lesson opens with a story a new
 * learner can follow before any formula. Paper 3 conventions: ratios are written a:b in lowest
 * terms, and the numbers of a proportion are taken in the order given.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q01';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Ratio basics and operations',
    oneLiner: 'A ratio a:b compares two quantities of the same kind in the same unit; in lowest terms it shares an amount, joins with another ratio and changes when numbers are added.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c2',
    title: 'Duplicate and triplicate ratios',
    oneLiner: 'The duplicate ratio of a:b is a²:b² and the triplicate a³:b³; the sub-duplicate takes square roots and the sub-triplicate cube roots.',
    links: ['c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'Compounded ratio',
    oneLiner: 'The ratio compounded of a:b and c:d is ac:bd: multiply the first terms together and the second terms together.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Proportion and continued proportion',
    oneLiner: 'a, b, c, d are in proportion when a:b = c:d, that is ad = bc; a, b, c are in continued proportion when a:b = b:c, so b² = ac.',
    links: ['c5', 'c2'],
  },
  {
    id: 'c5',
    title: 'Third, fourth and mean proportional',
    oneLiner: 'The fourth proportional to a, b, c is bc ÷ a; the third proportional to a and b is b² ÷ a; the mean proportional between a and b is √(ab).',
    links: ['c4'],
  },
  {
    id: 'c6',
    title: 'Componendo and dividendo',
    oneLiner: 'If a/b = c/d then (a + b)/(a − b) = (c + d)/(c − d); it turns a sum over a difference into a plain ratio.',
    links: ['c4'],
  },
  {
    id: 'c7',
    title: 'Partnership: capital × time',
    oneLiner: 'Profit is shared in the ratio of each partner’s capital multiplied by the months it was in the business, after any salary is paid.',
    links: ['c1'],
  },
  {
    id: 'c8',
    title: 'Mixtures and alligation',
    oneLiner: 'A mixture costs total cost ÷ total quantity; to reach a target cost mix cheaper : dearer = (dearer − mean) : (mean − cheaper).',
    links: ['c1'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: Kavya puts in ₹ 30,000 for 12 months, Imran ₹ 40,000 for 6 months; profit ₹ 70,000. */
const STORY = { kavya: 30000, imran: 40000, kMonths: 12, iMonths: 6, profit: 70000 };
const kWeight = STORY.kavya * STORY.kMonths;
const iWeight = STORY.imran * STORY.iMonths;
const kShare = (STORY.profit * kWeight) / (kWeight + iWeight);
const iShare = STORY.profit - kShare;

/** The alligation cross for tea at ₹ 300 and ₹ 450 a kg, mixed to cost ₹ 400 a kg. */
function alligationDiagram(): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 220">',
    '<g fill="currentColor" font-size="13" text-anchor="middle">',
    '<text x="70" y="24">Cheaper</text>',
    '<text x="70" y="42">₹ 300 a kg</text>',
    '<text x="270" y="24">Dearer</text>',
    '<text x="270" y="42">₹ 450 a kg</text>',
    '<text x="170" y="108">Mean ₹ 400</text>',
    '<text x="70" y="172">450 − 400 = 50</text>',
    '<text x="270" y="172">400 − 300 = 100</text>',
    '<text x="170" y="208">Cheaper : dearer = 50 : 100 = 1 : 2</text>',
    '</g>',
    '<g stroke="currentColor" stroke-width="1.5" fill="none">',
    '<line x1="100" y1="52" x2="240" y2="152"/>',
    '<line x1="240" y1="52" x2="100" y2="152"/>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q01:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Asha and Ravi share ${r(45000)} in the ratio 4:5. How much does Ravi get?` },
    conventions: ['The whole amount is shared out, in the order the names are given.'],
    hints: ['The ratio has 4 + 5 = 9 parts in all.'],
    working: [
      { title: 'One part', text: `${r(45000)} ÷ 9 = ${r(5000)}` },
      { title: 'Ravi', text: `5 × ${r(5000)} = ${r(25000)}` },
    ],
    explanation: `One part is ${r(5000)}, and Ravi has 5 of the 9 parts: ${r(25000)}.`,
    options: [
      { id: 'a', text: r(20000) },
      { id: 'b', text: r(5000) },
      { id: 'c', text: r(25000) },
      { id: 'd', text: r(22500) },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Gave Asha’s share.', why: 'Ravi’s term in the ratio is 5, not 4.', key: true },
      { value: 'b', mistake: 'Stopped at the value of one part.', why: `One part is ${r(45000)} ÷ 9 = ${r(5000)}, and Ravi has 5 of the parts.` },
      { value: 'd', mistake: 'Shared the amount equally.', why: 'The ratio 4:5 says the shares are not equal.' },
    ],
  },
  {
    id: 'lesson:Q01:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `In what ratio must rice costing ${r(40)} a kg be mixed with rice costing ${r(70)} a kg so that the mixture costs ${r(50)} a kg?` },
    conventions: ['Prices are cost prices per unit, and the mixture is valued at cost.', 'The ratio is cheaper kind : dearer kind, by weight.', 'Ratios in the options are written in their lowest terms.'],
    hints: ['Cheaper : dearer = (dearer cost − mean cost) : (mean cost − cheaper cost).'],
    working: [
      { title: 'Differences', text: `${r(70)} − ${r(50)} = ${r(20)}; ${r(50)} − ${r(40)} = ${r(10)}` },
      { title: 'Ratio', text: '20:10 = 2:1' },
    ],
    explanation: 'The mean is nearer the cheaper rice, so more of the cheaper rice is needed: 2 kg of it for every 1 kg of the dearer.',
    options: [
      { id: 'a', text: '1:2' },
      { id: 'b', text: '2:1' },
      { id: 'c', text: '4:7' },
      { id: 'd', text: '2:3' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Paired each kind with its own difference from the mean.', why: 'The cheaper kind takes the dearer kind’s difference, and the other way round.', key: true },
      { value: 'c', mistake: 'Took the ratio of the two costs.', why: 'The ratio comes from the differences between each cost and the mean.' },
      { value: 'd', mistake: 'Compared one difference with the whole gap between the costs.', why: 'Compare the two differences from the mean with each other.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A fair split**',
      `Kavya and Imran start a weekend tiffin stall. Kavya puts in ${r(STORY.kavya)} on 1 April. Imran puts in ${r(STORY.imran)}, but only from 1 October, when the stall needs a second stove. By 31 March the stall has made a profit of ${r(STORY.profit)}.`,
      '',
      `Imran says: “I put in more money, so I should get more.” Kavya says: “My money worked for twelve months; yours worked for six.” Both have a point. A rupee in the business for a whole year has done twice the work of a rupee that was there for half of it.`,
      '',
      `So they weigh each rupee by the months it was used. Kavya’s money counts for twelve months and Imran’s for six, and the profit is split in that weighed ratio: ${r(kShare)} to Kavya and ${r(iShare)} to Imran. This topic is about such comparisons: ratios, proportions, and the fair shares that come from them.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a ratio needs one unit, and why capital is weighed by time**',
      'A ratio says how many times one quantity is of another, so both must be measured the same way: 45 minutes to 2 hours is 45:120, not 45:2. The answer has no unit, and dividing both terms by the same number does not change it, so it is written in lowest terms.',
      'In a partnership, capital earns profit while it is in use. ₹ 1 for 12 months and ₹ 2 for 6 months are the same 12 rupee-months of use, so each partner’s weight is capital × months.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Ratio** a:b: same kind, same unit, lowest terms. To share S in a:b, one part is S ÷ (a + b). To join A:B = a:b and B:C = c:d, make B’s terms equal: A:B:C = ac : bc : bd.',
      '• **Duplicate** a²:b², **triplicate** a³:b³, **sub-duplicate** √a:√b, **sub-triplicate** ∛a:∛b.',
      '• **Compounded ratio** of a:b and c:d is ac:bd.',
      '• **Proportion**: a:b = c:d exactly when ad = bc (product of the extremes = product of the means). **Continued proportion**: a:b = b:c, so b² = ac, and a:c is the duplicate ratio of a:b.',
      '• **Fourth proportional** to a, b, c is bc ÷ a. **Third proportional** to a and b is b² ÷ a. **Mean proportional** between a and b is √(ab).',
      '• **Componendo and dividendo**: if a/b = c/d, then (a + b)/(a − b) = (c + d)/(c − d).',
      '• **Partnership**: profit is shared in the ratio of capital × months; a working partner’s salary is paid first, and the rest is shared.',
      '• **Mixtures**: cost per unit = total cost ÷ total quantity. **Alligation**: cheaper : dearer = (dearer − mean) : (mean − cheaper). Drawing x from V litres and refilling n times leaves V × (1 − x/V)^n of the first liquid.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The tiffin stall’s profit, shared by capital × months',
      head: ['Partner', 'Capital', 'Months', 'Capital × months', 'Share of profit'],
      rows: [
        ['Kavya', r(STORY.kavya), String(STORY.kMonths), r(kWeight), r(kShare)],
        ['Imran', r(STORY.imran), String(STORY.iMonths), r(iWeight), r(iShare)],
        ['Total', '—', '—', r(kWeight + iWeight), r(STORY.profit)],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'diagram',
    svg: alligationDiagram(),
    alt: 'The alligation cross. Tea at ₹ 300 a kg is at the top left and tea at ₹ 450 a kg at the top right, with the mean cost of ₹ 400 in the middle. Two lines cross through the middle. At the bottom left, under the cheaper tea, is 450 − 400 = 50; at the bottom right, under the dearer tea, is 400 − 300 = 100. So cheaper : dearer = 50 : 100 = 1 : 2.',
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'steps',
    title: 'Worked example: componendo and dividendo',
    steps: [
      { title: 'The equation', md: 'Solve (x + 6) ÷ (x − 6) = 5/3.' },
      { title: 'Add and subtract the terms on each side', md: 'Top + bottom: (x + 6) + (x − 6) = 2x. Top − bottom: (x + 6) − (x − 6) = 12. On the right, 5 + 3 = 8 and 5 − 3 = 2.' },
      { title: 'Componendo and dividendo', md: '2x ÷ 12 = 8 ÷ 2, so x ÷ 6 = 4.' },
      { title: 'Solve', md: 'x = 24.' },
      { title: 'Check', md: '(24 + 6) ÷ (24 − 6) = 30 ÷ 18 = 5/3. Correct.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why componendo and dividendo works**',
      'Start from a/b = c/d. Add 1 to both sides: (a + b)/b = (c + d)/d. Take 1 from both sides: (a − b)/b = (c − d)/d. Divide the first result by the second and the b and d cancel, leaving (a + b)/(a − b) = (c + d)/(c − d).',
      'The rule is a shortcut for those three steps, so it is safe whenever a − b and c − d are not zero.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q01.card-${String(n).padStart(2, '0')}`,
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
    'Writing a ratio of two quantities',
    'Put both quantities in the same unit, then divide both terms by their highest common factor. A ratio has no unit.',
    '45 minutes to 2 hours: 45 minutes to 120 minutes, 45:120 = 3:8.',
    'Comparing 45 with 2 without changing the hours into minutes.',
  ),
  card(
    2,
    'c1',
    'Dividing an amount in a given ratio',
    'Add the terms to get the number of parts; one part is the amount ÷ that total; each share is its own term × one part.',
    `${r(36000)} in the ratio 4:5: 9 parts of ${r(4000)}, so the shares are ${r(16000)} and ${r(20000)}.`,
    `Working out ${r(36000)} × 4/5, which divides by the other term instead of by all 9 parts.`,
  ),
  card(
    3,
    'c1',
    'Joining A:B and B:C into A:B:C',
    'B appears in both ratios: scale them so that B has the same term in each, then read A:B:C straight across.',
    'A:B = 2:3 and B:C = 4:5: 8:12 and 12:15, so A:B:C = 8:12:15.',
    'Writing 2:3:5 without making B’s terms equal.',
  ),
  card(
    4,
    'c1',
    'Incomes and expenditures in given ratios',
    'Use one multiplier for the incomes (ax, bx) and another for the expenditures (cy, dy); equal savings give two equations.',
    `Incomes 4:5, expenditures 3:5, each saves ${r(10000)}: 4x − 3y = 5x − 5y gives x = 2y, so y = ${r(2000)}, x = ${r(4000)} and the incomes are ${r(16000)} and ${r(20000)}.`,
    'Using the same multiplier for both ratios.',
  ),
  card(
    5,
    'c2',
    'Duplicate and triplicate ratios',
    'The duplicate ratio of a:b is a²:b²; the triplicate ratio is a³:b³.',
    '2:3 has duplicate ratio 4:9 and triplicate ratio 8:27.',
    'Doubling the terms: 4:6 is still 2:3, not the duplicate ratio.',
  ),
  card(
    6,
    'c2',
    'Sub-duplicate and sub-triplicate ratios',
    'The sub-duplicate ratio of a:b is √a:√b; the sub-triplicate ratio is ∛a:∛b.',
    'The sub-duplicate ratio of 49:64 is 7:8; the sub-triplicate ratio of 8:125 is 2:5.',
    'Halving the terms, which leaves the ratio unchanged.',
  ),
  card(
    7,
    'c3',
    'Compounded ratio',
    'The ratio compounded of a:b and c:d is ac:bd. With more ratios, keep multiplying first terms and second terms.',
    '2:3 compounded with 5:7 is 10:21.',
    'Adding the terms instead: 7:10.',
  ),
  card(
    8,
    'c4',
    'Testing a proportion',
    'Four numbers a, b, c, d, in that order, are in proportion when a:b = c:d, that is when ad = bc.',
    '3, 5, 12, 20: 3 × 20 = 60 and 5 × 12 = 60, so they are in proportion.',
    'Checking equal differences: 3, 5, 12, 14 are not in proportion.',
  ),
  card(
    9,
    'c4',
    'Continued proportion',
    'a, b, c are in continued proportion when a:b = b:c, so b² = ac and a:c is the duplicate ratio of a:b. Four numbers a, b, c, d run a, ar, ar², ar³.',
    '4, 6, 9: 6² = 36 = 4 × 9; and 4:9 is the duplicate ratio of 2:3.',
    'Taking a:c to be the same as a:b.',
  ),
  card(
    10,
    'c5',
    'Fourth and third proportional',
    'The fourth proportional to a, b, c is x with a:b = c:x, so x = bc ÷ a. The third proportional to a and b is x with a:b = b:x, so x = b² ÷ a.',
    'Fourth proportional to 4, 6, 10 is 60 ÷ 4 = 15; third proportional to 4 and 6 is 36 ÷ 4 = 9.',
    'Swapping the order: the third proportional to 6 and 4 is 16 ÷ 6, a different number.',
  ),
  card(
    11,
    'c5',
    'Mean proportional',
    'The mean proportional between a and b is x with a:x = x:b, so x = √(ab).',
    'Between 4 and 25: √100 = 10, since 4:10 = 10:25.',
    'Taking the average, 14.5, which gives equal differences, not equal ratios.',
  ),
  card(
    12,
    'c6',
    'Componendo and dividendo',
    'If a/b = c/d then (a + b)/(a − b) = (c + d)/(c − d). Use it when one side is a sum over a difference.',
    '(x + 4) ÷ (x − 4) = 5/3: 2x ÷ 8 = 8 ÷ 2, so x ÷ 4 = 4 and x = 16.',
    'Turning the result over: x ÷ 4 = 2/8.',
  ),
  card(
    13,
    'c7',
    'Partnership: capital × time',
    'Each partner’s weight is capital × months in the business; the profit is shared in the ratio of the weights.',
    `${r(30000)} for 12 months and ${r(40000)} for 6 months: 3,60,000 : 2,40,000 = 3:2, so a profit of ${r(70000)} splits ${r(42000)} and ${r(28000)}.`,
    'Sharing by capital alone, 3:4, as if both capitals were in for the whole year.',
  ),
  card(
    14,
    'c7',
    'Working partner’s salary',
    'Take the year’s salary out of the profit first; share only what is left in the capital × time ratio; the working partner gets salary plus share.',
    `Profit ${r(100000)}, salary ${r(2000)} a month, equal capitals: ${r(24000)} salary, ${r(76000)} shared equally, so the working partner gets ${r(62000)}.`,
    'Sharing the whole profit before taking out the salary.',
  ),
  card(
    15,
    'c8',
    'Cost of a mixture',
    'Cost per unit of a mixture = total cost of all the parts ÷ total quantity.',
    `10 kg at ${r(60)} and 30 kg at ${r(80)}: ${r(3000)} ÷ 40 kg = ${r(75)} a kg.`,
    `Averaging the two costs, ${r(70)}, without weighting them by quantity.`,
  ),
  card(
    16,
    'c8',
    'Alligation',
    'To make a mixture at a mean cost, cheaper : dearer = (dearer − mean) : (mean − cheaper). Each kind takes the other’s difference.',
    `${r(60)} and ${r(90)} a kg to make ${r(80)} a kg: (90 − 80):(80 − 60) = 10:20 = 1:2.`,
    'Pairing each kind with its own difference, which gives 2:1.',
  ),
  card(
    17,
    'c8',
    'Drawing off and replacing',
    'Drawing x litres from V litres and refilling with another liquid keeps the fraction (1 − x/V) each time: after n times, V × (1 − x/V)^n of the first liquid is left.',
    '40 litres of milk, 4 litres drawn and replaced with water twice: 40 × 0.9 × 0.9 = 32.4 litres of milk.',
    'Taking 4 litres of milk off each time, 40 − 8 = 32, when the second draw is partly water.',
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

const LOW = 'Ratios in the options are written in their lowest terms.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'A pencil costs ₹ 2.40 and an eraser costs 60 paise. What is the ratio of the cost of the pencil to the cost of the eraser?',
    conventions: [LOW],
    hints: ['Put both costs in paise first.'],
    working: [
      ['Same unit', '₹ 2.40 = 240 paise'],
      ['Ratio', '240:60 = 4:1'],
    ],
    explanation: 'In paise the costs are 240 and 60, so the ratio is 4:1: the pencil costs four times as much.',
    options: ['4:1', '1:25', '1:4', '2:5'],
    answer: 'a',
    errors: {
      b: { mistake: 'Compared 2.40 with 60 without changing rupees into paise.', why: 'Both costs must be in the same unit before they are compared.', key: true },
      c: { mistake: 'Wrote the ratio the wrong way round.', why: 'The pencil comes first in the question.' },
      d: { mistake: 'Took ₹ 2.40 as 24 paise.', why: '₹ 1 is 100 paise, so ₹ 2.40 is 240 paise.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'What is the sub-triplicate ratio of 64:27?',
    conventions: [LOW],
    hints: ['Take the cube root of each term.'],
    working: [['Cube roots', '∛64 = 4 and ∛27 = 3, so 4:3']],
    explanation: '4 × 4 × 4 = 64 and 3 × 3 × 3 = 27, so the sub-triplicate ratio is 4:3.',
    options: ['8:3', '64:27', '16:9', '4:3'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the square root of 64 but the cube root of 27.', why: 'Both terms take the same root: the cube root.' },
      b: { mistake: 'Divided each term by 3 instead of taking the cube root.', why: 'Dividing both terms by 3 leaves the ratio unchanged.', key: true },
      c: { mistake: 'Gave the duplicate ratio of the answer.', why: 'The sub-triplicate ratio is the cube root of each term, 4:3, with nothing squared.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'If a, b, c and d, in that order, are in proportion, which of these must be true?',
    conventions: ['a, b, c and d are positive numbers.'],
    hints: ['a:b = c:d means a/b = c/d. Cross-multiply.'],
    working: [['Cross-multiply', 'a/b = c/d gives ad = bc']],
    explanation: 'In a proportion the product of the extremes (a and d) equals the product of the means (b and c).',
    options: ['ab = cd', 'ad = bc', 'ac = bd', 'a + d = b + c'],
    answer: 'b',
    errors: {
      a: { mistake: 'Multiplied the first pair and the second pair.', why: 'The extremes a and d multiply to the product of the means b and c.', key: true },
      c: { mistake: 'Multiplied the first and third terms.', why: 'a and c are not a pair in a:b = c:d; cross-multiplying gives ad = bc.' },
      d: { mistake: 'Took a proportion as equal sums.', why: 'A proportion is about equal ratios, so it is a statement about products.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'If a/b = c/d, then (a + b)/(a − b) must equal which of these?',
    conventions: ['a ≠ b and c ≠ d, and all four are positive.'],
    hints: ['This is componendo and dividendo.'],
    working: [
      ['Componendo', '(a + b)/b = (c + d)/d'],
      ['Dividendo', '(a − b)/b = (c − d)/d'],
      ['Divide', '(a + b)/(a − b) = (c + d)/(c − d)'],
    ],
    explanation: 'Adding 1 and taking 1 from both sides of a/b = c/d, then dividing, gives (a + b)/(a − b) = (c + d)/(c − d).',
    options: ['(c − d)/(c + d)', '(c + d)/d', '(c + d)/(c − d)', '(a + c)/(b + d)'],
    answer: 'c',
    errors: {
      a: { mistake: 'Turned the result upside down.', why: 'The sum is on top on both sides.', key: true },
      b: { mistake: 'Applied componendo only.', why: 'The question divides by a − b, so dividendo is needed as well.' },
      d: { mistake: 'Added the tops and the bottoms of the two fractions.', why: '(a + c)/(b + d) equals a/b, not (a + b)/(a − b).' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'What is the mean proportional between 0.25 and 0.16?',
    conventions: [],
    hints: ['The mean proportional between a and b is √(ab).'],
    working: [
      ['Product', '0.25 × 0.16 = 0.04'],
      ['Square root', '√0.04 = 0.2'],
    ],
    explanation: '0.25:0.2 and 0.2:0.16 are both 5:4, so 0.2 is the mean proportional.',
    options: ['0.205', '0.04', '0.1024', '0.2'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the average of the two numbers.', why: 'The average gives equal differences; the mean proportional gives equal ratios.', key: true },
      b: { mistake: 'Multiplied but did not take the square root.', why: 'x² = 0.04, so x is the square root of 0.04.' },
      c: { mistake: 'Gave the third proportional to 0.25 and 0.16.', why: 'The third proportional comes after the two numbers; the mean proportional lies between them.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c7',
    difficulty: 'medium',
    text: `Arif, Bela and Charan start a business on 1 April 2026. Arif puts in ${r(60000)} for the whole year, Bela ${r(80000)} from 1 July 2026, and Charan ${r(120000)} from 1 December 2026. The profit for the year to 31 March 2027 is ${r(120000)}. What is Charan’s share?`,
    conventions: [
      'Profit is shared in the ratio of capital × time: each partner’s capital multiplied by the number of months it stayed in the business.',
      'The accounting year runs from 1 April 2026 to 31 March 2027; a change in capital on the first of a month counts from that month.',
      'No partner is paid interest on capital, a salary or a commission unless the question says so.',
      'Amounts in the options are rounded to the nearest rupee.',
    ],
    hints: ['Arif: 12 months; Bela: 9 months; Charan: 4 months.'],
    working: [
      ['Capital × months', `Arif ${r(720000)}, Bela ${r(720000)}, Charan ${r(480000)}`],
      ['Ratio', '3:3:2'],
      ['Charan', `${r(120000)} × 2/8 = ${r(30000)}`],
    ],
    explanation: `Weighting each capital by its months gives 3:3:2, so Charan gets 2/8 of ${r(120000)}: ${r(30000)}.`,
    options: [r(55385), r(30000), r(40000), r(45000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Shared by capital alone and ignored the time.', why: 'Charan’s capital was in the business for only 4 months.', key: true },
      c: { mistake: 'Shared the profit equally.', why: 'The partners share by capital × time.' },
      d: { mistake: 'Gave Arif’s or Bela’s share.', why: 'Charan’s weight is 2 of the 8 parts; Arif and Bela have 3 each.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c8',
    difficulty: 'medium',
    text: `In what ratio must water be mixed with milk costing ${r(60)} a litre to get a mixture worth ${r(48)} a litre?`,
    conventions: ['Water costs nothing.', 'The ratio is water : milk, by volume.', LOW],
    hints: ['Treat water as the cheaper kind, costing ₹ 0 a litre.'],
    working: [
      ['Differences', `${r(60)} − ${r(48)} = ${r(12)}; ${r(48)} − ${r(0)} = ${r(48)}`],
      ['Ratio', 'water : milk = 12:48 = 1:4'],
    ],
    explanation: '1 litre of water to 4 litres of milk gives 5 litres worth ₹ 240, which is ₹ 48 a litre.',
    options: ['4:1', '1:5', '1:4', '4:5'],
    answer: 'c',
    errors: {
      a: { mistake: 'Paired each kind with its own difference from the mean.', why: 'Water, the cheaper kind, takes the milk’s difference, 60 − 48.', key: true },
      b: { mistake: 'Compared one difference with the whole cost of the milk.', why: 'Compare the two differences from the mean, 12 and 48.' },
      d: { mistake: 'Took the ratio of the mean cost to the cost of milk.', why: 'Alligation uses the differences from the mean, not the costs themselves.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c1',
    difficulty: 'complex',
    text: `A sum of money is shared among Gita, Hari and Irfan so that Gita’s share : Hari’s = 2:3 and Hari’s : Irfan’s = 4:5. Irfan gets ${r(14000)} more than Gita. What is Hari’s share?`,
    conventions: ['The whole sum is shared among the three.'],
    hints: ['Make Hari’s term the same in both ratios: 8:12 and 12:15.', 'Irfan − Gita is 15 − 8 = 7 parts.'],
    working: [
      ['Join the ratios', 'Gita : Hari : Irfan = 8:12:15'],
      ['One part', `${r(14000)} ÷ 7 = ${r(2000)}`],
      ['Hari', `12 × ${r(2000)} = ${r(24000)}`],
    ],
    explanation: `The ratio is 8:12:15, so Irfan has 7 parts more than Gita; one part is ${r(2000)} and Hari’s 12 parts are ${r(24000)}.`,
    options: [r(16000), r(30000), r(14000), r(24000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave Gita’s share.', why: 'Gita has 8 parts; the question asks for Hari’s 12.' },
      b: { mistake: 'Gave Irfan’s share.', why: 'Irfan has 15 parts; the question asks for Hari’s 12.' },
      c: { mistake: 'Joined the ratios as 2:3:5 without making Hari’s terms equal.', why: 'Hari is 3 in the first ratio and 4 in the second, so both must be scaled to 12 first.', key: true },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'If (5x + 3y) : (5x − 3y) = 7:3, what is x:y?',
    conventions: [LOW, 'x and y are positive.'],
    hints: ['Componendo and dividendo: 10x : 6y = (7 + 3) : (7 − 3).', 'Then divide out the 10 and the 6.'],
    working: [
      ['Componendo and dividendo', '10x : 6y = 10 : 4'],
      ['Simplify', '5x : 3y = 5 : 2, so x : y = 5 × 3 : 2 × 5 = 15:10 = 3:2'],
    ],
    explanation: 'Taking x = 3 and y = 2: (15 + 6):(15 − 6) = 21:9 = 7:3, as required.',
    options: ['5:2', '3:2', '2:3', '7:3'],
    answer: 'b',
    errors: {
      a: { mistake: 'Stopped at 5x : 3y = 5:2 and read it as x:y.', why: 'The 5 and the 3 beside x and y still have to be divided out.', key: true },
      c: { mistake: 'Turned the answer upside down.', why: 'x comes first in the ratio asked for.' },
      d: { mistake: 'Took x:y to be the given ratio.', why: 'The given ratio is of 5x + 3y to 5x − 3y, not of x to y.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'A vessel holds 80 litres of pure milk. 8 litres are drawn off and replaced with water, and this is done once more. What is the ratio of milk to water in the vessel now?',
    conventions: ['The liquid is stirred well before each draw, so every litre drawn has the same make-up as the whole.', LOW],
    hints: ['Each draw keeps 72/80 = 9/10 of the milk.'],
    working: [
      ['Milk left', '80 × 9/10 × 9/10 = 64.8 litres'],
      ['Water', '80 − 64.8 = 15.2 litres'],
      ['Ratio', '64.8 : 15.2 = 648:152 = 81:19'],
    ],
    explanation: 'The second draw takes out some water as well as milk, so 64.8 litres of milk remain, not 64: the ratio is 81:19.',
    options: ['4:1', '9:1', '19:81', '81:19'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took 8 litres of milk off at each draw.', why: 'The second 8 litres drawn are one-tenth water.', key: true },
      b: { mistake: 'Counted one draw only.', why: 'The draw is made twice.' },
      c: { mistake: 'Gave water to milk instead of milk to water.', why: 'Milk comes first in the ratio asked for.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a fair split'),
  cardsLevel(T, 2, 'Cards: ratios, proportions and shares'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'Q01.ratio-different-units',
      'Q01.duplicate-triplicate',
      'Q01.compounded-ratio',
      'Q01.which-are-in-proportion',
      'Q01.componendo-dividendo-value',
    ],
    handwrittenIds: hwIds(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(1, 2),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Ratios and proportions at work', 10, 0.7, {
    templateIds: [
      'Q01.combine-ratios',
      'Q01.ratio-after-adding',
      'Q01.sub-duplicate-triplicate',
      'Q01.compound-of-powers',
      'Q01.continued-proportion-ratio',
      'Q01.subtract-to-make-proportion',
      'Q01.third-proportional',
      'Q01.componendo-dividendo-solve',
    ],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 7, 'medium', 'Partners and mixtures', 10, 0.7, {
    templateIds: ['Q01.profit-capital-time', 'Q01.capital-changed-midyear', 'Q01.alligation-ratio', 'Q01.draw-and-replace'],
    handwrittenIds: hwIds(6, 7),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(8, 9, 10),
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
  { term: 'Ratio', definition: 'A comparison of two quantities of the same kind, in the same unit, by division; written a:b.' },
  { term: 'Lowest terms', definition: 'A ratio whose terms have no common factor other than 1.' },
  { term: 'Inverse ratio', definition: 'The ratio with its terms swapped: the inverse of a:b is b:a.' },
  { term: 'Duplicate ratio', definition: 'The ratio of the squares of the terms: a²:b².' },
  { term: 'Triplicate ratio', definition: 'The ratio of the cubes of the terms: a³:b³.' },
  { term: 'Sub-duplicate ratio', definition: 'The ratio of the square roots of the terms: √a:√b.' },
  { term: 'Sub-triplicate ratio', definition: 'The ratio of the cube roots of the terms: ∛a:∛b.' },
  { term: 'Compounded ratio', definition: 'The ratio of the products of the first terms and of the second terms of two or more ratios.' },
  { term: 'Proportion', definition: 'An equality of two ratios, a:b = c:d; a and d are the extremes, b and c the means.' },
  { term: 'Continued proportion', definition: 'Numbers a, b, c, ... with a:b = b:c = ..., each the one before times the same ratio.' },
  { term: 'Fourth proportional', definition: 'The number x with a:b = c:x for given a, b, c: x = bc ÷ a.' },
  { term: 'Third proportional', definition: 'The number x with a:b = b:x for given a and b: x = b² ÷ a.' },
  { term: 'Mean proportional', definition: 'The number x with a:x = x:b for given a and b: x = √(ab).' },
  { term: 'Componendo and dividendo', definition: 'The rule that a/b = c/d gives (a + b)/(a − b) = (c + d)/(c − d).' },
  { term: 'Alligation', definition: 'The rule for the ratio in which two kinds are mixed to reach a mean cost: cheaper : dearer = (dearer − mean) : (mean − cheaper).' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U1',
    unitTitle: 'Ratio, Proportion, Indices and Logarithms',
    title: 'Ratio and proportion',
    summary:
      'Comparing quantities: ratios in lowest terms and the operations on them, duplicate, triplicate and compounded ratios, proportion and continued proportion, the third, fourth and mean proportional, componendo and dividendo, sharing a partnership’s profit by capital × time, and the cost and make-up of mixtures.',
    order: 1,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
