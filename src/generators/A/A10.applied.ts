/**
 * A10 applied templates: journal sets in the books of both the drawer and the drawee (renewal, c5;
 * retirement, c6) and the Bills Receivable Account for a month (c9). Each `verify` reads the printed facts
 * back and rebuilds every line or row by its own route.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BANK,
  BP,
  BR,
  CASH,
  INTEREST,
  PURCHASES,
  REBATE,
  SALES,
  TOPIC,
  WHOLE,
  acc,
  addDays,
  datesIn,
  monthsLaterB,
  ordinal,
  parseDate,
  weekdayB,
  addMonths,
  weekday,
  detail,
  detailAmount,
  details,
  entryBody,
  entryOk,
  err,
  fmt,
  line as L,
  meta,
  months,
  near,
  parties,
  randomDate,
  rebateMonths,
  renewalInterest,
  rupees,
  sumOf,
  type Body,
  poss,
} from './A10.shared';

const perYear = (rate: number) => `${rate}% a year`;

interface Part {
  text: string;
  conventions: string[];
  explanation: string;
  answer: EntryLine[];
  narration: string;
  distractors: string[];
  errors: CommonError<EntryLine[]>[];
  marks: number;
}

/** Turn parts into set items with ids `#1`, `#2`, ...; null when any part fails. */
function items(rng: Rng, id: string, version: number, seed: number, conceptId: string, difficulty: EntryQuestion['difficulty'], parts: Part[]): EntryQuestion[] | null {
  const out: EntryQuestion[] = [];
  for (const [i, p] of parts.entries()) {
    const body = entryBody(rng, { prompt: rich(p.text), conventions: p.conventions, hints: [], working: [], explanation: p.explanation, answer: p.answer, narration: p.narration, distractors: p.distractors, errors: p.errors });
    if (body === null) return null;
    out.push({ ...body, id: `gen:${id}:${version}:${seed}#${i + 1}`, templateId: id, topicId: TOPIC, conceptId, kind: 'entry', difficulty, marks: p.marks });
  }
  return out;
}

const setOk = (q: SetQuestion, want: EntryLine[][]) =>
  q.items.length === want.length &&
  q.items.every((item, i) => item.kind === 'entry' && entryOk(item, want[i] ?? [])) &&
  sumOf(q.items.map((x) => x.marks)) === q.marks;

// ---------------------------------------------------------------- c5: renewal in both sets of books

const RENEW_ID = 'A10.set-renewal-two-books';

