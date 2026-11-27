/**
 * A20 numeric templates: amounts due and received on an issue, interest on calls in arrears and in
 * advance, pro-rata allotment, forfeiture, re-issue and capital reserve, shares issued to a vendor and the
 * share capital a balance sheet shows. Each `verify` reads the figures back from the prompt and recomputes
 * the answer share by share.
 */
import type { NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { fact, factEntry } from '@/content/facts';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ALL_SUBSCRIBED,
  BY_BANK,
  CALLS_MADE,
  EXCESS_TO_ALLOTMENT,
  FORFEIT_CREDIT,
  PREMIUM_ON_ALLOTMENT,
  SCHEDULE_III,
  SIMPLE_MONTHS,
  WHOLE_ANSWER,
  allotCapital,
  callName,
  err,
  factOf,
  factText,
  factsTable,
  firstOf,
  grouped,
  issuePrice,
  issueWords,
  meta,
  monthNo,
  near,
  numericBody,
  pickCompany,
  pickHolders,
  pickTerms,
  pickVendor,
  pickYear,
  readAmount,
  readTerms,
  rupees,
  rupeesIn,
  shares,
  sumOf,
  termsTable,
  yearEnd,
  type Terms,
} from './A20.shared';

// ---------------------------------------------------------------- helpers

/** '2014-04-01' as '1 April 2014'. */
export function isoWords(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  return `${d} ${names[m - 1]} ${y}`;
}

/** Number of shares in a sentence such as 'issued 50,000 equity shares'. */
const numberAfter = (text: string, re: RegExp) => readAmount(re.exec(text)?.[1]);

/** A share count for an issue of this face value. */
const issueSize = (rng: Rng, t: Terms) => (t.face === 10 ? rng.step(20000, 300000, 5000) : rng.step(5000, 60000, 1000));
/** A small holding: multiples of `unit`. */
const holding = (rng: Rng, unit: number, maxUnits: number) => unit * rng.int(1, maxUnits);

/** Unpaid instalments: allotment (if `allot`) and every call from index `fromCall` on. */
export interface Unpaid {
  allot: boolean;
  calls: boolean[];
}

const UNPAID_LABEL = 'Instalments not paid';

