/**
 * Q07 Bonds, EMI, returns and CAGR: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Conventions: a bond pays yearly interest on its face value and repays that
 * value at the end of the term unless stated; a loan's interest is on the balance outstanding; the
 * real rate is the nominal rate less inflation; CAGR counts the years between the two values.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q07';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'Bond words and price rules', oneLiner: 'A bond pays interest on its face value; it is worth more than face value when its nominal rate beats the required rate, and less when it does not.', links: ['c2'] },
  { id: 'c2', title: 'Bond price from coupons and face', oneLiner: 'Value = yearly interest × annuity factor + face value × discount factor, both at the required rate.', links: ['c1', 'c5'] },
  { id: 'c3', title: 'Equated instalment on a reducing balance', oneLiner: 'A loan is the present value of its instalments, so the instalment is L × i ÷ [1 − (1 + i)^−n] at the rate per period.', links: ['c4'] },
  { id: 'c4', title: 'Inside an instalment', oneLiner: 'Each instalment first pays interest on the balance; the rest repays the loan, so the interest part falls and the principal part grows.', links: ['c3'] },
  { id: 'c5', title: 'Why interest; nominal, real, effective', oneLiner: 'Real rate = nominal rate − inflation; the effective rate is the true yearly rate once compounding within the year is counted.', links: ['c2', 'c6'] },
  { id: 'c6', title: 'Compound annual growth rate', oneLiner: 'CAGR = (end ÷ beginning)^(1/n) − 1, the one steady yearly rate linking two values n years apart.', links: ['c5'] },
  { id: 'c7', title: 'Leasing decisions', oneLiner: 'Compare the present value of the rentals with the cost: the lessor wants it higher, the lessee lower.', links: ['c3', 'c8'] },
  { id: 'c8', title: 'Reducing-balance depreciation', oneLiner: 'Value after n years = cost × (1 − d)^n; each year’s charge is on the value at the start of that year.', links: ['c7'] },
];

// ---------------------------------------------------------------- lesson

/** The bond of the worked example: face ₹ 10,000, 9%, 3 years, required 12%. */
const BOND = { face: 10000, coupon: 900, d: [0.8929, 0.7972, 0.7118] };
const bondParts = [BOND.coupon * 0.8929, BOND.coupon * 0.7972, (BOND.coupon + BOND.face) * 0.7118];
const bondValue = Math.round(bondParts.reduce((s, x) => s + x, 0));

/** The loan of the story: ₹ 3,00,000 at 12% a year over 24 months, instalment ₹ 14,122. */
const LOAN = { amount: 300000, emi: 14122 };
function scheduleRows(months: number): string[][] {
  const rows: string[][] = [];
  let balance = LOAN.amount;
  for (let m = 1; m <= months; m++) {
    const interest = balance * 0.01;
    const principal = LOAN.emi - interest;
    rows.push([String(m), r(balance), r(interest), r(principal), r(balance - principal)]);
    balance -= principal;
  }
  return rows;
}

