/**
 * A13 Financial statements of not-for-profit organisations: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Receipts and Payments Account, Income and Expenditure
 * Account and Balance Sheet of a club, society or charity, in the horizontal (T) form.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question, Table } from '../types';

const T = 'A13';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Receipts and Payments Account and Income and Expenditure Account',
    oneLiner: 'The Receipts and Payments Account summarises all cash of the year; the Income and Expenditure Account measures the surplus or deficit on the accrual basis.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c2',
    title: 'Subscriptions: arrears and advances',
    oneLiner: 'Subscription income is the cash received adjusted for arrears and advances at the start and the end of the year.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c3',
    title: 'Consumable stocks',
    oneLiner: 'Sports material, medicines or stationery are charged as used: opening stock plus purchases less closing stock.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c4',
    title: 'Special items: legacies, donations, entrance and life membership fees, sale of assets',
    oneLiner: 'Recurring receipts are income; legacies, earmarked donations, life membership fees and asset sale proceeds are capital, with only the profit or loss on a sale taken to income.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Capital fund and the opening statement of affairs',
    oneLiner: 'The capital fund is assets less liabilities; it grows by capital receipts and the surplus, and falls by a deficit.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c6',
    title: 'Special funds',
    oneLiner: 'A fund kept for a purpose takes its own donations and investment income, meets its own spending, and is shown apart from the capital fund.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c7',
    title: 'The closing Balance Sheet',
    oneLiner: 'The Balance Sheet shows the capital fund, special funds and liabilities against the assets on the last day, including every balance left by the adjustments.',
    links: ['c5', 'c1'],
  },
];

// ---------------------------------------------------------------- the worked example

/** Nilgiri Sports Club, year ended 31 March 2026. Figures are checked in the pack test. */
export const EXAMPLE = {
  cash1: 18000,
  furniture1: 80000,
  stock1: 12000,
  investments: 40000,
  subsOut1: 6000,
  subsAdv1: 3000,
  creditors1: 5000,
  outSal1: 4000,
  fund1: 40000,
  subsRecv: 150000,
  entrance: 10000,
  legacy: 50000,
  interest: 3200,
  hallRent: 12000,
  salaries: 48000,
  materialPaid: 30000,
  electricity: 9000,
  furnitureBought: 20000,
  prizes: 5000,
  subsOut2: 8000,
  subsAdv2: 4000,
  stock2: 9000,
  creditors2: 6000,
  outSal2: 5000,
  depRate: 10,
} as const;

const E = EXAMPLE;
const receipts = E.subsRecv + E.entrance + E.legacy + E.interest + E.hallRent;
const payments = E.salaries + E.materialPaid + E.electricity + E.furnitureBought + E.prizes;
const cash2 = E.cash1 + receipts - payments;
const subscriptions = E.subsRecv - E.subsOut1 + E.subsOut2 + E.subsAdv1 - E.subsAdv2;
const purchases = E.materialPaid - E.creditors1 + E.creditors2;
const consumed = E.stock1 + purchases - E.stock2;
const salaries = E.salaries - E.outSal1 + E.outSal2;
const dep = ((E.furniture1 + E.furnitureBought) * E.depRate) / 100;
const furniture2 = E.furniture1 + E.furnitureBought - dep;
const income = subscriptions + E.entrance + E.hallRent;
const expenditure = salaries + consumed + E.electricity + dep;
const surplus = income - expenditure;
const fund2 = E.fund1 + E.interest - E.prizes;
const assets1 = E.cash1 + E.furniture1 + E.stock1 + E.investments + E.subsOut1;
const capitalFund1 = assets1 - (E.subsAdv1 + E.creditors1 + E.outSal1 + E.fund1);
const capitalFund2 = capitalFund1 + E.legacy + surplus;
const bsTotal = furniture2 + E.investments + E.stock2 + E.subsOut2 + cash2;

export const EXAMPLE_RESULT = { cash2, subscriptions, consumed, salaries, dep, surplus, fund2, capitalFund1, capitalFund2, bsTotal };

/** The example's printed tables, in the same form as the generated cases. */
export const EXAMPLE_TABLES: Table[] = [
  {
    caption: 'Balances on 1 April 2025',
    head: ['Item', '₹'],
    rows: [
      ['Furniture', r(E.furniture1)],
      ['Stock of sports material', r(E.stock1)],
      ['Prize Fund Investments', r(E.investments)],
      ['Subscriptions outstanding', r(E.subsOut1)],
      ['Subscriptions received in advance', r(E.subsAdv1)],
      ['Creditors for sports material', r(E.creditors1)],
      ['Outstanding salaries', r(E.outSal1)],
      ['Prize Fund', r(E.fund1)],
    ],
  },
  {
    caption: 'Receipts and Payments Account of Nilgiri Sports Club for the year ended 31 March 2026',
    head: ['Receipts', '₹', 'Payments', '₹'],
    rows: [
      ['To Balance b/d (cash and bank)', r(E.cash1), 'By Salaries', r(E.salaries)],
      ['To Subscriptions', r(E.subsRecv), 'By Sports Material (paid to suppliers)', r(E.materialPaid)],
      ['To Entrance Fees', r(E.entrance), 'By Electricity Charges', r(E.electricity)],
      ['To Legacy', r(E.legacy), 'By Purchase of Furniture', r(E.furnitureBought)],
      ['To Interest on Prize Fund Investments', r(E.interest), 'By Prizes Awarded', r(E.prizes)],
      ['To Hall Rent', r(E.hallRent), 'By Balance c/d (cash and bank)', r(cash2)],
      ['Total', r(E.cash1 + receipts), 'Total', r(E.cash1 + receipts)],
    ],
  },
  {
    caption: 'Information on 31 March 2026',
    head: ['Item', '₹'],
    rows: [
      ['Subscriptions outstanding', r(E.subsOut2)],
      ['Subscriptions received in advance', r(E.subsAdv2)],
      ['Stock of sports material', r(E.stock2)],
      ['Creditors for sports material', r(E.creditors2)],
      ['Outstanding salaries', r(E.outSal2)],
      ['Depreciation on furniture', `${E.depRate}% a year`],
    ],
  },
];

