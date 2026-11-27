/**
 * A07 Bank reconciliation statement: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Reconciling the bank column of the cash book with the pass book, from either
 * book and either kind of balance, directly or after an adjusted cash book.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A07';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const NOT_ADJUSTED = 'The cash book has not yet been adjusted for any of the items listed.';
const BRS_LAYOUT =
  'Enter each item in the Plus or the Minus column. The Total row shows both column totals; the last line shows the result (Plus total less Minus total): a favourable balance in the Plus column, an overdraft in the Minus column.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Cash book and pass book',
    oneLiner: 'The bank column of the cash book and the pass book record the same account from opposite sides, so a favourable balance is a debit in one and a credit in the other.',
    links: ['c5', 'c2'],
  },
  {
    id: 'c2',
    title: 'Timing differences',
    oneLiner: 'Cheques issued but not yet presented, and cheques deposited but not yet credited, are in the cash book before the pass book and clear on their own.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c3',
    title: 'Items the bank records first',
    oneLiner: 'Bank charges, interest, direct deposits, collections, standing instructions and dishonoured cheques reach the pass book before the cash book.',
    links: ['c7', 'c2'],
  },
  {
    id: 'c4',
    title: 'Errors in either book',
    oneLiner: 'An error in the cash book is corrected in the cash book; an error by the bank is corrected by the bank and appears only in the statement.',
    links: ['c7', 'c2'],
  },
  {
    id: 'c5',
    title: 'Favourable balance and overdraft',
    oneLiner: 'A favourable balance is money the bank owes the business; an overdraft is money the business owes the bank and is worked as a minus figure.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c6',
    title: 'Starting from either book',
    oneLiner: 'Starting from the cash book, add what makes the pass book higher and deduct what makes it lower; starting from the pass book, every direction is reversed.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c7',
    title: 'Adjusted cash book, then the statement',
    oneLiner: 'First enter in the cash book what it missed or got wrong; the statement then starts from the adjusted balance and lists only timing differences and bank errors.',
    links: ['c3', 'c4'],
  },
];

// ---------------------------------------------------------------- the worked example

/** Kaveri Agencies, 31 March 2026. The figures are checked in the pack test by reading the items back. */
export const EXAMPLE = {
  firm: 'Kaveri Agencies',
  date: '31 March 2026',
  cashBook: 58400,
  issued: 12600,
  deposited: 9800,
  charges: 350,
  interest: 1150,
  direct: 7000,
  dishonoured: 4500,
} as const;

const E = EXAMPLE;

export const EXAMPLE_START = `On ${E.date} the bank column of the cash book of ${E.firm} showed a debit balance of ${r(E.cashBook)}.`;

export const EXAMPLE_ITEMS = [
  `Cheques of ${r(E.issued)} issued to suppliers in the last week of March had not been presented for payment by 31 March.`,
  `Cheques of ${r(E.deposited)} paid into the bank on 31 March had not yet been collected and credited by the bank.`,
  `The pass book shows bank charges of ${r(E.charges)} not yet entered in the cash book.`,
  `Interest of ${r(E.interest)} on the bank balance was credited in the pass book but not entered in the cash book.`,
  `Ravi Stores paid ${r(E.direct)} directly into the firm’s bank account; the cash book does not show it.`,
  `A cheque of ${r(E.dishonoured)} from Asha Retail, deposited and entered in the cash book, was dishonoured; only the pass book records the dishonour.`,
];

const plusTotal = E.cashBook + E.issued + E.interest + E.direct;
const minusTotal = E.deposited + E.charges + E.dishonoured;
const passBook = plusTotal - minusTotal;
const adjusted = E.cashBook - E.charges + E.interest + E.direct - E.dishonoured;

export const EXAMPLE_RESULT = { plusTotal, minusTotal, passBook, adjusted, fromAdjusted: adjusted + E.issued - E.deposited };

