/**
 * L20 dishonour of a cheque under Sections 138 to 142 (c7) and notice of dishonour and compensation (c8).
 * Timelines are printed as a dated table; `verify` reads them back and recomputes by walking the calendar.
 * Every period comes from the facts module through L20.shared.ts.
 */
import type { CommonError, LongQuestion, McqQuestion, NumericQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  ACT,
  CAUSE_DAY,
  COMPLAINT_MONTHS,
  COMPLAINT_TEXT,
  COUNTING,
  DEPOSIT_PCT,
  ENDORSER_RATE,
  FINE_TIMES,
  FIRMS,
  INTERIM_PCT,
  LONG_MARKS,
  NOTICE_DAYS,
  PAY_DAYS,
  PEOPLE,
  S117_RATE,
  S138_PENALTY,
  S138_PERIODS,
  S143A_RULE,
  S148_RULE,
  TF_ASK,
  TOPIC,
  VALIDITY_MONTHS,
  VALIDITY_TEXT,
  WHOLE,
  addDays,
  addMonths,
  bankMcq,
  bankTf,
  err,
  fmt,
  longParts,
  mcqBody,
  mcqOk,
  meta,
  ordinalB,
  parseDay,
  plusDaysB,
  plusMonthsB,
  rupees,
  rupeesValue,
  sumOf,
  type Body,
  type McqScenario,
  type TfEntry,
  type Ymd,
} from './L20.shared';

const TL_CONVENTIONS = [ACT, S138_PERIODS, COUNTING, CAUSE_DAY];

// ---------------------------------------------------------------- the timeline

const EVENT = {
  cheque: 'Date of the cheque',
  presented: 'Cheque presented to the bank',
  info: 'Payee received the bank’s information of dishonour',
  sent: 'Notice of demand sent',
  received: 'Drawer received the notice of demand',
  filed: 'Complaint filed',
};

type EventKey = keyof typeof EVENT;

export interface Timeline {
  cheque: Ymd;
  presented: Ymd;
  info: Ymd;
  sent: Ymd;
  received: Ymd;
}

export function makeTimeline(rng: Rng): Timeline {
  const cheque: Ymd = { y: 2026, m: rng.int(1, 8), d: rng.int(1, 28) };
  const presented = addDays(cheque, rng.int(5, 40));
  const info = addDays(presented, rng.int(1, 5));
  const sent = addDays(info, rng.int(3, 20));
  const received = addDays(sent, rng.int(2, 6));
  return { cheque, presented, info, sent, received };
}

/** The steps as the law fixes them, worked from a timeline. */
export function deadlines(t: Pick<Timeline, 'cheque' | 'info' | 'received'>) {
  const lastPay = addDays(t.received, PAY_DAYS);
  const earliest = addDays(lastPay, 1);
  return { lastPresent: addMonths(t.cheque, VALIDITY_MONTHS), lastNotice: addDays(t.info, NOTICE_DAYS), lastPay, earliest, lastComplaint: addMonths(earliest, COMPLAINT_MONTHS) };
}

/** Route B: the same steps by walking the calendar. */
export function deadlinesB(t: Pick<Timeline, 'cheque' | 'info' | 'received'>) {
  const lastPay = plusDaysB(t.received, PAY_DAYS);
  const earliest = plusDaysB(lastPay, 1);
  return { lastPresent: plusMonthsB(t.cheque, VALIDITY_MONTHS), lastNotice: plusDaysB(t.info, NOTICE_DAYS), lastPay, earliest, lastComplaint: plusMonthsB(earliest, COMPLAINT_MONTHS) };
}

const HEAD = ['Date', 'Event'];

const rowsOf = (t: Partial<Record<EventKey, Ymd>>) =>
  (Object.keys(EVENT) as EventKey[]).flatMap((k) => {
    const d = t[k];
    return d === undefined ? [] : [[fmt(d), EVENT[k]]];
  });

function readRow(rows: string[][], k: EventKey): Ymd | undefined {
  return parseDay(rows.find((r) => r[1] === EVENT[k])?.[0]);
}

type Ask = 'present' | 'notice' | 'pay' | 'earliest' | 'complaint';

const ASK_TEXT: Record<Ask, string> = {
  present: 'What is the last date on which the cheque can be presented to the bank?',
  notice: 'What is the last date on which the payee can make the demand by notice?',
  pay: 'What is the last date on which the drawer can pay and avoid the offence?',
  earliest: 'What is the earliest date on which the payee can file a complaint?',
  complaint: 'What is the last date on which the payee can file a complaint?',
};

const ASK_ROWS: Record<Ask, (keyof Timeline)[]> = {
  present: ['cheque'],
  notice: ['cheque', 'presented', 'info'],
  pay: ['cheque', 'presented', 'info', 'sent', 'received'],
  earliest: ['cheque', 'presented', 'info', 'sent', 'received'],
  complaint: ['cheque', 'presented', 'info', 'sent', 'received'],
};

const pickRows = (t: Timeline, keys: (keyof Timeline)[]) => rowsOf(Object.fromEntries(keys.map((k) => [k, t[k]])) as Partial<Record<EventKey, Ymd>>);

function askAnswer(ask: Ask, d: ReturnType<typeof deadlines>): Ymd {
  return { present: d.lastPresent, notice: d.lastNotice, pay: d.lastPay, earliest: d.earliest, complaint: d.lastComplaint }[ask];
}

