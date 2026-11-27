/**
 * A01 Meaning and scope of accounting; concepts, principles and conventions: the topic pack
 * (concepts, lesson, cards, hand-written questions, ladder and glossary). The fundamental
 * accounting assumptions follow AS 1; inventory follows the lower of cost and net realisable value.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A01';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year runs from 1 April 2026 to 31 March 2027.';
const ACCRUAL_BASIS = 'The business keeps its accounts on the accrual basis.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const AS1 = 'AS 1 here means the Accounting Standard on disclosure of accounting policies.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Meaning, process and objectives of accounting',
    oneLiner: 'Accounting identifies, records, classifies, summarises, analyses, interprets and communicates financial information.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Users of accounting information',
    oneLiner: 'Management inside the business, and lenders, investors, suppliers, customers, employees and the government outside it, each read the accounts for their own decisions.',
    links: ['c1', 'c9'],
  },
  {
    id: 'c3',
    title: 'Book-keeping, accounting and its sub-fields',
    oneLiner: 'Book-keeping is the recording part of accounting; financial, cost, management, social responsibility and human resource accounting are its sub-fields.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Entity, money measurement, periodicity and dual aspect',
    oneLiner: 'The business is separate from its owner, records only what money can measure, reports for fixed periods, and every transaction has two equal effects.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Accrual, matching and realisation',
    oneLiner: 'Income is recorded when earned and expenses when incurred; a period’s costs are set against its revenue; a sale is revenue when the goods pass to the buyer.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c6',
    title: 'Going concern and historical cost',
    oneLiner: 'The business is expected to carry on, so assets are shown at cost less depreciation, not at what they would fetch today.',
    links: ['c4', 'c8'],
  },
  {
    id: 'c7',
    title: 'Consistency, conservatism, materiality and full disclosure',
    oneLiner: 'Keep policies from year to year, provide for likely losses but not hoped-for gains, focus on what matters, and disclose all significant information.',
    links: ['c8', 'c9'],
  },
  {
    id: 'c8',
    title: 'Fundamental accounting assumptions',
    oneLiner: 'Under AS 1, going concern, consistency and accrual are presumed to be followed; only a departure must be disclosed.',
    links: ['c5', 'c6', 'c7'],
  },
  {
    id: 'c9',
    title: 'Qualitative characteristics of financial statements',
    oneLiner: 'Useful statements are understandable, relevant, reliable and comparable.',
    links: ['c2', 'c7'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A01:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Lakshmi’s accountant transfers every journal entry of Godavari Stationers into separate ledger accounts for cash, sales and each customer. Which stage of the accounting process is this?' },
    conventions: [],
    hints: ['The entries are already in the journal. What is being done with them now?'],
    working: [{ title: 'Apply the idea', text: 'Posting journal entries to ledger accounts groups like items together: classifying.' }],
    explanation: 'Classifying. Recording happened in the journal; posting sorts the entries account by account.',
    options: [
      { id: 'a', text: 'Recording' },
      { id: 'b', text: 'Classifying' },
      { id: 'c', text: 'Summarising' },
      { id: 'd', text: 'Communicating' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought posting is the same as recording.', why: 'The entries were recorded in the journal; sorting them into ledger accounts is classifying.', key: true },
      { value: 'c', mistake: 'Thought working from the ledger is summarising.', why: 'Summarising brings the ledger balances together in a trial balance and statements.' },
      { value: 'd', mistake: 'Thought any movement of figures is communicating.', why: 'Communicating passes finished information to users.' },
    ],
  },
  {
    id: 'lesson:A01:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nGodavari Stationers follows the going concern, consistency and accrual assumptions. Under AS 1 it must state this in its accounts.` },
    conventions: [AS1],
    hints: ['When does AS 1 ask for a disclosure about the fundamental assumptions?'],
    working: [{ title: 'Check the statement', text: 'The assumptions are presumed to be followed; only a departure is disclosed.' }],
    explanation: 'False. No statement is needed while the fundamental accounting assumptions are followed.',
    answer: false,
    reason: 'AS 1 presumes the fundamental accounting assumptions are followed, so a disclosure is required only if one of them is not followed.',
    errors: [{ value: true, mistake: 'Thought following the assumptions must be stated.', why: 'Users already presume the assumptions are followed; only a departure needs to be disclosed.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      'Lakshmi runs **Godavari Stationers**, a shop selling notebooks, pens and office supplies. Every day money comes in and goes out: cash sales, credit sales to schools, rent, salaries, purchases from suppliers. To know how the shop is doing, Lakshmi needs **accounting**.',
      'Accounting is the process of **identifying, measuring, recording, classifying, summarising, analysing, interpreting and communicating** financial information to the people who use it. Only transactions and events of a financial character, measurable in money, enter the books.',
      'Its objectives are to keep a systematic record, to work out the **profit or loss** for a period, to show the **financial position** (assets and liabilities) at the end of it, to help **protect the assets**, and to give **users** the information they need. Book-keeping is the recording part; accounting includes it and goes further.',
    ].join('\n\n'),
  },
  {
    type: 'steps',
    title: 'The accounting process',
    steps: [
      { title: 'Identify and measure', md: 'Pick out the financial transactions of the business and measure them in rupees. A gift to Lakshmi from a relative is not a business transaction.' },
      { title: 'Record', md: 'Write each transaction in the journal in date order.' },
      { title: 'Classify', md: 'Post the journal entries to ledger accounts, so that like items are grouped together.' },
      { title: 'Summarise', md: 'List the ledger balances in a trial balance and prepare the Profit and Loss Account and Balance Sheet.' },
      { title: 'Analyse and interpret', md: 'Study the figures: compare years, work out margins, explain what the results mean.' },
      { title: 'Communicate', md: 'Pass the information to its users: the owner, the bank, suppliers, the tax authorities.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Concepts and conventions at a glance',
      head: ['Idea', 'What it says', 'At Godavari Stationers'],
      rows: [
        ['Business entity', 'The business is separate from its owner.', 'Lakshmi’s household bills paid by the shop are drawings.'],
        ['Money measurement', 'Only what can be measured in money is recorded.', 'The loyalty of the staff is not recorded.'],
        ['Periodicity', 'Results are reported for fixed periods.', 'Accounts are prepared for each year ending 31 March.'],
        ['Dual aspect', 'Every transaction has two equal effects.', 'Buying a computer for cash: one asset up, cash down.'],
        ['Accrual', 'Income when earned, expenses when incurred.', 'March salary unpaid on 31 March is still this year’s expense.'],
        ['Matching', 'A period’s costs are set against its revenue.', 'The cost of the notebooks sold is set against their sale.'],
        ['Realisation', 'A sale is revenue when the goods pass to the buyer.', 'An advance for May goods is not March revenue.'],
        ['Going concern', 'The business is expected to carry on.', 'Shelving is shown at cost less depreciation.'],
        ['Historical cost', 'Assets are recorded at what they cost.', 'Land stays at cost though its price has risen.'],
        ['Consistency', 'Policies are kept from year to year.', 'Inventory is valued the same way each year.'],
        ['Conservatism (prudence)', 'Provide for likely losses; do not anticipate gains.', 'Damaged diaries are written down to what they will fetch.'],
        ['Materiality', 'Small items can be treated simply.', 'A stapler is written off at once.'],
        ['Full disclosure', 'All significant information is disclosed.', 'A guarantee given for a supplier is set out in a note.'],
      ],
    },
  },
  {
    type: 'example',
    title: 'Accrual against cash: Godavari Stationers, 2026-27',
    md: [
      'In the year to 31 March 2027 the shop made cash sales of **₹ 3,40,000** and credit sales of **₹ 5,60,000**, of which ₹ 90,000 was still unpaid at the year-end. It also collected ₹ 45,000 for last year’s sales and received a ₹ 25,000 advance for goods to be delivered in May 2027.',
      '1. **Cash basis**: everything received, ₹ 3,40,000 + ₹ 5,15,000 + ₹ 25,000 = ₹ 8,80,000.',
      '2. **Accrual basis**: the sales earned in the year, ₹ 3,40,000 + ₹ 5,60,000 = **₹ 9,00,000**. Last year’s collections are left out, the unpaid sales are counted, and the advance waits until the goods are delivered.',
      'The accrual figure is the revenue of the year, because it measures what the shop earned, not when the cash happened to arrive.',
    ].join('\n'),
    table: {
      head: ['Item', 'Amount'],
      rows: [
        ['Cash sales', r(340000)],
        ['Credit sales (goods delivered)', r(560000)],
        ['Cash received from customers for credit sales', r(515000)],
        ['Of which, for last year’s sales', r(45000)],
        ['Advance for goods to be delivered in May 2027', r(25000)],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why is prudence not a licence to understate? Prudence means caution when things are uncertain: a likely loss is provided for, and a hoped-for gain waits until it is realised. It does not allow a business to hide profit in secret reserves or to undervalue assets on purpose, because statements that are deliberately understated mislead users just as much as overstated ones.',
  },
  {
    type: 'text',
    md: [
      'Under **AS 1** three **fundamental accounting assumptions** are presumed to underlie every set of accounts: **going concern**, **consistency** and **accrual**. Because users presume them, no statement is needed when they are followed; if one is **not** followed, that fact must be disclosed. AS 1 separately names **prudence, substance over form and materiality** as the considerations for selecting and applying accounting policies.',
      'Statements are useful when they have four main **qualitative characteristics**: **understandability** (a reader with reasonable knowledge can follow them), **relevance** (they can influence decisions, which needs them to be timely and to include what is material), **reliability** (free from material error and bias, faithfully representing the substance of transactions) and **comparability** (users can compare years and businesses, helped by consistent and disclosed policies).',
      'The **users** who rely on them include management inside the business and, outside it, lenders, investors, suppliers, customers, employees, the government and the public.',
    ].join('\n\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: 'Why does going concern support showing assets at cost less depreciation? A business that expects to carry on will use its shelving, computers and vans, not sell them tomorrow, so what they would fetch in a forced sale does not matter. If the business were about to close, that assumption would fail and the assets would be shown at what they are expected to realise.',
  },
];

// ---------------------------------------------------------------- cards

const card = (id: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `${T}-k${String(id).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'What is accounting?', 'The process of identifying, measuring, recording, classifying, summarising, analysing, interpreting and communicating financial information to its users.', 'A shop records its sales, posts them to ledger accounts, prepares statements and sends them to its bank.', 'Thinking accounting means only recording transactions.'),
  card(2, 'c1', 'The objectives of accounting', 'To keep a systematic record, find the profit or loss of a period, show the financial position, help protect the assets and give users the information they need.', 'The Profit and Loss Account shows the result; the Balance Sheet shows the position.', 'Treating accounting as a record of cash only.'),
  card(3, 'c1', 'Limitations of financial statements', 'They show assets mostly at cost, leave out what money cannot measure, rest on estimates, ignore changes in the value of money, and report on a past period.', 'Land bought years ago is still shown at its old cost.', 'Believing the Balance Sheet shows what the business is worth.'),
  card(4, 'c2', 'Internal and external users', 'Management is the internal user; lenders, investors, suppliers, customers, employees, the government and the public are external users.', 'A bank deciding on a loan is an external user.', 'Calling a regular supplier an internal user.'),
  card(5, 'c2', 'What the main users look for', 'Lenders: ability to pay interest and repay. Investors: risk and return. Suppliers: payment on time. Employees: job security and pay. Government: tax and policy.', 'A supplier selling on credit checks whether dues are paid on time.', 'Mixing up a lender with a supplier.'),
  card(6, 'c3', 'Book-keeping and accounting', 'Book-keeping identifies, records and posts transactions; accounting includes book-keeping and goes on to summarise, analyse, interpret and communicate.', 'Writing the journal is book-keeping; explaining a falling margin is accounting.', 'Saying accounting is a part of book-keeping.'),
  card(7, 'c3', 'Sub-fields of accounting', 'Financial accounting (statements for outsiders), cost accounting (cost of products), management accounting (information for managers), social responsibility accounting (social costs and benefits) and human resource accounting (value of people).', 'A make-or-buy report for managers is management accounting.', 'Mixing up cost accounting with management accounting.'),
  card(8, 'c4', 'Business entity concept', 'The business is a separate accounting unit from its owner, so the owner’s personal transactions stay out of its books and capital is a liability of the business towards the owner.', 'The owner’s household bill paid by the shop is drawings.', 'Recording the owner’s personal expenses as business expenses.'),
  card(9, 'c4', 'Money measurement concept', 'Only transactions and events that can be expressed in money are recorded, and the rupee is treated as a stable unit.', 'The skill of the manager is not recorded.', 'Expecting the books to adjust for inflation.'),
  card(10, 'c4', 'Periodicity concept', 'The continuing life of a business is divided into fixed periods, usually a year, so that results can be measured and reported regularly.', 'Accounts are prepared for each year ending 31 March.', 'Thinking the business stops at the year-end.'),
  card(11, 'c4', 'Dual aspect concept', 'Every transaction has two equal effects, so assets always equal liabilities plus capital.', 'Assets ₹ 9,00,000 and liabilities ₹ 3,00,000 mean capital of ₹ 6,00,000.', 'Thinking every increase in an asset must increase capital.'),
  card(12, 'c5', 'Accrual concept', 'Income is recorded when earned and expenses when incurred, whether or not cash has moved.', 'March salary unpaid on 31 March is an expense of the year to 31 March.', 'Recording income only when cash is received.'),
  card(13, 'c5', 'Matching concept', 'The expenses incurred to earn a period’s revenue are set against that revenue in the same period.', 'Insurance paid for next year is carried forward as a prepaid expense.', 'Charging a cost to the year it was paid instead of the year it benefits.'),
  card(14, 'c5', 'Realisation concept', 'Revenue from a sale of goods is recognised when the goods are transferred to the buyer and the price can reasonably be collected, not when the order or the cash arrives.', 'An advance received in March for May goods is a liability on 31 March.', 'Recognising revenue on receiving the cash or the order.'),
  card(15, 'c6', 'Going concern concept', 'The business is expected to continue for the foreseeable future, so assets are shown at cost less depreciation; if it is to close, assets are shown at what they are expected to realise.', 'Machinery is not shown at its scrap value.', 'Thinking going concern means the business closes each year.'),
  card(16, 'c6', 'Historical cost concept', 'Assets are recorded at the cost of acquiring them, including the costs of bringing them into use, and are not restated to market value.', 'Land bought for ₹ 20,00,000 plus ₹ 1,20,000 stamp duty is recorded at ₹ 21,20,000.', 'Showing an asset at its current market value.'),
  card(17, 'c7', 'Consistency convention', 'The same accounting policies are used from year to year; a change is made only when a law or an accounting standard requires it or it gives a more appropriate presentation, and it is disclosed.', 'Inventory valued on the first-in, first-out basis every year.', 'Thinking a policy can never be changed.'),
  card(18, 'c7', 'Conservatism (prudence)', 'Provide for all known and likely losses, but do not recognise a gain until it is realised; never understate on purpose.', 'Inventory is shown at the lower of cost and net realisable value.', 'Using prudence to create secret reserves.'),
  card(19, 'c7', 'Materiality convention', 'An item is material if leaving it out or misstating it could influence users’ decisions; that depends on its nature as well as its amount.', 'A stapler is written off at once instead of being depreciated.', 'Judging materiality by amount alone.'),
  card(20, 'c7', 'Full disclosure convention', 'All significant information, including accounting policies and commitments such as guarantees, is disclosed in the statements or notes.', 'A guarantee for another company’s loan is set out in a note.', 'Thinking every small item must be shown separately.'),
  card(21, 'c8', 'The fundamental accounting assumptions under AS 1', 'Going concern, consistency and accrual.', 'A company preparing its accounts is presumed to follow all three.', 'Listing prudence, materiality and substance over form, which are the considerations for choosing policies.'),
  card(22, 'c8', 'Disclosure of the fundamental assumptions', 'No disclosure is needed when the fundamental accounting assumptions are followed; if one is not followed, that fact must be disclosed.', 'A company that departs from accrual for one item says so in its accounts.', 'Stating in the notes that all three assumptions were followed, as if it were required.'),
  card(23, 'c9', 'The four qualitative characteristics', 'Understandability, relevance, reliability and comparability.', 'Showing last year’s figures beside this year’s helps comparability.', 'Treating reliability and relevance as the same thing.'),
  card(24, 'c9', 'Relevance and reliability', 'Relevant information can influence decisions and must be timely and include what is material; reliable information is free from material error and bias and shows the substance of transactions.', 'Results published long after the year-end lose relevance.', 'Thinking accurate figures are automatically relevant.'),
];

// ---------------------------------------------------------------- hand-written questions

function base(n: number, conceptId: string, kind: Question['kind'], difficulty: Question['difficulty'], marks: number) {
  return {
    id: `hw:${T}:${String(n).padStart(2, '0')}`,
    templateId: 'handwritten',
    topicId: T,
    conceptId,
    kind,
    difficulty,
    marks,
  };
}

const handwritten: Question[] = [
  {
    ...base(1, 'c3', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAnil, who has just joined Tapti Footwear, says that book-keeping and accounting mean exactly the same thing.` },
    conventions: [],
    hints: ['Where does book-keeping stop, and where does accounting stop?'],
    working: [{ title: 'Check the statement', text: 'Book-keeping records and posts; accounting goes on to summarise, analyse, interpret and communicate.' }],
    explanation: 'False. Book-keeping is only the recording part of accounting.',
    answer: false,
    reason: 'Book-keeping is the recording stage, while accounting includes it and goes on to summarise, analyse, interpret and communicate the results.',
    errors: [{ value: true, mistake: 'Thought book-keeping and accounting are the same.', why: 'Accounting is wider: it begins where book-keeping ends.', key: true }],
  },
  {
    ...base(2, 'c2', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Which of the following is an internal user of the accounting information of Konkan Agro Ltd.?' },
    conventions: [],
    hints: ['Who uses the accounts from inside the company?'],
    working: [{ title: 'Apply the idea', text: 'Management runs the company and uses its accounts from inside; the others deal with it from outside.' }],
    explanation: 'Management is the internal user; lenders, suppliers and the government are external users.',
    options: [
      { id: 'a', text: 'The bank that has lent it money' },
      { id: 'b', text: 'Its management' },
      { id: 'c', text: 'A supplier of fertiliser on credit' },
      { id: 'd', text: 'The income tax department' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Thought a close lender is an internal user.', why: 'A bank is outside the company, however closely it follows the accounts.', key: true },
      { value: 'c', mistake: 'Thought a regular supplier is an internal user.', why: 'A supplier deals with the company from outside.' },
      { value: 'd', mistake: 'Thought a regulator with access to the accounts is internal.', why: 'The tax department is an external user.' },
    ],
  },
  {
    ...base(3, 'c4', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'The most experienced salesperson of Narmada Electricals resigns. The firm makes no entry in its books for this loss. Which accounting concept explains this?' },
    conventions: [],
    hints: ['Can the loss be expressed in rupees?'],
    working: [{ title: 'Apply the idea', text: 'The value of the salesperson’s experience cannot be measured in money, so nothing is recorded.' }],
    explanation: 'The money measurement concept: only what can be expressed in money is recorded.',
    options: [
      { id: 'a', text: 'Money measurement concept' },
      { id: 'b', text: 'Going concern concept' },
      { id: 'c', text: 'Business entity concept' },
      { id: 'd', text: 'Periodicity concept' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Thought the point is whether the business can continue.', why: 'The firm continues either way; the loss is left out because it cannot be put in rupees.', key: true },
      { value: 'c', mistake: 'Thought the salesperson is left out as a separate person.', why: 'The salesperson worked for the business; the reason is that the loss cannot be measured in money.' },
      { value: 'd', mistake: 'Thought the question is which year the loss belongs to.', why: 'No year would record it, because it cannot be measured in money.' },
    ],
  },
  {
    ...base(4, 'c5', 'numeric', 'medium', 2),
    kind: 'numeric',
    prompt: {
      text: 'Gomti Book Depot earns commission on sales it arranges for a wholesaler. From the details below, find the commission income of the firm for the year ended 31 March 2027.',
      tables: [
        {
          head: ['Item', 'Amount'],
          rows: [
            ['Commission received during the year', r(84000)],
            ['Of which, for the year ended 31 March 2026', r(9000)],
            ['Commission earned this year but not yet received', r(12000)],
          ],
        },
      ],
    },
    conventions: [FY_END, ACCRUAL_BASIS, WHOLE_RUPEES],
    hints: ['Income belongs to the year in which it is earned.', 'Take out last year’s commission and add what is earned but not received.'],
    working: [{ title: 'Commission earned in the year', text: `${r(84000)} − ${r(9000)} + ${r(12000)} = ${r(87000)}` }],
    explanation: `Under the accrual concept the income is what was earned in the year: ${r(87000)}.`,
    unit: 'rupees',
    answer: 87000,
    tolerance: 0,
    display: r(87000),
    errors: [
      { value: 84000, mistake: 'Took the commission received in the year.', why: 'That is the cash basis; the accrual basis counts what was earned in the year.', key: true },
      { value: 96000, mistake: 'Added the commission due but kept last year’s commission in.', why: 'The ₹ 9,000 was earned last year and belongs to that year.' },
      { value: 75000, mistake: 'Took out last year’s commission but forgot the commission due.', why: 'Commission earned this year is income of this year even if not yet received.' },
    ],
  },
  {
    ...base(5, 'c6', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'The owner of Vindhya Tiles has decided to close the business within two months and sell all its assets. On what basis should the assets now be shown?' },
    conventions: [],
    hints: ['Does the going concern assumption still hold?'],
    working: [{ title: 'Apply the idea', text: 'The business is not going to continue, so the going concern assumption fails and assets are shown at what they are expected to realise.' }],
    explanation: 'At the amounts they are expected to realise, because the going concern assumption no longer holds.',
    options: [
      { id: 'a', text: 'At cost less depreciation, as before' },
      { id: 'b', text: 'At the amounts they are expected to realise' },
      { id: 'c', text: 'At original cost, with no depreciation' },
      { id: 'd', text: 'At the cost of replacing them' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Kept the going concern basis for a business that is closing.', why: 'Cost less depreciation assumes the assets will go on being used; they are about to be sold.', key: true },
      { value: 'c', mistake: 'Thought closing means going back to original cost.', why: 'Original cost tells nothing about what the assets will fetch now.' },
      { value: 'd', mistake: 'Used what it would cost to buy the assets again.', why: 'A closing business will sell its assets, not replace them.' },
    ],
  },
  {
    ...base(6, 'c7', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `The closing inventory of Malabar Spice House cost ${r(240000)}. Because part of it has lost its aroma, it can now be sold for only ${r(210000)} after selling expenses. At what amount should the inventory be shown?` },
    conventions: ['Inventory is valued at the lower of cost and net realisable value.'],
    hints: ['Take the lower of cost and net realisable value.'],
    working: [{ title: 'Apply the idea', text: `Lower of ${r(240000)} and ${r(210000)} = ${r(210000)}` }],
    explanation: `${r(210000)}. Prudence requires the expected loss of ${r(30000)} to be recognised now.`,
    options: [
      { id: 'a', text: r(240000) },
      { id: 'b', text: r(210000) },
      { id: 'c', text: r(225000) },
      { id: 'd', text: r(30000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Kept the inventory at cost.', why: 'When net realisable value is below cost, prudence requires the lower figure.', key: true },
      { value: 'c', mistake: 'Took the average of cost and net realisable value.', why: 'The rule is the lower of the two, not a figure in between.' },
      { value: 'd', mistake: 'Gave the write-down instead of the value.', why: 'The ₹ 30,000 is the loss; the inventory itself is shown at ₹ 2,10,000.' },
    ],
  },
  {
    ...base(7, 'c8', 'tf', 'complex', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nShivalik Tools Ltd. departs from the accrual assumption for one item of income. Since it follows going concern and consistency in full, AS 1 does not require it to disclose anything.` },
    conventions: [AS1],
    hints: ['Are the fundamental assumptions presumed to be followed?', 'What must be disclosed when one of them is not?'],
    working: [{ title: 'Check the statement', text: 'A departure from any fundamental assumption must be disclosed.' }],
    explanation: 'False. The departure from accrual must be disclosed.',
    answer: false,
    reason: 'Users presume all three fundamental accounting assumptions are followed, so AS 1 requires the departure from accrual to be disclosed even though the other two are followed.',
    errors: [{ value: true, mistake: 'Thought following two of the three assumptions is enough.', why: 'Each assumption is presumed; not following any one of them must be disclosed.', key: true }],
  },
  {
    ...base(8, 'c9', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Satpura Packaging Ltd. publishes its financial statements eight months after the year-end. Which qualitative characteristic is weakened most?' },
    conventions: [],
    hints: ['Can late information still influence decisions?'],
    working: [{ title: 'Apply the idea', text: 'Undue delay in reporting can make information lose its relevance: it may no longer influence decisions.' }],
    explanation: 'Relevance, because information that comes too late loses its power to influence decisions.',
    options: [
      { id: 'a', text: 'Relevance' },
      { id: 'b', text: 'Reliability' },
      { id: 'c', text: 'Comparability' },
      { id: 'd', text: 'Understandability' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Thought a delay makes the figures less accurate.', why: 'Late figures can be perfectly accurate; the problem is that they arrive too late to be useful.', key: true },
      { value: 'c', mistake: 'Thought late publication spoils comparison.', why: 'The figures can still be compared; they are just less useful for current decisions.' },
      { value: 'd', mistake: 'Thought a delay makes statements harder to follow.', why: 'The timing does not change how easily the statements can be read.' },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what accounting is and the ideas behind it'),
  cardsLevel(T, 2, 'Cards: concepts, conventions and assumptions'),
  questionLevel(T, 3, 'recognition', 'What accounting is and who uses it', 10, 0.8, {
    kinds: ['mcq', 'tf'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'The basic concepts', 8, 0.7, {
    kinds: ['mcq', 'tf', 'numeric'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c4', 'c5', 'c6'],
    handwrittenIds: hw(5),
  }),
  questionLevel(T, 5, 'guided', 'Accrual, matching and prudence in numbers', 6, 0.7, {
    kinds: ['mcq', 'tf', 'numeric'],
    difficulty: ['medium', 'complex'],
    conceptIds: ['c5', 'c7'],
    handwrittenIds: hw(4),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Conventions and assumptions', 6, 0.7, {
    templateIds: ['A01.mcq-which-convention', 'A01.numeric-inventory-lower', 'A01.mcq-fundamental-assumption', 'A01.mcq-entity-profit'],
    handwrittenIds: hw(6),
  }),
  questionLevel(T, 7, 'medium', 'Users, sub-fields and useful information', 6, 0.7, {
    templateIds: ['A01.tf-users', 'A01.mcq-subfield', 'A01.mcq-qualitative', 'A01.tf-basic-concepts'],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 8, 'complex', 'Which idea is broken?', 6, 0.7, {
    kinds: ['mcq', 'tf'],
    difficulty: ['complex'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['mcq', 'tf', 'numeric'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['mcq', 'tf', 'numeric'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Written answers', 2, 0.6, {
    templateIds: ['A01.long-limitations', 'A01.long-bookkeeping-vs-accounting'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Accounting', definition: 'The process of identifying, measuring, recording, classifying, summarising, analysing, interpreting and communicating financial information to its users.' },
  { term: 'Book-keeping', definition: 'The recording part of accounting: identifying transactions, recording them in the journal and posting them to the ledger.' },
  { term: 'Internal user', definition: 'A user inside the business, such as management, who uses accounting information to plan, control and decide.' },
  { term: 'External user', definition: 'A user outside the business, such as a lender, investor, supplier, customer, employee, the government or the public.' },
  { term: 'Business entity concept', definition: 'The business is treated as separate from its owner.' },
  { term: 'Money measurement concept', definition: 'Only transactions and events that can be expressed in money are recorded.' },
  { term: 'Periodicity concept', definition: 'The life of a business is divided into fixed periods for measuring and reporting results.' },
  { term: 'Dual aspect concept', definition: 'Every transaction has two equal effects, so assets equal liabilities plus capital.' },
  { term: 'Accrual concept', definition: 'Income is recorded when earned and expenses when incurred, whether or not cash has moved.' },
  { term: 'Matching concept', definition: 'The expenses of earning a period’s revenue are set against that revenue.' },
  { term: 'Realisation concept', definition: 'Revenue from a sale of goods is recognised when the goods are transferred to the buyer.' },
  { term: 'Going concern concept', definition: 'The business is expected to continue for the foreseeable future, with no intention or need to close down.' },
  { term: 'Historical cost concept', definition: 'Assets are recorded at the cost of acquiring them and are not restated to market value.' },
  { term: 'Conservatism (prudence)', definition: 'Caution under uncertainty: likely losses are provided for, gains are not anticipated, and nothing is understated on purpose.' },
  { term: 'Materiality', definition: 'An item is material if its omission or misstatement could influence the decisions of users.' },
  { term: 'Net realisable value', definition: 'The estimated selling price of inventory less the estimated costs of completing and selling it.' },
  { term: 'Fundamental accounting assumptions', definition: 'Going concern, consistency and accrual: presumed to be followed, so only a departure is disclosed (AS 1).' },
  { term: 'Qualitative characteristics', definition: 'The qualities that make financial statements useful: understandability, relevance, reliability and comparability.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U1',
    unitTitle: 'Theoretical Framework',
    title: 'Meaning and scope of accounting; concepts, principles and conventions',
    summary: 'What accounting is and who uses it, book-keeping and the sub-fields of accounting, the basic concepts and conventions, the fundamental accounting assumptions and the qualities of useful financial statements.',
    order: 1,
    theory: true,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
