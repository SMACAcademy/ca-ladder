/**
 * Q05 Simple and compound interest: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Paper 3 conventions: interest is simple unless "compounded" is stated, the
 * compounding frequency is always stated, and a year has 12 months and 365 days unless stated.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q05';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Interest words and simple interest',
    oneLiner: 'Simple interest is the same every year: principal × rate × time ÷ 100, and the amount adds it to the principal.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c2',
    title: 'Finding rate, time or principal',
    oneLiner: 'Rearrange the interest formula, or work back from the amount, to find the missing figure.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Compound interest and how often it is added',
    oneLiner: 'Interest added to the balance earns interest too: divide the yearly rate by the periods in a year and multiply the years by them.',
    links: ['c4', 'c5', 'c6'],
  },
  {
    id: 'c4',
    title: 'Effective and nominal rates',
    oneLiner: 'The effective rate is what a quoted rate really earns in a year once its compounding is allowed for.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c5',
    title: 'The gap between compound and simple interest',
    oneLiner: 'No gap in the first year; P × (r/100)² over two years and P × (r/100)² × (3 + r/100) over three.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c6',
    title: 'Growth, doubling and reducing balance',
    oneLiner: 'Populations and asset values that change by a steady percentage follow the compound-interest rule, up or down.',
    links: ['c3', 'c2'],
  },
  {
    id: 'c7',
    title: 'Reading the conventions in a question',
    oneLiner: 'Simple unless compounding is stated, 12 months and 365 days to a year, and the time in the units of the rate.',
    links: ['c1', 'c4'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story deposit: ₹ 10,000 at 10% a year. */
const STORY = { p: 10000, rate: 10 };
const storySimple = (n: number) => STORY.p * (1 + (STORY.rate * n) / 100);
const storyCompound = (n: number) => STORY.p * (1 + STORY.rate / 100) ** n;