export function unpaidCell(t: Terms, u: Unpaid): string {
  const items = [...(u.allot ? ['allotment'] : []), ...t.calls.flatMap((_, i) => (u.calls[i] ? [callName(i, t.calls.length)] : []))];
  const text = items.join('; ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function readUnpaid(cell: string | undefined, t: Terms): Unpaid | null {
  if (cell === undefined) return null;
  const items = cell.toLowerCase().split('; ');
  const known = ['allotment', ...t.calls.map((_, i) => callName(i, t.calls.length))];
  if (items.some((x) => !known.includes(x))) return null;
  return { allot: items.includes('allotment'), calls: t.calls.map((_, i) => items.includes(callName(i, t.calls.length))) };
}

/** Amount received towards share capital, per share, when the unpaid instalments are `u` (premium excluded). */
export const paidCapital = (t: Terms, u: Unpaid) => t.face - (u.allot ? allotCapital(t) : 0) - sumOf(t.calls.filter((_, i) => u.calls[i]));
/** Amount not paid per share, including any premium in an unpaid allotment. */
export const unpaidAmount = (t: Terms, u: Unpaid) => (u.allot ? t.allot : 0) + sumOf(t.calls.filter((_, i) => u.calls[i]));

/** Default for a holder who stops paying at a point: allotment unpaid, or the calls from one on. */
function stopAt(t: Terms, from: 'allotment' | number): Unpaid {
  return from === 'allotment' ? { allot: true, calls: t.calls.map(() => true) } : { allot: false, calls: t.calls.map((_, i) => i >= from) };
}

const tableAt = (q: NumericQuestion, i: number) => q.prompt.tables?.[i];

// ---------------------------------------------------------------- c3: amount due on allotment

export const allotmentDueTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-allotment-due', 'c3', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng);
    const n = issueSize(rng, t);
    const answer = n * t.allot;
    const p = t.premium;
    return numericBody({
      prompt: rich(
        rng.pick([
          `${company} issued ${grouped(n)} ${issueWords(t)}, payable as shown below. Find the total amount due from shareholders on allotment.`,
          `On the terms below, ${company} issued ${grouped(n)} ${issueWords(t)}. What total amount became due on allotment?`,
        ]),
        [termsTable(t)],
      ),
      conventions: [ALL_SUBSCRIBED, ...(p > 0 ? [PREMIUM_ON_ALLOTMENT] : []), WHOLE_ANSWER],
      hints: ['Multiply the amount payable per share on allotment by the number of shares allotted.', ...(p > 0 ? ['The allotment figure in the terms already includes the premium.'] : [])],
      working: [{ title: 'Allotment money due', text: `${grouped(n)} × ${rupees(t.allot)} = ${rupees(answer)}` }],
      explanation: p > 0
        ? `Each share owes ${rupees(t.allot)} on allotment: ${rupees(allotCapital(t))} towards share capital and the premium of ${rupees(p)}. On ${grouped(n)} shares that is ${rupees(answer)}.`
        : `Each share owes ${rupees(t.allot)} on allotment, so ${grouped(n)} shares owe ${rupees(answer)}.`,
      answer,
      errors: [
        ...(p > 0
          ? [
              err(n * allotCapital(t), 'Left out the premium.', 'The premium is payable with the allotment money, so it is part of the amount due on allotment.', true),
              err(n * (t.allot + p), 'Added the premium a second time.', 'The amount payable on allotment shown in the terms already includes the premium.'),
              err(n * (t.app + t.allot), 'Added the application money.', 'Application money was due with the applications; allotment money is a separate instalment.'),
            ]
          : [err(n * (t.app + t.allot), 'Added the application money.', 'Application money was due with the applications; allotment money is a separate instalment.', true)]),
        err(n * t.face, 'Took the face value of the shares.', 'Only part of the face value is payable on allotment; the rest comes with the application and the calls.'),
        err(n * t.app, 'Gave the application money.', 'The question asks for the instalment due on allotment, not on application.'),
        err(n * sumOf(t.calls), 'Gave the call money.', 'Calls fall due after allotment; they are not part of the allotment money.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const n = numberAfter(q.prompt.text, /issued ([\d,]+) equity shares/);
    return t !== null && near(q.answer, n * t.allot);
  },
};

// ---------------------------------------------------------------- c4: cash received before the final call

export const cashBeforeFinalCallTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-cash-before-final-call', 'c4', 'numeric', 'complex', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const [a, b] = pickHolders(rng);
    const t = pickTerms(rng, { calls: 2 });
    const n = issueSize(rng, t);
    const k1 = holding(rng, t.face === 10 ? 100 : 50, 30);
    const k2 = holding(rng, t.face === 10 ? 100 : 50, 30);
    const [c1, c2] = t.calls as [number, number];
    const y = pickYear(rng);
    const base = n * (t.app + t.allot);
    const answer = base + (n - k1) * c1 + k2 * c2;
    return numericBody({
      prompt: rich(
        `${company} issued ${grouped(n)} ${issueWords(t)} on the terms below. By ${yearEnd(y)} the first call had been made, but the final call had not. Find the total cash the company had received from shareholders on this issue by that date.`,
        [
          termsTable(t),
          factsTable([
            ['Shares issued and allotted', grouped(n)],
            [`Shares held by ${a}, who did not pay the first call`, grouped(k1)],
            [`Shares held by ${b}, who paid the final call along with the first call`, grouped(k2)],
          ]),
        ],
      ),
      conventions: [ALL_SUBSCRIBED, 'Application and allotment money was received in full.', ...(t.premium > 0 ? [PREMIUM_ON_ALLOTMENT] : []), BY_BANK, WHOLE_ANSWER],
      hints: ['Add the cash received instalment by instalment.', `Money ${b} paid towards the final call is cash received, even though the call has not been made.`, `Leave out the first call ${a} did not pay.`],
      working: [
        { title: 'Application and allotment', text: `${grouped(n)} × (${rupees(t.app)} + ${rupees(t.allot)}) = ${rupees(base)}` },
        { title: 'First call received', text: `(${grouped(n)} - ${grouped(k1)}) × ${rupees(c1)} = ${rupees((n - k1) * c1)}` },
        { title: 'Final call received in advance', text: `${grouped(k2)} × ${rupees(c2)} = ${rupees(k2 * c2)}` },
        { title: 'Total cash', text: `${rupees(base)} + ${rupees((n - k1) * c1)} + ${rupees(k2 * c2)} = ${rupees(answer)}` },
      ],
      explanation: `The company received ${rupees(answer)}: all the application and allotment money, the first call on every share except ${a}’s ${grouped(k1)}, and ${rupees(k2 * c2)} paid in advance by ${b}, which is held in Calls in Advance until the final call is made.`,
      answer,
      errors: [
        err(base + (n - k1) * c1, 'Left out the money received in advance.', 'Calls received in advance are cash in the bank; they are credited to a Calls in Advance Account until the call is made.', true),
        err(base + n * c1 + k2 * c2, 'Ignored the unpaid first call.', `${a} did not pay the first call, so no cash came in on those ${grouped(k1)} shares.`),
        err(base + (n - k1) * (c1 + c2), 'Counted the final call as received from every paying shareholder.', 'The final call had not been made by the year end; only the money paid in advance has been received.'),
        ...(t.premium > 0 ? [err(answer - n * t.premium, 'Left out the premium received.', 'The premium was paid with the allotment money, so it is part of the cash received.')] : []),
        err(base + (n - k1) * c1 - k2 * c2, 'Deducted the advance instead of adding it.', 'Money paid early increases the cash received.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const f = tableAt(q, 1);
    if (t === null || t.calls.length !== 2) return false;
    const n = factOf(f, 'Shares issued');
    const k1 = readAmount(f?.rows[1]?.[1]);
    const k2 = readAmount(f?.rows[2]?.[1]);
    const cash = n * t.app + n * t.allot + (n - k1) * (t.calls[0] ?? NaN) + k2 * (t.calls[1] ?? NaN);
    return near(q.answer, cash);
  },
};

// ---------------------------------------------------------------- c4: interest on calls in arrears and in advance

function rateFrom(conventions: string[], re: RegExp): number {
  for (const c of conventions) {
    const m = re.exec(c);
    if (m) return Number(m[1]);
  }
  return NaN;
}

export const interestArrearsTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-interest-arrears', 'c4', 'numeric', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng);
    const y = pickYear(rng);
    const on = `${y}-04-01`;
    const r = fact('tableFCallsInArrearsMaxPct', on);
    const ra = fact('tableFCallsInAdvanceMaxPct', on);
    const from = isoWords(factEntry('tableFCallsInArrearsMaxPct', on).from);
    const ci = rng.int(0, t.calls.length - 1);
    const c = t.calls[ci] ?? 0;
    const k = 120 * rng.int(1, 25);
    const dueAt = rng.int(1, 6);
    const m = rng.int(2, 9);
    const due = firstOf(y, dueAt);
    const paid = firstOf(y, dueAt + m);
    const interest = (months: number, rate: number, perShare = c) => (k * perShare * rate * months) / 1200;
    const answer = interest(m, r);
    return numericBody({
      prompt: rich(
        `${a}, who holds ${shares(k)} of ${rupees(t.face)} each in ${company}, did not pay the ${callName(ci, t.calls.length)} of ${rupees(c)} per share due on ${due}. The amount was paid on ${paid}. Find the interest on calls in arrears that ${a} must pay.`,
      ),
      conventions: [
        `The company has adopted Table F, and the board charges interest on calls in arrears at ${r}% a year, the Table F rate in force from ${from}.`,
        SIMPLE_MONTHS,
        WHOLE_ANSWER,
      ],
      hints: ['Interest runs from the day the call was due to the day it was paid.', 'Charge interest only on the amount that was unpaid.'],
      working: [
        { title: 'Amount in arrears', text: `${grouped(k)} × ${rupees(c)} = ${rupees(k * c)}` },
        { title: 'Period', text: `${due} to ${paid} = ${m} months` },
        { title: 'Interest', text: `${rupees(k * c)} × ${r}% × ${m}/12 = ${rupees(answer)}` },
      ],
      explanation: `${a} owed ${rupees(k * c)} for ${m} months, so interest at ${r}% a year is ${rupees(answer)}. It is income of the company.`,
      answer,
      errors: [
        err(interest(m, ra), 'Used the rate for calls in advance.', `The higher Table F ceiling of ${ra}% is for interest the company pays on calls received in advance; calls in arrears carry ${r}%.`, true),
        err(interest(12, r), 'Charged a full year’s interest.', `The money was overdue for ${m} months only.`),
        err(interest(m, r, t.face), 'Charged interest on the face value of the shares.', 'Interest is charged only on the call money that was unpaid.'),
        err(interest(m + 1, r), 'Counted both the due month and the payment month.', `From ${due} to ${paid} is ${m} complete months.`),
      ],
    });
  },
  verify(q) {
    const text = q.prompt.text;
    const k = numberAfter(text, /holds ([\d,]+) shares/);
    const c = rupeesIn(text)[1];
    const due = /due on (1 \w+ \d{4})/.exec(text)?.[1] ?? '';
    const paid = /paid on (1 \w+ \d{4})/.exec(text)?.[1] ?? '';
    const r = rateFrom(q.conventions, /in arrears at (\d+)% a year/);
    const m = monthNo(paid) - monthNo(due);
    return c !== undefined && m > 0 && near(q.answer, (k * c * r * m) / 1200);
  },
};

export const interestAdvanceTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-interest-advance', 'c4', 'numeric', 'medium', 2, 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [, b] = pickHolders(rng);
    const t = pickTerms(rng, { calls: 2 });
    const y = pickYear(rng);
    const on = `${y}-04-01`;
    const ra = fact('tableFCallsInAdvanceMaxPct', on);
    const r = fact('tableFCallsInArrearsMaxPct', on);
    const from = isoWords(factEntry('tableFCallsInAdvanceMaxPct', on).from);
    const c = t.calls[1] ?? 0;
    const k = 100 * rng.int(1, 40);
    const paidAt = rng.int(1, 5);
    const m = rng.int(2, 8);
    const paid = firstOf(y, paidAt);
    const due = firstOf(y, paidAt + m);
    const interest = (months: number, rate: number, perShare = c) => (k * perShare * rate * months) / 1200;
    const answer = interest(m, ra);
    return numericBody({
      prompt: rich(
        `${b} holds ${shares(k)} of ${rupees(t.face)} each in ${company} and, along with the first call, paid the final call of ${rupees(c)} per share on ${paid}. The company made the final call payable on ${due}. Find the interest the company must pay ${b} on calls in advance.`,
      ),
      conventions: [
        `The company has adopted Table F and pays interest on calls in advance at ${ra}% a year, the Table F ceiling in force from ${from}.`,
        SIMPLE_MONTHS,
        WHOLE_ANSWER,
      ],
      hints: ['Interest runs from the day the money was received to the day the call fell due.', 'Only the amount paid early earns interest.'],
      working: [
        { title: 'Amount received in advance', text: `${grouped(k)} × ${rupees(c)} = ${rupees(k * c)}` },
        { title: 'Period', text: `${paid} to ${due} = ${m} months` },
        { title: 'Interest', text: `${rupees(k * c)} × ${ra}% × ${m}/12 = ${rupees(answer)}` },
      ],
      explanation: `The company held ${rupees(k * c)} of ${b}’s money for ${m} months before the call fell due, so it pays interest of ${rupees(answer)} at ${ra}% a year. This interest is an expense of the company.`,
      answer,
      errors: [
        err(interest(m, r), 'Used the rate for calls in arrears.', `Interest the company pays on calls in advance is at ${ra}%; the ${r}% figure is the ceiling for interest charged on calls in arrears.`, true),
        err(interest(12, ra), 'Charged a full year’s interest.', `The money was held in advance for ${m} months only.`),
        err(interest(m, ra, t.face), 'Worked interest on the face value of the shares.', 'Only the call money paid early earns interest.'),
        err(interest(m + 1, ra), 'Counted both the payment month and the due month.', `From ${paid} to ${due} is ${m} complete months.`),
      ],
    });
  },
  verify(q) {
    const text = q.prompt.text;
    const k = numberAfter(text, /holds ([\d,]+) shares/);
    const c = rupeesIn(text)[1];
    const paid = /per share on (1 \w+ \d{4})/.exec(text)?.[1] ?? '';
    const due = /payable on (1 \w+ \d{4})/.exec(text)?.[1] ?? '';
    const r = rateFrom(q.conventions, /in advance at (\d+)% a year/);
    const m = monthNo(due) - monthNo(paid);
    return c !== undefined && m > 0 && near(q.answer, (k * c * r * m) / 1200);
  },
};

// ---------------------------------------------------------------- c5: pro-rata allotment

/** Applied : allotted ratios used for pro-rata allotment. */
const RATIOS: [number, number][] = [[3, 2], [4, 3], [5, 4], [5, 3], [2, 1], [3, 1], [5, 2], [6, 5]];

export const prorataAllotmentCashTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-prorata-allotment-cash', 'c5', 'numeric', 'medium', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const [x] = pickHolders(rng);
    const t = pickTerms(rng);
    // Keep to ratios where the excess on each allotted share is less than the allotment money on it.
    const [num, den] = rng.pick(RATIOS.filter(([x, y]) => ((x - y) * t.app) / y < t.allot));
    const unit = t.face === 10 ? 1000 : 200;
    const w = rng.int(10, 60) * unit;
    const n = den * w;
    const m = num * w;
    const u = rng.int(2, 40) * (t.face === 10 ? 50 : 10);
    const applied = num * u;
    const allotted = den * u;
    const excess = (applied - allotted) * t.app;
    const due = allotted * t.allot;
    if (excess >= due) return null;
    const answer = due - excess;
    return numericBody({
      prompt: rich(
        `${company} offered ${grouped(n)} ${issueWords(t)} to the public. Applications were received for ${grouped(m)} shares, and shares were allotted pro rata to every applicant. ${x} applied for ${shares(applied)}. Find the amount ${x} paid on allotment.`,
        [termsTable(t)],
      ),
      conventions: [EXCESS_TO_ALLOTMENT, ...(t.premium > 0 ? [PREMIUM_ON_ALLOTMENT] : []), WHOLE_ANSWER],
      hints: [`Shares allotted to ${x} = shares applied for × shares offered ÷ shares applied for in all.`, 'Application money paid on the shares not allotted is already with the company and counts towards allotment.'],
      working: [
        { title: 'Shares allotted', text: `${grouped(applied)} × ${grouped(n)} ÷ ${grouped(m)} = ${grouped(allotted)}` },
        { title: 'Allotment money due', text: `${grouped(allotted)} × ${rupees(t.allot)} = ${rupees(due)}` },
        { title: 'Excess application money', text: `(${grouped(applied)} - ${grouped(allotted)}) × ${rupees(t.app)} = ${rupees(excess)}` },
        { title: 'Paid on allotment', text: `${rupees(due)} - ${rupees(excess)} = ${rupees(answer)}` },
      ],
      explanation: `${x} was allotted ${shares(allotted)} and owed ${rupees(due)} on allotment, but ${rupees(excess)} of application money on the shares not allotted was adjusted against it, leaving ${rupees(answer)} to pay.`,
      answer,
      errors: [
        err(due, 'Did not adjust the excess application money.', 'The application money paid on shares not allotted is kept and used towards the allotment money.', true),
        err(applied * t.allot, 'Charged allotment money on every share applied for.', `Allotment money is due only on the ${grouped(allotted)} shares allotted.`),
        err(due - applied * t.app, 'Deducted all the application money paid.', 'The application money on the shares allotted is part of their own price; only the excess is adjusted.'),
        err(excess, 'Gave the excess application money.', 'That is the amount adjusted, not the amount still to be paid.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /offered ([\d,]+) equity/);
    const m = numberAfter(text, /received for ([\d,]+) shares/);
    const applied = numberAfter(text, /applied for ([\d,]+) shares/);
    if (t === null) return false;
    const allotted = (applied * n) / m;
    return Number.isInteger(allotted) && near(q.answer, allotted * t.allot - (applied - allotted) * t.app);
  },
};

export const prorataRefundTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-prorata-refund', 'c5', 'numeric', 'complex', 3),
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
    const surplus = Math.max(0, excess - allotDue);
    const answer = rejected * t.app + surplus;
    return numericBody({
      prompt: rich(
        `${company} offered ${grouped(n)} ${issueWords(t)}. Applications were received for ${grouped(m)} shares. Applications for ${grouped(rejected)} shares were rejected and their money refunded; the other applicants were allotted shares pro rata. Find the total application money the company refunded.`,
        [termsTable(t)],
      ),
      conventions: [EXCESS_TO_ALLOTMENT, ...(t.premium > 0 ? [PREMIUM_ON_ALLOTMENT] : []), BY_BANK, WHOLE_ANSWER],
      hints: ['Rejected applicants get all their application money back.', 'Excess money from pro-rata applicants goes first towards the allotment money they owe.', 'Only what is left after covering allotment is refunded to them.'],
      working: [
        { title: 'Refund on rejected applications', text: `${grouped(rejected)} × ${rupees(t.app)} = ${rupees(rejected * t.app)}` },
        { title: 'Excess from pro-rata applicants', text: `(${grouped(rest)} - ${grouped(n)}) × ${rupees(t.app)} = ${rupees(excess)}` },
        { title: 'Allotment money due', text: `${grouped(n)} × ${rupees(t.allot)} = ${rupees(allotDue)}` },
        {
          title: 'Surplus refunded',
          text: surplus > 0 ? `${rupees(excess)} - ${rupees(allotDue)} = ${rupees(surplus)}` : `The excess of ${rupees(excess)} does not exceed the allotment money of ${rupees(allotDue)}, so none of it is refunded.`,
        },
        { title: 'Total refund', text: `${rupees(rejected * t.app)} + ${rupees(surplus)} = ${rupees(answer)}` },
      ],
      explanation:
        surplus > 0
          ? `The rejected applications get back ${rupees(rejected * t.app)}. The pro-rata applicants’ excess of ${rupees(excess)} covers all the allotment money of ${rupees(allotDue)}, and the surplus of ${rupees(surplus)} is refunded: ${rupees(answer)} in all.`
          : `Only the rejected applications are refunded, ${rupees(answer)}. The pro-rata applicants’ excess of ${rupees(excess)} is kept and adjusted against the allotment money they owe.`,
      answer,
      errors: [
        err(rejected * t.app + excess, 'Refunded all the excess application money.', 'Excess money from applicants who were allotted shares is first used towards the allotment money they owe.', true),
        err(excess, 'Refunded the pro-rata applicants’ excess and nothing to the rejected applicants.', 'Rejected applicants were allotted nothing, so all their money is returned.'),
        err(rejected * (t.app + t.allot), 'Refunded allotment money on the rejected applications as well.', 'Rejected applicants paid only application money; there was no allotment money to return.'),
        err(rejected * t.app, 'Left out the surplus beyond the allotment money.', 'Excess money that is more than the allotment money due is refunded.'),
        err(surplus, 'Left out the refund on rejected applications.', 'Rejected applicants get all their application money back.'),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /offered ([\d,]+) equity/);
    const m = numberAfter(text, /received for ([\d,]+) shares/);
    const rejected = numberAfter(text, /Applications for ([\d,]+) shares were rejected/);
    if (t === null) return false;
    const kept = (m - rejected - n) * t.app;
    const refund = rejected * t.app + (kept > n * t.allot ? kept - n * t.allot : 0);
    return near(q.answer, refund);
  },
};

// ---------------------------------------------------------------- c6: forfeiture

/** The forfeiture facts table: the holder, the shares and the instalments not paid. */
const forfeitTable = (holder: string, k: number, t: Terms, u: Unpaid, extra: [string, string][] = []) =>
  factsTable([[`Shares held by ${holder}`, grouped(k)], [UNPAID_LABEL, unpaidCell(t, u)], ...extra]);

function readForfeit(q: NumericQuestion): { t: Terms; k: number; u: Unpaid } | null {
  const t = readTerms(tableAt(q, 0));
  const f = tableAt(q, 1);
  if (t === null) return null;
  const u = readUnpaid(factText(f, UNPAID_LABEL), t);
  const k = factOf(f, 'Shares held by');
  return u === null || !(k > 0) ? null : { t, k, u };
}

export const forfeitedAmountParTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-forfeited-amount-par', 'c6', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const u = stopAt(t, rng.int(0, t.calls.length - 1));
    const k = holding(rng, t.face === 10 ? 100 : 50, 40);
    const paid = paidCapital(t, u);
    const answer = k * paid;
    return numericBody({
      prompt: rich(
        `${company} issued ${issueWords(t)} on the terms below. ${a} paid every instalment except those listed. After all the calls had been made, the board forfeited ${a}’s shares. Find the amount credited to the Share Forfeiture Account.`,
        [termsTable(t), forfeitTable(a, k, t, u)],
      ),
      conventions: [CALLS_MADE, FORFEIT_CREDIT, WHOLE_ANSWER],
      hints: ['The Share Forfeiture Account keeps what the shareholder had already paid.', 'Add up the instalments that were paid on each share.'],
      working: [
        { title: 'Paid per share', text: `${rupees(t.face)} - ${rupees(unpaidAmount(t, u))} unpaid = ${rupees(paid)}` },
        { title: 'Amount forfeited', text: `${grouped(k)} × ${rupees(paid)} = ${rupees(answer)}` },
      ],
      explanation: `${a} had paid ${rupees(paid)} on each share before forfeiture, so ${rupees(answer)} is credited to the Share Forfeiture Account. Share capital is debited with the full called-up amount and the unpaid calls are cancelled.`,
      answer,
      errors: [
        err(k * t.face, 'Credited the called-up value of the shares.', 'Share capital is debited with the called-up value; the forfeiture account gets only the amount actually received.', true),
        err(k * unpaidAmount(t, u), 'Credited the unpaid amount.', 'The unpaid calls are credited to their own call accounts to cancel them; the forfeiture account keeps what was paid.'),
        err(k * t.app, 'Counted only the application money.', 'Every instalment the shareholder paid before forfeiture is kept by the company.'),
        err(paid, 'Gave the amount for one share.', `The account is credited with the amount received on all ${grouped(k)} forfeited shares.`),
        err(k * (paid - t.app), 'Left out the application money.', 'The application money was received too, and it is forfeited with the rest.'),
      ],
    });
  },
  verify(q) {
    const r = readForfeit(q);
    return r !== null && r.t.premium === 0 && near(q.answer, r.k * paidCapital(r.t, r.u));
  },
};

export const forfeitPremiumTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-forfeit-premium', 'c6', 'numeric', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'some' });
    const allotUnpaid = rng.bool();
    const u = allotUnpaid ? stopAt(t, 'allotment') : stopAt(t, rng.int(0, t.calls.length - 1));
    const k = holding(rng, t.face === 10 ? 100 : 50, 40);
    const paid = paidCapital(t, u);
    const answer = k * paid;
    const p = t.premium;
    return numericBody({
      prompt: rich(
        `${company} issued ${issueWords(t)} on the terms below. ${a} did not pay the instalments listed, and after all the calls had been made the board forfeited ${a}’s shares. Find the amount credited to the Share Forfeiture Account.`,
        [termsTable(t), forfeitTable(a, k, t, u)],
      ),
      conventions: [CALLS_MADE, PREMIUM_ON_ALLOTMENT, FORFEIT_CREDIT, WHOLE_ANSWER],
      hints: allotUnpaid
        ? ['Only the application money was received on these shares.', 'An unpaid premium is cancelled by debiting the Securities Premium Account; it never reaches the forfeiture account.']
        : ['The premium came in with the allotment money and stays in the Securities Premium Account.', 'Count only what was received towards share capital.'],
      working: [
        {
          title: 'Received towards share capital, per share',
          text: allotUnpaid ? `Application money only: ${rupees(t.app)}` : `Paid ${rupees(paid + p)} a share, less the premium of ${rupees(p)} = ${rupees(paid)}`,
        },
        { title: 'Amount forfeited', text: `${grouped(k)} × ${rupees(paid)} = ${rupees(answer)}` },
      ],
      explanation: allotUnpaid
        ? `Only ${rupees(t.app)} a share was received, all towards capital, so ${rupees(answer)} is forfeited. The unpaid premium of ${rupees(k * p)} is cancelled by debiting the Securities Premium Account.`
        : `${a} paid ${rupees(paid + p)} a share, of which ${rupees(p)} was premium. The premium received stays in the Securities Premium Account, so only ${rupees(paid)} a share, ${rupees(answer)} in all, is forfeited.`,
      answer,
      errors: allotUnpaid
        ? [
            err(k * unpaidAmount(t, u), 'Credited the amount not paid.', 'The unpaid allotment and calls are credited to their own accounts to cancel them; the forfeiture account keeps what was paid.', true),
            err(k * t.face, 'Credited the called-up value of the shares.', 'Only the amount received is forfeited.'),
            err(k * (t.app + p), 'Treated the premium as received.', 'The premium was due with the allotment money, which was never paid.'),
            err(k * (t.face + p), 'Credited the full issue price.', 'Only the amount received is forfeited.'),
          ]
        : [
            err(k * (paid + p), 'Included the premium already received.', 'Premium received stays in the Securities Premium Account; it is not transferred on forfeiture.', true),
            err(k * t.face, 'Credited the called-up value of the shares.', 'Only the amount received towards capital is forfeited.'),
            err(k * unpaidAmount(t, u), 'Credited the unpaid calls.', 'Unpaid calls are cancelled through their own accounts; the forfeiture account keeps what was paid.'),
            err(k * (t.face + p), 'Credited the full issue price.', 'Only the amount received towards capital is forfeited.'),
          ],
    });
  },
  verify(q) {
    const r = readForfeit(q);
    return r !== null && r.t.premium > 0 && near(q.answer, r.k * paidCapital(r.t, r.u));
  },
};

