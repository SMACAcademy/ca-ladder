/**
 * A05 templates, part 1: which book records what, the purchases, sales and returns books, posting
 * them, the Journal proper, and the long answer and set on the subsidiary books. Every `verify` works
 * the answer again from the printed question.
 */
import type {
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  AC,
  ALL_BOOKS,
  CUSTOMERS,
  FREIGHT_TAXED,
  GST_NET,
  GST_RATE,
  NO_GST,
  SEPARATE_DISCOUNTS,
  SEPARATE_RETURNS,
  SUPPLIERS,
  TOPIC,
  WHOLE,
  WHOLE_ANSWER,
  acc,
  bookBody,
  bookOk,
  dateIn,
  daysIn,
  entryOk,
  entryWithSlips,
  err,
  line,
  longTemplate,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  pickFirm,
  pickMonth,
  pickNames,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  tfTemplate,
  type Body,
  type Firm,
  type TfItem,
} from './A05.shared';

// ---------------------------------------------------------------- c1: which book

const B = {
  purchases: 'Purchases Book',
  sales: 'Sales Book',
  purchasesReturns: 'Purchases Returns Book',
  salesReturns: 'Sales Returns Book',
  cash: 'Cash Book',
  journal: 'Journal proper',
  billsReceivable: 'Bills Receivable Book',
  billsPayable: 'Bills Payable Book',
} as const;

interface Scene {
  text: string;
  book: string;
  key: [string, string, string];
  others: [string, string, string][];
}

function scenes(f: Firm, customer: string, supplier: string): Scene[] {
  const g = f.goods[0].name;
  const creditBuy = 'Only credit purchases of the goods dealt in go to the Purchases Book.';
  return [
    {
      text: `Bought ${g} on credit from ${supplier}.`,
      book: B.purchases,
      key: [B.cash, 'Sent a credit purchase to the Cash Book.', 'No cash moved yet, so the Cash Book has nothing to record.'],
      others: [
        [B.journal, 'Journalised a routine credit purchase of goods.', 'The firm deals in these goods, and a book is kept for credit purchases of goods.'],
        [B.sales, 'Mixed up buying and selling.', 'The firm is buying here; the Sales Book is for goods it sells.'],
      ],
    },
    {
      text: `Bought ${g} for cash from ${supplier}.`,
      book: B.cash,
      key: [B.purchases, 'Put a cash purchase in the Purchases Book.', creditBuy],
      others: [
        [B.journal, 'Journalised a cash payment.', 'Every payment of cash goes through the Cash Book.'],
        [B.sales, 'Mixed up buying and selling.', 'The firm is buying here, and for cash.'],
      ],
    },
    {
      text: `Sold ${g} on credit to ${customer}.`,
      book: B.sales,
      key: [B.cash, 'Sent a credit sale to the Cash Book.', 'No cash came in yet, so the Cash Book has nothing to record.'],
      others: [
        [B.journal, 'Journalised a routine credit sale of goods.', 'The firm deals in these goods, and a book is kept for credit sales of goods.'],
        [B.purchases, 'Mixed up selling and buying.', 'The firm is selling here; the Purchases Book is for goods it buys.'],
      ],
    },
    {
      text: `Sold ${g} for cash to ${customer}.`,
      book: B.cash,
      key: [B.sales, 'Put a cash sale in the Sales Book.', 'The Sales Book takes credit sales only; cash received goes through the Cash Book.'],
      others: [
        [B.journal, 'Journalised a cash receipt.', 'Every receipt of cash goes through the Cash Book.'],
        [B.purchases, 'Mixed up selling and buying.', 'The firm is selling here, and for cash.'],
      ],
    },
    {
      text: `Bought office furniture on credit from ${supplier}, for use in the shop and not for resale.`,
      book: B.journal,
      key: [B.purchases, 'Put an asset bought on credit in the Purchases Book.', `The firm deals in ${f.trade}, not furniture. The Purchases Book takes only the goods dealt in.`],
      others: [
        [B.cash, 'Sent a credit purchase to the Cash Book.', 'No cash moved, so the Cash Book has nothing to record.'],
        [B.billsPayable, 'Put an ordinary credit purchase in the Bills Payable Book.', 'No bill or promissory note was given to the supplier.'],
      ],
    },
    {
      text: `Sold an old office printer on credit to ${customer}.`,
      book: B.journal,
      key: [B.sales, 'Put the sale of an old asset in the Sales Book.', `The Sales Book takes only the goods dealt in, and the firm deals in ${f.trade}.`],
      others: [
        [B.cash, 'Sent a credit sale to the Cash Book.', 'No cash came in, so the Cash Book has nothing to record.'],
        [B.billsReceivable, 'Put an ordinary credit sale in the Bills Receivable Book.', 'No bill or promissory note was received.'],
      ],
    },
    {
      text: `${customer} returned ${g} bought earlier on credit, and the amount was credited to the customer’s account.`,
      book: B.salesReturns,
      key: [B.purchasesReturns, 'Mixed up the two returns books.', 'Goods coming back from a customer are returns inward, recorded in the Sales Returns Book.'],
      others: [
        [B.cash, 'Treated the return as a refund.', 'No cash was paid; the customer’s account was credited.'],
        [B.purchases, 'Treated goods coming in as a purchase.', 'These are the firm’s own goods coming back, not a new purchase.'],
      ],
    },
    {
      text: `Returned damaged ${g}, bought earlier on credit, to ${supplier}, and a debit note was sent.`,
      book: B.purchasesReturns,
      key: [B.salesReturns, 'Mixed up the two returns books.', 'Goods going back to a supplier are returns outward, recorded in the Purchases Returns Book.'],
      others: [
        [B.cash, 'Treated the return as a refund.', 'No cash was received; the supplier’s account is debited.'],
        [B.sales, 'Treated goods going out as a sale.', 'The goods went back to the supplier; nothing was sold.'],
      ],
    },
    {
      text: `Received a promissory note from ${customer} for an amount due.`,
      book: B.billsReceivable,
      key: [B.billsPayable, 'Mixed up the two bills books.', 'A note received gives the firm a right to money, so it is a bill receivable.'],
      others: [
        [B.cash, 'Treated the note as cash.', 'A promissory note is a promise to pay; no cash has come in.'],
        [B.sales, 'Treated the note as a sale.', 'The note only settles how an amount already due will be paid.'],
      ],
    },
    {
      text: `Issued a promissory note to ${supplier} for an amount due.`,
      book: B.billsPayable,
      key: [B.billsReceivable, 'Mixed up the two bills books.', 'A note issued is a promise by the firm to pay, so it is a bill payable.'],
      others: [
        [B.cash, 'Treated the note as cash.', 'A promissory note is a promise to pay; no cash has gone out.'],
        [B.purchases, 'Treated the note as a purchase.', 'The note only settles how an amount already due will be paid.'],
      ],
    },
    {
      text: `A promissory note received earlier from ${customer} was dishonoured on its due date.`,
      book: B.journal,
      key: [B.billsReceivable, 'Recorded the dishonour in the Bills Receivable Book.', 'That book records notes when they are received. No book is kept for dishonour, so it goes to the Journal proper.'],
      others: [
        [B.cash, 'Sent a dishonoured note to the Cash Book.', 'The note was not paid, so no cash or bank amount moved.'],
        [B.salesReturns, 'Treated the dishonour as a return.', 'No goods came back.'],
      ],
    },
    {
      text: 'Paid the shop rent for the month by cheque.',
      book: B.cash,
      key: [B.journal, 'Journalised a payment by cheque.', 'A payment through the bank goes through the Cash Book.'],
      others: [
        [B.purchases, 'Treated an expense as a purchase.', 'Rent is not a purchase of goods.'],
        [B.billsPayable, 'Treated a cheque as a bill.', 'A cheque paid is a payment through the bank; no bill was accepted.'],
      ],
    },
  ];
}