/** Amount against years at simple and at compound interest (compounded annually), drawn in the text colour. */
function growthDiagram(): string {
  const x = (n: number) => Math.round((72 + 24.8 * n) * 10) / 10;
  const y = (v: number) => Math.round((190 - ((v - 10000) * 150) / 16000) * 10) / 10;
  const years = Array.from({ length: 11 }, (_, n) => n);
  const curve = years.map((n) => `${x(n)},${y(storyCompound(n))}`).join(' ');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="none" stroke="currentColor">',
    `<line x1="${x(0)}" y1="190" x2="${x(10) + 6}" y2="190" stroke-width="1"/>`,
    `<line x1="${x(0)}" y1="36" x2="${x(0)}" y2="190" stroke-width="1"/>`,
    `<line x1="${x(0)}" y1="${y(20000)}" x2="${x(10)}" y2="${y(20000)}" stroke-width="0.5" stroke-dasharray="2 3"/>`,
    `<line x1="${x(0)}" y1="${y(storySimple(0))}" x2="${x(10)}" y2="${y(storySimple(10))}" stroke-width="2"/>`,
    `<polyline points="${curve}" stroke-width="2" stroke-dasharray="6 4"/>`,
    '<line x1="84" y1="30" x2="108" y2="30" stroke-width="2"/>',
    '<line x1="84" y1="52" x2="108" y2="52" stroke-width="2" stroke-dasharray="6 4"/>',
    '</g>',
    '<g fill="currentColor" font-size="13">',
    '<text x="114" y="34">Simple interest</text>',
    '<text x="114" y="56">Compound interest</text>',
    `<text x="${x(0) - 4}" y="194" text-anchor="end">${r(10000)}</text>`,
    `<text x="${x(0) - 4}" y="${y(20000) + 4}" text-anchor="end">${r(20000)}</text>`,
    `<text x="${x(0)}" y="208" text-anchor="middle">0</text>`,
    `<text x="${x(5)}" y="208" text-anchor="middle">5</text>`,
    `<text x="${x(10)}" y="208" text-anchor="middle">10</text>`,
    `<text x="${x(5)}" y="226" text-anchor="middle">Years</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q05:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: `Bilal leaves the deposit for a fourth year at 10% a year, interest compounded annually. The balance at the end of year 3 is ${r(13310)}. What is the balance at the end of year 4?`,
    },
    conventions: ['Interest is compounded annually.', 'Nothing is withdrawn.'],
    hints: ['The fourth year’s interest is 10% of the balance at the start of the fourth year.'],
    working: [
      { title: 'Fourth year’s interest', text: `${r(13310)} × 10% = ${r(1331)}` },
      { title: 'Balance', text: `${r(13310)} + ${r(1331)} = ${r(14641)}` },
    ],
    explanation: `Compound interest is worked out on the balance at the start of each year: ${r(13310)} × 10% = ${r(1331)}, giving ${r(14641)}.`,
    options: [
      { id: 'a', text: r(14310) },
      { id: 'b', text: r(14000) },
      { id: 'c', text: r(14641) },
      { id: 'd', text: r(14520) },
    ],
    answer: 'c',
    errors: [
      {
        value: 'a',
        mistake: `Worked out the fourth year’s interest on the first ${r(10000)} instead of on the balance.`,
        why: 'Under compounding, each year’s interest is on the balance at the start of that year, which already includes earlier interest.',
        key: true,
      },
      {
        value: 'b',
        mistake: 'Used simple interest for all four years.',
        why: 'Bilal’s interest is added to the balance every year, so it is compound interest.',
      },
      {
        value: 'd',
        mistake: `Added the third year’s interest of ${r(1210)} again.`,
        why: 'Each year’s interest is larger than the year before, because the balance has grown.',
      },
    ],
  },
  {
    id: 'lesson:Q05:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A bank quotes 6% a year on a deposit, interest compounded half-yearly. What is the effective rate of interest a year?' },
    conventions: ['Interest is compounded half-yearly.', 'Give the rate correct to two decimal places.'],
    hints: ['Rate per half-year = 6% ÷ 2 = 3%.', 'Grow ₹ 100 for two half-years.'],
    working: [
      { title: 'Grow ₹ 100', text: '₹ 100 × 1.03 = ₹ 103; ₹ 103 × 1.03 = ₹ 106.09' },
      { title: 'Effective rate', text: '₹ 6.09 of interest on ₹ 100 is 6.09% a year.' },
    ],
    explanation: 'Interest of 3% added twice turns ₹ 100 into ₹ 106.09, so the effective rate is 6.09% a year.',
    options: [
      { id: 'a', text: '6.00%' },
      { id: 'b', text: '6.09%' },
      { id: 'c', text: '3.00%' },
      { id: 'd', text: '12.36%' },
    ],
    answer: 'b',
    errors: [
      {
        value: 'a',
        mistake: 'Took the nominal rate as the effective rate.',
        why: 'Interest added after six months earns interest in the second half-year, so the effective rate is above 6%.',
        key: true,
      },
      { value: 'c', mistake: 'Gave the rate for one half-year.', why: 'The effective rate covers a whole year.' },
      { value: 'd', mistake: 'Did not halve the yearly rate.', why: 'Each half-year earns 6% ÷ 2 = 3%, not 6%.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Two savers, one rate**',
      `Asha and Bilal each have ${r(STORY.p)} to save for three years, and each finds a deposit paying 10% a year.`,
      '',
      `Asha’s deposit pays simple interest. Every year it earns ${r(1000)}, which is 10% of the ${r(STORY.p)} first deposited, and the sum on which interest is worked out never changes. After three years Asha has ${r(STORY.p)} and three lots of ${r(1000)}: ${r(storySimple(3))} in all.`,
      '',
      `Bilal’s deposit adds each year’s interest to the balance: the interest is compounded annually. The first year earns ${r(1000)} and the balance becomes ${r(11000)}. The second year earns 10% of ${r(11000)}, which is ${r(1100)}, and the balance becomes ${r(12100)}. The third year earns ${r(1210)}, and Bilal ends with ${r(storyCompound(3))}.`,
      '',
      `Same money, same rate, same time, yet Bilal has ${r(storyCompound(3) - storySimple(3))} more. That ${r(storyCompound(3) - storySimple(3))} is interest earned on interest.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why compound interest pulls ahead**',
      'Simple interest grows by the same amount every year, so the amount rises in a straight line. Compound interest grows by the same percentage of a balance that keeps getting bigger, so each year’s interest is larger than the last.',
      `The gap starts at nothing in the first year and widens every year after. Over 10 years at 10%, ${r(STORY.p)} becomes ${r(storySimple(10))} at simple interest but about ${r(storyCompound(10))} compounded annually.`,
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Words**: the principal (P) is the sum first deposited or lent; the amount (A) is principal plus interest; the rate (r) is the interest on ₹ 100 for one year, as a percentage; the time (t) is in years unless stated.',
      '• **Simple interest**: SI = P × r × t ÷ 100 and A = P + SI. Rearranged: r = SI × 100 ÷ (P × t), t = SI × 100 ÷ (P × r), P = SI × 100 ÷ (r × t).',
      '• **Compound interest**, added m times a year: A = P × (1 + r/(100m))^(m × t) and CI = A − P. Divide the yearly rate by m and multiply the years by m.',
      '• **Effective rate**: E = (1 + r/(100m))^m − 1, as a percentage. It is the rate which, compounded once a year, gives the same interest. The quoted rate r is the nominal rate.',
      '• **Gap between CI and SI** on the same sum at the same yearly rate, compounded annually: nothing in year 1; P × (r/100)² over 2 years; P × (r/100)² × (3 + r/100) over 3 years.',
      '• **Growth and decline**: a population growing r% a year becomes P × (1 + r/100)^n; an asset losing r% a year on the reducing balance is worth cost × (1 − r/100)^n. Compounded annually, the time to double is n = log 2 ÷ log (1 + r/100) years; compounded m times a year, n = log 2 ÷ log (1 + r/(100m)) periods, and n ÷ m is the time in years.',
      '• **Conventions**: interest is simple unless “compounded” is stated; a year has 12 months and 365 days unless stated; the time must be in the units of the rate.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `Asha and Bilal: ${r(STORY.p)} at 10% a year; Bilal’s interest is compounded annually`,
      head: ['Year', 'Simple interest that year', 'Amount (simple)', 'Compound interest that year', 'Amount (compound)', 'Gap'],
      rows: [1, 2, 3, 4].map((n) => [
        String(n),
        r(1000),
        r(storySimple(n)),
        r(storyCompound(n) - storyCompound(n - 1)),
        r(storyCompound(n)),
        r(storyCompound(n) - storySimple(n)),
      ]),
    },
  },
  {
    type: 'diagram',
    svg: growthDiagram(),
    alt: `Line chart of the amount over 10 years for ${r(STORY.p)} at 10% a year. Simple interest is a straight line rising by ${r(1000)} a year to ${r(storySimple(10))}. Compound interest, compounded annually, is a curve that starts level with it, passes ${r(20000)} between years 7 and 8 and ends near ${r(storyCompound(10))}.`,
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: quarterly compounding and the effective rate',
    steps: [
      {
        title: 'The facts',
        md: `Farida deposits ${r(50000)} for 2 years at 8% a year, interest compounded quarterly. Find the amount at the end, to the nearest rupee, and the effective rate a year to two decimal places.`,
      },
      { title: 'Rate per period and number of periods', md: '8% ÷ 4 = 2% a quarter; 2 years × 4 = 8 quarters.' },
      { title: 'Amount', md: `${r(50000)} × (1.02)^8 = ${r(50000)} × 1.171659 = ${r(58583)} (to the nearest rupee). The interest is ${r(8583)}.` },
      { title: 'Effective rate', md: '(1.02)^4 − 1 = 0.082432, so the effective rate is 8.24% a year.' },
      {
        title: 'Check',
        md: `Compounding the effective rate once a year for 2 years gives the same amount: ${r(50000)} × (1.082432)^2 = ${r(58583)} (to the nearest rupee).`,
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the convention changes the answer**',
      'Two loans that both say “12% a year” can cost different amounts. Compounded monthly, 12% is an effective 12.68% a year; compounded half-yearly it is 12.36%; as simple interest it is 12%.',
      'That is why every question states whether interest is simple or compounded, and how often. In a compound-interest question, “payable half-yearly” means interest is added (compounded) every half-year; with no mention of compounding, treat interest as simple.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q05.card-${String(n).padStart(2, '0')}`,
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
    'Simple interest and the amount',
    'SI = P × r × t ÷ 100, with t in years when r is a yearly rate. Amount = P + SI. The interest is the same every year.',
    `${r(24000)} at 7.5% a year for 4 years: SI = ${r(24000)} × 7.5 × 4 ÷ 100 = ${r(7200)}; amount ${r(31200)}.`,
    'Giving the amount when the question asks for the interest, or the interest when it asks for the amount.',
  ),
  card(
    2,
    'c1',
    'A sum split between two rates',
    'If x is lent at r1% and the rest at r2%, a year’s interest is x × r1% + (total − x) × r2%. Price everything at the lower rate first; the extra interest comes from the part at the higher rate.',
    `${r(100000)} split between 6% and 9%, a year’s interest ${r(7200)}: all at 6% gives ${r(6000)}; the extra ${r(1200)} is 3% of the part at 9%, so ${r(40000)} is at 9% and ${r(60000)} at 6%.`,
    'Giving the part at the other rate, or splitting the sum in the ratio of the rates.',
  ),
  card(
    3,
    'c2',
    'Rate, time or principal at simple interest',
    'r = SI × 100 ÷ (P × t); t = SI × 100 ÷ (P × r); P = SI × 100 ÷ (r × t). If the amount is given, first take off the principal to get the interest, or divide the amount by (1 + r × t ÷ 100) to get the principal.',
    `${r(40000)} grows to ${r(49600)} in 3 years: SI = ${r(9600)}; r = ${r(9600)} × 100 ÷ (${r(40000)} × 3) = 8%.`,
    'Putting the amount into the formula in place of the interest.',
  ),
  card(
    4,
    'c2',
    'Working back under compound interest',
    'P = A ÷ (1 + r/100)^n. For the rate, (1 + r/100)^n = A ÷ P: take the n-th root and subtract 1.',
    `${r(121000)} after 2 years at 10% compounded annually: P = ${r(121000)} ÷ 1.21 = ${r(100000)}.`,
    'Dividing by (1 + n × r/100), the simple-interest factor, or taking r% off the amount each year.',
  ),
  card(
    5,
    'c3',
    'Compound interest formula',
    'A = P × (1 + r/(100m))^(m × t), where m is the number of conversion periods a year: 1, 2, 4 or 12. CI = A − P.',
    `${r(20000)} at 10% a year compounded half-yearly for 2 years: 5% for 4 half-years, ${r(20000)} × 1.05^4 = about ${r(24310)}.`,
    'Not dividing the rate by m, or not multiplying the years by m.',
  ),
  card(
    6,
    'c3',
    'A different rate each year',
    'Multiply the growth factors: A = P × (1 + r1/100) × (1 + r2/100) × … Do not average the rates.',
    `${r(50000)} at 8% for a year and then 10% for a year: ${r(50000)} × 1.08 × 1.10 = ${r(59400)}. Compounding at the average 9% gives ${r(59405)}, which is wrong.`,
    'Compounding at the average rate, or adding the rates as if the interest were simple.',
  ),
  card(
    7,
    'c4',
    'Effective rate',
    'E = (1 + r/(100m))^m − 1. It is the rate which, compounded once a year, gives the same interest. More frequent compounding gives a higher effective rate.',
    `${r(100)} at 12% a year compounded quarterly: 3% added four times gives ${r(112.55, { paise: true })}, so the effective rate is 12.55%.`,
    'Treating the quoted (nominal) rate as the effective rate.',
  ),
  card(
    8,
    'c4',
    'Nominal rate from an effective rate',
    'Work back: rate per period = (1 + E)^(1/m) − 1; nominal rate = m × rate per period.',
    `Effective 10.25% with half-yearly compounding: √1.1025 = 1.05, so 5% a half-year and a nominal 10% a year. On ${r(1000)} both give ${r(102.5, { paise: true })} of interest in a year.`,
    'Taking the effective rate as the nominal rate, or giving the rate per half-year as the answer.',
  ),
  card(
    9,
    'c5',
    'Gap between compound and simple interest',
    'Same sum, same yearly rate, compounded annually: no gap in year 1; P × (r/100)² over 2 years; P × (r/100)² × (3 + r/100) over 3 years.',
    `${r(50000)} at 6%: the 2-year gap is ${r(50000)} × 0.0036 = ${r(180)}; the 3-year gap is ${r(180)} × 3.06 = ${r(550.8, { paise: true })}.`,
    'Using the two-year formula for three years, or tripling the two-year gap.',
  ),
  card(
    10,
    'c6',
    'Reducing-balance depreciation',
    'Value after n years = cost × (1 − r/100)^n. Each year’s fall is on the value at the start of that year, so the fall shrinks.',
    `A ${r(200000)} tractor losing 10% a year on the reducing balance is worth ${r(200000)} × 0.9² = ${r(162000)} after 2 years, not ${r(160000)}.`,
    'Taking r% of the original cost off every year.',
  ),
  card(
    11,
    'c6',
    'Doubling time with logarithms',
    '(1 + r/100)^n = 2, so n = log 2 ÷ log (1 + r/100). Use the log values the question gives and round as it asks. Population growth follows the same rule.',
    `${r(25000)} at 9% compounded annually: n = 0.3010 ÷ 0.0374 = 8.05, so about 8.0 years to reach ${r(50000)}.`,
    'Using the simple-interest doubling time 100 ÷ r, which here would be 11.1 years.',
  ),
  card(
    12,
    'c7',
    'Reading the convention',
    'Interest is simple unless “compounded” is stated. A year has 12 months and 365 days unless stated. Put the time in the units of the rate; for compounding, use the rate per period and the number of periods.',
    `${r(36500)} at 10% a year for 73 days: ${r(36500)} × 10 × 73 ÷ (100 × 365) = ${r(730)}.`,
    'Using months or days as if they were years, or a 360-day year when the question says 365.',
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

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: `Ritu opens a one-year deposit of ${r(25000)}. At the end of the year the passbook shows a balance of ${r(26750)}. What is the ${r(1750)} called?`,
    conventions: ['Nothing is deposited or withdrawn during the year.'],
    hints: ['Which part of the balance did Ritu put in, and which part did the deposit earn?'],
    working: [['Split the balance', `${r(26750)} = ${r(25000)} deposited + ${r(1750)} earned`]],
    explanation: `${r(25000)} is the principal, ${r(26750)} is the amount, and the ${r(1750)} earned on the principal is the interest.`,
    options: ['Principal', 'Interest', 'Amount', 'Rate of interest'],
    answer: 'b',
    errors: {
      a: { mistake: 'Called the earnings the principal.', why: `The principal is the ${r(25000)} Ritu put in.` },
      c: { mistake: 'Called the interest the amount.', why: `The amount is the whole balance of ${r(26750)}: principal plus interest.`, key: true },
      d: { mistake: 'Called a sum of money a rate.', why: `A rate is a percentage; here it is ${r(1750)} ÷ ${r(25000)} = 7% a year.` },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c7',
    difficulty: 'easy',
    text: `Kavya deposits ${r(40000)} for 2 years at 9% a year, interest compounded quarterly. Which rate per period and number of periods give the amount?`,
    conventions: ['Interest is compounded quarterly.'],
    hints: ['A year has four quarters.'],
    working: [
      ['Rate per quarter', '9% ÷ 4 = 2.25%'],
      ['Number of quarters', '2 years × 4 = 8'],
    ],
    explanation: 'Quarterly compounding means 2.25% is added at the end of each of the 8 quarters.',
    options: ['2.25% for 8 quarters', '9% for 8 quarters', '2.25% for 2 quarters', '4.5% for 4 half-years'],
    answer: 'a',
    errors: {
      b: { mistake: 'Did not divide the yearly rate by 4.', why: 'Each quarter earns a quarter of the yearly rate.', key: true },
      c: { mistake: 'Did not multiply the years by 4.', why: 'There are 4 quarters in each of the 2 years.' },
      d: { mistake: 'Treated the interest as compounded half-yearly.', why: 'The question says quarterly.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c5',
    difficulty: 'easy',
    text: `Sameer puts ${r(18000)} in a one-year deposit at 7% a year, interest compounded annually. Leela puts ${r(18000)} in a one-year deposit at 7% a year simple interest. By how much does Sameer’s interest for the year exceed Leela’s?`,
    conventions: ['Sameer’s interest is compounded annually; Leela’s is simple interest.'],
    hints: ['With yearly compounding, when is interest first added to Sameer’s balance?'],
    working: [
      ['Leela', `${r(18000)} × 7% = ${r(1260)}`],
      ['Sameer', `Interest is first added at the end of the year, so the year’s interest is also ${r(1260)}.`],
    ],
    explanation: `In the first year, interest compounded annually equals simple interest: both earn ${r(1260)}, so the excess is ${r(0)}.`,
    options: [r(88.2, { paise: true }), r(1260, { paise: true }), r(0, { paise: true }), r(22.05, { paise: true })],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the two-year gap formula P × (r/100)².', why: 'That gap is interest on the first year’s interest, which is earned only in the second year.', key: true },
      b: { mistake: 'Gave Sameer’s whole interest instead of the excess over Leela’s.', why: `Both earn ${r(1260)}; the question asks for the difference.` },
      d: { mistake: 'Used the half-yearly first-year gap P × (r/200)².', why: 'Sameer’s interest is compounded annually, not half-yearly.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c6',
    difficulty: 'easy',
    text: `Patil Printing Press buys a printing machine for ${r(500000)}. Its value falls by 10% a year on the reducing balance. What is it worth after 2 years?`,
    conventions: ['Each year’s fall is 10% of the value at the start of that year.'],
    hints: ['Multiply by 0.9 once for each year.'],
    working: [
      ['Year 1', `${r(500000)} × 0.9 = ${r(450000)}`],
      ['Year 2', `${r(450000)} × 0.9 = ${r(405000)}`],
    ],
    explanation: `On the reducing balance the second year’s fall is on ${r(450000)}, so the value is ${r(405000)}.`,
    options: [r(400000), r(605000), r(95000), r(405000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Took 10% of the cost off every year.', why: 'The second year’s fall is on the reduced value, not on the cost.', key: true },
      b: { mistake: 'Grew the value instead of reducing it.', why: 'Depreciation lowers the value: multiply by (1 − 10/100).' },
      c: { mistake: 'Gave the total fall in value.', why: 'The question asks for the value that remains.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'For a one-year deposit, Option A pays 8% a year compounded quarterly and Option B pays 8.2% a year compounded annually. Which earns more, and why?',
    conventions: ['Give rates correct to two decimal places.'],
    hints: ['Compare effective rates, not quoted rates.', 'Option A: 2% added four times.'],
    working: [
      ['Option A', '(1.02)^4 − 1 = 0.0824, an effective 8.24% a year'],
      ['Option B', 'Compounded once a year, so the effective rate is 8.20%'],
    ],
    explanation: 'Quarterly compounding lifts Option A to an effective 8.24%, above Option B’s 8.20%.',
    options: [
      'Both earn the same, because a year is too short for compounding to matter',
      'Option A, with an effective rate of 8.24%',
      'Option B, because 8.2% is higher than 8%',
      'Option B, because Option A’s effective rate is only 8.16%',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Assumed compounding makes no difference within a year.', why: 'Interest added each quarter earns interest in the later quarters of the same year.' },
      c: { mistake: 'Compared the quoted rates instead of the effective rates.', why: 'Option A compounds four times a year, which lifts its effective rate above 8.2%.', key: true },
      d: { mistake: 'Compounded Option A half-yearly instead of quarterly.', why: '4% added twice gives 8.16%; Option A compounds quarterly, at 2% four times, which gives 8.24%.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c2',
    difficulty: 'medium',
    text: `Joseph puts the same sum into two deposits paying 8% a year simple interest. One is closed after 2 years and the other after 5 years. The longer deposit earns ${r(4800)} more interest. What sum went into each deposit?`,
    conventions: ['Interest is simple interest, worked out on the original principal only.'],
    hints: ['The extra interest is for the 3 extra years.', 'P = interest × 100 ÷ (rate × time).'],
    working: [
      ['Extra time', '5 − 2 = 3 years'],
      ['Sum', `${r(4800)} × 100 ÷ (8 × 3) = ${r(20000)}`],
    ],
    explanation: `${r(4800)} is 3 years’ interest at 8%, so the sum is ${r(20000)}.`,
    options: [r(20000), r(12000), r(30000), r(60000)],
    answer: 'a',
    errors: {
      b: { mistake: 'Divided by the 5 years of the longer deposit.', why: `${r(4800)} is the interest for the 3 extra years only.`, key: true },
      c: { mistake: 'Divided by the 2 years of the shorter deposit.', why: 'The difference in interest comes from the difference in time, 3 years.' },
      d: { mistake: 'Did not divide by the time.', why: 'The interest covers 3 years, not one.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c3',
    difficulty: 'medium',
    text: `Harish deposits ${r(80000)} for one and a half years at 10% a year, interest compounded half-yearly. How much interest is earned?`,
    conventions: ['Interest is compounded half-yearly.'],
    hints: ['Rate per half-year = 5%; one and a half years = 3 half-years.'],
    working: [
      ['Amount', `${r(80000)} × 1.05³ = ${r(92610)}`],
      ['Interest', `${r(92610)} − ${r(80000)} = ${r(12610)}`],
    ],
    explanation: `5% added three times turns ${r(80000)} into ${r(92610)}: interest ${r(12610)}.`,
    options: [r(92610), r(12000), r(12610), r(26480)],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave the amount instead of the interest.', why: 'The question asks for the interest only.' },
      b: { mistake: 'Used simple interest.', why: 'The interest is compounded every half-year.' },
      d: { mistake: 'Did not halve the yearly rate.', why: 'Each half-year earns 10% ÷ 2 = 5%, not 10%.', key: true },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c5',
    difficulty: 'complex',
    text: `A private lender charges 20% a year. On a certain loan for 3 years, interest compounded annually would be ${r(3200)} more than simple interest. What is the loan?`,
    conventions: ['The simple interest uses the same yearly rate.', 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['For 3 years the gap is P × (r/100)² × (3 + r/100).'],
    working: [
      ['Gap factor', '(0.2)² × (3 + 0.2) = 0.04 × 3.2 = 0.128'],
      ['Loan', `${r(3200)} ÷ 0.128 = ${r(25000)}`],
    ],
    explanation: `A loan of ${r(25000)} gives a three-year gap of ${r(25000)} × 0.128 = ${r(3200)}.`,
    options: [r(80000), r(3478), r(26667), r(25000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Used the two-year gap formula.', why: 'For 3 years the gap is P × (r/100)² × (3 + r/100).', key: true },
      b: { mistake: 'Used (3 + r) instead of (3 + r/100) in the bracket.', why: 'The bracket is 3 + 20/100 = 3.2, not 3 + 20 = 23.' },
      c: { mistake: 'Divided by three times the two-year factor.', why: 'Interest on interest grows faster than in proportion to the years; the factor is (3 + r/100), not 3.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'The population of Hosapete is 1,25,000. It is expected to grow by 4% in the coming year and then, as a factory closes, to fall by 2% in the year after. What will it be at the end of the two years?',
    conventions: ['Each year’s change is on the population at the start of that year.'],
    hints: ['Multiply by 1.04 for the first year and by 0.98 for the second.'],
    working: [
      ['Year 1', '1,25,000 × 1.04 = 1,30,000'],
      ['Year 2', '1,30,000 × 0.98 = 1,27,400'],
    ],
    explanation: 'The fall of 2% is on the larger population of 1,30,000, so the result is 1,27,400.',
    options: ['1,30,050', '1,27,400', '1,27,500', '1,32,600'],
    answer: 'b',
    errors: {
      a: { mistake: 'Applied a net 2% growth in each year.', why: 'The rates differ by year: +4% then −2%.' },
      c: { mistake: 'Added the two rates: +4% − 2% = 2% for the two years.', why: 'The second year’s fall is on the population after the first year’s growth, so multiply the factors.', key: true },
      d: { mistake: 'Treated the fall as a rise.', why: 'The second year’s change is a fall of 2%: multiply by 0.98.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'Pooja’s savings earn 8% a year simple interest. In how many years will they become three times as large?',
    conventions: ['Interest is simple interest, worked out on the original principal only.', 'Times are given to one decimal place.'],
    hints: ['To become three times as large, the interest must be twice the principal.'],
    working: [
      ['Interest needed', '3P − P = 2P'],
      ['Time', '2P × 100 ÷ (P × 8) = 25 years'],
    ],
    explanation: 'The interest needed is twice the principal, which takes 200 ÷ 8 = 25 years at 8% simple interest.',
    options: ['37.5 years', '12.5 years', '25.0 years', '14.3 years'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the final amount as the interest.', why: 'The final amount is 3P, but the interest is only 2P.', key: true },
      b: { mistake: 'Worked out the time to double.', why: 'Doubling needs interest equal to P; tripling needs 2P.' },
      d: { mistake: 'Used compound interest.', why: 'The savings earn simple interest.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: two savers, one rate'),
  cardsLevel(T, 2, 'Cards: formulas and conventions'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q05.definition-mcq', 'Q05.rule-identify-formula', 'Q05.si-vs-ci-first-year-equal'],
    handwrittenIds: hwIds(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Simple interest puzzles', 10, 0.7, {
    templateIds: ['Q05.si-two-sums-two-rates', 'Q05.si-sum-from-two-periods', 'Q05.si-ratio-of-interests'],
    handwrittenIds: hwIds(6, 10),
  }),
  questionLevel(T, 7, 'medium', 'Compound interest at work', 10, 0.7, {
    templateIds: [
      'Q05.ci-rate-from-amounts',
      'Q05.ci-time-from-doubling-log',
      'Q05.ci-principal-from-amount',
      'Q05.ci-quarterly-amount',
      'Q05.ci-halfyearly-interest',
      'Q05.effective-compare-two-offers',
      'Q05.nominal-from-effective',
      'Q05.ci-minus-si-2y',
      'Q05.ci-minus-si-3y',
      'Q05.population-growth',
      'Q05.depreciation-find-rate',
      'Q05.amount-two-successive-rates',
    ],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(8, 9),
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
  { term: 'Principal', definition: 'The sum first lent, borrowed or deposited, on which interest is worked out.' },
  { term: 'Amount', definition: 'The principal together with the interest added to it by the end of the period.' },
  { term: 'Simple interest', definition: 'Interest worked out on the original principal only, so it is the same every year.' },
  { term: 'Compound interest', definition: 'Interest that is added to the balance at the end of each period, so later interest is earned on earlier interest too.' },
  { term: 'Conversion period', definition: 'The interval at the end of which interest is added to the balance: a year, a half-year, a quarter or a month.' },
  { term: 'Nominal rate', definition: 'The yearly rate as quoted, before allowing for how often interest is compounded.' },
  { term: 'Effective rate', definition: 'The yearly rate which, compounded once a year, gives the same interest as the quoted rate with its own compounding.' },
  { term: 'Per annum', definition: 'For each year; a rate “per annum” is a yearly rate.' },
  { term: 'Reducing balance', definition: 'A way of writing down value in which each year’s fall is a fixed percentage of the value at the start of that year.' },
  { term: 'Doubling time', definition: 'The time a sum takes to grow to twice its size at a given rate.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U4',
    unitTitle: 'Mathematics of Finance',
    title: 'Simple and compound interest',
    summary:
      'How money grows at simple and compound interest: the interest formulas, finding the rate, time or principal, compounding more than once a year, effective rates, the gap between the two kinds of interest, and growth, doubling and reducing-balance depreciation.',
    order: 5,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
