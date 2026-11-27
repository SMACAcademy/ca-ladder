/**
 * A10 journal entry templates in the books of the drawer, the drawee (acceptor) and the endorsee. Every
 * prompt carries a table of facts, including whose books the entry is for; `verify` reads that table back,
 * rebuilds the expected lines by its own rules and compares.
 */
import type { CommonError, EntryLine, EntryQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BAD,
  BANK,
  BP,
  BR,
  BSC,
  BY_CHEQUE,
  CASH,
  CHARGES,
  DEFICIENCY,
  DISC,
  DISCOUNT_MONTHS,
  INTEREST,
  NOTING,
  PURCHASES,
  REBATE,
  SALES,
  WHOLE,
  acc,
  detail,
  detailAmount,
  details,
  entryBody,
  entryOk,
  err,
  line,
  meta,
  months,
  parties,
  rebateMonths,
  renewalInterest,
  rupees,
  type Body,
  poss,
} from './A10.shared';

const BOOKS = 'Entry to pass in the books of';
const perYear = (rate: number) => `${rate}% a year`;
const L = line;

type Rows = [string, string][];

/** Facts table: the parties, then the figures, then whose books. */
function facts(p: { drawer: string; drawee: string; endorsee?: string; rows: Rows; books: string }) {
  return details([
    ['Drawer', p.drawer],
    ['Drawee (acceptor)', p.drawee],
    ...(p.endorsee !== undefined ? [['Endorsee', p.endorsee] as [string, string]] : []),
    ...p.rows,
    [BOOKS, p.books],
  ]);
}

function who(q: EntryQuestion) {
  return { drawer: detail(q, 'Drawer'), drawee: detail(q, 'Drawee (acceptor)'), endorsee: detail(q, 'Endorsee'), books: detail(q, BOOKS) };
}

interface EntrySpec {
  id: string;
  conceptId: string;
  difficulty: EntryQuestion['difficulty'];
  marks: number;
  version?: number;
  build(rng: Rng): Body<EntryQuestion> | null;
  expected(q: EntryQuestion): EntryLine[] | null;
}

function entryTemplate(s: EntrySpec): Template<EntryQuestion> {
  return {
    ...meta(s.id, s.conceptId, 'entry', s.difficulty, s.marks, s.version ?? 1),
    generate: (rng) => s.build(rng),
    verify(q) {
      const want = s.expected(q);
      return want !== null && entryOk(q, want);
    },
  };
}

const amountOf = (rng: Rng) => rng.step(10000, 300000, 1000);
const notingOf = (rng: Rng) => rng.step(100, 500, 50);

// ---------------------------------------------------------------- c1: acceptance in the drawee's books

export const entryAcceptanceTemplate = entryTemplate({
  id: 'A10.entry-drawee-acceptance',
  conceptId: 'c1',
  difficulty: 'easy',
  marks: 2,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = amountOf(rng);
    const n = rng.int(2, 4);
    return entryBody(rng, {
      prompt: rich(
        rng.pick([
          `${y} bought goods from ${x} on credit. ${x} draws a bill on ${y} for the amount, payable ${n} months after date, and ${y} accepts it and returns it. Pass the entry for the acceptance.`,
          `${y} owes ${x} for goods and accepts a bill drawn by ${x} for the amount, payable ${n} months after date. Journalise the acceptance.`,
        ]),
        [facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)]], books: y })],
      ),
      conventions: [WHOLE, 'The purchase of the goods has already been recorded.'],
      hints: ['In the acceptor’s books the bill is a liability: a bill payable.', 'The debt to the supplier on open account is replaced by the bill.'],
      working: [{ title: 'Entry', text: `Debit ${acc(x)} and credit ${BP} with ${rupees(a)}.` }],
      explanation: `${y} no longer owes ${x} on open account but on a bill, so ${acc(x)} is debited and ${BP} credited with ${rupees(a)}.`,
      answer: [L(acc(x), 'dr', a), L(BP, 'cr', a)],
      narration: `Being a bill accepted in favour of ${x}.`,
      distractors: [BR, PURCHASES],
      errors: [
        err([L(BP, 'dr', a), L(acc(x), 'cr', a)], 'Reversed the debit and the credit.', 'Accepting a bill creates a liability, so Bills Payable A/c is credited, and the supplier’s account is debited because that debt is settled by the bill.', true),
        err([L(acc(x), 'dr', a), L(BR, 'cr', a)], 'Used Bills Receivable in the acceptor’s books.', 'A bill the business accepts is one it must pay, so it is a bill payable.'),
        err([L(PURCHASES, 'dr', a), L(BP, 'cr', a)], 'Debited Purchases again.', 'The purchase was recorded when the goods came in; this entry settles the supplier’s account.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    return w.drawer && w.books === w.drawee ? [L(acc(w.drawer), 'dr', a), L(BP, 'cr', a)] : null;
  },
});

// ---------------------------------------------------------------- c3: discounting, endorsement, collection