/** Independent classifier: which book a printed transaction belongs to. */
function classify(tx: string): string | undefined {
  if (/dishonoured/.test(tx)) return B.journal;
  if (/promissory note from/.test(tx)) return B.billsReceivable;
  if (/promissory note to/.test(tx)) return B.billsPayable;
  if (/furniture|old office printer/.test(tx)) return B.journal;
  if (/returned .*credited to the customer/.test(tx)) return B.salesReturns;
  if (/^Returned /.test(tx)) return B.purchasesReturns;
  if (/for cash|by cheque/.test(tx)) return B.cash;
  if (/^Bought .* on credit/.test(tx)) return B.purchases;
  if (/^Sold .* on credit/.test(tx)) return B.sales;
  return undefined;
}

export const mcqWhichBookTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-which-book', 'c1', 'mcq', 'easy', 1),
  generate(rng) {
    const f = pickFirm(rng);
    const [customer, supplier] = [rng.pick(CUSTOMERS), rng.pick(SUPPLIERS)];
    const s = rng.pick(scenes(f, customer, supplier));
    return mcqBody(rng, {
      prompt: { text: `${f.firm} deals in ${f.trade}. In which book is this transaction first recorded?\n\n${s.text}` },
      conventions: [ALL_BOOKS],
      hints: ['Ask what moved: goods, an asset, cash, or only a promise.', 'If no special book fits, it goes to the Journal proper.'],
      working: [{ title: 'Book', text: `${s.text} This goes to the ${s.book}.` }],
      explanation: `The first record of this transaction is in the ${s.book}.`,
      correct: s.book,
      errors: [err(s.key[0], s.key[1], s.key[2], true), ...s.others.map(([v, m, w]) => err(v, m, w))],
    });
  },
  verify(q) {
    return mcqOk(q, classify(q.prompt.text.split('\n\n')[1] ?? ''));
  },
};

// ---------------------------------------------------------------- c4: Journal proper

export const mcqJournalProperTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-journal-proper', 'c4', 'mcq', 'medium', 1),
  generate(rng) {
    const f = pickFirm(rng);
    const [customer, other] = pickNames(rng, CUSTOMERS, 2) as [string, string];
    const supplier = rng.pick(SUPPLIERS);
    const g = f.goods[0].name;
    const right = rng.pick([
      `Bought a delivery van on credit from ${supplier} for use in the business`,
      `Wrote off the amount due from ${customer}, who has become insolvent`,
      'Recorded goods destroyed by fire',
      'Recorded the opening balances of assets and liabilities at the start of the year',
      'Transferred the net profit to the Capital A/c',
      'Recorded salaries due at the year end but not yet paid',
      `Gave ${customer} an allowance after the invoice had been issued`,
    ]);
    return mcqBody(rng, {
      prompt: { text: `${f.firm} deals in ${f.trade}. Which of these items is recorded in the Journal proper?` },
      conventions: [ALL_BOOKS],
      hints: ['Name the special book for each item first.', 'The Journal proper takes what no special book fits.'],
      working: [{ title: 'Journal proper', text: `${right}: no special book is kept for this.` }],
      explanation: 'Credit purchases and sales of goods, returns, bills and every cash or bank movement have their own books. The item that fits none of them goes to the Journal proper.',
      correct: right,
      errors: [
        err(`Bought ${g} on credit from ${supplier}`, 'Journalised a credit purchase of goods.', `The firm deals in ${f.trade}, so a credit purchase of ${g} goes to the Purchases Book.`, true),
        err(`Sold ${g} for cash to ${other}`, 'Journalised a cash sale.', 'Cash received goes to the Cash Book.'),
        err(`Paid wages in cash`, 'Journalised a cash payment.', 'Cash paid goes to the Cash Book.'),
        err(`${other} returned ${g} bought earlier on credit`, 'Journalised a sales return.', 'Goods returned by a customer go to the Sales Returns Book.'),
      ],
    });
  },
  verify(q) {
    const journal = /delivery van|insolvent|by fire|opening balances|net profit|salaries due|allowance/;
    const hits = q.options.filter((o) => journal.test(o.text));
    return hits.length === 1 && mcqOk(q, hits[0]?.text);
  },
};

// ---------------------------------------------------------------- c2: posting a book's total

interface PostCase {
  book: string;
  right: string;
  slipSide: string;
  others: [string, string, string][];
  why: string;
}

const POST: PostCase[] = [
  {
    book: 'the Purchases Book',
    right: 'Debit Purchases A/c',
    slipSide: 'Credit Purchases A/c',
    why: 'Goods came in, so Purchases A/c is debited; the suppliers named there are credited one by one.',
    others: [
      ['Debit Sales A/c', 'Used the Sales A/c.', 'The total is of goods bought, not goods sold.'],
      ['Credit Sales A/c', 'Treated the Purchases Book as a sales record.', 'The total is of goods bought, not goods sold.'],
    ],
  },
  {
    book: 'the Sales Book',
    right: 'Credit Sales A/c',
    slipSide: 'Debit Sales A/c',
    why: 'Goods went out, so Sales A/c is credited; the customers named there are debited one by one.',
    others: [
      ['Debit Purchases A/c', 'Treated the Sales Book as a purchases record.', 'The total is of goods sold, not goods bought.'],
      ['Credit Purchases A/c', 'Used the Purchases A/c.', 'The total is of goods sold, not goods bought.'],
    ],
  },
  {
    book: 'the Sales Returns Book',
    right: 'Debit Sales Returns A/c',
    slipSide: 'Credit Sales Returns A/c',
    why: 'Returns cut down sales, so the Sales Returns A/c is debited; the customers are credited.',
    others: [
      ['Debit Purchases Returns A/c', 'Mixed up the two returns accounts.', 'These goods came back from customers.'],
      ['Credit Purchases Returns A/c', 'Treated the returns as returns to suppliers.', 'These goods came back from customers.'],
    ],
  },
  {
    book: 'the Purchases Returns Book',
    right: 'Credit Purchases Returns A/c',
    slipSide: 'Debit Purchases Returns A/c',
    why: 'Returns cut down purchases, so the Purchases Returns A/c is credited; the suppliers are debited.',
    others: [
      ['Debit Sales Returns A/c', 'Treated the returns as returns from customers.', 'These goods went back to suppliers.'],
      ['Credit Sales Returns A/c', 'Mixed up the two returns accounts.', 'These goods went back to suppliers.'],
    ],
  },
];

const POST_DISCOUNT: PostCase[] = [
  {
    book: 'the discount column on the debit side of the Cash Book',
    right: 'Debit Discount Allowed A/c',
    slipSide: 'Credit Discount Allowed A/c',
    why: 'Discount allowed to customers is a loss to the firm, so its total is debited.',
    others: [
      ['Debit Discount Received A/c', 'Mixed up the two discount accounts.', 'The debit side shows discount allowed to those who paid the firm.'],
      ['Credit Discount Received A/c', 'Treated the column as discount received.', 'The debit side shows discount allowed to those who paid the firm.'],
    ],
  },
  {
    book: 'the discount column on the credit side of the Cash Book',
    right: 'Credit Discount Received A/c',
    slipSide: 'Debit Discount Received A/c',
    why: 'Discount received from suppliers is a gain to the firm, so its total is credited.',
    others: [
      ['Debit Discount Allowed A/c', 'Treated the column as discount allowed.', 'The credit side shows discount received from those the firm paid.'],
      ['Credit Discount Allowed A/c', 'Mixed up the two discount accounts.', 'The credit side shows discount received from those the firm paid.'],
    ],
  },
];