function askErrors(ask: Ask, t: Timeline): CommonError<string>[] {
  const d = deadlines(t);
  switch (ask) {
    case 'present':
      return [
        err(fmt(addMonths(t.cheque, VALIDITY_MONTHS + 1)), 'Added a month too many.', `The cheque is valid for ${VALIDITY_TEXT} from its date.`, true),
        err(fmt(addDays(d.lastPresent, -1)), 'Counted the date of the cheque as the first day.', 'The day a period starts from is left out.'),
        err(fmt(addDays(t.cheque, 90)), 'Counted each month as 30 days.', 'A period in months runs by the calendar.'),
        err(fmt(addDays(d.lastPresent, 1)), 'Went one day past the end.', 'The last valid day is the same date of the final month.'),
      ];
    case 'notice':
      return [
        err(fmt(addDays(t.presented, NOTICE_DAYS)), 'Counted from presentment.', `The ${NOTICE_DAYS} days run from the payee’s receipt of the bank’s information.`, true),
        err(fmt(addDays(d.lastNotice, -1)), 'Counted the day of receipt as the first day.', 'The day a period starts from is left out.'),
        err(fmt(addDays(t.cheque, NOTICE_DAYS)), 'Counted from the date of the cheque.', `The ${NOTICE_DAYS} days run from the bank’s information.`),
        err(fmt(addDays(d.lastNotice, PAY_DAYS)), 'Added the drawer’s payment period to the notice period.', 'The two periods are separate steps.'),
      ];
    case 'pay':
      return [
        err(fmt(addDays(t.sent, PAY_DAYS)), 'Counted from the day the notice was sent.', `The ${PAY_DAYS} days run from the drawer’s receipt of the notice.`, true),
        err(fmt(addDays(d.lastPay, -1)), 'Counted the day of receipt as the first day.', 'The day a period starts from is left out.'),
        err(fmt(addDays(t.received, NOTICE_DAYS)), 'Used the notice period.', `The drawer has ${PAY_DAYS} days to pay.`),
        err(fmt(addDays(t.info, PAY_DAYS)), 'Counted from the bank’s information.', `The ${PAY_DAYS} days run from receipt of the notice.`),
      ];
    case 'earliest':
      return [
        err(fmt(d.lastPay), 'Filed on the last day allowed for payment.', 'No offence is complete until the days for payment have ended, so that complaint is premature.', true),
        err(fmt(addDays(t.sent, PAY_DAYS + 1)), 'Counted from the day the notice was sent.', 'The days run from the drawer’s receipt of the notice.'),
        err(fmt(addDays(t.received, 1)), 'Did not wait for the days allowed for payment.', `The drawer has ${PAY_DAYS} days to pay after receiving the notice.`),
        err(fmt(addDays(t.received, NOTICE_DAYS + 1)), 'Used the notice period.', `The drawer has ${PAY_DAYS} days to pay.`),
      ];
    case 'complaint':
      return [
        err(fmt(addMonths(t.received, COMPLAINT_MONTHS)), 'Counted the month from receipt of the notice.', `The ${COMPLAINT_TEXT} runs from the cause of action, which arises after the days for payment end.`, true),
        err(fmt(addMonths(t.info, COMPLAINT_MONTHS)), 'Counted the month from the bank’s information.', 'It runs from the cause of action.'),
        err(fmt(addMonths(addDays(t.sent, PAY_DAYS + 1), COMPLAINT_MONTHS)), 'Counted from the day the notice was sent.', 'The days for payment run from the drawer’s receipt of the notice.'),
        err(fmt(addMonths(d.earliest, COMPLAINT_MONTHS + 1)), 'Added a month too many.', `The complaint must be made within ${COMPLAINT_TEXT}.`),
      ];
  }
}

const parties = (rng: Rng) => {
  const [drawer, payee] = rng.shuffle(PEOPLE) as [string, string];
  return { drawer, payee, amount: rng.step(50000, 900000, 5000) };
};