export const entryDiscountTemplate = entryTemplate({
  id: 'A10.entry-discount-drawer',
  conceptId: 'c3',
  difficulty: 'easy',
  marks: 2,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = rng.step(12000, 300000, 6000);
    const rate = rng.pick([9, 10, 12, 15, 18]);
    const left = rng.int(1, 4);
    const d = (a * rate * left) / 1200;
    return entryBody(rng, {
      prompt: rich(
        `${x} discounts with the bank a bill accepted by ${y}, which has ${months(left)} still to run. Pass the entry in the books of ${x}.`,
        [facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Months still to run', months(left)], ['Rate of discount', perYear(rate)]], books: x })],
      ),
      conventions: [DISCOUNT_MONTHS, WHOLE],
      hints: ['Work out the discount first.', 'The bank pays the amount less discount; the bill leaves Bills Receivable at its full amount.'],
      working: [
        { title: 'Discount', text: `${rupees(a)} × ${rate}% × ${left}/12 = ${rupees(d)}` },
        { title: 'Entry', text: `Debit ${BANK} ${rupees(a - d)} and ${DISC} ${rupees(d)}; credit ${BR} ${rupees(a)}.` },
      ],
      explanation: `The bank credits ${rupees(a - d)}, the discount of ${rupees(d)} is an expense of ${x}, and the bill of ${rupees(a)} leaves ${BR}.`,
      answer: [L(BANK, 'dr', a - d), L(DISC, 'dr', d), L(BR, 'cr', a)],
      narration: 'Being the bill discounted with the bank.',
      distractors: [acc(y), INTEREST],
      errors: [
        err([L(BANK, 'dr', a - d), L(DISC, 'dr', d), L(acc(y), 'cr', a)], `Credited ${acc(y)}.`, `${poss(y)} account was settled when the bill was received; what leaves the books now is the bill.`, true),
        err([L(BANK, 'dr', a), L(BR, 'cr', a)], 'Left out the discount.', `The bank keeps ${rupees(d)} as discount, so only ${rupees(a - d)} comes into the bank.`),
        err([L(BANK, 'dr', a - d), L(BR, 'cr', a - d)], 'Credited Bills Receivable with the net proceeds.', 'The whole bill leaves the books, so Bills Receivable is credited with its full amount and the discount is debited separately.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    const d = (a * detailAmount(q, 'Rate of discount') * detailAmount(q, 'Months still to run')) / 1200;
    return w.books === w.drawer ? [L(BANK, 'dr', a - d), L(DISC, 'dr', d), L(BR, 'cr', a)] : null;
  },
});

export const entryEndorseTemplate = entryTemplate({
  id: 'A10.entry-endorse-drawer',
  version: 2,
  conceptId: 'c3',
  difficulty: 'easy',
  marks: 2,
  build(rng) {
    const [x, y, z] = parties(rng, 3) as [string, string, string];
    const a = amountOf(rng);
    return entryBody(rng, {
      prompt: rich(
        `${x} holds a bill accepted by ${y} and endorses it to ${z}, a supplier, in settlement of an equal amount owed. Pass the entry in the books of ${x}.`,
        [facts({ drawer: x, drawee: y, endorsee: z, rows: [['Amount of the bill', rupees(a)]], books: x })],
      ),
      conventions: [WHOLE],
      hints: ['The bill leaves the business.', 'What does the supplier now not have to be paid?'],
      working: [{ title: 'Entry', text: `Debit ${acc(z)} and credit ${BR} with ${rupees(a)}.` }],
      explanation: `${x} owes ${z} ${rupees(a)} less, so ${acc(z)} is debited, and the bill leaves ${BR}.`,
      answer: [L(acc(z), 'dr', a), L(BR, 'cr', a)],
      narration: `Being the bill endorsed to ${z}.`,
      distractors: [acc(y), BP],
      errors: [
        err([L(acc(z), 'dr', a), L(acc(y), 'cr', a)], `Credited ${acc(y)}.`, `${y} settled that account by accepting the bill; the asset given away now is the bill itself.`, true),
        err([L(BR, 'dr', a), L(acc(z), 'cr', a)], 'Reversed the debit and the credit.', 'The bill goes out, so Bills Receivable is credited; the supplier is paid, so that account is debited.'),
        err([L(acc(z), 'dr', a), L(BP, 'cr', a)], 'Credited Bills Payable.', `${x} did not accept a bill but passed on a bill already held.`),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    return w.endorsee && w.books === w.drawer ? [L(acc(w.endorsee), 'dr', a), L(BR, 'cr', a)] : null;
  },
});

export const entryCollectionTemplate = entryTemplate({
  id: 'A10.entry-collection',
  conceptId: 'c3',
  difficulty: 'medium',
  marks: 3,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = amountOf(rng);
    const ch = rng.step(50, 400, 10);
    const sent = rng.bool();
    if (sent) {
      return entryBody(rng, {
        prompt: rich(`${x} sends a bill accepted by ${y} to the bank for collection. Pass the entry in the books of ${x} on sending the bill.`, [
          facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Stage', 'Bill sent to the bank for collection']], books: x }),
        ]),
        conventions: [WHOLE],
        hints: ['Nothing is received yet; the bill only moves to the bank.', 'Keep track of it in a separate account until it is collected.'],
        working: [{ title: 'Entry', text: `Debit ${BSC} and credit ${BR} with ${rupees(a)}.` }],
        explanation: `The bill is with the bank but not yet paid, so it moves from ${BR} to ${BSC}.`,
        answer: [L(BSC, 'dr', a), L(BR, 'cr', a)],
        narration: 'Being the bill sent to the bank for collection.',
        distractors: [BANK, acc(y)],
        errors: [
          err([L(BANK, 'dr', a), L(BR, 'cr', a)], 'Treated sending the bill as collecting it.', 'The bank has not collected anything yet; it collects on the due date.', true),
          err([L(BSC, 'dr', a), L(acc(y), 'cr', a)], `Credited ${acc(y)}.`, `${poss(y)} account was settled when the bill was accepted; the bill is what moves now.`),
          err([L(BR, 'dr', a), L(BSC, 'cr', a)], 'Reversed the debit and the credit.', 'The bill leaves Bills Receivable (credit) and enters Bills Sent for Collection (debit).'),
        ],
      });
    }
    return entryBody(rng, {
      prompt: rich(`A bill accepted by ${y}, which ${x} had sent to the bank for collection, is collected on its due date. The bank deducts its collection charges. Pass the entry in the books of ${x}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Collection charges', rupees(ch)], ['Stage', 'Bill collected by the bank']], books: x }),
      ]),
      conventions: [WHOLE, 'When the bill was sent, it was debited to Bills Sent for Collection Account.'],
      hints: ['Which account has held the bill since it was sent to the bank?', 'The bank credits the amount less its charges.'],
      working: [
        { title: 'Amount credited by the bank', text: `${rupees(a)} − ${rupees(ch)} = ${rupees(a - ch)}` },
        { title: 'Entry', text: `Debit ${BANK} ${rupees(a - ch)} and ${CHARGES} ${rupees(ch)}; credit ${BSC} ${rupees(a)}.` },
      ],
      explanation: `The bank credits ${rupees(a - ch)}, the charges of ${rupees(ch)} are an expense, and ${BSC} is closed with ${rupees(a)}.`,
      answer: [L(BANK, 'dr', a - ch), L(CHARGES, 'dr', ch), L(BSC, 'cr', a)],
      narration: 'Being the bill collected by the bank, less its charges.',
      distractors: [BR, acc(y)],
      errors: [
        err([L(BANK, 'dr', a - ch), L(CHARGES, 'dr', ch), L(BR, 'cr', a)], 'Credited Bills Receivable.', 'Bills Receivable was credited when the bill was sent for collection; the bill now sits in Bills Sent for Collection.', true),
        err([L(BANK, 'dr', a), L(BSC, 'cr', a)], 'Left out the collection charges.', `The bank keeps ${rupees(ch)}, so only ${rupees(a - ch)} is credited to the bank.`),
        err([L(BANK, 'dr', a - ch), L(BSC, 'cr', a - ch)], 'Closed the account with the net amount.', 'Bills Sent for Collection holds the full amount of the bill, and the charges are debited separately.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    if (w.books !== w.drawer) return null;
    if (detail(q, 'Stage') === 'Bill sent to the bank for collection') return [L(BSC, 'dr', a), L(BR, 'cr', a)];
    const ch = detailAmount(q, 'Collection charges');
    return detail(q, 'Stage') === 'Bill collected by the bank' ? [L(BANK, 'dr', a - ch), L(CHARGES, 'dr', ch), L(BSC, 'cr', a)] : null;
  },
});

export const entryEndorseeTemplate = entryTemplate({
  id: 'A10.entry-endorsee-receives',
  conceptId: 'c3',
  difficulty: 'medium',
  marks: 2,
  build(rng) {
    const [x, y, z] = parties(rng, 3) as [string, string, string];
    const a = amountOf(rng);
    return entryBody(rng, {
      prompt: rich(
        `${x} owes ${z} for goods and endorses to ${z} a bill accepted by ${y}, in full settlement of that amount. Pass the entry in the books of ${z}.`,
        [facts({ drawer: x, drawee: y, endorsee: z, rows: [['Amount of the bill', rupees(a)]], books: z })],
      ),
      conventions: [WHOLE],
      hints: [`From whom does ${z} receive the bill, and whose debt does it settle?`, `For ${z} the bill is an asset to be received.`],
      working: [{ title: 'Entry', text: `Debit ${BR} and credit ${acc(x)} with ${rupees(a)}.` }],
      explanation: `${z} now holds a bill receivable, and ${poss(x)} debt to ${z} is settled, so ${BR} is debited and ${acc(x)} credited.`,
      answer: [L(BR, 'dr', a), L(acc(x), 'cr', a)],
      narration: `Being a bill received from ${x} by endorsement.`,
      distractors: [acc(y), BP, SALES],
      errors: [
        err([L(BR, 'dr', a), L(acc(y), 'cr', a)], `Credited the acceptor, ${y}.`, `${z} had no dealings with ${y}; the bill settles what ${x} owed, so ${acc(x)} is credited.`, true),
        err([L(acc(x), 'dr', a), L(BR, 'cr', a)], 'Reversed the debit and the credit.', `${z} receives the bill (debit Bills Receivable) and ${x} has paid (credit ${acc(x)}).`),
        err([L(acc(x), 'dr', a), L(BP, 'cr', a)], 'Recorded the bill as a bill payable.', `${z} is to receive the money on the bill, so it is a bill receivable.`),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    return w.drawer && w.endorsee && w.books === w.endorsee ? [L(BR, 'dr', a), L(acc(w.drawer), 'cr', a)] : null;
  },
});

// ---------------------------------------------------------------- c4: dishonour

export const entryDishonourRetainedTemplate = entryTemplate({
  id: 'A10.entry-dishonour-retained',
  conceptId: 'c4',
  difficulty: 'medium',
  marks: 3,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = amountOf(rng);
    const n = notingOf(rng);
    return entryBody(rng, {
      prompt: rich(`${x} kept a bill accepted by ${y} till its due date. The bill was dishonoured, and ${x} paid the noting charges in cash. Pass the entry in the books of ${x}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Noting charges paid in cash', rupees(n)]], books: x }),
      ]),
      conventions: [WHOLE, 'The noting charges are to be recovered from the acceptor.'],
      hints: ['The bill is still in Bills Receivable, so that account is credited.', 'The acceptor now owes the amount of the bill and the noting charges.'],
      working: [{ title: 'Entry', text: `Debit ${acc(y)} ${rupees(a + n)}; credit ${BR} ${rupees(a)} and ${CASH} ${rupees(n)}.` }],
      explanation: `${y} again owes ${x} the amount of the bill plus the noting charges, ${rupees(a + n)}. The bill leaves ${BR}, and the cash paid for noting is credited.`,
      answer: [L(acc(y), 'dr', a + n), L(BR, 'cr', a), L(CASH, 'cr', n)],
      narration: 'Being the bill dishonoured and the noting charges paid.',
      distractors: [NOTING, BANK],
      errors: [
        err([L(acc(y), 'dr', a), L(BR, 'cr', a)], 'Left out the noting charges.', `${x} paid ${rupees(n)} to note the dishonour and recovers it from ${y}.`, true),
        err([L(acc(y), 'dr', a), L(NOTING, 'dr', n), L(BR, 'cr', a), L(CASH, 'cr', n)], 'Treated the noting charges as the drawer’s own expense.', 'The acceptor caused the dishonour and bears the noting charges, so they are debited to the acceptor.'),
        err([L(acc(y), 'dr', a + n), L(BR, 'cr', a + n)], 'Credited Bills Receivable with the noting charges.', 'Bills Receivable holds only the amount of the bill; the noting charges were paid in cash.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    const n = detailAmount(q, 'Noting charges paid in cash');
    return w.drawee && w.books === w.drawer ? [L(acc(w.drawee), 'dr', a + n), L(BR, 'cr', a), L(CASH, 'cr', n)] : null;
  },
});

export const entryDishonourDiscountedTemplate = entryTemplate({
  id: 'A10.entry-dishonour-discounted',
  conceptId: 'c4',
  difficulty: 'medium',
  marks: 3,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = amountOf(rng);
    const n = notingOf(rng);
    return entryBody(rng, {
      prompt: rich(`${x} had discounted with the bank a bill accepted by ${y}. On the due date the bill was dishonoured; the bank paid the noting charges and debited ${poss(x)} account. Pass the entry in the books of ${x}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Noting charges paid by the bank', rupees(n)]], books: x }),
      ]),
      conventions: [WHOLE, 'The noting charges are to be recovered from the acceptor.'],
      hints: ['Bills Receivable was closed when the bill was discounted.', 'The bank takes back the amount of the bill and the noting charges.'],
      working: [{ title: 'Entry', text: `Debit ${acc(y)} and credit ${BANK} with ${rupees(a)} + ${rupees(n)} = ${rupees(a + n)}.` }],
      explanation: `The bank recovers ${rupees(a + n)} from ${x}, who in turn claims it from ${y}.`,
      answer: [L(acc(y), 'dr', a + n), L(BANK, 'cr', a + n)],
      narration: 'Being the discounted bill dishonoured and the noting charges paid by the bank.',
      distractors: [BR, NOTING, DISC],
      errors: [
        err([L(acc(y), 'dr', a + n), L(BR, 'cr', a), L(BANK, 'cr', n)], 'Credited Bills Receivable with the amount of the bill.', 'Bills Receivable was credited when the bill was discounted, so the bank, which takes the money back, is credited.', true),
        err([L(acc(y), 'dr', a), L(BANK, 'cr', a)], 'Left out the noting charges.', `The bank also debited ${x} with ${rupees(n)} of noting charges, recoverable from ${y}.`),
        err([L(acc(y), 'dr', a), L(NOTING, 'dr', n), L(BANK, 'cr', a + n)], 'Treated the noting charges as the drawer’s own expense.', 'The acceptor bears the noting charges, so they are debited to the acceptor.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const t = detailAmount(q, 'Amount of the bill') + detailAmount(q, 'Noting charges paid by the bank');
    return w.drawee && w.books === w.drawer ? [L(acc(w.drawee), 'dr', t), L(BANK, 'cr', t)] : null;
  },
});

export const entryDishonourEndorsedTemplate = entryTemplate({
  id: 'A10.entry-dishonour-endorsed',
  conceptId: 'c4',
  difficulty: 'complex',
  marks: 4,
  build(rng) {
    const [x, y, z] = parties(rng, 3) as [string, string, string];
    const a = amountOf(rng);
    const n = notingOf(rng);
    const inZ = rng.bool();
    const books = inZ ? z : x;
    const base = {
      prompt: rich(`${x} endorsed to ${z} a bill accepted by ${y}. On the due date the bill was dishonoured, and ${z} paid the noting charges in cash. Pass the entry for the dishonour in the books of ${books}.`, [
        facts({ drawer: x, drawee: y, endorsee: z, rows: [['Amount of the bill', rupees(a)], ['Noting charges paid by the endorsee in cash', rupees(n)]], books }),
      ]),
      conventions: [WHOLE, 'The noting charges are to be recovered from the acceptor.'],
      hints: ['Where is the bill in this party’s books just before the dishonour?', `${z} claims from ${x}, and ${x} claims from ${y}.`],
    };
    if (inZ) {
      return entryBody(rng, {
        ...base,
        working: [{ title: 'Entry', text: `Debit ${acc(x)} ${rupees(a + n)}; credit ${BR} ${rupees(a)} and ${CASH} ${rupees(n)}.` }],
        explanation: `${z} still holds the bill, so ${BR} is credited; ${z} claims the amount and the noting charges from ${x}, who endorsed it.`,
        answer: [L(acc(x), 'dr', a + n), L(BR, 'cr', a), L(CASH, 'cr', n)],
        narration: `Being the bill received from ${x} dishonoured and the noting charges paid.`,
        distractors: [acc(y), NOTING],
        errors: [
          err([L(acc(y), 'dr', a + n), L(BR, 'cr', a), L(CASH, 'cr', n)], `Debited the acceptor, ${y}.`, `${z} received the bill from ${x} and claims from ${x}, the endorser.`, true),
          err([L(acc(x), 'dr', a), L(BR, 'cr', a)], 'Left out the noting charges.', `${z} paid ${rupees(n)} in noting charges and recovers them from ${x}.`),
          err([L(acc(x), 'dr', a), L(NOTING, 'dr', n), L(BR, 'cr', a), L(CASH, 'cr', n)], 'Kept the noting charges as an expense.', 'Noting charges are passed on to the party liable, here the endorser.'),
        ],
      });
    }
    return entryBody(rng, {
      ...base,
      working: [{ title: 'Entry', text: `Debit ${acc(y)} and credit ${acc(z)} with ${rupees(a)} + ${rupees(n)} = ${rupees(a + n)}.` }],
      explanation: `${z} claims ${rupees(a + n)} from ${x}, so ${acc(z)} is credited; ${x} claims the same from ${y}, so ${acc(y)} is debited. ${BR} was closed on endorsement.`,
      answer: [L(acc(y), 'dr', a + n), L(acc(z), 'cr', a + n)],
      narration: `Being the bill endorsed to ${z} dishonoured, with noting charges.`,
      distractors: [BR, NOTING, CASH],
      errors: [
        err([L(acc(y), 'dr', a + n), L(BR, 'cr', a), L(acc(z), 'cr', n)], 'Credited Bills Receivable with the amount of the bill.', 'Bills Receivable was credited when the bill was endorsed; the endorsee now claims the whole amount.', true),
        err([L(acc(y), 'dr', a), L(acc(z), 'cr', a)], 'Left out the noting charges.', `${z} paid ${rupees(n)} for noting and claims it from ${x}, who recovers it from ${y}.`),
        err([L(acc(y), 'dr', a + n), L(acc(z), 'cr', a), L(CASH, 'cr', n)], 'Credited cash for noting charges the drawer did not pay.', `The endorsee paid the noting charges, so ${acc(z)} is credited with them.`),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    const n = detailAmount(q, 'Noting charges paid by the endorsee in cash');
    if (!w.drawer || !w.drawee || !w.endorsee) return null;
    if (w.books === w.endorsee) return [L(acc(w.drawer), 'dr', a + n), L(BR, 'cr', a), L(CASH, 'cr', n)];
    if (w.books === w.drawer) return [L(acc(w.drawee), 'dr', a + n), L(acc(w.endorsee), 'cr', a + n)];
    return null;
  },
});

export const entryDishonourDraweeTemplate = entryTemplate({
  id: 'A10.entry-dishonour-drawee',
  conceptId: 'c4',
  difficulty: 'medium',
  marks: 3,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = amountOf(rng);
    const n = notingOf(rng);
    return entryBody(rng, {
      prompt: rich(`${y} could not meet a bill drawn by ${x} on its due date. The bill was noted, and the noting charges were paid by the holder and charged to ${y}. Pass the entry in the books of ${y}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Noting charges', rupees(n)]], books: y }),
      ]),
      conventions: [WHOLE],
      hints: ['The bill payable is cancelled.', `${y} now owes ${x} directly, including the noting charges.`],
      working: [{ title: 'Entry', text: `Debit ${BP} ${rupees(a)} and ${NOTING} ${rupees(n)}; credit ${acc(x)} ${rupees(a + n)}.` }],
      explanation: `The bill payable ends, the noting charges are ${poss(y)} expense, and ${y} owes ${x} ${rupees(a + n)}.`,
      answer: [L(BP, 'dr', a), L(NOTING, 'dr', n), L(acc(x), 'cr', a + n)],
      narration: 'Being the bill dishonoured and the noting charges payable.',
      distractors: [BR, BANK],
      errors: [
        err([L(BP, 'dr', a), L(acc(x), 'cr', a)], 'Left out the noting charges.', `${y} must bear the ${rupees(n)} of noting charges and owes it to ${x}.`, true),
        err([L(acc(x), 'dr', a + n), L(BP, 'cr', a), L(NOTING, 'cr', n)], 'Reversed the entry.', 'The bill payable is cancelled (debit) and the drawer becomes a creditor again (credit).'),
        err([L(BP, 'dr', a + n), L(acc(x), 'cr', a + n)], 'Debited the noting charges to Bills Payable.', 'Bills Payable holds only the amount of the bill; noting charges are a separate expense.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    const n = detailAmount(q, 'Noting charges');
    return w.drawer && w.books === w.drawee ? [L(BP, 'dr', a), L(NOTING, 'dr', n), L(acc(w.drawer), 'cr', a + n)] : null;
  },
});

// ---------------------------------------------------------------- c5: renewal, the new bill

export const entryRenewalTemplate = entryTemplate({
  id: 'A10.entry-renewal-new-bill',
  version: 2,
  conceptId: 'c5',
  difficulty: 'medium',
  marks: 3,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = rng.step(18000, 300000, 6000);
    const cash = rng.step(6000, Math.floor(a / 12000) * 6000, 6000);
    const rate = rng.pick([6, 9, 10, 12, 15, 18]);
    const m = rng.int(1, 4);
    const renewed = a - cash;
    const int = (renewed * rate * m) / 1200;
    const fresh = renewed + int;
    const inY = rng.bool();
    const books = inY ? y : x;
    const answer = inY ? [L(acc(x), 'dr', fresh), L(BP, 'cr', fresh)] : [L(BR, 'dr', fresh), L(acc(y), 'cr', fresh)];
    const mk = (n: number) => (inY ? [L(acc(x), 'dr', n), L(BP, 'cr', n)] : [L(BR, 'dr', n), L(acc(y), 'cr', n)]);
    return entryBody(rng, {
      prompt: rich(`${y} cannot meet a bill drawn by ${x} on its due date. The old bill has been cancelled, the interest and the cash paid have been recorded, and ${y} now accepts a new bill for the balance plus interest. Pass the entry for the new bill in the books of ${books}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the old bill', rupees(a)], ['Cash paid by the acceptor', rupees(cash)], ['Rate of interest', perYear(rate)], ['Term of the new bill', months(m)]], books }),
      ]),
      conventions: [renewalInterest(rate), WHOLE],
      hints: ['The new bill = old bill − cash paid + interest on the rest.', inY ? 'For the acceptor the new bill is a bill payable.' : 'For the drawer the new bill is a bill receivable.'],
      working: [
        { title: 'Interest', text: `(${rupees(a)} − ${rupees(cash)}) × ${rate}% × ${m}/12 = ${rupees(int)}` },
        { title: 'New bill', text: `${rupees(renewed)} + ${rupees(int)} = ${rupees(fresh)}` },
      ],
      explanation: `The new bill is for ${rupees(fresh)}: the ${rupees(renewed)} still owed plus interest of ${rupees(int)}.`,
      answer,
      narration: 'Being a new bill accepted for the balance plus interest.',
      distractors: inY ? [BR, INTEREST] : [BP, INTEREST],
      errors: [
        err(mk(renewed), 'Left out the interest.', `The new bill includes interest of ${rupees(int)} for its ${m}-month term.`, true),
        err(mk(renewed + (a * rate * m) / 1200), 'Charged interest on the full amount of the old bill.', `Interest runs only on the ${rupees(renewed)} left after the cash payment.`),
        err(inY ? [L(BP, 'dr', fresh), L(acc(x), 'cr', fresh)] : [L(acc(y), 'dr', fresh), L(BR, 'cr', fresh)], 'Reversed the debit and the credit.', inY ? 'Accepting the new bill creates a bill payable, which is credited.' : 'Receiving the new bill creates a bill receivable, which is debited.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const fresh = (detailAmount(q, 'Amount of the old bill') - detailAmount(q, 'Cash paid by the acceptor')) * (1 + (detailAmount(q, 'Rate of interest') * detailAmount(q, 'Term of the new bill')) / 1200);
    if (!w.drawer || !w.drawee) return null;
    if (w.books === w.drawee) return [L(acc(w.drawer), 'dr', fresh), L(BP, 'cr', fresh)];
    if (w.books === w.drawer) return [L(BR, 'dr', fresh), L(acc(w.drawee), 'cr', fresh)];
    return null;
  },
});

// ---------------------------------------------------------------- c6: retirement

export const entryRetirementTemplate = entryTemplate({
  id: 'A10.entry-retirement',
  conceptId: 'c6',
  difficulty: 'medium',
  marks: 3,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = rng.step(12000, 300000, 6000);
    const rate = rng.pick([6, 9, 10, 12, 15, 18]);
    const early = rng.int(1, 3);
    const r = (a * rate * early) / 1200;
    const inY = rng.bool();
    const books = inY ? y : x;
    const ok = (reb: number) => (inY ? [L(BP, 'dr', a), L(BANK, 'cr', a - reb), L(REBATE, 'cr', reb)] : [L(BANK, 'dr', a - reb), L(REBATE, 'dr', reb), L(BR, 'cr', a)]);
    return entryBody(rng, {
      prompt: rich(`${y} retires a bill drawn by ${x} ${months(early)} before its due date, paying by cheque, and ${x} allows a rebate. Pass the entry in the books of ${books}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Paid before the due date by', months(early)], ['Rate of rebate', perYear(rate)]], books }),
      ]),
      conventions: [rebateMonths(rate), BY_CHEQUE, WHOLE],
      hints: ['Rebate = amount × rate × months early ÷ 12.', inY ? 'For the acceptor the rebate is a gain.' : 'For the drawer the rebate is a loss.'],
      working: [
        { title: 'Rebate', text: `${rupees(a)} × ${rate}% × ${early}/12 = ${rupees(r)}` },
        { title: 'Cheque', text: `${rupees(a)} − ${rupees(r)} = ${rupees(a - r)}` },
      ],
      explanation: inY
        ? `${poss(y)} bill payable of ${rupees(a)} is settled by a cheque for ${rupees(a - r)}; the rebate of ${rupees(r)} is credited as a gain.`
        : `${x} receives ${rupees(a - r)} for a bill of ${rupees(a)}; the rebate of ${rupees(r)} is debited as a loss.`,
      answer: ok(r),
      narration: 'Being the bill retired before its due date with a rebate.',
      distractors: inY ? [BR, DISC] : [BP, DISC],
      errors: [
        err(inY ? [L(BP, 'dr', a), L(BANK, 'cr', a)] : [L(BANK, 'dr', a), L(BR, 'cr', a)], 'Left out the rebate.', `The bill is paid early with a rebate of ${rupees(r)}, so only ${rupees(a - r)} changes hands.`, true),
        err(inY ? [L(BP, 'dr', a), L(REBATE, 'dr', r), L(BANK, 'cr', a + r)] : [L(BANK, 'dr', a + r), L(REBATE, 'cr', r), L(BR, 'cr', a)], 'Put the rebate on the wrong side.', inY ? 'The rebate reduces what the acceptor pays: a gain, credited.' : 'The rebate reduces what the drawer receives: a loss, debited.'),
        err(inY ? [L(acc(x), 'dr', a), L(BANK, 'cr', a - r), L(REBATE, 'cr', r)] : [L(BANK, 'dr', a - r), L(REBATE, 'dr', r), L(acc(y), 'cr', a)], inY ? `Debited ${acc(x)}.` : `Credited ${acc(y)}.`, 'That personal account was settled when the bill was accepted; it is the bill that is settled now.'),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const a = detailAmount(q, 'Amount of the bill');
    const r = (a * detailAmount(q, 'Rate of rebate') * detailAmount(q, 'Paid before the due date by')) / 1200;
    if (w.books === w.drawee) return [L(BP, 'dr', a), L(BANK, 'cr', a - r), L(REBATE, 'cr', r)];
    if (w.books === w.drawer) return [L(BANK, 'dr', a - r), L(REBATE, 'dr', r), L(BR, 'cr', a)];
    return null;
  },
});

// ---------------------------------------------------------------- c7: insolvency

export const entryInsolvencyTemplate = entryTemplate({
  id: 'A10.entry-insolvency',
  conceptId: 'c7',
  difficulty: 'complex',
  marks: 4,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = amountOf(rng);
    const n = rng.step(100, 500, 100);
    const p = rng.pick([20, 25, 40, 50, 60, 75]);
    const due = a + n;
    const got = (due * p) / 100;
    const lost = due - got;
    const inY = rng.bool();
    const books = inY ? y : x;
    const mk = (g: number, l: number, total: number) =>
      inY ? [L(acc(x), 'dr', total), L(CASH, 'cr', g), L(DEFICIENCY, 'cr', l)] : [L(CASH, 'dr', g), L(BAD, 'dr', l), L(acc(y), 'cr', total)];
    const aGot = (a * p) / 100;
    return entryBody(rng, {
      prompt: rich(`A bill drawn by ${x} on ${y} was dishonoured; the noting charges paid by ${x} were charged to ${y}. ${y} was later declared insolvent, and a first and final dividend was paid in cash from the estate. Pass the entry for the final settlement in the books of ${books}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(a)], ['Noting charges', rupees(n)], ['First and final dividend', `${p} paise in the rupee`]], books }),
      ]),
      conventions: [WHOLE, 'The dishonour and the noting charges have already been recorded in both sets of books.', inY ? 'The insolvent acceptor transfers the amount not paid to a Deficiency Account.' : 'The amount not received is written off as bad debts.'],
      hints: ['Amount due = bill + noting charges.', `The estate pays ${p} paise for every rupee due.`],
      working: [
        { title: 'Amount due', text: `${rupees(a)} + ${rupees(n)} = ${rupees(due)}` },
        { title: 'Dividend', text: `${rupees(due)} × ${p}/100 = ${rupees(got)}; not paid ${rupees(lost)}` },
      ],
      explanation: inY
        ? `${y} owed ${x} ${rupees(due)}; paying ${rupees(got)} closes the account, and the ${rupees(lost)} not paid goes to the Deficiency Account.`
        : `${x} receives ${rupees(got)} of the ${rupees(due)} due and writes off ${rupees(lost)} as bad debts.`,
      answer: mk(got, lost, due),
      narration: 'Being the first and final dividend on insolvency, and the balance written off.',
      distractors: inY ? [BP, BAD] : [BR, DEFICIENCY],
      errors: [
        err(mk(aGot, a - aGot, a), 'Left out the noting charges.', `${y} owed the noting charges too, so the amount due is ${rupees(due)}.`, true),
        err(mk(lost, got, due), 'Swapped the dividend and the amount not paid.', `${p} paise in the rupee is what is paid; the rest is not paid.`),
        err(inY ? [L(acc(x), 'dr', due), L(CASH, 'cr', due)] : [L(CASH, 'dr', due), L(acc(y), 'cr', due)], 'Recorded the whole amount as paid.', `Only ${p} paise in the rupee is paid on insolvency.`),
      ],
    });
  },
  expected(q) {
    const w = who(q);
    const due = detailAmount(q, 'Amount of the bill') + detailAmount(q, 'Noting charges');
    const got = (due * detailAmount(q, 'First and final dividend')) / 100;
    if (!w.drawer || !w.drawee) return null;
    if (w.books === w.drawee) return [L(acc(w.drawer), 'dr', due), L(CASH, 'cr', got), L(DEFICIENCY, 'cr', due - got)];
    if (w.books === w.drawer) return [L(CASH, 'dr', got), L(BAD, 'dr', due - got), L(acc(w.drawee), 'cr', due)];
    return null;
  },
});

// ---------------------------------------------------------------- c8: accommodation, remitting the acceptor's share

const RATIOS: [number, number][] = [
  [2, 1],
  [3, 2],
  [1, 2],
  [3, 1],
  [2, 3],
  [1, 3],
];

export const entryAccommodationTemplate = entryTemplate({
  id: 'A10.entry-accommodation-remit',
  version: 2,
  conceptId: 'c8',
  difficulty: 'complex',
  marks: 4,
  build(rng) {
    const [x, y] = parties(rng, 2) as [string, string];
    const [a, b] = rng.pick(RATIOS);
    const s = a + b;
    const j = rng.int(Math.ceil(24000 / (1200 * s)), Math.floor(300000 / (1200 * s)));
    const face = 1200 * s * j;
    const rate = rng.pick([9, 10, 12, 15, 18]);
    const m = rng.int(2, 4);
    const disc = (face * rate * m) / 1200;
    const yFace = (face * b) / s;
    const yDisc = (disc * b) / s;
    const yCash = yFace - yDisc;
    const errors: CommonError<EntryLine[]>[] = [
      err([L(acc(y), 'dr', yCash), L(BANK, 'cr', yCash)], 'Left out the acceptor’s share of the discount.', `${y} uses ${b}/${s} of the funds, so ${y} bears ${rupees(yDisc)} of the discount, which is charged to ${acc(y)}.`, true),
      err([L(acc(y), 'dr', yFace), L(BANK, 'cr', yFace)], 'Sent the acceptor a share of the full amount of the bill.', `The bank paid only the amount less discount; ${poss(y)} share of the cash is ${rupees(yCash)}.`),
      err([L(acc(y), 'dr', (face - disc) * (a / s) + (disc * a) / s), L(BANK, 'cr', ((face - disc) * a) / s), L(DISC, 'cr', (disc * a) / s)], 'Used the drawer’s share of the ratio.', `${poss(y)} share is ${b} ${b === 1 ? 'part' : 'parts'} out of ${s}.`),
    ];
    return entryBody(rng, {
      prompt: rich(`For mutual accommodation ${x} drew a bill on ${y}, payable ${m} months after date, which ${y} accepted. ${x} discounted it at once and now sends ${y} the acceptor’s share of the proceeds by cheque, charging ${y} with the acceptor’s share of the discount. Pass this entry in the books of ${x}.`, [
        facts({ drawer: x, drawee: y, rows: [['Amount of the bill', rupees(face)], ['Term', months(m)], ['Rate of discount', perYear(rate)], ['Proceeds shared (drawer : acceptor)', `${a}:${b}`]], books: x }),
      ]),
      conventions: [DISCOUNT_MONTHS, 'The discount is borne in the same ratio as the proceeds are shared.', 'The whole discount was debited to Discount on Bills Account when the bill was discounted.', WHOLE],
      hints: ['Find the discount and the acceptor’s share of it.', 'The acceptor’s account is debited with the acceptor’s share of the bill: cash sent plus discount charged.'],
      working: [
        { title: 'Discount', text: `${rupees(face)} × ${rate}% × ${m}/12 = ${rupees(disc)}; ${poss(y)} share ${b}/${s} = ${rupees(yDisc)}` },
        { title: 'Cash sent', text: `${rupees(yFace)} − ${rupees(yDisc)} = ${rupees(yCash)}` },
      ],
      explanation: `${acc(y)} is debited with ${poss(y)} share of the bill, ${rupees(yFace)}: ${rupees(yCash)} sent by cheque and ${rupees(yDisc)} of discount transferred from ${DISC}.`,
      answer: [L(acc(y), 'dr', yFace), L(BANK, 'cr', yCash), L(DISC, 'cr', yDisc)],
      narration: `Being ${poss(y)} share of the proceeds sent and ${poss(y)} share of the discount charged.`,
      distractors: [BR, BP],
      errors,
    });
  },
  expected(q) {
    const w = who(q);
    const face = detailAmount(q, 'Amount of the bill');
    const disc = (face * detailAmount(q, 'Rate of discount') * detailAmount(q, 'Term')) / 1200;
    const [a, b] = (detail(q, 'Proceeds shared (drawer : acceptor)') ?? '').split(':').map(Number) as [number, number];
    const share = b / (a + b);
    return w.drawee && w.books === w.drawer ? [L(acc(w.drawee), 'dr', face * share), L(BANK, 'cr', (face - disc) * share), L(DISC, 'cr', disc * share)] : null;
  },
});

export const entryTemplates: Template[] = [
  entryAcceptanceTemplate,
  entryDiscountTemplate,
  entryEndorseTemplate,
  entryCollectionTemplate,
  entryEndorseeTemplate,
  entryDishonourRetainedTemplate,
  entryDishonourDiscountedTemplate,
  entryDishonourEndorsedTemplate,
  entryDishonourDraweeTemplate,
  entryRenewalTemplate,
  entryRetirementTemplate,
  entryInsolvencyTemplate,
  entryAccommodationTemplate,
] as Template[];
