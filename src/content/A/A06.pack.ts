/**
 * A06 Rectification of errors: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Types of errors, their effect on the trial balance, one-sided and two-sided errors, the
 * Suspense Account, rectification before and after the final accounts, the Profit and Loss Adjustment
 * Account and the effect of errors on profit.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, Question } from '../types';

const T = 'A06';
const HW = 'hw';

const TF_ASK = 'State whether the statement is true or false, and give a reason.';
const FY_END = 'The financial year ends on 31 March.';
const WHOLE_RUPEES = 'Give the answer in whole rupees.';
const AFTER_TB = 'The errors were found after the trial balance was prepared but before the final accounts were prepared; the difference in the trial balance was placed in a Suspense Account.';
const NEXT_YEAR = 'The errors were found in the next accounting year, after the final accounts had been prepared; the balance of the Suspense Account was carried forward.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Types of errors',
    oneLiner: 'Errors are of omission, commission or principle, and two or more errors may compensate each other.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Errors and the trial balance',
    oneLiner: 'A trial balance shows only the errors that leave total debits unequal to total credits; many errors pass through it unseen.',
    links: ['c1', 'c3', 'c4'],
  },
  {
    id: 'c3',
    title: 'One-sided and two-sided errors',
    oneLiner: 'A one-sided error affects a single account; a two-sided error affects two or more accounts and is always corrected by a journal entry.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c4',
    title: 'The Suspense Account',
    oneLiner: 'A temporary account holds the difference in the trial balance until the errors that caused it are found and rectified.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c5',
    title: 'Rectifying entries before the final accounts',
    oneLiner: 'Before the trial balance a one-sided error needs only a note; after it, one-sided errors are cleared through Suspense A/c and two-sided errors by an entry between the accounts.',
    links: ['c3', 'c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Rectification after the final accounts',
    oneLiner: 'In the next year, corrections to nominal accounts go through the Profit and Loss Adjustment Account, whose balance is transferred to capital.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Effect of errors on profit',
    oneLiner: 'A rectification raises the profit when it credits an income or expense account and lowers it when it debits one; the error had the opposite effect.',
    links: ['c5', 'c6'],
  },
];

// ---------------------------------------------------------------- the worked example

/**
 * Farooq Garments, year ended 31 March 2026. The error texts use the same wording as the generators, so
 * the pack test can read them back and check every figure quoted below.
 */
export const EXAMPLE_ERRORS = [
  `The sales book was undercast by ${r(3600)}.`,
  `Cash of ${r(5200)} received from Kiran Joshi was posted to the debit of the account of Kiran Joshi.`,
  `Furniture bought on credit from Ganesh Traders for ${r(18000)} was entered in the purchases book.`,
  `Rent of ${r(9500)} paid in cash was posted to Rent A/c as ${r(5900)}.`,
  `Goods bought on credit from Rekha Stores for ${r(7400)} were correctly entered in the purchases book but not posted to the account of Rekha Stores.`,
];

export const EXAMPLE_RESULT = {
  /** The credit total was short, so Suspense A/c opened with a credit balance. */
  difference: 17800,
  draftProfit: 240000,
  profitChange: 18000,
  correctedProfit: 258000,
  /** Net credit of Profit and Loss Adjustment A/c if the errors were found next year. */
  plaCredit: 18000,
  suspenseTotal: 21400,
};

/** The rectifying entries of the worked example, one per error, as lines the pack test compares. */
export const EXAMPLE_ENTRIES: { account: string; side: 'dr' | 'cr'; amount: number }[][] = [
  [
    { account: 'Suspense A/c', side: 'dr', amount: 3600 },
    { account: 'Sales A/c', side: 'cr', amount: 3600 },
  ],
  [
    { account: 'Suspense A/c', side: 'dr', amount: 10400 },
    { account: 'Kiran Joshi A/c', side: 'cr', amount: 10400 },
  ],
  [
    { account: 'Furniture A/c', side: 'dr', amount: 18000 },
    { account: 'Purchases A/c', side: 'cr', amount: 18000 },
  ],
  [
    { account: 'Rent A/c', side: 'dr', amount: 3600 },
    { account: 'Suspense A/c', side: 'cr', amount: 3600 },
  ],
  [
    { account: 'Suspense A/c', side: 'dr', amount: 7400 },
    { account: 'Rekha Stores A/c', side: 'cr', amount: 7400 },
  ],
];

const X = EXAMPLE_RESULT;

// ---------------------------------------------------------------- lesson