export const mcqTimelineTemplate: Template<McqQuestion> = {
  ...meta('L20.mcq-s138-timeline', 'c7', 'mcq', 'medium', 1, 2),
  generate(rng): Body<McqQuestion> | null {
    const { drawer, payee, amount } = parties(rng);
    const t = makeTimeline(rng);
    const ask = rng.pick<Ask>(['present', 'notice', 'pay', 'earliest', 'complaint']);
    const d = deadlines(t);
    const answer = askAnswer(ask, d);
    const returned = ask === 'present' ? '' : ' It was returned for insufficient funds.';
    const count = {
      present: `${fmt(t.cheque)} + ${VALIDITY_TEXT} of validity = ${fmt(answer)}`,
      notice: `${fmt(t.info)}, the bank’s information, + ${NOTICE_DAYS} days = ${fmt(answer)}`,
      pay: `${fmt(t.received)}, receipt of the notice, + ${PAY_DAYS} days = ${fmt(answer)}`,
      earliest: `${fmt(t.received)}, receipt of the notice, + ${PAY_DAYS} days = ${fmt(d.lastPay)}; the cause of action arises on the next day, ${fmt(answer)}`,
      complaint: `${fmt(t.received)}, receipt of the notice, + ${PAY_DAYS} days = ${fmt(d.lastPay)}; the cause of action arises on ${fmt(d.earliest)}; + ${COMPLAINT_TEXT} = ${fmt(answer)}`,
    }[ask];
    return mcqBody(rng, {
      prompt: rich(`${drawer} gave ${payee} a cheque of ${rupees(amount)} in payment of a debt.${returned} The dates so far are below. ${ASK_TEXT[ask]}`, [table(HEAD, pickRows(t, ASK_ROWS[ask]))]),
      conventions: TL_CONVENTIONS,
      hints: ['Find which event the period runs from.', 'Leave out that day when you count.'],
      working: [{ title: 'Count the period', text: `${count}.` }],
      explanation: `${count}.`,
      correct: fmt(answer),
      errors: askErrors(ask, t),
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const ask = (Object.keys(ASK_TEXT) as Ask[]).find((a) => q.prompt.text.endsWith(ASK_TEXT[a]));
    const cheque = readRow(rows, 'cheque');
    if (ask === undefined || cheque === undefined || q.conventions[0] !== ACT) return false;
    if (ask === 'present') return mcqOk(q, fmt(plusMonthsB(cheque, VALIDITY_MONTHS)));
    const info = readRow(rows, 'info');
    if (info === undefined) return false;
    if (ask === 'notice') return mcqOk(q, fmt(plusDaysB(info, NOTICE_DAYS)));
    const received = readRow(rows, 'received');
    if (received === undefined) return false;
    const b = deadlinesB({ cheque, info, received });
    return mcqOk(q, fmt(ask === 'pay' ? b.lastPay : ask === 'earliest' ? b.earliest : b.lastComplaint));
  },
};

// ---------------------------------------------------------------- amounts

type SumAsk = 'fine' | 'interim' | 'deposit';

export const numericS138SumsTemplate: Template<NumericQuestion> = {
  ...meta('L20.num-s138-sums', 'c7', 'numeric', 'medium', 2, 2),
  generate(rng): Body<NumericQuestion> {
    const { drawer, amount } = parties(rng);
    const ask = rng.pick<SumAsk>(['fine', 'interim', 'deposit']);
    const awarded = amount + rng.step(10000, 100000, 5000);
    const answer = ask === 'fine' ? amount * FINE_TIMES : ask === 'interim' ? (amount * INTERIM_PCT) / 100 : (awarded * DEPOSIT_PCT) / 100;
    const text = {
      fine: `${drawer} is convicted under Section 138 for a cheque of ${rupees(amount)}. What is the highest fine the court can impose?`,
      interim: `${drawer} faces a complaint under Section 138 for a cheque of ${rupees(amount)} and has pleaded not guilty. What is the most the trial court can order as interim compensation?`,
      deposit: `${drawer} was convicted under Section 138 for a cheque of ${rupees(amount)}; the trial court awarded compensation of ${rupees(awarded)}, and ${drawer} appeals. What is the least the appellate court can order to be deposited?`,
    }[ask];
    const rule = { fine: S138_PENALTY, interim: S143A_RULE, deposit: S148_RULE }[ask];
    const errors: CommonError<number>[] =
      ask === 'fine'
        ? [err(amount, 'Gave the amount of the cheque.', `The fine may extend to ${FINE_TIMES} times that amount.`, true), err((amount * INTERIM_PCT) / 100, 'Used the interim compensation limit.', 'That limit is for Section 143A.')]
        : ask === 'interim'
          ? [err(amount, 'Gave the whole amount of the cheque.', `Interim compensation cannot exceed ${INTERIM_PCT}% of it.`, true), err(amount * FINE_TIMES, 'Used the limit on the fine.', 'That limit applies on conviction under Section 138.')]
          : [err((amount * DEPOSIT_PCT) / 100, 'Took the percentage of the cheque.', 'Section 148 takes the percentage of the fine or compensation awarded.', true), err(awarded, 'Gave the whole compensation.', `The minimum deposit is ${DEPOSIT_PCT}% of it.`)];
    return {
      prompt: { text },
      conventions: [ACT, rule, WHOLE],
      hints: ['Find which section sets the limit.', 'Check what the percentage or multiple is applied to.'],
      working: [{ title: 'Apply the limit', text: `${rule} This gives ${rupees(answer)}.` }],
      explanation: `${rule} The answer is ${rupees(answer)}.`,
      unit: 'rupees',
      answer,
      tolerance: 0,
      display: rupees(answer),
      errors,
    };
  },
  verify(q) {
    const money = [...q.prompt.text.matchAll(/₹ [\d,]+/g)].map((m) => rupeesValue(m[0]));
    const [cheque, awarded] = money;
    if (cheque === undefined || q.conventions[0] !== ACT) return false;
    const expected = /highest fine/.test(q.prompt.text) ? cheque * FINE_TIMES : /interim compensation/.test(q.prompt.text) ? cheque * (INTERIM_PCT / 100) : (awarded ?? NaN) * (DEPOSIT_PCT / 100);
    return Math.abs(q.answer - expected) < 1e-6 && q.tolerance === 0 && q.display === rupees(q.answer) && q.errors.filter((e) => e.key === true).length === 1;
  },
};

// ---------------------------------------------------------------- true or false

const S138_STATEMENTS: TfEntry[] = [
  {
    id: 'arrangement',
    text: 'Section 138 also covers a cheque returned because it exceeds the amount arranged to be paid from the account by an agreement with the bank.',
    answer: true,
    reason: 'Section 138 names both grounds: funds insufficient to honour the cheque, and a cheque exceeding the amount arranged to be paid.',
    mistake: 'Thought only an empty account counts.',
    why: 'Both grounds are in the section.',
  },
  {
    id: 'presumption',
    text: 'Until the contrary is proved, the holder of a cheque is presumed to have received it for the discharge of a debt or other liability.',
    answer: true,
    reason: 'Section 139 raises this presumption in favour of the holder, and the drawer may rebut it.',
    mistake: 'Thought the holder must first prove the debt.',
    why: 'Section 139 shifts that burden.',
  },
  {
    id: 'magistrate',
    text: 'An offence under Section 138 is tried by a Metropolitan Magistrate or a Judicial Magistrate of the first class, and by no lower court.',
    answer: true,
    reason: 'Section 142 bars any court inferior to that of a Metropolitan Magistrate or a Judicial Magistrate of the first class.',
    mistake: 'Thought any criminal court can try it.',
    why: 'Section 142 sets the lowest court.',
  },
  {
    id: 'compound',
    text: 'An offence under the Act can be compounded, so the parties may settle it.',
    answer: true,
    reason: 'Section 147 makes every offence punishable under the Act compoundable.',
    mistake: 'Thought a cheque offence cannot be settled.',
    why: 'Section 147 allows compounding.',
  },
  {
    id: 'condone',
    text: `A court may take a complaint filed after the ${COMPLAINT_TEXT} allowed, if the complainant shows sufficient cause for the delay.`,
    answer: true,
    reason: 'The proviso to Section 142(1)(b) lets the court take cognizance after the period on sufficient cause.',
    mistake: 'Thought the period can never be extended.',
    why: 'The proviso allows it.',
  },
  {
    id: 'stop',
    text: 'A cheque given for a debt and returned because the drawer told the bank to stop payment can still lead to an offence under Section 138.',
    answer: true,
    reason: 'A stop-payment instruction does not take a cheque given for a debt outside Section 138, and the presumption in Section 139 still applies; the drawer may try to rebut it.',
    mistake: 'Thought a stop-payment instruction ends the matter.',
    why: 'The courts treat a return on stop-payment instructions as within Section 138.',
  },
  {
    id: 'post-dated',
    text: `The ${VALIDITY_TEXT} for presenting a post-dated cheque run from the date the cheque bears.`,
    answer: true,
    reason: 'A post-dated cheque is treated as drawn on the date it bears, so the period for presenting it runs from that date.',
    mistake: 'Counted from the day the cheque was handed over.',
    why: 'Until the date it bears, a post-dated cheque is not yet payable.',
  },
  {
    id: 'stop-escape',
    text: '{p}, who gave {q} a cheque of {amt} for a debt, cannot be charged under Section 138 once {p} has told the bank to stop payment.',
    answer: false,
    reason: 'A stop-payment instruction does not take a cheque given for a debt outside Section 138, and Section 139 presumes the debt until the drawer proves otherwise.',
    mistake: 'Thought a stop-payment instruction is a complete defence.',
    why: 'The drawer cannot avoid the section merely by stopping the cheque.',
  },
  {
    id: 'post-dated-handed',
    text: `The ${VALIDITY_TEXT} for presenting a post-dated cheque run from the day it was handed to the payee.`,
    answer: false,
    reason: 'A post-dated cheque is treated as drawn on the date it bears, so the period runs from that date.',
    mistake: 'Counted from the day the cheque was handed over.',
    why: 'The period runs from the date on the cheque.',
  },
  {
    id: 'gift',
    text: '{p} gave {q} a cheque of {amt} purely as a gift, and it was returned for insufficient funds. {p} has committed an offence under Section 138.',
    answer: false,
    reason: 'Section 138 applies only to a cheque given for a legally enforceable debt or other liability, and a gift is neither.',
    mistake: 'Thought every bounced cheque is an offence.',
    why: 'The Explanation to Section 138 limits it to a legally enforceable debt or other liability.',
  },
  {
    id: 'oral',
    text: 'The demand for payment by {q}, the payee of a dishonoured cheque, may be made orally.',
    answer: false,
    reason: 'Proviso (b) to Section 138 requires the demand to be made by a notice in writing.',
    mistake: 'Applied the general rule for notice of dishonour.',
    why: 'The Section 138 demand must be in writing.',
  },
  {
    id: 'no-reason',
    text: 'It is a defence to a Section 138 charge that {p}, the drawer, had no reason to believe the cheque would be dishonoured.',
    answer: false,
    reason: 'Section 140 says that this is no defence in a prosecution under Section 138.',
    mistake: 'Thought honest belief is a defence.',
    why: 'Section 140 removes that defence.',
  },
  {
    id: 'anyone',
    text: 'A court may take cognizance of a Section 138 offence on a complaint by any person who knows of the dishonour.',
    answer: false,
    reason: 'Section 142 allows cognizance only on a written complaint by the payee or the holder in due course.',
    mistake: 'Treated it as open to anyone.',
    why: 'Only the payee or the holder in due course can complain.',
  },
  {
    id: 'early',
    text: 'A complaint filed on the last of the days allowed to the drawer for payment is in time.',
    answer: false,
    reason: 'The offence is complete only when those days have ended without payment, so a complaint filed before then is premature.',
    mistake: 'Filed before the cause of action arose.',
    why: 'Until the days end the drawer can still pay.',
  },
];

const S138_VERDICTS: Record<string, boolean> = { arrangement: true, presumption: true, magistrate: true, compound: true, condone: true, stop: true, 'post-dated': true, 'stop-escape': false, 'post-dated-handed': false, gift: false, oral: false, 'no-reason': false, anyone: false, early: false };

export const tfS138Template: Template<TfQuestion> = bankTf({
  id: 'L20.tf-s138',
  conceptId: 'c7',
  difficulty: 'medium',
  entries: S138_STATEMENTS,
  key: S138_VERDICTS,
  conventions: [S138_PERIODS],
  version: 2,
  hints: ['Sections 138 to 142 set the offence, the presumption, the defences barred, company liability and the complaint.'],
});

// ---------------------------------------------------------------- when Section 138 applies

const APPLIES_SCENARIOS: McqScenario[] = [
  {
    id: 'stop',
    text: '{p} owed {q} {amt} and gave {q} a cheque for it. {p} then told the bank to stop payment, and the bank returned the cheque unpaid. {q} gave notice in time and {p} did not pay.',
    answer: 'Yes, because a stop-payment instruction does not take a cheque given for a debt outside the section',
    wrong: [
      err('No, because the cheque was returned on the drawer’s instruction and not for want of funds', 'Read the two grounds too narrowly.', 'A return on stop-payment instructions is treated as within the section, and Section 139 presumes the debt.', true),
      err('No, because a stopped cheque is cancelled', 'Thought a stop order ends the cheque.', 'It stops the bank paying; it does not end the drawer’s liability.'),
      err('No, because the drawer changed the instruction before presentment', 'Thought a change of mind is a defence.', 'A change of mind after issuing the cheque is no answer.'),
    ],
    rule: 'Once a cheque is issued for a debt, Section 139 presumes the debt, and a later stop-payment instruction does not by itself take the cheque outside Section 138.',
  },
  {
    id: 'post-dated',
    text: 'On 10 June 2026 {p} handed {q} a cheque of {amt} dated 20 September 2026 for a debt. {q} presented it on 12 December 2026. It was returned for insufficient funds, notice was given in time and {p} did not pay.',
    answer: 'Yes, because a post-dated cheque is treated as drawn on the date it bears',
    wrong: [
      err('No, because the cheque was presented more than the period of validity after it was handed over', 'Counted from the day it was handed over.', 'The period runs from the date the cheque bears.', true),
      err('No, because a post-dated cheque is not a cheque at all', 'Thought post-dating destroys the cheque.', 'It becomes payable on the date it bears.'),
      err('No, because a post-dated cheque cannot be for a debt', 'Thought post-dating shows there is no debt.', 'A cheque for an existing debt can be post-dated.'),
    ],
    rule: 'A post-dated cheque is treated as drawn on the date it bears, so the period of validity runs from 20 September 2026 and 12 December 2026 is within it.',
  },
  {
    id: 'gift',
    text: '{p} gave {q} a cheque of {amt} as a wedding gift. It was returned for insufficient funds, {q} gave notice in time and {p} did not pay.',
    answer: 'No, because a gift is not a legally enforceable debt or other liability',
    wrong: [
      err('Yes, because every cheque returned unpaid is an offence', 'Thought every bounced cheque is an offence.', 'The cheque must be for a legally enforceable debt or other liability.', true),
      err('Yes, because Section 139 cannot be rebutted', 'Treated the presumption as final.', 'The presumption is rebuttable, and here the facts show a gift.'),
      err('Yes, because the payee gave notice in time', 'Stopped at the notice.', 'Notice is one condition; the debt is another.'),
    ],
    rule: 'The Explanation to Section 138 requires a legally enforceable debt or other liability, and a gift is neither.',
  },
  {
    id: 'illegal',
    text: '{p} gave {q} a cheque of {amt} as the stake on an unlawful bet that {p} lost. It was returned for insufficient funds, {q} gave notice in time and {p} did not pay.',
    answer: 'No, because the cheque was not for a legally enforceable debt',
    wrong: [
      err('Yes, because the cheque was given for a real loss', 'Treated a moral obligation as a debt.', 'A sum due on an illegal consideration is not legally enforceable.', true),
      err('Yes, because the drawer signed it knowingly', 'Stopped at the signature.', 'The nature of the debt decides it.'),
      err('Yes, because the cheque was presented in time', 'Stopped at presentment.', 'Presentment in time does not supply a legally enforceable debt.'),
    ],
    rule: 'The Explanation to Section 138 requires a legally enforceable debt or other liability; a cheque for an illegal consideration or a mere moral obligation falls outside it.',
  },
  {
    id: 'honest-belief',
    text: '{p} gave {q} a cheque of {amt} for goods, expecting a customer’s payment to reach the account first. The customer’s payment failed and the cheque was returned for insufficient funds. {q} gave notice in time and {p} did not pay.',
    answer: 'Yes, because having no reason to expect dishonour is no defence',
    wrong: [
      err('No, because {p} honestly expected the funds to arrive', 'Thought honest belief is a defence.', 'Section 140 removes that defence.', true),
      err('No, because the failure was the customer’s fault', 'Blamed a third person.', 'The drawer answers for the cheque.'),
      err('No, because the drawer needs a dishonest intention', 'Looked for a guilty intention.', 'Section 140 says the drawer’s belief at the time of issue is no defence.'),
    ],
    rule: 'Section 140: it is no defence that the drawer had no reason to believe, when issuing the cheque, that it might be dishonoured.',
  },
  {
    id: 'stale',
    text: `{p} gave {q} a cheque of {amt} for a debt. {q} presented it one week after its ${VALIDITY_TEXT} of validity had ended, and the bank returned it.`,
    answer: 'No, because the cheque was not presented within its validity',
    wrong: [
      err('Yes, because the debt is still owed', 'Stopped at the debt.', 'Presentment within the validity is a separate condition.', true),
      err('Yes, because the delay was only one week', 'Thought a short delay does not matter.', 'The validity period has no margin.'),
      err('Yes, because the payee can present a cheque at any time', 'Ignored the validity of the cheque.', 'The proviso to Section 138 requires presentment within its validity.'),
    ],
    rule: 'Proviso (a) to Section 138 requires presentment within the validity of the cheque; the debt may still be recovered by a suit, but no offence arises.',
  },
];

const APPLIES_KEY: Record<string, string> = {
  stop: 'Yes, because a stop-payment instruction does not take a cheque given for a debt outside the section',
  'post-dated': 'Yes, because a post-dated cheque is treated as drawn on the date it bears',
  gift: 'No, because a gift is not a legally enforceable debt or other liability',
  illegal: 'No, because the cheque was not for a legally enforceable debt',
  'honest-belief': 'Yes, because having no reason to expect dishonour is no defence',
  stale: 'No, because the cheque was not presented within its validity',
};

export const mcqS138AppliesTemplate = bankMcq({
  id: 'L20.mcq-s138-applies',
  conceptId: 'c7',
  difficulty: 'medium',
  ask: 'Can the drawer be charged under Section 138?',
  scenarios: APPLIES_SCENARIOS,
  key: APPLIES_KEY,
  conventions: [S138_PERIODS],
  hints: ['Was the cheque for a legally enforceable debt or other liability?', 'Was it presented in time, and is the reason offered a defence at all?'],
});

// ---------------------------------------------------------------- the case set: company or LLP drawer

const SET_ID = 'L20.set-cheque-case';
const SET_VERSION = 2;

type Drawer = 'company' | 'llp';

export const setChequeCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c7', 'set', 'complex', 7, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const [officer, sleeper, payee] = rng.shuffle(PEOPLE) as [string, string, string];
    const firm = rng.pick(FIRMS);
    const type = rng.pick<Drawer>(['company', 'llp']);
    const entity = type === 'company' ? `${firm} Private Limited` : `${firm} LLP`;
    const role = type === 'company' ? 'director' : 'designated partner';
    const amount = rng.step(100000, 900000, 5000);
    const t = makeTimeline(rng);
    const d = deadlines(t);
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const base = { templateId: SET_ID, topicId: TOPIC, conceptId: 'c7', difficulty: 'complex' as const, conventions: TL_CONVENTIONS, hints: [], working: [] };

    const dateItem = (n: number, ask: Ask): McqQuestion => {
      const answer = askAnswer(ask, d);
      return { ...base, id: id(n), kind: 'mcq', marks: 1, prompt: { text: ASK_TEXT[ask] }, explanation: `The answer is ${fmt(answer)}.`, ...mcqFromErrors(rng, fmt(answer), askErrors(ask, t)) };
    };

    const filedKind = rng.pick(['in', 'in', 'late', 'early']);
    const filed = filedKind === 'in' ? addDays(d.earliest, rng.int(0, 25)) : filedKind === 'late' ? addDays(d.lastComplaint, rng.int(1, 8)) : addDays(t.received, rng.int(6, PAY_DAYS));
    const inTime = filedKind === 'in';
    const complaintItem: TfQuestion = {
      ...base,
      id: id(4),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\nA complaint filed by ${payee} on ${fmt(filed)} is within the time allowed.` },
      explanation: `${inTime ? 'True' : 'False'}. The time for a complaint runs from ${fmt(d.earliest)} to ${fmt(d.lastComplaint)}.`,
      answer: inTime,
      reason: `The cause of action arises on ${fmt(d.earliest)}, and the complaint must be filed from that day up to ${fmt(d.lastComplaint)}.`,
      errors: [
        filedKind === 'early'
          ? err(true, 'Filed before the cause of action arose.', 'The days allowed for payment have not yet ended, so the complaint is premature.', true)
          : filedKind === 'late'
            ? err(true, 'Counted the time too generously.', `The ${COMPLAINT_TEXT} ended on ${fmt(d.lastComplaint)}.`, true)
            : err(false, 'Counted the time too strictly.', 'The date falls between the two limits.', true),
      ],
    };

    const inCharge = rng.bool();
    const person = inCharge ? officer : sleeper;
    const officerItem: TfQuestion = {
      ...base,
      id: id(5),
      kind: 'tf',
      marks: 2,
      prompt: {
        text: `${TF_ASK}\n\n${inCharge ? `${officer}, the ${role} in charge of and responsible to ${entity} for its business when the offence was committed, can be proceeded against along with ${entity}.` : `${sleeper} is liable for the offence simply because of being a ${role} of ${entity}, though ${sleeper} was never in charge of its business.`}`,
      },
      explanation: `${inCharge ? 'True' : 'False'}. Section 141 reaches the body corporate and those in charge of and responsible for its business.`,
      answer: inCharge,
      reason: inCharge
        ? `Section 141 makes every person in charge of, and responsible to, the ${type === 'company' ? 'company' : 'body corporate'} for its business guilty along with it, unless the offence was committed without that person’s knowledge or despite all due diligence.`
        : `Section 141 reaches a person who was in charge of, and responsible for, the business, so holding the position of ${role} alone is not enough.`,
      errors: [inCharge ? err(false, 'Thought only the entity can be liable.', 'Section 141 reaches those in charge as well.', true) : err(true, 'Treated the position alone as enough.', 'The person must have been in charge of the business.', true)],
    };

    return {
      prompt: rich(`${entity} gave ${payee} a cheque of ${rupees(amount)}, signed by ${officer} as its ${role}, in payment for goods. ${sleeper} is another ${role} of ${entity}. The cheque was returned for insufficient funds, and the sum has not been paid. Read the dates below and answer every part.`, [table(HEAD, pickRows(t, ['cheque', 'presented', 'info', 'sent', 'received']))]),
      conventions: TL_CONVENTIONS,
      hints: ['Find the event each period runs from.', 'Section 141 applies to a body corporate, and to a firm, as it does to a company.'],
      working: [
        { title: 'Part 1', text: `Last date for the notice: ${fmt(d.lastNotice)}.` },
        { title: 'Part 2', text: `Earliest date for a complaint: ${fmt(d.earliest)}.` },
        { title: 'Part 3', text: `Last date for a complaint: ${fmt(d.lastComplaint)}.` },
        { title: 'Part 4', text: `${fmt(filed)} ${inTime ? 'falls between' : 'does not fall between'} those two dates.` },
        { title: 'Part 5', text: `${person}: ${inCharge ? 'in charge of the business, so within Section 141.' : 'not in charge of the business, so outside Section 141.'}` },
      ],
      explanation: 'The periods run in order from the bank’s information, to the notice, to the days for payment, to the complaint; Section 141 then reaches the entity and those in charge of its business.',
      items: [dateItem(1, 'notice'), dateItem(2, 'earliest'), dateItem(3, 'complaint'), complaintItem, officerItem],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const cheque = readRow(rows, 'cheque');
    const info = readRow(rows, 'info');
    const received = readRow(rows, 'received');
    const [a, b, c, e, f] = q.items;
    if (cheque === undefined || info === undefined || received === undefined || q.items.length !== 5) return false;
    if (a?.kind !== 'mcq' || b?.kind !== 'mcq' || c?.kind !== 'mcq' || e?.kind !== 'tf' || f?.kind !== 'tf') return false;
    const d = deadlinesB({ cheque, info, received });
    const filed = parseDay(/filed by .+ on (.+) is within/.exec(e.prompt.text)?.[1]);
    if (filed === undefined) return false;
    const inTime = ordinalB(filed) >= ordinalB(d.earliest) && ordinalB(filed) <= ordinalB(d.lastComplaint);
    const proceeds = /can be proceeded against along with/.test(f.prompt.text);
    const onlyPosition = /simply because of being a/.test(f.prompt.text);
    return (
      proceeds !== onlyPosition &&
      f.answer === proceeds &&
      e.answer === inTime &&
      mcqOk(a, fmt(d.lastNotice)) &&
      mcqOk(b, fmt(d.earliest)) &&
      mcqOk(c, fmt(d.lastComplaint)) &&
      sumOf(q.items.map((x) => x.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- the long answer

type LongCase = 'in-time' | 'late-notice' | 'premature';

const STEP1 = `Section 138 makes the dishonour of a cheque given for a legally enforceable debt an offence if the cheque is presented within its validity, the payee demands payment by written notice within ${NOTICE_DAYS} days of the bank’s information, and the drawer fails to pay within ${PAY_DAYS} days of receiving the notice. Under Section 142 the complaint must be made within ${COMPLAINT_TEXT} of the cause of action.`;

export const longS138Template: Template<LongQuestion> = {
  ...meta('L20.long-s138', 'c7', 'long', 'complex', 7, 2),
  generate(rng): Body<LongQuestion> | null {
    const { drawer, payee, amount } = parties(rng);
    const c = rng.pick<LongCase>(['in-time', 'late-notice', 'premature']);
    const t = makeTimeline(rng);
    const gap = rng.int(2, 6);
    const limit = addDays(t.info, NOTICE_DAYS);
    if (c === 'late-notice') {
      t.sent = addDays(limit, rng.int(1, 4));
      t.received = addDays(t.sent, gap);
    }
    const d = deadlines(t);
    const filed = c === 'premature' ? addDays(t.received, rng.int(6, PAY_DAYS)) : addDays(d.earliest, rng.int(0, 10));
    const newSent = c === 'late-notice' ? addDays(limit, -rng.int(1, 3)) : addDays(limit, rng.int(1, 4));
    const newReceived = addDays(newSent, gap);
    const newFiled = addDays(d.earliest, rng.int(0, 10));
    const ask =
      c === 'premature'
        ? `the complaint had been filed on ${fmt(newFiled)}`
        : `the notice had been sent on ${fmt(newSent)} and received on ${fmt(newReceived)}`;
    const facts: Record<LongCase, string> = {
      'in-time': `The notice went out within ${NOTICE_DAYS} days of ${fmt(t.info)}, ${drawer} did not pay within ${PAY_DAYS} days of ${fmt(t.received)}, and ${fmt(filed)} falls between ${fmt(d.earliest)} and ${fmt(d.lastComplaint)}.`,
      'late-notice': `The last date for the notice was ${fmt(limit)}, but it was sent only on ${fmt(t.sent)}, so a condition of Section 138 was not met.`,
      premature: `The days for payment ran up to ${fmt(d.lastPay)}. The complaint was filed on ${fmt(filed)}, before the cause of action arose.`,
    };
    const yes = 'The complaint is maintainable.';
    const no = 'The complaint is not maintainable.';
    const vFacts: Record<LongCase, string> = {
      'in-time': `The last date for the notice was ${fmt(limit)}, so a notice sent on ${fmt(newSent)} is too late, and a condition of Section 138 is not met.`,
      'late-notice': `A notice sent on ${fmt(newSent)} is within ${NOTICE_DAYS} days of the information, and ${fmt(filed)} is within the time counted from receipt on ${fmt(newReceived)}.`,
      premature: `${fmt(newFiled)} falls between ${fmt(d.earliest)} and ${fmt(d.lastComplaint)}, so the complaint is in time.`,
    };
    const conclusion = c === 'in-time' ? yes : no;
    const vConclusion = c === 'in-time' ? 'The complaint would not be maintainable.' : 'The complaint would be maintainable.';
    const steps = [STEP1, facts[c], conclusion, vFacts[c], vConclusion];
    return {
      prompt: rich(`${drawer} gave ${payee} a cheque of ${rupees(amount)} in repayment of a loan. It was returned for insufficient funds, and ${drawer} has paid nothing. The dates are below.\n\n(a) Is the complaint under Section 138 maintainable?\n(b) What would be your answer if ${ask}, other facts being the same?`, [table(HEAD, rowsOf({ ...t, filed }))]),
      conventions: TL_CONVENTIONS,
      hints: ['Check each condition of Section 138 in order.', 'Then check the complaint against the cause of action.'],
      ...longParts(steps),
      explanation: `On the facts given: ${conclusion} On the changed facts: ${vConclusion}`,
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const cheque = readRow(rows, 'cheque');
    const info = readRow(rows, 'info');
    const sent = readRow(rows, 'sent');
    const received = readRow(rows, 'received');
    const filed = readRow(rows, 'filed');
    if (cheque === undefined || info === undefined || sent === undefined || received === undefined || filed === undefined) return false;
    const judge = (s: Ymd, r: Ymd, f: Ymd) => {
      const b = deadlinesB({ cheque, info, received: r });
      return ordinalB(s) <= ordinalB(b.lastNotice) && ordinalB(f) >= ordinalB(b.earliest) && ordinalB(f) <= ordinalB(b.lastComplaint);
    };
    const base = judge(sent, received, filed);
    const vn = /the notice had been sent on (.+) and received on (.+), other facts/.exec(q.prompt.text);
    const vc = /the complaint had been filed on (.+), other facts/.exec(q.prompt.text);
    const newSent = parseDay(vn?.[1]);
    const newReceived = parseDay(vn?.[2]);
    const newFiled = parseDay(vc?.[1]);
    let changed: boolean;
    if (newSent !== undefined && newReceived !== undefined) changed = judge(newSent, newReceived, filed);
    else if (newFiled !== undefined) changed = judge(sent, received, newFiled);
    else return false;
    return (
      q.conventions[0] === ACT &&
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      q.steps[0]?.text.startsWith('Provision: Section 138') === true &&
      q.steps[2]?.text === `Conclusion: ${base ? 'The complaint is maintainable.' : 'The complaint is not maintainable.'}` &&
      q.steps[4]?.text === `Variation conclusion: ${changed ? 'The complaint would be maintainable.' : 'The complaint would not be maintainable.'}` &&
      sumOf(q.steps.map((s) => s.marks)) === q.marks
    );
  },
};

// ---------------------------------------------------------------- c8: notice of dishonour

const NOTICE_SCENARIOS: McqScenario[] = [
  {
    id: 'maker',
    text: 'A promissory note of {amt} made by {p} is dishonoured at maturity. {q}, the holder, gives {p} no notice of dishonour and sues {p}.',
    answer: 'The claim stands, because notice need not be given to the maker of a note',
    wrong: [
      err('The claim fails, because notice must be given to every party', 'Thought every party needs notice.', 'Section 93 does not require notice to the maker of a dishonoured note.', true),
      err('The claim fails, because notice must be in writing', 'Thought a note needs written notice.', 'The maker needs none at all.'),
      err('The claim fails, because the note must first be noted', 'Thought noting is compulsory.', 'Noting is not a condition of suing the maker.'),
    ],
    rule: 'Section 93: notice of dishonour need not be given to the maker of a dishonoured promissory note, or to the drawee or acceptor of a dishonoured bill or cheque.',
  },
  {
    id: 'endorser',
    text: 'A bill of {amt} accepted by {p} is dishonoured at maturity. {q}, the holder, gives notice to nobody, and sues {r}, an earlier endorser.',
    answer: 'The claim against {r} fails, because {r} was given no notice of dishonour',
    wrong: [
      err('The claim against {r} stands, because endorsers are always liable', 'Forgot the need for notice.', 'Section 93 requires notice to any party the holder wants to hold liable, and an endorser is such a party.', true),
      err('The claim against {r} stands, because the acceptor needs no notice', 'Applied the acceptor’s rule to an endorser.', 'That rule covers only the acceptor.'),
      err('The claim against {r} stands, because {r} must have known the due date', 'Thought knowledge of the date is enough.', 'The Act requires notice of the dishonour itself.'),
    ],
    rule: 'Section 93: the holder must give notice of dishonour to every other party to be held liable; a party not given notice is discharged unless an exception applies.',
  },
  {
    id: 'countermand',
    text: '{p} drew a cheque of {amt} in favour of {q}, then told the bank to stop payment. The bank refused payment, and {q} gave {p} no notice of dishonour.',
    answer: 'The claim stands, because a drawer who countermands payment needs no notice',
    wrong: [
      err('The claim fails, because the drawer is entitled to notice', 'Overlooked the exception.', 'Section 98 removes the need for notice where the drawer has countermanded payment.', true),
      err('The claim fails, because the stop order cancelled the cheque', 'Thought a stop order ends the debt.', 'It stops the bank paying, not the drawer’s liability.'),
      err('The claim fails, because the bank must give the notice', 'Put the duty on the bank.', 'Notice is the holder’s step, and here none is needed.'),
    ],
    rule: 'Section 98: no notice is necessary where the drawer has countermanded payment.',
  },
  {
    id: 'promise',
    text: 'A bill of {amt} is dishonoured. {q}, the holder, gives no notice. {r}, an endorser who knows all the facts, then unconditionally promises to pay the amount.',
    answer: 'The claim against {r} stands, because the promise made notice unnecessary',
    wrong: [
      err('The claim against {r} fails, because no notice was given', 'Overlooked the exception.', 'Section 98 removes the need for notice where the party, knowing the facts, unconditionally promises to pay.', true),
      err('The claim against {r} fails, because a promise needs fresh consideration', 'Thought a fresh contract is needed.', 'Section 98 needs no consideration here.'),
      err('The claim against {r} fails, because only the acceptor can promise to pay', 'Limited the rule to the acceptor.', 'The rule covers any party entitled to notice.'),
    ],
    rule: 'Section 98: no notice is necessary where the party entitled to it, knowing the facts, unconditionally promises to pay the amount due.',
  },
  {
    id: 'oral-notice',
    text: 'A bill of {amt} is dishonoured. {q}, the holder, tells {r}, an endorser, by telephone that same day that the bill was dishonoured and that {r} will be held liable.',
    answer: 'The notice is good, because it may be oral and it states the dishonour and the liability',
    wrong: [
      err('The notice is bad, because it must be in writing', 'Applied the Section 138 rule.', 'Section 94 allows notice of dishonour to be oral or in writing.', true),
      err('The notice is bad, because it must go by registered post', 'Thought registered post is needed.', 'Section 94 fixes no particular form.'),
      err('The notice is bad, because it must come from a lawyer', 'Thought a lawyer must send it.', 'The holder may give it.'),
    ],
    rule: 'Section 94: notice may be oral or written and in any form, but must tell the party that the instrument has been dishonoured, how, and that the party will be held liable.',
  },
];

const NOTICE_KEY: Record<string, string> = {
  maker: 'The claim stands, because notice need not be given to the maker of a note',
  endorser: 'The claim against {r} fails, because {r} was given no notice of dishonour',
  countermand: 'The claim stands, because a drawer who countermands payment needs no notice',
  promise: 'The claim against {r} stands, because the promise made notice unnecessary',
  'oral-notice': 'The notice is good, because it may be oral and it states the dishonour and the liability',
};

export const mcqNoticeDishonourTemplate = bankMcq({
  id: 'L20.mcq-notice-of-dishonour',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: 'Which statement is correct?',
  scenarios: NOTICE_SCENARIOS,
  key: NOTICE_KEY,
  hints: ['Who is the party, and is that party entitled to notice?', 'Section 98 lists when notice is unnecessary.'],
});

// ---------------------------------------------------------------- c8: compensation

export const numericCompensationTemplate: Template<NumericQuestion> = {
  ...meta('L20.num-compensation', 'c8', 'numeric', 'medium', 3, 2),
  generate(rng): Body<NumericQuestion> {
    const [holder, endorser, prior] = rng.shuffle(PEOPLE) as [string, string, string];
    const face = rng.step(40000, 400000, 2000);
    const noting = rng.step(200, 1800, 200);
    const paid = face + noting;
    const months2 = rng.pick([2, 4, 6, 8, 10]);
    const expenses = rng.step(300, 1500, 100);
    const interest = (paid * ENDORSER_RATE * months2) / 1200;
    const total = paid + interest + expenses;
    return {
      prompt: rich(`A bill was dishonoured at maturity. ${endorser}, an endorser, paid ${holder}, the holder, the amount due with the noting charges. ${endorser} now claims from ${prior}, an earlier endorser, who is liable to ${endorser}. How much can ${endorser} recover from ${prior}?`, [
        table(
          ['Item', 'Detail'],
          [
            ['Amount of the bill', rupees(face)],
            ['Noting charges paid', rupees(noting)],
            ['Other expenses caused by the dishonour and payment', rupees(expenses)],
            ['Months from payment to realisation', String(months2)],
          ],
        ),
      ]),
      conventions: [ACT, S117_RATE, 'Interest is simple, on the amount paid to the holder, for the whole months stated.', WHOLE],
      hints: ['Start from what the endorser actually paid: the bill and the noting charges.', 'Add interest on that sum, then the other expenses.'],
      working: [
        { title: 'Amount paid', text: `${rupees(face)} + ${rupees(noting)} = ${rupees(paid)}` },
        { title: 'Interest', text: `${rupees(paid)} x ${ENDORSER_RATE}% x ${months2}/12 = ${rupees(interest)}` },
        { title: 'Total', text: `${rupees(paid)} + ${rupees(interest)} + ${rupees(expenses)} = ${rupees(total)}` },
      ],
      explanation: `Section 117(c) gives an endorser who has paid the amount paid, interest at ${ENDORSER_RATE}% a year from the date of payment until realisation, and all expenses caused by the dishonour and payment: ${rupees(total)}.`,
      unit: 'rupees',
      answer: total,
      tolerance: 0,
      display: rupees(total),
      errors: [
        err(paid + expenses, 'Left out the interest.', 'Section 117(c) adds interest from the date of payment.', true),
        err(paid + interest, 'Left out the other expenses.', 'Section 117(c) also allows all expenses caused by the dishonour and payment.'),
        err(face + (face * ENDORSER_RATE * months2) / 1200 + expenses, 'Worked on the bill alone and left out the noting charges.', 'The endorser paid the noting charges too.'),
        err(paid + (paid * ENDORSER_RATE) / 100 + expenses, 'Charged interest for a full year.', `Interest runs only for the ${months2} months stated.`),
      ],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [face, noting, expenses] = rows.map((r) => rupeesValue(r[1]));
    const months = Number(rows[3]?.[1]);
    if (face === undefined || noting === undefined || expenses === undefined || !(months > 0) || q.conventions[0] !== ACT) return false;
    // Per rupee paid the endorser gets 1 plus the interest fraction.
    const expected = (face + noting) * (1 + (ENDORSER_RATE / 100) * (months / 12)) + expenses;
    return Math.abs(q.answer - expected) < 1e-6 && q.display === rupees(q.answer) && q.errors.filter((e) => e.key === true).length === 1 && q.errors.every((e) => e.value !== q.answer);
  },
};

// ---------------------------------------------------------------- c8: the rules of compensation

const RULES_SCENARIOS: McqScenario[] = [
  {
    id: 'holder',
    text: 'A bill of {amt} states no rate of interest and is dishonoured at maturity. {q}, the holder, had it noted and now claims from {p}, the acceptor.',
    answer: 'The amount due, the noting expenses, and interest at 18% a year from the due date until realisation',
    wrong: [
      err('Only the amount of the bill', 'Left out the expenses and the interest.', 'Section 117(a) adds the expenses, and Section 80 gives interest where no rate is stated.', true),
      err('The amount due and the noting expenses, but no interest because no rate is stated', 'Thought no stated rate means no interest.', 'Section 80 supplies the rate where the instrument states none.'),
      err('Twice the amount of the bill', 'Applied the fine under Section 138.', 'That limit is a fine for the cheque offence.'),
    ],
    rule: 'Section 117(a) gives the holder the amount due with the expenses of presenting, noting and protesting, and Section 80 gives interest at 18% a year from the due date until tender or realisation where no rate is stated.',
  },
  {
    id: 'endorser',
    text: '{r}, an endorser who was liable, paid the holder the amount due on a dishonoured bill of {amt}. {r} now claims from {p}, an earlier endorser.',
    answer: 'The amount paid, interest at 18% a year from the date of payment, and all expenses of the dishonour and payment',
    wrong: [
      err('The amount paid, with no interest', 'Left out the interest.', 'Section 117(c) adds interest from the date of payment.', true),
      err('The amount paid and expenses, with interest from the date the bill was drawn', 'Started the interest too early.', 'It runs from the date of payment.'),
      err('Only the expenses', 'Left out the amount paid.', 'The endorser recovers the amount paid as well.'),
    ],
    rule: 'Section 117(c): an endorser who, being liable, has paid is entitled to the amount paid with interest at 18% a year from the date of payment until tender or realisation, and all expenses caused by the dishonour and payment.',
  },
  {
    id: 'holder-exchange',
    text: 'A bill of {amt} was payable in {ab1}. {p}, the party charged, lives in {in1}, and {q}, the holder, claims the amount due from {p} there.',
    answer: 'The sum is taken at the current rate of exchange between {ab1} and {in1}',
    wrong: [
      err('Nothing extra, because a holder never gets a rate of exchange', 'Forgot the rule for a different place.', 'Section 117(b) applies where the party charged lives elsewhere.', true),
      err('The sum is taken at the rate of exchange on the date the bill was drawn', 'Used the old rate.', 'Section 117(b) uses the current rate.'),
      err('The claim fails, because the party charged must be sued where the bill was payable', 'Thought the place bars the claim.', 'The place affects the rate, not the right.'),
    ],
    rule: 'Section 117(b): where the person charged resides at a place different from that at which the instrument was payable, the holder receives the sum at the current rate of exchange between the two places.',
  },
  {
    id: 'endorser-exchange',
    text: '{r}, an endorser who paid on a dishonoured bill of {amt}, lives in {ab1}, and {p}, the earlier endorser charged, lives in {in1}.',
    answer: 'The endorser receives the sum at the current rate of exchange between {ab1} and {in1}',
    wrong: [
      err('The rate of exchange applies only to a holder', 'Limited the rule to a holder.', 'Section 117(d) gives an endorser the same rule.', true),
      err('The endorser receives the sum at the rate of exchange on the date the bill was drawn', 'Used the old rate.', 'Section 117(d) uses the current rate.'),
      err('The endorser receives nothing, because the two live apart', 'Thought the distance bars the claim.', 'It affects the rate only.'),
    ],
    rule: 'Section 117(d): where the person charged and the endorser reside at different places, the endorser receives the sum at the current rate of exchange between the two places.',
  },
  {
    id: 'redraft',
    text: '{q}, entitled to compensation on a dishonoured bill of {amt}, wishes to draw a fresh bill on {p}, the party liable, for the sum due.',
    answer: '{q} may draw a bill at sight or on demand on {p}, with the dishonoured bill attached',
    wrong: [
      err('{q} cannot draw a fresh bill; a suit is the only remedy', 'Thought a suit is the only remedy.', 'Section 117(e) allows a fresh bill.', true),
      err('{q} may draw a fresh bill, but only at three months after date', 'Gave it a term.', 'Section 117(e) says at sight or on demand.'),
      err('{q} may draw a fresh bill and keep the dishonoured bill', 'Kept the old bill back.', 'The fresh bill must be accompanied by the dishonoured instrument and any protest.'),
    ],
    rule: 'Section 117(e): the party entitled may draw a bill on the party liable, payable at sight or on demand, for the amount due with expenses, accompanied by the dishonoured instrument and the protest, if any.',
  },
];

const RULES_KEY: Record<string, string> = {
  holder: 'The amount due, the noting expenses, and interest at 18% a year from the due date until realisation',
  endorser: 'The amount paid, interest at 18% a year from the date of payment, and all expenses of the dishonour and payment',
  'holder-exchange': 'The sum is taken at the current rate of exchange between {ab1} and {in1}',
  'endorser-exchange': 'The endorser receives the sum at the current rate of exchange between {ab1} and {in1}',
  redraft: '{q} may draw a bill at sight or on demand on {p}, with the dishonoured bill attached',
};

export const mcqCompensationRulesTemplate = bankMcq({
  id: 'L20.mcq-compensation-rules',
  conceptId: 'c8',
  difficulty: 'medium',
  ask: 'What do the rules of compensation give here?',
  scenarios: RULES_SCENARIOS,
  key: RULES_KEY,
  hints: ['Who is claiming: the holder, or an endorser who has paid?', 'Do the parties live at different places?'],
});

export const dishonourTemplates: Template[] = [mcqTimelineTemplate, numericS138SumsTemplate, tfS138Template, mcqS138AppliesTemplate, setChequeCaseTemplate, longS138Template, mcqNoticeDishonourTemplate, numericCompensationTemplate, mcqCompensationRulesTemplate];