// ---------------------------------------------------------------- c7: re-issue and capital reserve

/** j out of k shares re-issued: fractions that keep the share counts whole. */
const PART: [number, number][] = [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [2, 5]];

export const capitalReserveTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-capital-reserve', 'c7', 'numeric', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const u = stopAt(t, rng.bool() ? 'allotment' : rng.int(0, t.calls.length - 1));
    const [pn, pd] = rng.pick(PART);
    const k = pd * (t.face === 10 ? 100 : 20) * rng.int(1, 12);
    const j = (k / pd) * pn;
    const f = paidCapital(t, u);
    const step = t.face === 10 ? 1 : 5;
    const top = Math.floor((f - 1) / step);
    if (top < 1) return null;
    const d = step * rng.int(1, top);
    const price = t.face - d;
    const answer = j * (f - d);
    return numericBody({
      prompt: rich(
        `${company} forfeited ${a}’s shares, issued at par on the terms below, for non-payment of the instalments listed. Later it re-issued ${shares(j)} of them at ${rupees(price)} per share as fully paid. Find the amount transferred to Capital Reserve.`,
        [termsTable(t), forfeitTable(a, k, t, u, [['Shares re-issued', grouped(j)], ['Re-issue price per share, as fully paid', rupees(price)]])],
      ),
      conventions: [CALLS_MADE, FORFEIT_CREDIT, 'The gain on re-issued shares is transferred to Capital Reserve.', WHOLE_ANSWER],
      hints: ['Find the amount forfeited on each share.', 'The discount on re-issue is met from the forfeited amount.', 'Transfer the gain on the re-issued shares only.'],
      working: [
        { title: 'Forfeited per share', text: `${rupees(f)}` },
        { title: 'Discount per share on re-issue', text: `${rupees(t.face)} - ${rupees(price)} = ${rupees(d)}` },
        { title: 'Capital reserve', text: `${grouped(j)} × (${rupees(f)} - ${rupees(d)}) = ${rupees(answer)}` },
      ],
      explanation: `Each re-issued share had ${rupees(f)} forfeited on it and was re-issued at a discount of ${rupees(d)}, leaving a gain of ${rupees(f - d)} a share. On ${grouped(j)} shares, ${rupees(answer)} goes to Capital Reserve; the forfeited amount on the ${grouped(k - j)} shares not re-issued stays in the Share Forfeiture Account.`,
      answer,
      errors: [
        err(k * f - j * d, 'Transferred the forfeited amount on all the forfeited shares.', 'Only the gain on shares that have been re-issued is capital profit; the rest waits in the Share Forfeiture Account.', true),
        err(j * f, 'Ignored the discount on re-issue.', 'The discount allowed on re-issue is debited to the Share Forfeiture Account first.'),
        err(k * (f - d), 'Applied the gain per share to every forfeited share.', `Only ${grouped(j)} shares have been re-issued.`),
        err(j * d, 'Gave the discount allowed.', 'The capital reserve is what remains of the forfeited amount after the discount.'),
      ],
    });
  },
  verify(q) {
    const r = readForfeit(q);
    const f = tableAt(q, 1);
    if (r === null) return false;
    const j = factOf(f, 'Shares re-issued');
    const price = factOf(f, 'Re-issue price');
    const forfeited = paidCapital(r.t, r.u);
    const discount = r.t.face - price;
    return discount <= forfeited && j < r.k && near(q.answer, j * forfeited - j * discount);
  },
};

