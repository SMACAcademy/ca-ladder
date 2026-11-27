/**
 * A14 Accounts from incomplete records: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Single entry, the statement of affairs, profit by comparing capitals, and the
 * conversion method: total debtors and creditors accounts, the cash and bank summary, the gross profit
 * ratio for a missing figure, and final accounts from incomplete data.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question, Table } from '../types';

const T = 'A14';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const CAPITAL_RULE = 'Capital is the excess of assets over outside liabilities.';
const NO_OTHER = 'There were no transactions other than those given.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Single entry system',
    oneLiner: 'Single entry keeps a cash book and personal accounts but no real or nominal accounts, so no trial balance can be drawn up.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Statement of affairs',
    oneLiner: 'A statement of affairs lists assets and outside liabilities on a date, partly from estimates, with capital as the balancing figure.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Profit by capital comparison',
    oneLiner: 'Profit is the closing capital plus drawings, less fresh capital, less the opening capital.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c4',
    title: 'Total debtors account and credit sales',
    oneLiner: 'Credit sales are the balancing figure of the total debtors account, after cash received, discounts, returns, bad debts and bills.',
    links: ['c5', 'c8'],
  },
  {
    id: 'c5',
    title: 'Total creditors account and credit purchases',
    oneLiner: 'Credit purchases are the balancing figure of the total creditors account, after cash paid, discounts, returns and bills accepted.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c6',
    title: 'Cash and bank summary',
    oneLiner: 'A summary of receipts and payments gives the closing cash and bank balance, or a missing item such as drawings or cash sales.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Gross profit ratio and missing figures',
    oneLiner: 'A known gross profit ratio on cost or on sales gives the cost of goods sold, and from it a missing stock, purchases or sales figure.',
    links: ['c8', 'c4'],
  },
  {
    id: 'c8',
    title: 'Conversion into final accounts',
    oneLiner: 'The conversion method rebuilds the missing figures and prepares a full Trading and Profit and Loss Account and Balance Sheet.',
    links: ['c3', 'c4', 'c5', 'c6'],
  },
];

// ---------------------------------------------------------------- the worked example

/** Ramesh General Stores, year ended 31 March 2026. Figures are checked in the pack test. */
export const EXAMPLE = {
  openCash: 40000,
  openDebtors: 120000,
  openStock: 90000,
  furniture: 60000,
  openCreditors: 80000,
  closeDebtors: 150000,
  closeStock: 110000,
  closeCreditors: 95000,
  cashSales: 160000,
  fromDebtors: 540000,
  toCreditors: 420000,
  cashPurchases: 30000,
  wages: 36000,
  salaries: 72000,
  rent: 48000,
  drawings: 60000,
  discA: 6000,
  bad: 4000,
  discR: 5000,
  depRate: 10,
} as const;

const E = EXAMPLE;
const openCapital = E.openCash + E.openDebtors + E.openStock + E.furniture - E.openCreditors;
const creditSales = E.fromDebtors + E.discA + E.bad + E.closeDebtors - E.openDebtors;
const creditPurchases = E.toCreditors + E.discR + E.closeCreditors - E.openCreditors;
const closeCash = E.openCash + E.cashSales + E.fromDebtors - E.toCreditors - E.cashPurchases - E.wages - E.salaries - E.rent - E.drawings;
const sales = E.cashSales + creditSales;
const purchases = E.cashPurchases + creditPurchases;
const GP = sales + E.closeStock - E.openStock - purchases - E.wages;
const dep = (E.furniture * E.depRate) / 100;
const NP = GP + E.discR - E.salaries - E.rent - E.discA - E.bad - dep;
const closeCapital = openCapital + NP - E.drawings;
const BS_TOTAL = closeCapital + E.closeCreditors;
const assetsTotal = E.furniture - dep + E.closeStock + E.closeDebtors + closeCash;

export const EXAMPLE_RESULT = { openCapital, creditSales, creditPurchases, closeCash, GP, NP, closeCapital, BS_TOTAL, assetsTotal };

