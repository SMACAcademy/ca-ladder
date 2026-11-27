/**
 * A10 Bills of exchange and promissory notes: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Due dates follow the Negotiable Instruments Act: three days of grace
 * for a bill payable after date or after sight, none on demand (s.22), month and day counting (s.23, s.24),
 * and a public holiday moves the due date to the preceding business day (s.25). The Act itself has no
 * emergency-holiday rule; the accounting rule taught for the exam moves the date to the next business day.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A10';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const WHOLE = 'Amounts are in whole rupees.';
const WHOLE_ANSWER = 'Give the answer in whole rupees.';
const GRACE = 'Three days of grace are added to a bill payable after date or after sight; none are added to a bill payable on demand or at sight.';
const NO_HOLIDAY = 'No public holiday or emergency holiday affects the due date in this question.';
const DAY_COUNT = 'When a term is stated in days, the day on which the term starts is excluded and the last day is included.';
const DISCOUNT_MONTHS = 'Discount is charged on the amount of the bill for the months the bill still has to run, ignoring days of grace.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Bills, promissory notes and their parties',
    oneLiner: 'A bill is an order by the drawer to the drawee to pay the payee; a promissory note is a promise by the maker to pay the payee.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Due date and days of grace',
    oneLiner: 'Add three days of grace to a bill payable after date or after sight, then move the date for any holiday.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c3',
    title: 'Discounting, endorsing and sending for collection',
    oneLiner: 'The holder may keep the bill, discount it with a bank, endorse it to a creditor or send it for collection; the acceptor records none of these.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Dishonour and noting charges',
    oneLiner: 'On dishonour the acceptor owes the amount again plus noting charges; the drawer credits whichever account the bill or the payment sits in.',
    links: ['c3', 'c5', 'c7'],
  },
  {
    id: 'c5',
    title: 'Renewal of a bill with interest',
    oneLiner: 'The old bill is cancelled and a new one accepted for the amount still due plus interest for the new term.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Retiring a bill with a rebate',
    oneLiner: 'An acceptor who pays before the due date gets a rebate for the time saved: a loss to the drawer and a gain to the acceptor.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c7',
    title: 'Insolvency of the acceptor',
    oneLiner: 'When an insolvent acceptor’s estate pays a dividend, the holder writes off the rest of the amount due as bad debts.',
    links: ['c4'],
  },
  {
    id: 'c8',
    title: 'Accommodation bills',
    oneLiner: 'A bill drawn without any trade, only to raise funds; proceeds and discount are shared in the agreed ratio.',
    links: ['c3', 'c1'],
  },
  {
    id: 'c9',
    title: 'Bills Receivable and Bills Payable books',
    oneLiner: 'Bills received go to the Bills Receivable Book and bills accepted to the Bills Payable Book; their totals are posted to the bills accounts.',
    links: ['c1', 'c3'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A10:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Meera Handlooms draws a bill on Rohit Stores on 14 January 2026, payable 3 months after date. On what date does it fall due?' },
    conventions: [GRACE, NO_HOLIDAY],
    hints: ['Three months after 14 January 2026 is 14 April 2026.', 'Then add the days of grace.'],
    working: [
      { title: 'Term ends', text: '14 January 2026 + 3 months = 14 April 2026' },
      { title: 'Days of grace', text: '14 April 2026 + 3 days = 17 April 2026' },
    ],
    explanation: 'The term ends on 14 April 2026, and three days of grace make the due date 17 April 2026.',
    options: [
      { id: 'a', text: '14 April 2026' },
      { id: 'b', text: '17 April 2026' },
      { id: 'c', text: '16 April 2026' },
      { id: 'd', text: '11 April 2026' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Left out the three days of grace.', why: 'A bill payable after date gets three days of grace after its term ends.', key: true },
      { value: 'c', mistake: 'Counted the day the term ends as the first day of grace.', why: 'The three days of grace follow the end of the term: 15, 16 and 17 April 2026.' },
      { value: 'd', mistake: 'Took the days of grace off instead of adding them.', why: 'Days of grace extend the time to pay; they are added to the end of the term.' },
    ],
  },
  {
    id: 'lesson:A10:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nWhen Meera Handlooms discounts the bill accepted by Rohit Stores, Rohit Stores debits Bills Payable Account and credits Bank Account.` },
    conventions: [],
    hints: ['Has Rohit Stores paid anything when the bill is discounted?', 'Discounting is a dealing between the holder and the bank.'],
    working: [{ title: 'Check the statement', text: 'Rohit Stores still owes the full bill and pays it on the due date to whoever holds it, so it passes no entry on discounting.' }],
    explanation: 'False. The acceptor passes no entry when the holder discounts the bill; the bill payable stays until it is paid or dishonoured.',
    answer: false,
    reason: 'Discounting is a dealing between the holder and the bank; the acceptor still owes the same bill and records nothing until the due date.',
    errors: [
      {
        value: true,
        mistake: 'Treated discounting as payment by the acceptor.',
        why: 'The acceptor pays only on the due date, to whoever then holds the bill.',
        key: true,
      },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Meera Handlooms and Rohit Stores**',
      `On 14 January 2026, Meera Handlooms in Kochi sells cotton sarees worth ${r(120000)} to Rohit Stores, a shop in Thrissur, on three months’ credit. Meera Handlooms wants the money on time and may need cash before then, so it writes an order: “Three months after date, pay to us or our order ${r(120000)} for value received.” It addresses the order to Rohit Stores and signs it.`,
      '',
      'Rohit Stores writes “Accepted” across it, signs, and sends it back. That paper is a **bill of exchange**. Meera Handlooms, who wrote the order, is the **drawer**. Rohit Stores, who is ordered to pay and has accepted, is the **drawee** or **acceptor**. The person to be paid, here Meera Handlooms itself, is the **payee**.',
      '',
      'Had Rohit Stores instead written and signed “We promise to pay Meera Handlooms…”, the paper would be a **promissory note**, with only two parties: the **maker** (Rohit Stores) and the **payee** (Meera Handlooms). A note needs no acceptance.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why use a bill instead of plain credit?**',
      'An open account is only a debt in the books. An accepted bill is a written, signed promise for a fixed sum on a fixed date, so it is good evidence and is easy to enforce.',
      'Better still, it can be turned into cash before the due date: Meera Handlooms can **discount** it with a bank (get the money now, less a charge), **endorse** it to one of its own suppliers instead of paying cash, or ask the bank to **collect** it on the due date.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: finding the due date',
    steps: [
      { title: 'End of the term', md: 'The bill is payable 3 months after 14 January 2026, so the term ends on 14 April 2026. Months are counted by the calendar; if the final month has no matching date (a bill of 31 January for one month), the term ends on the last day of that month (28 February in 2026).' },
      { title: 'Days of grace', md: 'A bill payable after date or after sight gets **three days of grace**: 14 April 2026 + 3 days = **17 April 2026**. A bill payable on demand or at sight gets none.' },
      { title: 'A term in days', md: 'For a term in days, count from the day after the bill is drawn (or, after sight, accepted). A bill of 10 March 2026 at 60 days after date: 21 days of March, 30 of April and 9 of May bring the term to 9 May 2026, and the due date is 12 May 2026.' },
      { title: 'Holidays', md: 'If the due date is a **public holiday** (Sundays included), the bill is payable on the **preceding business day**: had 17 April 2026 been a public holiday, the bill would be due on 16 April 2026. If the Government declares an **emergency holiday** on the due date, the bill is payable on the **next business day**: 18 April 2026.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'Who records what: drawer Meera Handlooms, acceptor Rohit Stores',
      head: ['Event', 'Books of the drawer (Meera Handlooms)', 'Books of the acceptor (Rohit Stores)'],
      rows: [
        ['Bill accepted', 'Bills Receivable Dr, To Rohit Stores', 'Meera Handlooms Dr, To Bills Payable'],
        ['Bill discounted with the bank', 'Bank Dr and Discount on Bills Dr, To Bills Receivable', 'No entry'],
        ['Bill endorsed to a supplier', 'Supplier Dr, To Bills Receivable', 'No entry'],
        ['Bill sent for collection', 'Bills Sent for Collection Dr, To Bills Receivable', 'No entry'],
        ['Bill met on the due date', 'Bank Dr, To Bills Receivable (or Bills Sent for Collection); no entry if discounted or endorsed', 'Bills Payable Dr, To Bank'],
        ['Bill dishonoured, noting charges paid', 'Rohit Stores Dr (amount and noting), To Bills Receivable, Bank or the endorsee, and To the payer of the noting charges', 'Bills Payable Dr and Noting Charges Dr, To Meera Handlooms'],
        ['Bill retired early with rebate', 'Bank Dr and Rebate on Bills Dr, To Bills Receivable', 'Bills Payable Dr, To Bank and To Rebate on Bills'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Renewal with interest',
    md: [
      `On 17 April 2026 Rohit Stores cannot meet the bill of ${r(120000)}. It pays ${r(30000)} in cash and accepts a new bill for the balance, payable 2 months after date, with interest at 12% a year.`,
      `Amount renewed: ${r(120000)} − ${r(30000)} = ${r(90000)}. Interest: ${r(90000)} × 12% × 2/12 = ${r(1800)}. New bill: ${r(90000)} + ${r(1800)} = **${r(91800)}**.`,
      'Meera Handlooms cancels the old bill (Rohit Stores Dr, To Bills Receivable), charges interest (Rohit Stores Dr, To Interest), records the cash (Cash Dr, To Rohit Stores) and the new bill (Bills Receivable Dr, To Rohit Stores). Rohit Stores passes the mirror entries.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the acceptor bears the noting charges, and why the account credited changes**',
      'When a bill is dishonoured, a Notary Public records the fact; the fee is the **noting charge**. The acceptor caused the dishonour, so the acceptor is always debited with it.',
      'On the drawer’s side, credit the account where the bill or the claim sits at that moment: Bills Receivable if the drawer still holds it, Bank if it was discounted, the endorsee if it was endorsed, Bills Sent for Collection if it is with the bank for collection.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Other cases**',
      '• **Retirement**: an acceptor who pays early gets a **rebate** for the time saved, at the agreed rate.',
      '• **Insolvency**: if the acceptor becomes insolvent, the holder receives only a dividend (so many paise in the rupee) on the amount due, including any noting charges, and writes off the rest as **bad debts**.',
      '• **Accommodation bills** are drawn without any trade, only to raise funds by discounting. When the funds are shared, the discount is shared in the same ratio, and before the due date the drawer sends the acceptor the drawer’s share of the amount of the bill, so that the acceptor can meet it.',
      '• **Bills books**: bills received are listed in the **Bills Receivable Book**, whose periodic total is debited to Bills Receivable Account; bills accepted are listed in the **Bills Payable Book**, whose total is credited to Bills Payable Account. Personal accounts are posted bill by bill.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A10.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Parties to a bill of exchange', 'Drawer: writes the order. Drawee: is ordered to pay and, on accepting, becomes the acceptor. Payee: is to be paid; the drawer may also be the payee.', `Anil Traders draws a bill for ${r(50000)} on Sunita Stores payable to Anil Traders’ order: Anil Traders is drawer and payee, Sunita Stores the drawee.`, 'Calling the person who pays the payee, or the drawer the drawee.'),
  card(2, 'c1', 'Bill of exchange compared with a promissory note', 'A bill is an order with three parties that must be accepted; the drawer is liable only if the acceptor fails to pay. A note is a promise by the maker, with two parties, needs no acceptance, and its maker is liable from the start.', `Sunita Stores signs “We promise to pay Anil Traders ${r(50000)} three months after date”: a promissory note, Sunita Stores the maker.`, 'Thinking a promissory note must be accepted.'),
  card(3, 'c2', 'Due date of a bill payable after date', 'End of the term counted from the date of the bill, plus three days of grace. A bill on demand or at sight has no days of grace. After sight, count from the date of acceptance.', `A bill of ${r(40000)} dated 5 June 2026 at 2 months after date: 5 August 2026 + 3 days = 8 August 2026.`, 'Leaving out the days of grace, or counting an after-sight bill from the date of the bill.'),
  card(4, 'c2', 'Due date on a holiday', 'Public holiday (including Sunday): payable on the preceding business day. Emergency holiday declared by the Government: payable on the next business day.', `A bill of ${r(60000)} due on a public holiday falling on a Monday is payable on the Saturday before, since the Sunday is also a holiday.`, 'Moving forward for a public holiday, or stopping on a Sunday.'),
  card(5, 'c2', 'Terms in days and month-end dates', 'Days: exclude the starting day, include the last. Months: same date of the final month, or its last day if that date does not exist.', `A bill of ${r(25000)} dated 31 January 2026 at 1 month: term ends 28 February 2026, due 3 March 2026.`, 'Carrying the missing days into March and getting 6 March.'),
  card(6, 'c3', 'Entry for discounting a bill (drawer)', 'Bank A/c Dr (amount less discount), Discount on Bills A/c Dr (discount), To Bills Receivable A/c (full amount). Discount = amount × rate × months left ÷ 12.', `Bill ${r(60000)}, 2 months left, 12%: discount ${r(1200)}; Bank Dr ${r(58800)}, Discount Dr ${r(1200)}, To Bills Receivable ${r(60000)}.`, 'Charging discount for the whole term, or crediting the acceptor.'),
  card(7, 'c3', 'Endorsing a bill and sending it for collection', 'Endorsed: Creditor A/c Dr, To Bills Receivable A/c. Sent for collection: Bills Sent for Collection A/c Dr, To Bills Receivable A/c; on collection, Bank Dr, To Bills Sent for Collection.', `A bill of ${r(35000)} endorsed to Kiran Mills: Kiran Mills A/c Dr ${r(35000)}, To Bills Receivable ${r(35000)}.`, 'Crediting the acceptor instead of Bills Receivable.'),
  card(8, 'c3', 'What the acceptor records when the holder deals with the bill', 'Nothing. Discounting, endorsing and sending for collection are the holder’s dealings; the acceptor still owes the same bill payable until it is paid or dishonoured.', `Sunita Stores accepted a bill of ${r(50000)}; when Anil Traders discounts it, Sunita Stores passes no entry.`, 'Debiting Bills Payable in the acceptor’s books when the bill is discounted.'),
  card(9, 'c4', 'Dishonour in the drawer’s books', 'Acceptor Dr with the amount plus noting charges. Credit Bills Receivable if the bill was held, Bank if discounted, the endorsee if endorsed, Bills Sent for Collection if sent; credit the payer of the noting charges.', `Discounted bill ${r(30000)} dishonoured, bank pays noting ${r(200)}: Acceptor Dr ${r(30200)}, To Bank ${r(30200)}.`, 'Crediting Bills Receivable for a bill that was already discounted or endorsed.'),
  card(10, 'c4', 'Noting charges', 'The fee of the Notary Public who records the dishonour. Whoever pays it first, it is charged on to the acceptor. In the acceptor’s books: Bills Payable Dr, Noting Charges Dr, To Drawer.', `Bill ${r(45000)} dishonoured, noting ${r(300)}: acceptor credits the drawer with ${r(45300)}.`, 'Treating noting charges as the drawer’s own expense.'),
  card(11, 'c5', 'Renewal of a bill', 'Cancel the old bill, charge interest on the amount renewed (amount due less cash paid) for the new term, and record the new bill for the amount renewed plus interest.', `Bill ${r(80000)}, cash ${r(20000)}, new bill 3 months at 12%: interest ${r(1800)}, new bill ${r(61800)}.`, 'Charging interest on the full old bill, ignoring the cash paid.'),
  card(12, 'c6', 'Retiring a bill with a rebate', 'Rebate = amount × rate × months (or days) early. Drawer: Bank Dr, Rebate on Bills Dr, To Bills Receivable. Acceptor: Bills Payable Dr, To Bank, To Rebate on Bills.', `Bill ${r(72000)} paid 2 months early, rebate 10%: rebate ${r(1200)}, cheque ${r(70800)}.`, 'Allowing rebate for the whole term instead of the time saved.'),
  card(13, 'c7', 'Insolvency of the acceptor', 'Amount due = bill plus noting charges. The estate pays a dividend of so many paise in the rupee; the rest is bad debts (drawer) and a deficiency (acceptor).', `Due ${r(50200)}, dividend 50 paise: received ${r(25100)}, bad debts ${r(25100)}.`, 'Working the dividend on the bill alone and forgetting the noting charges.'),
  card(14, 'c8', 'Sharing an accommodation bill', 'Proceeds after discount are shared in the agreed ratio and so is the discount. The drawer sends the acceptor the acceptor’s share of the proceeds and charges the acceptor with the acceptor’s share of the discount.', `Bill ${r(60000)} discounted for ${r(1800)}, shared 2:1: acceptor gets ${r(19400)} and bears ${r(600)} of discount.`, 'Sending the acceptor a share of the face value and ignoring the discount.'),
  card(15, 'c9', 'Bills Receivable Book and Bills Payable Book', 'BR Book: bills received; total debited to Bills Receivable A/c, each customer credited. BP Book: bills accepted; total credited to Bills Payable A/c, each supplier debited.', `BR Book bills of ${r(60000)}, ${r(75000)} and ${r(50000)}: Bills Receivable A/c Dr ${r(185000)}; each of the three customers credited with its own bill.`, 'Reversing the side of the periodic total.'),
  card(16, 'c9', 'Bills Receivable Account for a period', 'Debit: opening bills and bills received. Credit: bills endorsed, discounted (bank part and discount part), met and dishonoured while held. Balance: bills in hand.', `Opening ${r(40000)} + received ${r(90000)} − endorsed ${r(15000)} − discounted ${r(30000)} − met ${r(25000)} = ${r(60000)} in hand.`, 'Crediting the account again when a bill already endorsed or discounted is dishonoured.'),
];

// ---------------------------------------------------------------- hand-written questions

const hw = (n: number) => `${HW}:${T}:${String(n).padStart(2, '0')}`;

const base = (n: number, conceptId: string, difficulty: Question['difficulty']) => ({
  id: hw(n),
  templateId: 'handwritten',
  topicId: T,
  conceptId,
  difficulty,
});

const handwritten: Question[] = [
  {
    ...base(1, 'c2', 'easy'),
    kind: 'tf',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nA bill dated 10 March 2026 and payable 60 days after date falls due on 12 May 2026.` },
    conventions: [DAY_COUNT, NO_HOLIDAY],
    hints: ['Count 60 days from 11 March.', 'Then think about days of grace.'],
    working: [{ title: 'Check the statement', text: 'March 21 days + April 30 days + May 9 days = 60 days, ending 9 May 2026; + 3 days of grace = 12 May 2026.' }],
    explanation: 'True. The term ends on 9 May 2026 and three days of grace make the due date 12 May 2026.',
    answer: true,
    reason: 'The 60 days end on 9 May 2026 and three days of grace are added for a bill payable after date, giving 12 May 2026.',
    errors: [{ value: false, mistake: 'Thought the bill is due when the 60 days end.', why: 'A bill payable after date gets three days of grace.', key: true }],
  },
  {
    ...base(2, 'c1', 'easy'),
    kind: 'mcq',
    marks: 1,
    prompt: { text: 'Kiran Mills signs a promissory note promising to pay Asha Agencies ₹ 75,000 three months after date. Who is primarily liable on the note?' },
    conventions: [],
    hints: ['Who made the promise?'],
    working: [{ title: 'Parties', text: 'Maker: Kiran Mills. Payee: Asha Agencies. The maker is liable from the start.' }],
    explanation: 'Kiran Mills, the maker, promised to pay and is primarily liable.',
    options: [
      { id: 'a', text: 'Kiran Mills, the maker' },
      { id: 'b', text: 'Asha Agencies, the payee' },
      { id: 'c', text: 'Kiran Mills, but only after accepting the note' },
      { id: 'd', text: 'Nobody until the note is endorsed' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Mixed up the maker and the payee.', why: 'The payee receives the money; the maker pays it.' },
      { value: 'c', mistake: 'Thought a promissory note needs acceptance.', why: 'The maker’s signature on the promise is enough; there is no acceptance.', key: true },
      { value: 'd', mistake: 'Thought liability starts with endorsement.', why: 'The maker is liable from the moment the note is made and delivered.' },
    ],
  },
  {
    ...base(3, 'c5', 'medium'),
    kind: 'numeric',
    marks: 3,
    prompt: {
      text: 'Asha Agencies cannot meet a bill of ₹ 84,000 drawn by Kiran Mills. It pays ₹ 24,000 in cash and accepts a new bill for the balance, payable 3 months after date, with interest at 15% a year. Find the amount of the new bill.',
    },
    conventions: ['Interest is charged at 15% a year for the term of the new bill, on the amount renewed (the amount due less any cash paid), ignoring days of grace.', WHOLE_ANSWER],
    hints: ['Amount renewed = old bill − cash.', 'Add interest on the amount renewed for 3 months.'],
    working: [
      { title: 'Amount renewed', text: `${r(84000)} − ${r(24000)} = ${r(60000)}` },
      { title: 'Interest', text: `${r(60000)} × 15% × 3/12 = ${r(2250)}` },
      { title: 'New bill', text: `${r(60000)} + ${r(2250)} = ${r(62250)}` },
    ],
    explanation: `The new bill is the ${r(60000)} still due plus ${r(2250)} of interest: ${r(62250)}.`,
    unit: 'rupees',
    answer: 62250,
    tolerance: 0,
    display: r(62250),
    errors: [
      { value: 63150, mistake: 'Charged interest on the full amount of the old bill.', why: `Interest runs only on the ${r(60000)} left after the cash payment.`, key: true },
      { value: 60000, mistake: 'Left out the interest.', why: 'The new bill includes interest for its 3-month term.' },
      { value: 87150, mistake: 'Did not deduct the cash paid.', why: `${r(24000)} was paid in cash and reduces the amount renewed.` },
    ],
  },
  {
    ...base(4, 'c4', 'medium'),
    kind: 'entry',
    marks: 3,
    prompt: {
      text: 'Kiran Mills had discounted with the bank a bill of ₹ 56,000 accepted by Asha Agencies. The bill was dishonoured on the due date, and the bank paid noting charges of ₹ 250. Pass the entry in the books of Kiran Mills.',
    },
    conventions: [WHOLE, 'The noting charges are to be recovered from the acceptor.'],
    hints: ['Bills Receivable was closed when the bill was discounted.', 'The bank takes back the amount and the noting charges.'],
    working: [{ title: 'Entry', text: `Asha Agencies A/c Dr ${r(56250)}, To Bank A/c ${r(56250)}.` }],
    explanation: `The bank recovers ${r(56250)} from Kiran Mills, which claims it from Asha Agencies.`,
    accounts: ['Asha Agencies A/c', 'Bank A/c', 'Bills Receivable A/c', 'Noting Charges A/c'],
    answer: [
      { account: 'Asha Agencies A/c', side: 'dr', amount: 56250 },
      { account: 'Bank A/c', side: 'cr', amount: 56250 },
    ],
    narration: 'Being the discounted bill dishonoured and noting charges paid by the bank.',
    errors: [
      {
        value: [
          { account: 'Asha Agencies A/c', side: 'dr', amount: 56250 },
          { account: 'Bills Receivable A/c', side: 'cr', amount: 56000 },
          { account: 'Bank A/c', side: 'cr', amount: 250 },
        ],
        mistake: 'Credited Bills Receivable with the amount of the bill.',
        why: 'The bill left Bills Receivable when it was discounted; the bank now takes the money back.',
        key: true,
      },
      {
        value: [
          { account: 'Asha Agencies A/c', side: 'dr', amount: 56000 },
          { account: 'Bank A/c', side: 'cr', amount: 56000 },
        ],
        mistake: 'Left out the noting charges.',
        why: 'The noting charges paid by the bank are recovered from the acceptor too.',
      },
    ],
  },
  {
    ...base(5, 'c2', 'medium'),
    kind: 'mcq',
    marks: 1,
    prompt: { text: 'A bill dated 20 January 2026, payable 45 days after sight, is accepted on 25 January 2026. On what date does it fall due?' },
    conventions: [NO_HOLIDAY],
    hints: ['Start from the date of acceptance.', 'Count 45 days, then add the days of grace.'],
    working: [
      { title: 'Term', text: 'From 25 January 2026: January 6 days + February 28 days + March 11 days = 45 days, ending 11 March 2026.' },
      { title: 'Days of grace', text: '11 March 2026 + 3 days = 14 March 2026' },
    ],
    explanation: 'Counted from acceptance, the term ends on 11 March 2026; with three days of grace the bill is due on 14 March 2026.',
    options: [
      { id: 'a', text: '9 March 2026' },
      { id: 'b', text: '11 March 2026' },
      { id: 'c', text: '14 March 2026' },
      { id: 'd', text: '13 March 2026' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Counted the term from the date of the bill.', why: 'A bill payable after sight runs from the date of acceptance.', key: true },
      { value: 'b', mistake: 'Left out the three days of grace.', why: 'A bill payable after sight gets three days of grace.' },
      { value: 'd', mistake: 'Counted the day of acceptance as the first day.', why: 'The starting day is excluded when a term is counted in days.' },
    ],
  },
  {
    ...base(6, 'c6', 'easy'),
    kind: 'numeric',
    marks: 2,
    prompt: { text: 'Asha Agencies retires a bill of ₹ 90,000, payable 4 months after date, 2 months before its due date. Kiran Mills allows a rebate at 10% a year. Find the rebate.' },
    conventions: ['Rebate is allowed at 10% a year on the amount of the bill for the months by which it is paid early.', WHOLE_ANSWER],
    hints: ['Rebate is for the time saved only.'],
    working: [{ title: 'Rebate', text: `${r(90000)} × 10% × 2/12 = ${r(1500)}` }],
    explanation: `The bill is paid 2 months early, so the rebate is ${r(1500)}.`,
    unit: 'rupees',
    answer: 1500,
    tolerance: 0,
    display: r(1500),
    errors: [
      { value: 3000, mistake: 'Allowed rebate for the whole term of the bill.', why: 'Only the 2 months saved earn a rebate.', key: true },
      { value: 88500, mistake: 'Gave the amount paid by the acceptor.', why: 'The question asks for the rebate.' },
      { value: 9000, mistake: 'Allowed rebate for a full year.', why: 'The rate is yearly; the bill is paid 2 months early.' },
    ],
  },
  {
    ...base(7, 'c3', 'easy'),
    kind: 'tf',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nKiran Mills endorses to a supplier a bill accepted by Asha Agencies. Asha Agencies passes no entry for the endorsement.` },
    conventions: [],
    hints: ['Does the endorsement change what the acceptor owes?'],
    working: [{ title: 'Check the statement', text: 'The acceptor still owes the same bill and pays whoever holds it on the due date.' }],
    explanation: 'True. Endorsement transfers the bill between holders; the acceptor’s liability on the bill payable does not change.',
    answer: true,
    reason: 'Endorsement is a dealing by the holder; the acceptor still owes the same bill payable and records nothing until it is paid or dishonoured.',
    errors: [{ value: false, mistake: 'Thought the acceptor must record the new holder.', why: 'The acceptor pays whoever holds the bill on the due date, so no entry is needed.', key: true }],
  },
  {
    ...base(8, 'c7', 'complex'),
    kind: 'entry',
    marks: 4,
    prompt: {
      text: 'A bill of ₹ 40,000 drawn by Kiran Mills on Asha Agencies was dishonoured, and noting charges of ₹ 200 paid by Kiran Mills were charged to Asha Agencies. Asha Agencies has become insolvent and its estate pays a first and final dividend of 40 paise in the rupee in cash. Pass the entry in the books of Kiran Mills.',
    },
    conventions: [WHOLE, 'The amount not received is written off as bad debts.'],
    hints: ['Amount due = bill + noting charges.', 'Dividend = 40% of the amount due.'],
    working: [
      { title: 'Amount due', text: `${r(40000)} + ${r(200)} = ${r(40200)}` },
      { title: 'Dividend and bad debts', text: `${r(40200)} × 40% = ${r(16080)}; bad debts ${r(24120)}` },
    ],
    explanation: `Cash of ${r(16080)} is received and ${r(24120)} is written off; Asha Agencies’ account of ${r(40200)} is closed.`,
    accounts: ['Cash A/c', 'Bad Debts A/c', 'Asha Agencies A/c', 'Bills Receivable A/c'],
    answer: [
      { account: 'Cash A/c', side: 'dr', amount: 16080 },
      { account: 'Bad Debts A/c', side: 'dr', amount: 24120 },
      { account: 'Asha Agencies A/c', side: 'cr', amount: 40200 },
    ],
    narration: 'Being the first and final dividend received and the balance written off.',
    errors: [
      {
        value: [
          { account: 'Cash A/c', side: 'dr', amount: 16000 },
          { account: 'Bad Debts A/c', side: 'dr', amount: 24000 },
          { account: 'Asha Agencies A/c', side: 'cr', amount: 40000 },
        ],
        mistake: 'Left out the noting charges.',
        why: `The acceptor owed ${r(40200)}, including the noting charges.`,
        key: true,
      },
      {
        value: [
          { account: 'Cash A/c', side: 'dr', amount: 24120 },
          { account: 'Bad Debts A/c', side: 'dr', amount: 16080 },
          { account: 'Asha Agencies A/c', side: 'cr', amount: 40200 },
        ],
        mistake: 'Swapped the dividend and the bad debt.',
        why: '40 paise in the rupee is what is received; the remaining 60 paise is lost.',
      },
    ],
  },
  {
    ...base(9, 'c8', 'complex'),
    kind: 'numeric',
    marks: 3,
    prompt: {
      text: 'For mutual accommodation Kiran Mills draws a bill of ₹ 72,000 on Asha Agencies, payable 3 months after date. Kiran Mills discounts it at once at 12% a year and shares the proceeds 2:1 with Asha Agencies (Kiran Mills : Asha Agencies). Find the discount borne by Asha Agencies.',
    },
    conventions: [DISCOUNT_MONTHS, 'The discount is borne in the same ratio as the proceeds are shared.', WHOLE_ANSWER],
    hints: ['Find the whole discount first.', 'Asha Agencies bears 1 part out of 3.'],
    working: [
      { title: 'Discount', text: `${r(72000)} × 12% × 3/12 = ${r(2160)}` },
      { title: 'Acceptor’s share', text: `${r(2160)} × 1/3 = ${r(720)}` },
    ],
    explanation: `Asha Agencies uses one third of the funds and bears one third of the discount: ${r(720)}.`,
    unit: 'rupees',
    answer: 720,
    tolerance: 0,
    display: r(720),
    errors: [
      { value: 2160, mistake: 'Charged the whole discount to the acceptor.', why: 'The discount is shared 2:1, like the proceeds.', key: true },
      { value: 1440, mistake: 'Used the drawer’s share of the ratio.', why: 'Asha Agencies’ share is 1 part out of 3.' },
      { value: 23280, mistake: 'Gave the acceptor’s share of the proceeds.', why: 'The question asks for the share of the discount.' },
    ],
  },
  {
    ...base(10, 'c9', 'easy'),
    kind: 'mcq',
    marks: 1,
    prompt: { text: 'Asha Agencies accepts a bill drawn by one of its suppliers. In which book does Asha Agencies record it?' },
    conventions: [],
    hints: ['Is the bill something Asha Agencies will receive money on, or pay?'],
    working: [{ title: 'Classify', text: 'A bill the business accepts is one it must pay: a bill payable.' }],
    explanation: 'Bills accepted are recorded in the Bills Payable Book.',
    options: [
      { id: 'a', text: 'Bills Receivable Book' },
      { id: 'b', text: 'Bills Payable Book' },
      { id: 'c', text: 'Purchases Book' },
      { id: 'd', text: 'Cash Book' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Mixed up the two bills books.', why: 'The Bills Receivable Book records bills received from customers.', key: true },
      { value: 'c', mistake: 'Recorded the bill as a purchase.', why: 'The purchase was recorded when the goods came in; the bill only settles the supplier’s account.' },
      { value: 'd', mistake: 'Treated acceptance as a payment.', why: 'No cash moves when a bill is accepted.' },
    ],
  },
  {
    ...base(11, 'c4', 'medium'),
    kind: 'tf',
    marks: 2,
    prompt: { text: `${TF_ASK}\n\nKiran Mills endorsed to a supplier a bill accepted by Asha Agencies. When the bill is dishonoured, Kiran Mills credits Bills Receivable Account.` },
    conventions: [],
    hints: ['Where did the bill go when it was endorsed?'],
    working: [{ title: 'Check the statement', text: 'Endorsement closed the bill in Bills Receivable. On dishonour: Asha Agencies Dr, To Supplier.' }],
    explanation: 'False. The supplier, who now claims from Kiran Mills, is credited; Bills Receivable was closed on endorsement.',
    answer: false,
    reason: 'Bills Receivable was credited when the bill was endorsed, so on dishonour the endorsee is credited and the acceptor debited.',
    errors: [{ value: true, mistake: 'Thought the endorsed bill is still in Bills Receivable.', why: 'Endorsement removed the bill from Bills Receivable Account.', key: true }],
  },
  {
    ...base(12, 'c3', 'easy'),
    kind: 'numeric',
    marks: 2,
    prompt: { text: 'Kiran Mills holds a bill of ₹ 1,08,000 payable 4 months after date and discounts it with the bank 1 month after the date of the bill, at 12% a year. Find the discount.' },
    conventions: [DISCOUNT_MONTHS, WHOLE_ANSWER],
    hints: ['How many months are still to run?'],
    working: [{ title: 'Discount', text: `${r(108000)} × 12% × 3/12 = ${r(3240)}` }],
    explanation: `Three months remain, so the discount is ${r(3240)}.`,
    unit: 'rupees',
    answer: 3240,
    tolerance: 0,
    display: r(3240),
    errors: [
      { value: 4320, mistake: 'Charged discount for the whole term of the bill.', why: 'One month had already run; only 3 remain.', key: true },
      { value: 104760, mistake: 'Gave the amount received from the bank.', why: 'The question asks for the discount.' },
      { value: 12960, mistake: 'Charged discount for a full year.', why: 'The rate is yearly; only 3 months remain.' },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hws = (...ns: number[]) => ns.map(hw);

const ladder = [
  lessonLevel(T, 1, 'Lesson: an order to pay on a fixed date'),
  cardsLevel(T, 2, 'Cards: dates, entries and rules'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hws(1, 2, 10),
  }),
  questionLevel(T, 4, 'practice', 'First calculations and entries', 8, 0.7, {
    kinds: ['numeric', 'entry'],
    difficulty: ['easy'],
    handwrittenIds: hws(6, 12),
  }),
  questionLevel(
    T,
    5,
    'guided',
    'Guided practice',
    6,
    0.7,
    { kinds: ['tf', 'mcq', 'numeric', 'entry'], difficulty: ['medium'], handwrittenIds: hws(3, 5) },
    { hintsOpen: true },
  ),
  questionLevel(T, 6, 'medium', 'Due dates and discounting', 8, 0.7, {
    templateIds: [
      'A10.mcq-due-date-days',
      'A10.mcq-due-date-after-sight',
      'A10.discount-on-bill',
      'A10.entry-collection',
      'A10.entry-endorsee-receives',
      'A10.mcq-drawee-entry',
    ],
    handwrittenIds: hws(7),
  }),
  questionLevel(T, 7, 'medium', 'Dishonour, renewal and retirement', 8, 0.7, {
    templateIds: [
      'A10.entry-dishonour-retained',
      'A10.entry-dishonour-discounted',
      'A10.entry-dishonour-drawee',
      'A10.renewal-new-bill',
      'A10.entry-renewal-new-bill',
      'A10.entry-retirement',
      'A10.set-retirement-two-books',
    ],
    handwrittenIds: hws(4, 11),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['mcq', 'numeric', 'entry', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hws(8, 9),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length questions', 2, 0.6, {
    templateIds: ['A10.set-renewal-two-books', 'A10.long-bill-vs-note'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Bill of exchange', definition: 'A signed, unconditional written order by the drawer directing the drawee to pay a certain sum of money to the payee or to the bearer.' },
  { term: 'Promissory note', definition: 'A signed, unconditional written promise by the maker to pay a certain sum of money to the payee.' },
  { term: 'Drawee (acceptor)', definition: 'The person on whom a bill is drawn; on signing the acceptance, the drawee becomes liable to pay it.' },
  { term: 'Days of grace', definition: 'The three days added to the term of a bill payable after date or after sight to find its due date.' },
  { term: 'Discounting', definition: 'Getting a bill encashed from a bank before its due date, for its amount less a charge called discount.' },
  { term: 'Endorsement', definition: 'Signing a bill on its back and delivering it to another person, who becomes its holder (the endorsee).' },
  { term: 'Dishonour', definition: 'Failure of the acceptor to pay a bill on its due date (or of the drawee to accept it).' },
  { term: 'Noting charges', definition: 'The fee of the Notary Public for recording the fact of dishonour; always borne finally by the acceptor.' },
  { term: 'Retirement of a bill', definition: 'Payment of a bill by the acceptor before its due date, usually with a rebate for the time saved.' },
  { term: 'Accommodation bill', definition: 'A bill drawn and accepted without any trade transaction, only to help one or both parties raise funds.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U6',
    unitTitle: 'Bills of Exchange and Promissory Notes',
    title: 'Bills of exchange and promissory notes',
    summary:
      'The parties to bills and promissory notes, due dates with days of grace and holidays, discounting, endorsement and collection, dishonour and noting, renewal, retirement, insolvency of the acceptor, accommodation bills and the bills books.',
    order: 10,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