/** The treatments the example relies on (the conventions a generated case would print). */
export const EXAMPLE_CONVENTIONS = [
  'The organisation treats entrance fees as revenue income of the year.',
  'A legacy is a capital receipt and is added to the capital fund.',
  'Income from the investments of a special fund is added to that fund, and expenses on the purpose of the fund are charged to it.',
];

const lessonChecks: Question[] = [
  {
    id: 'lesson:A13:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Brahmaputra Rowing Club received subscriptions of ${r(84000)} during the year ended 31 March 2026. On 31 March 2026, members still owe ${r(5000)} for the year, and ${r(3000)} of the amount received is for next year. There were no balances on 1 April 2025. What is the subscription income of the year?`,
    },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['Add what is still due for this year; take off what belongs to next year.'],
    working: [{ title: 'Subscription income', text: `${r(84000)} + ${r(5000)} - ${r(3000)} = ${r(86000)}` }],
    explanation: `The income of the year is ${r(86000)}: the ${r(5000)} due is an asset and the ${r(3000)} advance a liability.`,
    unit: 'rupees',
    answer: 86000,
    tolerance: 0,
    display: r(86000),
    errors: [
      { value: 84000, mistake: 'Took the cash received as the income.', why: 'Income is on the accrual basis.', key: true },
      { value: 82000, mistake: 'Deducted the outstanding and added the advance.', why: 'Outstanding is added; the advance is deducted.' },
      { value: 92000, mistake: 'Added the advance as well.', why: 'The advance belongs to next year.' },
    ],
  },
  {
    id: 'lesson:A13:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nIn the worked example, the legacy of ${r(E.legacy)} received by Nilgiri Sports Club raises its surplus for the year by ${r(E.legacy)}.`,
    },
    conventions: [],
    hints: ['Is a legacy income of the year or a capital receipt?'],
    working: [{ title: 'Check the statement', text: `The legacy is added to the capital fund directly; the surplus of ${r(surplus)} does not include it.` }],
    explanation: `False. A legacy is a capital receipt added to the capital fund; the surplus of ${r(surplus)} comes from revenue items only.`,
    answer: false,
    reason: 'A legacy is a non-recurring capital receipt, so it is added straight to the capital fund and never enters the Income and Expenditure Account.',
    errors: [{ value: true, mistake: 'Treated the legacy as income of the year.', why: 'Only recurring revenue receipts are income.', key: true }],
  },
];