export const capitalReserveProrataTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-capital-reserve-prorata', 'c7', 'numeric', 'complex', 3),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const [num, den] = rng.pick(RATIOS.filter(([x, y]) => x / y <= 2));
    const unit = t.face === 10 ? 1000 : 200;
    const w = rng.int(10, 60) * unit;
    const n = den * w;
    const m = num * w;
    const u = rng.int(2, 20) * (t.face === 10 ? 50 : 10);
    const applied = num * u;
    const allotted = den * u;
    const excess = (applied - allotted) * t.app;
    if (excess >= allotted * t.allot) return null;
    const forfeited = applied * t.app;
    const perShare = forfeited / allotted;
    const step = t.face === 10 ? 1 : 5;
    // The discount is kept below the application money per share, so even a learner who forfeits only
    // that money gets a positive (wrong) figure; it is always within the true forfeited amount per share.
    const top = Math.floor(Math.min(perShare, t.app - 1) / step);
    if (top < 1) return null;
    const d = step * rng.int(1, top);
    const j = den * rng.int(1, u - 1);
    const price = t.face - d;
    const answer = (j * forfeited) / allotted - j * d;
    return numericBody({
      prompt: rich(
        `${company} offered ${grouped(n)} ${issueWords(t)}. Applications were received for ${grouped(m)} shares, and allotment was made pro rata to every applicant. ${a} applied for ${shares(applied)} and paid nothing after the application money. After all the calls had been made, ${a}’s shares were forfeited. Later ${grouped(j)} of them were re-issued at ${rupees(price)} per share as fully paid. Find the amount transferred to Capital Reserve.`,
        [termsTable(t)],
      ),
      conventions: [EXCESS_TO_ALLOTMENT, CALLS_MADE, FORFEIT_CREDIT, 'The gain on re-issued shares is transferred to Capital Reserve.', WHOLE_ANSWER],
      hints: [`First find how many shares ${a} was allotted.`, `All of ${a}’s application money, including the excess kept towards allotment, is forfeited.`, 'Share the forfeited amount over the shares allotted, then take the re-issued ones.'],
      working: [
        { title: 'Shares allotted', text: `${grouped(applied)} × ${grouped(n)} ÷ ${grouped(m)} = ${grouped(allotted)}` },
        { title: 'Amount forfeited', text: `${grouped(applied)} × ${rupees(t.app)} = ${rupees(forfeited)}` },
        { title: 'Forfeited on the re-issued shares', text: `${rupees(forfeited)} × ${grouped(j)} ÷ ${grouped(allotted)} = ${rupees((j * forfeited) / allotted)}` },
        { title: 'Discount on re-issue', text: `${grouped(j)} × (${rupees(t.face)} - ${rupees(price)}) = ${rupees(j * d)}` },
        { title: 'Capital reserve', text: `${rupees((j * forfeited) / allotted)} - ${rupees(j * d)} = ${rupees(answer)}` },
      ],
      explanation: `${a} was allotted ${shares(allotted)}, and the whole application money of ${rupees(forfeited)} was forfeited, because the excess had been kept towards allotment. The ${grouped(j)} re-issued shares carry ${rupees((j * forfeited) / allotted)} of it; less the discount of ${rupees(j * d)}, ${rupees(answer)} is capital reserve.`,
      answer,
      errors: [
        err(j * (t.app - d), 'Counted only the application money on the shares allotted.', 'The excess application money was kept towards allotment, so it is forfeited too.', true),
        err(forfeited - j * d, 'Transferred the forfeited amount on all the forfeited shares.', 'Only the gain on the shares re-issued goes to Capital Reserve.'),
        err((j * forfeited) / allotted, 'Ignored the discount on re-issue.', 'The discount on re-issue is met from the forfeited amount first.'),
        err(forfeited - allotted * d, 'Applied the gain per share to every forfeited share.', `Only ${grouped(j)} of the ${grouped(allotted)} forfeited shares have been re-issued.`),
      ],
    });
  },
  verify(q) {
    const t = readTerms(tableAt(q, 0));
    const text = q.prompt.text;
    const n = numberAfter(text, /offered ([\d,]+) equity/);
    const m = numberAfter(text, /received for ([\d,]+) shares/);
    const applied = numberAfter(text, /applied for ([\d,]+) shares/);
    const j = numberAfter(text, /Later ([\d,]+) of them/);
    const price = rupeesIn(text).at(-1);
    if (t === null || price === undefined) return false;
    const allotted = (applied * n) / m;
    const onReissued = (applied * t.app * j) / allotted;
    const discount = j * (t.face - price);
    return Number.isInteger(allotted) && discount <= onReissued && near(q.answer, onReissued - discount);
  },
};