const lessonChecks: Question[] = [
  {
    id: 'lesson:A07:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `On 31 March 2026 the bank column of the cash book of Priya Toy World showed a debit balance of ${r(20000)}. The only difference from the pass book is a cheque of ${r(3000)} issued to a supplier and not yet presented for payment. What is the balance as per the pass book?`,
    },
    conventions: ['The starting figure is the cash book (bank column) balance: a debit balance, which is a favourable balance.', WHOLE_RUPEES],
    hints: ['Has the bank paid the cheque yet?'],
    working: [{ title: 'Pass book', text: `${r(20000)} + ${r(3000)} = ${r(23000)}` }],
    explanation: `The cash book has already deducted the cheque but the bank has not paid it, so the pass book still shows the ${r(3000)}: ${r(23000)}.`,
    unit: 'rupees',
    answer: 23000,
    tolerance: 0,
    display: r(23000),
    errors: [
      { value: 17000, mistake: 'Deducted the cheque not yet presented.', why: 'The bank has not paid it yet, so the pass book balance is higher, not lower.', key: true },
      { value: 20000, mistake: 'Left the cheque out.', why: 'Until it is presented, it is exactly what makes the two balances differ.' },
      { value: 3000, mistake: 'Gave only the amount of the cheque.', why: 'The question asks for the pass book balance.' },
    ],
  },
  {
    id: 'lesson:A07:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nIn the worked example, a statement that starts from the pass book balance of ${r(passBook)} adds the bank charges of ${r(E.charges)} to arrive at the cash book balance.`,
    },
    conventions: [],
    hints: ['Which book is lower because of the charges?', 'Starting from the pass book, directions are the reverse of a cash-book start.'],
    working: [
      {
        title: 'Check the statement',
        text: `The charges made the pass book ${r(E.charges)} lower than the cash book, so starting from the pass book they are added back.`,
      },
    ],
    explanation: `True. The bank has deducted the charges but the cash book has not, so the cash book is the higher figure; going from the pass book to the cash book, the ${r(E.charges)} is added.`,
    answer: true,
    reason: `The pass book is ${r(E.charges)} lower because of the charges, so moving from the pass book to the cash book the charges are added.`,
    errors: [
      {
        value: false,
        mistake: 'Used the direction of a cash-book start.',
        why: 'From the pass book every item works the other way: what made the pass book lower is added.',
        key: true,
      },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Kaveri Agencies gets its pass book**',
      'Kaveri Agencies in Madurai keeps a cash book with a bank column. On 31 March the bank column shows that the firm has a good sum in the bank. That afternoon the pass book arrives from the bank, and it shows a different balance.',
      '',
      'Nobody has lost any money. A few cheques the firm wrote last week have not reached the bank yet. Cheques paid in on the last day are still being collected. The bank has taken its charges and added some interest, and a customer paid straight into the account. One customer’s cheque bounced. The bank knew about some of these before the firm did, and the firm knew about others before the bank.',
      '',
      'A **bank reconciliation statement** lists these items and shows, one by one, how the firm’s figure becomes the bank’s figure. When every difference is explained, the firm knows both books are right, or exactly where one is wrong.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why do the books mirror each other?**',
      'The pass book is a copy of the firm’s account in the **bank’s** books. Money in the bank is an asset for the firm, so the cash book shows it as a **debit**; for the bank it is a debt it owes the firm, so the pass book shows it as a **credit**.',
      'That is why a favourable balance is a debit in the cash book and a credit in the pass book, and an overdraft is the reverse.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Which way each item goes (favourable balances)',
      head: ['Item', 'Recorded so far in', 'Starting from the cash book', 'Starting from the pass book'],
      rows: [
        ['Cheques issued but not yet presented', 'Cash book only', 'Add', 'Deduct'],
        ['Cheques deposited but not yet credited', 'Cash book only', 'Deduct', 'Add'],
        ['Bank charges, standing instruction payments', 'Pass book only', 'Deduct', 'Add'],
        ['Interest allowed, direct deposits, collections', 'Pass book only', 'Add', 'Deduct'],
        ['Cheque deposited and later dishonoured', 'Pass book only (the dishonour)', 'Deduct', 'Add'],
        ['Cash book error that made its balance too low', 'Cash book (wrongly)', 'Add', 'Deduct'],
        ['Cash book error that made its balance too high', 'Cash book (wrongly)', 'Deduct', 'Add'],
        ['Wrong debit by the bank', 'Pass book (wrongly)', 'Deduct', 'Add'],
        ['Wrong credit by the bank', 'Pass book (wrongly)', 'Add', 'Deduct'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: `Worked example: ${E.firm} on ${E.date}`,
    md: [
      EXAMPLE_START,
      'The pass book differs because of these items:',
      ...EXAMPLE_ITEMS.map((t, i) => `${i + 1}. ${t}`),
      '',
      `Starting from the cash book, the items that make the pass book higher go in the Plus column and the rest in the Minus column. The pass book balance is ${r(plusTotal)} − ${r(minusTotal)} = ${r(passBook)}.`,
    ].join('\n'),
    table: {
      head: ['Particulars', 'Plus ₹', 'Minus ₹'],
      rows: [
        ['Balance as per Cash Book', r(E.cashBook), '—'],
        ['Cheques issued but not presented', r(E.issued), '—'],
        ['Interest credited by the bank', r(E.interest), '—'],
        ['Direct deposit by a customer', r(E.direct), '—'],
        ['Cheques deposited but not credited', '—', r(E.deposited)],
        ['Bank charges not in the cash book', '—', r(E.charges)],
        ['Cheque dishonoured', '—', r(E.dishonoured)],
        ['Total', r(plusTotal), r(minusTotal)],
        ['Balance as per Pass Book', r(passBook), '—'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'The method, step by step',
    steps: [
      { title: 'Name the starting figure', md: 'Say which book it comes from and which side it is on. A favourable balance goes in the Plus column; an overdraft is a minus figure and goes in the Minus column.' },
      { title: 'Sort the items', md: 'Timing differences, items only the bank has recorded, errors in the cash book, errors by the bank.' },
      { title: 'Choose each item’s column', md: 'Ask whether the item makes the pass book higher or lower than the cash book. Starting from the cash book, higher means Plus; starting from the pass book, higher means Minus.' },
      { title: 'Total and read the result', md: 'Plus total less Minus total. A positive result is a favourable balance; a negative result is an overdraft. The result need not keep the sign of the starting figure: a favourable cash book balance can sit beside an overdraft in the pass book, and the other way round.' },
      {
        title: 'Or adjust the cash book first',
        md: `Enter in the cash book only what it missed or got wrong: in the example the charges, interest, direct deposit and dishonour give an adjusted balance of ${r(adjusted)}. The statement then needs only the timing differences: ${r(adjusted)} + ${r(E.issued)} − ${r(E.deposited)} = ${r(passBook)}.`,
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why do the directions flip?**',
      'Every item is a gap between the two books. Starting from the cash book you walk towards the pass book; starting from the pass book you walk the same gap the other way, so every add becomes a deduct.',
      'An overdraft is just a minus balance. An item that raises the bank balance makes an overdraft smaller, which is why it still goes in the Plus column.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const cards: Card[] = [
  {
    id: 'A07.card.01',
    conceptId: 'c1',
    front: 'Which side shows a favourable balance in each book?',
    back: 'Debit in the bank column of the cash book; credit in the pass book.',
    example: `Kaveri Agencies has ${r(58400)} in the bank: a debit balance in its cash book, a credit balance in its pass book.`,
    usualMistake: 'Reading a pass book credit balance as an overdraft because a credit balance in the cash book would be one.',
  },
  {
    id: 'A07.card.02',
    conceptId: 'c1',
    front: 'Why do the cash book and the pass book disagree on a date?',
    back: 'Some items are recorded in one book before the other, and either book may contain an error.',
    example: `A cheque of ${r(5000)} issued on 29 March is in the cash book at once but reaches the pass book only when it is presented.`,
    usualMistake: 'Assuming that a difference always means a mistake somewhere.',
  },
  {
    id: 'A07.card.03',
    conceptId: 'c2',
    front: 'Cheques issued but not yet presented',
    back: 'Already deducted in the cash book, not yet paid by the bank: the pass book balance is higher.',
    example: `Cash book ${r(40000)}; cheques of ${r(6000)} not presented: pass book ${r(46000)}.`,
    usualMistake: 'Deducting these cheques when starting from the cash book.',
  },
  {
    id: 'A07.card.04',
    conceptId: 'c2',
    front: 'Cheques deposited but not yet credited',
    back: 'Already added in the cash book, not yet collected by the bank: the pass book balance is lower.',
    example: `Cash book ${r(40000)}; cheques of ${r(9000)} not yet credited: pass book ${r(31000)}.`,
    usualMistake: 'Adding these cheques because they are receipts.',
  },
  {
    id: 'A07.card.05',
    conceptId: 'c3',
    front: 'Bank charges and interest found only in the pass book',
    back: 'Charges make the pass book lower; interest allowed makes it higher. Both are later entered in the cash book.',
    example: `Cash book ${r(30000)}; charges ${r(400)}, interest ${r(900)}: pass book ${r(30500)}.`,
    usualMistake: 'Ignoring these because the business did not make the entry itself.',
  },
  {
    id: 'A07.card.06',
    conceptId: 'c3',
    front: 'A cheque deposited and later dishonoured',
    back: 'The bank takes the amount back; until the cash book is told, the pass book balance is lower.',
    example: `A customer’s cheque of ${r(4500)} bounces: from a cash book balance of ${r(58400)}, deduct ${r(4500)}.`,
    usualMistake: 'Treating the dishonour as a cheque never recorded and leaving it out.',
  },
  {
    id: 'A07.card.07',
    conceptId: 'c4',
    front: 'An error in the cash book',
    back: 'Corrected in the cash book. Ask whether it made the cash book balance too high or too low.',
    example: `Receipts side overcast by ${r(1000)}: the cash book is ${r(1000)} too high, so the pass book is ${r(1000)} lower.`,
    usualMistake: 'Adjusting by the whole cheque when only the wrong part of the amount differs.',
  },
  {
    id: 'A07.card.08',
    conceptId: 'c4',
    front: 'An error made by the bank',
    back: 'The bank corrects it; the cash book is right. It appears in the statement until the bank reverses it.',
    example: `The bank wrongly debits ${r(2500)} to the firm’s account: from the cash book, deduct ${r(2500)} to reach the pass book.`,
    usualMistake: 'Passing an entry in the cash book for the bank’s mistake.',
  },
  {
    id: 'A07.card.09',
    conceptId: 'c5',
    front: 'What is an overdraft?',
    back: 'Money the business owes the bank: a credit balance in the cash book, a debit balance in the pass book.',
    example: `A pass book debit balance of ${r(25000)} means the firm owes the bank ${r(25000)}.`,
    usualMistake: 'Calling a pass book debit balance favourable.',
  },
  {
    id: 'A07.card.10',
    conceptId: 'c5',
    front: 'Working with an overdraft',
    back: 'Treat it as a minus figure. An item that raises the bank balance makes the overdraft smaller.',
    example: `Cash book overdraft ${r(25000)}; cheques of ${r(8000)} not presented: pass book overdraft ${r(17000)}.`,
    usualMistake: 'Adding the cheques to the overdraft as if it were a favourable balance.',
  },
  {
    id: 'A07.card.15',
    conceptId: 'c5',
    front: 'When the result changes sign',
    back: 'If the Minus total is the larger, the other book shows an overdraft even though the starting balance was favourable; if the Plus total is the larger, an overdraft start ends as a favourable balance.',
    example: `Cash book debit balance ${r(6000)}; cheques of ${r(9500)} deposited but not yet credited: pass book overdraft ${r(3500)}.`,
    usualMistake: 'Writing the difference as a favourable balance just because the starting balance was favourable.',
  },
  {
    id: 'A07.card.11',
    conceptId: 'c6',
    front: 'Starting from the cash book',
    back: 'Add what makes the pass book higher; deduct what makes it lower.',
    example: `From a cash book balance of ${r(50000)}, interest ${r(1200)} is added and charges ${r(300)} deducted: ${r(50900)}.`,
    usualMistake: 'Forgetting that a starting overdraft goes in the Minus column.',
  },
  {
    id: 'A07.card.12',
    conceptId: 'c6',
    front: 'Starting from the pass book',
    back: 'Every direction is the reverse of a cash-book start.',
    example: `From a pass book balance of ${r(50000)}, cheques of ${r(6000)} not yet credited are added: cash book ${r(56000)}.`,
    usualMistake: 'Using the cash-book directions when the question starts from the pass book.',
  },
  {
    id: 'A07.card.13',
    conceptId: 'c7',
    front: 'What goes into the adjusted cash book?',
    back: 'Items the cash book missed or got wrong: bank charges, interest, direct deposits and payments, dishonours, collections and its own errors.',
    example: `Cash book ${r(58400)} − charges ${r(350)} + interest ${r(1150)} + direct deposit ${r(7000)} − dishonour ${r(4500)} = ${r(61700)}.`,
    usualMistake: 'Putting cheques not yet presented into the adjusted cash book.',
  },
  {
    id: 'A07.card.14',
    conceptId: 'c7',
    front: 'The statement after the adjusted cash book',
    back: 'Starts from the adjusted balance and lists only timing differences and errors made by the bank.',
    example: `${r(61700)} + cheques not presented ${r(12600)} − cheques not credited ${r(9800)} = pass book ${r(64500)}.`,
    usualMistake: 'Listing the bank charges again in the statement after they were entered in the cash book.',
  },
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

export const HW10_START = `On 31 March 2026 the bank column of the cash book of Vikram Paints showed a debit balance of ${r(46800)}.`;
export const HW10_ITEMS = [
  `Cheques of ${r(7500)} issued to suppliers in the last week of March had not been presented for payment by 31 March.`,
  `Cheques of ${r(11200)} paid into the bank on 31 March had not yet been collected and credited by the bank.`,
  `The pass book shows bank charges of ${r(300)} not yet entered in the cash book.`,
  `Joshi Brothers paid ${r(4600)} directly into the firm’s bank account; the cash book does not show it.`,
];

const handwritten: Question[] = [
  {
    ...base(1, 'c1', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nThe pass book of Tara Book House shows a credit balance of ${r(42000)}. This is a favourable balance.` },
    conventions: [],
    hints: ['The pass book is kept by the bank.'],
    working: [{ title: 'Check the statement', text: 'In the bank’s books a credit balance is money the bank owes its customer.' }],
    explanation: 'True. A credit balance in the pass book means the bank owes the firm the money: a favourable balance.',
    answer: true,
    reason: 'The pass book shows the account from the bank’s side, where a credit balance is money owed to the customer.',
    errors: [{ value: false, mistake: 'Read the pass book as if it were the cash book.', why: 'In the cash book a credit balance is an overdraft, but the pass book is the mirror image.', key: true }],
  },
  {
    ...base(2, 'c2', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these is a timing difference between the cash book and the pass book of Rohan Sports Corner?' },
    conventions: [],
    hints: ['A timing difference involves no mistake: one book has simply not caught up yet.'],
    working: [{ title: 'Sort the items', text: 'The cheque not yet presented is recorded correctly by the firm and will be recorded by the bank when presented.' }],
    explanation: 'A cheque issued but not yet presented is a timing difference; the others are a bank item, a cash book error and a bank error.',
    options: [
      { id: 'a', text: 'A cheque issued on 30 March and not yet presented for payment' },
      { id: 'b', text: 'Bank charges recorded only in the pass book' },
      { id: 'c', text: 'Overcasting of the receipts side of the bank column' },
      { id: 'd', text: 'A cheque of another customer wrongly debited by the bank' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Called a bank item a timing difference.', why: 'The bank has recorded the charges correctly; the firm must now enter them in its cash book.', key: true },
      { value: 'c', mistake: 'Called a cash book error a timing difference.', why: 'A casting mistake will never clear on its own; it must be corrected.' },
      { value: 'd', mistake: 'Called a bank error a timing difference.', why: 'The bank made a mistake that it must reverse.' },
    ],
  },
  {
    ...base(3, 'c6', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: {
      text: `On 31 March 2026 the pass book of Fatima Dry Fruits showed a credit balance of ${r(50000)}. The only difference is cheques of ${r(6000)} deposited but not yet credited by the bank. What is the balance as per the cash book?`,
    },
    conventions: ['The starting figure is the pass book balance: a credit balance, which is a favourable balance.'],
    hints: ['Which book already has the cheques?'],
    working: [{ title: 'Cash book', text: `${r(50000)} + ${r(6000)} = ${r(56000)}` }],
    explanation: `The cash book already counts the cheques but the bank has not credited them, so the cash book is higher: ${r(56000)}.`,
    options: [
      { id: 'a', text: r(44000) },
      { id: 'b', text: r(56000) },
      { id: 'c', text: r(50000) },
      { id: 'd', text: r(6000) },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Used the direction of a cash-book start.', why: 'Starting from the pass book, cheques not yet credited are added, because the cash book already includes them.', key: true },
      { value: 'c', mistake: 'Left the cheques out.', why: 'They are the whole difference between the books.' },
      { value: 'd', mistake: 'Gave only the amount of the cheques.', why: 'The question asks for the cash book balance.' },
    ],
  },
  {
    ...base(4, 'c3', 'numeric', 'easy', 2),
    kind: 'numeric',
    prompt: {
      text: `On 31 March 2026 the bank column of the cash book of Nandini Footwear showed a debit balance of ${r(36500)}. The pass book shows bank charges of ${r(450)} and interest of ${r(1200)} credited, neither yet in the cash book. What is the balance as per the pass book?`,
    },
    conventions: ['The starting figure is the cash book (bank column) balance: a debit balance, which is a favourable balance.', WHOLE_RUPEES],
    hints: ['Charges lower the bank’s figure; interest raises it.'],
    working: [{ title: 'Pass book', text: `${r(36500)} − ${r(450)} + ${r(1200)} = ${r(37250)}` }],
    explanation: `The bank has deducted ${r(450)} and added ${r(1200)} that the cash book does not show: ${r(37250)}.`,
    unit: 'rupees',
    answer: 37250,
    tolerance: 0,
    display: r(37250),
    errors: [
      { value: 35750, mistake: 'Turned both items the wrong way round.', why: 'Charges make the pass book lower and interest makes it higher.', key: true },
      { value: 38150, mistake: 'Added both items.', why: 'Bank charges reduce the balance in the pass book.' },
      { value: 34850, mistake: 'Deducted both items.', why: 'Interest allowed by the bank increases the balance in the pass book.' },
    ],
  },
  {
    ...base(5, 'c4', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nThe bank wrongly credited ${r(5000)} belonging to another customer to the account of Imran Crockery House. The firm should enter it on the debit side of its cash book.` },
    conventions: [],
    hints: ['Whose mistake is it?'],
    working: [{ title: 'Check the statement', text: 'The cash book is right; only the bank’s record is wrong.' }],
    explanation: 'False. The error is the bank’s; it will reverse the credit, and until then the amount appears only in the reconciliation statement.',
    answer: false,
    reason: 'A wrong credit by the bank is corrected by the bank, so the firm makes no entry in its cash book.',
    errors: [{ value: true, mistake: 'Corrected the bank’s mistake in the firm’s own books.', why: 'The money is not the firm’s; entering it would make the cash book wrong.', key: true }],
  },
  {
    ...base(6, 'c5', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: `On 31 March 2026 the bank column of the cash book of Deepak Steel Traders showed a credit balance (overdraft) of ${r(25000)}. Cheques of ${r(8000)} issued in March had not been presented for payment, and cheques of ${r(3000)} deposited had not been credited by the bank. What is the overdraft as per the pass book?`,
    },
    conventions: ['The starting figure is the cash book (bank column) balance: a credit balance, which is an overdraft.', 'Give the overdraft as a positive amount in whole rupees.'],
    hints: ['Treat the overdraft as −25,000.', 'Cheques not presented make the pass book higher, so the overdraft there is smaller.'],
    working: [{ title: 'Pass book', text: `−${r(25000)} + ${r(8000)} − ${r(3000)} = −${r(20000)}, an overdraft of ${r(20000)}` }],
    explanation: `The unpresented cheques reduce the overdraft in the pass book and the uncredited cheques increase it: ${r(20000)}.`,
    unit: 'rupees',
    answer: 20000,
    tolerance: 0,
    display: r(20000),
    errors: [
      { value: 30000, mistake: 'Worked the overdraft as if it were a favourable balance.', why: 'With an overdraft, an item that raises the pass book balance makes the overdraft smaller.', key: true },
      { value: 28000, mistake: 'Left out the cheques not presented.', why: 'They are part of the difference.' },
      { value: 17000, mistake: 'Left out the cheques not credited.', why: 'They are part of the difference.' },
    ],
  },
  {
    ...base(7, 'c7', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: `On 31 March 2026 the bank column of the cash book of Sunita Kitchenware showed a debit balance of ${r(72000)}. Cheques of ${r(9000)} issued had not been presented; the pass book shows bank charges of ${r(600)}, a direct deposit of ${r(5400)} by a customer and a dishonoured cheque of ${r(3200)}, none of them yet in the cash book. What is the adjusted cash book balance?`,
    },
    conventions: ['The starting figure is the cash book (bank column) balance: a debit balance, which is a favourable balance.', 'The cash book is adjusted only for the items it must itself record.', WHOLE_RUPEES],
    hints: ['Leave out the cheques not presented: the cash book recorded them correctly.'],
    working: [{ title: 'Adjusted balance', text: `${r(72000)} − ${r(600)} + ${r(5400)} − ${r(3200)} = ${r(73600)}` }],
    explanation: `Only the charges, the direct deposit and the dishonour are entered in the cash book: ${r(73600)}.`,
    unit: 'rupees',
    answer: 73600,
    tolerance: 0,
    display: r(73600),
    errors: [
      { value: 82600, mistake: 'Entered the cheques not presented in the cash book as well.', why: 'They are a timing difference; the cash book recorded them correctly when they were issued.', key: true },
      { value: 70400, mistake: 'Entered the items on the wrong sides.', why: 'Charges and dishonours are credited (deducted); a direct deposit is debited (added).' },
      { value: 72000, mistake: 'Left the cash book unchanged.', why: 'Items known only from the pass book must be entered in the cash book.' },
    ],
  },
  {
    ...base(8, 'c7', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Gurpreet Auto Spares prepares an adjusted cash book before its bank reconciliation statement. Which of these items is not entered in the adjusted cash book?' },
    conventions: [],
    hints: ['The adjusted cash book takes only what the cash book missed or got wrong.'],
    working: [{ title: 'The item', text: 'A wrong debit by the bank is the bank’s mistake: the cash book is right, so it appears only in the statement.' }],
    explanation: 'The wrong debit by the bank stays out of the adjusted cash book; the other three are items the cash book must record or correct.',
    options: [
      { id: 'a', text: 'Bank charges recorded only in the pass book' },
      { id: 'b', text: 'Interest on the bank balance credited only in the pass book' },
      { id: 'c', text: 'A cheque of another customer wrongly debited by the bank' },
      { id: 'd', text: 'A cheque deposited but entered in the cash column of the cash book' },
    ],
    answer: 'c',
    errors: [
      { value: 'd', mistake: 'Thought a cash book error is left for the statement.', why: 'The cheque went into the bank, so the bank column must be debited with it.', key: true },
      { value: 'a', mistake: 'Left bank charges out of the adjusted cash book.', why: 'The charges are real and the cash book has not recorded them yet.' },
      { value: 'b', mistake: 'Left the interest out of the adjusted cash book.', why: 'The interest is real income the cash book has not recorded yet.' },
    ],
  },
  {
    ...base(9, 'c6', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nStarting from a favourable pass book balance, cheques issued but not yet presented are added to arrive at the cash book balance.` },
    conventions: [],
    hints: ['Which book has already deducted the cheques?'],
    working: [{ title: 'Check the statement', text: 'The cash book has deducted the cheques but the bank has not, so the cash book is lower: from the pass book, deduct them.' }],
    explanation: 'False. The cash book is lower than the pass book by the unpresented cheques, so starting from the pass book they are deducted.',
    answer: false,
    reason: 'The cash book has already deducted the unpresented cheques, so going from the pass book to the cash book they must be deducted.',
    errors: [{ value: true, mistake: 'Used the direction of a cash-book start.', why: 'From the pass book every item works the other way round.', key: true }],
  },
  {
    ...base(10, 'c2', 'format', 'medium', 5),
    kind: 'format',
    prompt: {
      text: `${HW10_START} Prepare a bank reconciliation statement as at that date, starting from the cash book figure, to find the figure as per the pass book.`,
      tables: [{ head: ['No.', 'Item'], rows: HW10_ITEMS.map((t, i) => [String(i + 1), t]) }],
    },
    conventions: ['The starting figure is the cash book (bank column) balance: a debit balance, which is a favourable balance.', NOT_ADJUSTED, BRS_LAYOUT, 'Amounts are in whole rupees.'],
    hints: ['Unpresented cheques and the direct deposit make the pass book higher.', 'Uncredited cheques and the charges make it lower.'],
    working: [
      { title: 'Plus', text: `${r(46800)} + ${r(7500)} + ${r(4600)} = ${r(58900)}` },
      { title: 'Minus', text: `${r(11200)} + ${r(300)} = ${r(11500)}` },
      { title: 'Result', text: `${r(58900)} − ${r(11500)} = ${r(47400)}` },
    ],
    explanation: `The Plus column totals ${r(58900)} and the Minus column ${r(11500)}, so the pass book shows a favourable balance of ${r(47400)}.`,
    title: 'Bank Reconciliation Statement of Vikram Paints as at 31 March 2026',
    columns: ['Plus ₹', 'Minus ₹'],
    labels: [
      'Cheques issued but not presented',
      'Direct deposit by a customer',
      'Cheques deposited but not credited',
      'Bank charges not in the cash book',
      'Total',
      'Balance as per Pass Book',
      'Overdraft as per Pass Book',
      'Interest credited by the bank',
    ],
    answer: [
      { label: 'Balance as per Cash Book', cells: [46800, null], given: true },
      { label: 'Cheques issued but not presented', cells: [7500, null] },
      { label: 'Direct deposit by a customer', cells: [4600, null] },
      { label: 'Cheques deposited but not credited', cells: [null, 11200] },
      { label: 'Bank charges not in the cash book', cells: [null, 300] },
      { label: 'Total', cells: [58900, 11500], subtotal: true },
      { label: 'Balance as per Pass Book', cells: [47400, null] },
    ],
    alternatives: { 'Balance as per Pass Book': ['Credit balance as per Pass Book'], Total: ['Totals'] },
    errors: [
      { value: 'Cheques issued but not presented', mistake: 'Put cheques issued but not presented in the Minus column.', why: 'The bank has not paid them yet, so the pass book is higher.', key: true },
      { value: 'Cheques deposited but not credited', mistake: 'Put cheques deposited but not credited in the Plus column.', why: 'The bank has not credited them yet, so the pass book is lower.' },
    ],
  },
  {
    ...base(11, 'c1', 'long', 'medium', 4),
    kind: 'long',
    prompt: { text: 'Distinguish between a cash book (bank column) and a pass book, with reference to the books of Lakshmi Silk Emporium.' },
    conventions: [],
    hints: ['Think of who keeps each book, which side entries go on, what a balance means, and what each is used for.'],
    working: [{ title: 'Plan the answer', text: 'Four points: who keeps it, sides of entries, meaning of a balance, purpose.' }],
    explanation: 'The cash book is the firm’s own record and the pass book the bank’s copy of its account, so their entries and balances mirror each other.',
    steps: [
      { text: 'Kept by: the cash book is written up by the firm itself; the pass book is a copy of the firm’s account written up by the bank.', marks: 1 },
      { text: 'Entries: money paid into the bank is debited in the cash book and credited in the pass book; withdrawals and cheques paid are credited in the cash book and debited in the pass book.', marks: 1 },
      { text: 'Balance: a favourable balance is a debit in the cash book and a credit in the pass book; an overdraft is the reverse.', marks: 1 },
      { text: 'Purpose: the cash book is part of the firm’s books of account; the pass book tells the firm what the bank has recorded, so the two can be reconciled.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: why the two balances differ'),
  cardsLevel(T, 2, 'Cards: items, directions and balances'),
  questionLevel(T, 3, 'recognition', 'Which book, which side?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First statements', 8, 0.7, {
    kinds: ['numeric', 'format'],
    difficulty: ['easy'],
    handwrittenIds: hw(4),
  }),
  questionLevel(T, 5, 'guided', 'One item at a time', 6, 0.7, {
    kinds: ['numeric', 'mcq', 'entry'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c2', 'c3', 'c4', 'c6', 'c7'],
    handwrittenIds: hw(7),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Statements from either book', 6, 0.7, {
    templateIds: ['A07.format-brs-from-cash-book', 'A07.format-brs-from-pass-book', 'A07.cash-book-from-pass-book', 'A07.mcq-one-item-from-pass-book', 'A07.tf-direction'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 7, 'medium', 'Adjusted cash book first', 6, 0.7, {
    templateIds: ['A07.format-adjusted-cash-book', 'A07.adjusted-cash-book-balance', 'A07.corrected-cash-book', 'A07.mcq-adjusted-cash-book-item', 'A07.tf-adjusted-cash-book'],
    handwrittenIds: hw(8),
  }),
  questionLevel(T, 8, 'complex', 'Overdrafts and harder statements', 6, 0.7, {
    kinds: ['numeric', 'format'],
    difficulty: ['complex'],
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(5, 6, 9, 11),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length reconciliation', 2, 0.6, {
    templateIds: ['A07.set-adjusted-cash-book-and-brs', 'A07.format-brs-exam', 'A07.long-adjusted-cash-book'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Cash book (bank column)', definition: 'The firm’s own record of money paid into and out of its bank account: receipts debited, payments credited.' },
  { term: 'Pass book', definition: 'A copy of the firm’s account in the bank’s books, also called the bank statement; its entries mirror the bank column of the cash book.' },
  { term: 'Bank reconciliation statement', definition: 'A statement drawn up on a date that explains, item by item, the difference between the cash book balance and the pass book balance.' },
  { term: 'Favourable balance', definition: 'Money the bank owes the firm: a debit balance in the cash book, a credit balance in the pass book.' },
  { term: 'Overdraft', definition: 'Money the firm owes the bank: a credit balance in the cash book, a debit balance in the pass book.' },
  { term: 'Timing difference', definition: 'An item recorded correctly in one book and not yet in the other, such as a cheque not yet presented or not yet credited; it clears on its own.' },
  { term: 'Presented', definition: 'Said of a cheque issued by the firm when the payee takes it to the bank for payment; only then does the bank debit the account.' },
  { term: 'Collected and credited', definition: 'Said of a cheque paid in by the firm when the bank has received the money from the drawer’s bank and credited the account.' },
  { term: 'Dishonoured cheque', definition: 'A cheque the drawer’s bank refuses to pay; the bank takes back the amount it had credited.' },
  { term: 'Standing instruction', definition: 'A direction by the firm to its bank to make regular payments, such as insurance premiums, without a cheque each time.' },
  { term: 'Direct deposit', definition: 'An amount a customer pays straight into the firm’s bank account, which the firm learns of from the pass book.' },
  { term: 'Adjusted cash book', definition: 'The cash book after the items it missed or recorded wrongly are entered, giving the correct bank balance; also called an amended cash book.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U3',
    unitTitle: 'Bank Reconciliation Statement',
    title: 'Bank reconciliation statement',
    summary:
      'Why the bank column of the cash book and the pass book disagree, and how to reconcile them: timing differences, items the bank records first, dishonoured cheques and errors, starting from either book with a favourable balance or an overdraft, directly or after an adjusted cash book.',
    order: 7,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