// ---------------------------------------------------------------- lesson

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The treasurer of Nilgiri Sports Club closes the year**',
      'Nilgiri Sports Club in Ooty does not trade for profit. Its members pay subscriptions, it runs a hall and holds tournaments, and a former member has left it some money. The treasurer kept a careful cash book all year.',
      '',
      'At the annual meeting the members ask two questions. Did the club live within its income this year? And what does the club own and owe today? The cash book alone cannot answer: some members have not paid, some paid for next year, the shuttlecocks bought are partly still in the cupboard, and the legacy is not income at all.',
      '',
      'So the treasurer prepares three statements. The **Receipts and Payments Account** sums up the cash book. The **Income and Expenditure Account** shows the **surplus** or **deficit** of the year. The **Balance Sheet** shows the **capital fund**, the special funds and the liabilities against the assets on 31 March.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why not just use the cash book?**',
      'Cash received in a year includes last year’s arrears, next year’s advances and one-off gifts that must be kept. Cash paid includes furniture that will last for years. None of these tells whether the year’s income met the year’s running costs.',
      'The Income and Expenditure Account works like a Profit and Loss Account: revenue items of the year only, on the accrual basis. Its balance is a surplus or deficit rather than a profit, because making a profit is not the aim.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rule**',
      '• **Receipts and Payments Account**: opening cash and bank, every receipt and every payment of the year (capital or revenue, any period), closing cash and bank. No depreciation, no outstanding items.',
      '• **Income and Expenditure Account**: revenue income and expenditure of the year only. Subscriptions = received − opening arrears + closing arrears + opening advance − closing advance. Consumables = opening stock + purchases − closing stock.',
      '• **Capital receipts** are kept out: a **legacy** and **life membership fees** go to the capital fund, a **donation for a stated purpose** to its own fund, the **proceeds of an asset** sold are replaced by the profit or loss on sale. **Entrance fees** follow the organisation’s rule: revenue or capitalised.',
      '• **Capital fund** at the start = assets − liabilities (the **opening statement of affairs**). At the end = opening capital fund + capital receipts + surplus (− deficit).',
      '• A **special fund** takes its own donations and the income of its investments, and meets its own spending; it is shown on the liabilities side and its investments on the assets side.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Where each item goes',
      head: ['Item', 'Income and Expenditure Account', 'Balance Sheet'],
      rows: [
        ['Subscriptions due for this year, unpaid', 'Added to subscriptions', 'Current asset'],
        ['Subscriptions received for next year', 'Deducted from subscriptions', 'Current liability'],
        ['Closing stock of a consumable', 'Deducted from purchases to find the amount consumed', 'Current asset'],
        ['Legacy; life membership fees', 'Not shown', 'Added to the capital fund'],
        ['Donation for a stated purpose', 'Not shown', 'Credited to its own fund (liability)'],
        ['General donation', 'Income (unless a large one is capitalised)', '—'],
        ['Entrance fees', 'Income, if treated as revenue', 'Added to the capital fund, if capitalised'],
        ['Sale of an old asset', 'Only the profit or loss on sale', 'Asset removed at its book value'],
        ['Interest on special fund investments', 'Not shown', 'Added to the special fund'],
        ['Depreciation', 'Expense', 'Deducted from the asset'],
        ['Purchase of furniture', 'Not shown', 'Added to the asset'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked example: the facts',
    md: [
      'Nilgiri Sports Club gives its balances on 1 April 2025, its Receipts and Payments Account for the year ended 31 March 2026 and the information on 31 March 2026, summarised below; the table gives the balances on 1 April 2025. Entrance fees are treated as revenue; the legacy is capitalised.',
      `Receipts: subscriptions ${r(E.subsRecv)}, entrance fees ${r(E.entrance)}, legacy ${r(E.legacy)}, interest on Prize Fund investments ${r(E.interest)}, hall rent ${r(E.hallRent)}. Payments: salaries ${r(E.salaries)}, sports material ${r(E.materialPaid)}, electricity ${r(E.electricity)}, furniture ${r(E.furnitureBought)}, prizes ${r(E.prizes)}.`,
      `On 31 March 2026: subscriptions outstanding ${r(E.subsOut2)}, in advance ${r(E.subsAdv2)}; stock of sports material ${r(E.stock2)}; creditors ${r(E.creditors2)}; salaries outstanding ${r(E.outSal2)}; depreciation ${E.depRate}% on the furniture held at the end.`,
    ].join('\n'),
    table: EXAMPLE_TABLES[0] as Table,
  },
  {
    type: 'steps',
    title: 'Worked example: the statements',
    steps: [
      {
        title: 'Opening capital fund',
        md: `Assets ${r(E.cash1)} + ${r(E.furniture1)} + ${r(E.stock1)} + ${r(E.investments)} + ${r(E.subsOut1)} = ${r(assets1)}; liabilities ${r(E.subsAdv1)} + ${r(E.creditors1)} + ${r(E.outSal1)} + Prize Fund ${r(E.fund1)}. **Capital fund ${r(capitalFund1)}**.`,
      },
      {
        title: 'Working notes',
        md: [
          `Subscriptions: ${r(E.subsRecv)} − ${r(E.subsOut1)} + ${r(E.subsOut2)} + ${r(E.subsAdv1)} − ${r(E.subsAdv2)} = ${r(subscriptions)}`,
          `Sports material: purchases ${r(E.materialPaid)} − ${r(E.creditors1)} + ${r(E.creditors2)} = ${r(purchases)}; consumed ${r(E.stock1)} + ${r(purchases)} − ${r(E.stock2)} = ${r(consumed)}`,
          `Salaries: ${r(E.salaries)} − ${r(E.outSal1)} + ${r(E.outSal2)} = ${r(salaries)}; depreciation (${r(E.furniture1)} + ${r(E.furnitureBought)}) × ${E.depRate}% = ${r(dep)}`,
          `Prize Fund: ${r(E.fund1)} + interest ${r(E.interest)} − prizes ${r(E.prizes)} = ${r(fund2)}`,
        ].join('\n'),
      },
      {
        title: 'Income and Expenditure Account',
        md: `Income: subscriptions ${r(subscriptions)}, entrance fees ${r(E.entrance)}, hall rent ${r(E.hallRent)} (total ${r(income)}). Expenditure: salaries ${r(salaries)}, sports material consumed ${r(consumed)}, electricity ${r(E.electricity)}, depreciation ${r(dep)} (total ${r(expenditure)}). **Surplus ${r(surplus)}**. The legacy, the furniture bought and the Prize Fund items stay out.`,
      },
      {
        title: 'Closing capital fund',
        md: `${r(capitalFund1)} + legacy ${r(E.legacy)} + surplus ${r(surplus)} = **${r(capitalFund2)}**`,
      },
      {
        title: 'Balance Sheet',
        md: [
          `Liabilities: capital fund ${r(capitalFund2)}, Prize Fund ${r(fund2)}, subscriptions in advance ${r(E.subsAdv2)}, creditors ${r(E.creditors2)}, outstanding salaries ${r(E.outSal2)}.`,
          `Assets: furniture ${r(furniture2)}, Prize Fund investments ${r(E.investments)}, stock of sports material ${r(E.stock2)}, subscriptions outstanding ${r(E.subsOut2)}, cash and bank ${r(cash2)}.`,
          `Both sides total **${r(bsTotal)}**.`,
        ].join('\n'),
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the Balance Sheet agrees**',
      'The opening statement of affairs balanced, with the capital fund as its balancing figure. During the year every cash movement and every adjustment has two sides: one in the cash, an asset, a liability or a fund, the other in the surplus or the capital fund.',
      'So once the surplus and the capital receipts are added to the capital fund, the two sides must agree again. If they do not, look for an item shown only once.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A13.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Receipts and Payments Account: what goes in?', 'Every cash receipt and payment of the year, capital or revenue, of any period, with the opening and closing cash and bank.', `Opening cash ${r(18000)} + receipts ${r(225200)} − payments ${r(112000)} = closing cash ${r(131200)}.`, 'Leaving out capital items such as a legacy or furniture bought, or adding depreciation.'),
  card(2, 'c1', 'Income and Expenditure Account: what goes in?', 'Only revenue income and expenditure of the year, on the accrual basis, including non-cash items such as depreciation. Its balance is a surplus or deficit.', `Income ${r(173000)} − expenditure ${r(102000)} = surplus ${r(71000)}.`, 'Starting it with the opening cash balance, which belongs only to the Receipts and Payments Account.'),
  card(3, 'c2', 'Subscription income from the cash received', 'Received − arrears at the start + arrears at the end + advance at the start − advance at the end.', `${r(150000)} − ${r(6000)} + ${r(8000)} + ${r(3000)} − ${r(4000)} = ${r(151000)}.`, 'Adding last year’s arrears received now; they were last year’s income.'),
  card(4, 'c2', 'Subscriptions outstanding and received in advance in the Balance Sheet', 'Outstanding subscriptions are a current asset; subscriptions received in advance are a current liability.', `Outstanding ${r(8000)}: asset. In advance ${r(4000)}: liability.`, 'Showing the advance as an asset because the cash has come in.'),
  card(5, 'c3', 'Consumables consumed', 'Opening stock + purchases − closing stock, where purchases = paid − opening creditors + closing creditors.', `${r(12000)} + (${r(30000)} − ${r(5000)} + ${r(6000)}) − ${r(9000)} = ${r(34000)}.`, 'Charging the cash paid to suppliers as the expense.'),
  card(6, 'c3', 'Closing stock of a consumable', 'Shown as a current asset in the Balance Sheet and deducted in finding the amount consumed.', `Stock of medicines ${r(9000)} on 31 March: asset ${r(9000)}.`, 'Leaving it out because it is held for use, not for sale.'),
  card(7, 'c4', 'Legacy and life membership fees', 'Capital receipts: added to the capital fund (life membership fees may instead go to a life membership fund).', `Legacy ${r(50000)}: capital fund + ${r(50000)}; surplus unchanged.`, 'Crediting them to the Income and Expenditure Account.'),
  card(8, 'c4', 'Donations: specific or general', 'A donation for a stated purpose goes to a fund for that purpose; a general donation is usually income, though a large one may be capitalised.', `Donation ${r(200000)} for a new hall: Building Fund. General donation ${r(15000)}: income.`, 'Treating a donation for a building as income of the year.'),
  card(9, 'c4', 'Entrance fees and the sale of old assets', 'Entrance fees follow the organisation’s rule (revenue or capitalised). On selling an asset, only the profit or loss over the book value goes to income.', `Furniture with a book value of ${r(8000)} sold for ${r(10000)}: profit ${r(2000)} to income.`, 'Crediting the whole sale proceeds as income.'),
  card(10, 'c5', 'Opening capital fund', 'Assets less liabilities on the first day, found by an opening statement of affairs; special funds and advances are liabilities.', `Assets ${r(156000)} − liabilities ${r(52000)} = capital fund ${r(104000)}.`, 'Taking the opening cash balance as the capital fund.'),
  card(11, 'c5', 'Closing capital fund', 'Opening capital fund + capital receipts (legacies, life membership fees, capitalised entrance fees) + surplus, or − deficit.', `${r(104000)} + ${r(50000)} + ${r(71000)} = ${r(225000)}.`, 'Forgetting the capital receipts, or adding a deficit.'),
  card(12, 'c6', 'A special fund during the year', 'Closing fund = opening + donations for the fund + income of its investments − spending on its purpose.', `${r(40000)} + interest ${r(3200)} − prizes ${r(5000)} = ${r(38200)}.`, 'Crediting the interest on the fund investments to the Income and Expenditure Account.'),
  card(13, 'c6', 'Spending beyond a special fund', 'The fund meets the spending up to its balance and closes at nil; only the excess is debited to the Income and Expenditure Account.', `Fund ${r(30000)}, prizes ${r(34000)}: fund nil, ${r(4000)} to expenditure.`, 'Showing an overspent fund as an asset.'),
  card(14, 'c7', 'Closing Balance Sheet of a not-for-profit organisation', 'Capital fund, special funds and current liabilities against fixed assets after depreciation, fund investments, stocks, amounts due and the closing cash and bank.', `Both sides of the Nilgiri Sports Club Balance Sheet total ${r(278200)}.`, 'Taking the cash balance from the opening balances instead of the closing Receipts and Payments balance.'),
  card(15, 'c7', 'Second effects in the closing Balance Sheet', 'Each adjustment of the Income and Expenditure Account leaves a balance: outstanding subscriptions and prepaid expenses are assets; advance subscriptions, creditors and unpaid expenses are liabilities.', `Salaries unpaid ${r(5000)}: added to salaries and shown as a liability of ${r(5000)}.`, 'Making the adjustment in the Income and Expenditure Account but not showing its balance.'),
];

// ---------------------------------------------------------------- hand-written questions

const base = (n: number, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number) => ({
  id: `${HW}:${T}:${String(n).padStart(2, '0')}`,
  templateId: 'handwritten',
  topicId: T,
  conceptId,
  kind,
  difficulty,
  marks,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nThe Income and Expenditure Account of Ganga Recreation Club shows its opening cash balance of ${r(14000)} on the income side.` },
    conventions: [],
    hints: ['Which account starts with the cash balance?'],
    working: [{ title: 'Check the statement', text: 'The opening cash balance is the first item of the Receipts and Payments Account; it is not income.' }],
    explanation: 'False. The opening cash balance appears only in the Receipts and Payments Account; the Income and Expenditure Account has no cash balances.',
    answer: false,
    reason: 'The Income and Expenditure Account shows only revenue income and expenditure of the year, so cash balances appear in the Receipts and Payments Account and the Balance Sheet, not in it.',
    errors: [{ value: true, mistake: 'Mixed up the two accounts.', why: 'Cash in hand is an asset, not income.', key: true }],
  },
  {
    ...base(2, 'c6', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nDonations of ${r(25000)} received by Seva Charitable Dispensary for its Medical Relief Fund are credited to its Income and Expenditure Account.` },
    conventions: [],
    hints: ['Was the donation given for a stated purpose?'],
    working: [{ title: 'Check the statement', text: 'A donation for the Medical Relief Fund is added to that fund.' }],
    explanation: 'False. Donations for a special fund are added to that fund on the liabilities side.',
    answer: false,
    reason: 'A donation given for the purpose of a special fund is a capital receipt added to that fund, not income of the year.',
    errors: [{ value: true, mistake: 'Treated an earmarked donation as income.', why: 'The donor tied the money to the fund’s purpose.', key: true }],
  },
  {
    ...base(3, 'c2', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nSubscriptions of ${r(6500)} still due from members of Jyoti Public Library for the year are shown as a current asset in its Balance Sheet.` },
    conventions: [],
    hints: ['Who owes whom?'],
    working: [{ title: 'Check the statement', text: 'Members owe the library: an amount receivable.' }],
    explanation: 'True. Outstanding subscriptions are income of the year and an amount due to the library, a current asset.',
    answer: true,
    reason: 'Subscriptions due but unpaid are added to the year’s income and are money owed to the organisation, so they are a current asset.',
    errors: [{ value: false, mistake: 'Took an amount due to the library as a liability.', why: 'The members owe the money.', key: true }],
  },
  {
    ...base(4, 'c4', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `Sahyadri Cricket Club received ${r(40000)} under the will of a former captain. How is it treated?` },
    conventions: [FY_END],
    hints: ['Is it a recurring receipt?'],
    working: [{ title: 'Classify', text: 'A legacy is a capital receipt.' }],
    explanation: 'A legacy is a capital receipt, added to the capital fund on the liabilities side.',
    options: [
      { id: 'a', text: 'Credited to the Income and Expenditure Account as income' },
      { id: 'b', text: 'Added to the capital fund' },
      { id: 'c', text: 'Shown as a current liability' },
      { id: 'd', text: 'Shown only in the Receipts and Payments Account and nowhere else' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Treated the legacy as income.', why: 'A legacy is non-recurring: a capital receipt.', key: true },
      { value: 'c', mistake: 'Treated the legacy as an amount owed.', why: 'Nothing is owed back; the money belongs to the club.' },
      { value: 'd', mistake: 'Forgot the second effect.', why: 'The cash is recorded and the legacy is added to the capital fund.' },
    ],
  },
  {
    ...base(5, 'c7', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these appears on the assets side of the Balance Sheet of a club?' },
    conventions: [],
    hints: ['Assets are owned by the club or owed to it.'],
    working: [{ title: 'Classify', text: 'Prize Fund investments are assets bought with the fund’s money.' }],
    explanation: 'Prize Fund investments are an asset. The Prize Fund itself, subscriptions received in advance and creditors are liabilities.',
    options: [
      { id: 'a', text: 'Prize Fund' },
      { id: 'b', text: 'Subscriptions received in advance' },
      { id: 'c', text: 'Prize Fund investments' },
      { id: 'd', text: 'Creditors for sports material' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Took the fund for its investments.', why: 'The fund is a liability; the investments are the asset.', key: true },
      { value: 'b', mistake: 'Took money received in advance as an asset.', why: 'It is owed back as service: a liability.' },
      { value: 'd', mistake: 'Took an amount owed as an asset.', why: 'Creditors are a liability.' },
    ],
  },
  {
    ...base(6, 'c5', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: {
      text: `On 1 April 2025 Kaveri Senior Citizens Forum had cash ${r(12000)}, furniture ${r(60000)}, stock of stationery ${r(4000)} and subscriptions outstanding ${r(3000)}; it owed ${r(2000)} to a stationer and had received ${r(1500)} of subscriptions in advance. What is its capital fund on that date?`,
    },
    conventions: [FY_END, 'The capital fund is the excess of assets over liabilities.'],
    hints: ['Add up the assets, then take off the liabilities.'],
    working: [{ title: 'Capital fund', text: `${r(79000)} - ${r(3500)} = ${r(75500)}` }],
    explanation: `Assets ${r(79000)} less liabilities ${r(3500)} give a capital fund of ${r(75500)}.`,
    options: [
      { id: 'a', text: r(75500) },
      { id: 'b', text: r(78500) },
      { id: 'c', text: r(72500) },
      { id: 'd', text: r(77500) },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated the subscriptions received in advance as an asset.', why: 'They are a liability.', key: true },
      { value: 'c', mistake: 'Left out the subscriptions outstanding.', why: 'They are an asset.' },
      { value: 'd', mistake: 'Left out the creditor.', why: 'The amount owed to the stationer is a liability.' },
    ],
  },
  {
    ...base(7, 'c3', 'numeric', 'easy', 2),
    kind: 'numeric',
    prompt: {
      text: 'Find the medicines consumed by Narmada Free Health Centre in the year ended 31 March 2026.',
      tables: [{ head: ['Item', 'Amount'], rows: [['Stock of medicines on 1 April 2025', r(18000)], ['Medicines bought during the year (paid in cash)', r(96000)], ['Stock of medicines on 31 March 2026', r(21000)]] }],
    },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['Opening stock plus purchases less closing stock.'],
    working: [{ title: 'Consumed', text: `${r(18000)} + ${r(96000)} - ${r(21000)} = ${r(93000)}` }],
    explanation: `${r(93000)} of medicines were used; ${r(21000)} is an asset on 31 March.`,
    unit: 'rupees',
    answer: 93000,
    tolerance: 0,
    display: r(93000),
    errors: [
      { value: 96000, mistake: 'Charged the purchases.', why: 'The stocks change what was used.', key: true },
      { value: 78000, mistake: 'Left out the opening stock.', why: 'Stock in hand on 1 April was used too.' },
      { value: 99000, mistake: 'Swapped the stocks.', why: 'Opening stock is added and closing stock deducted.' },
    ],
  },
  {
    ...base(8, 'c2', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: `Lotus Yoga Society received subscriptions of ${r(246000)} during the year ended 31 March 2026. This includes ${r(6000)} of arrears for the previous year and ${r(4000)} paid in advance for next year. Subscriptions of ${r(14000)} for the current year are still unpaid on 31 March 2026. Find the subscription income of the year.`,
    },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['Remove what does not belong to this year from the cash.', 'Add what is due for this year but unpaid.'],
    working: [{ title: 'Subscription income', text: `${r(246000)} - ${r(6000)} - ${r(4000)} + ${r(14000)} = ${r(250000)}` }],
    explanation: `The cash includes ${r(10000)} for other years; with the ${r(14000)} still due, the income of the year is ${r(250000)}.`,
    unit: 'rupees',
    answer: 250000,
    tolerance: 0,
    display: r(250000),
    errors: [
      { value: 246000, mistake: 'Took the cash received as the income.', why: 'The cash includes other years and leaves out this year’s dues.', key: true },
      { value: 256000, mistake: 'Did not take off last year’s arrears.', why: 'Arrears were last year’s income.' },
      { value: 222000, mistake: 'Deducted the unpaid subscriptions.', why: 'Unpaid subscriptions of the year are added.' },
    ],
  },
  {
    ...base(9, 'c5', 'numeric', 'complex', 4),
    kind: 'numeric',
    prompt: {
      text: `Using the worked example of Nilgiri Sports Club in the lesson, suppose the club’s rule were to capitalise entrance fees. What would the capital fund be on 31 March 2026?`,
      tables: [{ head: ['Opening capital fund', 'Surplus with entrance fees as revenue', 'Entrance fees', 'Legacy'], rows: [[r(capitalFund1), r(surplus), r(E.entrance), r(E.legacy)]] }],
    },
    conventions: [FY_END, WHOLE_RUPEES, 'A legacy is a capital receipt and is added to the capital fund.'],
    hints: ['Capitalising the entrance fees takes them out of the surplus.', 'They are then added to the capital fund directly.'],
    working: [
      { title: 'Surplus without entrance fees', text: `${r(surplus)} - ${r(E.entrance)} = ${r(surplus - E.entrance)}` },
      { title: 'Capital fund', text: `${r(capitalFund1)} + ${r(E.legacy)} + ${r(E.entrance)} + ${r(surplus - E.entrance)} = ${r(capitalFund2)}` },
    ],
    explanation: `The surplus falls by ${r(E.entrance)} and the capital receipts rise by ${r(E.entrance)}, so the capital fund stays ${r(capitalFund2)}.`,
    unit: 'rupees',
    answer: capitalFund2,
    tolerance: 0,
    display: r(capitalFund2),
    errors: [
      { value: capitalFund2 + E.entrance, mistake: 'Added the entrance fees to the capital fund but left them in the surplus.', why: 'Capitalised entrance fees are no longer income.', key: true },
      { value: capitalFund2 - E.entrance, mistake: 'Took the entrance fees out of the surplus but did not add them to the capital fund.', why: 'Capitalised receipts go to the capital fund.' },
      { value: capitalFund2 - E.legacy, mistake: 'Left out the legacy.', why: 'A legacy is added to the capital fund.' },
    ],
  },
  {
    ...base(10, 'c6', 'entry', 'medium', 2),
    kind: 'entry',
    prompt: { text: `Malabar Badminton Club paid ${r(7500)} by cheque for prizes at its annual tournament, out of its Prize Fund. Pass the journal entry.` },
    conventions: [FY_END, 'Expenses on the purpose of a special fund are charged to that fund.'],
    hints: ['Which account meets the prizes?'],
    working: [{ title: 'Entry', text: `Prize Fund A/c Dr ${r(7500)}; Bank A/c Cr ${r(7500)}` }],
    explanation: `The Prize Fund meets the prizes: Prize Fund A/c Dr, Bank A/c Cr ${r(7500)}.`,
    accounts: ['Prize Fund A/c', 'Bank A/c', 'Income and Expenditure A/c', 'Capital Fund A/c'],
    answer: [
      { account: 'Prize Fund A/c', side: 'dr', amount: 7500 },
      { account: 'Bank A/c', side: 'cr', amount: 7500 },
    ],
    narration: 'Being prizes awarded out of the Prize Fund.',
    errors: [
      {
        value: [
          { account: 'Income and Expenditure A/c', side: 'dr', amount: 7500 },
          { account: 'Bank A/c', side: 'cr', amount: 7500 },
        ],
        mistake: 'Charged the prizes to the Income and Expenditure Account.',
        why: 'The Prize Fund was kept to meet them.',
        key: true,
      },
      {
        value: [
          { account: 'Capital Fund A/c', side: 'dr', amount: 7500 },
          { account: 'Bank A/c', side: 'cr', amount: 7500 },
        ],
        mistake: 'Charged the prizes to the capital fund.',
        why: 'The special fund meets its own spending.',
      },
    ],
  },
  {
    ...base(11, 'c1', 'format', 'medium', 5),
    kind: 'format',
    prompt: {
      text: `Prepare the Income and Expenditure Account of Malabar Badminton Club for the year ended 31 March 2026. Its Receipts and Payments Account shows subscriptions ${r(96000)}, hall rent ${r(8000)}, salaries ${r(30000)}, sports material ${r(18000)} and electricity charges ${r(6000)}. On 31 March 2026 subscriptions of ${r(4000)} are outstanding and ${r(2000)} have been received for next year; salaries of ${r(2500)} are unpaid. Stock of sports material was ${r(3000)} on 1 April 2025 and ${r(5000)} on 31 March 2026. Furniture of ${r(80000)} is depreciated at 10%.`,
    },
    conventions: [FY_END, 'There were no outstanding or advance balances on 1 April 2025.', 'All sports material was bought for cash.', 'Prepare the statements in the horizontal (T) form.'],
    hints: ['Adjust subscriptions, salaries and sports material first.', 'The surplus balances the account.'],
    working: [
      { title: 'Subscriptions', text: `${r(96000)} + ${r(4000)} - ${r(2000)} = ${r(98000)}` },
      { title: 'Sports material consumed', text: `${r(3000)} + ${r(18000)} - ${r(5000)} = ${r(16000)}` },
      { title: 'Surplus', text: `${r(106000)} - ${r(62500)} = ${r(43500)}` },
    ],
    explanation: `Income of ${r(106000)} less expenditure of ${r(62500)} leaves a surplus of ${r(43500)}.`,
    title: 'Income and Expenditure Account of Malabar Badminton Club for the year ended 31 March 2026',
    columns: ['Expenditure ₹', 'Income ₹'],
    labels: ['To Salaries', 'To Sports Material Consumed', 'To Depreciation on Furniture', 'To Excess of Income over Expenditure', 'By Subscriptions', 'Total', 'By Balance b/d', 'To Purchase of Furniture'],
    answer: [
      { label: 'To Salaries', cells: [32500, null] },
      { label: 'To Sports Material Consumed', cells: [16000, null] },
      { label: 'To Electricity Charges', cells: [6000, null], given: true },
      { label: 'To Depreciation on Furniture', cells: [8000, null] },
      { label: 'To Excess of Income over Expenditure', cells: [43500, null] },
      { label: 'By Subscriptions', cells: [null, 98000] },
      { label: 'By Hall Rent', cells: [null, 8000], given: true },
      { label: 'Total', cells: [106000, 106000], subtotal: true },
    ],
    alternatives: { 'To Excess of Income over Expenditure': ['To Surplus'], 'To Depreciation on Furniture': ['To Depreciation'] },
    errors: [
      { value: 'By Subscriptions', mistake: 'Took the subscriptions received as the income.', why: 'Add the outstanding and take off the advance.', key: true },
      { value: 'To Sports Material Consumed', mistake: 'Charged the purchases of sports material.', why: 'Only the amount used is an expense.' },
    ],
  },
  {
    ...base(12, 'c6', 'long', 'medium', 4),
    kind: 'long',
    prompt: { text: 'The managing committee of Vidya Jyoti Education Society wants to set up a Scholarship Fund. Explain how a special fund is treated in the accounts of a not-for-profit organisation.' },
    conventions: [],
    hints: ['Follow the fund from the money coming in to the money going out, and then to the Balance Sheet.'],
    working: [{ title: 'Plan the answer', text: 'Four points: receipts, income of investments, spending, Balance Sheet.' }],
    explanation: 'A special fund is kept apart: it takes its own donations and investment income, meets its own spending, and is shown separately on the liabilities side with its investments on the assets side.',
    steps: [
      { text: 'Receipts: donations given for the fund’s purpose are credited to the fund, not to the Income and Expenditure Account.', marks: 1 },
      { text: 'Investment income: the fund is usually invested, and the interest on those investments is added to the fund.', marks: 1 },
      { text: 'Spending: scholarships paid are deducted from the fund; any excess over the balance is debited to the Income and Expenditure Account.', marks: 1 },
      { text: 'Balance Sheet: the fund is shown on the liabilities side, apart from the capital fund, and its investments on the assets side.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: closing the year of a club'),
  cardsLevel(T, 2, 'Cards: accounts, receipts and funds'),
  questionLevel(T, 3, 'recognition', 'Which account, which side?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'First figures and entries', 8, 0.7, {
    kinds: ['numeric', 'entry'],
    difficulty: ['easy'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 5, 'guided', 'Subscriptions, consumables and funds', 6, 0.7, {
    kinds: ['numeric', 'entry', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c3', 'c4', 'c6'],
    handwrittenIds: hw(8, 10),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The Income and Expenditure Account', 6, 0.7, {
    templateIds: ['A13.format-income-and-expenditure', 'A13.subscription-income-four-balances', 'A13.consumables-with-creditors', 'A13.format-subscriptions-account', 'A13.set-subscriptions'],
    handwrittenIds: hw(11),
  }),
  questionLevel(T, 7, 'medium', 'Capital fund, special funds and the Balance Sheet', 6, 0.7, {
    templateIds: ['A13.capital-fund-opening', 'A13.format-statement-of-affairs', 'A13.special-fund-closing-balance', 'A13.entry-special-fund', 'A13.mcq-capital-or-revenue'],
    handwrittenIds: hw(5),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'format', 'mcq'],
    difficulty: ['complex'],
    handwrittenIds: hw(9),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(2, 6, 12),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length statements', 2, 0.6, {
    templateIds: ['A13.set-final-statements', 'A13.long-special-items'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Not-for-profit organisation', definition: 'A club, society, charity or similar body set up to serve its members or the public, not to earn profit for its owners.' },
  { term: 'Receipts and Payments Account', definition: 'A summary of the cash book for the year: opening cash and bank, all receipts and payments of any kind, closing cash and bank.' },
  { term: 'Income and Expenditure Account', definition: 'A revenue account of the year on the accrual basis, like a Profit and Loss Account, whose balance is a surplus or deficit.' },
  { term: 'Surplus', definition: 'The excess of income over expenditure of the year, added to the capital fund.' },
  { term: 'Deficit', definition: 'The excess of expenditure over income of the year, deducted from the capital fund.' },
  { term: 'Capital fund', definition: 'The excess of the assets of a not-for-profit organisation over its liabilities; also called the general fund.' },
  { term: 'Statement of affairs', definition: 'A list of assets and liabilities on a date, used to find the capital fund as the balancing figure.' },
  { term: 'Subscription', definition: 'The regular fee members pay, usually yearly; income of the year for which it is due.' },
  { term: 'Subscriptions received in advance', definition: 'Subscriptions received for a later year: deducted from the year’s income and shown as a liability.' },
  { term: 'Legacy', definition: 'An amount left to the organisation under a will: a capital receipt added to the capital fund.' },
  { term: 'Life membership fees', definition: 'A single payment made instead of yearly subscriptions for life: a capital receipt.' },
  { term: 'Entrance fees', definition: 'A fee paid once on joining, treated as revenue or capitalised according to the organisation’s rule.' },
  { term: 'Special fund', definition: 'An amount kept for a stated purpose, such as a prize or building fund, shown apart from the capital fund.' },
  { term: 'Consumable', definition: 'An item bought to be used up in the organisation’s work, such as sports material, medicines or stationery.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U8',
    unitTitle: 'Financial Statements of Not-for-Profit Organisations',
    title: 'Financial statements of not-for-profit organisations',
    summary:
      'Preparing the Receipts and Payments Account, the Income and Expenditure Account and the Balance Sheet of a club, society or charity: subscriptions with arrears and advances, consumable stocks, legacies, donations, entrance and life membership fees, the sale of assets, special funds, the opening statement of affairs and the capital fund.',
    order: 13,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
