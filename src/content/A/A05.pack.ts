/**
 * A05 Subsidiary books and cash book including petty cash: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary).
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A05';
const HW = 'hw';
const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE = 'Give the answer in whole rupees.';
const NO_GST = 'Ignore GST.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Books of original entry',
    oneLiner: 'Similar transactions are grouped in their own book first, and the ledger is written up from those books.',
    links: ['c2', 'c4', 'c5'],
  },
  {
    id: 'c2',
    title: 'Purchases Book and Sales Book',
    oneLiner: 'These books take credit dealings in the goods the firm trades in, net of trade discount.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Returns books, debit notes and credit notes',
    oneLiner: 'Goods that come back or go back on credit have their own books, and notes confirm the amounts.',
    links: ['c2', 'c1'],
  },
  {
    id: 'c4',
    title: 'Bills books and the Journal proper',
    oneLiner: 'Bills received and issued have their own books; what no special book fits, such as the opening entry, stays in the Journal proper.',
    links: ['c1'],
  },
  {
    id: 'c5',
    title: 'Simple and two-column Cash Book',
    oneLiner: 'The Cash Book is both a book of first entry and the cash account; a discount column records cash discount.',
    links: ['c1', 'c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Three-column Cash Book',
    oneLiner: 'Discount, cash and bank columns sit together, with contra entries, cheques and overdrafts handled inside the Cash Book.',
    links: ['c5', 'c7', 'c9'],
  },
  {
    id: 'c7',
    title: 'Posting the Cash Book',
    oneLiner: 'Each party is posted with cash and discount together, and the discount totals go to their own accounts.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c8',
    title: 'Petty cash on the imprest system',
    oneLiner: 'A fixed sum pays for small items, and the amount spent is paid back at the end of each period.',
    links: ['c5'],
  },
  {
    id: 'c9',
    title: 'Debit and credit card sales',
    oneLiner: 'To the seller, a card sale is like a cash sale through the bank, and the bank’s commission is a selling expense.',
    links: ['c6'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A05:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `In one week Kiran Crockery Store sold plates on credit to Lodha Caterers for ${r(18000)} and on credit to Hotel Pearl for ${r(12500)}, sold cups for cash for ${r(4000)}, and sold an old shop counter on credit for ${r(3000)}. Find the total of the Sales Book for the week.`,
    },
    conventions: ['The store deals in crockery.', 'Amounts are net of any trade discount.', NO_GST, WHOLE],
    hints: ['Which of these are credit sales of crockery?', 'Add only those.'],
    working: [{ title: 'Sales Book', text: `${r(18000)} + ${r(12500)} = ${r(30500)}` }],
    explanation: `The cash sale goes to the Cash Book and the old counter to the Journal proper. The Sales Book total is ${r(30500)}.`,
    unit: 'rupees',
    answer: 30500,
    tolerance: 0,
    display: r(30500),
    errors: [
      { value: 34500, mistake: 'Included the cash sale.', why: 'Cash sales go to the Cash Book.', key: true },
      { value: 33500, mistake: 'Included the old counter.', why: 'The store deals in crockery, not counters, so this sale goes to the Journal proper.' },
      { value: 37500, mistake: 'Included every sale.', why: 'The Sales Book takes only credit sales of goods dealt in.' },
    ],
  },
  {
    id: 'lesson:A05:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Kiran Crockery Store deposits ${r(10000)} of office cash into the bank, the amount is entered on both sides of its three-column Cash Book.` },
    conventions: [],
    hints: ['Which two accounts change?', 'Are both of them inside the Cash Book?'],
    working: [{ title: 'Check the statement', text: 'Bank column on the debit side and cash column on the credit side: this is a contra entry.' }],
    explanation: 'True. Both cash and bank are inside the Cash Book, so one amount goes on each side, marked C.',
    answer: true,
    reason: 'Cash and bank are both inside the Cash Book, so the bank column is debited and the cash column credited, in a contra entry marked C.',
    errors: [{ value: false, mistake: 'Thought a deposit needs only one entry.', why: 'Both cash and bank change, so both columns change.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Kiran Crockery Store’s busy counter**',
      'Kiran runs a crockery store in Nagpur. Every day there are dozens of events: plates sold to a caterer who will pay next month, cups bought on credit from a supplier, cash sales at the counter, a cheque paid for rent.',
      'At first Kiran writes everything, one line after another, in one journal. Soon the journal is thick, only one person can write in it at a time, and a simple question such as “how much did we sell on credit this month?” means reading every page.',
      'So Kiran buys a few more registers. One is for credit sales, one for credit purchases, one for goods that come back, and one for money. Each kind of event now has its own home. These registers are the **subsidiary books**, also called **books of original entry**, because a transaction is first written there. Nothing about double entry changes: every amount still reaches a debit and a credit in the ledger.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Where each transaction goes first',
      head: ['Book', 'What it takes', 'What stays out'],
      rows: [
        ['Purchases Book', 'Credit purchases of goods dealt in or materials', 'Cash purchases; assets bought on credit'],
        ['Sales Book', 'Credit sales of goods dealt in', 'Cash sales; assets sold on credit'],
        ['Purchases Returns Book', 'Goods bought on credit, sent back', 'Goods bought for cash and refunded; assets'],
        ['Sales Returns Book', 'Goods sold on credit, sent back by customers', 'Cash refunds'],
        ['Bills Receivable Book', 'Bills and notes received', 'Dishonour of a bill'],
        ['Bills Payable Book', 'Bills and notes issued', 'Dishonour of a bill'],
        ['Cash Book', 'All cash and bank receipts and payments', 'Anything with no cash or bank movement'],
        ['Journal proper', 'Whatever no book above fits', '—'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why “goods dealt in” decides so much**',
      'A chair is goods for a furniture dealer and an asset for a crockery store. The Purchases Book and Sales Book are about the firm’s own trade, so always ask what the firm deals in before choosing a book.',
      'The Journal proper does not disappear. It takes the **opening entry** that starts a new year’s books, closing, adjusting, transfer and rectifying entries, and events such as a bill dishonoured, a customer’s debt written off or goods lost by fire.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: an invoice in the Purchases Book, then posting',
    steps: [
      {
        title: 'The facts',
        md: `Kiran buys 50 dinner sets at ${r(900)} each and 100 mugs at ${r(120)} each on credit from Vaidya Potteries, less 10% trade discount.`,
      },
      { title: 'Details column', md: `${r(45000)} + ${r(12000)} = ${r(57000)}` },
      { title: 'Trade discount', md: `${r(57000)} × 10% = ${r(5700)}. This comes off inside the Purchases Book, and no ledger account records it.` },
      { title: 'Amount column', md: `${r(57000)} − ${r(5700)} = ${r(51300)}` },
      {
        title: 'Posting',
        md: `Vaidya Potteries A/c is credited with ${r(51300)}. At the month end the total of the Purchases Book is debited to Purchases A/c. Credits to suppliers and the debit to purchases are equal, so double entry is complete. The Sales Book works the same way, with customers debited and Sales A/c credited. If GST is charged, trade discount comes off first, and GST has its own columns.`,
      },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**The Cash Book: a book and an account at once**',
      'The Cash Book is a book of first entry, so it is subsidiary. It also is the cash account and the bank account, because its balances go straight to the trial balance, so it is a principal book too.',
      '• **Simple**: one amount column on each side. Receipts on the debit side, payments on the credit side.',
      '• **Two-column**: adds a discount column or a bank column.',
      '• **Three-column**: discount, cash and bank.',
      '',
      '**Cash discount** is earned by paying early and is recorded, in the discount columns. **Trade discount** is a price cut on the invoice and is never recorded in a ledger account. Discount columns are totalled, not balanced: the debit-side total goes to the debit of Discount Allowed A/c, and the credit-side total to the credit of Discount Received A/c. A customer is credited with cash and discount together.',
      '',
      '**Inside the three-column book.** A deposit of office cash or a withdrawal for office use is a **contra entry**: one amount on each side, marked C, with no ledger posting. The receiver is debited and the giver credited. A withdrawal for personal use is not contra; it goes against Drawings A/c. A customer’s dishonoured cheque goes on the credit side of the bank column. A post-dated cheque waits until its date. A cheque endorsed on the day it is received stays out of the Cash Book and is journalised. An overdraft is a credit balance: if the credit side is larger, the balance is written on the debit side as To Balance c/d.',
      '',
      '**Starting up, and cheques first treated as cash.** A new business enters the owner’s money as To Capital A/c; a running business opens with To Balance b/d. Cheques received normally go straight to the bank column. If a question says cheques are treated as cash first, they go to the cash column, and paying them into the bank is then a contra entry.',
      '',
      '**Card sales** go straight to the bank column, because the seller treats them like cash sales. The commission the bank charges is a selling expense.',
    ].join('\n'),
  },
  {
    type: 'example',
    title: 'Petty cash on the imprest system',
    md: `Small items such as postage and auto fares would clutter the Cash Book, so Kiran gives a petty cashier a fixed sum, the **imprest**, say ${r(5000)}. In a fortnight the cashier spends ${r(3450)} and holds vouchers for it, with ${r(1550)} left in hand. The main cashier pays back exactly ${r(3450)}, restoring ${r(5000)}. Each analysis column total is debited to its own expense account and Petty Cash A/c is credited. The balance in hand is an asset, shown as part of cash.`,
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A05.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Subsidiary books (books of original entry)', 'Separate books for each class of transaction, in which a transaction is first recorded and from which the ledger is written up. Double entry is unchanged. They allow division of work, build skill, save time, group information and make checking easier.', `A credit sale of ${r(9000)} is written in the Sales Book and then posted to the customer’s account.`, 'Thinking subsidiary books replace double entry.'),
  card(2, 'c1', 'Principal books and subsidiary books', 'Principal books supply the figures for the trial balance and financial statements: the ledger and the Cash Book. Subsidiary books are where transactions are first recorded. The Cash Book is both.', `A closing cash balance of ${r(12000)} goes straight from the Cash Book to the trial balance.`, 'Calling the Cash Book only a subsidiary book.'),
  card(3, 'c2', 'Purchases Book', 'Takes credit purchases of goods dealt in or materials. Cash purchases go to the Cash Book, and assets bought on credit to the Journal proper. Suppliers are credited one by one, and the total is debited to Purchases A/c.', `A grocer buys rice on credit for ${r(40000)}: Purchases Book. The same grocer buys a weighing machine on credit for ${r(8000)}: Journal proper.`, 'Entering office assets or cash purchases in the Purchases Book.'),
  card(4, 'c2', 'Sales Book', 'Takes credit sales of goods dealt in, net of trade discount. Customers are debited one by one, and the total is credited to Sales A/c. With GST, trade discount comes off first, freight on the invoice is added, and GST is shown in its own columns.', `List value ${r(50000)}, 10% trade discount, so ${r(45000)} is entered.`, 'Entering the list price, or adding cash sales.'),
  card(5, 'c2', 'GST columns in the books', 'The Sales Book carries output CGST, SGST or IGST columns, and the Purchases Book carries input columns. Each column total goes to its own GST account; the party is posted with the invoice total.', `Goods ${r(20000)} plus CGST and SGST at 9% each: Purchases A/c ${r(20000)}, Input CGST A/c ${r(1800)}, Input SGST A/c ${r(1800)}, supplier ${r(23600)}.`, 'Debiting the whole invoice value to Purchases A/c.'),
  card(6, 'c3', 'Sales Returns Book (Returns Inward Book)', 'Records goods sent back by customers. Customers are credited; the total is debited to Sales Returns A/c, the usual separate account, though it may go to Sales A/c itself. The firm issues a credit note to the customer.', `A customer returns goods worth ${r(3500)}: Sales Returns A/c Dr, customer Cr.`, 'Mixing up inward and outward returns.'),
  card(7, 'c3', 'Purchases Returns Book (Returns Outward Book)', 'Records goods sent back to suppliers. Suppliers are debited; the total is credited to Purchases Returns A/c, the usual separate account, though it may go to Purchases A/c itself. The firm sends a debit note. Goods bought for cash and refunded, and returned assets, stay out of this book.', `Goods worth ${r(6000)} go back on credit: supplier Dr, Purchases Returns A/c Cr, debit note sent.`, 'Entering a cash refund or a returned office asset in the Purchases Returns Book.'),
  card(8, 'c4', 'Bills Receivable Book and Bills Payable Book', 'If notes or bills are frequent, those received go to the Bills Receivable Book and those issued to the Bills Payable Book. Dishonour of a bill goes to the Journal proper.', `A customer gives a promissory note for ${r(25000)}: Bills Receivable Book. If it is dishonoured: Journal proper.`, 'Recording a dishonour in the bills book.'),
  card(9, 'c4', 'Journal proper', 'Takes whatever no special book fits: opening, closing, adjusting, transfer and rectifying entries, dishonour of bills, credit purchases of assets, allowances after invoicing, bad debts and loss by fire.', `A machine bought on credit for ${r(90000)}: Machinery A/c Dr, supplier Cr, in the Journal proper.`, 'Thinking the journal is not needed once subsidiary books are kept.'),
  card(10, 'c4', 'Opening entry', 'At the start of a new year the opening balances are journalised: assets are debited, liabilities credited, and capital, the excess of assets over liabilities, credited.', `Assets ${r(300000)}, creditors ${r(80000)}: assets Dr ${r(300000)}; creditors Cr ${r(80000)}; Capital A/c Cr ${r(220000)}.`, 'Crediting capital with total assets and forgetting the liabilities.'),
  card(11, 'c5', 'Trade discount and cash discount', 'Trade discount is a price cut on the invoice and is not recorded in any ledger account. Cash discount rewards early payment and is recorded: Discount Allowed A/c for the seller, Discount Received A/c for the buyer.', `List ${r(10000)}, 10% trade, 2% cash: sales ${r(9000)}, discount allowed ${r(180)}, cash ${r(8820)}.`, 'Working out cash discount on the list price.'),
  card(12, 'c5', 'Balancing a Cash Book', 'Cash and bank columns are balanced. Discount columns are only totalled. The cash column never shows a credit balance, since no more cash can be paid than is held.', `Receipts ${r(30000)}, payments ${r(21000)}: By Balance c/d ${r(9000)}, then To Balance b/d ${r(9000)}.`, 'Balancing the discount columns.'),
  card(13, 'c6', 'Contra entry', 'A movement between cash and bank, or between two bank accounts. The receiver is debited and the giver credited, both inside the Cash Book, marked C, with no ledger posting.', `Cash ${r(15000)} deposited: bank column on the debit side, cash column on the credit side.`, 'Treating a withdrawal for personal use as contra.'),
  card(14, 'c6', 'Cheques in the Cash Book', 'A customer’s dishonoured cheque goes on the credit side of the bank column. The firm’s own cheque that is not paid goes on the debit side. A post-dated cheque is entered on its date. A cheque endorsed on the day received stays out of the Cash Book and is journalised; one already entered and endorsed later goes on the credit side of the column it entered. If cheques are treated as cash first, banking them is a contra entry.', `A cheque of ${r(8000)} from a customer bounces: By customer’s A/c in the bank column.`, 'Entering a post-dated cheque on the date of receipt.'),
  card(15, 'c6', 'Overdraft in the Cash Book', 'An opening overdraft is on the credit side of the bank column. If the credit side is larger at the end, the balance is written on the debit side as To Balance c/d, then brought down on the credit side.', `Bank debit side ${r(40000)}, credit side ${r(46000)}: To Balance c/d ${r(6000)}, overdraft.`, 'Writing the overdraft on the credit side as By Balance c/d.'),
  card(16, 'c7', 'Posting the Cash Book', 'From the debit side, credit each account named, including discount allowed. From the credit side, debit each account named, including discount received. The discount totals then go to their own accounts, or to the two sides of one Discount A/c if the firm keeps a single account.', `A customer pays ${r(9800)} with ${r(200)} discount: credit the customer with ${r(10000)}.`, 'Posting the customer with cash only.'),
  card(17, 'c8', 'Imprest system of petty cash', 'A fixed sum is given for a period, and the amount spent is paid back at its end, supported by vouchers. The petty cashier receives cash only from the main cashier. Benefits: saves the chief cashier’s time, saves work in the Cash Book and ledger, and controls small payments.', `Imprest ${r(4000)}, spent ${r(3100)}, left ${r(900)}: reimbursement ${r(3100)}.`, 'Paying back the balance in hand.'),
  card(18, 'c8', 'Posting the Petty Cash Book', 'Petty Cash A/c is debited when money is handed over and credited with total payments. Each analysis column is debited to its own expense account. The balance is an asset, shown as part of cash.', `Postage ${r(300)} and conveyance ${r(500)}: Postage A/c Dr, Conveyance A/c Dr, Petty Cash A/c Cr ${r(800)}.`, 'Crediting Cash A/c for payments made from petty cash.'),
  card(19, 'c9', 'Sales through debit and credit cards', 'To the seller, a card sale is equivalent to a cash sale. Bank A/c Dr, Sales A/c Cr with the full amount. The commission is a selling expense: Commission A/c Dr, Bank A/c Cr.', `Card sales ${r(50000)} with 2% commission: Sales ${r(50000)}, commission ${r(1000)}, net bank ${r(49000)}.`, 'Recording sales net of commission.'),
];

// ---------------------------------------------------------------- hand-written questions

const base = (n: number, conceptId: string, difficulty: Question['difficulty'], marks: number) => ({
  id: `hw:A05:${String(n).padStart(2, '0')}`,
  templateId: HW,
  topicId: T,
  conceptId,
  difficulty,
  marks,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nSunrise Bakery bought a new oven on credit for its kitchen. The oven is entered in the Purchases Book.` },
    conventions: ['The bakery deals in bread and cakes.'],
    hints: ['Does the bakery deal in ovens?', 'What does the Purchases Book take?'],
    working: [{ title: 'Check the statement', text: 'An oven is an asset of a bakery, so a credit purchase of it goes to the Journal proper.' }],
    explanation: 'False. The Purchases Book takes only credit purchases of goods dealt in or materials; an asset bought on credit is journalised.',
    answer: false,
    reason: 'The oven is an asset and not goods the bakery deals in, so its credit purchase goes to the Journal proper.',
    errors: [{ value: true, mistake: 'Thought every credit purchase goes to the Purchases Book.', why: 'The Purchases Book takes only the goods dealt in or materials.', key: true }],
  },
  {
    ...base(2, 'c6', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nNo posting to any ledger account is needed for a contra entry in a three-column Cash Book.` },
    conventions: [],
    hints: ['Where do the two sides of a contra entry sit?', 'The Cash Book itself is the cash and bank accounts.'],
    working: [{ title: 'Check the statement', text: 'Both the debit and the credit are inside the Cash Book.' }],
    explanation: 'True. The double entry is complete inside the Cash Book, so nothing more is posted; C in the folio column marks this.',
    answer: true,
    reason: 'Both sides of a contra entry are in the Cash Book, which is itself the cash and bank accounts, so the double entry is already complete.',
    errors: [{ value: false, mistake: 'Thought every Cash Book entry is posted to the ledger.', why: 'A contra entry has both its sides in the Cash Book.', key: true }],
  },
  {
    ...base(3, 'c8', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nOn the imprest system, the reimbursement paid to the petty cashier is equal to the balance left in hand.` },
    conventions: [],
    hints: ['What brings the cashier back to the fixed sum?'],
    working: [{ title: 'Check the statement', text: 'Balance in hand + amount spent = imprest, so the amount to pay back is the amount spent.' }],
    explanation: 'False. The reimbursement equals the amount spent, which restores the fixed sum.',
    answer: false,
    reason: 'The reimbursement equals the amount spent in the period, which brings the petty cashier back to the fixed sum.',
    errors: [{ value: true, mistake: 'Paid back the balance instead of the spending.', why: 'The balance is what the cashier still holds.', key: true }],
  },
  {
    ...base(4, 'c1', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Lalita Sarees, a saree dealer, keeps all the subsidiary books. Lalita Sarees sells sarees to a walk-in customer for cash. Where is this sale first recorded?' },
    conventions: [],
    hints: ['Was the sale on credit?'],
    working: [{ title: 'Book', text: 'Cash came in, so the Cash Book records it.' }],
    explanation: 'All cash received goes through the Cash Book; the Sales Book takes credit sales only.',
    options: [
      { id: 'a', text: 'Sales Book' },
      { id: 'b', text: 'Cash Book' },
      { id: 'c', text: 'Journal proper' },
      { id: 'd', text: 'Sales Returns Book' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Put a cash sale in the Sales Book.', why: 'The Sales Book takes credit sales only.', key: true },
      { value: 'c', mistake: 'Journalised a cash receipt.', why: 'All cash received goes through the Cash Book.' },
      { value: 'd', mistake: 'Chose a returns book for a sale.', why: 'Nothing came back here.' },
    ],
  },
  {
    ...base(5, 'c5', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Rajat Mehra owes Devi Fabrics ${r(20000)} and clears the debt by paying ${r(19600)} in cash, with a cash discount allowed. How is this entered in the two-column Cash Book (discount and cash) of Devi Fabrics?` },
    conventions: [NO_GST],
    hints: ['Cash in goes on the debit side.', 'Debt less cash gives the discount.'],
    working: [{ title: 'Discount', text: `${r(20000)} − ${r(19600)} = ${r(400)}` }],
    explanation: `The actual cash goes in the cash column; the ${r(400)} goes in the discount column of the same side. Both are later posted to the credit of Rajat Mehra.`,
    options: [
      { id: 'a', text: `Debit side: cash ${r(19600)}, discount ${r(400)}` },
      { id: 'b', text: `Debit side: cash ${r(20000)}, no discount` },
      { id: 'c', text: `Credit side: cash ${r(19600)}, discount ${r(400)}` },
      { id: 'd', text: `Debit side: cash ${r(19600)}, no discount` },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Entered the debt in the cash column.', why: 'The cash column shows only actual cash received.' },
      { value: 'c', mistake: 'Put a receipt on the credit side.', why: 'Receipts go on the debit side.' },
      { value: 'd', mistake: 'Left out the discount.', why: 'The discount is recorded so that the customer’s account can be cleared in full.', key: true },
    ],
  },
  {
    ...base(6, 'c3', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Patel Paints returns damaged goods bought on credit to its supplier and sends a note with the goods. What is the note, and what happens in the books of Patel Paints?' },
    conventions: ['Returns are posted to a separate Purchases Returns A/c.'],
    hints: ['Whose account does Patel Paints change?', 'The note is named after that change.'],
    working: [{ title: 'Note', text: 'Patel Paints debits the supplier, so it sends a debit note.' }],
    explanation: 'The firm returning goods sends a debit note, debits the supplier and credits Purchases Returns A/c.',
    options: [
      { id: 'a', text: 'Debit note; supplier debited and Purchases Returns A/c credited' },
      { id: 'b', text: 'Credit note; supplier debited and Purchases Returns A/c credited' },
      { id: 'c', text: 'Debit note; Purchases Returns A/c debited and supplier credited' },
      { id: 'd', text: 'Credit note; Purchases Returns A/c debited and supplier credited' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Named the wrong note.', why: 'The note is named after what the sender does: Patel Paints debits the supplier.', key: true },
      { value: 'c', mistake: 'Reversed the posting.', why: 'The firm owes the supplier less, so the supplier is debited.' },
      { value: 'd', mistake: 'Named the wrong note and reversed the posting.', why: 'The sender debits the supplier and sends a debit note.' },
    ],
  },
  {
    ...base(7, 'c2', 'easy', 2),
    kind: 'numeric',
    prompt: { text: `Rohit Glass House sold 40 glass tumbler sets at ${r(750)} each on credit to Hotel Sagar, at 10% trade discount, and offered a further 2% cash discount for payment within a week. What amount goes in the amount column of the Sales Book?` },
    conventions: [NO_GST, WHOLE],
    hints: ['Only one of the two discounts comes off in the Sales Book.'],
    working: [
      { title: 'List value', text: `40 × ${r(750)} = ${r(30000)}` },
      { title: 'After trade discount', text: `${r(30000)} − ${r(3000)} = ${r(27000)}` },
    ],
    explanation: `Cash discount is only an offer at this stage and is recorded in the Cash Book if earned. The Sales Book shows ${r(27000)}.`,
    unit: 'rupees',
    answer: 27000,
    tolerance: 0,
    display: r(27000),
    errors: [
      { value: 26460, mistake: 'Also took off the cash discount.', why: 'Cash discount arises only on early payment and goes through the Cash Book.', key: true },
      { value: 30000, mistake: 'Entered the list value.', why: 'Trade discount comes off in the Sales Book.' },
      { value: 26400, mistake: 'Took off 12% together.', why: 'Only the 10% trade discount comes off at the time of sale.' },
    ],
  },
  {
    ...base(8, 'c8', 'medium', 2),
    kind: 'numeric',
    prompt: { text: `The imprest of Amar Medicals is ${r(4500)}. At the end of the period the petty cashier holds ${r(640)}. How much is the reimbursement?` },
    conventions: ['Petty cash is kept on the imprest system.', WHOLE],
    hints: ['Find what was spent.'],
    working: [{ title: 'Spent', text: `${r(4500)} − ${r(640)} = ${r(3860)}` }],
    explanation: `The reimbursement equals the amount spent, ${r(3860)}, which brings the petty cash back to ${r(4500)}.`,
    unit: 'rupees',
    answer: 3860,
    tolerance: 0,
    display: r(3860),
    errors: [
      { value: 640, mistake: 'Paid the balance in hand.', why: 'The reimbursement equals what was spent.', key: true },
      { value: 4500, mistake: 'Paid the full imprest.', why: 'The cashier still holds part of the fixed sum.' },
      { value: 5140, mistake: 'Added the balance to the imprest.', why: 'That would leave too much with the cashier.' },
    ],
  },
  {
    ...base(9, 'c6', 'complex', 3),
    kind: 'numeric',
    prompt: {
      text: 'From the figures below for the bank column of a three-column Cash Book, find the closing overdraft.',
      tables: [{ head: ['Item', 'Amount'], rows: [['Opening overdraft', r(15000)], ['Office cash deposited into the bank', r(14000)], ['Cheques received and banked', r(25000)], ['Cheques issued and paid', r(31000)]] }],
    },
    conventions: [WHOLE],
    hints: ['The opening overdraft sits on the credit side.', 'Compare the two sides.'],
    working: [
      { title: 'Debit side', text: `${r(14000)} + ${r(25000)} = ${r(39000)}` },
      { title: 'Credit side', text: `${r(15000)} + ${r(31000)} = ${r(46000)}` },
      { title: 'Overdraft', text: `${r(46000)} − ${r(39000)} = ${r(7000)}` },
    ],
    explanation: `The credit side is larger by ${r(7000)}, so the closing overdraft is ${r(7000)}.`,
    unit: 'rupees',
    answer: 7000,
    tolerance: 0,
    display: r(7000),
    errors: [
      { value: 23000, mistake: 'Treated the opening overdraft as money in the bank.', why: 'An overdraft is owed to the bank, so it opens on the credit side.', key: true },
      { value: 21000, mistake: 'Left out the contra deposit.', why: 'A deposit still increases the bank column.' },
      { value: 35000, mistake: 'Treated the deposit as money out.', why: 'Cash deposited is a receipt in the bank column.' },
    ],
  },
  {
    ...base(10, 'c4', 'medium', 3),
    kind: 'entry',
    prompt: {
      text: 'On 1 April 2026, Tulsi Traders starts its books for the new year with the balances below. Pass the opening entry in the Journal proper.',
      tables: [{ head: ['Item', 'Balance'], rows: [['Cash in hand', r(8000)], ['Cash at bank', r(42000)], ['Stock', r(130000)], ['Sundry debtors', r(50000)], ['Sundry creditors', r(60000)]] }],
    },
    conventions: ['Capital is the excess of assets over liabilities.'],
    hints: ['Assets are debited and liabilities credited.', 'Capital makes the entry balance.'],
    working: [{ title: 'Capital', text: `${r(230000)} − ${r(60000)} = ${r(170000)}` }],
    explanation: `Assets of ${r(230000)} are debited; creditors of ${r(60000)} and capital of ${r(170000)} are credited.`,
    accounts: ['Sundry Creditors A/c', 'Cash A/c', 'Capital A/c', 'Bank A/c', 'Stock A/c', 'Sundry Debtors A/c', 'Purchases A/c'],
    answer: [
      { account: 'Cash A/c', side: 'dr', amount: 8000 },
      { account: 'Bank A/c', side: 'dr', amount: 42000 },
      { account: 'Stock A/c', side: 'dr', amount: 130000 },
      { account: 'Sundry Debtors A/c', side: 'dr', amount: 50000 },
      { account: 'Sundry Creditors A/c', side: 'cr', amount: 60000 },
      { account: 'Capital A/c', side: 'cr', amount: 170000 },
    ],
    narration: 'Being the opening balances brought into the books.',
    errors: [
      {
        value: [
          { account: 'Cash A/c', side: 'dr', amount: 8000 },
          { account: 'Bank A/c', side: 'dr', amount: 42000 },
          { account: 'Stock A/c', side: 'dr', amount: 130000 },
          { account: 'Sundry Debtors A/c', side: 'dr', amount: 50000 },
          { account: 'Capital A/c', side: 'cr', amount: 230000 },
        ],
        mistake: 'Left out the creditors and took capital as total assets.',
        why: 'Creditors are owed to outsiders, so capital is only the excess.',
        key: true,
      },
      {
        value: [
          { account: 'Cash A/c', side: 'dr', amount: 8000 },
          { account: 'Bank A/c', side: 'dr', amount: 42000 },
          { account: 'Stock A/c', side: 'dr', amount: 130000 },
          { account: 'Sundry Debtors A/c', side: 'cr', amount: 50000 },
          { account: 'Sundry Creditors A/c', side: 'cr', amount: 60000 },
          { account: 'Capital A/c', side: 'cr', amount: 70000 },
        ],
        mistake: 'Treated debtors as a liability.',
        why: 'Debtors owe money to the firm, so they are an asset.',
      },
    ],
  },
  {
    ...base(11, 'c5', 'complex', 5),
    kind: 'format',
    prompt: {
      text: 'Prepare the two-column Cash Book (discount and cash) of Hari Plywood for June 2026, and balance it. Amounts shown are the cash that changed hands.',
      tables: [
        {
          head: ['Date', 'Transaction', 'Amount'],
          rows: [
            ['1 June 2026', 'Cash in hand', r(6000)],
            ['4 June 2026', `Received cash from Sonal Arora in full settlement of ${r(5000)}`, r(4900)],
            ['9 June 2026', 'Cash sales', r(12000)],
            ['15 June 2026', `Paid Mukund Traders in cash in full settlement of ${r(8000)}`, r(7760)],
            ['22 June 2026', 'Paid wages in cash', r(1500)],
          ],
        },
      ],
    },
    conventions: ['A row starting To belongs to the debit side and a row starting By to the credit side.', 'Discount columns are totalled, not balanced.', 'Show each side’s totals on its own total row.'],
    hints: ['Debt less cash gives the discount.', 'Only the cash column is balanced.'],
    working: [
      { title: 'Discounts', text: `Allowed ${r(100)}; received ${r(240)}` },
      { title: 'Balance', text: `${r(22900)} − ${r(9260)} = ${r(13640)}` },
    ],
    explanation: `The cash column balances at ${r(13640)}. The discount columns stand at ${r(100)} and ${r(240)}, and they stay unequal because they are not balanced.`,
    title: 'Cash Book',
    columns: ['Discount ₹', 'Cash ₹'],
    labels: ['To Sonal Arora A/c', 'To Sales A/c', 'By Mukund Traders A/c', 'By Wages A/c', 'By Balance c/d', 'Total of debit side', 'Total of credit side', 'To Balance b/d', 'By Sales A/c', 'To Balance c/d'],
    answer: [
      { label: 'To Balance b/d', cells: [null, 6000], given: true },
      { label: 'To Sonal Arora A/c', cells: [100, 4900] },
      { label: 'To Sales A/c', cells: [null, 12000] },
      { label: 'By Mukund Traders A/c', cells: [240, 7760] },
      { label: 'By Wages A/c', cells: [null, 1500] },
      { label: 'By Balance c/d', cells: [null, 13640] },
      { label: 'Total of debit side', cells: [100, 22900], subtotal: true },
      { label: 'Total of credit side', cells: [240, 22900], subtotal: true },
      { label: 'To Balance b/d', cells: [null, 13640] },
    ],
    alternatives: {},
    errors: [
      { value: 'Total of debit side', mistake: 'Balanced the discount columns.', why: 'Discount columns are only totalled.', key: true },
      { value: 'To Sonal Arora A/c', mistake: 'Entered the debt in the cash column.', why: 'The cash column shows only the cash received.' },
      { value: 'By Mukund Traders A/c', mistake: 'Put the discount received on the debit side.', why: 'Discount received goes beside the payment, on the credit side.' },
    ],
  },
  {
    ...base(12, 'c8', 'medium', 4),
    kind: 'long',
    prompt: { text: 'Govind Motors makes many small payments every day. Explain how the imprest system of petty cash works and what the business gains from a Petty Cash Book.' },
    conventions: [],
    hints: ['Start with the fixed sum.', 'Then say how it is restored, and why this helps.'],
    working: [{ title: 'Plan the answer', text: 'Describe the system, its safeguards, then the benefits and the posting.' }],
    explanation: 'A fixed sum is handed over, spending is paid back against vouchers, and the system saves time and work and controls small payments.',
    steps: [
      { text: 'A fixed sum sufficient for a short period is given to the petty cashier at the start, and what is spent is paid back at the end, restoring the sum.', marks: 1 },
      { text: 'Safeguards: payments need vouchers and approval, large payments are left to the main cashier, and the petty cashier receives cash only as reimbursement.', marks: 1 },
      { text: 'Gains: the chief cashier’s time is saved, the Cash Book and ledger carry less writing, and small payments are better controlled.', marks: 1 },
      { text: 'Posting: each analysis column is debited to its own account, Petty Cash A/c is credited with the payments, and its balance is an asset shown with cash.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a home for every transaction'),
  cardsLevel(T, 2, 'Cards: books, discounts and cash'),
  questionLevel(T, 3, 'recognition', 'Which book?', 10, 0.8, { kinds: ['tf', 'mcq'], difficulty: ['easy'], handwrittenIds: hw(1, 3, 4) }),
  questionLevel(T, 4, 'practice', 'First entries and figures', 8, 0.7, { kinds: ['numeric', 'entry'], difficulty: ['easy'], handwrittenIds: hw(7) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 6, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hw(2, 5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Writing and posting the books', 8, 0.7, {
    templateIds: ['A05.sales-book-total', 'A05.returns-book-total', 'A05.format-purchases-book', 'A05.entry-post-sales-book', 'A05.entry-opening', 'A05.mcq-journal-proper', 'A05.tf-returns-and-bills'],
    handwrittenIds: hw(6, 10),
  }),
  questionLevel(T, 7, 'medium', 'Cash, bank and petty cash', 8, 0.7, {
    templateIds: ['A05.format-simple-cash-book', 'A05.bank-column-balance', 'A05.gst-inclusive-cash-sale', 'A05.tf-cheques', 'A05.format-petty-cash-book', 'A05.entry-petty-analysis', 'A05.card-net-receipt', 'A05.entry-card-sale'],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, { kinds: ['numeric', 'entry', 'mcq', 'format'], difficulty: ['complex'], handwrittenIds: hw(9, 11) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, { kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hw(12) }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium', 'complex'] }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 3, 0.6, { templateIds: ['A05.format-three-column', 'A05.set-month-books', 'A05.long-cash-book', 'A05.long-subsidiary-books'] }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Subsidiary book', definition: 'A book in which one class of transactions is first recorded, and from which the ledger is written up. Also called a book of original entry or prime entry.' },
  { term: 'Principal book', definition: 'A book that supplies figures for the trial balance and financial statements: the ledger and the Cash Book.' },
  { term: 'Journal proper', definition: 'The journal that remains for entries no special book fits, such as opening, closing, adjusting and rectifying entries.' },
  { term: 'Opening entry', definition: 'The journal entry that brings the opening balances of assets, liabilities and capital into the books of a new year.' },
  { term: 'Trade discount', definition: 'A reduction in list price given on the invoice. It is not recorded in any ledger account.' },
  { term: 'Cash discount', definition: 'An allowance for paying early, recorded as discount allowed by the seller and discount received by the buyer.' },
  { term: 'Debit note', definition: 'A note sent by a firm, showing the amount by which it has debited the other party, as when goods go back to a supplier.' },
  { term: 'Credit note', definition: 'A note sent by a firm, showing the amount by which it has credited the other party, as when a customer’s return is accepted.' },
  { term: 'Contra entry', definition: 'An entry with both its sides in the Cash Book, such as cash deposited into the bank, marked C and not posted to the ledger.' },
  { term: 'Overdraft', definition: 'An amount owed to the bank when more has been withdrawn than was deposited. It is a credit balance in the bank column.' },
  { term: 'Imprest system', definition: 'A petty cash method in which a fixed sum is given and the amount spent is paid back at the end of each period.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U2',
    unitTitle: 'Accounting Process',
    title: 'Subsidiary books and cash book including petty cash',
    summary:
      'Which book records what: purchases, sales, returns and bills books, the Journal proper and the opening entry; trade and cash discount; simple, two-column and three-column Cash Books with contra entries, cheques and overdrafts; posting the books; petty cash on the imprest system; and sales through debit and credit cards.',
    order: 5,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
