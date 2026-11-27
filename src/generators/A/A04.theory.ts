/**
 * A04 theory templates: what the ledger and the trial balance are, what a trial balance does and does
 * not detect, and the long answer on its limits. The true/false and recognition items are written out
 * in full; the error questions draw their amounts from the seed.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { err, longTemplate, mcqBody, mcqOk, mcqPool, meta, pickCustomer, pickFirm, pickSupplier, rupees, tfPool } from './A04.shared';

// ---------------------------------------------------------------- recognition

export const mcqLedgerTermsTemplate = mcqPool({
  id: 'A04.mcq-ledger-terms',
  conceptId: 'c1',
  difficulty: 'easy',
  hints: ['The journal is the book of original entry.', 'The ledger gathers each account in one place.'],
  items: [
    {
      stem: 'Personal, real and nominal accounts all sit together in which book?',
      correct: 'The ledger',
      why: 'The ledger holds the accounts, one account for each person, thing, income or expense.',
      wrong: [
        ['The journal', 'Chose the book of original entry.', 'The journal records each transaction by date; it does not hold the accounts.'],
        ['The trial balance', 'Chose the statement of balances.', 'A trial balance is a list drawn from the accounts, not a book of accounts.'],
        ['The balance sheet', 'Chose a final statement.', 'A balance sheet shows only assets and liabilities at a date.'],
      ],
    },
    {
      stem: 'Why is the ledger called the principal book of accounts?',
      correct: 'Every account, and so every account’s balance, is found there',
      why: 'The ledger is the main book because it gathers all the accounts and gives each balance.',
      wrong: [
        ['Transactions are written there first', 'Described the journal.', 'First entry is made in the journal, and the ledger follows.'],
        ['It shows the profit of the year', 'Took it for the Profit and Loss Account.', 'Profit is worked out in a final statement, not read from the ledger.'],
        ['It keeps transactions in date order', 'Described the order of the journal.', 'The ledger groups entries by account.'],
      ],
    },
    {
      stem: 'How does each of the two books arrange the same transactions?',
      correct: 'Journal in date order; ledger by account',
      why: 'The journal is chronological and the ledger is analytical: it groups the same entries by account.',
      wrong: [
        ['Journal by account; ledger in date order', 'Swapped the two books.', 'The journal comes first and is kept date by date.'],
        ['Both in date order', 'Missed what the ledger adds.', 'The point of the ledger is to group entries by account.'],
        ['Both by account', 'Missed how the journal works.', 'The journal takes each transaction as it happens.'],
      ],
    },
    {
      stem: 'Which four columns does each side of a ledger account have?',
      correct: 'Date, Particulars, Journal Folio, Amount',
      why: 'Each side has the date, the particulars, the journal folio and the amount.',
      wrong: [
        ['Date, Particulars, Ledger Folio, Debit, Credit', 'Described the journal.', 'Debit and credit columns side by side belong to the journal, and that makes five columns.'],
        ['Date, Debit, Credit, Balance', 'Described a bank statement.', 'That is a running-balance layout, not the two-sided account.'],
        ['Particulars, Amount, Total, Balance', 'Left out the date and the folio.', 'Each entry needs a date and a reference to its journal page.'],
      ],
    },
    {
      stem: 'The Journal Folio column of a ledger account shows',
      correct: 'the journal page from which the entry was posted',
      why: 'The folio links the ledger entry back to its journal page, so it can be traced.',
      wrong: [
        ['the page of the account in the ledger', 'Confused it with the ledger folio.', 'The ledger folio appears in the journal; the journal folio appears in the ledger.'],
        ['the voucher number of the payment', 'Took it for a voucher reference.', 'It refers to the journal page.'],
        ['the balance of the account', 'Took it for an amount column.', 'It is a page reference, not an amount.'],
      ],
    },
  ],
});

export const mcqTbPurposeTemplate = mcqPool({
  id: 'A04.mcq-tb-purpose',
  conceptId: 'c5',
  difficulty: 'easy',
  hints: ['Think about where a trial balance comes from and what it leads to.'],
  items: [
    {
      stem: 'Which of these comes straight after the ledger accounts have been balanced?',
      correct: 'Drawing up the list of balances to test the books',
      why: 'The order is journal, ledger, trial balance, then the financial statements.',
      wrong: [
        ['Showing assets and liabilities in the Balance Sheet', 'Skipped a step.', 'The Balance Sheet comes after the trial balance.'],
        ['Working out the profit of the year', 'Skipped a step.', 'The profit is worked out from an agreed trial balance.'],
        ['Writing up the journal', 'Went backwards.', 'The journal comes before the ledger.'],
      ],
    },
    {
      stem: 'A trial balance is best described as',
      correct: 'a statement of ledger balances on a particular date',
      why: 'It is a statement drawn from the ledger at a date, not an account.',
      wrong: [
        ['an account in the ledger', 'Took it for an account.', 'It has no debit and credit sides of its own transactions and is not posted to.'],
        ['a record of one year’s cash', 'Took it for a cash summary.', 'It lists every ledger account, not only cash.'],
        ['a statement for a period, like a Profit and Loss Account', 'Thought it covers a period.', 'It shows balances on one date.'],
      ],
    },
    {
      stem: 'What does agreement of the two totals of a trial balance show?',
      correct: 'The books appear arithmetically accurate',
      why: 'Agreement is evidence of arithmetical accuracy, not proof that every entry is right.',
      wrong: [
        ['The books are free of all errors', 'Treated agreement as complete proof.', 'Errors such as a wrong account or a missed transaction leave the totals equal.'],
        ['The business made a profit', 'Took it for a result.', 'Profit is worked out in the Profit and Loss Account.'],
        ['The assets equal the liabilities', 'Took it for the Balance Sheet.', 'The columns also hold income, expenses, drawings and capital.'],
      ],
    },
    {
      stem: 'Which of these is an objective of preparing a trial balance?',
      correct: 'To summarise the ledger as a base for the financial statements',
      why: 'It checks arithmetical accuracy, summarises the ledger and is the base for the financial statements.',
      wrong: [
        ['To replace the ledger', 'Thought the summary replaces the books.', 'The ledger is still needed when detail of an account is wanted.'],
        ['To record transactions for the first time', 'Described the journal.', 'First entry is made in the journal.'],
        ['To show the amount due to each customer on each date', 'Described a personal account.', 'That detail stays in the customer’s ledger account.'],
      ],
    },
  ],
});

// ---------------------------------------------------------------- true/false

export const tfPostingTemplate = tfPool({
  id: 'A04.tf-posting',
  conceptId: 'c2',
  difficulty: 'easy',
  hints: ['Recall what posting moves, and from where to where.', 'To is for the debit side and By for the credit side.'],
  items: [
    { statement: 'An account debited in the journal is debited in the ledger, and its entry names the account credited.', answer: true, reason: 'The side is kept and the reference is to the other account.', mistake: 'Thought the entry names the account itself.', why: 'The particulars point to the other account of the entry.' },
    { statement: 'The word To is written before the account named on the debit side of a ledger account.', answer: true, reason: 'To goes with the debit side and By with the credit side.', mistake: 'Swapped To and By.', why: 'To is the debit side word.' },
    { statement: 'The words To and By are customary and do not change the meaning of an entry.', answer: true, reason: 'They are a practice of posting and carry no meaning of their own.', mistake: 'Thought the words add meaning.', why: 'The side and the amount carry the meaning.' },
    { statement: 'Rent, Salaries and Insurance each have their own account in the ledger, even though all three are expenses.', answer: true, reason: 'Each person, asset, liability, income and expense has its own account, so entries are posted to their own account.', mistake: 'Thought several accounts share one page.', why: 'Grouping by account is the purpose of the ledger.' },
    { statement: 'Entries are made first in the ledger accounts and then posted to the journal.', answer: false, reason: 'Posting runs the other way, from the journal to the ledger accounts.', mistake: 'Reversed the direction of posting.', why: 'The journal comes first.' },
    { statement: 'When Rent A/c is debited and Cash A/c credited, Rent A/c shows By Cash A/c.', answer: false, reason: 'Rent A/c was debited, so its entry is on the debit side as To Cash A/c.', mistake: 'Used By on the debit side.', why: 'By goes with the credit side.' },
    { statement: 'A journal entry with one debit and two credits is posted to three ledger accounts.', answer: true, reason: 'Each account named in the entry receives its own posting.', mistake: 'Thought a compound entry is posted as one.', why: 'Every account in the entry is posted.' },
    { statement: 'A credit in the journal is posted to the debit side of the ledger account, so that the two books balance.', answer: false, reason: 'An account credited in the journal is credited in the ledger; the side does not change.', mistake: 'Reversed the side on posting.', why: 'The ledger keeps the journal side.' },
    { statement: 'Posting creates a new debit or credit that was not in the journal.', answer: false, reason: 'Posting moves the debits and credits already in the journal; it adds nothing.', mistake: 'Thought posting adds an entry.', why: 'Each ledger entry comes from a journal line.' },
  ],
});

export const tfNominalTemplate = tfPool({
  id: 'A04.tf-nominal',
  conceptId: 'c4',
  difficulty: 'easy',
  hints: ['Is the account an asset or liability, or an income or expense?'],
  items: [
    { statement: 'When the year ends, Rent A/c is closed by transfer to the Profit and Loss Account.', answer: true, reason: 'Rent is a nominal account, so its balance goes to the Profit and Loss Account and it does not carry forward.', mistake: 'Thought an expense is carried forward.', why: 'Expenses belong to the year.' },
    { statement: 'The balance of the Sundry Debtors Account is carried forward to the next year.', answer: true, reason: 'Debtors are personal accounts; the amount is an asset shown in the Balance Sheet and it opens the next year.', mistake: 'Thought every balance closes at the year end.', why: 'Only nominal accounts close.' },
    { statement: 'The net result of the nominal accounts for the year reaches the Capital Account.', answer: true, reason: 'The profit or loss worked out from the nominal accounts adjusts capital.', mistake: 'Thought nominal accounts stop at the Profit and Loss Account.', why: 'The net profit or loss goes on to capital.' },
    { statement: 'A Machinery Account is real, so its balance is shown in the Balance Sheet rather than transferred to the Profit and Loss Account.', answer: true, reason: 'Real and personal balances are carried forward through the Balance Sheet.', mistake: 'Thought an asset closes to the Profit and Loss Account.', why: 'Assets stay in the books.' },
    { statement: 'A Commission Received Account is balanced and carried forward to the next year.', answer: false, reason: 'It is a nominal account, so its balance is transferred to the Profit and Loss Account.', mistake: 'Treated income like an asset.', why: 'Income belongs to the year.' },
    { statement: 'At the year end, every ledger account is closed by transfer to the Profit and Loss Account.', answer: false, reason: 'Only nominal accounts go there; real and personal accounts carry forward.', mistake: 'Applied the rule to every account.', why: 'Assets and liabilities stay open.' },
    { statement: 'A Sundry Creditors balance at the year end is transferred to the Profit and Loss Account.', answer: false, reason: 'Creditors are a liability shown in the Balance Sheet and the balance carries forward.', mistake: 'Treated a liability as a nominal account.', why: 'The debt is still owed next year.' },
    { statement: 'A Salaries Account begins each new year with the balance of the year before.', answer: false, reason: 'Salaries is nominal and was cleared to the Profit and Loss Account, so it starts the year at nil.', mistake: 'Carried an expense forward.', why: 'Each year’s expense stands alone.' },
  ],
});

export const tfTbPurposeTemplate = tfPool({
  id: 'A04.tf-tb-purpose',
  conceptId: 'c5',
  difficulty: 'easy',
  hints: ['A trial balance is drawn from the ledger on one date.'],
  items: [
    { statement: 'In the accounting process, the trial balance comes third, after the journal and the ledger.', answer: true, reason: 'Entries go to the journal, then the ledger, and the balances then make the trial balance.', mistake: 'Put it elsewhere in the process.', why: 'Journal, ledger, then trial balance.' },
    { statement: 'A trial balance has no place in the ledger; it is a list drawn up from it.', answer: true, reason: 'It lists balances taken from the ledger and is not itself posted to.', mistake: 'Took it for an account.', why: 'It sits outside the double entry.' },
    { statement: 'From a trial balance, a reader can see every account’s position in one list without opening the ledger.', answer: true, reason: 'It shows every account in one list, so the ledger is opened only when detail is needed.', mistake: 'Overlooked this use.', why: 'It is one of its three objectives.' },
    { statement: 'The date of a trial balance is written at its head because it shows balances on that date.', answer: true, reason: 'Balances change daily, so the date fixes which balances are shown.', mistake: 'Thought it covers a period.', why: 'It is a snapshot.' },
    { statement: 'A trial balance can be prepared only at the end of the financial year.', answer: false, reason: 'Under double entry it can be prepared at any time, and it is often prepared monthly.', mistake: 'Tied it to the year end.', why: 'The columns agree on any date.' },
    { statement: 'The trial balance is an account kept in the ledger with a debit and a credit side.', answer: false, reason: 'It is a statement drawn from the ledger and is not part of it.', mistake: 'Took the two columns for two sides of an account.', why: 'Nothing is posted to it.' },
    { statement: 'Financial statements are normally prepared before the trial balance.', answer: false, reason: 'They are normally prepared from an agreed trial balance.', mistake: 'Reversed the order.', why: 'The trial balance is their base.' },
    { statement: 'Every balance in a trial balance belongs to the Balance Sheet.', answer: false, reason: 'It also holds income and expense balances, which go to the Profit and Loss Account.', mistake: 'Took it for a Balance Sheet.', why: 'All ledger balances are listed.' },
  ],
});

export const tfLimitsTemplate = tfPool({
  id: 'A04.tf-limits',
  conceptId: 'c8',
  difficulty: 'medium',
  hints: ['Do the debits and credits stay equal after the error?'],
  items: [
    { statement: 'A trial balance can agree even though a whole transaction was left out of the journal.', answer: true, reason: 'Neither the debit nor the credit was recorded, so both totals are short by the same amount.', mistake: 'Thought any error stops agreement.', why: 'The missing amount is missing on both sides.' },
    { statement: 'A journal entry carries the same wrong figure on its debit and on its credit. The trial balance will still agree.', answer: true, reason: 'The debit and the credit are equal, so the totals stay equal.', mistake: 'Thought a wrong amount always shows.', why: 'Both sides carry the same wrong figure.' },
    { statement: 'Two errors of equal amount on opposite sides can cancel out and leave the trial balance agreeing.', answer: true, reason: 'These are compensating errors, and they offset each other in the totals.', mistake: 'Overlooked compensating errors.', why: 'The effects cancel.' },
    { statement: 'Debiting a machine bought to Repairs A/c instead of Machinery A/c leaves the trial balance agreeing.', answer: true, reason: 'The amount is still on the debit side, so the totals do not change; this is an error of principle.', mistake: 'Thought a wrong account shows in the totals.', why: 'The column is unchanged.' },
    { statement: 'When the two columns agree, the books can be taken as proved correct.', answer: false, reason: 'It shows arithmetical accuracy only; several kinds of error leave the totals equal.', mistake: 'Treated agreement as proof.', why: 'Errors can be hidden.' },
    { statement: 'Working through a trial balance reveals any sale that was never journalised.', answer: false, reason: 'A missed transaction is missing on both sides, so the totals still agree.', mistake: 'Expected it to find omissions.', why: 'The totals do not move apart.' },
    { statement: 'An entry posted twice to both of its accounts makes the trial balance disagree.', answer: false, reason: 'Both sides rise by the same amount, so the totals stay equal.', mistake: 'Thought a double posting shows.', why: 'Debit and credit both double.' },
    { statement: 'Posting a debit to the wrong customer’s account makes the two totals differ.', answer: false, reason: 'The debit is still a debit of the right amount, so the totals stay equal.', mistake: 'Thought a wrong account shows in the totals.', why: 'Only the name is wrong.' },
  ],
});

export const tfSuspenseTemplate = tfPool({
  id: 'A04.tf-suspense',
  conceptId: 'c9',
  difficulty: 'medium',
  hints: ['Why is the Suspense Account opened, and for how long?'],
  items: [
    { statement: 'A Suspense Account is a temporary account.', answer: true, reason: 'It only holds a difference until the error is found.', mistake: 'Thought it stays in the books.', why: 'It closes once the error is found.' },
    { statement: 'If the debit total of a trial balance is short, the Suspense Account goes in the debit column.', answer: true, reason: 'The short column is the one made up.', mistake: 'Put it in the bigger column.', why: 'That widens the gap.' },
    { statement: 'A Suspense Account lets the financial statements go ahead on time while a difference is still untraced.', answer: true, reason: 'When errors are not located in time, the difference is parked so that the work can go on.', mistake: 'Thought the work must wait.', why: 'This is the reason the account exists.' },
    { statement: 'A trial balance is called adjusted when its difference has been placed in a Suspense Account.', answer: true, reason: 'The difference is transferred there so that the two columns agree.', mistake: 'Did not connect the two terms.', why: 'The suspense line adjusts the totals.' },
    { statement: 'Once opened, a Suspense Account stays in the books year after year.', answer: false, reason: 'It is a temporary account, kept only until the error is found.', mistake: 'Took it for a permanent account.', why: 'It exists only until the error is found.' },
    { statement: 'If the credit total is short, the Suspense Account goes in the debit column.', answer: false, reason: 'It goes in the short column, which here is the credit column.', mistake: 'Put it in the bigger column.', why: 'That widens the gap.' },
    { statement: 'Opening a Suspense Account corrects the errors in the books.', answer: false, reason: 'It only makes the totals agree; the errors still have to be found.', mistake: 'Thought the account fixes the errors.', why: 'It holds the difference and changes nothing else.' },
    { statement: 'The Suspense Account is opened before all ledger balances, including cash and bank, are transferred to the trial balance.', answer: false, reason: 'It is opened only if the totals still differ after all balances are in.', mistake: 'Opened it too early.', why: 'A missing balance is the first thing to check.' },
  ],
});

// ---------------------------------------------------------------- what a trial balance detects

type Outcome = 'agree' | 'dr1' | 'cr1' | 'dr2' | 'cr2' | 'drGap' | 'crGap';

interface Case {
  text: string;
  outcome: Outcome;
  /** The amount behind the outcome, when different from the headline amount. */
  gap?: number;
  why: string;
  wrong: [Outcome, string, string][];
}

