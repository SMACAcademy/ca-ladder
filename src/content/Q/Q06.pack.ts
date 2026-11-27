/**
 * Q06 Annuities, present and future value, sinking funds, perpetuity, NPV: the topic pack (concepts,
 * lesson, cards, hand-written questions, ladder and glossary). Paper 3 conventions: an annuity is
 * ordinary (payments at the end of each period) unless "annuity due" or "beginning of each period"
 * is stated, the compounding is stated, and present and future value factors are shown to four
 * decimals.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q06';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Annuity words and timing',
    oneLiner: 'An annuity is equal payments at equal intervals: ordinary when paid at the end of each period, due when paid at the start; a perpetuity never stops.',
    links: ['c2', 'c3', 'c4'],
  },
  {
    id: 'c2',
    title: 'Future value of an annuity',
    oneLiner: 'A × [(1 + i)^n − 1] ÷ i adds every payment and the interest it earns up to the last payment.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c3',
    title: 'Present value of an annuity',
    oneLiner: 'A × [1 − (1 + i)^−n] ÷ i is what the payments are worth today; a loan equals the present value of its instalments.',
    links: ['c1', 'c6', 'c8'],
  },
  {
    id: 'c4',
    title: 'Annuity due',
    oneLiner: 'Payments at the start of each period come one period earlier, so both values are the ordinary values × (1 + i).',
    links: ['c2', 'c3'],
  },
  {
    id: 'c5',
    title: 'Sinking funds',
    oneLiner: 'The equal deposit that grows to a known sum: sum needed × i ÷ [(1 + i)^n − 1].',
    links: ['c2', 'c6'],
  },
  {
    id: 'c6',
    title: 'Present value of a single sum',
    oneLiner: 'A sum due in n periods is worth sum ÷ (1 + i)^n today; 1 ÷ (1 + i)^n is the discount factor.',
    links: ['c3', 'c8'],
  },
  {
    id: 'c7',
    title: 'Perpetuities, level and growing',
    oneLiner: 'Payments for ever, the first a period away, are worth A ÷ i today, or A1 ÷ (i − g) when they grow at g.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c8',
    title: 'Net present value and the decision',
    oneLiner: 'NPV is the present value of the inflows less the outlay: accept when it is positive, and prefer the higher NPV.',
    links: ['c3', 'c6'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: ₹ 92,000 now, or ₹ 36,300 at the end of each of 3 years, at 10% a year. */
const STORY = { lump: 92000, pay: 36300, rate: 10 };
const storyValues = [1, 2, 3].map((n) => Math.round(STORY.pay / 1.1 ** n));
const storyTotal = storyValues.reduce((s, v) => s + v, 0);