export const mcqPostTotalTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-post-book-total', 'c2', 'mcq', 'easy', 1),
  generate(rng) {
    const f = pickFirm(rng);
    const p = rng.pick(POST);
    const total = rng.step(20000, 300000, 500);
    const m = pickMonth(rng);
    return mcqBody(rng, {
      prompt: { text: `The total of ${p.book} of ${f.firm} for ${m.name} ${m.year} is ${rupees(total)}. How is this total posted to the ledger?` },
      conventions: [SEPARATE_RETURNS],
      hints: ['Ask what the total stands for: goods in or goods out.', 'Goods in are debits and goods out are credits. Returns reverse the first entry.'],
      working: [{ title: 'Posting', text: `${p.right} with ${rupees(total)}. ${p.why}` }],
      explanation: p.why,
      correct: p.right,
      errors: [err(p.slipSide, 'Posted the total to the wrong side.', p.why, true), ...p.others.map(([v, mistake, why]) => err(v, mistake, why))],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const expected = /the Purchases Book/.test(t)
      ? 'Debit Purchases A/c'
      : /the Sales Book/.test(t)
        ? 'Credit Sales A/c'
        : /the Sales Returns Book/.test(t)
          ? 'Debit Sales Returns A/c'
          : /the Purchases Returns Book/.test(t)
            ? 'Credit Purchases Returns A/c'
            : undefined;
    return mcqOk(q, expected);
  },
};

export const mcqPostDiscountTemplate: Template<McqQuestion> = {
  ...meta('A05.mcq-post-discount-total', 'c7', 'mcq', 'medium', 1),
  generate(rng) {
    const f = pickFirm(rng);
    const p = rng.pick(POST_DISCOUNT);
    const total = rng.step(1000, 20000, 100);
    const m = pickMonth(rng);
    return mcqBody(rng, {
      prompt: { text: `The total of ${p.book} of ${f.firm} for ${m.name} ${m.year} is ${rupees(total)}. How is this total posted to the ledger?` },
      conventions: [SEPARATE_DISCOUNTS],
      hints: ['Ask whether the total is a gain or a loss to the firm.', 'Losses are debits and gains are credits.'],
      working: [{ title: 'Posting', text: `${p.right} with ${rupees(total)}. ${p.why}` }],
      explanation: p.why,
      correct: p.right,
      errors: [err(p.slipSide, 'Posted the total to the wrong side.', p.why, true), ...p.others.map(([v, mistake, why]) => err(v, mistake, why))],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    return mcqOk(q, /debit side/.test(t) ? 'Debit Discount Allowed A/c' : /credit side/.test(t) ? 'Credit Discount Received A/c' : undefined);
  },
};

// ---------------------------------------------------------------- true/false

const tf = (statement: string, answer: boolean, reason: string, mistake: string, why = reason): TfItem => ({ statement, answer, reason, mistake, why });

export const tfBooksTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A05.tf-subsidiary-books',
  conceptId: 'c1',
  difficulty: 'easy',
  hints: ['Think about what each book is kept for.', 'Ask what goes there first, and what stays out.'],
  items: [
    (f) => tf(`The Purchases Book of ${f.firm} records only credit purchases of the goods it deals in.`, true, 'Cash purchases go to the Cash Book and credit purchases of assets go to the Journal proper, which leaves only credit purchases of goods.', 'Thought the Purchases Book takes every purchase.'),
    (f) => tf(`The Purchases Book of ${f.firm} records both cash and credit purchases of goods.`, false, 'Cash purchases go to the Cash Book; the Purchases Book takes only credit purchases of goods.', 'Thought the Purchases Book takes every purchase of goods.'),
    (f) => tf(`Counter sales paid for in cash at ${f.firm} go into its Sales Book.`, false, 'Cash sales go to the Cash Book; the Sales Book takes only credit sales of goods.', 'Thought every sale goes to the Sales Book.'),
    (f) => tf(`${f.firm} writes each credit sale first in its Sales Book, so that book is a book of original entry.`, true, 'Transactions are first recorded in them, and the ledger accounts are prepared from them.', 'Thought only the journal is a book of original entry.'),
    () => tf('A firm that keeps subsidiary books gives up the double entry system.', false, 'Every transaction still has a debit and a credit; the books only group similar transactions before posting.', 'Thought separate books replace double entry.'),
    (f) => tf(`${f.firm} calls its record of goods sent back to suppliers the Returns Inward Book.`, false, 'Goods going back to suppliers are returns outward. The Returns Inward Book is the Sales Returns Book.', 'Mixed up inward and outward.'),
    (f) => tf(`${f.firm} calls its record of goods sent back to suppliers the Returns Outward Book.`, true, 'Returns outward are goods going back to suppliers, recorded in the Purchases Returns Book.', 'Mixed up inward and outward.'),
    (f) => tf(`Because ${f.firm} keeps subsidiary books, it never needs the Journal proper.`, false, 'Opening, closing, adjusting, transfer and rectifying entries, and anything else no special book fits, still go to the Journal proper.', 'Thought subsidiary books replace the journal fully.'),
    (f) => tf(`The amount column of the Purchases Book of ${f.firm} shows each purchase after trade discount.`, true, 'Trade discount is taken off inside the Purchases Book, and only the net amount is carried to the amount column.', 'Thought trade discount is recorded as a separate ledger item.'),
  ],
  judge: [
    [/records only credit purchases/, true],
    [/both cash and credit purchases/, false],
    [/Counter sales paid for in cash/, false],
    [/is a book of original entry/, true],
    [/gives up the double entry/, false],
    [/the Returns Inward Book/, false],
    [/the Returns Outward Book/, true],
    [/never needs the Journal proper/, false],
    [/after trade discount/, true],
  ],
});

export const tfReturnsTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A05.tf-returns-and-bills',
  conceptId: 'c3',
  difficulty: 'medium',
  hints: ['Who holds the goods now, and whose account changes?', 'Was the original deal on credit, and was it in goods dealt in?'],
  items: [
    (f) => tf(`When ${f.firm} returns goods to a supplier, it sends the supplier a debit note.`, true, 'The debit note shows the amount by which the supplier’s account is being debited.', 'Thought the firm returning goods sends a credit note.'),
    (f) => tf(`When ${f.firm} returns goods to a supplier, it sends the supplier a credit note.`, false, 'The firm returning the goods sends a debit note, because it debits the supplier; the supplier replies with a credit note.', 'Mixed up the two notes.'),
    (f) => tf(`When a customer’s return is accepted, ${f.firm} issues a credit note to the customer.`, true, 'The credit note shows the amount credited to the customer’s account.', 'Mixed up the two notes.'),
    (f) => tf(`Goods bought for cash and returned to the seller for a cash refund are entered in the Purchases Returns Book of ${f.firm}.`, false, 'The original purchase never reached the Purchases Book, and the refund is a cash receipt, so it goes to the Cash Book.', 'Thought every return goes to the returns book.'),
    (f) => tf(`A faulty office photocopier sent back to its seller is entered in the Purchases Returns Book of ${f.firm}.`, false, 'The photocopier is an asset and not goods dealt in, so its return does not go to the Purchases Returns Book.', 'Thought every return goes to the returns book.'),
    (f) => tf(`A promissory note dishonoured on its due date is entered in the Bills Receivable Book of ${f.firm}.`, false, 'The Bills Receivable Book records notes received. Dishonour has no special book, so it goes to the Journal proper.', 'Thought everything about a bill goes to the bills book.'),
    (f) => tf(`${f.firm} could debit the total of its Sales Returns Book to Sales A/c itself, though a separate account is the usual practice.`, true, 'Returns reduce sales, so Sales A/c may take them; a separate account simply keeps the returns in view.', 'Thought returns can never reach Sales A/c.'),
    (f) => tf(`In the ledger of ${f.firm}, a customer named in the Sales Returns Book has that customer’s account credited.`, true, 'The customer owes less after the return, so the customer’s account is credited.', 'Thought the customer is debited, as in the Sales Book.'),
  ],
  judge: [
    [/supplier, it sends the supplier a debit note/, true],
    [/supplier, it sends the supplier a credit note/, false],
    [/issues a credit note to the customer/, true],
    [/cash refund/, false],
    [/faulty office photocopier/, false],
    [/could debit the total/, true],
    [/promissory note dishonoured/, false],
    [/has that customer’s account credited/, true],
  ],
});