export const minReissuePriceTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-min-reissue-price', 'c7', 'numeric', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng);
    const p = t.premium;
    const u = stopAt(t, p > 0 ? rng.int(0, t.calls.length - 1) : rng.bool() ? 'allotment' : rng.int(0, t.calls.length - 1));
    const k = holding(rng, t.face === 10 ? 100 : 50, 40);
    const f = paidCapital(t, u);
    const answer = t.face - f;
    return numericBody({
      prompt: rich(
        `${company} issued ${issueWords(t)} on the terms below. ${a} did not pay the instalments listed, and after all the calls had been made the board forfeited ${a}’s shares. What is the lowest price per share at which the company may re-issue these shares as fully paid?`,
        [termsTable(t), forfeitTable(a, k, t, u)],
      ),
      conventions: [CALLS_MADE, ...(p > 0 ? [PREMIUM_ON_ALLOTMENT] : []), 'The shares are re-issued as fully paid.', WHOLE_ANSWER],
      hints: ['The discount on re-issue cannot be more than the amount forfeited on each share.', ...(p > 0 ? ['Premium received is not part of the forfeited amount.'] : [])],
      working: [
        { title: 'Forfeited per share', text: `${rupees(f)}` },
        { title: 'Lowest re-issue price', text: `${rupees(t.face)} - ${rupees(f)} = ${rupees(answer)}` },
      ],
      explanation: `The company may allow a discount on re-issue of at most the ${rupees(f)} a share it forfeited, so the price must be at least ${rupees(t.face)} - ${rupees(f)} = ${rupees(answer)} a share.`,
      answer,
      errors: [
        ...(p > 0 && t.face - (f + p) > 0
          ? [
              err(t.face - (f + p), 'Counted the premium received as forfeited money.', 'Premium received stays in the Securities Premium Account; only the amount received towards capital is forfeited.', true),
              err(f, 'Gave the largest discount instead of the lowest price.', 'The forfeited amount is the most that can be allowed as discount; the price is face value less that.'),
            ]
          : [err(f, 'Gave the largest discount instead of the lowest price.', 'The forfeited amount is the most that can be allowed as discount; the price is face value less that.', true)]),
        err(t.face + p, 'Assumed the shares must be re-issued at the original issue price.', 'Forfeited shares may be re-issued at a discount, up to the amount forfeited on them.'),
        err(k * answer, 'Gave the total for all the forfeited shares.', 'The question asks for the lowest price per share.'),
        ...(p > 0 ? [err(answer + p, 'Added the premium to the lowest price.', 'A re-issue need not carry the original premium; the limit is face value less the amount forfeited.')] : []),
        err(t.face - t.app, 'Took only the application money as forfeited.', 'Every instalment received towards capital before forfeiture is forfeited.'),
      ],
    });
  },
  verify(q) {
    const r = readForfeit(q);
    return r !== null && near(q.answer, r.t.face - paidCapital(r.t, r.u));
  },
};

