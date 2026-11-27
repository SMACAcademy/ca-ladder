/**
 * L05 appropriation of payments (c4, Sections 59 to 61): the debtor's choice, the creditor's choice,
 * order of time, debts of equal standing, and a case set.
 *
 * Debts are printed as a table of bills. Bill numbers and row order are scrambled, so a learner must
 * read the dates; `verify` reads the same table back and works the answer from it.
 */
import type { CommonError, McqQuestion, NumericQuestion, SetQuestion, Table, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  FIRMS,
  ICA,
  TF_ASK,
  WHOLE_ANSWER,
  bankMcq,
  bankTf,
  datesIn,
  dayText,
  err,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  rupees,
  rupeesIn,
  sumOf,
  type Body,
  type Day,
  type McqScenario,
  type TfEntry,
} from './L05.shared';

const BILL_NOS = ['Bill 214', 'Bill 327', 'Bill 408', 'Bill 561', 'Bill 639', 'Bill 772'] as const;

interface Bill {
  no: string;
  day: Day;
  amount: number;
}

/** Three bills with increasing dates in 2026, bill numbers scrambled. */
function drawBills(rng: Rng, amounts: [number, number, number]): Bill[] {
  const [a = '', b = '', c = ''] = rng.shuffle(BILL_NOS);
  return [
    { no: a, day: { d: rng.int(2, 26), m: rng.int(0, 3), y: 2026 }, amount: amounts[0] },
    { no: b, day: { d: rng.int(2, 26), m: rng.int(4, 6), y: 2026 }, amount: amounts[1] },
    { no: c, day: { d: rng.int(2, 26), m: rng.int(7, 8), y: 2026 }, amount: amounts[2] },
  ];
}

const billsTable = (rng: Rng, bills: readonly Bill[]): Table =>
  table(['Bill', 'Date', 'Amount'], rng.shuffle(bills).map((b) => [b.no, dayText(b.day), rupees(b.amount)]));

/** The bills of a printed table, oldest first. */
export function readBills(t: Table | undefined): { no: string; date: number; amount: number }[] {
  return (t?.rows ?? [])
    .map((r) => ({ no: r[0] ?? '', date: datesIn(r[1] ?? '')[0] ?? 0, amount: rupeesIn(r[2] ?? '')[0] ?? 0 }))
    .sort((a, b) => a.date - b.date);
}

const PAYDAY = '30 September 2026';
const pair = (rng: Rng) => {
  const [debtor = '', creditor = ''] = rng.shuffle(FIRMS);
  return { debtor, creditor };
};

// ---------------------------------------------------------------- c4: the debtor names the debt