// ---------------------------------------------------------------- c2: purchases book

interface Invoice {
  q1: number;
  q2: number;
  p1: number;
  p2: number;
  a: number;
  b: number;
  gross: number;
  rate: number;
  discount: number;
  net: number;
}

/** Two lines of goods; `lot` is the quantity step, so the amounts stay whole at any rate drawn. */
function invoiceOf(rng: Rng, f: Firm, lot: number, rates: number[]): Invoice {
  const [g1, g2] = f.goods;
  const q1 = lot * rng.int(1, 5);
  const q2 = lot * rng.int(1, 5);
  const a = q1 * g1.price;
  const b = q2 * g2.price;
  const gross = a + b;
  const rate = rng.pick(rates);
  const discount = (gross * rate) / 100;
  return { q1, q2, p1: g1.price, p2: g2.price, a, b, gross, rate, discount, net: gross - discount };
}

const itemsText = (f: Firm, i: Invoice) => `${i.q1} ${f.goods[0].name} at ${rupees(i.p1)} each and ${i.q2} ${f.goods[1].name} at ${rupees(i.p2)} each`;

/** The quantities and prices printed in a sentence of the form above. */
function itemsIn(text: string): { gross: number; rate: number } | null {
  const m = /(\d+) [^₹]*? at ₹ ([\d,]+) each and (\d+) [^₹]*? at ₹ ([\d,]+) each/.exec(text);
  const r = /(\d+)% trade discount/.exec(text);
  if (m === null || r === null) return null;
  const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
  return { gross: n(m[1]) * n(m[2]) + n(m[3]) * n(m[4]), rate: n(r[1]) };
}

export const purchasesBookNetTemplate: Template<NumericQuestion> = {
  ...meta('A05.purchases-book-net', 'c2', 'numeric', 'easy', 2),
  generate(rng) {
    const f = pickFirm(rng);
    const s = rng.pick(SUPPLIERS);
    const i = invoiceOf(rng, f, 10, [5, 10, 15, 20]);
    return numericBody({
      prompt: rich(`${f.firm} bought ${itemsText(f, i)} on credit from ${s}, less ${i.rate}% trade discount. What amount goes in the amount column of the Purchases Book against ${s}?`),
      conventions: [NO_GST, WHOLE_ANSWER],
      hints: ['Add the two lines of goods first.', 'Take the trade discount off the total of the two lines.'],
      working: [
        { title: 'Details', text: `${rupees(i.a)} + ${rupees(i.b)} = ${rupees(i.gross)}` },
        { title: 'Trade discount', text: `${rupees(i.gross)} × ${i.rate}% = ${rupees(i.discount)}` },
        { title: 'Amount', text: `${rupees(i.gross)} − ${rupees(i.discount)} = ${rupees(i.net)}` },
      ],
      explanation: `The details column carries the working; the amount column shows the net ${rupees(i.net)}. Trade discount reaches no ledger account.`,
      answer: i.net,
      errors: [
        err(i.gross, 'Entered the amount before trade discount.', 'Trade discount comes off inside the Purchases Book, and only the net amount is posted.', true),
        err(i.gross + i.discount, 'Added the trade discount.', 'A discount reduces what is owed.'),
        err(i.gross - (i.a * i.rate) / 100, 'Took the discount on the first line only.', 'The discount is on the whole purchase.'),
        err(i.discount, 'Entered the trade discount instead of the net amount.', 'The amount column shows what is owed to the supplier.'),
      ],
    });
  },
  verify(q) {
    const r = itemsIn(q.prompt.text);
    return r !== null && near(q.answer, (r.gross * (100 - r.rate)) / 100);
  },
};

// ---------------------------------------------------------------- filtering what goes in a book

interface BookRow {
  day: number;
  text: string;
  list: number;
  rate: number;
  /** Does this row belong in that book? */
  inBook: boolean;
}

const rateCell = (r: number) => (r === 0 ? 'Nil' : `${r}%`);
const netOf = (r: { list: number; rate: number }) => (r.list * (100 - r.rate)) / 100;

const bookTable = (rows: BookRow[], m: { name: string; year: number }) =>
  table(['Date', 'Transaction', 'List value', 'Trade discount'], rows.map((r) => [dateIn(m, r.day), r.text, rupees(r.list), rateCell(r.rate)]));

const listValue = (rng: Rng) => rng.step(10000, 120000, 2000);