// ---------------------------------------------------------------- c8: shares issued to a vendor

const ASSETS = ['plant and machinery', 'a factory building', 'land and buildings', 'a running business', 'a fleet of delivery trucks'] as const;

export const sharesToVendorTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-shares-to-vendor', 'c8', 'numeric', 'easy', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const vendor = pickVendor(rng);
    const t = pickTerms(rng, { premium: 'some' });
    const price = issuePrice(t);
    const n = 100 * rng.int(t.face === 10 ? 50 : 10, t.face === 10 ? 1500 : 300);
    const cn = 100 * rng.int(1, t.face === 10 ? 300 : 60);
    const cash = cn * price;
    const total = n * price + cash;
    return numericBody({
      prompt: rich(
        `${company} bought ${rng.pick(ASSETS)} from ${vendor} for ${rupees(total)}. It paid ${rupees(cash)} by cheque and the balance by issuing ${issueWords(t)}, credited as fully paid. How many shares did it issue?`,
      ),
      conventions: ['The shares are credited as fully paid.', 'Give the answer as a whole number of shares.'],
      hints: ['First find the part of the price settled in shares.', 'Each share settles its full issue price: face value plus premium.'],
      working: [
        { title: 'Settled in shares', text: `${rupees(total)} - ${rupees(cash)} = ${rupees(n * price)}` },
        { title: 'Issue price', text: `${rupees(t.face)} + ${rupees(t.premium)} = ${rupees(price)}` },
        { title: 'Shares issued', text: `${rupees(n * price)} ÷ ${rupees(price)} = ${grouped(n)}` },
      ],
      explanation: `${rupees(n * price)} was settled in shares, and each share is worth its issue price of ${rupees(price)}, so ${shares(n)} were issued.`,
      answer: n,
      unit: 'count',
      errors: [
        err((n * price) / t.face, 'Divided by the face value, ignoring the premium.', `Each share is issued at ${rupees(price)}, so it settles ${rupees(price)} of the price.`, true),
        err(total / price, 'Ignored the part paid by cheque.', `Only ${rupees(n * price)} was settled by issuing shares.`),
        err(total / t.face, 'Ignored both the cheque and the premium.', 'Deduct the cash paid, then divide by the issue price.'),
        err((n * price) / t.premium, 'Divided by the premium.', 'The issue price per share is face value plus premium.'),
      ],
    });
  },
  verify(q) {
    const [total, cash, face, premium] = rupeesIn(q.prompt.text);
    if ([total, cash, face, premium].some((x) => x === undefined)) return false;
    return near(q.answer, ((total as number) - (cash as number)) / ((face as number) + (premium as number)));
  },
};