function bondDiagram(): string {
  const x = (t: number) => 40 + 85 * t;
  const y = 92;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 150">',
    '<g fill="currentColor" font-size="13">',
    `<line x1="${x(0)}" y1="${y}" x2="${x(3)}" y2="${y}" stroke="currentColor" stroke-width="1.5"/>`,
    ...[0, 1, 2, 3].map((t) => `<line x1="${x(t)}" y1="${y - 4}" x2="${x(t)}" y2="${y + 4}" stroke="currentColor" stroke-width="1"/>`),
    ...[0, 1, 2, 3].map((t) => `<text x="${x(t)}" y="${y + 20}" text-anchor="middle">${t}</text>`),
    `<text x="${x(1)}" y="${y - 14}" text-anchor="middle">${r(900)}</text>`,
    `<text x="${x(2)}" y="${y - 14}" text-anchor="middle">${r(900)}</text>`,
    `<text x="${x(3) - 8}" y="${y - 32}" text-anchor="middle">${r(10000)}</text>`,
    `<text x="${x(3) - 8}" y="${y - 14}" text-anchor="middle">+ ${r(900)}</text>`,
    `<text x="${x(0)}" y="${y - 14}" text-anchor="middle">Value?</text>`,
    `<text x="${x(3)}" y="${y + 42}" text-anchor="end">Years from today</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q07:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `Farhan repays a loan of ${r(120000)} at 12% a year in 24 equal monthly instalments of ${r(5649)}. How much does the first instalment reduce the loan?` },
    conventions: ['Interest for each month is charged on the balance outstanding at the start of that month, at one-twelfth of the yearly rate.', 'Each instalment is paid at the end of the month, the first one month after the loan is taken.'],
    hints: ['The first month’s interest is on the whole loan.'],
    working: [
      { title: 'Interest in month 1', text: `${r(120000)} × 12% ÷ 12 = ${r(1200)}` },
      { title: 'Principal repaid', text: `${r(5649)} − ${r(1200)} = ${r(4449)}` },
    ],
    explanation: `${r(1200)} of the instalment pays interest, so only ${r(4449)} reduces the loan.`,
    options: [
      { id: 'a', text: r(5649) },
      { id: 'b', text: r(5000) },
      { id: 'c', text: r(4449) },
      { id: 'd', text: r(1200) },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Took the whole instalment off the loan.', why: 'Part of each instalment pays that month’s interest.' },
      { value: 'b', mistake: 'Took the loan divided by 24 instalments.', why: 'The principal repaid starts small and grows; it is not the same every month.' },
      { value: 'd', mistake: 'Gave the interest part.', why: 'The loan falls only by what is left after interest.', key: true },
    ],
  },
  {
    id: 'lesson:Q07:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: `A fund’s value was ${r(100000)} at the end of 2022 and ${r(144000)} at the end of 2024. What is its compound annual growth rate?` },
    conventions: ['CAGR = (end value ÷ beginning value)^(1/n) − 1, where n is the number of years between the two values.', 'Give the rate correct to two decimal places.'],
    hints: ['From the end of 2022 to the end of 2024 is 2 years, so take the square root.'],
    working: [
      { title: 'Ratio', text: `${r(144000)} ÷ ${r(100000)} = 1.44` },
      { title: 'CAGR', text: '√1.44 − 1 = 0.20, which is 20.00%' },
    ],
    explanation: `Growing at 20% a year for 2 years takes ${r(100000)} to ${r(144000)}.`,
    options: [
      { id: 'a', text: '22.00%' },
      { id: 'b', text: '44.00%' },
      { id: 'c', text: '14.67%' },
      { id: 'd', text: '20.00%' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Halved the total growth.', why: 'That ignores compounding: the second year’s growth is on a larger figure.', key: true },
      { value: 'b', mistake: 'Gave the growth over the whole period.', why: 'CAGR is a yearly rate.' },
      { value: 'c', mistake: 'Spread the growth over 3 years, one for each of 2022, 2023 and 2024.', why: 'Two year ends in this span are 2 years apart.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Three offers on one table**',
      `Nandini has just started work and has three pieces of paper on the table. A broker offers a bond with a face value of ${r(10000)}, paying 9% a year, for less than that face value. A bank offers a car loan, and the lowest instalment on the page comes with a long term. A fund advertises that its value has grown strongly over three years, and a deposit beside it pays 7% a year.`,
      '',
      'Each paper quotes a number, and each number hides something. The bond’s real worth depends on the return Nandini wants. The instalment hides how interest and repayment are split. The 7% hides what rising prices take away, and the fund’s growth hides the bumpy path it took.',
      '',
      'All three are read with one idea from earlier topics: money at different dates can be compared only after it is brought to the same date.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why anyone charges interest**',
      'A lender is paid for five things. **Time value of money**: a sum later is worth less than the same sum now. **Opportunity cost**: money lent cannot be used elsewhere. **Inflation**: prices rise, so the money repaid buys less. **Liquidity preference**: cash in hand is valued above assets that are slow to sell. **Risk factor**: a borrower may default, so a riskier loan carries a higher rate.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The rules** (i is the rate for one period as a decimal; n is the number of periods)',
      '• **Bond**: a debt paper with a **face value** (par value), a **nominal rate** (or coupon rate) applied to that face value, and a term; each interest payment is a coupon. Value = yearly interest × annuity factor + face value × discount factor, both at the investor’s **required rate of return**.',
      '• Nominal rate above the required rate: the value is above face value (a premium). Below it: under face value (a discount). Equal: the value is the face value.',
      '• **Loan repaid in equal instalments** (amortised): instalment = L × i ÷ [1 − (1 + i)^−n], which is the loan ÷ the annuity factor. A monthly rate is the yearly rate ÷ 12. Each instalment pays the interest on the balance first; the rest repays the loan.',
      '• **Nominal rate**: the stated rate. **Effective rate**: (1 + i/m)^m − 1 for a nominal rate i added m times a year. **Real rate** = nominal rate − inflation. Where a question takes the effective rate as the return, it says so and takes inflation off that rate.',
      '• **CAGR** = (end value ÷ beginning value)^(1/n) − 1, where n is the number of years between the two values. Square roots are on the calculator; other roots are given in the question.',
      '• **Lease**: the owner (**lessor**) lets the user (**lessee**) use an asset for a **lease period** for a **lease rental**. Compare the present value of the rentals with the cost.',
      '• **Reducing balance**: value after n years = cost × (1 − d)^n; the charge for a year is d × that year’s opening value.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: `The bank’s loan: ${r(LOAN.amount)} at 12% a year over 24 months, instalment ${r(LOAN.emi)} a month`,
      head: ['Month', 'Opening balance', 'Interest', 'Principal repaid', 'Closing balance'],
      rows: scheduleRows(3),
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'diagram',
    svg: bondDiagram(),
    alt: `A timeline marked 0 to 3 years from today. Interest of ${r(900)} falls at years 1, 2 and 3, and the face value of ${r(10000)} also falls at year 3. The value is asked at year 0.`,
  },
  {
    type: 'steps',
    title: 'Worked example: what is the bond worth?',
    steps: [
      { title: 'The facts', md: `Face value ${r(BOND.face)}, nominal rate 9%, 3 years to run, repayable at par. Nandini requires 12%. The discount factors at 12% are 0.8929, 0.7972 and 0.7118.` },
      { title: 'Yearly interest', md: `${r(BOND.face)} × 9% = ${r(BOND.coupon)}, worked on the face value.` },
      { title: 'Discount each payment', md: `Year 1: ${r(900)} × 0.8929 = ${r(bondParts[0] as number)}. Year 2: ${r(900)} × 0.7972 = ${r(bondParts[1] as number)}. Year 3: ${r(10900)} × 0.7118 = ${r(bondParts[2] as number)}.` },
      { title: 'Value', md: `The sum is ${r(bondValue)}. At any price below that, Nandini earns more than 12%; the 9% coupon is below 12%, so the value is under the face value, as the rule says.` },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the average of returns misleads**',
      `A fund that rises 25% and then falls 20% has an average return of 2.5%. But ${r(100000)} becomes ${r(125000)} and then ${r(100000)} again: nothing was gained. A fall works on the larger sum the rise left behind. CAGR reports the steady rate that really links the two values, here 0%. That is why it is used to compare funds, advisers, sales, costs and users, and to forecast from a past trend.`,
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q07.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Bond', 'A debt paper: the issuer borrows from the holder and promises interest and the return of the principal, usually for a term longer than one year.', `A 5-year bond with a face value of ${r(1000)} at 8% pays ${r(80)} a year and ${r(1000)} at the end.`, 'Working the interest on the price paid instead of the face value.'),
  card(2, 'c1', 'Bond price against face value', 'Nominal rate above required rate: above face value (premium). Below: under face value (discount). Equal: at face value.', `A 10% bond with a face value of ${r(1000)}, for an investor requiring 12%, is worth less than ${r(1000)}.`, 'Reversing the comparison, or assuming a bond is always worth its face value.'),
  card(3, 'c1', 'Bond price and the required rate', 'They move opposite ways: a higher required rate discounts every payment harder, so the price falls.', `If the required rate on a 9% bond of ${r(1000)} rises from 10% to 12%, its value falls.`, 'Thinking a higher rate makes the bond worth more.'),
  card(4, 'c2', 'Value of a bond', 'Yearly interest × annuity factor + face value × discount factor for the last year, both at the required rate.', `Face value ${r(1000)}, 10%, 2 years, required 12%: ${r(100)} ÷ 1.12 + ${r(1100)} ÷ 1.2544 = about ${r(966)}.`, 'Discounting at the nominal rate, which only ever gives the face value back.'),
  card(5, 'c2', 'Interest paid half-yearly', 'Halve the interest, double the periods, and use half the yearly required rate.', `A 3-year 8% bond of ${r(1000)}, required 10% compounded half-yearly: ${r(40)} for 6 half-years at 5%.`, 'Paying the full yearly interest every half-year.'),
  card(6, 'c3', 'Equated instalment', 'The loan is the present value of the instalments: instalment = L × i ÷ [1 − (1 + i)^−n], with i per period and n the number of instalments.', `${r(300000)} at 12% a year over 24 months: i = 1%, (1.01)^24 = 1.26973, so the instalment is about ${r(14122)}.`, 'Charging interest on the original loan for the whole term; the balance falls every month.'),
  card(7, 'c3', 'Total interest on a loan', 'Total interest = number of instalments × instalment − loan.', `24 instalments of ${r(14122)} on ${r(300000)}: ${r(338928)} − ${r(300000)} = ${r(38928)}.`, 'Using loan × rate × time, which suits simple interest on the full sum, not a falling balance.'),
  card(8, 'c3', 'Years to clear a debt', '(1 + i)^n = instalment ÷ (instalment − loan × i); take logs to find n.', `${r(100000)} at 10%, ${r(20000)} a year: (1.1)^n = 2, so n = 0.3010 ÷ 0.0414, about 7.3 years.`, 'Dividing the loan by the instalment, which forgets the interest.'),
  card(9, 'c4', 'Splitting an instalment', 'Interest = balance × rate per period. Principal repaid = instalment − interest. New balance = balance − principal repaid.', `${r(300000)} at 1% a month, instalment ${r(14122)}: interest ${r(3000)}, principal ${r(11122)}, new balance ${r(288878)}.`, 'Taking the whole instalment off the balance.'),
  card(10, 'c4', 'How the split changes', 'The balance falls, so the interest part falls and the principal part rises, while the instalment stays the same.', `In month 2 of the loan of ${r(300000)}, interest is about ${r(2889)} and principal about ${r(11233)}.`, 'Spreading the total interest evenly over the instalments.'),
  card(11, 'c5', 'Five reasons for interest', 'Time value of money, opportunity cost, inflation, liquidity preference and risk.', `A lender asks 14% rather than 9% on ${r(100000)} lent to a new business, because of the risk of default.`, 'Mixing up time value (a later sum is worth less) with opportunity cost (the other uses given up).'),
  card(12, 'c5', 'Nominal and real rates', 'Real rate = nominal rate − inflation; nominal rate = real rate + inflation.', `A deposit of ${r(100000)} at 8% with inflation at 5%: real rate 3%.`, 'Adding inflation to the nominal rate.'),
  card(13, 'c5', 'Nominal, effective and what lenders show', 'The effective rate is (1 + i/m)^m − 1. A loan compounded more often costs more. Loans are usually advertised at the lower nominal rate, deposits at the higher effective rate, so compare like with like.', `On ${r(100000)}, 8% compounded quarterly gives 8.24% effective, so ${r(8243)} of interest in a year.`, 'Comparing a nominal rate on one offer with an effective rate on another.'),
  card(14, 'c6', 'CAGR', '(End value ÷ beginning value)^(1/n) − 1. A business and investing term, not an accounting one, it smooths out the bumps in yearly returns.', `${r(100000)} to ${r(144000)} in 2 years: √1.44 − 1 = 20%.`, 'Dividing the total growth by the number of years.'),
  card(15, 'c6', 'Counting n for CAGR', 'n is the number of years between the first and last figures, one less than the number of year-end figures.', `Figures at the ends of 2022, 2023, 2024 and 2025 are four figures with n = 3, so a ratio of ${r(350)} ÷ ${r(200)} = 1.75 takes a cube root.`, 'Counting the figures instead of the gaps.'),
  card(16, 'c6', 'Uses of CAGR', 'Average returns of funds, comparing advisers, comparing stocks with bonds or savings, forecasting, and describing sales, market share or costs over years.', `If sales of ${r(100000)} grew at a CAGR of 10%, the forecast for next year is ${r(110000)}.`, 'Forecasting by adding the same amount every year.'),
  card(17, 'c7', 'Lessor and lessee', 'The lessor owns the asset; the lessee uses it and pays the lease rental for the lease period.', `A firm lets a van to a trader for ${r(60000)} a year: the firm is the lessor and the trader the lessee.`, 'Swapping the two names.'),
  card(18, 'c7', 'Is a lease worth it?', 'For the lessor: favourable when the rentals’ present value is above the cost. For the lessee: lease when that value is below the cash price.', `Cost ${r(100000)}, 3 rentals of ${r(42000)}, 10%: ${r(42000)} × 2.4869 = ${r(104450)}, so favourable to the lessor.`, 'Comparing the plain total of the rentals with the cost.'),
  card(19, 'c8', 'Value on the reducing balance', 'Value after n years = cost × (1 − d)^n. For the life, solve (1 − d)^n = scrap ÷ cost with logs.', `${r(100000)} at 10% for 2 years: ${r(100000)} × 0.81 = ${r(81000)}.`, 'Taking the same amount off every year, as if the charge were on cost.'),
  card(20, 'c8', 'Depreciation for one year', 'Charge for year k = d × value at the start of year k = cost × (1 − d)^(k − 1) × d.', `${r(100000)} at 10%: year 3 opens at ${r(81000)}, so the charge is ${r(8100)}.`, 'Charging on the original cost every year.'),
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
  options: [string, string, string, string];
  answer: OptionId;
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

const BOND_C = 'Interest is paid at the end of each year on the face value, and the face value is repaid at the end of the term.';
const NEAR = 'Give the answer correct to the nearest rupee.';
const BAL = 'Interest for each month is charged on the balance outstanding at the start of that month, at one-twelfth of the yearly rate.';
const MEND = 'Each instalment is paid at the end of the month, the first one month after the loan is taken.';
const RATE2 = 'Give the rate correct to two decimal places.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: `Tenzin buys one bond with a face value of ${r(1000)} and a nominal rate of 9% a year for ${r(900)}. How much interest does it pay in a full year?`,
    conventions: ['Interest is paid on the face value, whatever price was paid for the bond.'],
    hints: ['Interest is worked on the face value.'],
    working: [['Interest', `${r(1000)} × 9% = ${r(90)}`]],
    explanation: `The nominal rate applies to the face value, so the bond pays ${r(90)} a year.`,
    options: [r(90), r(81), r(45), r(190)],
    answer: 'a',
    errors: {
      b: { mistake: 'Worked the interest on the price paid.', why: 'The nominal rate applies to the face value, not the price.', key: true },
      c: { mistake: 'Took half a year’s interest.', why: 'The question asks for a full year.' },
      d: { mistake: 'Counted the gain on repayment as interest.', why: 'That gap arises when the bond is repaid.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'A deposit pays 9% a year while inflation runs at 5% a year. What is the real rate of return?',
    conventions: ['Real rate of return = nominal rate of return − inflation rate.', RATE2],
    hints: ['Take inflation off the nominal rate.'],
    working: [['Real rate', '9% − 5% = 4.00%']],
    explanation: 'After allowing for inflation, the deposit gives a real return of 4.00% a year.',
    options: ['14.00%', '9.00%', '5.00%', '4.00%'],
    answer: 'd',
    errors: {
      a: { mistake: 'Added inflation to the nominal rate.', why: 'Inflation lowers what the return can buy, so it is taken off.', key: true },
      b: { mistake: 'Gave the nominal rate.', why: 'The real rate allows for inflation.' },
      c: { mistake: 'Gave the inflation rate.', why: 'The real rate is what is left after inflation.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c6',
    difficulty: 'easy',
    text: `The sales of a shop grew from ${r(400000)} at the end of 2022 to ${r(484000)} at the end of 2024. What is the compound annual growth rate?`,
    conventions: ['CAGR = (end value ÷ beginning value)^(1/n) − 1, where n is the number of years between the two values.', RATE2],
    hints: ['There are 2 years between the figures, so take the square root.'],
    working: [
      ['Ratio', `${r(484000)} ÷ ${r(400000)} = 1.21`],
      ['CAGR', '√1.21 − 1 = 0.10, which is 10.00%'],
    ],
    explanation: `${r(400000)} growing at 10% a year for 2 years reaches ${r(484000)}.`,
    options: ['10.50%', '10.00%', '21.00%', '7.00%'],
    answer: 'b',
    errors: {
      a: { mistake: 'Halved the total growth.', why: 'That ignores compounding.', key: true },
      c: { mistake: 'Gave the growth over the whole period.', why: 'CAGR is a yearly rate.' },
      d: { mistake: 'Spread the growth over 3 years, one for each of 2022, 2023 and 2024.', why: 'Two year ends in this span are 2 years apart.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: `Kavya repays a loan of ${r(240000)} at 12% a year in 24 equal monthly instalments of ${r(11298)}. How much of the first instalment is interest?`,
    conventions: [MEND, BAL, NEAR],
    hints: ['In month 1 the balance is the whole loan, at 1% a month.'],
    working: [['Interest in month 1', `${r(240000)} × 12% ÷ 12 = ${r(2400)}`]],
    explanation: `The first instalment carries ${r(2400)} of interest; the other ${r(8898)} repays the loan.`,
    options: [r(1298), r(8898), r(2400), r(2287)],
    answer: 'c',
    errors: {
      a: { mistake: 'Spread the total interest evenly over the instalments.', why: 'Interest is highest in the first month, when the balance is highest.', key: true },
      b: { mistake: 'Gave the part that repays the loan.', why: 'The question asks for the interest part.' },
      d: { mistake: 'Took the instalment off before charging interest.', why: 'The instalment is paid at the end of the month.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c2',
    difficulty: 'medium',
    text: `A bond with a face value of ${r(10000)} and a nominal rate of 10% a year has 2 years to run. An investor requires 12% a year. What is the bond worth? Take discount factors of 0.8929 and 0.7972.`,
    conventions: [BOND_C, 'Use the factors given in the question, which are rounded to four decimal places.', NEAR],
    hints: ['Year 2 brings the interest and the face value together.'],
    working: [
      ['Year 1', `${r(1000)} × 0.8929 = ${r(893)}`],
      ['Year 2', `${r(11000)} × 0.7972 = ${r(8769)}`],
      ['Value', `${r(893)} + ${r(8769)} = ${r(9662)}`],
    ],
    explanation: `The nominal rate is below the required rate, so the bond is worth less than its face value: ${r(9662)}.`,
    options: [r(10000), r(9662), r(11690), r(9566)],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the face value as the value today.', why: 'That holds only when the nominal rate equals the required rate.', key: true },
      c: { mistake: 'Left the face value undiscounted.', why: 'The face value comes in 2 years, so it is discounted too.' },
      d: { mistake: 'Discounted every payment for 2 years.', why: 'The first year’s interest arrives after 1 year.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c3',
    difficulty: 'medium',
    text: `${r(210000)} is borrowed at 10% a year and repaid in 2 equal instalments at the end of each year, with interest on the balance. What is each instalment? Take (1.1)^2 = 1.21.`,
    conventions: ['Interest is compounded annually on the balance outstanding.', 'Each instalment is paid at the end of its year.'],
    hints: ['Instalment = L × i ÷ [1 − (1 + i)^−n].'],
    working: [['Instalment', `${r(210000)} × 0.1 ÷ (1 − 1 ÷ 1.21) = ${r(121000)}`]],
    explanation: `${r(121000)} a year clears the loan: year 1 pays ${r(21000)} interest and ${r(100000)} principal; year 2 pays ${r(11000)} interest and ${r(110000)} principal.`,
    options: [r(126000), r(105000), r(121000), r(110000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Charged interest on the original loan for the whole term.', why: 'The balance falls after the first instalment.', key: true },
      b: { mistake: 'Divided the loan by the number of instalments.', why: 'That leaves out the interest.' },
      d: { mistake: 'Treated the instalments as paid at the start of each year.', why: 'The first instalment is paid at the end of year 1.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: `A firm leases out an asset costing ${r(250000)} for 3 years at ${r(100000)} a year. Money can be invested at 10% a year. What is the present value of the rentals, and is the lease favourable to the lessor? Take the annuity factor as 2.4869.`,
    conventions: ['Each rental is paid at the end of its year.', 'A lease is favourable to the lessor when the present value of the rentals is more than the cost of the asset.'],
    hints: ['Multiply the rental by the annuity factor, and compare with the cost.'],
    working: [
      ['Present value', `${r(100000)} × 2.4869 = ${r(248690)}`],
      ['Compare', `${r(248690)} is less than ${r(250000)}.`],
    ],
    explanation: `The rentals add up to more than the cost, but in today’s money they are ${r(248690)}, less than the cost, so the lease is not favourable to the lessor.`,
    options: [`Favourable: ${r(248690)}`, `Not favourable: ${r(248690)}`, `Favourable: ${r(300000)}`, `Favourable: ${r(273559)}`],
    answer: 'b',
    errors: {
      a: { mistake: 'Reversed the rule.', why: 'The lease suits the lessor only if the rentals are worth more than the cost.', key: true },
      c: { mistake: 'Added the rentals without discounting.', why: 'Later rentals are worth less today.' },
      d: { mistake: 'Treated the rentals as paid at the start of each year.', why: 'The rentals are paid at the end of each year.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: `A machine costing ${r(500000)} is depreciated at 20% a year on the reducing balance. How much depreciation is charged in year 3?`,
    conventions: ['Depreciation is charged at 20% a year on the value at the start of each year (the reducing balance).'],
    hints: ['Year 3 opens after two years of depreciation.'],
    working: [
      ['Value at the start of year 3', `${r(500000)} × 0.8 × 0.8 = ${r(320000)}`],
      ['Charge', `${r(320000)} × 20% = ${r(64000)}`],
    ],
    explanation: `Year 3 opens at ${r(320000)}, so the charge is ${r(64000)}.`,
    options: [r(100000), r(51200), r(64000), r(256000)],
    answer: 'c',
    errors: {
      a: { mistake: 'Charged on the original cost.', why: 'On the reducing balance the charge is on the value at the start of the year.', key: true },
      b: { mistake: 'Worked the charge for year 4.', why: 'Year 3 opens after 2 years of depreciation.' },
      d: { mistake: 'Gave the value at the end of year 3.', why: 'The question asks for the charge.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: `A fund rises 25% in year 1 and falls 20% in year 2, each on the value at the start of that year. What is its compound annual growth rate over the 2 years?`,
    conventions: ['CAGR = (end value ÷ beginning value)^(1/n) − 1, where n is the number of years between the two values.', RATE2],
    hints: ['Multiply the growth factors: 1.25 × 0.80.'],
    working: [
      ['Ratio', '1.25 × 0.80 = 1'],
      ['CAGR', '√1 − 1 = 0, which is 0.00%'],
    ],
    explanation: 'The fall works on the larger sum left by the rise, so the money ends where it began: the CAGR is 0.00%.',
    options: ['0.00%', '2.50%', '5.00%', '11.80%'],
    answer: 'a',
    errors: {
      b: { mistake: 'Averaged the yearly returns.', why: 'A plain average ignores compounding.', key: true },
      c: { mistake: 'Added the yearly returns.', why: 'Returns compound; they do not add.' },
      d: { mistake: 'Took the square root of the first year’s growth only.', why: 'Both years count in the ratio of end value to beginning value.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c2',
    difficulty: 'complex',
    text: `A bond with a face value of ${r(10000)} has 1 year to run and pays 8% a year, half-yearly. An investor requires 12% a year, compounded half-yearly. What is the bond worth? Take discount factors of 0.9434 and 0.8900.`,
    conventions: ['Half of the yearly interest on the face value is paid at the end of each half-year, and the face value is repaid at the end of the term.', 'Use the factors given in the question, which are rounded to four decimal places.', NEAR],
    hints: ['Half-yearly interest is 4% of the face value.', 'The rate per half-year is 6%.'],
    working: [
      ['Half-year 1', `${r(400)} × 0.9434 = ${r(377)}`],
      ['Half-year 2', `${r(10400)} × 0.8900 = ${r(9256)}`],
      ['Value', `${r(377)} + ${r(9256)} = ${r(9633)}`],
    ],
    explanation: `Two half-yearly payments at 6% a half-year value the bond at ${r(9633)}.`,
    options: [r(10367), r(8648), r(9633), r(9643)],
    answer: 'c',
    errors: {
      a: { mistake: 'Paid the full yearly interest every half-year.', why: 'Each half-year pays half of the yearly interest.', key: true },
      b: { mistake: 'Used the yearly rate of 12% for each half-year.', why: 'The rate per half-year is 6%.' },
      d: { mistake: 'Valued the bond as if everything fell yearly.', why: 'Interest is paid and compounded half-yearly.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: three offers on one table'),
  cardsLevel(T, 2, 'Cards: rules and words'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q07.bond-terms', 'Q07.why-interest-is-charged', 'Q07.rate-words', 'Q07.lease-terms', 'Q07.bond-premium-or-discount'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 3, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Bonds and loans', 10, 0.7, {
    templateIds: [
      'Q07.bond-price-when-rate-changes',
      'Q07.bond-price-from-factors',
      'Q07.emi-monthly-after-down-payment',
      'Q07.emi-total-interest',
      'Q07.emi-principal-in-first-instalment',
      'Q07.emi-interest-in-second-instalment',
    ],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 7, 'medium', 'Returns, leases and assets', 10, 0.7, {
    templateIds: [
      'Q07.real-rate-from-effective',
      'Q07.cagr-investment',
      'Q07.cagr-from-yearly-figures',
      'Q07.cagr-forecast',
      'Q07.lease-favourable-to-lessor',
      'Q07.lease-or-buy',
      'Q07.depreciation-charge-in-a-year',
    ],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Bond', definition: 'A debt paper: the issuer borrows from the holder and promises interest and the return of the principal.' },
  { term: 'Face value', definition: 'The amount written on a bond, on which its interest is worked out; also called par value.' },
  { term: 'Nominal rate of a bond', definition: 'The stated yearly rate of interest on a bond, applied to its face value; also called the coupon rate.' },
  { term: 'Required rate of return', definition: 'The yearly return an investor wants from a bond, used to discount its payments.' },
  { term: 'Amortised loan', definition: 'A loan whose principal and interest are both cleared by a series of equal payments.' },
  { term: 'Equated instalment', definition: 'One of the equal payments that clears an amortised loan; a monthly one is called an EMI.' },
  { term: 'Real rate', definition: 'The rate an investor gets after inflation is taken into account: nominal rate less inflation.' },
  { term: 'Effective rate', definition: 'The true yearly rate once interest added several times within the year has been counted.' },
  { term: 'CAGR', definition: 'Compound annual growth rate: the smoothed yearly rate that takes a beginning value to an end value over a period.' },
  { term: 'Lessor', definition: 'The owner of an asset who lets another party use it for a period in return for rentals.' },
  { term: 'Lessee', definition: 'The party that uses an asset owned by another and pays rentals for it.' },
  { term: 'Scrap value', definition: 'The value of an asset left at the end of its useful life.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U4',
    unitTitle: 'Mathematics of Finance',
    title: 'Bonds, EMI, returns and CAGR',
    summary:
      'Using present value on real decisions: what a bond is worth, how an equal instalment is set and split, why interest is charged, nominal, real and effective rates, compound annual growth rate, leasing, and reducing-balance depreciation.',
    order: 7,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