export const salesBookTotalTemplate: Template<NumericQuestion> = {
  ...meta('A05.sales-book-total', 'c2', 'numeric', 'medium', 3),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [c1, c2, c3, c4, c5] = pickNames(rng, CUSTOMERS, 5) as [string, string, string, string, string];
    const d = daysIn(rng, 5);
    const g = f.goods[0].name;
    const rows: BookRow[] = rng.shuffle([
      { text: `Sold ${g} on credit to ${c1}`, list: listValue(rng), rate: rng.pick([5, 10]), inBook: true },
      { text: `Sold ${g} for cash to ${c2}`, list: listValue(rng), rate: 0, inBook: false },
      { text: `Sold ${g} on credit to ${c3}`, list: listValue(rng), rate: 0, inBook: true },
      { text: `Sold an old office printer on credit to ${c4}`, list: rng.step(4000, 20000, 2000), rate: 0, inBook: false },
      { text: `Sold ${g} on credit to ${c5}`, list: listValue(rng), rate: rng.pick([10, 20]), inBook: true },
    ]).map((r, i) => ({ ...r, day: d[i] as number }));
    const inBook = rows.filter((r) => r.inBook);
    const answer = sumOf(inBook.map(netOf));
    const cash = rows.find((r) => /for cash/.test(r.text))?.list ?? 0;
    const asset = rows.find((r) => /old office printer/.test(r.text))?.list ?? 0;
    const gross = sumOf(inBook.map((r) => r.list));
    return numericBody({
      prompt: rich(`The transactions of ${f.firm}, which deals in ${f.trade}, for ${m.name} ${m.year} are below. Find the total of the Sales Book for the month.`, [bookTable(rows, m)]),
      conventions: [NO_GST, WHOLE_ANSWER],
      hints: ['Cross out what the Sales Book does not take.', 'Take the trade discount off each sale that is left.'],
      working: [
        { title: 'Left out', text: 'The cash sale goes to the Cash Book, and the credit sale of the old printer goes to the Journal proper.' },
        { title: 'Net sales', text: `${inBook.map((r) => rupees(netOf(r))).join(' + ')} = ${rupees(answer)}` },
      ],
      explanation: `Only credit sales of goods dealt in, net of trade discount, enter the Sales Book: ${rupees(answer)}.`,
      answer,
      errors: [
        err(answer + cash, 'Included the cash sale.', 'A cash sale goes to the Cash Book.', true),
        err(answer + asset, 'Included the sale of the old printer.', 'A printer is not what the firm deals in, so the sale goes to the Journal proper.'),
        err(gross, 'Did not take off trade discount.', 'Sales are entered net of trade discount.'),
        err(answer + cash + asset, 'Included every sale in the table.', 'The Sales Book takes only credit sales of goods dealt in.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const total = sumOf(
      rows
        .filter((r) => /^Sold (?!an old).* on credit/.test(r[1] ?? ''))
        .map((r) => (readAmount(r[2]) * (100 - (r[3] === 'Nil' ? 0 : readAmount(r[3])))) / 100),
    );
    return rows.length === 5 && near(q.answer, total);
  },
};

export const returnsBookTotalTemplate: Template<NumericQuestion> = {
  ...meta('A05.returns-book-total', 'c3', 'numeric', 'medium', 3),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [s1, s2, s3, s4] = pickNames(rng, SUPPLIERS, 4) as [string, string, string, string];
    const d = daysIn(rng, 4);
    const g = f.goods[1].name;
    const rows: BookRow[] = rng.shuffle([
      { text: `Returned ${g}, bought on credit, to ${s1}; debit note sent`, list: rng.step(4000, 40000, 2000), rate: rng.pick([5, 10]), inBook: true },
      { text: `Returned ${g}, bought for cash, to ${s2}; cash refund received`, list: rng.step(4000, 30000, 2000), rate: 0, inBook: false },
      { text: `Returned ${g}, bought on credit, to ${s3}; debit note sent`, list: rng.step(4000, 40000, 2000), rate: 0, inBook: true },
      { text: `Sent back a faulty office photocopier, bought on credit, to ${s4}`, list: rng.step(30000, 60000, 2000), rate: 0, inBook: false },
    ]).map((r, i) => ({ ...r, day: d[i] as number }));
    const inBook = rows.filter((r) => r.inBook);
    const answer = sumOf(inBook.map(netOf));
    const cash = rows.find((r) => /for cash/.test(r.text))?.list ?? 0;
    const asset = rows.find((r) => /photocopier/.test(r.text))?.list ?? 0;
    return numericBody({
      prompt: rich(`The returns of ${f.firm}, which deals in ${f.trade}, for ${m.name} ${m.year} are below. Trade discount shown is the rate given on the original purchase. Find the total of the Purchases Returns Book for the month.`, [bookTable(rows, m)]),
      conventions: [NO_GST, WHOLE_ANSWER],
      hints: ['The Purchases Returns Book takes goods dealt in that were bought on credit.', 'Return each item at the price actually charged, after trade discount.'],
      working: [
        { title: 'Left out', text: 'The return with a cash refund goes to the Cash Book, and the photocopier is an asset, so it stays out of this book.' },
        { title: 'Net returns', text: `${inBook.map((r) => rupees(netOf(r))).join(' + ')} = ${rupees(answer)}` },
      ],
      explanation: `Only goods dealt in, bought on credit, enter the Purchases Returns Book, at their net value: ${rupees(answer)}.`,
      answer,
      errors: [
        err(answer + cash, 'Included the goods bought for cash.', 'The cash refund is a cash receipt and goes to the Cash Book.', true),
        err(answer + asset, 'Included the photocopier.', 'The photocopier is an asset, not goods dealt in.'),
        err(sumOf(inBook.map((r) => r.list)), 'Did not take off trade discount.', 'Returns go back at the net price charged.'),
        err(answer + cash + asset, 'Included every return in the table.', 'The Purchases Returns Book takes only goods dealt in that were bought on credit.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const total = sumOf(
      rows.filter((r) => /bought on credit, to .*debit note/.test(r[1] ?? '')).map((r) => (readAmount(r[2]) * (100 - (r[3] === 'Nil' ? 0 : readAmount(r[3])))) / 100),
    );
    return rows.length === 4 && near(q.answer, total);
  },
};

// ---------------------------------------------------------------- format: purchases book

const PB_COLUMNS = ['Details ₹', 'Trade discount ₹', 'Amount ₹'];

const pbBalanced = (rows: FormatRow[]) => {
  const total = rows.find((r) => r.subtotal === true);
  const body = rows.filter((r) => r.subtotal !== true);
  return (
    total !== undefined &&
    [0, 1, 2].every((i) => near(sumOf(body.map((r) => r.cells[i] ?? 0)), total.cells[i] ?? NaN)) &&
    body.every((r) => near((r.cells[0] ?? 0) - (r.cells[1] ?? 0), r.cells[2] ?? NaN))
  );
};

export const formatPurchasesBookTemplate: Template<FormatQuestion> = {
  ...meta('A05.format-purchases-book', 'c2', 'format', 'medium', 5),
  generate(rng) {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [s1, s2, s3, s4, s5] = pickNames(rng, SUPPLIERS, 5) as [string, string, string, string, string];
    const d = daysIn(rng, 5);
    const g = f.goods[0].name;
    const rows: BookRow[] = rng
      .shuffle([
        { text: `Bought ${g} on credit from ${s1}`, list: listValue(rng), rate: rng.pick([5, 10]), inBook: true },
        { text: `Bought ${g} for cash from ${s2}`, list: listValue(rng), rate: 0, inBook: false },
        { text: `Bought ${g} on credit from ${s3}`, list: listValue(rng), rate: rng.pick([10, 20]), inBook: true },
        { text: `Bought a photocopier for its own office on credit from ${s4}`, list: rng.step(30000, 60000, 2000), rate: 0, inBook: false },
        { text: `Bought ${g} on credit from ${s5}`, list: listValue(rng), rate: rng.pick([5, 15]), inBook: true },
      ])
      .map((r, i) => ({ ...r, day: d[i] as number }));
    const inBook = rows.filter((r) => r.inBook);
    const nameOf = (r: BookRow) => /from (.+)$/.exec(r.text)?.[1] ?? '';
    const lines: FormatRow[] = inBook.map((r) => ({ label: nameOf(r), cells: [r.list, r.list - netOf(r) === 0 ? null : r.list - netOf(r), netOf(r)] }));
    const total = (i: number) => sumOf(lines.map((l) => l.cells[i] ?? 0));
    const answer: FormatRow[] = [...lines, { label: 'Total', cells: [total(0), total(1), total(2)], subtotal: true }];
    return bookBody(rng, {
      prompt: rich(`Prepare the Purchases Book of ${f.firm}, which deals in ${f.trade}, for ${m.name} ${m.year}. Use one row for each supplier that belongs in it and a Total row.`, [bookTable(rows, m)]),
      conventions: [NO_GST, 'Show the list value in the details column, the trade discount next to it and the net amount in the amount column.', WHOLE],
      hints: ['Leave out the cash purchase and the asset.', 'Details less trade discount gives the amount.', 'Total all three columns.'],
      working: [
        { title: 'Left out', text: 'The cash purchase goes to the Cash Book and the photocopier to the Journal proper.' },
        { title: 'Total', text: `${rupees(total(0))} − ${rupees(total(1))} = ${rupees(total(2))}, posted to the debit of Purchases A/c.` },
      ],
      explanation: `The suppliers are credited with their net amounts, and Purchases A/c is debited with the total of ${rupees(total(2))}.`,
      title: 'Purchases Book',
      columns: PB_COLUMNS,
      answer,
      distractors: [s2, s4],
      errors: [
        err(s2, 'Entered the cash purchase.', 'A cash purchase goes to the Cash Book.'),
        err(s4, 'Entered the photocopier bought for the office.', 'An asset is not goods dealt in, so the credit purchase goes to the Journal proper.'),
        err('Total', 'Totalled the list values only.', 'The amount column, net of trade discount, is what is posted.', true),
      ],
      balanced: pbBalanced,
    });
  },
  verify(q) {
    const rows = (q.prompt.tables?.[0]?.rows ?? []).filter((r) => /^Bought (?!a photocopier).* on credit from/.test(r[1] ?? ''));
    const lines: FormatRow[] = rows.map((r) => {
      const list = readAmount(r[2]);
      const rate = r[3] === 'Nil' ? 0 : readAmount(r[3]);
      const off = (list * rate) / 100;
      return { label: /from (.+)$/.exec(r[1] ?? '')?.[1] ?? '', cells: [list, off === 0 ? null : off, list - off] };
    });
    const t = (i: number) => sumOf(lines.map((l) => l.cells[i] ?? 0));
    return bookOk(q, [...lines, { label: 'Total', cells: [t(0), t(1), t(2)], subtotal: true }], pbBalanced);
  },
};

// ---------------------------------------------------------------- GST in the books

interface Tax {
  intra: boolean;
  rate: number;
}

const taxText = (t: Tax) => (t.intra ? `CGST and SGST at ${t.rate / 2}% each` : `IGST at ${t.rate}%`);

export const salesBookGstTemplate: Template<NumericQuestion> = {
  ...meta('A05.sales-book-gst', 'c2', 'numeric', 'complex', 4),
  generate(rng) {
    const f = pickFirm(rng);
    const c = rng.pick(CUSTOMERS);
    const i = invoiceOf(rng, f, 20, [5, 10, 15, 20]);
    const freight = rng.step(500, 3000, 100);
    const t: Tax = { intra: rng.bool(), rate: rng.pick([12, 18]) };
    const value = i.net + freight;
    const gst = (value * t.rate) / 100;
    const answer = value + gst;
    return numericBody({
      prompt: rich(`${f.firm} sold ${itemsText(f, i)} on credit to ${c}, less ${i.rate}% trade discount. The invoice adds freight of ${rupees(freight)} and ${taxText(t)}. What total goes in the Sales Book against ${c}?`),
      conventions: [FREIGHT_TAXED, GST_RATE, WHOLE_ANSWER],
      hints: ['Take off the trade discount first.', 'Add the freight, then work out the GST on that figure.'],
      working: [
        { title: 'After trade discount', text: `${rupees(i.gross)} − ${rupees(i.discount)} = ${rupees(i.net)}` },
        { title: 'Add freight', text: `${rupees(i.net)} + ${rupees(freight)} = ${rupees(value)}` },
        { title: 'GST', text: `${rupees(value)} × ${t.rate}% = ${rupees(gst)}` },
        { title: 'Invoice total', text: `${rupees(value)} + ${rupees(gst)} = ${rupees(answer)}` },
      ],
      explanation: `The customer is debited with the invoice total of ${rupees(answer)}.`,
      answer,
      errors: [
        err(value + ((i.gross + freight) * t.rate) / 100, 'Worked out GST before taking off trade discount.', 'Trade discount comes off first, and GST is on the reduced value.', true),
        err(value + (i.net * t.rate) / 100, 'Left the freight out of the GST base.', 'In this question GST is worked out on the value including freight.'),
        err(value, 'Left out GST.', 'The customer’s invoice includes GST.'),
        err(i.net + (i.net * t.rate) / 100, 'Left out the freight.', 'Freight charged on the invoice is part of what the customer owes.'),
      ],
    });
  },
  verify(q) {
    const r = itemsIn(q.prompt.text);
    const [freight] = rupeesIn(q.prompt.text.slice(q.prompt.text.indexOf('freight of')));
    const intra = /CGST and SGST at (\d+)% each/.exec(q.prompt.text);
    const inter = /IGST at (\d+)%/.exec(q.prompt.text);
    const rate = intra ? 2 * Number(intra[1]) : Number(inter?.[1]);
    if (r === null || freight === undefined || !(rate > 0)) return false;
    return near(q.answer, ((r.gross * (100 - r.rate)) / 100 + freight) * (1 + rate / 100));
  },
};

// ---------------------------------------------------------------- posting entries

type EntryBody = Body<EntryQuestion>;

export const entryPostSalesBookTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-post-sales-book', 'c2', 'entry', 'medium', 3),
  generate(rng): EntryBody | null {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const names = pickNames(rng, CUSTOMERS, 3);
    const amounts = names.map(() => rng.step(5000, 90000, 500));
    const total = sumOf(amounts);
    if (new Set(amounts).size < 3) return null;
    const answer: EntryLine[] = [...names.map((n, i) => line(acc(n), 'dr', amounts[i] as number)), line(AC.sales, 'cr', total)];
    return entryWithSlips(rng, {
      prompt: rich(`The Sales Book of ${f.firm} for ${m.name} ${m.year} shows the amounts below. Show the debits and credits that posting this book makes in the ledger, as one entry.`, [
        table(['Customer', 'Amount'], names.map((n, i) => [n, rupees(amounts[i] as number)])),
      ]),
      conventions: [NO_GST, WHOLE],
      hints: ['Each customer now owes the firm.', 'The total goes to one account.'],
      working: [{ title: 'Posting', text: `Debit each customer with the amount shown; credit ${AC.sales} with the total, ${rupees(total)}.` }],
      explanation: 'Each customer received goods and is debited. The total is credited to the Sales A/c, so the two sides agree.',
      answer,
      narration: `Being credit sales for ${m.name} ${m.year} posted from the Sales Book.`,
      distractors: [AC.purchases],
      errors: [
        err([line(AC.sales, 'dr', total), ...names.map((n, i) => line(acc(n), 'cr', amounts[i] as number))], 'Reversed the posting.', 'The customers owe the firm, so they are debited, and sales are credited.', true),
        err([line(AC.cash, 'dr', total), line(AC.sales, 'cr', total)], 'Treated the sales as cash sales.', 'The Sales Book holds credit sales; no cash came in.'),
        err([...names.map((n, i) => line(acc(n), 'dr', amounts[i] as number)), line(AC.purchases, 'cr', total)], 'Credited Purchases A/c.', 'Goods sold are credited to the Sales A/c.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const lines = rows.map((r) => line(acc(r[0] ?? ''), 'dr', readAmount(r[1])));
    return entryOk(q, [...lines, line(AC.sales, 'cr', sumOf(lines.map((l) => l.amount)))]);
  },
};

export const entryPostReturnsTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-post-returns', 'c3', 'entry', 'easy', 2),
  generate(rng): EntryBody | null {
    const f = pickFirm(rng);
    const amount = rng.step(2000, 40000, 500);
    const inward = rng.bool();
    if (inward) {
      const c = rng.pick(CUSTOMERS);
      return entryWithSlips(rng, {
        prompt: rich(`The Sales Returns Book of ${f.firm} shows goods worth ${rupees(amount)} returned by ${c}. The amount was credited to the customer’s account and no cash was paid. Show the ledger posting as one entry.`),
        conventions: [SEPARATE_RETURNS, NO_GST],
        hints: ['Does the customer owe more or less now?', 'Which account collects returns from customers?'],
        working: [{ title: 'Posting', text: `${AC.salesReturns} Dr ${rupees(amount)}; ${acc(c)} Cr ${rupees(amount)}` }],
        explanation: 'The return cuts down sales, so the Sales Returns A/c is debited. The customer owes less and is credited.',
        answer: [line(AC.salesReturns, 'dr', amount), line(acc(c), 'cr', amount)],
        narration: 'Being goods returned by a customer posted from the Sales Returns Book.',
        distractors: [AC.purchasesReturns],
        errors: [
          err([line(acc(c), 'dr', amount), line(AC.salesReturns, 'cr', amount)], 'Reversed the posting.', 'The customer owes less, so the customer is credited.', true),
          err([line(AC.salesReturns, 'dr', amount), line(AC.cash, 'cr', amount)], 'Treated the return as a cash refund.', 'No cash was paid; the customer’s account was credited.'),
          err([line(AC.purchasesReturns, 'dr', amount), line(acc(c), 'cr', amount)], 'Used the Purchases Returns A/c.', 'Goods back from a customer go to the Sales Returns A/c.'),
        ],
      });
    }
    const s = rng.pick(SUPPLIERS);
    return entryWithSlips(rng, {
      prompt: rich(`The Purchases Returns Book of ${f.firm} shows goods worth ${rupees(amount)} returned to ${s}. A debit note was sent and no cash was received. Show the ledger posting as one entry.`),
      conventions: [SEPARATE_RETURNS, NO_GST],
      hints: ['Does the firm owe the supplier more or less now?', 'Which account collects returns to suppliers?'],
      working: [{ title: 'Posting', text: `${acc(s)} Dr ${rupees(amount)}; ${AC.purchasesReturns} Cr ${rupees(amount)}` }],
      explanation: 'The firm owes the supplier less, so the supplier is debited. The Purchases Returns A/c is credited.',
      answer: [line(acc(s), 'dr', amount), line(AC.purchasesReturns, 'cr', amount)],
      narration: 'Being goods returned to a supplier posted from the Purchases Returns Book.',
      distractors: [AC.salesReturns],
      errors: [
        err([line(AC.purchasesReturns, 'dr', amount), line(acc(s), 'cr', amount)], 'Reversed the posting.', 'The firm owes the supplier less, so the supplier is debited.', true),
        err([line(AC.cash, 'dr', amount), line(AC.purchasesReturns, 'cr', amount)], 'Treated the return as a cash refund.', 'No cash was received; the supplier’s account is debited.'),
        err([line(acc(s), 'dr', amount), line(AC.salesReturns, 'cr', amount)], 'Used the Sales Returns A/c.', 'Goods sent back to a supplier go to the Purchases Returns A/c.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /worth (₹ [\d,]+) returned (?:by|to) (.+?)\./.exec(t);
    if (m === null) return false;
    const amount = readAmount(m[1]);
    const party = acc(m[2] ?? '');
    return /The Sales Returns Book/.test(t)
      ? entryOk(q, [line(AC.salesReturns, 'dr', amount), line(party, 'cr', amount)])
      : entryOk(q, [line(party, 'dr', amount), line(AC.purchasesReturns, 'cr', amount)]);
  },
};

export const entryPostPurchasesGstTemplate: Template<EntryQuestion> = {
  ...meta('A05.entry-post-purchases-book-gst', 'c2', 'entry', 'complex', 4),
  generate(rng): EntryBody | null {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [s1, s2] = pickNames(rng, SUPPLIERS, 2) as [string, string];
    const rate = rng.pick([12, 18]);
    const local = rng.step(10000, 120000, 1000);
    const away = rng.step(10000, 120000, 1000);
    const half = (local * rate) / 200;
    const igst = (away * rate) / 100;
    const localTotal = local + half + half;
    const awayTotal = away + igst;
    const purchases = local + away;
    const rows = [
      [s1, rupees(local), rupees(half), rupees(half), '—', rupees(localTotal)],
      [s2, rupees(away), '—', '—', rupees(igst), rupees(awayTotal)],
    ];
    const answer: EntryLine[] = [
      line(AC.purchases, 'dr', purchases),
      line(AC.inputCgst, 'dr', half),
      line(AC.inputSgst, 'dr', half),
      line(AC.inputIgst, 'dr', igst),
      line(acc(s1), 'cr', localTotal),
      line(acc(s2), 'cr', awayTotal),
    ];
    return entryWithSlips(rng, {
      prompt: rich(`The Purchases Book of ${f.firm} for ${m.name} ${m.year} shows the columns below. Show the debits and credits that posting this book makes in the ledger, as one entry.`, [
        table(['Supplier', 'Goods', 'Input CGST', 'Input SGST', 'Input IGST', 'Total'], rows),
      ]),
      conventions: [GST_NET, GST_RATE, WHOLE],
      hints: ['Each column total has its own account.', 'The suppliers are owed the Total column.'],
      working: [
        { title: 'Debits', text: `${AC.purchases} ${rupees(purchases)}; ${AC.inputCgst} ${rupees(half)}; ${AC.inputSgst} ${rupees(half)}; ${AC.inputIgst} ${rupees(igst)}` },
        { title: 'Credits', text: `${acc(s1)} ${rupees(localTotal)}; ${acc(s2)} ${rupees(awayTotal)}` },
      ],
      explanation: 'The goods column goes to Purchases A/c and each GST column to its own input account; the suppliers are credited with the invoice totals.',
      answer,
      narration: `Being credit purchases for ${m.name} ${m.year} posted from the Purchases Book.`,
      distractors: [AC.outputIgst],
      errors: [
        err([line(AC.purchases, 'dr', localTotal + awayTotal), line(acc(s1), 'cr', localTotal), line(acc(s2), 'cr', awayTotal)], 'Debited the whole invoice value to Purchases A/c.', 'GST goes to its input accounts, so that it can be set off against output GST.', true),
        err(
          [line(AC.purchases, 'dr', purchases), line(AC.outputCgst, 'dr', half), line(AC.outputSgst, 'dr', half), line(AC.outputIgst, 'dr', igst), line(acc(s1), 'cr', localTotal), line(acc(s2), 'cr', awayTotal)],
          'Used the output GST accounts.',
          'GST paid on purchases is input GST; output GST is charged on sales.',
        ),
        err([line(AC.purchases, 'dr', purchases), line(AC.inputCgst, 'dr', half), line(AC.inputSgst, 'dr', half), line(AC.inputIgst, 'dr', igst), line(AC.sales, 'cr', localTotal + awayTotal)], 'Credited Sales A/c.', 'The amounts are owed to the suppliers, so the suppliers are credited.'),
      ],
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const col = (i: number) => sumOf(rows.map((r) => readAmount(r[i]) || 0));
    if (rows.length !== 2) return false;
    return entryOk(q, [
      line(AC.purchases, 'dr', col(1)),
      line(AC.inputCgst, 'dr', col(2)),
      line(AC.inputSgst, 'dr', col(3)),
      line(AC.inputIgst, 'dr', col(4)),
      ...rows.map((r) => line(acc(r[0] ?? ''), 'cr', readAmount(r[5]))),
    ]);
  },
};

// ---------------------------------------------------------------- long answer

export const longSubsidiaryTemplate: Template<LongQuestion> = longTemplate({
  id: 'A05.long-subsidiary-books',
  conceptId: 'c1',
  difficulty: 'medium',
  prompts: [
    (f) => `${f.firm} records every transaction in one journal, and the work has fallen behind. Explain the advantages it would gain from keeping subsidiary books, and say what would still go to the Journal proper.`,
    (f) => `The owner of ${f.firm} asks why a growing business should move from one journal to subsidiary books. Set out the advantages, and say what would still go to the Journal proper.`,
  ],
  steps: [
    'Division of work: with several books in place of one journal, the work can be shared among several clerks.',
    'Specialisation and efficiency: a person who keeps the same book for a long time comes to know it fully and handles it well.',
    'Saving of time: several books can be written up at the same time, so the work finishes sooner.',
    'Information at one place: each class of transactions, such as credit sales, can be seen together in its own book.',
    'Easier checking: separate books help to locate errors when the trial balance does not agree, and help to check errors and frauds.',
    'Journal proper still takes opening, closing, adjusting, transfer and rectifying entries, dishonour of bills and anything else no special book fits.',
  ],
  checks: [/Division of work/, /Specialisation/, /Saving of time/, /Information at one place/, /checking/, /Journal proper/],
  hints: ['Think of what changes when one register becomes eight.', 'Close with what no special book can take.'],
  working: 'Give one advantage per point, then list the entries that stay in the Journal proper.',
  explanation: 'Subsidiary books divide the work, build skill, save time, group information and make checking easier, but the Journal proper stays for what no special book fits.',
});

// ---------------------------------------------------------------- set: a month's rough records

export const setMonthBooksTemplate: Template<SetQuestion> = {
  ...meta('A05.set-month-books', 'c1', 'set', 'complex', 8),
  generate(rng, ctx): Body<SetQuestion> | null {
    const f = pickFirm(rng);
    const m = pickMonth(rng);
    const [c1, c2] = pickNames(rng, CUSTOMERS, 2) as [string, string];
    const [s1, s2, s3] = pickNames(rng, SUPPLIERS, 3) as [string, string, string];
    const d = daysIn(rng, 8);
    const g = f.goods[0].name;
    const v = (lo: number, hi: number) => rng.step(lo, hi, 2000);
    const buy1 = v(20000, 90000);
    const buy2 = v(20000, 90000);
    const buyCash = v(10000, 40000);
    const sell1 = v(30000, 120000);
    const sell2 = v(30000, 120000);
    const back = v(4000, 14000);
    const out = v(4000, 14000);
    const van = rng.step(300000, 600000, 10000);
    const rows: [string, number][] = [
      [`Bought ${g} on credit from ${s1}`, buy1],
      [`Sold ${g} on credit to ${c1}`, sell1],
      [`Bought ${g} for cash from ${s3}`, buyCash],
      [`Bought ${g} on credit from ${s2}`, buy2],
      [`${c1} returned ${g}; the amount was credited to the customer’s account`, back],
      [`Sold ${g} on credit to ${c2}`, sell2],
      [`Returned ${g} bought on credit to ${s1}; debit note sent`, out],
      [`Bought a delivery van on credit from ${s2} for use in the business`, van],
    ];
    const purchases = buy1 + buy2;
    const sales = sell1 + sell2;
    const nameBase = `gen:A05.set-month-books:1:${ctx.seed}`;
    const numeric = (n: number, text: string, answer: number, why: string): NumericQuestion => ({
      id: `${nameBase}#${n}`,
      templateId: 'A05.set-month-books',
      topicId: TOPIC,
      conceptId: 'c2',
      kind: 'numeric',
      difficulty: 'complex',
      marks: 2,
      prompt: rich(text),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: why,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: rupees(answer),
      errors: [],
    });
    const entry: EntryQuestion = {
      id: `${nameBase}#4`,
      templateId: 'A05.set-month-books',
      topicId: TOPIC,
      conceptId: 'c4',
      kind: 'entry',
      difficulty: 'complex',
      marks: 2,
      prompt: rich('Pass the entry for the one transaction that goes to the Journal proper.'),
      conventions: [WHOLE],
      hints: [],
      working: [],
      explanation: `The van is an asset bought on credit, so it is journalised: Delivery Van A/c Dr; ${acc(s2)} Cr.`,
      accounts: rng.shuffle(['Delivery Van A/c', acc(s2), AC.purchases, AC.cash, AC.sales]),
      answer: [line('Delivery Van A/c', 'dr', van), line(acc(s2), 'cr', van)],
      narration: 'Being a delivery van bought on credit for use in the business.',
      errors: [],
    };
    return {
      prompt: rich(`The rough records of ${f.firm}, which deals in ${f.trade}, for ${m.name} ${m.year} are below. Answer every part.`, [
        table(['Date', 'Transaction', 'Amount'], rows.map(([t, a], i) => [dateIn(m, d[i] as number), t, rupees(a)])),
      ]),
      conventions: [ALL_BOOKS, NO_GST, 'Amounts shown are net of any trade discount.'],
      hints: ['Sort each row into its book before adding anything.', 'Exactly one row goes to the Journal proper.'],
      working: [
        { title: 'Purchases Book', text: `${rupees(buy1)} + ${rupees(buy2)} = ${rupees(purchases)}` },
        { title: 'Sales Book', text: `${rupees(sell1)} + ${rupees(sell2)} = ${rupees(sales)}` },
        { title: 'Returns books', text: `Sales Returns Book ${rupees(back)}; Purchases Returns Book ${rupees(out)}` },
        { title: 'Other rows', text: 'The cash purchase goes to the Cash Book and the van to the Journal proper.' },
      ],
      explanation: 'Each row belongs to exactly one book. The cash purchase and the van stay out of the Purchases Book.',
      items: [
        numeric(1, 'Find the total of the Purchases Book.', purchases, `Only the two credit purchases of goods enter it: ${rupees(purchases)}.`),
        numeric(2, 'Find the total of the Sales Book.', sales, `The two credit sales enter it: ${rupees(sales)}.`),
        numeric(3, `Find the amount ${c1} owes at the end of the month, if nothing was owed before and nothing has been paid.`, sell1 - back, `${rupees(sell1)} − ${rupees(back)} = ${rupees(sell1 - back)}.`),
        entry,
      ],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const pick = (re: RegExp) => sumOf(rows.filter((r) => re.test(r[1] ?? '')).map((r) => readAmount(r[2])));
    const [a, b, c, e] = q.items;
    const returnedBy = /^(.+?) returned/.exec(rows.find((r) => / returned /.test(r[1] ?? '') && !/^Returned/.test(r[1] ?? ''))?.[1] ?? '')?.[1];
    const owed = sumOf(rows.filter((r) => returnedBy !== undefined && (r[1] ?? '').endsWith(`on credit to ${returnedBy}`)).map((r) => readAmount(r[2])));
    const back = pick(/ returned .*customer/);
    const van = rows.find((r) => /delivery van/.test(r[1] ?? ''));
    const vendor = /from (.+?) for use/.exec(van?.[1] ?? '')?.[1];
    return (
      a?.kind === 'numeric' &&
      b?.kind === 'numeric' &&
      c?.kind === 'numeric' &&
      e?.kind === 'entry' &&
      near(a.answer, pick(/^Bought (?!a delivery).* on credit/)) &&
      near(b.answer, pick(/^Sold .* on credit/)) &&
      near(c.answer, owed - back) &&
      e.answer.some((l) => l.account === 'Delivery Van A/c' && l.side === 'dr' && l.amount === readAmount(van?.[2])) &&
      e.answer.some((l) => l.account === acc(vendor ?? '') && l.side === 'cr' && l.amount === readAmount(van?.[2])) &&
      q.items.reduce((s, i) => s + i.marks, 0) === q.marks
    );
  },
};

export const bookTemplates: Template[] = [
  mcqWhichBookTemplate,
  mcqJournalProperTemplate,
  mcqPostTotalTemplate,
  mcqPostDiscountTemplate,
  tfBooksTemplate,
  tfReturnsTemplate,
  purchasesBookNetTemplate,
  salesBookTotalTemplate,
  returnsBookTotalTemplate,
  formatPurchasesBookTemplate,
  salesBookGstTemplate,
  entryPostSalesBookTemplate,
  entryPostReturnsTemplate,
  entryPostPurchasesGstTemplate,
  longSubsidiaryTemplate,
  setMonthBooksTemplate,
] as Template[];