// ---------------------------------------------------------------- c9: share capital in the balance sheet

export const shareCapitalTotalTemplate: Template<NumericQuestion> = {
  ...meta('A20.num-share-capital-total', 'c9', 'numeric', 'medium', 2),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const y = pickYear(rng);
    const lastMade = t.calls.length === 2 && rng.bool() ? 0 : t.calls.length - 1;
    const called = t.face - sumOf(t.calls.slice(lastMade + 1));
    const n = issueSize(rng, t);
    const k1 = holding(rng, t.face === 10 ? 100 : 50, 30);
    const k2 = holding(rng, t.face === 10 ? 100 : 50, 30);
    const f = t.app + t.allot + sumOf(t.calls.slice(0, lastMade));
    const u = t.calls[lastMade] ?? 0;
    const answer = (n - k1) * called - k2 * u + k1 * f;
    return numericBody({
      prompt: rich(
        `${company} has issued equity shares of ${rupees(t.face)} each. From the details below, find the total share capital it shows in its balance sheet on ${yearEnd(y)}.`,
        [
          factsTable([
            ['Equity shares issued and subscribed', grouped(n)],
            ['Amount called up per share', rupees(called)],
            ['Shares forfeited, none re-issued', grouped(k1)],
            ['Amount received per forfeited share before forfeiture', rupees(f)],
            ['Shares (not forfeited) on which the latest call made is unpaid', grouped(k2)],
            ['Unpaid call per share on those shares', rupees(u)],
          ]),
        ],
      ),
      conventions: [SCHEDULE_III, 'The forfeited shares are no longer part of subscribed capital.', WHOLE_ANSWER],
      hints: ['Start with the called-up value of the shares still held by members.', 'Deduct calls unpaid.', 'Add the amount already received on forfeited shares that have not been re-issued.'],
      working: [
        { title: 'Subscribed and called up', text: `(${grouped(n)} - ${grouped(k1)}) × ${rupees(called)} = ${rupees((n - k1) * called)}` },
        { title: 'Less calls in arrears', text: `${grouped(k2)} × ${rupees(u)} = ${rupees(k2 * u)}` },
        { title: 'Add forfeited shares', text: `${grouped(k1)} × ${rupees(f)} = ${rupees(k1 * f)}` },
        { title: 'Total share capital', text: `${rupees((n - k1) * called)} - ${rupees(k2 * u)} + ${rupees(k1 * f)} = ${rupees(answer)}` },
      ],
      explanation: `The shares still with members are shown at their called-up value less calls in arrears, and the ${rupees(k1 * f)} received on forfeited shares not yet re-issued is added, giving ${rupees(answer)}.`,
      answer,
      errors: [
        err(n * called - k2 * u, 'Added the forfeited shares at their called-up value.', 'Forfeited shares are added only at the amount actually received on them before forfeiture.', true),
        err((n - k1) * called + k1 * f, 'Did not deduct calls in arrears.', 'Calls unpaid are deducted from the called-up capital.'),
        err((n - k1) * called - k2 * u, 'Left out the Share Forfeiture balance.', 'The amount received on forfeited shares not yet re-issued is added to paid-up capital.'),
        err((n - k1) * t.face - k2 * u + k1 * f, 'Used the face value instead of the amount called up.', `Only ${rupees(called)} a share has been called up.`),
      ],
    });
  },
  verify(q) {
    const f = tableAt(q, 0);
    const n = factOf(f, 'Equity shares issued');
    const called = factOf(f, 'Amount called up');
    const k1 = factOf(f, 'Shares forfeited');
    const paid = factOf(f, 'Amount received per forfeited');
    const k2 = factOf(f, 'Shares (not forfeited)');
    const u = factOf(f, 'Unpaid call');
    return near(q.answer, n * called - k1 * called - k2 * u + k1 * paid);
  },
};

export const numericTemplates: Template[] = [
  allotmentDueTemplate,
  cashBeforeFinalCallTemplate,
  interestArrearsTemplate,
  interestAdvanceTemplate,
  prorataAllotmentCashTemplate,
  prorataRefundTemplate,
  forfeitedAmountParTemplate,
  forfeitPremiumTemplate,
  capitalReserveTemplate,
  capitalReserveProrataTemplate,
  minReissuePriceTemplate,
  sharesToVendorTemplate,
  shareCapitalTotalTemplate,
];