export const setRenewalTemplate: Template<SetQuestion> = {
  ...meta(RENEW_ID, 'c5', 'set', 'complex', 10),
  generate(rng, ctx): Body<SetQuestion> | null {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = rng.step(18000, 300000, 6000);
    const cash = rng.step(6000, Math.floor(a / 12000) * 6000, 6000);
    const rate = rng.pick([6, 9, 10, 12, 15, 18]);
    const n = rng.int(2, 3);
    const m = rng.int(2, 4);
    const sold = randomDate(rng);
    const due = addDays(addMonths(sold, n), 3);
    if (weekday(due) === 0) return null;
    const renewed = a - cash;
    const int = (renewed * rate * m) / 1200;
    const fresh = renewed + int;
    const X = acc(x);
    const Y = acc(y);
    const rev = (ls: EntryLine[]) => ls.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
    const reversed = (ls: EntryLine[]) => err(rev(ls), 'Reversed the debit and the credit.', 'Ask which account gains and which gives: the receiver is debited, the giver credited.');
    const conv = [WHOLE];
    const xb = `In the books of ${x}`;
    const yb = `In the books of ${y}`;
    const want = {
      x1: [L(BR, 'dr', a), L(Y, 'cr', a)],
      x2: [L(Y, 'dr', a), L(BR, 'cr', a)],
      x3: [L(Y, 'dr', int), L(INTEREST, 'cr', int)],
      x4: [L(CASH, 'dr', cash), L(Y, 'cr', cash)],
      x5: [L(BR, 'dr', fresh), L(Y, 'cr', fresh)],
      y1: [L(X, 'dr', a), L(BP, 'cr', a)],
      y2: [L(BP, 'dr', a), L(X, 'cr', a)],
      y3: [L(INTEREST, 'dr', int), L(X, 'cr', int)],
      y4: [L(X, 'dr', cash), L(CASH, 'cr', cash)],
      y5: [L(X, 'dr', fresh), L(BP, 'cr', fresh)],
    };
    const fullInt = (a * rate * m) / 1200;
    const parts: Part[] = [
      { text: `(a) ${xb}: the bill accepted by ${y} is received.`, conventions: conv, explanation: `${x} now holds a bill receivable for ${rupees(a)}, and ${poss(y)} debt is settled by it.`, answer: want.x1, narration: `Being ${poss(y)} acceptance received.`, distractors: [SALES, BP], errors: [err([L(BR, 'dr', a), L(SALES, 'cr', a)], 'Credited Sales again.', 'The sale was recorded when the goods were sold; the bill settles the customer’s account.', true), reversed(want.x1)], marks: 1 },
      { text: `(b) ${xb}: the old bill is cancelled on ${fmt(due)} for renewal.`, conventions: conv, explanation: `Cancelling the bill puts the debt back on ${poss(y)} account.`, answer: want.x2, narration: 'Being the old bill cancelled for renewal.', distractors: [BANK], errors: [err([L(BANK, 'dr', a), L(BR, 'cr', a)], 'Treated the old bill as paid.', `${y} did not pay the bill; it is cancelled, so ${y} owes the amount again.`, true), reversed(want.x2)], marks: 1 },
      { text: `(c) ${xb}: interest due from ${y} on the renewal.`, conventions: [renewalInterest(rate), WHOLE], explanation: `Interest on ${rupees(renewed)} at ${rate}% for ${months(m)} is ${rupees(int)}, charged to ${y}.`, answer: want.x3, narration: 'Being interest due on renewal.', distractors: [BR], errors: [err([L(Y, 'dr', fullInt), L(INTEREST, 'cr', fullInt)], 'Charged interest on the full amount of the old bill.', `The cash paid reduces the amount renewed to ${rupees(renewed)}.`, true), reversed(want.x3)], marks: 1 },
      { text: `(d) ${xb}: cash received from ${y}.`, conventions: conv, explanation: `${y} pays ${rupees(cash)} in cash, reducing the debt.`, answer: want.x4, narration: `Being cash received from ${y}.`, distractors: [BR], errors: [err([L(CASH, 'dr', cash), L(BR, 'cr', cash)], 'Credited Bills Receivable.', 'The old bill has already been cancelled; the cash settles part of the debt on the personal account.', true), reversed(want.x4)], marks: 1 },
      { text: `(e) ${xb}: the new bill accepted by ${y} is received.`, conventions: [renewalInterest(rate), WHOLE], explanation: `The new bill is ${rupees(renewed)} + ${rupees(int)} = ${rupees(fresh)}.`, answer: want.x5, narration: 'Being a new bill received for the balance with interest.', distractors: [BP], errors: [err([L(BR, 'dr', renewed), L(Y, 'cr', renewed)], 'Left out the interest.', `The new bill includes ${rupees(int)} of interest.`, true), reversed(want.x5)], marks: 1 },
      { text: `(f) ${yb}: the bill drawn by ${x} is accepted.`, conventions: conv, explanation: `${y} owes ${x} on a bill payable now, not on open account.`, answer: want.y1, narration: `Being a bill accepted in favour of ${x}.`, distractors: [PURCHASES, BR], errors: [err([L(PURCHASES, 'dr', a), L(BP, 'cr', a)], 'Debited Purchases again.', 'The purchase was recorded when the goods came in; the bill settles the supplier’s account.', true), reversed(want.y1)], marks: 1 },
      { text: `(g) ${yb}: the old bill is cancelled on ${fmt(due)} for renewal.`, conventions: conv, explanation: `The bill payable is cancelled and ${y} again owes ${x} on account.`, answer: want.y2, narration: 'Being the old bill cancelled for renewal.', distractors: [BANK], errors: [err([L(BP, 'dr', a), L(BANK, 'cr', a)], 'Treated the old bill as paid.', 'Nothing was paid; the bill is cancelled and the debt returns to the personal account.', true), reversed(want.y2)], marks: 1 },
      { text: `(h) ${yb}: interest payable to ${x} on the renewal.`, conventions: [renewalInterest(rate), WHOLE], explanation: `Interest of ${rupees(int)} is an expense of ${y}, owed to ${x}.`, answer: want.y3, narration: 'Being interest payable on renewal.', distractors: [BP], errors: [err([L(INTEREST, 'dr', fullInt), L(X, 'cr', fullInt)], 'Charged interest on the full amount of the old bill.', `Interest runs only on the ${rupees(renewed)} renewed.`, true), reversed(want.y3)], marks: 1 },
      { text: `(i) ${yb}: cash paid to ${x}.`, conventions: conv, explanation: `Paying ${rupees(cash)} reduces what ${y} owes ${x}.`, answer: want.y4, narration: `Being cash paid to ${x}.`, distractors: [BP], errors: [err([L(BP, 'dr', cash), L(CASH, 'cr', cash)], 'Debited Bills Payable.', 'The old bill payable was cancelled; the cash reduces the debt on the personal account.', true), reversed(want.y4)], marks: 1 },
      { text: `(j) ${yb}: the new bill is accepted.`, conventions: [renewalInterest(rate), WHOLE], explanation: `The new bill payable is ${rupees(fresh)}, including interest.`, answer: want.y5, narration: 'Being a new bill accepted for the balance with interest.', distractors: [BR], errors: [err([L(X, 'dr', renewed), L(BP, 'cr', renewed)], 'Left out the interest.', `The new bill includes ${rupees(int)} of interest.`, true), reversed(want.y5)], marks: 1 },
    ];
    const built = items(rng, RENEW_ID, 1, ctx.seed, 'c5', 'complex', parts);
    if (built === null) return null;
    return {
      prompt: rich(
        `On ${fmt(sold)}, ${x} sold goods to ${y} on credit and drew a bill on ${y} for the amount, payable ${n} months after date, which ${y} accepted. When the bill fell due, ${y} could not meet it in full. ${y} paid part in cash, the old bill was cancelled, and ${y} accepted a new bill for the balance with interest. Journalise these transactions in the books of ${x} and of ${y}.`,
        [
          details([
            ['Drawer', x],
            ['Drawee (acceptor)', y],
            ['Amount of the old bill', rupees(a)],
            ['Due date of the old bill', fmt(due)],
            ['Cash paid by the acceptor', rupees(cash)],
            ['Rate of interest', perYear(rate)],
            ['Term of the new bill', months(m)],
          ]),
        ],
      ),
      conventions: [renewalInterest(rate), WHOLE, 'The sale of the goods has already been recorded in both sets of books.', 'The due date shown includes the three days of grace and is a business day.'],
      hints: ['Each entry in one set of books has a mirror entry in the other.', 'Interest is charged only on the amount renewed.', 'New bill = old bill − cash + interest.'],
      working: [
        { title: 'Amount renewed', text: `${rupees(a)} − ${rupees(cash)} = ${rupees(renewed)}` },
        { title: 'Interest', text: `${rupees(renewed)} × ${rate}% × ${m}/12 = ${rupees(int)}` },
        { title: 'New bill', text: `${rupees(renewed)} + ${rupees(int)} = ${rupees(fresh)}` },
      ],
      explanation: `Both parties cancel the old bill, record interest of ${rupees(int)} and the cash of ${rupees(cash)}, and record a new bill of ${rupees(fresh)}: a bill receivable for ${x}, a bill payable for ${y}.`,
      items: built,
    };
  },
  verify(q) {
    const x = detail(q, 'Drawer');
    const y = detail(q, 'Drawee (acceptor)');
    if (x === undefined || y === undefined) return false;
    const a = detailAmount(q, 'Amount of the old bill');
    const c = detailAmount(q, 'Cash paid by the acceptor');
    const int = ((a - c) * detailAmount(q, 'Rate of interest') * detailAmount(q, 'Term of the new bill')) / 1200;
    const f = a - c + int;
    const X = acc(x);
    const Y = acc(y);
    const sold = datesIn(q.prompt.text)[0];
    const n = Number(/payable (\d+) months after date/.exec(q.prompt.text)?.[1]);
    const due = parseDate(detail(q, 'Due date of the old bill'));
    if (sold === undefined || due === undefined || ordinal(due) !== ordinal(monthsLaterB(sold, n)) + 3 || weekdayB(due) === 0) return false;
    return (
      near(int, Math.round(int)) &&
      setOk(q, [
        [L(BR, 'dr', a), L(Y, 'cr', a)],
        [L(Y, 'dr', a), L(BR, 'cr', a)],
        [L(Y, 'dr', int), L(INTEREST, 'cr', int)],
        [L(CASH, 'dr', c), L(Y, 'cr', c)],
        [L(BR, 'dr', f), L(Y, 'cr', f)],
        [L(X, 'dr', a), L(BP, 'cr', a)],
        [L(BP, 'dr', a), L(X, 'cr', a)],
        [L(INTEREST, 'dr', int), L(X, 'cr', int)],
        [L(X, 'dr', c), L(CASH, 'cr', c)],
        [L(X, 'dr', f), L(BP, 'cr', f)],
      ])
    );
  },
};