/** Two timelines: payments at the end of each year (ordinary) and at the start (due). */
function timelineDiagram(): string {
  const x = (t: number) => 34 + 56 * t;
  const row = (y: number, label: string, times: number[]) => [
    `<text x="${x(0)}" y="${y - 18}">${label}</text>`,
    `<line x1="${x(0)}" y1="${y}" x2="${x(5)}" y2="${y}" stroke="currentColor" stroke-width="1.5"/>`,
    ...[0, 1, 2, 3, 4, 5].map((t) => `<line x1="${x(t)}" y1="${y - 4}" x2="${x(t)}" y2="${y + 4}" stroke="currentColor" stroke-width="1"/>`),
    ...[0, 1, 2, 3, 4, 5].map((t) => `<text x="${x(t)}" y="${y + 20}" text-anchor="middle">${t}</text>`),
    ...times.map((t) => `<circle cx="${x(t)}" cy="${y - 8}" r="5"/>`),
  ];
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200">',
    '<g fill="currentColor" font-size="13">',
    ...row(60, 'Ordinary annuity: paid at the end of each year', [1, 2, 3, 4, 5]),
    ...row(140, 'Annuity due: paid at the start of each year', [0, 1, 2, 3, 4]),
    `<text x="${x(5)}" y="194" text-anchor="end">Years from today</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q06:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Meera’s cousin Arif is offered ${r(20000)} at the end of each year for 3 years. At 10% a year, what is that worth today? Take (1.1)^-3 = 0.7513.` },
    conventions: [
      'Each payment is made at the end of its period (an ordinary annuity).',
      'Interest is compounded annually.',
      'Use the value given in the question, which is rounded to four decimal places.',
    ],
    hints: ['Present value = A × [1 − (1 + i)^−n] ÷ i.'],
    working: [
      { title: 'Annuity factor', text: '(1 − 0.7513) ÷ 0.1 = 2.487' },
      { title: 'Present value', text: `${r(20000)} × 2.487 = ${r(49740)}` },
    ],
    explanation: `Discounting the three payments of ${r(20000)} at 10% gives ${r(49740)} today, well below the ${r(60000)} they add up to.`,
    options: [
      { id: 'a', text: r(54714) },
      { id: 'b', text: r(49740) },
      { id: 'c', text: r(60000) },
      { id: 'd', text: r(45078) },
    ],
    answer: 'b',
    errors: [
      {
        value: 'a',
        mistake: 'Treated the payments as made at the start of each year.',
        why: 'The first payment is a year away, so every payment is discounted at least one year.',
        key: true,
      },
      { value: 'c', mistake: 'Added the payments without discounting them.', why: 'A rupee received later is worth less today.' },
      { value: 'd', mistake: 'Discounted every payment for the full 3 years.', why: 'The payment at the end of year 1 is discounted for one year only.' },
    ],
  },
  {
    id: 'lesson:Q06:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `A college trust wants to award a scholarship of ${r(12000)} every year for ever, the first award one year from now. Money earns 8% a year. How much must the trust invest today?` },
    conventions: ['Interest is compounded annually.', 'The first payment is made one year from now, and the payments go on for ever.', 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['The interest on the sum invested must pay each award without touching the sum.'],
    working: [{ title: 'Present value', text: `${r(12000)} ÷ 0.08 = ${r(150000)}` }],
    explanation: `${r(150000)} at 8% earns ${r(12000)} a year, which pays the award for ever, so that is the sum needed.`,
    options: [
      { id: 'a', text: r(138000) },
      { id: 'b', text: r(138889) },
      { id: 'c', text: r(162000) },
      { id: 'd', text: r(150000) },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Took the first award off the value.', why: 'Payment ÷ i already values every award from the end of the first year.' },
      { value: 'b', mistake: 'Discounted the perpetuity value one more year.', why: 'Payment ÷ i is already the value today when the first payment is a year away.' },
      { value: 'c', mistake: 'Counted an award today as well.', why: 'The first award is one year from now, so nothing is added to payment ÷ i.', key: true },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A prize, two ways**',
      `Meera wins a quiz prize and is offered a choice: ${r(STORY.lump)} in cash today, or ${r(STORY.pay)} at the end of each of the next three years. Three payments of ${r(STORY.pay)} come to ${r(STORY.pay * 3)}, so the second choice looks bigger.`,
      '',
      'But money in hand today can be put in a deposit and earn interest. Meera’s bank pays 10% a year. To have the first instalment in a year, Meera would need to deposit less than the instalment today; for the third instalment, much less again.',
      '',
      `Working out what each instalment is worth today, and adding, shows the three instalments are worth ${r(storyTotal)} now. The cash prize of ${r(STORY.lump)} is worth more, so Meera takes the cash.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a rupee later is worth less**',
      `A rupee today can be invested and grow. At 10% a year, ${r(100)} today becomes ${r(110)} in a year, so ${r(110)} due in a year is worth only ${r(100)} today. Bringing a later sum back to today divides by (1 + i) once for every period; this is discounting.`,
      'Every question in this topic either grows payments forward to a later date (future value) or discounts them back to today (present value).',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules** (i is the rate for one period as a decimal; n is the number of payments)',
      '• **Annuity**: equal payments at equal intervals. **Ordinary** (the default): each payment at the end of its period. **Annuity due**: each payment at the start.',
      '• **Future value**, ordinary: A × [(1 + i)^n − 1] ÷ i. **Present value**, ordinary: A × [1 − (1 + i)^−n] ÷ i.',
      '• **Annuity due**: multiply either ordinary value by (1 + i), because every payment is one period earlier.',
      '• **Sinking fund**: the equal end-of-year deposit that builds a sum S is S × i ÷ [(1 + i)^n − 1]. **Loan instalment**: a loan L repaid in n equal end-of-year instalments needs L × i ÷ [1 − (1 + i)^−n].',
      '• **Single sum**: present value = S ÷ (1 + i)^n; 1 ÷ (1 + i)^n is the discount factor.',
      '• **Perpetuity**, first payment one period away: A ÷ i. **Growing perpetuity**: A1 ÷ (i − g), where A1 is the next payment and g the growth rate.',
      '• **Net present value**: present value of the inflows − outlay. Accept a project when the NPV is positive.',
      '• Payments more often than yearly: use the rate per period and the number of periods. Factors in working are shown to four decimals.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `Meera’s instalments discounted at 10% a year`,
      head: ['Year', 'Instalment', 'Divide by', 'Worth today'],
      rows: [
        ...[1, 2, 3].map((n) => [String(n), r(STORY.pay), String(Math.round(1.1 ** n * 1000) / 1000), r(storyValues[n - 1] ?? 0)]),
        ['Total', r(STORY.pay * 3), '—', r(storyTotal)],
      ],
    },
  },
  {
    type: 'diagram',
    svg: timelineDiagram(),
    alt: 'Two timelines marked 0 to 5 years from today. On the ordinary-annuity line a payment falls at years 1, 2, 3, 4 and 5. On the annuity-due line a payment falls at years 0, 1, 2, 3 and 4, one year earlier each time.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: net present value',
    steps: [
      {
        title: 'The facts',
        md: `Kaveri Traders can spend ${r(210000)} now on a cold-storage unit that brings in ${r(80000)}, ${r(90000)} and ${r(70000)} at the end of years 1, 2 and 3. The cost of capital is 10% a year; the discount factors are 0.9091, 0.8264 and 0.7513.`,
      },
      { title: 'Discount each inflow', md: `${r(80000)} × 0.9091 = ${r(72728)}; ${r(90000)} × 0.8264 = ${r(74376)}; ${r(70000)} × 0.7513 = ${r(52591)}.` },
      { title: 'Present value of the inflows', md: `${r(72728)} + ${r(74376)} + ${r(52591)} = ${r(199695)}.` },
      { title: 'NPV', md: `${r(199695)} − ${r(210000)} = −${r(10305)}.` },
      {
        title: 'Decision',
        md: `The NPV is negative, so the project is rejected, even though the inflows add up to ${r(240000)}, more than the outlay.`,
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why an annuity due is worth (1 + i) times more**',
      'Move every payment of an ordinary annuity one period earlier and you have an annuity due. Each payment then earns one more period of interest, so the future value is multiplied by (1 + i); and each payment is discounted one period less, so the present value is multiplied by (1 + i) too.',
      'The number of payments does not change. Adding an extra payment instead of an extra period of growth is the commonest slip.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q06.card-${String(n).padStart(2, '0')}`,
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
    'Ordinary annuity or annuity due?',
    'Payments at the end of each period make an ordinary annuity (the default). Payments at the start, in advance or “on the first of the month” make an annuity due.',
    `A salary of ${r(30000)} paid on the last day of each month is an ordinary annuity; rent of ${r(30000)} paid on the first day of each month is an annuity due.`,
    'Treating rent or premiums paid in advance as an ordinary annuity.',
  ),
  card(
    2,
    'c1',
    'Present value or future value?',
    'Asked what payments will amount to at the end, or what a fund will hold: future value. Asked what they are worth today, how much was borrowed, or what lump sum is equal: present value.',
    `${r(5000)} saved at the end of each year for 10 years: “what will it amount to?” needs the future value; “what single sum today is worth the same?” needs the present value.`,
    'Using the future-value formula when the question asks for a value today.',
  ),
  card(
    3,
    'c2',
    'Future value of an ordinary annuity',
    'FV = A × [(1 + i)^n − 1] ÷ i. The last payment earns no interest; the first earns interest for n − 1 periods.',
    `${r(10000)} at the end of each year for 3 years at 10%: ${r(10000)} × (1.331 − 1) ÷ 0.1 = ${r(33100)}, which is ${r(12100)} + ${r(11000)} + ${r(10000)}.`,
    'Giving every payment interest for the whole term.',
  ),
  card(
    4,
    'c2',
    'Payments more often than yearly',
    'Use the rate per period (yearly rate ÷ m) and the number of payments (years × m) in the same formulas.',
    `${r(5000)} at the end of each half-year for 2 years at 8% compounded half-yearly: 4% for 4 periods, ${r(5000)} × (1.04^4 − 1) ÷ 0.04 = ${r(21232)}.`,
    'Using the yearly rate with half-yearly payments, or counting years instead of payments.',
  ),
  card(
    5,
    'c3',
    'Present value of an ordinary annuity',
    'PV = A × [1 − (1 + i)^−n] ÷ i. Each payment is discounted from the end of its own period back to today.',
    `${r(10000)} at the end of each year for 3 years at 10%: the factor [1 − (1.1)^−3] ÷ 0.1 is 2.4869, so ${r(10000)} × 2.4869 = ${r(24869)}.`,
    'Adding the payments without discounting, or discounting all of them for n years.',
  ),
  card(
    6,
    'c3',
    'Loan instalment',
    'A loan is the present value of its instalments, so the end-of-year instalment is L × i ÷ [1 − (1 + i)^−n].',
    `${r(100000)} repaid in 3 equal yearly instalments at 10%: ${r(100000)} ÷ 2.4869 = about ${r(40211)} a year.`,
    'Dividing the loan by the number of instalments, which leaves out the interest.',
  ),
  card(
    7,
    'c3',
    'Deferred annuity',
    'Value the payments as an ordinary annuity: that value sits one period before the first payment. Then discount it back to today.',
    `${r(10000)} a year for 3 years, first at the end of year 3, at 10%: ${r(24869)} at the end of year 2, ÷ 1.21 = about ${r(20553)} today.`,
    'Discounting for as many years as the date of the first payment, one year too many.',
  ),
  card(
    8,
    'c4',
    'Annuity due',
    'Every payment is one period earlier, so FV(due) = FV(ordinary) × (1 + i) and PV(due) = PV(ordinary) × (1 + i).',
    `${r(10000)} at the start of each year for 3 years at 10%: future value ${r(33100)} × 1.1 = ${r(36410)}; present value ${r(24869)} × 1.1 = about ${r(27356)}.`,
    'Adding one extra payment instead of one extra period of growth.',
  ),
  card(
    9,
    'c5',
    'Sinking fund deposit',
    'The deposits are an ordinary annuity whose future value is the sum needed: deposit = S × i ÷ [(1 + i)^n − 1]. Take any scrap value off the sum first.',
    `${r(331000)} needed in 3 years at 10%: ${r(331000)} × 0.1 ÷ (1.331 − 1) = ${r(100000)} a year.`,
    'Dividing the sum by the number of years, ignoring the interest the fund earns.',
  ),
  card(
    10,
    'c6',
    'Present value of a single sum',
    'PV = S ÷ (1 + i)^n. The discount factor 1 ÷ (1 + i)^n is the present value of ₹ 1.',
    `${r(121000)} due in 2 years at 10%: ${r(121000)} ÷ 1.21 = ${r(100000)}; the discount factor is 1 ÷ 1.21 = 0.8264.`,
    'Discounting at simple interest, ÷ (1 + n × i), or taking i off each year, × (1 − i)^n.',
  ),
  card(
    11,
    'c7',
    'Perpetuity',
    'Payments for ever, the first one period away: PV = A ÷ i. If the first payment is today, add it: A ÷ i + A.',
    `${r(6000)} a year for ever at 8%: ${r(6000)} ÷ 0.08 = ${r(75000)}; with the first payment today, ${r(81000)}.`,
    'Adding a payment today when the first payment is a year away.',
  ),
  card(
    12,
    'c7',
    'Growing perpetuity',
    'Payments that grow at g% a year for ever, the next one A1 a year away: PV = A1 ÷ (i − g). Rearranged, the rate of return is A1 ÷ price + g.',
    `Next payment ${r(6000)}, growing 3% a year, at 8%: ${r(6000)} ÷ 0.05 = ${r(120000)}.`,
    'Using the payment just made instead of the next one, or adding g to i.',
  ),
  card(
    13,
    'c8',
    'Net present value',
    'NPV = present value of the inflows − outlay, using the cost of capital. Accept when NPV is positive; between two projects, choose the higher NPV.',
    `Outlay ${r(100000)}; inflows ${r(60000)} at the end of years 1 and 2; at 10%: ${r(60000)} × (0.9091 + 0.8264) = ${r(104130)}, so NPV = ${r(4130)}: accept.`,
    'Comparing the plain total of the inflows with the outlay.',
  ),
  card(
    14,
    'c8',
    'Equal inflows and a sale value',
    'Equal yearly inflows are an annuity: inflow × annuity factor. A sale or scrap value at the end is a single sum: value × that year’s discount factor.',
    `${r(30000)} a year for 3 years and ${r(10000)} on sale at the end, at 10%: ${r(30000)} × 2.4869 + ${r(10000)} × 0.7513 = ${r(82120)}; with an outlay of ${r(75000)}, NPV = ${r(7120)}.`,
    'Leaving the sale value undiscounted, or leaving it out.',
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

const ORD = 'Each payment is made at the end of its period (an ordinary annuity).';
const DUE = 'Each payment is made at the beginning of its period (an annuity due).';
const YEARLY = 'Interest is compounded annually.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which of these is an annuity due?',
    conventions: [],
    hints: ['An annuity due is paid at the start of each period.'],
    working: [['Timing', 'Rent paid on the first day of each month is paid at the start of each period.']],
    explanation: 'Rent paid in advance on the first of each month is a series of equal payments at the start of each period: an annuity due.',
    options: [
      `Shop rent of ${r(15000)} paid on the first day of every month`,
      `A loan instalment of ${r(15000)} paid on the last day of every month`,
      `A single maturity payment of ${r(150000)} after 5 years`,
      `A pension of ${r(15000)} paid at the end of every year`,
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Took a month-end instalment as an annuity due.', why: 'Payments at the end of each period make an ordinary annuity.', key: true },
      c: { mistake: 'Took a single payment as an annuity.', why: 'An annuity is a series of equal payments, not one sum.' },
      d: { mistake: 'Took a year-end pension as an annuity due.', why: 'A pension paid at the end of each year is an ordinary annuity.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: `Pooja deposits ${r(20000)} at the end of each year for 2 years at 10% a year. How much is in the account just after the second deposit?`,
    conventions: [ORD, YEARLY],
    hints: ['The first deposit earns one year’s interest; the second earns none yet.'],
    working: [
      ['First deposit', `${r(20000)} × 1.1 = ${r(22000)}`],
      ['Balance', `${r(22000)} + ${r(20000)} = ${r(42000)}`],
    ],
    explanation: `The first deposit has grown to ${r(22000)} when the second ${r(20000)} is paid in, so the balance is ${r(42000)}.`,
    options: [r(46200), r(42000), r(40000), r(44000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Treated the deposits as made at the start of each year.', why: 'The deposits are made at the end of each year, so the second earns nothing yet.', key: true },
      c: { mistake: 'Added the deposits and left out the interest.', why: 'The first deposit earns a year’s interest.' },
      d: { mistake: 'Gave both deposits a year’s interest.', why: 'The second deposit is made at the end of year 2 and has earned nothing yet.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c6',
    difficulty: 'easy',
    text: `Imran will receive ${r(50000)} at the end of 2 years. At 10% a year, compounded annually, what is it worth today?`,
    conventions: [YEARLY, 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['Divide by (1.1)² = 1.21.'],
    working: [['Present value', `${r(50000)} ÷ 1.21 = ${r(41322)} (to the nearest rupee)`]],
    explanation: `${r(41322)} invested today at 10% compounded annually grows to ${r(50000)} in 2 years.`,
    options: [r(41667), r(40000), r(41322), r(60500)],
    answer: 'c',
    errors: {
      a: { mistake: 'Discounted at simple interest, dividing by 1.2.', why: 'The rate is compounded, so divide by (1.1)² = 1.21.', key: true },
      b: { mistake: 'Took 2 years’ interest on the sum off the sum.', why: 'Interest is earned on the present value, not on the sum due.' },
      d: { mistake: 'Grew the sum instead of discounting it.', why: 'A sum due later is worth less today.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c7',
    difficulty: 'easy',
    text: `A temple trust will receive ground rent of ${r(9000)} a year for ever, the first payment one year from now. At 6% a year, what is the rent worth today?`,
    conventions: [YEARLY, 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['Present value of a perpetuity = payment ÷ i.'],
    working: [['Present value', `${r(9000)} ÷ 0.06 = ${r(150000)}`]],
    explanation: `${r(150000)} at 6% earns exactly ${r(9000)} a year for ever.`,
    options: [r(159000), r(141509), r(141000), r(150000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Counted a payment today as well.', why: 'The first payment is a year away, so the value is payment ÷ i with nothing added.', key: true },
      b: { mistake: 'Discounted the perpetuity value one more year.', why: 'Payment ÷ i is already the value today.' },
      c: { mistake: 'Took the first payment off the value.', why: 'Payment ÷ i already values every payment from the end of the first year, so nothing is taken off.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: `Sahil leases a godown for 3 years at ${r(30000)} a year, paid at the beginning of each year. At 10% a year, what is the lease worth today?`,
    conventions: [DUE, YEARLY, 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['The first payment is today and is not discounted.', 'The other two are discounted for 1 and 2 years.'],
    working: [
      ['Payments', `${r(30000)} + ${r(30000)} ÷ 1.1 + ${r(30000)} ÷ 1.21`],
      ['Present value', `${r(30000)} + ${r(27273)} + ${r(24793)} = ${r(82066)} (to the nearest rupee)`],
    ],
    explanation: `Paid in advance, the three payments are worth ${r(82066)} today; that is the ordinary value × 1.1.`,
    options: [r(90000), r(82066), r(74606), r(104606)],
    answer: 'b',
    errors: {
      a: { mistake: 'Added the payments without discounting them.', why: 'The later payments are worth less today.' },
      c: { mistake: 'Treated the payments as made at the end of each year.', why: 'The rent is paid at the start of each year, so the first payment is not discounted.', key: true },
      d: { mistake: 'Counted four payments: one today and three more.', why: 'There are three payments; the first of them is today.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `Noor Textiles needs ${r(420000)} at the end of 2 years to replace a loom. It will make equal deposits at the end of each year in a fund earning 10% a year. What is each deposit?`,
    conventions: [ORD, YEARLY, 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['After 2 years the first deposit is worth 1.1 times itself and the second is just paid in.'],
    working: [
      ['Future value of ₹ 1 a year', '1.1 + 1 = 2.1'],
      ['Deposit', `${r(420000)} ÷ 2.1 = ${r(200000)}`],
    ],
    explanation: `Deposits of ${r(200000)} grow to ${r(220000)} + ${r(200000)} = ${r(420000)}.`,
    options: [r(210000), r(181818), r(200000), r(242000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Divided the sum needed by the number of years, ignoring interest.', why: 'The first deposit earns interest, so each deposit can be smaller.', key: true },
      b: { mistake: 'Treated the deposits as made at the start of each year.', why: 'The deposits are made at the end of each year.' },
      d: { mistake: 'Used the present-value factor, as for a loan.', why: 'The sum is needed at the end, so the future-value factor is used.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c3',
    difficulty: 'medium',
    text: `Divya repaid a loan by two instalments of ${r(121000)}, at the end of the first and second years. The lender charged 10% a year, compounded annually. How much was borrowed?`,
    conventions: [ORD, YEARLY],
    hints: ['The loan is the present value of the instalments.'],
    working: [
      ['First instalment', `${r(121000)} ÷ 1.1 = ${r(110000)}`],
      ['Second instalment', `${r(121000)} ÷ 1.21 = ${r(100000)}`],
      ['Loan', `${r(110000)} + ${r(100000)} = ${r(210000)}`],
    ],
    explanation: `The instalments are worth ${r(110000)} and ${r(100000)} on the day of the loan, so ${r(210000)} was borrowed.`,
    options: [r(231000), r(200000), r(242000), r(210000)],
    answer: 'd',
    errors: {
      a: { mistake: 'Treated the instalments as paid at the start of each year.', why: 'The instalments fall at the end of each year.' },
      b: { mistake: 'Discounted both instalments for 2 years.', why: 'The first instalment is paid after one year.' },
      c: { mistake: 'Added the instalments without discounting them.', why: 'Each instalment includes interest, so the loan is their present value.', key: true },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: `A project needs ${r(190000)} now and returns ${r(110000)} at the end of year 1 and ${r(121000)} at the end of year 2. At 10% a year, what is the NPV, and should the project be accepted?`,
    conventions: ['The outlay is paid now; every other cash flow arises at the end of its year.', 'A project is accepted when its net present value is positive and rejected when it is negative.'],
    hints: ['Discount each inflow: ÷ 1.1 and ÷ 1.21.', 'Take off the outlay.'],
    working: [
      ['Present value of the inflows', `${r(110000)} ÷ 1.1 + ${r(121000)} ÷ 1.21 = ${r(100000)} + ${r(100000)} = ${r(200000)}`],
      ['NPV', `${r(200000)} − ${r(190000)} = ${r(10000)}: accept`],
    ],
    explanation: `The inflows are worth ${r(200000)} today against an outlay of ${r(190000)}, a positive NPV of ${r(10000)}, so the project is accepted.`,
    options: [`Accept: NPV ${r(10000)}`, `Accept: NPV ${r(41000)}`, `Reject: NPV ${r(10000)}`, `Accept: NPV ${r(200000)}`],
    answer: 'a',
    errors: {
      b: { mistake: 'Did not discount the inflows.', why: 'Inflows that arrive later are worth less today.', key: true },
      c: { mistake: 'Reversed the decision rule.', why: 'A positive NPV means accept.' },
      d: { mistake: 'Left out the outlay.', why: 'NPV takes the outlay off the present value of the inflows.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'complex',
    text: `A warehouse will earn rent of ${r(24000)} next year, rising by 4% every year after that, for ever. At 10% a year, what is the rent worth today?`,
    conventions: [YEARLY, 'The first rent is received one year from now.', 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['Present value of a growing perpetuity = next payment ÷ (i − g).'],
    working: [['Present value', `${r(24000)} ÷ (0.10 − 0.04) = ${r(24000)} ÷ 0.06 = ${r(400000)}`]],
    explanation: `Growth of 4% a year leaves an effective discount of 6%, so the rent is worth ${r(400000)}.`,
    options: [r(240000), r(171429), r(400000), r(416000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Left out the growth.', why: 'The rent rises every year, so divide by i − g, not by i.', key: true },
      b: { mistake: 'Added the growth rate to the rate.', why: 'Growth raises the value, so g is taken off i.' },
      d: { mistake: 'Grew the next rent once more before dividing.', why: `${r(24000)} is already the rent one year from now.` },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c3',
    difficulty: 'complex',
    text: `An investment pays ${r(12100)} a year for 2 years, the first payment at the end of year 3. At 10% a year, compounded annually, what is it worth today?`,
    conventions: [YEARLY, 'Amounts in the options are rounded to the nearest rupee.'],
    hints: ['Value the two payments at the end of year 2, one year before the first.', 'Then discount that value for 2 years.'],
    working: [
      ['Value at the end of year 2', `${r(12100)} ÷ 1.1 + ${r(12100)} ÷ 1.21 = ${r(11000)} + ${r(10000)} = ${r(21000)}`],
      ['Value today', `${r(21000)} ÷ 1.21 = ${r(17355)} (to the nearest rupee)`],
    ],
    explanation: `The payments are worth ${r(21000)} at the end of year 2 and ${r(17355)} today.`,
    options: [r(17355), r(21000), r(15778), r(20000)],
    answer: 'a',
    errors: {
      b: { mistake: 'Did not discount for the years before the payments start.', why: 'The annuity value at the end of year 2 must be brought back to today.', key: true },
      c: { mistake: 'Discounted for 3 years.', why: 'The annuity value already sits one year before the first payment, at the end of year 2.' },
      d: { mistake: 'Discounted the plain total of the payments for 2 years.', why: 'Each payment must be discounted from its own date.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a prize, two ways'),
  cardsLevel(T, 2, 'Cards: formulas and timing'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q06.definition-mcq', 'Q06.which-value-needed', 'Q06.rule-identify-formula'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Annuities at work', 10, 0.7, {
    templateIds: [
      'Q06.fv-annuity-periodic',
      'Q06.annuity-interest-earned',
      'Q06.pv-annuity-periodic',
      'Q06.loan-instalment-from-pv',
      'Q06.fv-due-minus-ordinary',
      'Q06.pv-annuity-due-periodic',
    ],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 7, 'medium', 'Funds, perpetuities and NPV', 10, 0.7, {
    templateIds: [
      'Q06.sinking-fund-replacement',
      'Q06.pv-single-sum-periodic',
      'Q06.pv-two-future-sums',
      'Q06.growing-perpetuity-pv',
      'Q06.perpetuity-payment',
      'Q06.npv-yearly-flows',
      'Q06.npv-accept-or-reject',
    ],
    handwrittenIds: hwIds(6, 8),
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
  { term: 'Annuity', definition: 'A series of equal payments made at equal intervals of time.' },
  { term: 'Ordinary annuity', definition: 'An annuity whose payments are made at the end of each period; also called an annuity regular.' },
  { term: 'Annuity due', definition: 'An annuity whose payments are made at the beginning of each period.' },
  { term: 'Deferred annuity', definition: 'An annuity whose first payment comes after a stated number of periods have passed.' },
  { term: 'Future value', definition: 'What a sum, or a series of payments, will have grown to with interest by a later date.' },
  { term: 'Present value', definition: 'The sum which, invested today at the given rate, would grow to a stated future amount.' },
  { term: 'Discount factor', definition: 'The present value of ₹ 1 receivable at the end of a stated number of periods: 1 ÷ (1 + i)^n.' },
  { term: 'Sinking fund', definition: 'A fund built up by regular deposits, with interest, to meet a known sum needed at a future date.' },
  { term: 'Perpetuity', definition: 'An annuity whose payments go on for ever.' },
  { term: 'Growing perpetuity', definition: 'A perpetuity whose payments rise by a fixed percentage every period.' },
  { term: 'Net present value', definition: 'The present value of a project’s cash inflows less the present value of its cash outflows.' },
  { term: 'Cost of capital', definition: 'The yearly rate a business uses to discount a project’s cash flows.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U4',
    unitTitle: 'Mathematics of Finance',
    title: 'Annuities, present and future value, sinking funds, perpetuity, NPV',
    summary:
      'The time value of money: the future and present value of a series of equal payments, ordinary and due, sinking funds and loan instalments, the present value of a single sum, level and growing perpetuities, and the net present value test for a project.',
    order: 6,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