const lessonChecks: Question[] = [
  {
    id: 'lesson:A06:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'numeric',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `In the books of Usha Cosmetics, cash of ${r(4500)} received from Farah Khan was posted to the debit of the account of Farah Khan. By how much will the debit total and the credit total of the trial balance differ because of this error alone?`,
    },
    conventions: [WHOLE_RUPEES, 'Apart from this error, the books are correct.'],
    hints: ['The right credit is missing, and a wrong debit is present.'],
    working: [{ title: 'Difference', text: `${r(4500)} missing on the credit side + ${r(4500)} extra on the debit side = ${r(9000)}` }],
    explanation: `The credit of ${r(4500)} that should be there is missing and a debit of ${r(4500)} that should not be there is present, so the debit total exceeds the credit total by ${r(9000)}.`,
    unit: 'rupees',
    answer: 9000,
    tolerance: 0,
    display: r(9000),
    errors: [{ value: 4500, mistake: 'Counted the posting on the wrong side once.', why: 'A posting on the wrong side leaves the totals apart by twice the amount.', key: true }],
  },
  {
    id: 'lesson:A06:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'tf',
    difficulty: 'easy',
    marks: 2,
    prompt: {
      text: `${TF_ASK}\n\nIf the five errors of Farooq Garments in the worked example were found only in the next year, after the final accounts, the Profit and Loss Adjustment Account would end with a credit balance of ${r(X.plaCredit)}.`,
    },
    conventions: [],
    hints: ['Replace Sales A/c, Purchases A/c and Rent A/c by Profit and Loss Adjustment A/c.', 'The personal accounts and Suspense A/c are corrected directly.'],
    working: [
      {
        title: 'Check the statement',
        text: `Profit and Loss Adjustment A/c is credited ${r(3600)} (sales) and ${r(18000)} (purchases) and debited ${r(3600)} (rent): a credit balance of ${r(X.plaCredit)}.`,
      },
    ],
    explanation: `True. The three nominal corrections leave a credit balance of ${r(X.plaCredit)}, the same as the rise in profit, and it is transferred to the capital account.`,
    answer: true,
    reason: `In the next year only the nominal corrections go to Profit and Loss Adjustment A/c: credits of ${r(3600)} and ${r(18000)} and a debit of ${r(3600)} leave a credit balance of ${r(X.plaCredit)}.`,
    errors: [{ value: false, mistake: 'Sent the personal and suspense corrections to the adjustment account as well.', why: 'Only nominal accounts are replaced by Profit and Loss Adjustment A/c.', key: true }],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The trial balance of Farooq Garments does not agree**',
      'On 31 March Farooq Ahmed’s accountant draws up the trial balance of Farooq Garments, and the two columns refuse to match: the credit column is short. The final accounts cannot wait, so the accountant parks the difference in a **Suspense Account** and starts hunting.',
      '',
      'One by one the errors turn up. A page of the sales book was added short. A customer’s payment was posted on the wrong side of the account. A rent payment was posted with two figures swapped. A supplier’s bill never reached the supplier’s account. Each of these touched only one account, and that is why the columns did not match.',
      '',
      'Then the accountant finds something worse: new furniture had been entered in the purchases book. Debit and credit were equal, so the trial balance never noticed, but the profit was wrong. Some errors hide from the trial balance completely.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why an agreed trial balance proves so little**',
      'A trial balance checks one thing only: that the debits posted equal the credits posted. An error that keeps them equal (a transaction left out altogether, the right amount in the wrong account, a capital item treated as revenue, or two errors that cancel) passes straight through.',
      'So rectification is about putting every account right, not just about making the columns agree.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Types of errors.** *Omission*: a transaction left out wholly or partly. *Commission*: a wrong amount, a wrong account of the right class, the wrong side, or a wrong total. *Principle*: an item put in the wrong class of account, such as capital expenditure as revenue or a private payment as a business expense. *Compensating*: two or more errors that cancel each other.',
      '• **One-sided or two-sided.** A one-sided error affects a single account (a casting error, a posting missed or posted wrongly in one account). A two-sided error affects two or more accounts.',
      '• **Rectify by comparing.** Write what should have been posted and what was posted; the rectifying entry makes up the difference in each account. If the debits and credits of that entry do not balance, the gap goes to **Suspense A/c**.',
      '• **Stages.** Before the trial balance, a one-sided error is corrected in the account with a note, without a journal entry. After the trial balance, one-sided errors go through Suspense A/c. After the final accounts (in the next year), nominal accounts are replaced by the **Profit and Loss Adjustment Account**, whose balance goes to capital.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Common errors, their effect on the trial balance and their rectification after the trial balance',
      head: ['Error', 'Type', 'Trial balance', 'Rectifying entry'],
      rows: [
        [`Credit sale of ${r(6000)} to Neha Kapoor not recorded at all`, 'Omission', 'Agrees', `Neha Kapoor A/c Dr; Sales A/c Cr ${r(6000)}`],
        [`Sales book undercast by ${r(1500)}`, 'Commission', 'Debit total higher by ₹ 1,500', `Suspense A/c Dr; Sales A/c Cr ${r(1500)}`],
        [`Cash of ${r(2000)} paid to Patel Suppliers posted to the credit of its account`, 'Commission', 'Credit total higher by ₹ 4,000', `Patel Suppliers A/c Dr; Suspense A/c Cr ${r(4000)}`],
        [`Repairs of ${r(5000)} debited to Machinery A/c`, 'Principle', 'Agrees', `Repairs A/c Dr; Machinery A/c Cr ${r(5000)}`],
        [`Credit purchase of ${r(3000)} from Gill Wholesalers entered in the sales book`, 'Wrong book', 'Agrees', `Purchases A/c Dr ${r(3000)}; Sales A/c Dr ${r(3000)}; Gill Wholesalers A/c Cr ${r(6000)}`],
        [`Purchases book and sales book both undercast by ${r(800)}`, 'Compensating', 'Agrees', `Purchases A/c Dr; Sales A/c Cr ${r(800)}`],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'example',
    title: 'Worked example: the facts',
    md: [
      `The trial balance of Farooq Garments on 31 March 2026 did not agree, and the difference was placed in a Suspense Account. The draft Profit and Loss Account shows a net profit of ${r(X.draftProfit)}. Before the final accounts are completed, these errors are found (they are the only errors):`,
      ...EXAMPLE_ERRORS.map((e, i) => `(${String.fromCharCode(97 + i)}) ${e}`),
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: rectification, Suspense Account and profit',
    steps: [
      {
        title: 'Rectifying entries',
        md: [
          `(a) Suspense A/c Dr ${r(3600)}; Sales A/c Cr ${r(3600)}. Only Sales A/c is short of a credit.`,
          `(b) Suspense A/c Dr ${r(10400)}; Kiran Joshi A/c Cr ${r(10400)}. A wrong debit and a missing credit: twice the amount.`,
          `(c) Furniture A/c Dr ${r(18000)}; Purchases A/c Cr ${r(18000)}. Two-sided; the supplier was credited correctly.`,
          `(d) Rent A/c Dr ${r(3600)}; Suspense A/c Cr ${r(3600)}. Posted ${r(5900)} instead of ${r(9500)}.`,
          `(e) Suspense A/c Dr ${r(7400)}; Rekha Stores A/c Cr ${r(7400)}. Only the supplier’s account is short.`,
        ].join('\n'),
      },
      {
        title: 'Suspense Account',
        md: `Debit side: Sales ${r(3600)}, Kiran Joshi ${r(10400)}, Rekha Stores ${r(7400)} (total ${r(X.suspenseTotal)}). Credit side: Rent ${r(3600)}, so the difference in the trial balance, ${r(X.difference)}, sits on the credit side as the opening balance. The account closes at ${r(X.suspenseTotal)} on each side.`,
      },
      {
        title: 'Effect on profit',
        md: `Sales credited ${r(3600)} and Purchases credited ${r(18000)} raise the profit; Rent debited ${r(3600)} lowers it. Net change + ${r(X.profitChange)}, so the corrected net profit is ${r(X.correctedProfit)}. Errors (b) and (e) touch only personal accounts and Suspense A/c.`,
      },
      {
        title: 'Had the errors been found next year',
        md: `Sales A/c, Purchases A/c and Rent A/c would be replaced by Profit and Loss Adjustment A/c, which would end with a credit balance of ${r(X.plaCredit)}, transferred to the capital account. Entries (b) and (e) would be the same as above.`,
      },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a separate account in the next year**',
      'Once the final accounts are prepared, last year’s nominal accounts have been closed into the Profit and Loss Account and the profit has gone to capital. Reopening Sales A/c or Rent A/c this year would mix last year’s figures into this year’s profit.',
      'The Profit and Loss Adjustment Account collects the corrections of last year’s profit and carries their net effect straight to the capital account.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `A06.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Error of omission', 'A transaction left out wholly (not recorded at all) or partly (recorded in a book but not posted to one account).', `Credit sale of ${r(12000)} to Kiran Joshi not recorded: complete omission. Entered in the sales book but not posted to Kiran Joshi: partial omission.`, 'Calling a partial omission an error of commission; part of the transaction is simply missing.'),
  card(2, 'c1', 'Error of principle or error of commission?', 'Principle: an item in the wrong class of account (capital as revenue, private as business). Commission: a wrong amount, a wrong account of the same class, the wrong side or a wrong total.', `Repairs of ${r(6000)} debited to Machinery A/c: principle. Cash of ${r(6000)} from Anita Verma credited to Farah Khan: commission.`, 'Calling every wrong account an error of principle; a wrong customer’s account is commission.'),
  card(3, 'c1', 'Compensating errors', 'Two or more errors whose effects cancel each other, so the trial balance still agrees.', `Purchases book undercast by ${r(900)} and sales book undercast by ${r(900)}: the short debit and the short credit cancel.`, 'Treating the agreement of the trial balance as proof that no error exists.'),
  card(4, 'c2', 'Errors a trial balance does not show', 'Errors of principle, complete omissions, compensating errors, the right amount posted to the wrong account on the right side, and a wrong amount in the book of original entry.', `Sale of ${r(8400)} entered in the sales book as ${r(4800)}: both accounts carry ${r(4800)}, so the totals agree.`, 'Thinking an error in two accounts must upset the trial balance.'),
  card(5, 'c2', 'How far does a posting on the wrong side upset the totals?', 'By twice the amount: the right posting is missing and a wrong one is present.', `Cash of ${r(4000)} from Deepa Nair posted to the debit of the account of Deepa Nair: the totals differ by ${r(8000)}.`, 'Taking the difference as the amount once.'),
  card(6, 'c3', 'One-sided error', 'Affects a single account. After the trial balance, its rectifying entry has Suspense A/c on the other side.', `Purchases book undercast by ${r(2500)}: Purchases A/c Dr, Suspense A/c Cr ${r(2500)}.`, 'Debiting or crediting the parties, whose accounts were posted correctly from the subsidiary book.'),
  card(7, 'c3', 'Two-sided error', 'Affects two or more accounts; corrected by an entry between them, with Suspense A/c only if the amounts posted were unequal.', `Goods sold to Ramesh Iyer for ${r(5000)} entered in the purchases book: Ramesh Iyer A/c Dr ${r(10000)}; Purchases A/c Cr ${r(5000)}; Sales A/c Cr ${r(5000)}.`, 'Recording the sale without cancelling the wrong purchase.'),
  card(8, 'c4', 'Which side is Suspense A/c opened on?', 'On the side of the trial balance that is short, so that the totals agree.', `Debit total ${r(340000)}, credit total ${r(346500)}: Suspense A/c opens with a debit balance of ${r(6500)}.`, 'Putting the difference on the side that is larger.'),
  card(9, 'c4', 'Finding the original difference', 'Post the Suspense line of every rectifying entry; the opening balance is the figure that makes the account close.', `Suspense debited ${r(9000)} and credited ${r(2000)} on rectification: it opened with a credit balance of ${r(7000)}.`, 'Adding every amount, or counting errors that never touch Suspense A/c.'),
  card(10, 'c5', 'A one-sided error found before the trial balance', 'Put it right in the account itself, with a note; no journal entry, because no Suspense A/c exists yet.', `Sales book undercast by ${r(1800)}, found before the trial balance: post ${r(1800)} more to the credit of Sales A/c.`, 'Passing a journal entry through a Suspense A/c that has not been opened.'),
  card(11, 'c5', 'Wrong figure in the book of original entry', 'Both accounts carry the same wrong figure: correct both by the difference, without Suspense A/c.', `Sale of ${r(7650)} to Pooja Sinha entered as ${r(6750)}: Pooja Sinha A/c Dr; Sales A/c Cr ${r(900)}.`, 'Passing the full amount again instead of the difference.'),
  card(12, 'c6', 'Profit and Loss Adjustment Account', 'Used in the next year in place of nominal accounts; its balance is transferred to the capital account.', `Purchases book overcast by ${r(4000)} last year, found now: Suspense A/c Dr; Profit and Loss Adjustment A/c Cr ${r(4000)}.`, 'Correcting Purchases A/c this year, which mixes last year’s error into this year’s profit.'),
  card(13, 'c6', 'Personal and real accounts in the next year', 'Corrected directly, exactly as before the final accounts; only nominal accounts are replaced.', `Cash of ${r(3000)} from Neha Kapoor credited to Salim Ansari last year: Salim Ansari A/c Dr; Neha Kapoor A/c Cr ${r(3000)}.`, 'Sending every correction of last year through the adjustment account.'),
  card(14, 'c7', 'Effect of a rectification on profit', 'A credit to an income or expense account raises the profit; a debit lowers it; personal, real and suspense accounts leave it alone.', `Furniture of ${r(20000)} debited to Purchases A/c: the rectification credits Purchases A/c, so the profit rises by ${r(20000)}.`, 'Reading the effect of the error as the effect of its rectification.'),
  card(15, 'c7', 'One-sided errors and profit', 'A one-sided error in an income or expense account changes the profit even though its other side is Suspense A/c.', `Sales book undercast by ${r(2200)}: the profit rises by ${r(2200)} on rectification.`, 'Ignoring errors corrected through Suspense A/c when finding the corrected profit.'),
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
    ...base(1, 'c2', 'tf', 'easy', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nThe trial balance of Gopal Cycle Mart agrees, so its books are free from errors.` },
    conventions: [],
    hints: ['What exactly does a trial balance check?'],
    working: [{ title: 'Check the statement', text: 'A trial balance checks only that total debits equal total credits.' }],
    explanation: 'False. Errors of principle, complete omissions, compensating errors and some errors of commission leave the totals equal.',
    answer: false,
    reason: 'A trial balance shows only that debits equal credits, so errors that keep them equal, such as errors of principle or complete omissions, remain undisclosed.',
    errors: [{ value: true, mistake: 'Took an agreed trial balance as proof of accuracy.', why: 'Many errors leave the debit and credit totals equal.', key: true }],
  },
  {
    ...base(2, 'c4', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nUsha Cosmetics placed a difference of ${r(2700)} in its trial balance in a Suspense Account. After every error that upset the trial balance has been rectified, the Suspense Account will still show a balance.` },
    conventions: [],
    hints: ['What passes through the Suspense Account as the errors are rectified?'],
    working: [{ title: 'Check the statement', text: 'Each rectification of an error that upset the trial balance clears part of the difference.' }],
    explanation: 'False. Once every such error is rectified, the corrections add up to the difference and the account closes.',
    answer: false,
    reason: 'The Suspense Account holds only the difference caused by the errors that upset the trial balance, so it closes once all of them are rectified.',
    errors: [{ value: true, mistake: 'Thought the Suspense Account is a permanent account.', why: 'It is temporary and closes once the difference is explained.', key: true }],
  },
  {
    ...base(3, 'c6', 'tf', 'medium', 2),
    kind: 'tf',
    prompt: { text: `${TF_ASK}\n\nAfter the final accounts of Bose Hardware for last year were prepared, it is found that salaries of ${r(6000)} were posted twice to Salaries A/c last year. The correction this year is: Suspense A/c Dr; Salaries A/c Cr ${r(6000)}.` },
    conventions: [NEXT_YEAR],
    hints: ['Is Salaries A/c of last year still open?'],
    working: [{ title: 'Check the statement', text: `Last year’s Salaries A/c was closed to the Profit and Loss Account, so the entry is Suspense A/c Dr; Profit and Loss Adjustment A/c Cr ${r(6000)}.` }],
    explanation: `False. In the next year the nominal account is replaced by Profit and Loss Adjustment A/c: Suspense A/c Dr; Profit and Loss Adjustment A/c Cr ${r(6000)}.`,
    answer: false,
    reason: 'Salaries A/c of last year has been closed to the Profit and Loss Account, so in the next year the correction is credited to Profit and Loss Adjustment A/c instead.',
    errors: [{ value: true, mistake: 'Used the nominal account as if last year were still open.', why: 'Nominal accounts are closed at the year end; the adjustment account takes their place.', key: true }],
  },
  {
    ...base(4, 'c1', 'mcq', 'easy', 1),
    kind: 'mcq',
    prompt: { text: `In the books of Kamala Handlooms, wages of ${r(14000)} paid to workers for building an extension to the showroom were debited to Wages A/c. What type of error is this?` },
    conventions: [],
    hints: ['Is the extension a capital item or a running expense?'],
    working: [{ title: 'Classify', text: 'The extension is a fixed asset; the wages are part of its cost, so recording them as a revenue expense breaks a principle of accounting.' }],
    explanation: 'An error of principle: capital expenditure was treated as revenue expenditure.',
    options: [
      { id: 'a', text: 'Error of commission' },
      { id: 'b', text: 'Error of principle' },
      { id: 'c', text: 'Error of omission' },
      { id: 'd', text: 'Compensating error' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took a wrong class of account for a clerical slip.', why: 'Treating capital expenditure as revenue breaks a principle of accounting.', key: true },
      { value: 'c', mistake: 'Thought something was left out.', why: 'The payment was recorded, only in the wrong class of account.' },
      { value: 'd', mistake: 'Looked for a cancelling error.', why: 'There is only one error here.' },
    ],
  },
  {
    ...base(5, 'c3', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: 'Which of these errors in the books of Bhavesh Ceramics is a one-sided error?' },
    conventions: [],
    hints: ['Count the accounts posted wrongly in each.'],
    working: [{ title: 'The answer', text: 'Only Purchases Returns A/c is wrong when the purchases returns book is overcast.' }],
    explanation: 'The overcast book total was posted to Purchases Returns A/c alone; every supplier was posted correctly, so only one account is wrong.',
    options: [
      { id: 'a', text: `The purchases returns book was overcast by ${r(1200)}.` },
      { id: 'b', text: `Cash of ${r(2500)} received from Salim Ansari was posted to the debit of the account of Neha Kapoor.` },
      { id: 'c', text: `Goods bought on credit from Thomas and Sons for ${r(9000)} were entered in the sales book.` },
      { id: 'd', text: `${r(4000)} spent in cash on repairs to the machinery was debited to Machinery A/c.` },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Took an error that upsets the trial balance as one-sided.', why: 'Two personal accounts are wrong, so it is two-sided even though the totals differ.', key: true },
      { value: 'c', mistake: 'Chose an error in several accounts.', why: 'Purchases A/c, Sales A/c and the supplier are all wrong.' },
      { value: 'd', mistake: 'Chose an error in two accounts.', why: 'Repairs A/c and Machinery A/c are both wrong.' },
    ],
  },
  {
    ...base(6, 'c7', 'mcq', 'medium', 1),
    kind: 'mcq',
    prompt: { text: `Old machinery of Dhillon Tractors, sold for cash at its book value of ${r(15000)}, was credited to Sales A/c. The error is found before the final accounts are prepared. What is the effect of rectifying it on the net profit?` },
    conventions: [AFTER_TB, 'Ignore depreciation.'],
    hints: ['Write the rectifying entry, then look only at its nominal account.'],
    working: [{ title: 'Rectifying entry', text: `Sales A/c Dr ${r(15000)}; Machinery A/c Cr ${r(15000)}.` }],
    explanation: `Sales A/c is debited, so the profit falls by ${r(15000)}; the error had overstated it by that amount.`,
    options: [
      { id: 'a', text: `Net profit increases by ${r(15000)}` },
      { id: 'b', text: `Net profit decreases by ${r(15000)}` },
      { id: 'c', text: 'No effect on the net profit' },
      { id: 'd', text: `Net profit decreases by ${r(30000)}` },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Read the effect the wrong way round.', why: 'The rectification debits Sales A/c, which lowers the profit.', key: true },
      { value: 'c', mistake: 'Thought the correction only moves an amount between asset accounts.', why: 'Sales A/c is an income account, so the profit changes.' },
      { value: 'd', mistake: 'Doubled the effect.', why: 'Only Sales A/c is corrected, once.' },
    ],
  },
  {
    ...base(7, 'c2', 'numeric', 'easy', 2),
    kind: 'numeric',
    prompt: { text: `In the books of Nisha Optical House, cash of ${r(6300)} paid to Gill Wholesalers was posted to the credit of the account of Gill Wholesalers. By how much will the debit total and the credit total of the trial balance differ because of this error alone?` },
    conventions: [WHOLE_RUPEES, 'Apart from this error, the books are correct.'],
    hints: ['A debit is missing and a credit is present instead.'],
    working: [{ title: 'Difference', text: `${r(6300)} + ${r(6300)} = ${r(12600)}` }],
    explanation: `The debit of ${r(6300)} is missing and a credit of ${r(6300)} is present, so the credit total exceeds the debit total by ${r(12600)}.`,
    unit: 'rupees',
    answer: 12600,
    tolerance: 0,
    display: r(12600),
    errors: [{ value: 6300, mistake: 'Counted the posting on the wrong side once.', why: 'The right posting is missing and a wrong one is present, so the totals differ by twice the amount.', key: true }],
  },
  {
    ...base(8, 'c7', 'numeric', 'medium', 3),
    kind: 'numeric',
    prompt: {
      text: `The draft Profit and Loss Account of Rajan Spices for the year ended 31 March 2026 shows a net profit of ${r(310000)}. Before the final accounts are completed, these errors are found:\n(a) The sales book was overcast by ${r(4200)}.\n(b) ${r(12000)} spent in cash on repairs to the machinery was debited to Machinery A/c.\n(c) Rent of ${r(9000)} for the house of Rajan Pillai, the proprietor, was paid from the business cash and debited to Rent A/c.\nWhat is the corrected net profit?`,
    },
    conventions: [FY_END, AFTER_TB, 'Ignore depreciation.', WHOLE_RUPEES],
    hints: ['Write each rectifying entry and look only at its nominal accounts.', 'A credit to an income or expense account raises the profit; a debit lowers it.'],
    working: [
      { title: 'Effects', text: `(a) Sales A/c Dr ${r(4200)}: - ${r(4200)}; (b) Repairs A/c Dr ${r(12000)}: - ${r(12000)}; (c) Rent A/c Cr ${r(9000)}: + ${r(9000)}` },
      { title: 'Corrected net profit', text: `${r(310000)} - ${r(4200)} - ${r(12000)} + ${r(9000)} = ${r(302800)}` },
    ],
    explanation: `The rectifications lower the profit by ${r(7200)} in all, so the corrected net profit is ${r(302800)}.`,
    unit: 'rupees',
    answer: 302800,
    tolerance: 0,
    display: r(302800),
    errors: [
      { value: 317200, mistake: 'Took each effect the wrong way round.', why: 'A rectification that debits an income or expense account lowers the profit.', key: true },
      { value: 307000, mistake: 'Left out the error corrected through the Suspense Account.', why: 'The overcast sales book overstated the profit, even though the other side is Suspense A/c.' },
    ],
  },
  {
    ...base(9, 'c5', 'entry', 'medium', 2),
    kind: 'entry',
    prompt: { text: `Goods bought on credit from Lotus Distributors for ${r(11500)} were entered in the sales book of Ayesha Fabrics. Pass the rectifying entry.` },
    conventions: [AFTER_TB, FY_END, 'Amounts are in whole rupees.'],
    hints: ['Cancel the wrong sale, record the purchase.', 'The supplier was debited instead of credited.'],
    working: [
      { title: 'Posted', text: `Lotus Distributors A/c Dr ${r(11500)}; Sales A/c Cr ${r(11500)}` },
      { title: 'Should have been', text: `Purchases A/c Dr ${r(11500)}; Lotus Distributors A/c Cr ${r(11500)}` },
    ],
    explanation: `Sales A/c is debited to cancel the wrong sale, Purchases A/c is debited for the purchase, and the supplier is credited ${r(23000)}: once to cancel the wrong debit and once for the purchase.`,
    accounts: ['Purchases A/c', 'Sales A/c', 'Lotus Distributors A/c', 'Suspense A/c', 'Cash A/c'],
    answer: [
      { account: 'Purchases A/c', side: 'dr', amount: 11500 },
      { account: 'Sales A/c', side: 'dr', amount: 11500 },
      { account: 'Lotus Distributors A/c', side: 'cr', amount: 23000 },
    ],
    narration: 'Being a credit purchase wrongly entered in the sales book, now rectified.',
    errors: [
      {
        value: [
          { account: 'Purchases A/c', side: 'dr', amount: 11500 },
          { account: 'Lotus Distributors A/c', side: 'cr', amount: 11500 },
        ],
        mistake: 'Recorded the purchase but did not cancel the wrong sale.',
        why: 'Sales A/c was credited and the supplier debited by mistake; both must be reversed as well.',
        key: true,
      },
      {
        value: [
          { account: 'Sales A/c', side: 'dr', amount: 11500 },
          { account: 'Lotus Distributors A/c', side: 'cr', amount: 11500 },
        ],
        mistake: 'Cancelled the wrong sale but did not record the purchase.',
        why: 'The purchase still has to be debited to Purchases A/c and credited to the supplier.',
      },
    ],
  },
  {
    ...base(10, 'c6', 'entry', 'complex', 2),
    kind: 'entry',
    prompt: { text: `After the final accounts of Venkat Rice Traders for last year were prepared, it is found that the purchases book of last year was undercast by ${r(5600)}. Pass the rectifying entry this year.` },
    conventions: [NEXT_YEAR, FY_END, 'Amounts are in whole rupees.'],
    hints: ['Before the final accounts this would be Purchases A/c Dr, Suspense A/c Cr.', 'What replaces Purchases A/c in the next year?'],
    working: [{ title: 'Entry', text: `Profit and Loss Adjustment A/c Dr ${r(5600)}; Suspense A/c Cr ${r(5600)}` }],
    explanation: `Last year’s purchases were understated, so last year’s profit was overstated: Profit and Loss Adjustment A/c is debited ${r(5600)} in place of Purchases A/c, and Suspense A/c is credited.`,
    accounts: ['Purchases A/c', 'Profit and Loss Adjustment A/c', 'Suspense A/c', 'Capital A/c', 'Sundry Creditors A/c'],
    answer: [
      { account: 'Profit and Loss Adjustment A/c', side: 'dr', amount: 5600 },
      { account: 'Suspense A/c', side: 'cr', amount: 5600 },
    ],
    narration: 'Being purchases of last year short-posted, now rectified through Profit and Loss Adjustment A/c.',
    errors: [
      {
        value: [
          { account: 'Purchases A/c', side: 'dr', amount: 5600 },
          { account: 'Suspense A/c', side: 'cr', amount: 5600 },
        ],
        mistake: 'Used the nominal account as if last year were still open.',
        why: 'Purchases A/c of last year was closed to the Trading and Profit and Loss Account; the adjustment account takes its place.',
        key: true,
      },
      {
        value: [
          { account: 'Suspense A/c', side: 'dr', amount: 5600 },
          { account: 'Profit and Loss Adjustment A/c', side: 'cr', amount: 5600 },
        ],
        mistake: 'Corrected in the wrong direction.',
        why: 'An undercast purchases book understated an expense, so the correction is a debit.',
      },
    ],
  },
  {
    ...base(11, 'c4', 'format', 'medium', 4),
    kind: 'format',
    prompt: {
      text: 'The trial balance of Gita Stationery Mart did not agree, and the difference was placed in a Suspense Account. The errors below were found and rectified, after which the Suspense Account was closed. Prepare the Suspense Account.',
      tables: [
        {
          head: ['No.', 'Error'],
          rows: [
            ['(a)', `The purchases book was overcast by ${r(2400)}.`],
            ['(b)', `Cash of ${r(3100)} received from Pooja Sinha was posted to the debit of the account of Pooja Sinha.`],
            ['(c)', `Advertisement of ${r(5000)} paid in cash was correctly entered in the cash book but not posted to Advertisement A/c.`],
            ['(d)', `Goods sold on credit to Vinod Kulkarni for ${r(8000)} were not recorded in the books at all.`],
          ],
        },
      ],
    },
    conventions: [AFTER_TB, 'The errors listed are the only errors in the books.', 'Show the difference in the trial balance as the first entry, and name each other entry after the account on the other side of its rectifying entry.', 'Amounts are in whole rupees.'],
    hints: ['Error (d) does not touch Suspense A/c.', 'The difference is the figure that closes the account.'],
    working: [
      { title: 'Entries through Suspense A/c', text: `(a) Suspense Dr; Purchases Cr ${r(2400)}. (b) Suspense Dr; Pooja Sinha Cr ${r(6200)}. (c) Advertisement Dr; Suspense Cr ${r(5000)}.` },
      { title: 'Difference', text: `Debits ${r(8600)} less credits ${r(5000)}: the account opened with a credit balance of ${r(3600)}.` },
    ],
    explanation: `The difference in the trial balance was ${r(3600)} on the credit side; with it, the account totals ${r(8600)} on each side.`,
    title: 'Suspense Account',
    columns: ['Dr ₹', 'Cr ₹'],
    labels: ['To Purchases A/c', 'To Pooja Sinha A/c', 'By Advertisement A/c', 'By Difference in Trial Balance', 'To Difference in Trial Balance', 'Total', 'By Sales A/c', 'To Vinod Kulkarni A/c'],
    answer: [
      { label: 'By Difference in Trial Balance', cells: [null, 3600] },
      { label: 'To Purchases A/c', cells: [2400, null] },
      { label: 'To Pooja Sinha A/c', cells: [6200, null] },
      { label: 'By Advertisement A/c', cells: [null, 5000] },
      { label: 'Total', cells: [8600, 8600], subtotal: true },
    ],
    alternatives: { 'By Difference in Trial Balance': ['By Balance b/d', 'By Difference as per Trial Balance'], Total: ['Totals'] },
    errors: [
      { value: 'To Pooja Sinha A/c', mistake: 'Corrected the posting on the wrong side by the amount once.', why: 'A posting on the wrong side leaves the account wrong by twice the amount.', key: true },
      { value: 'By Difference in Trial Balance', mistake: 'Put the difference on the wrong side.', why: 'The difference is the figure that makes the account close.' },
    ],
  },
  {
    ...base(12, 'c3', 'long', 'medium', 4),
    kind: 'long',
    prompt: { text: 'The accountant of Pereira Bakery Supplies sorts the errors found this year into one-sided and two-sided errors. Explain the difference and how each kind is rectified, with an example of each.' },
    conventions: [],
    hints: ['Count the accounts affected, then think about the trial balance and the Suspense Account.'],
    working: [{ title: 'Plan the answer', text: 'Meaning of each kind, effect on the trial balance, and rectification at each stage.' }],
    explanation: 'A one-sided error affects one account and is cleared through Suspense A/c after the trial balance; a two-sided error affects two or more accounts and is always corrected by a journal entry between them.',
    steps: [
      { text: `One-sided error: only one account is wrong, such as the sales book undercast by ${r(2000)}; it always upsets the trial balance.`, marks: 1 },
      { text: 'Rectifying a one-sided error: before the trial balance, the account is corrected with a note and no journal entry; after it, by a journal entry whose other side is Suspense A/c.', marks: 1 },
      { text: `Two-sided error: two or more accounts are wrong, such as repairs of ${r(3000)} debited to Machinery A/c; it upsets the trial balance only if the amounts posted were unequal.`, marks: 1 },
      { text: 'Rectifying a two-sided error: always by a journal entry between the accounts concerned, at any stage, with Suspense A/c only for any difference in the amounts.', marks: 1 },
    ],
  },
];

// ---------------------------------------------------------------- ladder

const hw = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: finding and fixing errors'),
  cardsLevel(T, 2, 'Cards: errors, suspense and profit'),
  questionLevel(T, 3, 'recognition', 'What kind of error is it?', 10, 0.8, {
    kinds: ['tf', 'mcq'],
    difficulty: ['easy'],
    handwrittenIds: hw(1, 4),
  }),
  questionLevel(T, 4, 'practice', 'First rectifying entries', 8, 0.7, {
    kinds: ['entry', 'numeric'],
    difficulty: ['easy'],
    handwrittenIds: hw(7),
  }),
  questionLevel(T, 5, 'guided', 'One-sided, two-sided and suspense', 6, 0.7, {
    kinds: ['entry', 'mcq', 'numeric'],
    difficulty: ['easy', 'medium'],
    conceptIds: ['c3', 'c4', 'c5'],
    handwrittenIds: hw(5, 9),
  }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'The Suspense Account', 6, 0.7, {
    templateIds: ['A06.entry-one-sided-posting', 'A06.format-suspense-account', 'A06.suspense-opening-balance', 'A06.tf-suspense', 'A06.mcq-rectification-stage'],
    handwrittenIds: hw(2, 11),
  }),
  questionLevel(T, 7, 'medium', 'Profit and the next year', 6, 0.7, {
    templateIds: ['A06.corrected-net-profit', 'A06.mcq-effect-on-profit', 'A06.tf-rectification-stage', 'A06.tf-effect-on-profit', 'A06.entry-wrong-figure-in-book', 'A06.entry-wrong-book'],
    handwrittenIds: hw(3, 6, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 6, 0.7, {
    kinds: ['numeric', 'entry', 'mcq', 'format'],
    difficulty: ['complex'],
    handwrittenIds: hw(10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 10, 0.7, {
    kinds: ['tf', 'mcq', 'numeric', 'entry', 'format', 'set', 'long'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hw(12),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge', 10, 0.6, {
    kinds: ['tf', 'mcq', 'numeric', 'entry'],
    difficulty: ['medium', 'complex'],
  }),
  questionLevel(T, 11, 'long', 'Exam-length rectification', 2, 0.6, {
    templateIds: ['A06.set-eight-errors-suspense', 'A06.set-effect-on-profit', 'A06.set-next-year', 'A06.long-stages-of-rectification', 'A06.long-errors-not-disclosed'],
  }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Rectification of errors', definition: 'Putting right the accounts affected by an error, by a note in the account or by a journal entry.' },
  { term: 'Error of omission', definition: 'A transaction left out of the books wholly (not recorded at all) or partly (not posted to one account).' },
  { term: 'Error of commission', definition: 'A transaction recorded with a wrong amount, in a wrong account of the right class, on the wrong side, or with a wrong total or balance.' },
  { term: 'Error of principle', definition: 'An item recorded in the wrong class of account, such as capital expenditure treated as revenue or a private payment treated as a business expense.' },
  { term: 'Compensating errors', definition: 'Two or more errors whose effects cancel each other, so the trial balance still agrees.' },
  { term: 'One-sided error', definition: 'An error that affects a single account; it always upsets the agreement of the trial balance.' },
  { term: 'Two-sided error', definition: 'An error that affects two or more accounts; it is corrected by a journal entry between them.' },
  { term: 'Casting', definition: 'Adding up a column, such as the total of a subsidiary book; undercast means added short, overcast means added in excess.' },
  { term: 'Suspense Account', definition: 'A temporary account that holds the difference in the trial balance until the errors that caused it are found and rectified.' },
  { term: 'Profit and Loss Adjustment Account', definition: 'The account used in the next year in place of nominal accounts to correct last year’s profit; its balance is transferred to capital.' },
  { term: 'Nominal account', definition: 'An account of an income, expense, gain or loss, closed to the Profit and Loss Account at the year end.' },
  { term: 'Book of original entry', definition: 'The journal or a subsidiary book (sales, purchases, returns or cash book) in which a transaction is first recorded.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'A',
    unitId: 'A-U2',
    unitTitle: 'Accounting Process',
    title: 'Rectification of errors',
    summary:
      'Classifying errors as omission, commission, principle or compensating; telling which errors upset the trial balance and which are one-sided or two-sided; clearing a difference through the Suspense Account; passing rectifying entries before and after the final accounts, using the Profit and Loss Adjustment Account in the next year; and finding the effect of errors on profit.',
    order: 6,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
