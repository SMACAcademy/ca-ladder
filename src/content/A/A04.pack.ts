/**
 * A04 Ledger and trial balance: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). The ledger and posting, balancing an account, carrying balances forward and closing
 * nominal accounts, what a trial balance is and how it is prepared, its limits, and the Suspense Account
 * that gives an adjusted trial balance. Correcting the errors themselves belongs to the rectification
 * topic.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A04';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const WHOLE = 'Amounts are in whole rupees.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  { id: 'c1', title: 'The ledger', oneLiner: 'The ledger holds all the accounts; it is the principal book, and it arranges by account what the journal holds by date.', links: ['c2'] },
  { id: 'c2', title: 'Posting from the journal', oneLiner: 'Each account keeps its journal side, and its particulars name the other account: To on the debit side, By on the credit side.', links: ['c1', 'c3'] },
  { id: 'c3', title: 'Balancing an account', oneLiner: 'Take the smaller total from the bigger; carry the difference down on the smaller side, then bring it down on the bigger side.', links: ['c2', 'c4'] },
  { id: 'c4', title: 'What happens to balances at the year end', oneLiner: 'Personal and real balances carry forward through the Balance Sheet; nominal accounts close to the Profit and Loss Account.', links: ['c3', 'c5'] },
  { id: 'c5', title: 'The trial balance and its objectives', oneLiner: 'A dated statement of ledger balances that tests arithmetical accuracy, summarises the ledger and is the base of the financial statements.', links: ['c4', 'c6', 'c7'] },
  { id: 'c6', title: 'Methods of preparing a trial balance', oneLiner: 'The total method copies side totals, the balance method copies balances, and the total and balance method shows both.', links: ['c5', 'c7'] },
  { id: 'c7', title: 'Which column each balance takes', oneLiner: 'Assets, expenses, losses and drawings are debits; liabilities, income, gains and capital are credits.', links: ['c5', 'c6', 'c8'] },
  { id: 'c8', title: 'What a trial balance does not prove', oneLiner: 'Agreement shows only that debits equal credits; an error that keeps them equal stays hidden.', links: ['c7', 'c9'] },
  { id: 'c9', title: 'Suspense Account and adjusted trial balance', oneLiner: 'If a difference cannot be traced in time, a temporary Suspense Account in the short column makes the totals agree.', links: ['c8'] },
];

// ---------------------------------------------------------------- the worked example

/** Prem Kirana on 31 March 2026. Debits and credits each total the amount in the lesson. */
export const EXAMPLE_TB: { name: string; side: 'dr' | 'cr'; amount: number }[] = [
  { name: 'Capital', side: 'cr', amount: 118000 },
  { name: 'Drawings', side: 'dr', amount: 12000 },
  { name: 'Purchases', side: 'dr', amount: 240000 },
  { name: 'Sales', side: 'cr', amount: 310000 },
  { name: 'Sales Returns', side: 'dr', amount: 4000 },
  { name: 'Purchases Returns', side: 'cr', amount: 3000 },
  { name: 'Sundry Debtors', side: 'dr', amount: 46000 },
  { name: 'Sundry Creditors', side: 'cr', amount: 38000 },
  { name: 'Cash in Hand', side: 'dr', amount: 19500 },
  { name: 'Bank Overdraft', side: 'cr', amount: 21000 },
  { name: 'Furniture', side: 'dr', amount: 130000 },
  { name: 'Rent', side: 'dr', amount: 36000 },
  { name: 'Discount Allowed', side: 'dr', amount: 2500 },
];
export const EXAMPLE_TOTAL = 490000;

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A04:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `The debit side of Bank A/c totals ${r(84000)} and the credit side totals ${r(61500)}. What amount is carried down?` },
    conventions: [WHOLE_ANSWER],
    hints: ['Take the smaller total from the bigger.'],
    working: [{ title: 'Balance', text: `${r(84000)} - ${r(61500)} = ${r(22500)}` }],
    explanation: `The debit side is bigger by ${r(22500)}, so that is a debit balance, carried down on the credit side.`,
    unit: 'rupees',
    answer: 22500,
    tolerance: 0,
    display: r(22500),
    errors: [{ value: 84000, mistake: 'Gave the bigger total.', why: 'The balance is the difference between the two totals.', key: true }],
  },
  {
    id: 'lesson:A04:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nPrem Kirana’s trial balance agrees at ${r(EXAMPLE_TOTAL)}, so no transaction can have been left out of the books.` },
    conventions: [],
    hints: ['If a whole transaction is missed, what happens to each total?'],
    working: [{ title: 'Check the statement', text: 'A missed transaction is missing from both sides, so the totals stay equal.' }],
    explanation: 'False. Agreement shows arithmetical accuracy only; a transaction left out altogether does not disturb it.',
    answer: false,
    reason: 'A transaction left out altogether is missing from both sides, so the trial balance still agrees.',
    errors: [{ value: true, mistake: 'Treated agreement as proof.', why: 'Agreement tests only that debits equal credits.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: 'The journal tells the story of a business day by day, but it cannot quickly answer “how much does this customer owe?” The **ledger** can. It holds every account: personal, real and nominal. That is why it is called the **principal book of accounts**. The journal is in date order; the ledger arranges the same entries by account.\n\nEach account has two sides, debit on the left and credit on the right, and each side has four columns: date, particulars, journal folio and amount. The journal folio is the page of the journal the entry came from. Moving the entries across is called **posting**.',
  },
  {
    type: 'steps',
    title: 'Post, then balance',
    steps: [
      { title: 'One account for each', md: 'Open a separate account for each distinct account, and post each journal line to its own account.' },
      { title: 'Keep the side', md: 'An account debited in the journal is debited in the ledger; an account credited is credited.' },
      { title: 'Name the other account', md: `The particulars name the other account. Debit side entries begin with To and credit side entries with By; these words are only a custom. If Furniture A/c is debited and Bank A/c credited for ${r(25000)}, Furniture A/c shows To Bank A/c and Bank A/c shows By Furniture A/c.` },
      { title: 'Compound entries', md: 'Every account in a compound entry gets its own posting, so a receipt with a discount gives two lines in the customer’s account.' },
      { title: 'Balance', md: 'Total both sides and take the smaller from the bigger. If the debit side is bigger the account has a debit balance, and the other way round.' },
      { title: 'Carry down and bring down', md: 'Write the balance on the smaller side as Balance c/d, so the two sides total the same. Then write it on the bigger side as Balance b/d. It opens the next period.' },
    ],
  },
  {
    type: 'example',
    title: 'Cash A/c of Prem Kirana for March',
    md: `Dr total ${r(36000)}, Cr total ${r(16500)}, so a debit balance of ${r(19500)}. It is carried down on the credit side on 31 March and brought down on 1 April.`,
    table: {
      head: ['Debit side', 'Dr ₹', 'Credit side', 'Cr ₹'],
      rows: [
        ['To Balance b/d', r(12400), 'By Rent A/c', r(7500)],
        ['To Sales A/c', r(18600), 'By Ganesh Traders A/c', r(9000)],
        ['To Deepa Nair A/c', r(5000), 'By Balance c/d', r(19500)],
        ['Total', r(36000), 'Total', r(36000)],
        ['To Balance b/d', r(19500), '—', '—'],
      ],
    },
  },
  {
    type: 'text',
    md: `**At the year end** the accounts part ways. Personal and real accounts hold what is owned and owed, so their balances appear in the Balance Sheet and open the next year. Nominal accounts hold the income and expenses of the year, so they are not carried forward: each is closed by transfer to the Profit and Loss Account, and the net result then adjusts capital. Within the year a nominal account stays open, so a month-end trial balance lists Purchases, Sales and Rent at their amounts so far; the closing transfer comes only at the year end.\n\nThe **trial balance** is the third phase of the process: journal, ledger, trial balance. It is a statement of the ledger balances on a date, not an account. It has three objectives: to test arithmetical accuracy, to be the base of the financial statements, and to summarise the ledger. It can be prepared at any time, and it is best prepared at the end of a reporting period: a month, a quarter or a year. Its form is simple: the date at the top, then a serial number, the name of each account, a debit amount column and a credit amount column, with the two amount columns totalled. It may be prepared by three methods.\n\n**Total method:** enter the total of each side of every account. It saves balancing the accounts first, but it does not give the net figures the financial statements need.\n**Balance method:** enter only each account’s balance. This is the common method.\n**Total and balance method:** four columns, showing both.`,
  },
  {
    type: 'table',
    table: {
      caption: `Trial balance of Prem Kirana on 31 March 2026 (each column totals ${r(EXAMPLE_TOTAL)})`,
      head: ['Group', 'Column', 'Examples'],
      rows: [
        ['Assets', 'Debit', `Furniture ${r(130000)}, Sundry Debtors ${r(46000)}, Cash in Hand ${r(19500)}; Opening Stock and Input GST also go here`],
        ['Expenses and losses', 'Debit', `Purchases ${r(240000)}, Rent ${r(36000)}, Discount Allowed ${r(2500)}`],
        ['Drawings', 'Debit', `Drawings ${r(12000)}, which reduce what the firm owes the owner`],
        ['Liabilities', 'Credit', `Sundry Creditors ${r(38000)}, Bank Overdraft ${r(21000)}; Bills Payable, loans and Output GST also go here`],
        ['Income and gains', 'Credit', `Sales ${r(310000)}; Discount Received and Commission Received also go here`],
        ['Capital', 'Credit', `Capital ${r(118000)}`],
        ['Returns', 'Opposite the account they reduce', `Sales Returns ${r(4000)} in the debit column; Purchases Returns ${r(3000)} in the credit column`],
        ['Provisions', 'Credit', 'Provision for Doubtful Debts and Provision for Depreciation, when they appear'],
      ],
    },
  },
  {
    type: 'why',
    md: 'Why must the columns agree? Every journal entry puts equal amounts on the debit and credit sides of accounts, so all debits equal all credits, and all debit balances equal all credit balances. The test sees only that equality. It is blind to any error that keeps debits equal to credits.',
  },
  {
    type: 'text',
    md: `**Limits.** A trial balance can agree although a transaction was never entered in the journal, a wrong amount was written in both journal columns, a wrong account was named, an entry was not posted at all, or an entry was posted twice to both accounts. Errors that cancel each other, and errors of principle, also stay hidden. The totals do differ when only one side is posted, when a side is posted wrongly, when a total is cast wrongly, or when a balance is left out or put in the wrong column.\n\n**Suspense Account.** First check that every balance is in, including cash and bank. If the totals still differ and the error cannot be located in time, the difference goes to a temporary **Suspense Account**, in the column that is short, so that the financial statements can be prepared on time. This is an adjusted trial balance. If the debit column is short by ${r(1800)}, Suspense A/c goes in the debit column at ${r(1800)}. The errors have still to be found and corrected.`,
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A04.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'The ledger', 'A book holding all personal, real and nominal accounts, known as the principal book of accounts. It gives the balance of each account.', `All sales to Deepa Nair and all money received from Deepa Nair are in one account, showing ${r(14000)} still due.`, 'Calling the journal the principal book because it comes first.'),
  card(2, 'c1', 'Journal and ledger compared', 'The journal is chronological: entries in date order. The ledger is analytical: the same entries grouped by account.', `A ${r(9000)} rent payment appears once by date in the journal, and in Rent A/c and Cash A/c in the ledger.`, 'Saying the ledger is in date order for the whole business.'),
  card(3, 'c1', 'Columns of a ledger account', 'Each side has four columns: date, particulars, journal folio and amount. The journal folio is the journal page of the entry.', `An entry of ${r(6000)} with J.F. 14 came from the fourteenth page of the journal.`, 'Mixing up the journal folio with the ledger folio shown in the journal.'),
  card(4, 'c2', 'The rules of posting', 'Open a separate account for each account. Keep the journal side. Name the other account in the particulars, with To on the debit side and By on the credit side.', `Rent A/c debited, Cash A/c credited, ${r(8000)}: Rent A/c shows To Cash A/c and Cash A/c shows By Rent A/c.`, 'Writing the account’s own name in its particulars.'),
  card(5, 'c2', 'Posting a compound entry', 'Every account named in the entry receives its own posting, so each line of the entry reaches the ledger.', `${r(9700)} received from a customer with ${r(300)} discount gives two credits in the customer’s account: By Bank A/c and By Discount Allowed A/c.`, 'Posting only the money and forgetting the discount.'),
  card(6, 'c3', 'Finding a balance', 'Total both sides and take the smaller from the bigger. The bigger side names the balance.', `Dr ${r(50000)}, Cr ${r(32000)}: a debit balance of ${r(18000)}.`, 'Giving a side total as the balance.'),
  card(7, 'c3', 'Balance c/d and balance b/d', 'The balance is written on the smaller side as c/d (carried down) so both sides total the same, then on the bigger side as b/d (brought down) to open the next period.', `A debit balance of ${r(18000)}: By Balance c/d ${r(18000)}, then To Balance b/d ${r(18000)}.`, 'Writing the carried-down line on the bigger side.'),
  card(8, 'c3', 'Finding a missing figure in an account', 'The two sides must total the same, so the missing figure is whatever makes them equal.', `A debtor opens at ${r(10000)}, buys ${r(30000)} and closes at ${r(15000)}, with ${r(1000)} discount: money received is ${r(24000)}.`, 'Forgetting that a discount or return also reduces the debt.'),
  card(9, 'c4', 'Balances carried forward', 'Personal and real accounts carry their balances forward. They appear in the Balance Sheet and open the next year.', `Sundry Creditors of ${r(40000)} on 31 March open the next year at ${r(40000)}.`, 'Closing an asset or liability to the Profit and Loss Account.'),
  card(10, 'c4', 'Closing nominal accounts', 'Nominal accounts are not carried forward. Each is transferred to the Profit and Loss Account, and the net result adjusts capital.', `Rent of ${r(36000)}: debit Profit and Loss A/c and credit Rent A/c, ${r(36000)}. Rent A/c starts the next year at nil.`, 'Writing Balance c/d on a rent or commission account at the year end.'),
  card(11, 'c5', 'The trial balance', 'A statement of ledger balances on a particular date, the third phase of the accounting process. It is a statement, not an account.', `Prem Kirana’s statement on 31 March 2026 lists every balance and totals ${r(490000)} in each column.`, 'Thinking it is an account, or that it covers a period.'),
  card(12, 'c5', 'Objectives of a trial balance', 'It tests arithmetical accuracy, is the base of the financial statements, and summarises the ledger.', `With ${r(490000)} in each column, the accountant can go on to the final accounts, opening the ledger only for detail.`, 'Giving only the accuracy check and forgetting the other two.'),
  card(13, 'c6', 'Total and balance methods', 'The total method enters both side totals of each account; the balance method enters only the balance. The balance method is the common one because the financial statements need net balances.', `Cash Dr ${r(50000)}, Cr ${r(32000)}: the total method enters both figures; the balance method enters ${r(18000)} in the debit column.`, 'Thinking the two methods give the same total.'),
  card(14, 'c6', 'Total and balance method', 'Four columns on one statement: debit and credit balances, and debit and credit totals. Each pair must agree.', `An account with Dr ${r(50000)} and Cr ${r(32000)} shows ${r(18000)} under debit balance and both totals under the total columns.`, 'Adding the balance columns to the total columns.'),
  card(15, 'c7', 'The column rule', 'Debit column: assets, expenses, losses and drawings. Credit column: liabilities, income, gains and capital.', `Drawings ${r(12000)} go in the debit column; Capital ${r(118000)} goes in the credit column.`, 'Putting Drawings beside Capital in the credit column.'),
  card(16, 'c7', 'Accounts that catch people out', 'Debit: Sales Returns, Discount Allowed, Opening Stock, Input GST. Credit: Purchases Returns, Discount Received, Bank Overdraft, Output GST, provisions. Closing stock is not listed until it is entered in the books.', `Bank Overdraft ${r(21000)} is a credit balance, because the firm owes that amount to the bank.`, 'Treating an overdraft as an asset, or listing closing stock with opening stock.'),
  card(17, 'c8', 'Errors that leave the totals equal', 'A transaction not journalised, a wrong amount in both journal columns, a wrong account named, an entry not posted at all, an entry posted twice to both accounts, and compensating errors.', `Repairs of ${r(4000)} debited to Machinery A/c: still ${r(4000)} on the debit side, so the totals agree.`, 'Thinking an agreed trial balance is conclusive proof.'),
  card(18, 'c8', 'Errors that make the totals differ', 'One side posted and the other not, a side posted wrongly, a wrong amount on one side, a casting error, a balance left out or put in the wrong column.', `A credit of ${r(7000)} posted to the debit side: the debit total is higher by ${r(14000)}.`, 'Counting a wrong-side error once rather than twice.'),
  card(19, 'c9', 'Suspense Account', 'A temporary account that takes an untraced difference, in the short column, so that the financial statements can be prepared on time. The trial balance so tallied is an adjusted trial balance.', `Dr ${r(480000)}, Cr ${r(481500)}: Suspense A/c ${r(1500)} in the debit column.`, 'Putting it in the bigger column, or thinking it corrects the errors.'),
];

// ---------------------------------------------------------------- hand-written questions

const handwritten: Question[] = [
  {
    id: 'hw:A04:01',
    templateId: HW,
    topicId: T,
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nTo see one customer’s dealings gathered together, open the journal; to see the day’s entries in date order, open the ledger.` },
    conventions: [],
    hints: ['Which book is written first, as things happen?'],
    working: [{ title: 'Check the statement', text: 'The journal is in date order; the ledger is arranged by account.' }],
    explanation: 'False. The two descriptions are the wrong way round.',
    answer: false,
    reason: 'The journal records transactions in date order, and the ledger arranges them by account.',
    errors: [{ value: true, mistake: 'Swapped the two books.', why: 'The journal is the book of original entry, so it runs by date.', key: true }],
  },
  {
    id: 'hw:A04:02',
    templateId: HW,
    topicId: T,
    conceptId: 'c8',
    kind: 'tf',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA sale of ${r(16000)} on credit to Harish Gupta was journalised correctly, but it was not posted to either account. The trial balance will still agree.` },
    conventions: ['Apart from this error, the books are correct.'],
    hints: ['Which totals change when neither account is posted?'],
    working: [{ title: 'Check the statement', text: `Neither the debit nor the credit of ${r(16000)} reached the ledger, so both totals are short by the same amount.` }],
    explanation: 'True. An entry not posted at all leaves both totals short equally.',
    answer: true,
    reason: 'With neither side posted, both totals are short by the same amount, so they still agree.',
    errors: [{ value: false, mistake: 'Thought any posting error shows in the totals.', why: 'Only a one-sided error separates the totals.', key: true }],
  },
  {
    id: 'hw:A04:03',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'In which group does a Bank Overdraft balance fall in the trial balance?' },
    conventions: [],
    hints: ['Who owes whom?'],
    working: [{ title: 'Classify', text: 'An overdraft is money the firm owes to the bank, so it is a liability and a credit balance.' }],
    explanation: 'An overdraft is a liability, so it goes in the credit column.',
    options: [
      { id: 'a', text: 'A liability, in the credit column' },
      { id: 'b', text: 'An asset, in the debit column' },
      { id: 'c', text: 'An expense, in the debit column' },
      { id: 'd', text: 'An income, in the credit column' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated every bank balance as an asset.', why: 'A positive bank balance is an asset; an overdraft is owed to the bank.', key: true },
      { value: 'c', mistake: 'Treated it as the interest on the overdraft.', why: 'The balance is the debt itself.' },
      { value: 'd', mistake: 'Took the column right for the wrong reason.', why: 'The overdraft is a liability; no income has been earned.' },
    ],
  },
  {
    id: 'hw:A04:04',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `Gill Wholesalers’ account in the firm’s ledger opens with a credit balance of ${r(18000)}. In the month, goods of ${r(42000)} are bought on credit and ${r(35000)} is paid. What is the closing credit balance?` },
    conventions: [WHOLE_ANSWER],
    hints: ['Add what was owed and what was bought.', 'Take off what was paid.'],
    working: [{ title: 'Balance', text: `${r(18000)} + ${r(42000)} - ${r(35000)} = ${r(25000)}` }],
    explanation: `The credit side totals ${r(60000)} and the debit side ${r(35000)}, leaving ${r(25000)} owed.`,
    unit: 'rupees',
    answer: 25000,
    tolerance: 0,
    display: r(25000),
    errors: [
      { value: 60000, mistake: 'Gave the credit total.', why: 'The payment has to come off.', key: true },
      { value: 7000, mistake: 'Left out the opening balance.', why: 'The opening balance was owed as well.' },
    ],
  },
  {
    id: 'hw:A04:05',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 3,
    prompt: {
      text: 'The ledger of Lata Footwear shows the balances below. The Sundry Creditors balance is missing. What must it be for the trial balance to agree?',
      tables: [
        {
          caption: 'Ledger balances',
          head: ['Ledger account', 'Balance ₹'],
          rows: [
            ['Capital', r(150000)],
            ['Drawings', r(18000)],
            ['Sales', r(275000)],
            ['Purchases', r(205000)],
            ['Sales Returns', r(5000)],
            ['Sundry Debtors', r(62000)],
            ['Furniture', r(120000)],
            ['Cash in Hand', r(9000)],
            ['Rent', r(30000)],
          ],
        },
      ],
    },
    conventions: ['These are all the other ledger balances.', 'The trial balance is prepared by the balance method.', WHOLE_ANSWER],
    hints: ['Total the debit balances.', 'Sundry Creditors is the credit needed to make the columns equal.'],
    working: [
      { title: 'Debits', text: `${r(18000)} + ${r(205000)} + ${r(5000)} + ${r(62000)} + ${r(120000)} + ${r(9000)} + ${r(30000)} = ${r(449000)}` },
      { title: 'Other credits', text: `${r(150000)} + ${r(275000)} = ${r(425000)}` },
      { title: 'Creditors', text: `${r(449000)} - ${r(425000)} = ${r(24000)}` },
    ],
    explanation: `The debits total ${r(449000)} and the other credits ${r(425000)}, so creditors are ${r(24000)}.`,
    unit: 'rupees',
    answer: 24000,
    tolerance: 0,
    display: r(24000),
    errors: [
      { value: 14000, mistake: 'Treated Sales Returns as a credit.', why: 'Sales Returns are a debit balance; the slip takes ₹ 5,000 off the debits and adds it to the other credits.', key: true },
      { value: 6000, mistake: 'Left Drawings out of the debits.', why: 'Drawings are a ledger balance and a debit, so they belong in the total.' },
    ],
  },
  {
    id: 'hw:A04:06',
    templateId: HW,
    topicId: T,
    conceptId: 'c9',
    kind: 'numeric',
    difficulty: 'medium',
    marks: 2,
    prompt: { text: `A trial balance shows a debit total of ${r(612300)} and a credit total of ${r(614000)}, and every balance is in its proper column. The error cannot be found in time. What amount is entered in the Suspense Account?` },
    conventions: ['All ledger balances, including cash and bank, have been transferred.', WHOLE_ANSWER],
    hints: ['The Suspense Account takes the difference between the totals.'],
    working: [{ title: 'Difference', text: `${r(614000)} - ${r(612300)} = ${r(1700)}, in the debit column, which is short` }],
    explanation: `The debit column is short by ${r(1700)}, so a Suspense Account of that amount makes both totals ${r(614000)}.`,
    unit: 'rupees',
    answer: 1700,
    tolerance: 0,
    display: r(1700),
    errors: [
      { value: 850, mistake: 'Took half the difference.', why: 'The whole difference is parked in one column.', key: true },
      { value: 3400, mistake: 'Doubled the difference.', why: 'Doubling applies when a balance moves columns; here only one column is short.' },
    ],
  },
  {
    id: 'hw:A04:07',
    templateId: HW,
    topicId: T,
    conceptId: 'c3',
    kind: 'format',
    difficulty: 'medium',
    marks: 4,
    prompt: {
      text: `In the ledger of Yusuf Crockery, Krishna Enterprises A/c has an opening credit balance of ${r(22000)} on 1 July. Post the entries below to this account and balance it on 31 July.`,
      tables: [
        {
          caption: 'Journal entries',
          head: ['Date', 'Account debited', 'Account credited', 'Amount ₹'],
          rows: [
            ['5 July', 'Purchases A/c', 'Krishna Enterprises A/c', r(48000)],
            ['16 July', 'Krishna Enterprises A/c', 'Bank A/c', r(21500)],
            ['16 July', 'Krishna Enterprises A/c', 'Discount Received A/c', r(500)],
            ['27 July', 'Krishna Enterprises A/c', 'Purchases Returns A/c', r(3000)],
          ],
        },
      ],
    },
    conventions: ['The journal entries shown are correct.', 'Balance the account at the end of the period and bring the balance down.', 'The opening balance is already entered as a given row.', WHOLE],
    hints: ['Credits to this account go on its credit side as By.', 'The credit side will be the bigger one here.'],
    working: [
      { title: 'Totals', text: `Credit side ${r(70000)}; debit side so far ${r(25000)}` },
      { title: 'Balance', text: `${r(70000)} - ${r(25000)} = ${r(45000)}, carried down on the debit side` },
    ],
    explanation: `The firm still owes ${r(45000)}, which is a credit balance brought down on 1 August.`,
    title: 'Krishna Enterprises A/c',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: ['By Purchases A/c', 'To Bank A/c', 'To Discount Received A/c', 'To Purchases Returns A/c', 'To Balance c/d', 'By Balance c/d', 'Total', 'By Balance b/d', 'To Balance b/d'],
    answer: [
      { label: 'By Balance b/d', cells: [null, 22000], given: true },
      { label: 'By Purchases A/c', cells: [null, 48000] },
      { label: 'To Bank A/c', cells: [21500, null] },
      { label: 'To Discount Received A/c', cells: [500, null] },
      { label: 'To Purchases Returns A/c', cells: [3000, null] },
      { label: 'To Balance c/d', cells: [45000, null] },
      { label: 'Total', cells: [70000, 70000], subtotal: true },
      { label: 'By Balance b/d', cells: [null, 45000] },
    ],
    alternatives: { 'To Balance c/d': ['To Balance carried down'], 'By Balance b/d': ['By Balance brought down'], Total: ['Totals'] },
    errors: [{ value: 'By Balance c/d', mistake: 'Wrote the balance carried down on the credit side.', why: 'The credit side is the bigger one, so the line goes on the debit side.', key: true }],
  },
  {
    id: 'hw:A04:08',
    templateId: HW,
    topicId: T,
    conceptId: 'c7',
    kind: 'format',
    difficulty: 'medium',
    marks: 5,
    prompt: {
      text: 'Prepare the trial balance of Revathi Silks on 31 March 2026 from the ledger balances below.',
      tables: [
        {
          caption: 'Ledger balances',
          head: ['Ledger account', 'Balance ₹'],
          rows: [
            ['Capital', r(200000)],
            ['Drawings', r(24000)],
            ['Purchases', r(310000)],
            ['Sales', r(395000)],
            ['Purchases Returns', r(6000)],
            ['Discount Allowed', r(3000)],
            ['Sundry Debtors', r(71000)],
            ['Sundry Creditors', r(49000)],
            ['Cash at Bank', r(52000)],
            ['Machinery', r(150000)],
            ['Interest Received', r(4000)],
            ['Salaries', r(44000)],
          ],
        },
      ],
    },
    conventions: ['The trial balance is prepared by the balance method.', 'These are all the ledger balances.', WHOLE],
    hints: ['Name each balance: asset, liability, income, expense, gain or loss.', 'Each column should total the same.'],
    working: [
      { title: 'Debit column', text: `Drawings, Purchases, Discount Allowed, Sundry Debtors, Cash at Bank, Machinery and Salaries: ${r(654000)}` },
      { title: 'Credit column', text: `Capital, Sales, Purchases Returns, Sundry Creditors and Interest Received: ${r(654000)}` },
    ],
    explanation: `Each column totals ${r(654000)}.`,
    title: 'Trial balance on 31 March 2026',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: ['Capital', 'Drawings', 'Purchases', 'Sales', 'Purchases Returns', 'Discount Allowed', 'Sundry Debtors', 'Sundry Creditors', 'Cash at Bank', 'Machinery', 'Interest Received', 'Salaries', 'Closing Stock', 'Total'],
    answer: [
      { label: 'Capital', cells: [null, 200000] },
      { label: 'Drawings', cells: [24000, null] },
      { label: 'Purchases', cells: [310000, null] },
      { label: 'Sales', cells: [null, 395000] },
      { label: 'Purchases Returns', cells: [null, 6000] },
      { label: 'Discount Allowed', cells: [3000, null] },
      { label: 'Sundry Debtors', cells: [71000, null] },
      { label: 'Sundry Creditors', cells: [null, 49000] },
      { label: 'Cash at Bank', cells: [52000, null] },
      { label: 'Machinery', cells: [150000, null] },
      { label: 'Interest Received', cells: [null, 4000] },
      { label: 'Salaries', cells: [44000, null] },
      { label: 'Total', cells: [654000, 654000], subtotal: true },
    ],
    alternatives: { Total: ['Totals'], Capital: ['Capital A/c'] },
    errors: [{ value: 'Drawings', mistake: 'Put Drawings in the credit column beside Capital.', why: 'Drawings reduce what the firm owes the owner, so they are a debit.', key: true }],
  },
  {
    id: 'hw:A04:09',
    templateId: HW,
    topicId: T,
    conceptId: 'c4',
    kind: 'entry',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `On 31 March 2026, Advertisement A/c shows a debit balance of ${r(27500)}. Pass the entry that closes this account for the year.` },
    conventions: ['The financial year ends on 31 March.', WHOLE],
    hints: ['To clear a debit balance, credit the account.'],
    working: [{ title: 'Close', text: `Advertisement is nominal, so ${r(27500)} moves to the Profit and Loss Account.` }],
    explanation: `Debit Profit and Loss A/c and credit Advertisement A/c with ${r(27500)}; the account then stands at nil.`,
    accounts: ['Profit and Loss A/c', 'Advertisement A/c', 'Capital A/c', 'Bank A/c'],
    answer: [
      { account: 'Profit and Loss A/c', side: 'dr', amount: 27500 },
      { account: 'Advertisement A/c', side: 'cr', amount: 27500 },
    ],
    narration: 'Being Advertisement A/c transferred to the Profit and Loss Account.',
    errors: [
      {
        value: [
          { account: 'Advertisement A/c', side: 'dr', amount: 27500 },
          { account: 'Profit and Loss A/c', side: 'cr', amount: 27500 },
        ],
        mistake: 'Reversed the entry.',
        why: 'That doubles the balance instead of clearing it.',
        key: true,
      },
    ],
  },
  {
    id: 'hw:A04:10',
    templateId: HW,
    topicId: T,
    conceptId: 'c5',
    kind: 'long',
    difficulty: 'medium',
    marks: 5,
    prompt: { text: 'After balancing the ledger, an accountant draws up a list of the balances. Explain what this statement is, the three purposes it serves and how it is laid out.' },
    conventions: [],
    hints: ['Define it first.', 'Three objectives, then the form.'],
    working: [{ title: 'Plan the answer', text: 'One point each: meaning, the three objectives, and the form.' }],
    explanation: 'A trial balance is a dated statement of ledger balances that tests accuracy, summarises the ledger and supports the financial statements.',
    steps: [
      { text: 'Meaning: a statement of ledger balances, debit and credit, on a particular date, prepared after posting.', marks: 1 },
      { text: 'First objective: it establishes the arithmetical accuracy of the books.', marks: 1 },
      { text: 'Second objective: financial statements are normally prepared from the agreed trial balance.', marks: 1 },
      { text: 'Third objective: it summarises the ledger, which need be opened only when detail is required.', marks: 1 },
      { text: 'Form: the date at the top, then serial number, name of account, debit amount and credit amount, with the two amount columns totalled.', marks: 1 },
    ],
  },
  {
    id: 'hw:A04:11',
    templateId: HW,
    topicId: T,
    conceptId: 'c2',
    kind: 'long',
    difficulty: 'medium',
    marks: 4,
    prompt: { text: 'A new clerk asks why the ledger counts as the main book when the journal is written first, and how entries reach it. Explain both.' },
    conventions: [],
    hints: ['Say what the ledger gives that the journal does not.', 'Then three rules.'],
    working: [{ title: 'Plan the answer', text: 'One point for the reason and one for each rule of posting.' }],
    explanation: 'The ledger holds all the accounts and gives each balance; posting keeps the journal side and names the other account.',
    steps: [
      { text: 'It holds all personal, real and nominal accounts and gives full information about each account and its balance.', marks: 1 },
      { text: 'A separate account is opened for each distinct account, and entries are posted to their own accounts.', marks: 1 },
      { text: 'The word To is used on the debit side and By on the credit side; the words are a custom with no meaning of their own.', marks: 1 },
      { text: 'An account debited in the journal is debited in the ledger, with the reference to the account credited, and the same applies the other way round.', marks: 1 },
    ],
  },
  {
    id: 'hw:A04:12',
    templateId: HW,
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'Why is the balance method used more commonly than the total method?' },
    conventions: [],
    hints: ['What do the financial statements need from each account?'],
    working: [{ title: 'Why', text: 'The financial statements use the net balance of each account, and the balance method gives that directly.' }],
    explanation: 'The balance method gives the net figures that the financial statements need, so the statement can be used directly.',
    options: [
      { id: 'a', text: 'It finds more kinds of error' },
      { id: 'b', text: 'It gives the net balances the financial statements need' },
      { id: 'c', text: 'It saves the time needed to balance the accounts' },
      { id: 'd', text: 'It alone gives columns that agree' },
    ],
    answer: 'b',
    errors: [
      { value: 'c', mistake: 'Gave the advantage of the total method.', why: 'It is the total method that saves balancing the accounts first.', key: true },
      { value: 'a', mistake: 'Thought the method changes what is found.', why: 'Both test only whether debits equal credits.' },
      { value: 'd', mistake: 'Thought only one method agrees.', why: 'Under double entry the columns agree by either method.' },
    ],
  },
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Ledger', definition: 'A book holding all the accounts of a business, also called the principal book of accounts.' },
  { term: 'Posting', definition: 'Moving each journal debit and credit to its own account in the ledger.' },
  { term: 'Journal folio', definition: 'The column of a ledger account showing the journal page of the entry.' },
  { term: 'Balancing', definition: 'Totalling both sides of an account and finding the difference, which is the balance.' },
  { term: 'Balance c/d', definition: 'Balance carried down: the balance written on the smaller side so that both sides total the same.' },
  { term: 'Balance b/d', definition: 'Balance brought down: the same amount written on the other side as the opening balance of the next period.' },
  { term: 'Nominal account', definition: 'An account of an income, expense, gain or loss, closed at the year end to the Profit and Loss Account.' },
  { term: 'Trial balance', definition: 'A statement of the ledger balances on a particular date, showing debits and credits in separate columns.' },
  { term: 'Compensating errors', definition: 'Errors that cancel each other in the totals, so that the trial balance still agrees.' },
  { term: 'Error of principle', definition: 'An error of treatment, such as debiting an asset bought to an expense account, which leaves the totals equal.' },
  { term: 'Suspense Account', definition: 'A temporary account that holds an untraced difference in the trial balance.' },
  { term: 'Adjusted trial balance', definition: 'A trial balance whose totals have been made to agree by transferring the difference to a Suspense Account.' },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: from journal to trial balance'),
  cardsLevel(T, 2, 'Cards: ledger, balancing and the trial balance'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 8, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 3) }),
  questionLevel(T, 4, 'practice', 'First balances and a first trial balance', 7, 0.7, { kinds: ['numeric', 'format', 'entry'], difficulty: ['easy'], handwrittenIds: hw(4, 9) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'format'], difficulty: ['medium'], handwrittenIds: hw(2, 6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Posting, balancing and closing', 6, 0.7, {
    templateIds: ['A04.format-post-compound', 'A04.format-close-nominal', 'A04.num-missing-ledger'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 7, 'medium', 'Building and testing a trial balance', 8, 0.7, {
    templateIds: ['A04.format-tb-balances', 'A04.num-missing-capital', 'A04.mcq-misplaced', 'A04.num-tb-methods', 'A04.mcq-tb-effect', 'A04.num-suspense-residual'],
    handwrittenIds: hw(5, 8, 12),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 5, 0.7, { kinds: ['numeric', 'format'], difficulty: ['complex'] }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry', 'format'], difficulty: ['easy', 'medium', 'complex'] }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq', 'numeric', 'format'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length trial balances', 3, 0.6, {
    templateIds: ['A04.set-journal-to-tb', 'A04.format-tb-gst', 'A04.long-limits'],
    handwrittenIds: hw(10, 11),
  }),
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U2',
    unitTitle: 'Accounting Process',
    title: 'Ledger and trial balance',
    summary:
      'What the ledger is, posting journal entries, balancing an account and carrying balances forward, closing nominal accounts, the trial balance and its three methods, which column each balance takes, what an agreed trial balance does not prove, and the Suspense Account.',
    order: 4,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