// ---------------------------------------------------------------- c6: retirement in both sets of books

const RETIRE_ID = 'A10.set-retirement-two-books';

export const setRetirementTemplate: Template<SetQuestion> = {
  ...meta(RETIRE_ID, 'c6', 'set', 'medium', 8),
  generate(rng, ctx) {
    const [x, y] = parties(rng, 2) as [string, string];
    const a = rng.step(12000, 300000, 6000);
    const rate = rng.pick([6, 9, 10, 12, 15, 18]);
    const term = rng.int(3, 5);
    const early = rng.int(1, term - 1);
    const r = (a * rate * early) / 1200;
    const X = acc(x);
    const Y = acc(y);
    const conv = [rebateMonths(rate), 'All payments are made by cheque.', WHOLE];
    const parts: Part[] = [
      { text: `(a) In the books of ${x}: the bill accepted by ${y} is received.`, conventions: [WHOLE], explanation: `${x} holds a bill receivable of ${rupees(a)} in place of ${poss(y)} debt.`, answer: [L(BR, 'dr', a), L(Y, 'cr', a)], narration: `Being ${poss(y)} acceptance received.`, distractors: [BP, SALES], errors: [err([L(Y, 'dr', a), L(BR, 'cr', a)], 'Reversed the debit and the credit.', 'The bill received is an asset (debit); the customer’s debt is settled (credit).', true), err([L(BR, 'dr', a), L(SALES, 'cr', a)], 'Credited Sales again.', 'The sale was recorded already; the bill settles the customer’s account.')], marks: 2 },
      { text: `(b) In the books of ${x}: ${y} retires the bill ${months(early)} early.`, conventions: conv, explanation: `${x} receives ${rupees(a - r)} and bears a rebate of ${rupees(r)}.`, answer: [L(BANK, 'dr', a - r), L(REBATE, 'dr', r), L(BR, 'cr', a)], narration: 'Being the bill retired with a rebate.', distractors: [Y], errors: [err([L(BANK, 'dr', a), L(BR, 'cr', a)], 'Left out the rebate.', `Only ${rupees(a - r)} is received; the rebate of ${rupees(r)} is a loss to ${x}.`, true), err([L(BANK, 'dr', a + r), L(REBATE, 'cr', r), L(BR, 'cr', a)], 'Put the rebate on the wrong side.', 'For the drawer the rebate is a loss, so it is debited.')], marks: 2 },
      { text: `(c) In the books of ${y}: the bill drawn by ${x} is accepted.`, conventions: [WHOLE], explanation: `${y} now owes ${x} on a bill payable.`, answer: [L(X, 'dr', a), L(BP, 'cr', a)], narration: `Being a bill accepted in favour of ${x}.`, distractors: [BR, PURCHASES], errors: [err([L(BP, 'dr', a), L(X, 'cr', a)], 'Reversed the debit and the credit.', 'Accepting a bill creates a liability (credit Bills Payable) and settles the supplier’s account (debit).', true), err([L(X, 'dr', a), L(BR, 'cr', a)], 'Used Bills Receivable in the acceptor’s books.', 'A bill the business accepts is a bill payable.')], marks: 2 },
      { text: `(d) In the books of ${y}: the bill is retired ${months(early)} early.`, conventions: conv, explanation: `${y} pays ${rupees(a - r)} to settle a bill of ${rupees(a)} and gains a rebate of ${rupees(r)}.`, answer: [L(BP, 'dr', a), L(BANK, 'cr', a - r), L(REBATE, 'cr', r)], narration: 'Being the bill retired with a rebate.', distractors: [X], errors: [err([L(BP, 'dr', a), L(BANK, 'cr', a)], 'Left out the rebate.', `Only ${rupees(a - r)} is paid; the rebate of ${rupees(r)} is a gain to ${y}.`, true), err([L(BP, 'dr', a), L(REBATE, 'dr', r), L(BANK, 'cr', a + r)], 'Put the rebate on the wrong side.', 'For the acceptor the rebate is a gain, so it is credited.')], marks: 2 },
    ];
    const built = items(rng, RETIRE_ID, 1, ctx.seed, 'c6', 'medium', parts);
    if (built === null) return null;
    return {
      prompt: rich(
        `${x} sold goods to ${y} on credit and drew a bill on ${y} for the amount, payable ${term} months after date. ${y} accepted it, and later retired it before its due date by cheque; ${x} allowed a rebate. Journalise in the books of ${x} and of ${y}.`,
        [details([['Drawer', x], ['Drawee (acceptor)', y], ['Amount of the bill', rupees(a)], ['Term', `${term} months after date`], ['Paid before the due date by', months(early)], ['Rate of rebate', perYear(rate)]])],
      ),
      conventions: conv,
      hints: ['Rebate = amount × rate × months early ÷ 12.', 'The rebate is a loss to the drawer and a gain to the acceptor.'],
      working: [
        { title: 'Rebate', text: `${rupees(a)} × ${rate}% × ${early}/12 = ${rupees(r)}` },
        { title: 'Cheque', text: `${rupees(a)} − ${rupees(r)} = ${rupees(a - r)}` },
      ],
      explanation: `The bill of ${rupees(a)} is settled by a cheque for ${rupees(a - r)}; the rebate of ${rupees(r)} is debited by ${x} and credited by ${y}.`,
      items: built,
    };
  },
  verify(q) {
    const x = detail(q, 'Drawer');
    const y = detail(q, 'Drawee (acceptor)');
    if (x === undefined || y === undefined) return false;
    const a = detailAmount(q, 'Amount of the bill');
    const r = (a * detailAmount(q, 'Rate of rebate') * detailAmount(q, 'Paid before the due date by')) / 1200;
    return setOk(q, [
      [L(BR, 'dr', a), L(acc(y), 'cr', a)],
      [L(BANK, 'dr', a - r), L(REBATE, 'dr', r), L(BR, 'cr', a)],
      [L(acc(x), 'dr', a), L(BP, 'cr', a)],
      [L(BP, 'dr', a), L(BANK, 'cr', a - r), L(REBATE, 'cr', r)],
    ]);
  },
};