function outcomeText(o: Outcome, x: number, gap: number): string {
  switch (o) {
    case 'agree':
      return 'The totals agree';
    case 'dr1':
      return `The debit total is higher by ${rupees(x)}`;
    case 'cr1':
      return `The credit total is higher by ${rupees(x)}`;
    case 'dr2':
      return `The debit total is higher by ${rupees(2 * x)}`;
    case 'cr2':
      return `The credit total is higher by ${rupees(2 * x)}`;
    case 'drGap':
      return `The debit total is higher by ${rupees(gap)}`;
    case 'crGap':
      return `The credit total is higher by ${rupees(gap)}`;
  }
}

function cases(x: number, customer: string, supplier: string, a: number, b: number): Case[] {
  const moved = a - b;
  return [
    {
      text: `A credit sale of ${rupees(x)} to ${customer} was left out of the books altogether.`,
      outcome: 'agree',
      why: 'Neither side was recorded, so both totals are short by the same amount.',
      wrong: [
        ['dr1', 'Counted only the missing credit.', 'The missing debit makes the same difference the other way.'],
        ['cr1', 'Counted only the missing debit.', 'The missing credit makes the same difference the other way.'],
        ['cr2', 'Doubled a difference that is not there.', 'Both sides are missing equally.'],
      ],
    },
    {
      text: `Rent of ${rupees(x)} paid in cash was journalised correctly but posted twice to both accounts.`,
      outcome: 'agree',
      why: 'Both accounts took the amount twice, so both totals rise equally.',
      wrong: [
        ['dr1', 'Counted only the second debit.', 'The credit was posted twice as well.'],
        ['cr1', 'Counted only the second credit.', 'The debit was posted twice as well.'],
        ['dr2', 'Doubled the debit and ignored the credit.', 'The credit rises by the same amount.'],
      ],
    },
    {
      text: `Goods sold on credit to ${customer} for ${rupees(x)} were debited to the account of another customer.`,
      outcome: 'agree',
      why: 'The debit is the right amount on the right side, so the totals stay equal.',
      wrong: [
        ['dr1', 'Treated the second customer’s debit as extra.', 'It replaces the debit that was missed.'],
        ['cr1', 'Treated the first customer’s debit as missing.', 'The same amount was debited elsewhere.'],
        ['dr2', 'Treated it as a wrong-side posting.', 'The debit stayed on the debit side.'],
      ],
    },
    {
      text: `Salaries of ${rupees(x)} paid by cheque were debited to Salaries A/c, but the credit to Bank A/c was not posted.`,
      outcome: 'dr1',
      why: 'One side was posted and the other was not, so the debit total exceeds the credit total by the amount.',
      wrong: [
        ['dr2', 'Doubled the difference.', 'The direction is right, but a missing posting leaves the gap at the amount once; doubling applies to a wrong-side posting.'],
        ['agree', 'Thought the error cannot be seen.', 'One side alone was posted, so the totals differ.'],
        ['cr1', 'Took the missing credit as a higher credit total.', 'The amount is right, but a missing credit lowers the credit total, so the debit total is the higher one.'],
      ],
    },
    {
      text: `Cash of ${rupees(x)} received from ${customer} was debited to Cash A/c and also posted to the debit of ${customer} A/c.`,
      outcome: 'dr2',
      why: 'The credit that should be there is missing and an extra debit is there, so the gap is twice the amount.',
      wrong: [
        ['dr1', 'Counted the wrong side once.', 'The direction is right, but the missing credit and the extra debit each add the amount.'],
        ['agree', 'Thought both were posted, so all is well.', 'Both postings went to the debit side.'],
        ['cr2', 'Reversed the direction.', 'The amount is right, but two debits went in, so the debit total is the higher one.'],
      ],
    },
    {
      text: `Purchases of ${rupees(a)} on credit from ${supplier} were debited correctly to Purchases A/c, but credited to ${supplier} A/c as ${rupees(b)}.`,
      outcome: 'drGap',
      gap: moved,
      why: 'The credit is too small by the gap between the two figures, so the debit total is higher by that gap.',
      wrong: [
        ['crGap', 'Reversed the direction.', 'The amount is right, but the credit is the side that is short.'],
        ['dr1', 'Used the whole purchase.', 'The direction is right, but part of the credit was posted, so only the shortfall counts.'],
        ['agree', 'Thought a wrong figure cannot show.', 'The two sides carry different amounts, so the totals differ.'],
      ],
    },
    {
      text: `The Sundry Creditors balance of ${rupees(x)} was left out of the trial balance.`,
      outcome: 'dr1',
      why: 'A credit balance is missing from the list, so the debit total exceeds the credit total by that balance.',
      wrong: [
        ['cr1', 'Took the wrong column as short.', 'The amount is right, but creditors are a credit balance, so the credit column is the short one.'],
        ['dr2', 'Doubled the difference.', 'The direction is right, but an omitted balance counts once.'],
        ['agree', 'Thought the ledger being right is enough.', 'The list has lost one balance, so the totals differ.'],
      ],
    },
    {
      text: `The Drawings balance of ${rupees(x)} was entered in the credit column of the trial balance.`,
      outcome: 'cr2',
      why: 'The debit column loses the amount and the credit column gains it, so the gap is twice the amount.',
      wrong: [
        ['cr1', 'Counted the move once.', 'The direction is right, but both columns change.'],
        ['dr2', 'Reversed the direction.', 'The amount is right, but the balance went into the credit column.'],
        ['agree', 'Thought every balance being listed is enough.', 'The column matters as well as the amount.'],
      ],
    },
  ];
}