/** The example's tables, in the same layout the A14 case templates print. */
export const EXAMPLE_TABLES: Table[] = [
  {
    caption: 'Balances',
    head: ['Item', '1 April 2025', '31 March 2026'],
    rows: [
      ['Cash and bank', r(E.openCash), '—'],
      ['Sundry debtors', r(E.openDebtors), r(E.closeDebtors)],
      ['Stock', r(E.openStock), r(E.closeStock)],
      ['Furniture', r(E.furniture), '—'],
      ['Sundry creditors', r(E.openCreditors), r(E.closeCreditors)],
    ],
  },
  {
    caption: 'Cash and bank summary for the year',
    head: ['Item', 'Amount'],
    rows: [
      ['Cash sales', r(E.cashSales)],
      ['Received from debtors', r(E.fromDebtors)],
      ['Paid to creditors', r(E.toCreditors)],
      ['Cash purchases', r(E.cashPurchases)],
      ['Wages', r(E.wages)],
      ['Salaries', r(E.salaries)],
      ['Rent', r(E.rent)],
      ['Drawings', r(E.drawings)],
    ],
  },
  {
    caption: 'Other information',
    head: ['No.', 'Other information'],
    rows: [
      ['1', `Discount allowed to debtors: ${r(E.discA)}.`],
      ['2', `Bad debts written off: ${r(E.bad)}.`],
      ['3', `Discount received from creditors: ${r(E.discR)}.`],
      ['4', `Depreciate furniture by ${E.depRate}% a year. No furniture was bought or sold during the year.`],
    ],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A14:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `Neha Kulkarni keeps incomplete records for Neha Stationery Point. Capital on 1 April 2025 was ${r(180000)} and on 31 March 2026 ${r(215000)}. Neha withdrew ${r(48000)} during the year and brought in further capital of ${r(20000)}. Find the profit for the year.`,
    },
    conventions: [FY_END, WHOLE_RUPEES],
    hints: ['Add back the drawings, take off the fresh capital, then compare with the opening capital.'],
    working: [
      { title: 'Adjusted closing capital', text: `${r(215000)} + ${r(48000)} - ${r(20000)} = ${r(243000)}` },
      { title: 'Profit', text: `${r(243000)} - ${r(180000)} = ${r(63000)}` },
    ],
    explanation: `The capital grew by ${r(35000)}, but ${r(48000)} was taken out and ${r(20000)} was brought in, so the profit earned is ${r(63000)}.`,
    unit: 'rupees',
    answer: 63000,
    tolerance: 0,
    display: r(63000),
    errors: [
      { value: 15000, mistake: 'Did not add back the drawings.', why: 'The drawings lowered the closing capital without being a loss.', key: true },
      { value: 83000, mistake: 'Did not deduct the further capital.', why: 'Capital brought in is not earned.' },
      { value: 35000, mistake: 'Took the change in capital as the profit.', why: 'The change includes drawings and fresh capital.' },
    ],
  },
  {
    id: 'lesson:A14:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nIn the worked example, the cash sales of ${r(E.cashSales)} are debited to the total debtors account of Ramesh General Stores.`,
    },
    conventions: [],
    hints: ['Does a cash customer owe the business anything?'],
    working: [{ title: 'Check the statement', text: 'Cash sales are paid for at once, so no debtor arises.' }],
    explanation: 'False. Only credit sales are debited to the total debtors account; cash sales go straight to the cash and bank summary.',
    answer: false,
    reason: 'A cash sale creates no debt, so it never enters the total debtors account; only credit sales are debited there.',
    errors: [{ value: true, mistake: 'Treated every sale as owed by a debtor.', why: 'Cash sales are settled at once.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Ramesh Yadav’s shoebox of records**',
      'Ramesh Yadav runs Ramesh General Stores in Kanpur. Ramesh keeps a cash book, a notebook of what each customer owes and what is owed to each supplier, and a file of bills. There is no ledger of sales, purchases or expenses, and no trial balance. This is **single entry**: an incomplete form of double entry.',
      '',
      'Each March Ramesh still needs to know two things: how much profit the shop made, and what the business is worth. Two routes lead there.',
      '',
      'The quick route compares what the business was worth at the start and at the end of the year: the **statement of affairs** method. The full route rebuilds the missing figures, credit sales, credit purchases and the closing cash, and prepares proper final accounts: the **conversion method**.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the change in capital measures profit**',
      'Capital is what the business owes its owner: assets less outside liabilities. Profit kept in the business raises it; drawings lower it; fresh capital raises it without being earned.',
      'So closing capital = opening capital + profit - drawings + fresh capital. Turned round, profit = closing capital + drawings - fresh capital - opening capital.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rule**',
      '• **Statement of affairs**: assets and outside liabilities on a date, many at estimated figures; the capital is the balancing figure.',
      '• **Statement of profit**: closing capital, add drawings, less fresh capital, less opening capital. Adjustments such as depreciation and provisions are made to the closing assets first. If interest on capital is allowed, it is deducted from this figure to give the net profit.',
      '• **Total debtors account**: debit the opening debtors and credit sales; credit cash received, discount allowed, returns, bad debts, bills received and the closing debtors. A missing figure is the balance.',
      '• **Total creditors account**: the mirror image, with credit purchases on the credit side.',
      '• **Cash and bank summary**: opening balance and receipts against payments and the closing balance.',
      '• **Gross profit ratio**: a profit of 25% on cost is 20% on sales. Cost of goods sold found from sales then gives a missing stock or purchases figure.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Which tool finds which missing figure',
      head: ['Missing figure', 'Where it comes from'],
      rows: [
        ['Opening or closing capital', 'Statement of affairs on that date'],
        ['Profit, when only capitals are known', 'Statement of profit (capital comparison)'],
        ['Credit sales, or cash received from debtors', 'Total debtors account'],
        ['Credit purchases, or cash paid to creditors', 'Total creditors account'],
        ['Bills received or bills accepted', 'Bills receivable or bills payable account'],
        ['Closing cash, drawings or cash sales', 'Cash and bank summary'],
        ['Closing stock, purchases or sales', 'Gross profit ratio with the trading figures'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked example: the facts',
    md: 'Ramesh General Stores, year ended 31 March 2026. The balances, the cash and bank summary and the other information are in the tables.',
    table: {
      head: ['Item', 'Amount'],
      rows: [
        ['Cash and bank on 1 April 2025', r(E.openCash)],
        ['Sundry debtors on 1 April 2025 / 31 March 2026', `${r(E.openDebtors)} / ${r(E.closeDebtors)}`],
        ['Stock on 1 April 2025 / 31 March 2026', `${r(E.openStock)} / ${r(E.closeStock)}`],
        ['Furniture (depreciate 10%)', r(E.furniture)],
        ['Sundry creditors on 1 April 2025 / 31 March 2026', `${r(E.openCreditors)} / ${r(E.closeCreditors)}`],
        ['Cash sales; received from debtors', `${r(E.cashSales)}; ${r(E.fromDebtors)}`],
        ['Paid to creditors; cash purchases', `${r(E.toCreditors)}; ${r(E.cashPurchases)}`],
        ['Wages; salaries; rent; drawings', `${r(E.wages)}; ${r(E.salaries)}; ${r(E.rent)}; ${r(E.drawings)}`],
        ['Discount allowed; bad debts; discount received', `${r(E.discA)}; ${r(E.bad)}; ${r(E.discR)}`],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: the conversion',
    steps: [
      { title: 'Opening capital', md: `${r(E.openCash)} + ${r(E.openDebtors)} + ${r(E.openStock)} + ${r(E.furniture)} − ${r(E.openCreditors)} = **${r(openCapital)}**` },
      { title: 'Credit sales (total debtors account)', md: `${r(E.fromDebtors)} + ${r(E.discA)} + ${r(E.bad)} + ${r(E.closeDebtors)} − ${r(E.openDebtors)} = **${r(creditSales)}**` },
      { title: 'Credit purchases (total creditors account)', md: `${r(E.toCreditors)} + ${r(E.discR)} + ${r(E.closeCreditors)} − ${r(E.openCreditors)} = **${r(creditPurchases)}**` },
      { title: 'Closing cash and bank', md: `${r(E.openCash + E.cashSales + E.fromDebtors)} − ${r(E.openCash + E.cashSales + E.fromDebtors - closeCash)} = **${r(closeCash)}**` },
      {
        title: 'Trading and Profit and Loss Account',
        md: `Sales ${r(sales)}, purchases ${r(purchases)}: gross profit ${r(sales)} + ${r(E.closeStock)} − ${r(E.openStock)} − ${r(purchases)} − ${r(E.wages)} = **${r(GP)}**. Net profit ${r(GP)} + ${r(E.discR)} − ${r(E.salaries)} − ${r(E.rent)} − ${r(E.discA)} − ${r(E.bad)} − ${r(dep)} = **${r(NP)}**.`,
      },
      {
        title: 'Balance Sheet',
        md: `Capital ${r(openCapital)} + ${r(NP)} − ${r(E.drawings)} = ${r(closeCapital)}; creditors ${r(E.closeCreditors)}. Assets: furniture ${r(E.furniture - dep)}, stock ${r(E.closeStock)}, debtors ${r(E.closeDebtors)}, cash and bank ${r(closeCash)}. Both sides **${r(BS_TOTAL)}**.`,
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why both methods give the same profit**',
      `The closing statement of affairs of Ramesh General Stores shows assets of ${r(assetsTotal)} less creditors of ${r(E.closeCreditors)}: capital ${r(closeCapital)}. Capital comparison then gives ${r(closeCapital)} + ${r(E.drawings)} − ${r(openCapital)} = ${r(NP)}, the same net profit the conversion found.`,
      'Capital comparison gives only the total; the conversion also shows how it was made: the sales, the gross profit and every expense.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A14.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What records does single entry keep?', 'Usually a cash book and personal accounts of debtors and creditors; no real or nominal accounts, so no trial balance.', `A shop records cash sales of ${r(2500)} in the cash book but keeps no sales account.`, 'Calling single entry a separate complete system; it is an incomplete form of double entry.'),
  card(2, 'c1', 'Single entry versus double entry', 'Double entry records both sides of every transaction and gives a trial balance; single entry records part of them and finds profit by comparing capitals.', `A credit sale of ${r(8000)}: single entry posts only the customer’s account.`, 'Expecting single entry books to give a trial balance.'),
  card(3, 'c2', 'Statement of affairs', 'Assets and outside liabilities on a date, many at estimated figures; capital is the balancing figure.', `Assets ${r(450000)}, liabilities ${r(110000)}: capital ${r(340000)}.`, 'Adding the liabilities to the assets, or showing a bank overdraft as an asset.'),
  card(4, 'c2', 'Statement of affairs versus Balance Sheet', 'A Balance Sheet comes from ledger balances with capital from the capital account; a statement of affairs comes from incomplete records, with capital as the balance.', `An omitted creditor of ${r(5000)} simply raises the capital in a statement of affairs.`, 'Thinking an omission in a statement of affairs will show up as a difference.'),
  card(5, 'c3', 'Profit by capital comparison', 'Profit = closing capital + drawings − fresh capital − opening capital.', `${r(320000)} + ${r(60000)} − ${r(25000)} − ${r(280000)} = ${r(75000)}.`, 'Forgetting to add back drawings, or adding the fresh capital.'),
  card(6, 'c3', 'Adjustments in the statement of profit', 'Depreciate assets and provide for doubtful debts in the closing statement of affairs; deduct interest on capital from the profit found.', `Profit before interest ${r(90000)}, interest on capital ${r(15000)}: net profit ${r(75000)}.`, 'Using closing assets before depreciation and provisions.'),
  card(7, 'c4', 'Total debtors account', 'Debit: opening debtors, credit sales, bills dishonoured. Credit: cash received, discount allowed, returns, bad debts, bills received, closing debtors.', `Opening ${r(60000)}, cash ${r(300000)}, discount ${r(4000)}, closing ${r(70000)}: credit sales ${r(314000)}.`, 'Adding cash sales, or leaving out discount and bad debts.'),
  card(8, 'c4', 'Bills receivable in the debtors account', 'Bills received from debtors are credited to them; a dishonoured bill is debited back. Bills received balance the bills receivable account.', `B/R opening ${r(20000)}, collected ${r(90000)}, dishonoured ${r(5000)}, closing ${r(25000)}: received ${r(100000)}.`, 'Using the bills collected as the bills received.'),
  card(9, 'c5', 'Total creditors account', 'Debit: cash paid, discount received, purchases returns, bills accepted, closing creditors. Credit: opening creditors, credit purchases.', `Opening ${r(50000)}, paid ${r(250000)}, discount ${r(3000)}, closing ${r(65000)}: credit purchases ${r(268000)}.`, 'Leaving out bills payable accepted, which settle creditors as cash does.'),
  card(10, 'c5', 'Total purchases', 'Total purchases = credit purchases (from the total creditors account) + cash purchases (from the cash summary).', `Credit ${r(268000)} + cash ${r(40000)} = ${r(308000)}.`, 'Putting cash purchases through the creditors account.'),
  card(11, 'c6', 'Cash and bank summary', 'Opening balance + receipts − payments = closing balance; a missing item is the balancing figure.', `${r(30000)} + ${r(500000)} − ${r(470000)} = ${r(60000)}.`, 'Leaving out the opening balance or taking cash in hand only.'),
  card(12, 'c6', 'Finding drawings or cash sales', 'When every other cash item and both balances are known, the missing drawings or cash sales balance the summary.', `Receipts and opening ${r(620000)}, other payments and closing ${r(560000)}: drawings ${r(60000)}.`, 'Forgetting that the closing balance is on the payments side.'),
  card(13, 'c7', 'Profit on cost and profit on sales', 'x% on cost is x ÷ (100 + x) of sales; y% on sales is y ÷ (100 − y) of cost.', `Cost ${r(80000)}, sales ${r(100000)}: the profit of ${r(20000)} is 25% on cost and 20% on sales.`, 'Using the same percentage for both bases.'),
  card(14, 'c7', 'Stock or purchases from the gross profit ratio', 'Cost of goods sold = sales − gross profit; closing stock = opening stock + purchases − cost of goods sold.', `Sales ${r(600000)}, 20% on sales: cost ${r(480000)}; opening ${r(80000)} + purchases ${r(500000)} − ${r(480000)} = ${r(100000)}.`, 'Deducting the sales at selling price from goods at cost.'),
  card(15, 'c8', 'Conversion method: the steps', 'Opening statement of affairs; total debtors and creditors accounts; cash and bank summary; then the Trading and Profit and Loss Account and the Balance Sheet.', `Opening capital ${r(230000)}, credit sales ${r(580000)}, credit purchases ${r(440000)}: then the final accounts.`, 'Using cash received from debtors as the sales figure.'),
  card(16, 'c8', 'Opening entry on changing to double entry', 'Debit each asset, credit each liability, and credit capital with the balance.', `Assets ${r(300000)}, creditors ${r(70000)}: Capital A/c Cr ${r(230000)}.`, 'Debiting the liabilities along with the assets.'),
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
    prompt: { text: `${TF_ASK}\n\nKiran Shetty keeps the books of Kiran Electronics by single entry, so the arithmetical accuracy of the books can be checked by a trial balance.` },
    conventions: [],
    hints: ['What does a trial balance need?'],
    working: [{ title: 'Check the statement', text: 'Single entry does not record both sides of every transaction.' }],
    explanation: 'False. Single entry books cannot give a trial balance.',
    answer: false,
    reason: 'A trial balance needs both sides of every transaction; single entry records many items on one side only, so no trial balance can be drawn up.',
    errors: [{ value: true, mistake: 'Assumed single entry books balance.', why: 'Only double entry gives agreeing debits and credits.', key: true }],
  },
  {
    ...base(2, 'c2', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nIf a creditor of ${r(12000)} is left out of the statement of affairs of Gita Utensils, the statement will fail to balance and the omission will be noticed.` },
    conventions: [],
    hints: ['How is the capital found in a statement of affairs?'],
    working: [{ title: 'Check the statement', text: 'Capital is the balancing figure, so it absorbs the omission.' }],
    explanation: `False. The capital, being the balancing figure, simply comes out ${r(12000)} too high.`,
    answer: false,
    reason: 'Capital in a statement of affairs is the balancing figure, so an omitted liability raises the capital instead of causing a difference, and goes unnoticed.',
    errors: [{ value: true, mistake: 'Treated the statement of affairs like a Balance Sheet.', why: 'There is no separate capital figure to check against.', key: true }],
  },
  {
    ...base(3, 'c7', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Thomas Spices sells goods at a gross profit of 50% on cost. What is the gross profit as a percentage of sales?' },
    conventions: [],
    hints: ['Take cost as 100.'],
    working: [{ title: 'Convert', text: 'Cost 100, profit 50, sales 150: 50 ÷ 150 = 33⅓%' }],
    explanation: 'A profit of 50 on a cost of 100 gives sales of 150, so the profit is 33⅓% of sales.',
    options: [
      { id: 'a', text: '50%' },
      { id: 'b', text: '33⅓%' },
      { id: 'c', text: '100%' },
      { id: 'd', text: '66⅔%' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Gave the same percentage.', why: 'Sales are a larger base than cost.', key: true },
      { value: 'c', mistake: 'Converted the wrong way.', why: 'Divide by 100 plus the profit, not 100 less it.' },
      { value: 'd', mistake: 'Gave the cost as a percentage of sales.', why: 'The question asks for the profit.' },
    ],
  },
  {
    ...base(4, 'c5', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `Farhan Shoe Centre accepted bills payable of ${r(45000)} drawn by its suppliers. Where is this entered?` },
    conventions: [],
    hints: ['Does accepting a bill raise or lower what is owed to creditors?'],
    working: [{ title: 'Place', text: 'A bill accepted settles the creditor’s account: a debit in the total creditors account.' }],
    explanation: 'The bill replaces the debt to the supplier, so it is debited to the total creditors account.',
    options: [
      { id: 'a', text: 'Debit side of the Total Creditors Account' },
      { id: 'b', text: 'Credit side of the Total Creditors Account' },
      { id: 'c', text: 'Credit side of the Total Debtors Account' },
      { id: 'd', text: 'Debit side of the Total Debtors Account' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Put the item on the wrong side.', why: 'It lowers what is owed to creditors.', key: true },
      { value: 'c', mistake: 'Put the item in the wrong total account.', why: 'Bills payable concern suppliers.' },
      { value: 'd', mistake: 'Chose the wrong account and the wrong side.', why: 'Bills payable are debited to the creditors.' },
    ],
  },
  {
    ...base(5, 'c3', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Pooja Handicrafts had capital of ${r(260000)} on 1 April 2025 and ${r(240000)} on 31 March 2026. Pooja Chauhan withdrew ${r(36000)} and brought in further capital of ${r(30000)} during the year. What was the result for the year?` },
    conventions: [FY_END],
    hints: ['Adjusted closing capital = closing capital + drawings - fresh capital.'],
    working: [{ title: 'Result', text: `${r(240000)} + ${r(36000)} - ${r(30000)} - ${r(260000)} = -${r(14000)}` }],
    explanation: `The adjusted closing capital of ${r(246000)} is below the opening capital of ${r(260000)}: a loss of ${r(14000)}.`,
    options: [
      { id: 'a', text: `Loss of ${r(14000)}` },
      { id: 'b', text: `Loss of ${r(50000)}` },
      { id: 'c', text: `Profit of ${r(16000)}` },
      { id: 'd', text: `Profit of ${r(14000)}` },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Did not add back the drawings.', why: 'Drawings lowered the capital without being a loss.', key: true },
      { value: 'c', mistake: 'Did not deduct the further capital.', why: 'Capital brought in is not earned.' },
      { value: 'd', mistake: 'Read the comparison the wrong way round.', why: 'An adjusted capital below the opening capital is a loss.' },
    ],
  },
  {
    ...base(6, 'c4', 'numeric', 'easy', 2),
    kind: 'numeric',
    prompt: {
      text: 'Harish Medicals keeps incomplete records. Find the credit sales for the year ended 31 March 2026.',
      tables: [
        {
          head: ['Item', 'Amount'],
          rows: [
            ['Debtors on 1 April', r(85000)],
            ['Cash received from debtors', r(410000)],
            ['Discount allowed', r(7000)],
            ['Sales returns', r(9000)],
            ['Bad debts written off', r(3000)],
            ['Cash sales', r(150000)],
            ['Debtors on 31 March', r(96000)],
          ],
        },
      ],
    },
    conventions: [FY_END, WHOLE_RUPEES, NO_OTHER],
    hints: ['Credit sales balance the total debtors account.', 'Cash sales never enter it.'],
    working: [{ title: 'Credit sales', text: `${r(410000)} + ${r(7000)} + ${r(9000)} + ${r(3000)} + ${r(96000)} - ${r(85000)} = ${r(440000)}` }],
    explanation: `The credit side totals ${r(525000)}; less the opening debtors of ${r(85000)}, the credit sales are ${r(440000)}.`,
    unit: 'rupees',
    answer: 440000,
    tolerance: 0,
    display: r(440000),
    errors: [
      { value: 421000, mistake: 'Counted only the cash received on the credit side.', why: 'Discount, returns and bad debts also reduce the debtors.', key: true },
      { value: 590000, mistake: 'Added the cash sales.', why: 'Cash sales never pass through the debtors.' },
      { value: 610000, mistake: 'Put the opening debtors on the credit side.', why: 'Opening debtors are a debit balance.' },
    ],
  },
  {
    ...base(7, 'c6', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: 'Manoj Cycle Mart did not record its drawings for the year ended 31 March 2026. Every other cash and bank item is below. Find the drawings.',
      tables: [
        {
          head: ['Item', 'Amount'],
          rows: [
            ['Cash and bank balance on 1 April', r(35000)],
            ['Cash sales', r(220000)],
            ['Received from debtors', r(480000)],
            ['Paid to creditors', r(530000)],
            ['Expenses paid', r(95000)],
            ['Cash and bank balance on 31 March', r(48000)],
          ],
        },
      ],
    },
    conventions: [FY_END, WHOLE_RUPEES, NO_OTHER, 'Cash in hand and cash at bank are taken together.'],
    hints: ['Opening balance and receipts on one side; payments and the closing balance on the other.'],
    working: [{ title: 'Drawings', text: `${r(35000)} + ${r(220000)} + ${r(480000)} - ${r(530000)} - ${r(95000)} - ${r(48000)} = ${r(62000)}` }],
    explanation: `The money available was ${r(735000)}; the other payments and the closing balance account for ${r(673000)}, so the drawings were ${r(62000)}.`,
    unit: 'rupees',
    answer: 62000,
    tolerance: 0,
    display: r(62000),
    errors: [
      { value: 110000, mistake: 'Ignored the closing balance.', why: 'Part of the money was still in hand at the year end.', key: true },
      { value: 27000, mistake: 'Ignored the opening balance.', why: 'The opening balance was available to pay out.' },
      { value: 158000, mistake: 'Put the closing balance on the receipts side.', why: 'The closing balance is what is left over.' },
    ],
  },
  {
    ...base(8, 'c7', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: `All the stock of Suresh Tea Traders was destroyed by fire on 31 March 2026, before it was counted. Stock on 1 April 2025 was ${r(70000)}, purchases for the year ${r(420000)} and sales ${r(540000)}. The firm earns a uniform gross profit of 25% on cost. Find the cost of the stock destroyed.`,
    },
    conventions: [FY_END, WHOLE_RUPEES, 'Stock is valued at cost.'],
    hints: ['Cost of goods sold = sales × 100 ÷ 125.', 'Stock destroyed = opening stock + purchases - cost of goods sold.'],
    working: [
      { title: 'Cost of goods sold', text: `${r(540000)} × 100 ÷ 125 = ${r(432000)}` },
      { title: 'Stock destroyed', text: `${r(70000)} + ${r(420000)} - ${r(432000)} = ${r(58000)}` },
    ],
    explanation: `Goods available at cost were ${r(490000)}; the goods sold cost ${r(432000)}, so stock of ${r(58000)} was destroyed.`,
    unit: 'rupees',
    answer: 58000,
    tolerance: 0,
    display: r(58000),
    errors: [
      { value: 85000, mistake: 'Treated the profit as 25% on sales.', why: 'A profit on cost is added to cost to give sales.', key: true },
      { value: 382000, mistake: 'Deducted the gross profit instead of the cost of goods sold.', why: 'What leaves the stock is the cost of goods sold.' },
      { value: 108000, mistake: 'Gave the gross profit.', why: 'The question asks for the cost of the stock destroyed, not the profit on the sales.' },
    ],
  },
  {
    ...base(9, 'c4', 'format', 'medium', 3),
    kind: 'format',
    prompt: {
      text: 'Jyoti Cloth House keeps incomplete records for the year ended 31 March 2026. Prepare the total debtors account and find the credit sales. The figures already known are filled in.',
      tables: [
        {
          head: ['Item', 'Amount'],
          rows: [
            ['Debtors on 1 April', r(110000)],
            ['Cash received from debtors', r(520000)],
            ['Discount allowed', r(8000)],
            ['Bills receivable received from debtors', r(60000)],
            ['Bad debts written off', r(5000)],
            ['Debtors on 31 March', r(125000)],
          ],
        },
      ],
    },
    conventions: [FY_END, 'Amounts are in whole rupees.', NO_OTHER, 'Prepare the accounts in the horizontal (T) form.'],
    hints: ['Bills received from debtors settle their accounts.', 'Credit sales balance the account.'],
    working: [{ title: 'Credit sales', text: `${r(520000)} + ${r(8000)} + ${r(60000)} + ${r(5000)} + ${r(125000)} - ${r(110000)} = ${r(608000)}` }],
    explanation: `The credit side totals ${r(718000)}; with opening debtors of ${r(110000)}, the credit sales are ${r(608000)}.`,
    title: 'Total Debtors Account of Jyoti Cloth House for the year ended 31 March 2026',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: ['To Credit Sales', 'Total', 'To Cash Sales', 'By Credit Sales', 'By Discount Received'],
    answer: [
      { label: 'To Balance b/d', cells: [110000, null], given: true },
      { label: 'To Credit Sales', cells: [608000, null] },
      { label: 'By Cash and Bank', cells: [null, 520000], given: true },
      { label: 'By Discount Allowed', cells: [null, 8000], given: true },
      { label: 'By Bills Receivable', cells: [null, 60000], given: true },
      { label: 'By Bad Debts', cells: [null, 5000], given: true },
      { label: 'By Balance c/d', cells: [null, 125000], given: true },
      { label: 'Total', cells: [718000, 718000], subtotal: true },
    ],
    alternatives: { 'To Credit Sales': ['To Sales (credit)', 'To Sales'], Total: ['Totals'] },
    errors: [
      { value: 'To Credit Sales', mistake: 'Left out the bills receivable.', why: 'Bills accepted by debtors settle their accounts as cash does.', key: true },
      { value: 'Total', mistake: 'Did not include the opening debtors.', why: 'The opening balance is part of the debit side.' },
    ],
  },
  {
    ...base(10, 'c3', 'numeric', 'complex', 4),
    kind: 'numeric',
    prompt: {
      text: `Arvind Patil keeps incomplete records for Arvind Paint House. Capital on 1 April 2025 was ${r(300000)}. On 31 March 2026 the assets were: cash and bank ${r(55000)}, debtors ${r(140000)}, stock ${r(160000)}, furniture ${r(80000)}; creditors were ${r(90000)}. Depreciate furniture by 10% and provide 5% for doubtful debts. Arvind withdrew ${r(4000)} a month. Allow interest on capital at 6% a year on the opening capital. Find the net profit.`,
    },
    conventions: [FY_END, WHOLE_RUPEES, CAPITAL_RULE, 'No additional capital was introduced during the year.', 'Interest on capital is charged in arriving at the net profit.'],
    hints: ['Closing capital after the adjustments first.', 'Add back the drawings, take off the opening capital, then deduct interest on capital.'],
    working: [
      { title: 'Closing capital', text: `${r(55000)} + ${r(133000)} + ${r(160000)} + ${r(72000)} - ${r(90000)} = ${r(330000)}` },
      { title: 'Profit before interest on capital', text: `${r(330000)} + ${r(48000)} - ${r(300000)} = ${r(78000)}` },
      { title: 'Net profit', text: `${r(78000)} - ${r(18000)} = ${r(60000)}` },
    ],
    explanation: `The capital comparison gives ${r(78000)}; less interest on capital of ${r(18000)}, the net profit is ${r(60000)}.`,
    unit: 'rupees',
    answer: 60000,
    tolerance: 0,
    display: r(60000),
    errors: [
      { value: 75000, mistake: 'Did not apply the depreciation and the provision.', why: 'Both lower the closing assets and so the closing capital.', key: true },
      { value: 78000, mistake: 'Did not deduct the interest on capital.', why: 'Interest on capital is a charge against profit.' },
      { value: 16000, mistake: 'Added back one month’s drawings only.', why: 'The drawings run for twelve months.' },
    ],
  },
  {
    ...base(11, 'c2', 'long', 'medium', 4),
    kind: 'long',
    prompt: { text: 'Baldev Singh keeps incomplete records for Baldev Grain Store. Explain four limitations of finding the profit by comparing the capital at two dates.' },
    conventions: [],
    hints: ['What does the method not show, and how reliable are its figures?'],
    working: [{ title: 'Plan the answer', text: 'Four limitations, each with its effect.' }],
    explanation: 'Capital comparison gives one profit figure built on estimates; it shows neither how the profit arose nor any check on the records.',
    steps: [
      { text: 'No analysis: only the total profit is found; gross profit, sales and each expense are not shown, so results cannot be compared or controlled.', marks: 1 },
      { text: 'Estimates: assets such as stock and fixed assets are taken at estimated values, so the capitals and the profit may be wrong.', marks: 1 },
      { text: 'No check: there is no trial balance, so errors and omissions in the records, or an asset or liability left out, go unnoticed.', marks: 1 },
      { text: 'Limited use: the statement does not serve for tax returns, a loan application or a sale of the business as full final accounts do.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: profit without a ledger'),
  cardsLevel(T, 2, 'Cards: capitals, total accounts and ratios'),
  questionLevel(T, 3, 'recognition', 'Single entry and the total accounts', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'First missing figures', 8, 0.7, {
    kinds: ['numeric'],
    difficulty: ['easy'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 5, 'guided', 'Capital, debtors and creditors step by step', 6, 0.7, {
    kinds: ['numeric', 'mcq'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c3', 'c4', 'c5'],
    handwrittenIds: hw(5),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Statements of affairs and of profit', 6, 0.7, {
    templateIds: ['A14.format-statement-of-affairs', 'A14.format-statement-of-profit', 'A14.opening-capital-from-profit', 'A14.profit-from-two-statements', 'A14.mcq-capital-comparison'],
    handwrittenIds: hw(2),
  }),
  questionLevel(T, 7, 'medium', 'Total accounts, cash and the ratio', 6, 0.7, {
    templateIds: ['A14.format-total-debtors', 'A14.format-total-creditors', 'A14.missing-cash-item', 'A14.closing-stock-by-gp', 'A14.mcq-markup-to-margin', 'A14.set-missing-figures'],
    handwrittenIds: hw(7, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(8, 11),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length conversion', 2, 0.6, {
    templateIds: ['A14.set-final-accounts-incomplete', 'A14.long-single-vs-double'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Single entry', definition: 'An incomplete form of double entry in which usually only a cash book and personal accounts are kept.' },
  { term: 'Incomplete records', definition: 'Books of account that do not record both sides of every transaction, so final accounts cannot be drawn straight from them.' },
  { term: 'Statement of affairs', definition: 'A statement of assets and outside liabilities on a date, prepared from incomplete records, with capital as the balancing figure.' },
  { term: 'Capital comparison method', definition: 'Finding profit as closing capital plus drawings, less fresh capital, less opening capital.' },
  { term: 'Statement of profit', definition: 'The statement that sets out the capital comparison to arrive at the profit or loss of the year.' },
  { term: 'Conversion method', definition: 'Rebuilding the missing figures of incomplete records to prepare a full Trading and Profit and Loss Account and Balance Sheet.' },
  { term: 'Total debtors account', definition: 'One account for all debtors together, whose balancing figure is often the credit sales or the cash received.' },
  { term: 'Total creditors account', definition: 'One account for all creditors together, whose balancing figure is often the credit purchases or the cash paid.' },
  { term: 'Cash and bank summary', definition: 'A summary of all cash and bank receipts and payments of the year, used to find the closing balance or a missing item.' },
  { term: 'Gross profit ratio', definition: 'Gross profit as a percentage of sales (margin) or of cost (mark-up).' },
  { term: 'Mark-up', definition: 'Gross profit expressed as a percentage of cost.' },
  { term: 'Margin', definition: 'Gross profit expressed as a percentage of sales.' },
  { term: 'Opening entry', definition: 'The journal entry that brings the assets, liabilities and capital into the books when double entry begins.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U9',
    unitTitle: 'Accounts from Incomplete Records',
    title: 'Accounts from incomplete records',
    summary:
      'Finding profit and preparing accounts when the books are kept by single entry: the statement of affairs, profit by comparing capitals, and the conversion method with total debtors and creditors accounts, the cash and bank summary and the gross profit ratio.',
    order: 14,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