// ---------------------------------------------------------------- c9: Bills Receivable Account for a month

const LBL = {
  bd: 'To Balance b/d',
  debtors: 'To Sundry Debtors A/c',
  creditors: 'By Sundry Creditors A/c',
  bank: 'By Bank A/c',
  disc: 'By Discount on Bills A/c',
  dishonour: 'By Sundry Debtors A/c',
  cd: 'By Balance c/d',
  total: 'Total',
} as const;

const ALTERNATIVES: Record<string, string[]> = {
  [LBL.debtors]: ['To Sundry Debtors', 'To Debtors A/c'],
  [LBL.creditors]: ['By Sundry Creditors', 'By Creditors A/c'],
  [LBL.bank]: ['By Bank', 'By Bank Account'],
  [LBL.disc]: ['By Discount on Bills', 'By Discount A/c'],
  [LBL.dishonour]: ['By Sundry Debtors', 'By Debtors A/c'],
  [LBL.cd]: ['By Balance carried down'],
  [LBL.total]: ['Totals'],
};

const FACT = {
  opening: 'Bills in hand at the start of the month',
  received: 'Bills received from customers (Bills Receivable Book total)',
  endorsed: 'Bills endorsed to suppliers',
  discounted: 'Bills discounted with the bank (amount of the bills)',
  discount: 'Discount charged by the bank',
  met: 'Bills held by the firm and met at maturity (paid into the bank)',
  dishonoured: 'Bills held by the firm and dishonoured',
  decoy: 'A bill endorsed to a supplier earlier, dishonoured this month',
} as const;