const EFFECT_ASK = 'What is the effect on the totals of the trial balance?';

export const mcqTbEffectTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-tb-effect', 'c8', 'mcq', 'medium', 1),
  generate(rng) {
    const x = rng.step(2000, 40000, 500);
    const a = rng.step(12000, 60000, 100);
    const b = a - rng.step(900, 8100, 900);
    const c = rng.pick(cases(x, pickCustomer(rng), pickSupplier(rng), a, b));
    const amount = c.gap ?? x;
    const text = (o: Outcome) => outcomeText(o, o === 'dr1' && c.gap !== undefined ? a : x, amount);
    return mcqBody(rng, {
      prompt: rich(`In the books of ${pickFirm(rng)}: ${c.text} ${EFFECT_ASK}`),
      conventions: ['Apart from this error, the books are correct.'],
      hints: ['Follow the debit and the credit separately.', 'Did the two totals move by the same amount?'],
      working: [{ title: 'Follow both sides', text: c.why }],
      explanation: c.why,
      correct: text(c.outcome),
      errors: c.wrong.map(([o, mistake, why], i) => err(text(o), mistake, why, i === 0 ? true : undefined)),
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const money = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
    const x = money[0] ?? NaN;
    let want: string | undefined;
    if (/left out of the books|posted twice to both|debited to the account of another/.test(t)) want = 'The totals agree';
    else if (/also posted to the debit of/.test(t)) want = `The debit total is higher by ${rupees(2 * x)}`;
    else if (/entered in the credit column/.test(t)) want = `The credit total is higher by ${rupees(2 * x)}`;
    else if (/credited to .+ as ₹/.test(t)) want = `The debit total is higher by ${rupees(x - (money[1] ?? NaN))}`;
    else if (/not posted|left out of the trial balance/.test(t)) want = `The debit total is higher by ${rupees(x)}`;
    return mcqOk(q, want);
  },
};

interface ErrorLine {
  text: (x: number) => string;
  /** Why this error does or does not show in the totals. */
  why: string;
}

const HIDDEN: ErrorLine[] = [
  { text: (x) => `A purchase of ${rupees(x)} was not entered in the books at all`, why: 'Neither side was recorded, so the totals stay equal.' },
  { text: (x) => `A payment of ${rupees(x)} was journalised and posted to both accounts twice`, why: 'Both sides rose equally, so the totals stay equal.' },
  { text: (x) => `Repairs of ${rupees(x)} were debited to Machinery A/c`, why: 'The debit stayed on the debit side, so the totals stay equal.' },
  { text: (x) => `A sale of ${rupees(x)} was journalised in both columns at a wrong figure`, why: 'The debit and the credit carry the same wrong figure, so the totals stay equal.' },
];

const SHOWN: ErrorLine[] = [
  { text: (x) => `Only the debit of a ${rupees(x)} cash sale was posted`, why: 'One side alone was posted, so the totals differ.' },
  { text: (x) => `A receipt of ${rupees(x)} from a customer was posted to the debit of the customer’s account`, why: 'Both postings went to the debit side, so the totals differ.' },
  { text: (x) => `The debit side of Rent A/c was totalled ${rupees(x)} too high`, why: 'One account’s total is wrong, so the debit balances are too high.' },
  { text: (x) => `The Sundry Debtors balance of ${rupees(x)} was left out of the trial balance`, why: 'A balance is missing from one column, so the totals differ.' },
];

const WHICH = { hidden: 'Which of these errors will not be shown up by the trial balance?', shown: 'Which of these errors will make the totals of the trial balance differ?' } as const;

export const mcqWhichErrorTemplate: Template<McqQuestion> = {
  ...meta('A04.mcq-which-error', 'c8', 'mcq', 'easy', 1),
  generate(rng) {
    const askHidden = rng.bool();
    const x = rng.step(1500, 30000, 500);
    const right = rng.pick(askHidden ? HIDDEN : SHOWN);
    const wrong = rng.shuffle(askHidden ? SHOWN : HIDDEN).slice(0, 3);
    return mcqBody(rng, {
      prompt: rich(askHidden ? WHICH.hidden : WHICH.shown),
      conventions: ['Apart from the error named, the books are correct.'],
      hints: ['Ask whether the debit total and the credit total still move by the same amount.'],
      working: [{ title: 'Test each error', text: right.why }],
      explanation: right.why,
      correct: right.text(x),
      errors: wrong.map((w, i) => err(w.text(x), askHidden ? 'Chose an error that does change the totals.' : 'Chose an error that leaves the totals equal.', w.why, i === 0 ? true : undefined)),
    });
  },
  verify(q) {
    const hiddenError = (t: string) => /not entered in the books|twice|debited to Machinery|at a wrong figure/.test(t);
    const askHidden = q.prompt.text === WHICH.hidden;
    const hits = q.options.filter((o) => hiddenError(o.text) === askHidden);
    return hits.length === 1 && mcqOk(q, hits[0]?.text);
  },
};

// ---------------------------------------------------------------- long

export const longLimitsTemplate = longTemplate({
  id: 'A04.long-limits',
  conceptId: 'c8',
  difficulty: 'medium',
  prompts: [
    (f) => `The owner of ${f} says: “My trial balance agrees, so my books must be right.” Is the owner right? Explain, with the kinds of error that can stay hidden.`,
    (f) => `The accountant of ${f} treats an agreed trial balance as proof that the books are free of error. Explain why this is not safe, naming the errors that an agreed trial balance can hide.`,
  ],
  steps: [
    'State that agreement shows arithmetical accuracy only and is not conclusive proof.',
    'A transaction missing from the journal altogether is missing from both totals.',
    'The same wrong figure on both sides of a journal entry leaves the totals equal.',
    'Naming the wrong account in the journal leaves the amount on its proper side, so the totals stay equal.',
    'A journal entry never carried to the ledger is absent from both totals.',
    'A journal entry carried to both its accounts twice raises both totals equally.',
  ],
  checks: [/arithmetical accuracy/, /missing from the journal/, /wrong figure/, /wrong account/, /never carried/, /twice/],
  hints: ['Start with what agreement does show.', 'List errors that affect both sides equally.'],
  working: 'Say what agreement proves, then give each kind of error that changes both sides equally or neither side.',
  explanation: 'A trial balance tests only whether debits equal credits. Any error that leaves them equal stays hidden, so the trial balance is useful but not conclusive.',
});

export const theoryTemplates = [
  mcqLedgerTermsTemplate,
  mcqTbPurposeTemplate,
  tfPostingTemplate,
  tfNominalTemplate,
  tfTbPurposeTemplate,
  tfLimitsTemplate,
  tfSuspenseTemplate,
  mcqTbEffectTemplate,
  mcqWhichErrorTemplate,
  longLimitsTemplate,
] as Template[];