export const numApproDebtorTemplate: Template<NumericQuestion> = {
  ...meta('L05.num-appropriation-debtor', 'c4', 'numeric', 'easy', 2),
  generate(rng): Body<NumericQuestion> | null {
    const { debtor, creditor } = pair(rng);
    const amounts = [rng.step(60000, 240000, 10000), rng.step(60000, 240000, 10000), rng.step(60000, 240000, 10000)] as [number, number, number];
    const bills = drawBills(rng, amounts);
    const named = rng.pick(bills.slice(1));
    const paid = rng.step(30000, named.amount - 10000, 10000);
    const total = sumOf(bills.map((b) => b.amount));
    const answer = named.amount - paid;
    return numericBody({
      prompt: rich(
        `${debtor} owes ${creditor} the three bills below, all due. On ${PAYDAY}, ${debtor} pays ${rupees(paid)} and writes that the money is for ${named.no}. ${creditor} wants to set it against the oldest bill instead. How much of ${named.no} remains unpaid?`,
        [billsTable(rng, bills)],
      ),
      conventions: [ICA, 'The letter reached the creditor with the payment.', WHOLE_ANSWER],
      hints: ['At the moment of payment, did the debtor say which debt it was for?'],
      working: [{ title: 'The debtor’s direction binds', text: `${rupees(named.amount)} - ${rupees(paid)} = ${rupees(answer)}` }],
      explanation: `Under Section 59 a payment with an express intimation must be applied to the debt named, so ${named.no} falls by ${rupees(paid)}.`,
      answer,
      errors: [
        err(named.amount, 'Let the creditor apply the payment to the oldest bill.', 'Under Section 59, the creditor must follow the debtor’s intimation.', true),
        err(total - paid, 'Gave the balance of all the bills.', 'The question asks about the named bill alone.'),
        err(paid, 'Gave the payment instead of the balance.', 'The payment reduces the bill; what remains is the difference.'),
      ],
    });
  },
  verify(q) {
    const bills = readBills(q.prompt.tables?.[0]);
    const named = /is for (Bill \d+)\./.exec(q.prompt.text)?.[1];
    const bill = bills.find((b) => b.no === named);
    const [paid] = rupeesIn(q.prompt.text);
    return bills.length === 3 && bill !== undefined && paid !== undefined && paid < bill.amount && near(q.answer + paid, bill.amount) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: order of time

export const numApproOrderTemplate: Template<NumericQuestion> = {
  ...meta('L05.num-appropriation-order', 'c4', 'numeric', 'medium', 3, 2),
  generate(rng): Body<NumericQuestion> | null {
    const { debtor, creditor } = pair(rng);
    const first = rng.step(50000, 150000, 10000);
    const second = first + rng.step(60000, 200000, 10000);
    const third = rng.step(50000, 200000, 10000);
    const bills = drawBills(rng, [first, second, third]);
    const [oldest, middle] = bills;
    if (oldest === undefined || middle === undefined) return null;
    const barred = rng.bool();
    if (barred) oldest.day = { ...oldest.day, y: 2022 };
    const paid = first + rng.step(10000, second - first - 10000, 10000);
    const answer = first + second - paid;
    const total = first + second + third;
    // The slip of working from the newest bill: it must differ from the answer and leave something unpaid.
    const latestFirst = second - Math.max(0, paid - third);
    if (!barred && (latestFirst <= 0 || latestFirst === answer)) return null;
    return numericBody({
      prompt: rich(
        `${debtor} owes ${creditor} the three bills below.${barred ? ` Recovery of ${oldest.no} is barred by the law of limitation.` : ''} On ${PAYDAY}, ${debtor} pays ${rupees(paid)}. ${debtor} says nothing about which bill it is for, and ${creditor} makes no appropriation at any time. How much of ${middle.no} remains unpaid after this payment?`,
        [billsTable(rng, bills)],
      ),
      conventions: [ICA, 'Each bill fell due on its date.', 'No other circumstance shows which bill the payment is for.', WHOLE_ANSWER],
      hints: ['Neither party has appropriated, so which section applies?', 'Sort the bills by date first.'],
      working: [
        { title: 'Oldest bill first', text: `${rupees(paid)} - ${rupees(first)} = ${rupees(paid - first)} left after clearing ${oldest.no}` },
        { title: `Then ${middle.no}`, text: `${rupees(second)} - ${rupees(paid - first)} = ${rupees(answer)}` },
      ],
      explanation: `Under Section 61, where neither party appropriates, the payment discharges the debts in order of time${barred ? ', whether or not they are time-barred' : ''}.`,
      answer,
      errors: [
        barred
          ? err(second - paid, 'Skipped the time-barred bill.', 'Section 61 applies the payment in order of time whether or not a debt is barred by limitation.', true)
          : err(latestFirst, 'Applied the payment to the latest bill first.', 'Section 61 starts with the oldest debt.', true),
        err(total - paid, 'Gave the balance of all the bills.', 'The question asks about one bill.'),
        err(second, 'Left this bill untouched.', 'The payment is more than the oldest bill, so the surplus reaches this one.'),
      ],
    });
  },
  verify(q) {
    const bills = readBills(q.prompt.tables?.[0]);
    const [paid] = rupeesIn(q.prompt.text);
    const named = /How much of (Bill \d+) remains/.exec(q.prompt.text)?.[1];
    const [a, b] = bills;
    if (bills.length !== 3 || a === undefined || b === undefined || paid === undefined || b.no !== named) return false;
    let left = paid;
    const after = bills.map((x) => {
      const used = Math.min(left, x.amount);
      left -= used;
      return x.amount - used;
    });
    return near(q.answer, after[1] ?? NaN) && a.amount < paid && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: debts of equal standing

const EQUAL = 'The debts are of equal standing.';

export const numApproEqualTemplate: Template<NumericQuestion> = {
  ...meta('L05.num-appropriation-equal', 'c4', 'numeric', 'complex', 4),
  generate(rng): Body<NumericQuestion> | null {
    const { debtor, creditor } = pair(rng);
    const unit = 60000;
    const weights = [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9)];
    const per = 6000 * rng.int(2, 8);
    const sum = sumOf(weights);
    const paid = sum * per;
    const asked = rng.int(0, 2);
    const w = weights[asked] ?? 0;
    if (w * 3 === sum) return null; // an equal split would give the same answer
    const nos = rng.shuffle(BILL_NOS).slice(0, 3);
    const day: Day = { d: rng.int(2, 26), m: rng.int(2, 7), y: 2026 };
    const rows = nos.map((no, i) => [no, dayText(day), rupees((weights[i] ?? 0) * unit)]);
    const name = nos[asked] ?? '';
    const answer = w * per;
    const errors: CommonError<number>[] = [
      err(paid / 3, 'Divided the payment equally among the debts.', 'Section 61 applies it proportionately, by the size of each debt, not in equal slices.', true),
      err(w * unit - answer, 'Gave what remains of the bill.', 'The question asks how much of the payment goes to the bill.'),
      err(Math.min(paid, w * unit), 'Sent the whole payment to one bill.', 'No bill is older than another, so all share in the payment.'),
    ];
    return numericBody({
      prompt: rich(
        `${debtor} owes ${creditor} the three bills below, all of the same date and all due. On ${PAYDAY}, ${debtor} pays ${rupees(paid)}. Neither ${debtor} nor ${creditor} appropriates it to any bill. How much of the payment goes towards ${name}?`,
        [table(['Bill', 'Date', 'Amount'], rows)],
      ),
      conventions: [ICA, EQUAL, 'No other circumstance shows which bill the payment is for.', WHOLE_ANSWER],
      hints: ['If no debt is older than another, order of time cannot decide.', 'Each bill takes the fraction of the payment that it bears to the total debt.'],
      working: [
        { title: 'Total of the bills', text: rupees(sum * unit) },
        { title: `Share of ${name}`, text: `${rupees(paid)} × ${rupees(w * unit)} ÷ ${rupees(sum * unit)} = ${rupees(answer)}` },
      ],
      explanation: `Under Section 61, debts of equal standing are discharged proportionately: ${name} takes ${rupees(answer)}.`,
      answer,
      errors,
    });
  },
  verify(q) {
    const bills = readBills(q.prompt.tables?.[0]);
    const [paid] = rupeesIn(q.prompt.text);
    const name = /goes towards (Bill \d+)\?/.exec(q.prompt.text)?.[1];
    const bill = bills.find((b) => b.no === name);
    if (bills.length !== 3 || bill === undefined || paid === undefined || new Set(bills.map((b) => b.date)).size !== 1) return false;
    const total = sumOf(bills.map((b) => b.amount));
    return paid < total && near(q.answer * total, paid * bill.amount) && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c4: which rule applies

export const APPRO = {
  thatBill: 'To the bill for that exact sum, because the circumstances show that it was meant for it',
  named: 'To the bill named by {f}; {g} must follow that direction',
  barredYes: 'Yes: a creditor may apply it to any lawful debt actually due, even a time-barred one',
  notDueNo: 'No: a creditor may apply it only to a lawful debt actually due and payable',
  illegalNo: 'No: the debt from a wager is not a lawful debt',
  order: 'To the debts in order of time, the oldest first, whether or not it is time-barred',
  share: 'To the debts proportionately',
  discretion: 'To any bill that {g} chooses',
  barredNo: 'No: a time-barred debt can never be paid by appropriation',
  notDueYes: 'Yes: a creditor may apply it to any debt, due or not',
  illegalYes: 'Yes: a creditor may apply it to any debt owed by the same person',
  disputedNo: 'No: a creditor cannot apply it to a debt that is disputed',
  latest: 'To the latest debt first',
  eachEqual: 'To the debts in equal slices',
} as const;

const APPRO_SCENARIOS: McqScenario[] = [
  {
    id: 'exact',
    text: '{f} owes {g} several bills, and only one of them is for exactly {s}. It falls due today. Today {f} pays exactly {s} and says nothing about it. To which debt does the payment go?',
    answer: APPRO.thatBill,
    wrong: [
      err(APPRO.discretion, 'Went to the creditor’s choice too soon.', 'Section 60 applies only where no circumstances show the debt meant; here the exact sum and the date do.', true),
      err(APPRO.order, 'Went to order of time too soon.', 'The circumstances settle the debt under Section 59, so Section 61 is not reached.'),
      err(APPRO.share, 'Spread the payment across the debts.', 'Proportionate application is only for debts of equal standing when neither party appropriates.'),
    ],
    rule: 'Under Section 59, the debtor’s intention may be shown by the circumstances attending the payment, and the payment is then applied accordingly.',
  },
  {
    id: 'express',
    text: '{f} owes {g} three bills. {f} pays {t} with a covering letter naming the newest bill. {g} would rather clear the oldest bill. To which debt does the payment go?',
    answer: APPRO.named,
    wrong: [
      err(APPRO.discretion, 'Gave the creditor a choice despite the debtor’s direction.', 'Section 60 applies only where the debtor has not intimated.', true),
      err(APPRO.order, 'Applied order of time despite the direction.', 'Section 61 applies only where neither party appropriates.'),
      err(APPRO.share, 'Spread the payment across the debts.', 'The debtor’s direction governs the whole payment.'),
    ],
    rule: 'Under Section 59, where a debtor owing several debts makes a payment with express intimation of the debt to be discharged, the payment must be applied to that debt.',
  },
  {
    id: 'barred',
    text: '{f} owes {g} two debts: an old one whose recovery is barred by limitation and a recent one that is due. {f} pays {t} and says nothing, and nothing else shows which debt is meant. May {g} apply the money to the old debt?',
    answer: APPRO.barredYes,
    wrong: [
      err(APPRO.barredNo, 'Thought a time-barred debt cannot be paid off.', 'Section 60 lets the creditor apply it to a lawful debt whether or not recovery is barred.', true),
      err(APPRO.notDueNo, 'Took a time-barred debt to be not yet due.', 'The old debt is overdue; limitation stops a suit, not the appropriation.'),
      err(APPRO.notDueYes, 'Overstated the creditor’s choice.', 'A creditor can reach debts due and payable, not any debt at all.'),
    ],
    rule: 'Under Section 60, where the debtor has not intimated and no circumstances show the debt, the creditor may apply the payment to any lawful debt actually due and payable, whether or not its recovery is barred by limitation.',
  },
  {
    id: 'not-due',
    text: '{f} owes {g} a bill that is due now and another that falls due in six months. {f} pays {t} and says nothing, and nothing else shows which bill is meant. May {g} apply the money to the bill that falls due in six months?',
    answer: APPRO.notDueNo,
    wrong: [
      err(APPRO.notDueYes, 'Let the creditor reach a debt not yet due.', 'Section 60 is limited to a lawful debt actually due and payable.', true),
      err(APPRO.barredYes, 'Answered on a time-barred debt.', 'This bill is not barred; it is simply not due yet.'),
      err(APPRO.illegalNo, 'Treated the bill as unlawful.', 'The bill is lawful; it is just not yet due.'),
    ],
    rule: 'Under Section 60, the creditor’s choice extends only to a lawful debt actually due and payable.',
  },
  {
    id: 'wager',
    text: '{f} owes {g} for goods supplied, and also a sum lost on a bet between them. {f} pays {t} and says nothing, and nothing else shows which debt is meant. May {g} apply the money to the sum lost on the bet?',
    answer: APPRO.illegalNo,
    wrong: [
      err(APPRO.illegalYes, 'Let the creditor reach a debt that is not lawful.', 'Section 60 is limited to a lawful debt, and an agreement by way of wager is void.', true),
      err(APPRO.barredYes, 'Answered on a time-barred debt.', 'The bet is not time-barred; it was never a lawful debt.'),
      err(APPRO.notDueNo, 'Took the sum to be not yet due.', 'Timing is not the problem; the bet is void.'),
    ],
    rule: 'Under Section 60, the creditor’s choice extends only to a lawful debt, and an agreement by way of wager is void.',
  },
  {
    id: 'disputed',
    text: '{f} owes {g} for goods supplied, and {g} also claims a further bill that {f} disputes. {f} pays {t} and says nothing, and nothing else shows which debt is meant. May {g} apply the money to the disputed bill?',
    answer: APPRO.disputedNo,
    wrong: [
      err(APPRO.illegalYes, 'Let the creditor reach a debt that is in dispute.', 'The creditor’s choice under Section 60 does not extend to a disputed debt.', true),
      err(APPRO.barredYes, 'Answered on a time-barred debt.', 'The bill is not time-barred; the trouble is that the debt is denied.'),
      err(APPRO.notDueNo, 'Took the bill to be not yet due.', 'Timing is not the point; the debt itself is disputed.'),
    ],
    rule: 'Under Section 60, the creditor may apply a payment to any lawful debt actually due and payable, but not to a debt that is disputed.',
  },
  {
    id: 'neither',
    text: '{f} owes {g} several debts of different dates, one of them time-barred. {f} pays {t} and says nothing, {g} makes no appropriation, and nothing else shows which debt is meant. To which debt does the payment go?',
    answer: APPRO.order,
    wrong: [
      err(APPRO.latest, 'Started with the newest debt.', 'Section 61 follows order of time, oldest first.', true),
      err(APPRO.share, 'Spread the payment across the debts.', 'Proportionate application is for debts of equal standing, and these are of different dates.'),
      err(APPRO.eachEqual, 'Divided the payment equally.', 'Section 61 has no rule of equal slices.'),
    ],
    rule: 'Under Section 61, where neither party appropriates, the payment discharges the debts in order of time, whether or not they are barred by limitation.',
  },
  {
    id: 'equal',
    text: '{f} owes {g} two bills of the same date and of equal standing, of different amounts. {f} pays {t}, a sum less than the two together. Neither party appropriates it, and nothing else shows which bill is meant. To which debt does the payment go?',
    answer: APPRO.share,
    wrong: [
      err(APPRO.eachEqual, 'Divided the payment equally.', 'Section 61 divides it proportionately, by the size of each debt.', true),
      err(APPRO.discretion, 'Gave the creditor a late choice.', 'No appropriation was made, so the rule of Section 61 now decides.'),
      err(APPRO.latest, 'Looked for a latest debt.', 'The two bills are of the same date.'),
    ],
    rule: 'Under Section 61, debts of equal standing are discharged proportionately.',
  },
];

export const APPRO_KEY: Record<string, string> = {
  exact: APPRO.thatBill,
  express: APPRO.named,
  barred: APPRO.barredYes,
  'not-due': APPRO.notDueNo,
  wager: APPRO.illegalNo,
  disputed: APPRO.disputedNo,
  neither: APPRO.order,
  equal: APPRO.share,
};

export const mcqApproRuleTemplate = bankMcq({
  id: 'L05.mcq-appropriation-rule',
  conceptId: 'c4',
  difficulty: 'medium',
  ask: 'Choose the correct answer.',
  version: 2,
  scenarios: APPRO_SCENARIOS,
  key: APPRO_KEY,
  hints: ['Work down the ladder: the debtor’s direction or the circumstances (Section 59), then the creditor’s choice (Section 60), then the rule of law (Section 61).'],
});

const APPRO_TF: TfEntry[] = [
  {
    id: 'debtor-first',
    text: 'A debtor who owes several debts to the same creditor may, when paying, say which debt the money is for, and the creditor must apply it to that debt.',
    answer: true,
    reason: 'Under Section 59, a payment made with express intimation of the debt to be discharged must, if accepted, be applied to that debt.',
    mistake: 'Gave the first choice to the creditor.',
    why: 'The debtor chooses first, at the time of paying.',
  },
  {
    id: 'barred-ok',
    text: '{f} owes {g} a debt barred by limitation and another debt that is due. If {f} is silent and nothing shows which debt is meant, {g} may apply the payment to the barred debt.',
    answer: true,
    reason: 'Under Section 60, the creditor may apply the payment to any lawful debt actually due and payable, whether or not its recovery is barred by limitation.',
    mistake: 'Thought limitation stops the creditor’s appropriation.',
    why: 'Limitation bars the suit; Section 60 expressly allows the appropriation.',
  },
  {
    id: 'order-time',
    text: 'If neither {f} nor {g} appropriates a payment to any of several debts of different dates, the payment goes to the oldest debt first.',
    answer: true,
    reason: 'Under Section 61, where neither party appropriates, the payment discharges the debts in order of time.',
    mistake: 'Thought the payment is shared among all the debts.',
    why: 'Sharing is only for debts of equal standing.',
  },
  {
    id: 'equal-share',
    text: 'If {f} owes {g} debts of equal standing and neither party appropriates a payment, it is applied to each debt proportionately.',
    answer: true,
    reason: 'Under Section 61, debts of equal standing are discharged proportionately.',
    mistake: 'Divided the payment equally.',
    why: 'Each debt takes a share by its size.',
  },
  {
    id: 'creditor-first',
    text: 'Even when {f} tells {g} at the time of payment which debt the money is for, {g} may apply it to any other debt that is due.',
    answer: false,
    reason: 'Under Section 59, a payment made with express intimation of the debt to be discharged must, if accepted, be applied to that debt.',
    mistake: 'Gave the creditor the choice in every case.',
    why: 'The creditor’s choice arises only where the debtor has not intimated and no circumstances show the debt.',
  },
  {
    id: 'not-due-ok',
    text: 'If {f} says nothing when paying, and nothing shows which debt is meant, {g} may apply the money to a debt that is not yet due.',
    answer: false,
    reason: 'Under Section 60, the creditor may apply the payment only to a lawful debt actually due and payable.',
    mistake: 'Let the creditor reach a debt not yet due.',
    why: 'The Act limits the choice to debts actually due and payable.',
  },
  {
    id: 'barred-skip',
    text: 'If neither {f} nor {g} appropriates a payment, a debt barred by limitation is left out when the payment is applied in order of time.',
    answer: false,
    reason: 'Under Section 61, the payment discharges the debts in order of time, whether or not they are barred by limitation.',
    mistake: 'Skipped the time-barred debt.',
    why: 'Section 61 says expressly that a barred debt counts.',
  },
  {
    id: 'equal-slices',
    text: 'Debts of equal standing take equal rupee amounts of a payment that neither party has appropriated, whatever their sizes.',
    answer: false,
    reason: 'Under Section 61, debts of equal standing are discharged proportionately, so a larger debt takes more of the payment.',
    mistake: 'Divided the payment equally.',
    why: 'Each debt takes a share by its size.',
  },
];

export const APPRO_TF_KEY: Record<string, boolean> = {
  'debtor-first': true,
  'barred-ok': true,
  'order-time': true,
  'equal-share': true,
  'creditor-first': false,
  'not-due-ok': false,
  'barred-skip': false,
  'equal-slices': false,
};

export const tfApproTemplate = bankTf({
  id: 'L05.tf-appropriation',
  conceptId: 'c4',
  difficulty: 'medium',
  entries: APPRO_TF,
  key: APPRO_TF_KEY,
  hints: ['Sections 59, 60 and 61 work in that order: debtor, creditor, then the rule of law.'],
});

// ---------------------------------------------------------------- c4: case set

const SET_ID = 'L05.set-appropriation-case';
const SET_VERSION = 1;

export const APPRO_SET = {
  no: 'No, because that bill is not yet due and payable',
  yes: 'Yes, because a creditor may apply a payment to any debt',
  barred: 'No, because that bill is barred by limitation',
  wait: 'Yes, but only after the debtor agrees',
} as const;

const told = (d: string, c: string, no: string) => `Had ${d} told ${c} when paying that the money was for ${no}, ${c} would have had to apply it to that bill.`;
const free = (d: string, c: string, no: string) => `Had ${d} told ${c} when paying that the money was for ${no}, ${c} could still have applied it to the oldest bill.`;

export const setApproCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c4', 'set', 'complex', 5, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const { debtor: d, creditor: c } = pair(rng);
    const first = rng.step(50000, 150000, 10000);
    const second = first + rng.step(60000, 200000, 10000);
    const third = rng.step(60000, 200000, 10000);
    const [n1 = '', n2 = '', n3 = ''] = rng.shuffle(BILL_NOS);
    const paid = first + rng.step(10000, second - first - 10000, 10000);
    const rows = rng.shuffle([
      [n1, '12 May 2022', rupees(first), 'Barred by limitation'],
      [n2, '20 June 2026', rupees(second), 'Due'],
      [n3, '15 January 2027', rupees(third), 'Falls due on its date'],
    ]);
    const answer = first + second - paid;
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: 'L05', conceptId: 'c4', difficulty: 'complex' as const, conventions: [], hints: [], working: [] };
    const mcq = mcqBody(rng, {
      prompt: rich(`(a) May ${c} apply any of the money to ${n3}?`),
      conventions: [],
      hints: [],
      working: [],
      explanation: 'Section 60 allows a creditor to reach only a lawful debt actually due and payable.',
      correct: APPRO_SET.no,
      errors: [
        err(APPRO_SET.yes, 'Let the creditor reach a debt not yet due.', 'Section 60 is limited to a lawful debt actually due and payable.', true),
        err(APPRO_SET.barred, 'Mixed up the bills.', 'The bill asked about is the future one, and limitation is not its problem.'),
        err(APPRO_SET.wait, 'Added a condition the Act does not have.', 'The bill is simply not within Section 60 until it is due.'),
      ],
    });
    const num = numericBody({
      prompt: rich(`(b) ${c} applies the money first to ${n1} and the rest to ${n2}. How much of ${n2} remains unpaid?`),
      conventions: [WHOLE_ANSWER],
      hints: [],
      working: [],
      explanation: `${rupees(paid)} clears ${rupees(first)} of ${n1}, and the rest reduces ${n2} to ${rupees(answer)}.`,
      answer,
      errors: [
        err(second - paid, 'Skipped the time-barred bill.', 'Section 60 lets the creditor apply the money to the barred bill first, and the facts say it did.', true),
        err(first + second + third - paid, 'Gave the balance of all the bills.', 'The question asks about one bill.'),
      ],
    });
    if (mcq === null || num === null) return null;
    const truth = rng.bool();
    const statement = truth ? told(d, c, n2) : free(d, c, n2);
    const reason = 'Under Section 59, a payment made with express intimation of the debt to be discharged must, if accepted, be applied to that debt.';
    const tf: Omit<TfQuestion, 'id'> = {
      ...base,
      kind: 'tf',
      marks: 2,
      prompt: rich(`(c) ${TF_ASK}\n\n${statement}`),
      explanation: `${truth ? 'True' : 'False'}. ${reason}`,
      answer: truth,
      reason,
      errors: [truth ? err(false, 'Rejected a correct statement of the law.', reason, true) : err(true, 'Gave the creditor the choice despite the debtor’s direction.', reason, true)],
    };
    return {
      prompt: rich(
        `${d} owes ${c} the three bills below. On ${PAYDAY}, ${d} pays ${rupees(paid)} without saying which bill it is for, and nothing else shows which bill is meant. Answer each part.`,
        [table(['Bill', 'Date', 'Amount', 'Status'], rows)],
      ),
      conventions: [ICA, 'All three bills are lawful debts.'],
      hints: ['The debtor is silent, so Section 60 gives the creditor a choice, within limits.', 'Part (c) goes back to the first rule: what if the debtor had spoken?'],
      working: [{ title: 'Part (b)', text: `${rupees(paid)} - ${rupees(first)} = ${rupees(paid - first)}; ${rupees(second)} - ${rupees(paid - first)} = ${rupees(answer)}` }],
      explanation: 'Silence by the debtor gives the creditor a choice among lawful debts due and payable, time-barred ones included; a direction by the debtor would have bound the creditor.',
      items: [
        { ...base, ...mcq, id: id(1), kind: 'mcq', marks: 1 } as McqQuestion,
        { ...base, ...num, id: id(2), kind: 'numeric', marks: 2 } as NumericQuestion,
        { ...tf, id: id(3) } as TfQuestion,
      ],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const byStatus = (s: string) => rows.find((r) => r[3] === s);
    const barred = byStatus('Barred by limitation');
    const due = byStatus('Due');
    const future = byStatus('Falls due on its date');
    const [paid] = rupeesIn(q.prompt.text);
    const [a, b, c] = q.items;
    if (barred === undefined || due === undefined || future === undefined || paid === undefined) return false;
    if (a?.kind !== 'mcq' || b?.kind !== 'numeric' || c?.kind !== 'tf') return false;
    const first = rupeesIn(barred[2] ?? '')[0] ?? 0;
    const second = rupeesIn(due[2] ?? '')[0] ?? 0;
    const statement = c.prompt.text.split('\n\n')[1] ?? '';
    const verdict = /would have had to apply it/.test(statement) ? true : /could still have applied it/.test(statement) ? false : undefined;
    return (
      mcqOk(a, APPRO_SET.no) &&
      a.prompt.text.includes(future[0] ?? '?') &&
      near(b.answer, first + second - paid) &&
      verdict === c.answer &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const appropriationTemplates: Template[] = [numApproDebtorTemplate, numApproOrderTemplate, numApproEqualTemplate, mcqApproRuleTemplate, tfApproTemplate, setApproCaseTemplate];
