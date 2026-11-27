/**
 * A20 journal-entry templates and journal sets: the instalments of an issue, calls in arrears and in
 * advance, the pro-rata transfer of application money, forfeiture with and without premium, re-issue,
 * the transfer to capital reserve and shares issued to a vendor. Each `verify` rebuilds the expected
 * lines from the figures printed in the prompt.
 */
import type { CommonError, EntryLine, EntryQuestion, SetQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { paidCapital, readUnpaid, unpaidCell, type Unpaid } from './A20.numeric';
import {
  AC,
  ALL_SUBSCRIBED,
  BY_BANK,
  CALLS_MADE,
  CIA,
  EXCESS_TO_ALLOTMENT,
  FORFEIT_CREDIT,
  NO_CIA,
  PREMIUM_ON_ALLOTMENT,
  WHOLE,
  allotCapital,
  callAccount,
  callName,
  entryBody,
  entryOk,
  err,
  factOf,
  factText,
  factsTable,
  grouped,
  issuePrice,
  issueWords,
  line,
  meta,
  pickCompany,
  pickHolders,
  pickTerms,
  pickVendor,
  readAmount,
  readTerms,
  rupees,
  rupeesIn,
  shares,
  sumOf,
  termsTable,
  type EntryBody,
  type Terms,
} from './A20.shared';

const dr = (account: string, amount: number) => line(account, 'dr', amount);
const cr = (account: string, amount: number) => line(account, 'cr', amount);
const numberAfter = (text: string, re: RegExp) => readAmount(re.exec(text)?.[1]);
const issueSize = (rng: Rng, t: Terms) => (t.face === 10 ? rng.step(20000, 300000, 5000) : rng.step(5000, 60000, 1000));
const holding = (rng: Rng, t: Terms, max = 30) => (t.face === 10 ? 100 : 50) * rng.int(1, max);
const tableAt = (q: { prompt: { tables?: EntryQuestion['prompt']['tables'] } }, i: number) => q.prompt.tables?.[i];

/** Lines that cancel unpaid instalments on forfeiture: one credit per unpaid allotment or call account. */
function unpaidCredits(t: Terms, u: Unpaid, k: number): EntryLine[] {
  return [...(u.allot ? [cr(AC.allot, k * t.allot)] : []), ...t.calls.flatMap((c, i) => (u.calls[i] ? [cr(callAccount(i, t.calls.length), k * c)] : []))];
}

/** The forfeiture entry under the current treatment: share capital at called-up value, any unpaid premium reversed. */
export function forfeitLines(t: Terms, u: Unpaid, k: number): EntryLine[] {
  return [
    dr(AC.capital, k * t.face),
    ...(u.allot && t.premium > 0 ? [dr(AC.premium, k * t.premium)] : []),
    ...unpaidCredits(t, u, k),
    cr(AC.forfeit, k * paidCapital(t, u)),
  ];
}

const UNPAID_LABEL = 'Instalments not paid';

// ---------------------------------------------------------------- c3: instalments

export const entryAllotmentDueTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-allotment-due', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng, { premium: 'some' });
    const n = issueSize(rng, t);
    const p = t.premium;
    const due = n * t.allot;
    const cap = n * allotCapital(t);
    return entryBody(rng, {
      prompt: rich(
        rng.pick([
          `${company} issued ${grouped(n)} ${issueWords(t)} on the terms below and allotted all of them. Pass the journal entry for the allotment money becoming due.`,
          `All ${grouped(n)} ${issueWords(t)} offered by ${company} were applied for and allotted. Journalise the amount due on allotment.`,
        ]),
        [termsTable(t)],
      ),
      conventions: [ALL_SUBSCRIBED, PREMIUM_ON_ALLOTMENT, WHOLE],
      hints: ['Debit the allotment account with everything due on allotment.', 'Split the credit between share capital and the premium.'],
      working: [
        { title: 'Due on allotment', text: `${grouped(n)} × ${rupees(t.allot)} = ${rupees(due)}` },
        { title: 'Towards share capital', text: `${grouped(n)} × ${rupees(allotCapital(t))} = ${rupees(cap)}` },
        { title: 'Premium', text: `${grouped(n)} × ${rupees(p)} = ${rupees(n * p)}` },
      ],
      explanation: `The allotment account is debited with the ${rupees(due)} now owed. ${rupees(cap)} of it is share capital and ${rupees(n * p)} is premium, which goes to the Securities Premium Account.`,
      answer: [dr(AC.allot, due), cr(AC.capital, cap), cr(AC.premium, n * p)],
      narration: `Being allotment money due on ${shares(n)}, including the premium.`,
      distractors: [AC.bank, AC.app, AC.genRes],
      errors: [
        err([dr(AC.allot, due), cr(AC.capital, due)], 'Credited the whole amount to share capital.', 'Share capital is credited only with face value; the premium belongs in the Securities Premium Account.', true),
        err([dr(AC.bank, due), cr(AC.allot, due)], 'Recorded the receipt instead of the amount falling due.', 'The question asks for the allotment money becoming due; the receipt is a separate entry.'),
        err([dr(AC.allot, due), cr(AC.capital, n * p), cr(AC.premium, cap)], 'Swapped the capital and premium amounts.', `Each share carries ${rupees(allotCapital(t))} of capital and ${rupees(p)} of premium on allotment.`),
        err([dr(AC.allot, due), cr(AC.capital, cap), cr(AC.genRes, n * p)], 'Credited the premium to General Reserve.', 'Premium on an issue of shares is credited to the Securities Premium Account.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /issued ([\d,]+) equity|All ([\d,]+) equity/) || numberAfter(text, /All ([\d,]+) equity/);
    if (t === null || !(t.premium > 0)) return false;
    return entryOk(q, [dr(AC.allot, n * t.allot), cr(AC.capital, n * (t.allot - t.premium)), cr(AC.premium, n * t.premium)]);
  },
};

export const entryApplicationReceivedTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-application-received', 'c3', 'entry', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng);
    const n = issueSize(rng, t);
    const m = n + (t.face === 10 ? 5000 : 1000) * rng.int(1, 20);
    const amount = m * t.app;
    return entryBody(rng, {
      prompt: rich(
        `${company} offered ${grouped(n)} ${issueWords(t)} on the terms below. Applications were received for ${grouped(m)} shares with the application money. Pass the journal entry for the money received.`,
        [termsTable(t)],
      ),
      conventions: [BY_BANK, 'Allotment has not yet been made.', WHOLE],
      hints: ['Record all the application money that came in, not just the money on the shares offered.', 'Until allotment, the money sits in the application account.'],
      working: [{ title: 'Application money received', text: `${grouped(m)} × ${rupees(t.app)} = ${rupees(amount)}` }],
      explanation: `The bank received ${rupees(amount)} on applications for ${grouped(m)} shares. It is credited to the Equity Share Application Account until allotment decides how much becomes share capital and how much is refunded or adjusted.`,
      answer: [dr(AC.bank, amount), cr(AC.app, amount)],
      narration: `Being application money received on ${shares(m)}.`,
      distractors: [AC.capital, AC.allot, AC.premium],
      errors: [
        err([dr(AC.bank, n * t.app), cr(AC.app, n * t.app)], 'Recorded money only on the shares offered.', `Money came in on ${grouped(m)} shares; all of it is recorded on receipt and sorted out at allotment.`, true),
        err([dr(AC.bank, amount), cr(AC.capital, amount)], 'Credited share capital straight away.', 'Application money becomes share capital only when shares are allotted.'),
        err([dr(AC.app, amount), cr(AC.bank, amount)], 'Reversed the debit and the credit.', 'Cash came in, so the bank is debited.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const m = numberAfter(q.prompt.text, /received for ([\d,]+) shares/);
    return t !== null && entryOk(q, [dr(AC.bank, m * t.app), cr(AC.app, m * t.app)]);
  },
};

// ---------------------------------------------------------------- c4: calls in arrears and in advance

export const entryCallArrearsTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-call-arrears', 'c4', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng);
    const ci = rng.int(0, t.calls.length - 1);
    const c = t.calls[ci] ?? 0;
    const n = issueSize(rng, t);
    const k = holding(rng, t);
    const acc = callAccount(ci, t.calls.length);
    const name = callName(ci, t.calls.length);
    return entryBody(rng, {
      prompt: rich(
        `${company} has ${grouped(n)} ${issueWords(t)} in issue, on the terms below. The ${name} was made, and every shareholder paid it except ${a}, who holds ${shares(k)}. Pass the journal entry for the receipt of the ${name} money.`,
        [termsTable(t)],
      ),
      conventions: [CIA, BY_BANK, WHOLE],
      hints: [`Close the whole ${name} account.`, 'The part not received goes to the Calls-in-Arrears Account.'],
      working: [
        { title: 'Call money due', text: `${grouped(n)} × ${rupees(c)} = ${rupees(n * c)}` },
        { title: 'Not received', text: `${grouped(k)} × ${rupees(c)} = ${rupees(k * c)}` },
        { title: 'Received', text: `${rupees(n * c)} - ${rupees(k * c)} = ${rupees((n - k) * c)}` },
      ],
      explanation: `The bank is debited with the ${rupees((n - k) * c)} received and Calls in Arrears with the ${rupees(k * c)} ${a} owes; the ${acc} is credited with the full ${rupees(n * c)}, which closes it.`,
      answer: [dr(AC.bank, (n - k) * c), dr(AC.arrears, k * c), cr(acc, n * c)],
      narration: `Being the ${name} money received, except on ${shares(k)}.`,
      distractors: [AC.advance, AC.capital, AC.forfeit],
      errors: [
        err([dr(AC.bank, (n - k) * c), cr(acc, (n - k) * c)], 'Credited the call account with the cash received only.', 'With a Calls-in-Arrears Account kept, the call account is closed in full and the unpaid part is debited to Calls in Arrears.', true),
        err([dr(AC.bank, n * c), cr(acc, n * c)], 'Recorded the call as received in full.', `${a} did not pay, so ${rupees(k * c)} was never received.`),
        err([dr(AC.bank, (n - k) * c), dr(AC.advance, k * c), cr(acc, n * c)], 'Debited Calls in Advance with the unpaid amount.', 'Calls in Advance holds money received early; money not yet received goes to Calls in Arrears.'),
        err([dr(AC.bank, (n - k) * c), dr(AC.capital, k * c), cr(acc, n * c)], 'Debited share capital with the unpaid amount.', 'Share capital is reduced only if the shares are forfeited; an unpaid call is a debt owed to the company.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /has ([\d,]+) equity/);
    const k = numberAfter(text, /holds ([\d,]+) shares/);
    const name = /The (first and final call|first call|final call) was made/.exec(text)?.[1];
    if (t === null || name === undefined) return false;
    const ci = t.calls.findIndex((_, i) => callName(i, t.calls.length) === name);
    const c = t.calls[ci];
    if (c === undefined) return false;
    return entryOk(q, [dr(AC.bank, n * c - k * c), dr(AC.arrears, k * c), cr(callAccount(ci, t.calls.length), n * c)]);
  },
};

export const entryCallsInAdvanceTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-calls-in-advance', 'c4', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [, b] = pickHolders(rng);
    const t = pickTerms(rng);
    const n = issueSize(rng, t);
    const k = holding(rng, t);
    const c = t.calls[0] ?? 0;
    const name = callName(0, t.calls.length);
    const due = n * t.allot;
    return entryBody(rng, {
      prompt: rich(
        `${company} allotted ${grouped(n)} ${issueWords(t)} on the terms below. The allotment money was received in full. Along with it, ${b}, who holds ${shares(k)}, paid the ${name} money in advance; the call has not yet been made. Pass one journal entry for the money received.`,
        [termsTable(t)],
      ),
      conventions: [ALL_SUBSCRIBED, ...(t.premium > 0 ? [PREMIUM_ON_ALLOTMENT] : []), BY_BANK, 'The allotment money due has already been recorded.', WHOLE],
      hints: ['The allotment account is credited with what was due on allotment.', 'Money for a call not yet made cannot go to that call account.'],
      working: [
        { title: 'Allotment money', text: `${grouped(n)} × ${rupees(t.allot)} = ${rupees(due)}` },
        { title: 'Received in advance', text: `${grouped(k)} × ${rupees(c)} = ${rupees(k * c)}` },
        { title: 'Total received', text: `${rupees(due)} + ${rupees(k * c)} = ${rupees(due + k * c)}` },
      ],
      explanation: `The bank receives ${rupees(due + k * c)}. ${rupees(due)} settles the allotment account, and ${rupees(k * c)} is credited to Calls in Advance, a liability, until the ${name} is made.`,
      answer: [dr(AC.bank, due + k * c), cr(AC.allot, due), cr(AC.advance, k * c)],
      narration: `Being allotment money received, with the ${name} received in advance on ${shares(k)}.`,
      distractors: [callAccount(0, t.calls.length), AC.capital, AC.arrears],
      errors: [
        err([dr(AC.bank, due + k * c), cr(AC.allot, due), cr(callAccount(0, t.calls.length), k * c)], `Credited the advance to the ${callAccount(0, t.calls.length)}.`, 'The call has not been made, so nothing is yet due on that account; early money waits in Calls in Advance.', true),
        err([dr(AC.bank, due + k * c), cr(AC.allot, due), cr(AC.capital, k * c)], 'Credited the advance to share capital.', 'Calls in advance become share capital only when the call is made.'),
        err([dr(AC.bank, due), cr(AC.allot, due)], 'Left out the money received in advance.', `${b} paid ${rupees(k * c)} extra, and that cash must be recorded.`),
        err([dr(AC.bank, due + k * c), cr(AC.allot, due + k * c)], 'Credited all the cash to the allotment account.', 'The extra money is not allotment money; it leaves a credit that belongs in Calls in Advance.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /allotted ([\d,]+) equity/);
    const k = numberAfter(text, /holds ([\d,]+) shares/);
    if (t === null) return false;
    const c = t.calls[0] ?? NaN;
    return entryOk(q, [dr(AC.bank, n * t.allot + k * c), cr(AC.allot, n * t.allot), cr(AC.advance, k * c)]);
  },
};

// ---------------------------------------------------------------- c5: pro-rata transfer of application money

const RATIOS: [number, number][] = [[3, 2], [4, 3], [5, 4], [5, 3], [2, 1], [3, 1], [5, 2], [6, 5]];

export const entryProrataTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-prorata-adjustment', 'c5', 'entry', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng);
    const [num, den] = rng.pick(RATIOS);
    const unit = t.face === 10 ? 1000 : 200;
    const w = rng.int(10, 60) * unit;
    const n = den * w;
    const rest = num * w;
    const rejected = unit * rng.int(1, Math.floor(n / unit / 5));
    const m = rest + rejected;
    const excess = (rest - n) * t.app;
    const allotDue = n * t.allot;
    const adjusted = Math.min(excess, allotDue);
    const refund = rejected * t.app + (excess - adjusted);
    return entryBody(rng, {
      prompt: rich(
        `${company} offered ${grouped(n)} ${issueWords(t)} on the terms below and received applications for ${grouped(m)} shares. Applications for ${grouped(rejected)} shares were rejected; the other applicants were allotted shares pro rata. Pass one journal entry to transfer the application money on allotment and record the refund.`,
        [termsTable(t)],
      ),
      conventions: [EXCESS_TO_ALLOTMENT, BY_BANK, WHOLE],
      hints: ['Close the application account with everything received.', 'Share capital gets the application money on the shares allotted.', 'Excess from pro-rata applicants goes to the allotment account first; the rest is refunded.'],
      working: [
        { title: 'Received', text: `${grouped(m)} × ${rupees(t.app)} = ${rupees(m * t.app)}` },
        { title: 'To share capital', text: `${grouped(n)} × ${rupees(t.app)} = ${rupees(n * t.app)}` },
        { title: 'Adjusted towards allotment', text: `Excess ${rupees(excess)}, allotment due ${rupees(allotDue)}: adjust ${rupees(adjusted)}` },
        { title: 'Refunded', text: `${grouped(rejected)} × ${rupees(t.app)} + ${rupees(excess - adjusted)} = ${rupees(refund)}` },
      ],
      explanation: `All ${rupees(m * t.app)} leaves the application account: ${rupees(n * t.app)} becomes share capital, ${rupees(adjusted)} is kept towards allotment, and ${rupees(refund)} is refunded.`,
      answer: [dr(AC.app, m * t.app), cr(AC.capital, n * t.app), cr(AC.allot, adjusted), cr(AC.bank, refund)],
      narration: 'Being application money transferred to share capital on allotment, the excess adjusted towards allotment and the balance refunded.',
      distractors: [AC.advance, AC.premium],
      errors: [
        err([dr(AC.app, m * t.app), cr(AC.capital, n * t.app), cr(AC.bank, (m - n) * t.app)], 'Refunded all the excess application money.', 'Excess from applicants who were allotted shares is first used towards the allotment money they owe.', true),
        err([dr(AC.app, m * t.app), cr(AC.capital, m * t.app)], 'Credited all the application money to share capital.', `Only the money on the ${grouped(n)} shares allotted becomes share capital.`),
        err(
          [dr(AC.app, m * t.app), cr(AC.capital, n * t.app), cr(AC.allot, Math.min((m - n) * t.app, allotDue)), cr(AC.bank, (m - n) * t.app - Math.min((m - n) * t.app, allotDue))],
          'Adjusted the rejected applicants’ money towards allotment as well.',
          'Rejected applicants were allotted nothing, so their money is refunded in full.',
        ),
        err([dr(AC.app, m * t.app), cr(AC.capital, n * t.app), cr(AC.allot, (m - n) * t.app)], 'Kept all the excess, including the rejected applications, towards allotment.', 'Rejected applications are refunded, and nothing beyond the allotment money due can be adjusted against it.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /offered ([\d,]+) equity/);
    const m = numberAfter(text, /applications for ([\d,]+) shares/);
    const rejected = numberAfter(text, /Applications for ([\d,]+) shares were rejected/);
    if (t === null) return false;
    const keep = (m - rejected - n) * t.app;
    const adj = keep > n * t.allot ? n * t.allot : keep;
    return entryOk(q, [dr(AC.app, m * t.app), cr(AC.capital, n * t.app), cr(AC.allot, adj), cr(AC.bank, rejected * t.app + keep - adj)]);
  },
};

// ---------------------------------------------------------------- c6: forfeiture

function readForfeit(q: { prompt: { tables?: EntryQuestion['prompt']['tables'] } }): { t: Terms; k: number; u: Unpaid } | null {
  const t = readTerms(tableAt(q, 0));
  const f = tableAt(q, 1);
  if (t === null) return null;
  const u = readUnpaid(factText(f, UNPAID_LABEL), t);
  const k = factOf(f, 'Shares held by');
  return u === null || !(k > 0) ? null : { t, k, u };
}

const forfeitTable = (holder: string, k: number, t: Terms, u: Unpaid) => factsTable([[`Shares held by ${holder}`, grouped(k)], [UNPAID_LABEL, unpaidCell(t, u)]]);

function stopAt(t: Terms, from: 'allotment' | number): Unpaid {
  return from === 'allotment' ? { allot: true, calls: t.calls.map(() => true) } : { allot: false, calls: t.calls.map((_, i) => i >= from) };
}

export const entryForfeitParTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-forfeit-par', 'c6', 'entry', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const u = stopAt(t, rng.bool(0.4) ? 'allotment' : rng.int(0, t.calls.length - 1));
    const k = holding(rng, t, 40);
    const paid = k * paidCapital(t, u);
    const answer = forfeitLines(t, u, k);
    const credits = unpaidCredits(t, u, k);
    return entryBody(rng, {
      prompt: rich(
        `${company} issued ${issueWords(t)} on the terms below. ${a} did not pay the instalments listed. After all the calls had been made, the board forfeited ${a}’s shares. Pass the journal entry for the forfeiture.`,
        [termsTable(t), forfeitTable(a, k, t, u)],
      ),
      conventions: [CALLS_MADE, NO_CIA, FORFEIT_CREDIT, WHOLE],
      hints: ['Debit share capital with the amount called up on the forfeited shares.', 'Credit each unpaid instalment account to cancel it.', 'The amount received is credited to the Share Forfeiture Account.'],
      working: [
        { title: 'Share capital cancelled', text: `${grouped(k)} × ${rupees(t.face)} = ${rupees(k * t.face)}` },
        { title: 'Unpaid instalments cancelled', text: credits.map((l) => `${l.account} ${rupees(l.amount)}`).join('; ') },
        { title: 'Forfeited (received)', text: `${grouped(k)} × ${rupees(paidCapital(t, u))} = ${rupees(paid)}` },
      ],
      explanation: `Forfeiture cancels the shares: share capital is debited with the ${rupees(k * t.face)} called up, the unpaid instalments are credited to close them, and the ${rupees(paid)} already received is credited to the Share Forfeiture Account.`,
      answer,
      narration: `Being ${shares(k)} forfeited for non-payment of the instalments due.`,
      distractors: [AC.bank, AC.capRes, AC.arrears],
      errors: [
        err([dr(AC.capital, paid), cr(AC.forfeit, paid)], 'Debited share capital with the amount received only.', 'The whole called-up value of the forfeited shares leaves share capital, and the unpaid instalments must be cancelled too.', true),
        err([dr(AC.capital, k * t.face), ...credits, cr(AC.bank, paid)], 'Refunded the money received.', 'A forfeited shareholder loses the money paid; the company keeps it in the Share Forfeiture Account.'),
        err([dr(AC.capital, k * t.face), cr(AC.forfeit, k * t.face)], 'Credited the whole called-up value to Share Forfeiture.', 'The unpaid instalments were never received, so they are cancelled through their own accounts.'),
        err([dr(AC.capital, k * t.face), ...credits, cr(AC.capRes, paid)], 'Credited the amount received straight to Capital Reserve.', 'The forfeited amount waits in the Share Forfeiture Account until the shares are re-issued.'),
      ],
    });
  },
  verify(q) {
    const r = readForfeit(q);
    return r !== null && r.t.premium === 0 && entryOk(q, forfeitLines(r.t, r.u, r.k));
  },
};

export const entryForfeitPremiumTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-forfeit-premium', 'c6', 'entry', 'complex', 3, 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'some' });
    const allotUnpaid = rng.bool();
    const u = stopAt(t, allotUnpaid ? 'allotment' : rng.int(0, t.calls.length - 1));
    const k = holding(rng, t, 40);
    const p = t.premium;
    const paid = k * paidCapital(t, u);
    const answer = forfeitLines(t, u, k);
    const credits = unpaidCredits(t, u, k);
    return entryBody(rng, {
      prompt: rich(
        `${company} issued ${issueWords(t)} on the terms below. ${a} did not pay the instalments listed. After all the calls had been made, the board forfeited ${a}’s shares. Pass the journal entry for the forfeiture.`,
        [termsTable(t), forfeitTable(a, k, t, u)],
      ),
      conventions: [CALLS_MADE, PREMIUM_ON_ALLOTMENT, NO_CIA, FORFEIT_CREDIT, WHOLE],
      hints: allotUnpaid
        ? ['The premium was due but never received.', 'Cancel the unpaid premium by debiting the Securities Premium Account.']
        : ['The premium was received with the allotment money.', 'Premium received is not touched on forfeiture.'],
      working: [
        { title: 'Share capital cancelled', text: `${grouped(k)} × ${rupees(t.face)} = ${rupees(k * t.face)}` },
        { title: 'Securities premium', text: allotUnpaid ? `Unpaid premium reversed: ${grouped(k)} × ${rupees(p)} = ${rupees(k * p)}` : 'Premium was received, so the Securities Premium Account is not debited.' },
        { title: 'Unpaid instalments cancelled', text: credits.map((l) => `${l.account} ${rupees(l.amount)}`).join('; ') },
        { title: 'Forfeited (received towards capital)', text: `${grouped(k)} × ${rupees(paidCapital(t, u))} = ${rupees(paid)}` },
      ],
      explanation: allotUnpaid
        ? `The premium on these shares was never received, so it is reversed by debiting the Securities Premium Account with ${rupees(k * p)}, along with share capital of ${rupees(k * t.face)}. The unpaid allotment and calls are cancelled, and the application money of ${rupees(paid)} is forfeited.`
        : `The premium came in with the allotment money and stays in the Securities Premium Account. Share capital of ${rupees(k * t.face)} is debited, the unpaid calls are cancelled, and the ${rupees(paid)} received towards capital is forfeited.`,
      answer,
      narration: `Being ${shares(k)} forfeited for non-payment of the instalments due.`,
      distractors: [AC.bank, AC.premium, AC.capRes, AC.genRes],
      errors: allotUnpaid
        ? [
            err([dr(AC.capital, k * (t.face + p)), ...credits, cr(AC.forfeit, paid)], 'Debited share capital with the premium as well.', 'Share capital only ever held face value; the unpaid premium is reversed from the Securities Premium Account.', true),
            err(
              [dr(AC.capital, k * t.face), ...credits.map((l) => (l.account === AC.allot ? cr(AC.allot, l.amount - k * p) : l)), cr(AC.forfeit, paid)],
              'Cancelled only the capital part of the unpaid allotment money.',
              'The whole allotment money, premium included, is unpaid, so the allotment account is credited in full and the premium is reversed from the Securities Premium Account.',
            ),
            err([dr(AC.capital, k * t.face), dr(AC.genRes, k * p), ...credits, cr(AC.forfeit, paid)], 'Debited General Reserve with the unpaid premium.', 'The premium was credited to the Securities Premium Account when due, so that is the account reversed.'),
          ]
        : [
            err([dr(AC.capital, k * t.face), dr(AC.premium, k * p), ...credits, cr(AC.forfeit, paid + k * p)], 'Reversed the premium already received.', 'Premium received stays in the Securities Premium Account; forfeiture does not touch it.', true),
            err([dr(AC.capital, k * t.face), ...credits, cr(AC.bank, paid)], 'Refunded the money received.', 'A forfeited shareholder loses the money paid; the company keeps it in the Share Forfeiture Account.'),
            err([dr(AC.capital, k * (t.face + p)), ...credits, cr(AC.forfeit, paid + k * p)], 'Debited share capital with the premium and forfeited it.', 'Share capital holds face value only, and premium received is not forfeited.'),
          ],
    });
  },
  verify(q) {
    const r = readForfeit(q);
    return r !== null && r.t.premium > 0 && entryOk(q, forfeitLines(r.t, r.u, r.k));
  },
};

// ---------------------------------------------------------------- c7: re-issue and capital reserve

const PART: [number, number][] = [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [2, 5]];

/** k forfeited, f forfeited per share, j re-issued at `price`; the discount never exceeds f. */
function reissueFacts(rng: Rng, t: Terms, allowPremium: boolean) {
  const [pn, pd] = rng.pick(PART);
  const k = pd * (t.face === 10 ? 100 : 20) * rng.int(1, 12);
  const j = (k / pd) * pn;
  const f = t.app + allotCapital(t) + sumOf(t.calls.slice(0, rng.int(0, t.calls.length - 1)));
  const step = t.face === 10 ? 1 : 5;
  const atPremium = allowPremium && rng.bool(0.3);
  const d = atPremium ? -step * rng.int(1, 3) : step * rng.int(1, Math.floor(f / step));
  return { k, j, f, price: t.face - d, d };
}

const reissueTable = (k: number, f: number, j: number, price: number) =>
  factsTable([
    ['Shares forfeited earlier', grouped(k)],
    ['Amount forfeited per share', rupees(f)],
    ['Shares re-issued', grouped(j)],
    ['Re-issue price per share, as fully paid', rupees(price)],
  ]);

function readReissue(q: { prompt: EntryQuestion['prompt'] }) {
  const f = tableAt(q, 0);
  const face = rupeesIn(q.prompt.text)[0] ?? NaN;
  return { face, k: factOf(f, 'Shares forfeited'), f: factOf(f, 'Amount forfeited'), j: factOf(f, 'Shares re-issued'), price: factOf(f, 'Re-issue price') };
}

export const entryReissueTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-reissue', 'c7', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const { k, j, f, price, d } = reissueFacts(rng, t, true);
    const face = t.face;
    const discount = d > 0;
    const answer = discount
      ? [dr(AC.bank, j * price), dr(AC.forfeit, j * d), cr(AC.capital, j * face)]
      : [dr(AC.bank, j * price), cr(AC.capital, j * face), cr(AC.premium, j * (price - face))];
    return entryBody(rng, {
      prompt: rich(
        `${company} had forfeited some of its equity shares of ${rupees(face)} each, as shown below. It now re-issues part of them as fully paid. Pass the journal entry for the re-issue.`,
        [reissueTable(k, f, j, price)],
      ),
      conventions: [BY_BANK, 'Any discount on re-issue is debited to the Share Forfeiture Account.', WHOLE],
      hints: ['Share capital is credited with the full face value of the re-issued shares.', discount ? 'The shortfall in cash is met from the Share Forfeiture Account.' : 'Anything received above face value is premium.'],
      working: [
        { title: 'Cash received', text: `${grouped(j)} × ${rupees(price)} = ${rupees(j * price)}` },
        { title: 'Share capital credited', text: `${grouped(j)} × ${rupees(face)} = ${rupees(j * face)}` },
        discount
          ? { title: 'Discount from Share Forfeiture', text: `${grouped(j)} × ${rupees(d)} = ${rupees(j * d)}, within the ${rupees(f)} forfeited per share` }
          : { title: 'Premium on re-issue', text: `${grouped(j)} × ${rupees(-d)} = ${rupees(j * -d)}` },
      ],
      explanation: discount
        ? `The re-issued shares are fully paid, so share capital is credited with ${rupees(j * face)}. The bank receives ${rupees(j * price)} and the discount of ${rupees(j * d)} is debited to the Share Forfeiture Account, which holds the money forfeited on these shares.`
        : `The shares are re-issued above face value: share capital gets ${rupees(j * face)} and the extra ${rupees(j * -d)} is credited to the Securities Premium Account.`,
      answer,
      narration: `Being ${shares(j)} of the forfeited shares re-issued as fully paid at ${rupees(price)} each.`,
      distractors: [AC.capRes, discount ? AC.premium : AC.forfeit],
      errors: discount
        ? [
            err([dr(AC.bank, j * price), cr(AC.capital, j * price)], 'Credited share capital with the cash received only.', 'The shares are re-issued as fully paid, so share capital is credited with their full face value.', true),
            err([dr(AC.bank, j * price), dr(AC.capRes, j * d), cr(AC.capital, j * face)], 'Debited Capital Reserve with the discount.', 'The discount is met from the Share Forfeiture Account, which holds the money forfeited on these shares.'),
            err([dr(AC.bank, j * face), cr(AC.capital, j * face)], 'Recorded the cash at face value.', `The company received only ${rupees(price)} a share.`),
          ]
        : [
            err([dr(AC.bank, j * price), cr(AC.capital, j * price)], 'Credited the whole price to share capital.', 'Share capital takes face value; anything above it is premium.', true),
            err([dr(AC.bank, j * price), cr(AC.capital, j * face), cr(AC.forfeit, j * (price - face))], 'Credited the excess to Share Forfeiture.', 'Money received above face value on a re-issue is premium on shares.'),
            err([dr(AC.bank, j * price), cr(AC.capital, j * face), cr(AC.capRes, j * (price - face))], 'Credited the excess to Capital Reserve.', 'Money received above face value on a re-issue is credited to the Securities Premium Account.'),
          ],
    });
  },
  verify(q) {
    const r = readReissue(q);
    if (![r.face, r.f, r.j, r.price].every((x) => x > 0) || r.face - r.price > r.f || r.j > r.k) return false;
    const want =
      r.price < r.face
        ? [dr(AC.bank, r.j * r.price), dr(AC.forfeit, r.j * (r.face - r.price)), cr(AC.capital, r.j * r.face)]
        : [dr(AC.bank, r.j * r.price), cr(AC.capital, r.j * r.face), cr(AC.premium, r.j * (r.price - r.face))];
    return entryOk(q, want);
  },
};

export const entryCapitalReserveTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-capital-reserve-transfer', 'c7', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const { k, j, f, price, d } = reissueFacts(rng, t, false);
    if (d >= f) return null;
    const gain = j * (f - d);
    return entryBody(rng, {
      prompt: rich(
        `${company} had forfeited some of its equity shares of ${rupees(t.face)} each and has re-issued part of them as fully paid, as shown below. The re-issue has been recorded. Pass the journal entry to transfer the capital profit on the re-issued shares.`,
        [reissueTable(k, f, j, price)],
      ),
      conventions: ['The discount on re-issue was debited to the Share Forfeiture Account.', 'The gain on re-issued shares is transferred to Capital Reserve.', WHOLE],
      hints: ['Take only the shares that have been re-issued.', 'From the amount forfeited on them, take off the discount already allowed.'],
      working: [
        { title: 'Forfeited on the re-issued shares', text: `${grouped(j)} × ${rupees(f)} = ${rupees(j * f)}` },
        { title: 'Discount allowed', text: `${grouped(j)} × (${rupees(t.face)} - ${rupees(price)}) = ${rupees(j * d)}` },
        { title: 'Capital profit', text: `${rupees(j * f)} - ${rupees(j * d)} = ${rupees(gain)}` },
      ],
      explanation: `The re-issued shares brought ${rupees(j * f)} into the Share Forfeiture Account, and ${rupees(j * d)} of it met the discount. The remaining ${rupees(gain)} is a capital profit, transferred to Capital Reserve; the amount on the ${grouped(k - j)} shares not re-issued stays in the Share Forfeiture Account.`,
      answer: [dr(AC.forfeit, gain), cr(AC.capRes, gain)],
      narration: 'Being the profit on re-issue of forfeited shares transferred to Capital Reserve.',
      distractors: [AC.premium, AC.genRes, AC.pl],
      errors: [
        err([dr(AC.forfeit, k * f - j * d), cr(AC.capRes, k * f - j * d)], 'Transferred the whole balance of the Share Forfeiture Account.', 'Only the gain on shares already re-issued is capital profit; the rest waits for those shares to be re-issued.', true),
        err([dr(AC.forfeit, j * f), cr(AC.capRes, j * f)], 'Ignored the discount already allowed.', 'The discount on re-issue was met from the forfeited amount, so only the remainder is transferred.'),
        err([dr(AC.forfeit, gain), cr(AC.premium, gain)], 'Credited Securities Premium.', 'Profit on re-issue of forfeited shares is a capital profit credited to Capital Reserve.'),
        err([dr(AC.forfeit, gain), cr(AC.pl, gain)], 'Credited Profit and Loss.', 'It is a capital profit, not a trading profit, so it goes to Capital Reserve.'),
      ],
    });
  },
  verify(q) {
    const r = readReissue(q);
    const d = r.face - r.price;
    if (!(d >= 0 && d < r.f && r.j < r.k)) return false;
    const gain = r.j * (r.f - d);
    return entryOk(q, [dr(AC.forfeit, gain), cr(AC.capRes, gain)]);
  },
};

// ---------------------------------------------------------------- c8: shares issued to a vendor

const ASSET_AC = ['Plant and Machinery A/c', 'Land and Buildings A/c', 'Furniture and Fittings A/c'] as const;

export const entryVendorSharesTemplate: Template<EntryQuestion> = {
  ...meta('A20.entry-vendor-shares', 'c8', 'entry', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const vendor = pickVendor(rng);
    const asset = rng.pick(ASSET_AC);
    const t = pickTerms(rng, { premium: 'some' });
    const price = issuePrice(t);
    const n = 100 * rng.int(t.face === 10 ? 50 : 10, t.face === 10 ? 1500 : 300);
    const total = n * price;
    const vendorAc = `${vendor} A/c`;
    return entryBody(rng, {
      prompt: rich(
        `${company} bought assets from ${vendor} for ${rupees(total)}, and the purchase has been recorded by debiting ${asset} and crediting ${vendorAc}. The company settles the whole amount by issuing ${issueWords(t)}, credited as fully paid. Pass the journal entry for the issue of shares.`,
      ),
      conventions: ['The shares are credited as fully paid.', WHOLE],
      hints: ['Find how many shares settle the price at the issue price.', 'The vendor’s account is closed; credit capital and premium separately.'],
      working: [
        { title: 'Shares issued', text: `${rupees(total)} ÷ ${rupees(price)} = ${grouped(n)}` },
        { title: 'Share capital', text: `${grouped(n)} × ${rupees(t.face)} = ${rupees(n * t.face)}` },
        { title: 'Premium', text: `${grouped(n)} × ${rupees(t.premium)} = ${rupees(n * t.premium)}` },
      ],
      explanation: `${shares(n)} at ${rupees(price)} settle the ${rupees(total)} owed, so ${vendorAc} is debited. Share capital is credited with face value, ${rupees(n * t.face)}, and the premium of ${rupees(n * t.premium)} goes to the Securities Premium Account.`,
      answer: [dr(vendorAc, total), cr(AC.capital, n * t.face), cr(AC.premium, n * t.premium)],
      narration: `Being ${shares(n)} issued to ${vendor} as fully paid in settlement of the purchase price.`,
      distractors: [AC.bank, asset, AC.capRes],
      errors: [
        err([dr(vendorAc, total), cr(AC.capital, total)], 'Credited the whole amount to share capital.', 'Share capital is credited with face value only; the premium goes to the Securities Premium Account.', true),
        err([dr(asset, total), cr(AC.capital, n * t.face), cr(AC.premium, n * t.premium)], `Debited ${asset} again.`, 'The asset was recorded when it was bought; this entry settles what is owed to the vendor.'),
        err([dr(AC.bank, total), cr(AC.capital, n * t.face), cr(AC.premium, n * t.premium)], 'Debited Bank.', 'No cash is received: the shares are issued for a consideration other than cash.'),
        err([dr(vendorAc, total), cr(AC.capital, n * t.face), cr(AC.capRes, n * t.premium)], 'Credited the premium to Capital Reserve.', 'Premium on an issue of shares is credited to the Securities Premium Account.'),
      ],
    });
  },
  verify(q) {
    const [total, face, premium] = rupeesIn(q.prompt.text);
    const vendorAc = /crediting (.+? A\/c)\./.exec(q.prompt.text)?.[1];
    if (total === undefined || face === undefined || premium === undefined || vendorAc === undefined) return false;
    const n = total / (face + premium);
    return Number.isInteger(n) && entryOk(q, [dr(vendorAc, total), cr(AC.capital, n * face), cr(AC.premium, n * premium)]);
  },
};

// ---------------------------------------------------------------- sets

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

/** Build the entry items of a set; null when any part cannot be built. */
function buildParts(rng: Rng, setId: string, version: number, seed: number, conceptId: string, difficulty: EntryQuestion['difficulty'], parts: Part[]): EntryQuestion[] | null {
  const out: EntryQuestion[] = [];
  for (const [i, p] of parts.entries()) {
    const body: EntryBody | null = entryBody(rng, { ...p, prompt: rich(p.text), hints: [], working: [] });
    if (body === null) return null;
    out.push({
      id: `gen:${setId}:${version}:${seed}#${i + 1}`,
      templateId: setId,
      topicId: 'A20',
      conceptId,
      kind: 'entry',
      difficulty,
      marks: p.marks,
      ...body,
    });
  }
  return out;
}

const SET_PREMIUM_ID = 'A20.set-issue-at-premium';

export const setIssueAtPremiumTemplate: Template<SetQuestion> = {
  ...meta(SET_PREMIUM_ID, 'c3', 'set', 'medium', 12),
  generate(rng, ctx) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'some', calls: 1 });
    const n = issueSize(rng, t);
    const k = holding(rng, t);
    const c = t.calls[0] ?? 0;
    const p = t.premium;
    const call = AC.firstFinal;
    const items = buildParts(rng, SET_PREMIUM_ID, 1, ctx.seed, 'c3', 'medium', [
      {
        text: '(a) Journalise the receipt of the application money.',
        conventions: [BY_BANK],
        explanation: `${grouped(n)} × ${rupees(t.app)} = ${rupees(n * t.app)} is received and held in the application account until allotment.`,
        answer: [dr(AC.bank, n * t.app), cr(AC.app, n * t.app)],
        narration: 'Being application money received.',
        distractors: [AC.capital],
        errors: [err([dr(AC.bank, n * t.app), cr(AC.capital, n * t.app)], 'Credited share capital on receipt.', 'Application money becomes share capital only on allotment.', true)],
        marks: 2,
      },
      {
        text: '(b) Journalise the transfer of the application money on allotment.',
        conventions: [WHOLE],
        explanation: `On allotment the ${rupees(n * t.app)} becomes share capital.`,
        answer: [dr(AC.app, n * t.app), cr(AC.capital, n * t.app)],
        narration: 'Being application money transferred to share capital.',
        distractors: [AC.premium, AC.allot],
        errors: [err([dr(AC.app, n * t.app), cr(AC.premium, n * t.app)], 'Credited Securities Premium.', 'The premium is payable on allotment here; application money is all share capital.', true)],
        marks: 2,
      },
      {
        text: '(c) Journalise the allotment money becoming due.',
        conventions: [PREMIUM_ON_ALLOTMENT],
        explanation: `${grouped(n)} × ${rupees(t.allot)} = ${rupees(n * t.allot)} falls due: ${rupees(n * allotCapital(t))} share capital and ${rupees(n * p)} premium.`,
        answer: [dr(AC.allot, n * t.allot), cr(AC.capital, n * allotCapital(t)), cr(AC.premium, n * p)],
        narration: 'Being allotment money due, including the premium.',
        distractors: [AC.genRes],
        errors: [err([dr(AC.allot, n * t.allot), cr(AC.capital, n * t.allot)], 'Credited the whole amount to share capital.', 'The premium goes to the Securities Premium Account.', true)],
        marks: 2,
      },
      {
        text: '(d) Journalise the receipt of the allotment money, all of which was paid.',
        conventions: [BY_BANK],
        explanation: `The bank receives ${rupees(n * t.allot)}, which closes the allotment account.`,
        answer: [dr(AC.bank, n * t.allot), cr(AC.allot, n * t.allot)],
        narration: 'Being allotment money received.',
        distractors: [AC.capital],
        errors: [err([dr(AC.bank, n * allotCapital(t)), cr(AC.allot, n * allotCapital(t))], 'Left out the premium received.', 'The premium was paid with the allotment money.', true)],
        marks: 2,
      },
      {
        text: '(e) Journalise the first and final call becoming due.',
        conventions: [WHOLE],
        explanation: `${grouped(n)} × ${rupees(c)} = ${rupees(n * c)} is now due and is share capital.`,
        answer: [dr(call, n * c), cr(AC.capital, n * c)],
        narration: 'Being the first and final call money due.',
        distractors: [AC.bank],
        errors: [err([dr(AC.bank, n * c), cr(call, n * c)], 'Recorded the receipt instead of the call falling due.', 'The call is first recorded as due; the receipt follows.', true)],
        marks: 2,
      },
      {
        text: `(f) Journalise the receipt of the call money. ${a}, holding ${shares(k)}, did not pay.`,
        conventions: [CIA, BY_BANK],
        explanation: `${rupees((n - k) * c)} is received; ${a}’s ${rupees(k * c)} is debited to Calls in Arrears, and the call account is closed.`,
        answer: [dr(AC.bank, (n - k) * c), dr(AC.arrears, k * c), cr(call, n * c)],
        narration: `Being call money received, except on ${shares(k)}.`,
        distractors: [AC.advance],
        errors: [err([dr(AC.bank, (n - k) * c), cr(call, (n - k) * c)], 'Credited the call account with the cash only.', 'A Calls-in-Arrears Account is kept, so the call account is closed in full.', true)],
        marks: 2,
      },
    ]);
    if (items === null) return null;
    return {
      prompt: rich(`${company} issued ${grouped(n)} ${issueWords(t)} on the terms below. The issue was fully subscribed and all the shares were allotted. Journalise each part below.`, [termsTable(t)]),
      conventions: [ALL_SUBSCRIBED, PREMIUM_ON_ALLOTMENT, CIA, BY_BANK, WHOLE],
      hints: ['Each instalment needs two entries: one when it falls due (or is received with the application) and one when the cash comes in.', 'Only the allotment entry carries the premium.', 'Unpaid call money goes to Calls in Arrears.'],
      working: [
        { title: 'Application', text: `${grouped(n)} × ${rupees(t.app)} = ${rupees(n * t.app)}` },
        { title: 'Allotment', text: `${grouped(n)} × ${rupees(t.allot)} = ${rupees(n * t.allot)}, of which premium ${rupees(n * p)}` },
        { title: 'Call', text: `${grouped(n)} × ${rupees(c)} = ${rupees(n * c)}; unpaid ${grouped(k)} × ${rupees(c)} = ${rupees(k * c)}` },
      ],
      explanation: `Share capital ends at ${rupees(n * t.face)} called up, with ${rupees(k * c)} in arrears; the Securities Premium Account holds ${rupees(n * p)}.`,
      items,
    };
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const n = numberAfter(q.prompt.text, /issued ([\d,]+) equity/);
    const k = numberAfter(q.items[5]?.prompt.text ?? '', /holding ([\d,]+) shares/);
    if (t === null || t.calls.length !== 1 || !(t.premium > 0)) return false;
    const c = t.calls[0] as number;
    const cap = t.allot - t.premium;
    const want = [
      [dr(AC.bank, n * t.app), cr(AC.app, n * t.app)],
      [dr(AC.app, n * t.app), cr(AC.capital, n * t.app)],
      [dr(AC.allot, n * t.allot), cr(AC.capital, n * cap), cr(AC.premium, n * t.premium)],
      [dr(AC.bank, n * t.allot), cr(AC.allot, n * t.allot)],
      [dr(AC.firstFinal, n * c), cr(AC.capital, n * c)],
      [dr(AC.bank, (n - k) * c), dr(AC.arrears, k * c), cr(AC.firstFinal, n * c)],
    ];
    return q.items.length === 6 && q.items.every((it, i) => it.kind === 'entry' && entryOk(it, want[i] ?? [])) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

const SET_FORFEIT_ID = 'A20.set-forfeit-reissue';

export const setForfeitReissueTemplate: Template<SetQuestion> = {
  ...meta(SET_FORFEIT_ID, 'c7', 'set', 'complex', 11),
  generate(rng, ctx) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { calls: 1 });
    const n = issueSize(rng, t);
    const [pn, pd] = rng.pick(PART);
    const k = pd * (t.face === 10 ? 100 : 20) * rng.int(1, 10);
    const j = (k / pd) * pn;
    const c = t.calls[0] ?? 0;
    const p = t.premium;
    const step = t.face === 10 ? 1 : 5;
    const d = step * rng.int(1, Math.floor((t.app - 1) / step));
    if (d >= t.app) return null;
    const price = t.face - d;
    const u: Unpaid = { allot: true, calls: [true] };
    const call = AC.firstFinal;
    const gain = j * (t.app - d);
    const items = buildParts(rng, SET_FORFEIT_ID, 1, ctx.seed, 'c7', 'complex', [
      {
        text: '(a) Journalise the receipt of the allotment money.',
        conventions: [NO_CIA, BY_BANK],
        explanation: `Everyone except ${a} paid: ${grouped(n - k)} × ${rupees(t.allot)} = ${rupees((n - k) * t.allot)}.`,
        answer: [dr(AC.bank, (n - k) * t.allot), cr(AC.allot, (n - k) * t.allot)],
        narration: `Being allotment money received, except on ${shares(k)}.`,
        distractors: [AC.arrears],
        errors: [err([dr(AC.bank, n * t.allot), cr(AC.allot, n * t.allot)], 'Recorded the allotment money as received in full.', `${a} did not pay on ${shares(k)}.`, true)],
        marks: 2,
      },
      {
        text: '(b) Journalise the receipt of the first and final call money.',
        conventions: [NO_CIA, BY_BANK],
        explanation: `${grouped(n - k)} × ${rupees(c)} = ${rupees((n - k) * c)} is received.`,
        answer: [dr(AC.bank, (n - k) * c), cr(call, (n - k) * c)],
        narration: `Being call money received, except on ${shares(k)}.`,
        distractors: [AC.advance],
        errors: [err([dr(AC.bank, n * c), cr(call, n * c)], 'Recorded the call as received in full.', `${a} did not pay the call either.`, true)],
        marks: 2,
      },
      {
        text: `(c) Journalise the forfeiture of ${a}’s shares.`,
        conventions: [NO_CIA, FORFEIT_CREDIT],
        explanation:
          p > 0
            ? `Share capital ${rupees(k * t.face)} and the unpaid premium ${rupees(k * p)} are debited, the unpaid allotment and call are credited, and the application money of ${rupees(k * t.app)} is forfeited.`
            : `Share capital ${rupees(k * t.face)} is debited, the unpaid allotment and call are credited, and the application money of ${rupees(k * t.app)} is forfeited.`,
        answer: forfeitLines(t, u, k),
        narration: `Being ${shares(k)} forfeited for non-payment of allotment and call money.`,
        distractors: [AC.capRes],
        errors: [
          p > 0
            ? err([dr(AC.capital, k * (t.face + p)), cr(AC.allot, k * t.allot), cr(call, k * c), cr(AC.forfeit, k * t.app)], 'Debited share capital with the premium as well.', 'The unpaid premium is reversed from the Securities Premium Account.', true)
            : err([dr(AC.capital, k * t.app), cr(AC.forfeit, k * t.app)], 'Debited share capital with the amount received only.', 'The whole called-up value is cancelled, along with the unpaid instalments.', true),
        ],
        marks: 3,
      },
      {
        text: `(d) Journalise the re-issue of ${grouped(j)} of the forfeited shares at ${rupees(price)} each as fully paid.`,
        conventions: [BY_BANK],
        explanation: `The bank receives ${rupees(j * price)}, share capital is credited with ${rupees(j * t.face)}, and the discount of ${rupees(j * d)} is debited to the Share Forfeiture Account.`,
        answer: [dr(AC.bank, j * price), dr(AC.forfeit, j * d), cr(AC.capital, j * t.face)],
        narration: `Being ${shares(j)} re-issued as fully paid at ${rupees(price)} each.`,
        distractors: [AC.capRes],
        errors: [err([dr(AC.bank, j * price), cr(AC.capital, j * price)], 'Credited share capital with the cash only.', 'Fully paid shares carry their full face value in share capital.', true)],
        marks: 2,
      },
      {
        text: '(e) Journalise the transfer of the capital profit on the re-issued shares.',
        conventions: ['The gain on re-issued shares is transferred to Capital Reserve.'],
        explanation: `${grouped(j)} × (${rupees(t.app)} - ${rupees(d)}) = ${rupees(gain)} goes to Capital Reserve.`,
        answer: [dr(AC.forfeit, gain), cr(AC.capRes, gain)],
        narration: 'Being the profit on re-issue transferred to Capital Reserve.',
        distractors: [AC.premium],
        errors: [err([dr(AC.forfeit, k * t.app - j * d), cr(AC.capRes, k * t.app - j * d)], 'Transferred the whole Share Forfeiture balance.', 'Only the gain on the re-issued shares is transferred.', true)],
        marks: 2,
      },
    ]);
    if (items === null) return null;
    return {
      prompt: rich(
        `${company} issued ${grouped(n)} ${issueWords(t)} on the terms below, and the issue was fully subscribed and allotted. ${a}, who held ${shares(k)}, paid the application money but neither the allotment money nor the first and final call. After the call, ${a}’s shares were forfeited. Journalise each part below.`,
        [termsTable(t)],
      ),
      conventions: [ALL_SUBSCRIBED, ...(p > 0 ? [PREMIUM_ON_ALLOTMENT] : []), NO_CIA, FORFEIT_CREDIT, BY_BANK, WHOLE],
      hints: ['Take the parts in order: receipts, forfeiture, re-issue, then the transfer.', `${a} paid only the application money, so that is what is forfeited.`, 'The discount on re-issue cannot exceed the amount forfeited per share.'],
      working: [
        { title: 'Forfeited per share', text: `${rupees(t.app)} (application money only)` },
        { title: 'Discount on re-issue', text: `${rupees(t.face)} - ${rupees(price)} = ${rupees(d)} a share` },
        { title: 'Capital reserve', text: `${grouped(j)} × (${rupees(t.app)} - ${rupees(d)}) = ${rupees(gain)}` },
      ],
      explanation: `${a} loses the ${rupees(k * t.app)} paid. On the ${grouped(j)} shares re-issued, ${rupees(j * d)} of it meets the discount and ${rupees(gain)} becomes capital reserve; ${rupees((k - j) * t.app)} stays in the Share Forfeiture Account for the ${grouped(k - j)} shares not yet re-issued.`,
      items,
    };
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /issued ([\d,]+) equity/);
    const k = numberAfter(text, /held ([\d,]+) shares/);
    const dText = q.items[3]?.prompt.text ?? '';
    const j = numberAfter(dText, /re-issue of ([\d,]+) of the forfeited shares/);
    const price = rupeesIn(dText)[0];
    if (t === null || t.calls.length !== 1 || price === undefined) return false;
    const c = t.calls[0] as number;
    const d = t.face - price;
    if (!(d > 0 && d < t.app && j <= k)) return false;
    const want = [
      [dr(AC.bank, (n - k) * t.allot), cr(AC.allot, (n - k) * t.allot)],
      [dr(AC.bank, (n - k) * c), cr(AC.firstFinal, (n - k) * c)],
      [dr(AC.capital, k * t.face), ...(t.premium > 0 ? [dr(AC.premium, k * t.premium)] : []), cr(AC.allot, k * t.allot), cr(AC.firstFinal, k * c), cr(AC.forfeit, k * t.app)],
      [dr(AC.bank, j * price), dr(AC.forfeit, j * d), cr(AC.capital, j * t.face)],
      [dr(AC.forfeit, j * (t.app - d)), cr(AC.capRes, j * (t.app - d))],
    ];
    return q.items.length === 5 && q.items.every((it, i) => it.kind === 'entry' && entryOk(it, want[i] ?? [])) && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

export const entryTemplates: Template[] = [
  entryAllotmentDueTemplate,
  entryApplicationReceivedTemplate,
  entryCallArrearsTemplate,
  entryCallsInAdvanceTemplate,
  entryProrataTemplate,
  entryForfeitParTemplate,
  entryForfeitPremiumTemplate,
  entryReissueTemplate,
  entryCapitalReserveTemplate,
  entryVendorSharesTemplate,
  setIssueAtPremiumTemplate,
  setForfeitReissueTemplate,
];