const dr = (label: string, n: number): FormatRow => ({ label, cells: [n, null] });
const cr = (label: string, n: number): FormatRow => ({ label, cells: [null, n] });

function brRows(f: Record<keyof typeof FACT, number>): FormatRow[] {
  const close = f.opening + f.received - f.endorsed - f.discounted - f.met - f.dishonoured;
  return [
    { ...dr(LBL.bd, f.opening), given: true },
    dr(LBL.debtors, f.received),
    cr(LBL.creditors, f.endorsed),
    cr(LBL.bank, f.met + f.discounted - f.discount),
    cr(LBL.disc, f.discount),
    cr(LBL.dishonour, f.dishonoured),
    cr(LBL.cd, close),
    { label: LBL.total, cells: [f.opening + f.received, f.opening + f.received], subtotal: true },
    dr(LBL.bd, close),
  ];
}

export const formatBrAccountTemplate: Template<FormatQuestion> = {
  ...meta('A10.format-bills-receivable-account', 'c9', 'format', 'complex', 6),
  generate(rng): Body<FormatQuestion> | null {
    const [firm] = parties(rng, 1) as [string];
    const step = 1000;
    const opening = rng.step(40000, 200000, step);
    const received = rng.step(80000, 400000, step);
    const pool = opening + received;
    const endorsed = rng.step(10000, Math.floor((pool * 0.15) / step) * step, step);
    const discounted = rng.step(12000, Math.floor((pool * 0.25) / 6000) * 6000, 6000);
    const discount = (discounted * rng.pick([9, 10, 12, 15, 18]) * rng.int(1, 3)) / 1200;
    const met = rng.step(10000, Math.floor((pool * 0.2) / step) * step, step);
    const dishonoured = rng.step(5000, Math.floor((pool * 0.08) / step) * step, step);
    const decoy = rng.step(5000, 40000, step);
    const f = { opening, received, endorsed, discounted, discount, met, dishonoured, decoy };
    const rows = brRows(f);
    const close = rows[6]?.cells[1] ?? 0;
    if (!(close > 0) || !Number.isInteger(discount) || decoy === dishonoured) return null;
    const month = randomDate(rng);
    const monthName = fmt(month).replace(/^\d+ /, '');
    return {
      prompt: rich(`From the summary below, prepare the Bills Receivable Account of ${firm} for ${monthName}.`, [
        details((Object.keys(FACT) as (keyof typeof FACT)[]).map((k) => [FACT[k], rupees(f[k])])),
      ]),
      conventions: [
        WHOLE,
        'Show the month’s totals, one row for each account, and all amounts paid into the bank as a single row.',
        'Bills that are endorsed or discounted leave the Bills Receivable Account when they are endorsed or discounted.',
      ],
      hints: [
        'Debit the opening bills and the bills received; credit every way a bill leaves the firm’s hands.',
        'A discounted bill leaves at its full amount: the bank part and the discount part.',
        'Does a bill that left the firm before this month pass through this account again when it is dishonoured?',
      ],
      working: [
        { title: 'Bank', text: `${rupees(met)} + (${rupees(discounted)} − ${rupees(discount)}) = ${rupees(met + discounted - discount)}` },
        { title: 'Balance c/d', text: `${rupees(opening + received)} − ${rupees(endorsed)} − ${rupees(discounted)} − ${rupees(met)} − ${rupees(dishonoured)} = ${rupees(close)}` },
        { title: 'Ignored', text: `The dishonoured bill of ${rupees(decoy)} had left the account when it was endorsed, so its dishonour is recorded between the customer and the supplier.` },
      ],
      explanation: `The account is debited with ${rupees(opening + received)} and credited with bills endorsed, discounted (bank and discount), met and dishonoured, leaving ${rupees(close)} of bills in hand.`,
      title: 'Bills Receivable Account',
      columns: ['Dr ₹', 'Cr ₹'],
      labels: rng.shuffle([LBL.bd, LBL.debtors, LBL.creditors, LBL.bank, LBL.disc, LBL.dishonour, LBL.cd, LBL.total, 'To Bank A/c', 'By Bills Payable A/c', 'To Discount on Bills A/c']),
      answer: rows,
      alternatives: ALTERNATIVES,
      errors: [
        err(LBL.dishonour, 'Included the dishonoured bill that had been endorsed earlier.', 'That bill left the Bills Receivable Account when it was endorsed; its dishonour is recorded by debiting the customer and crediting the supplier.', true),
        err(LBL.bank, 'Credited the bank with the full amount of the discounted bills.', 'The bank paid the amount less discount; the discount is credited in its own row.'),
        err(LBL.cd, 'Carried down the balance without taking off every bill that left.', 'Every bill endorsed, discounted, met or dishonoured is credited before the balance is found.'),
      ],
    };
  },
  verify(q) {
    const f = Object.fromEntries((Object.keys(FACT) as (keyof typeof FACT)[]).map((k) => [k, detailAmount(q, FACT[k])])) as Record<keyof typeof FACT, number>;
    const want = brRows(f);
    const sides = q.answer.filter((r) => !r.subtotal && r.label !== LBL.bd || r.given === true);
    const drSum = sumOf(sides.map((r) => r.cells[0] ?? 0));
    const crSum = sumOf(sides.map((r) => r.cells[1] ?? 0));
    return (
      Object.values(f).every((v) => Number.isFinite(v)) &&
      q.answer.length === want.length &&
      q.answer.every((r, i) => {
        const w = want[i];
        return w !== undefined && r.label === w.label && r.given === w.given && r.subtotal === w.subtotal && r.cells.every((c, j) => (c === null ? w.cells[j] === null : near(c, w.cells[j] ?? NaN)));
      }) &&
      near(drSum, crSum) &&
      (want[6]?.cells[1] ?? 0) > 0 &&
      q.answer.every((r) => r.given === true || q.labels.includes(r.label))
    );
  },
};

export const appliedTemplates: Template[] = [setRenewalTemplate, setRetirementTemplate, formatBrAccountTemplate] as Template[];
