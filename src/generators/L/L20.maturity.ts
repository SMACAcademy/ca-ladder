/**
 * L20 presentment and maturity (c6). `generate` works dates with UTC dates; `verify` reads the printed
 * facts back and recomputes by walking the calendar (route B in L20.shared.ts). The rules match the A10
 * topic: three days of grace after the term, months by the calendar with a last-day cap, days excluding
 * the first, and a public holiday (Sundays included) moving the due date to the preceding business day.
 */
import type { CommonError, McqQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ACT,
  addDays,
  addMonths,
  bankMcq,
  bankTf,
  err,
  fmt,
  mcqBody,
  mcqOk,
  meta,
  monthLength,
  monthsText,
  parseDay,
  pickVars,
  plusDaysB,
  plusMonthsB,
  rupees,
  weekday,
  weekdayB,
  type Body,
  type McqScenario,
  type TfEntry,
  type Ymd,
} from './L20.shared';

export const SUNDAYS = 'Sundays are public holidays. Every other day is a business day unless the question says otherwise.';
export const NO_HOLIDAY = 'No public holiday affects the due date in this question.';

type Unit = 'months' | 'days';
type Basis = 'date' | 'sight';
type Instrument = 'bill' | 'note';

const NAMES: Record<Instrument, string> = { bill: 'bill of exchange', note: 'promissory note' };

const termText = (n: number, unit: Unit, basis: Basis) => `${unit === 'months' ? monthsText(n) : `${n} days`} after ${basis}`;

function randomDay(rng: Rng): Ymd {
  const y = rng.pick([2025, 2026]);
  const m = rng.int(1, 12);
  return { y, m, d: rng.int(1, 28) };
}

const LABEL = { dated: 'Date of the instrument', term: 'Term', amount: 'Amount', holiday: 'Public holiday declared' };

const sightLabel = (kind: Instrument) => (kind === 'bill' ? 'Date of acceptance' : 'Date of presentment for sight');

function detail(q: { prompt: { tables?: { rows: string[][] }[] } }, label: string): string | undefined {
  return q.prompt.tables?.[0]?.rows.find((r) => r[0] === label)?.[1];
}

function readTerm(cell: string | undefined): { n: number; unit: Unit; basis: Basis } | null {
  const m = /^(\d+) (months?|days) after (date|sight)$/.exec(cell ?? '');
  return m ? { n: Number(m[1]), unit: m[2]?.startsWith('month') ? 'months' : 'days', basis: m[3] as Basis } : null;
}

/** Route B: the due date before any holiday, from the printed facts. */
export function dueOf(q: { prompt: { tables?: { rows: string[][] }[] } }): Ymd | null {
  const term = readTerm(detail(q, LABEL.term));
  const start = parseDay(term?.basis === 'sight' ? (detail(q, sightLabel('bill')) ?? detail(q, sightLabel('note'))) : detail(q, LABEL.dated));
  if (term === null || start === undefined) return null;
  const end = term.unit === 'months' ? plusMonthsB(start, term.n) : plusDaysB(start, term.n);
  return plusDaysB(end, 3);
}

/** Route B: the day a due date moves to, back over Sundays and any printed public holiday. */
export function payableOn(due: Ymd, holiday: Ymd | undefined): Ymd {
  let d = due;
  const closed = (x: Ymd) => weekdayB(x) === 0 || (holiday !== undefined && x.y === holiday.y && x.m === holiday.m && x.d === holiday.d);
  while (closed(d)) d = plusDaysB(d, -1);
  return d;
}

function factRows(kind: Instrument, amount: number, dated: Ymd, sight: Ymd | null, term: string, holiday: Ymd | null): string[][] {
  return [
    ['Instrument', NAMES[kind]],
    [LABEL.amount, rupees(amount)],
    [LABEL.dated, fmt(dated)],
    ...(sight === null ? [] : [[sightLabel(kind), fmt(sight)]]),
    [LABEL.term, term],
    ...(holiday === null ? [] : [[LABEL.holiday, fmt(holiday)]]),
  ];
}

const HINTS = ['Find the day the term ends: months by the calendar, days one by one, leaving out the first day.', 'Then add the three days of grace.'];

interface Spec {
  id: string;
  difficulty: McqQuestion['difficulty'];
  units: Unit[];
  bases: Basis[];
}

function dueTemplate(spec: Spec): Template<McqQuestion> {
  return {
    ...meta(spec.id, 'c6', 'mcq', spec.difficulty, 1),
    generate(rng): Body<McqQuestion> | null {
      const v = pickVars(rng);
      const kind = rng.pick<Instrument>(['bill', 'note']);
      const unit = rng.pick(spec.units);
      const basis = rng.pick(spec.bases);
      const n = unit === 'months' ? rng.int(1, 6) : rng.pick([30, 45, 60, 75, 90]);
      const dated = randomDay(rng);
      if (unit === 'months' && spec.difficulty === 'easy' && rng.bool(0.3)) dated.d = rng.int(29, 31);
      if (dated.d > monthLength(dated.y, dated.m)) return null;
      const sight = basis === 'sight' ? addDays(dated, rng.int(2, 6)) : null;
      const start = sight ?? dated;
      const later = (from: Ymd, k: number) => (unit === 'months' ? addMonths(from, k) : addDays(from, k));
      const end = later(start, n);
      const due = addDays(end, 3);
      if (weekday(due) === 0) return null;
      const amount = rng.step(25000, 400000, 5000);
      const term = termText(n, unit, basis);
      const otherStart = sight === null ? null : dated;
      const errors: CommonError<string>[] = [
        err(fmt(end), 'Left out the three days of grace.', `An instrument with a term gets three days of grace, so the term ending on ${fmt(end)} gives ${fmt(due)}.`, true),
        err(fmt(addDays(end, 2)), 'Counted the day the term ends as the first day of grace.', `The three days follow the end of the term: the third day after ${fmt(end)} is ${fmt(due)}.`),
        unit === 'months'
          ? err(fmt(addDays(start, 30 * n + 3)), 'Counted every month as 30 days.', 'A term in months runs by the calendar under Section 23.')
          : err(fmt(addDays(start, n + 2)), 'Counted the starting day as the first day of the term.', 'Section 24 leaves out the starting day.'),
        ...(otherStart !== null
          ? [err(fmt(addDays(later(otherStart, n), 3)), 'Counted the term from the date of the instrument.', `After sight runs from ${kind === 'bill' ? 'acceptance' : 'presentment for sight'} under Section 21, here ${fmt(start)}.`)]
          : [err(fmt(addDays(end, 4)), 'Added the days of grace and then one more day.', 'Grace is exactly three days after the term ends.')]),
      ];
      return mcqBody(rng, {
        prompt: rich(`The ${NAMES[kind]} below was ${kind === 'bill' ? `drawn by ${v.p} on ${v.q}` : `made by ${v.p} in favour of ${v.q}`}. On what date does it mature?`, [table(['Item', 'Detail'], factRows(kind, amount, dated, sight, term, null))]),
        conventions: [ACT, NO_HOLIDAY],
        hints: HINTS,
        working: [
          { title: 'Term starts', text: `The term runs from ${fmt(start)}.` },
          { title: 'Term ends', text: `${fmt(start)} + ${term.replace(/ after .*$/, '')} = ${fmt(end)}` },
          { title: 'Days of grace', text: `${fmt(end)} + 3 days = ${fmt(due)}` },
        ],
        explanation: `The term ends on ${fmt(end)}, and Section 22 adds three days of grace, so it matures on ${fmt(due)}.`,
        correct: fmt(due),
        errors,
      });
    },
    verify(q) {
      const due = dueOf(q);
      return due !== null && weekdayB(due) !== 0 && q.conventions[0] === ACT && mcqOk(q, fmt(due));
    },
  };
}

export const mcqMaturityMonthsTemplate = dueTemplate({ id: 'L20.mcq-maturity-months', difficulty: 'easy', units: ['months'], bases: ['date'] });
export const mcqMaturityDaysTemplate = dueTemplate({ id: 'L20.mcq-maturity-term', difficulty: 'medium', units: ['days', 'months'], bases: ['date', 'sight'] });

// ---------------------------------------------------------------- holidays

type HolidayCase = 'sunday' | 'weekday' | 'monday';

export const mcqMaturityHolidayTemplate: Template<McqQuestion> = {
  ...meta('L20.mcq-maturity-holiday', 'c6', 'mcq', 'complex', 1),
  generate(rng): Body<McqQuestion> | null {
    const v = pickVars(rng);
    const kind = rng.pick<Instrument>(['bill', 'note']);
    const c = rng.pick<HolidayCase>(['sunday', 'weekday', 'monday']);
    const n = rng.int(1, 5);
    const first = randomDay(rng);
    const wanted = c === 'sunday' ? 0 : c === 'monday' ? 1 : rng.int(2, 6);
    // Move the date forward, day by day, until the due date falls on the weekday wanted.
    let dated = first;
    let tries = 0;
    while (weekday(addDays(addMonths(dated, n), 3)) !== wanted && tries < 14) {
      dated = addDays(dated, 1);
      tries++;
    }
    if (dated.d > 28) return null;
    const end = addMonths(dated, n);
    const due = addDays(end, 3);
    if (weekday(due) !== wanted) return null;
    const holiday = c === 'sunday' ? null : due;
    const back = c === 'monday' ? 2 : 1;
    const payable = addDays(due, -back);
    const next = addDays(due, 1);
    const amount = rng.step(25000, 400000, 5000);
    const errors: CommonError<string>[] = [
      err(fmt(next), 'Moved the due date forward.', 'Section 25 moves it to the next preceding business day, not to the next day.', true),
      err(fmt(due), 'Ignored the holiday.', `${fmt(due)} is a public holiday, so the instrument is due on the preceding business day.`),
      err(fmt(end), 'Left out the days of grace.', 'Add the three days of grace first, and only then apply the holiday rule.'),
      ...(c === 'monday' ? [err(fmt(addDays(due, -1)), 'Stopped on the Sunday.', 'Sunday is a public holiday too, so the date moves back to Saturday.')] : [err(fmt(addDays(due, -2)), 'Moved the date back too far.', 'The date moves back only to the first business day before it.')]),
    ];
    return mcqBody(rng, {
      prompt: rich(`The ${NAMES[kind]} below was ${kind === 'bill' ? `drawn by ${v.p} on ${v.q}` : `made by ${v.p} in favour of ${v.q}`}. On what date is it due for payment?`, [table(['Item', 'Detail'], factRows(kind, amount, dated, null, termText(n, 'months', 'date'), holiday))]),
      conventions: [ACT, SUNDAYS],
      hints: ['Add the term and the three days of grace first.', 'A public holiday moves the date to the next preceding business day.'],
      working: [
        { title: 'Term ends', text: `${fmt(dated)} + ${monthsText(n)} = ${fmt(end)}` },
        { title: 'Days of grace', text: `${fmt(end)} + 3 days = ${fmt(due)}` },
        { title: 'Holiday', text: `${fmt(due)} is a public holiday, so under Section 25 the date moves back to ${fmt(payable)}.` },
      ],
      explanation: `The term and the days of grace give ${fmt(due)}, a public holiday, so the instrument is due on the next preceding business day, ${fmt(payable)}.`,
      correct: fmt(payable),
      errors,
    });
  },
  verify(q) {
    const due = dueOf(q);
    if (due === null || q.conventions[0] !== ACT || !q.conventions.includes(SUNDAYS)) return false;
    const holiday = parseDay(detail(q, LABEL.holiday));
    return mcqOk(q, fmt(payableOn(due, holiday)));
  },
};

// ---------------------------------------------------------------- presentment

const PRESENTMENT_STATEMENTS: TfEntry[] = [
  {
    id: 'at-maturity',
    text: 'A bill of {amt} payable three months after date must be presented for payment at maturity.',
    answer: true,
    reason: 'Section 66 requires an instrument payable a stated period after date or sight to be presented for payment at maturity.',
    mistake: 'Thought any time after maturity is as good.',
    why: 'Section 66 fixes the time of presentment.',
  },
  {
    id: 'deliberation',
    text: 'If asked, the holder must give the drawee 48 hours, leaving out public holidays, to decide whether to accept a bill.',
    answer: true,
    reason: 'Section 63 gives the drawee 48 hours, exclusive of public holidays, on request.',
    mistake: 'Thought acceptance must be given on the spot.',
    why: 'Section 63 allows time to deliberate.',
  },
  {
    id: 'delay-excused',
    text: 'Delay in presentment is excused if it is caused by circumstances beyond the holder’s control and not by the holder’s default.',
    answer: true,
    reason: 'Section 75A excuses such delay, and presentment must then be made within a reasonable time after the cause ends.',
    mistake: 'Thought every delay is fatal.',
    why: 'Section 75A excuses delay without default.',
  },
  {
    id: 'closed',
    text: 'Presentment for payment is unnecessary for a note payable at the maker’s place of business if the maker closes that place on a business day during the usual business hours.',
    answer: true,
    reason: 'Section 76(a) makes presentment unnecessary where the instrument is payable at the party’s place of business and the party closes it on a business day during the usual business hours.',
    mistake: 'Thought presentment is always needed.',
    why: 'Section 76 lists when the instrument is dishonoured without it.',
  },
  {
    id: 'cheque-accept',
    text: 'A cheque must be presented to the bank for acceptance before it is presented for payment.',
    answer: false,
    reason: 'A cheque is payable on demand and is presented only for payment; acceptance is a step for bills after sight.',
    mistake: 'Treated a cheque like a bill after sight.',
    why: 'A cheque is never accepted.',
  },
  {
    id: 'any-hour',
    text: '{q} may present a cheque at the bank at any hour of the day or night.',
    answer: false,
    reason: 'Section 65 requires presentment during usual business hours, and at a bank within banking hours.',
    mistake: 'Ignored the rule on hours.',
    why: 'Presentment outside banking hours is not due presentment.',
  },
  {
    id: 'no-presentment',
    text: 'If the holder never presents a bill for payment, the endorsers stay liable to the holder all the same.',
    answer: false,
    reason: 'Section 64 says that if an instrument is not presented for payment, the other parties are not liable to the holder.',
    mistake: 'Thought presentment does not matter for parties other than the acceptor.',
    why: 'Due presentment is what keeps the other parties liable.',
  },
  {
    id: 'demand-grace',
    text: 'A note payable on demand matures on the third day after it is presented.',
    answer: false,
    reason: 'Section 22 gives days of grace only to an instrument not payable on demand, at sight or on presentment.',
    mistake: 'Gave days of grace to a demand instrument.',
    why: 'A demand instrument has no term, so no grace.',
  },
];

const PRESENTMENT_VERDICTS: Record<string, boolean> = {
  'at-maturity': true,
  deliberation: true,
  'delay-excused': true,
  closed: true,
  'cheque-accept': false,
  'any-hour': false,
  'no-presentment': false,
  'demand-grace': false,
};

export const tfPresentmentTemplate: Template<TfQuestion> = bankTf({
  id: 'L20.tf-presentment',
  conceptId: 'c6',
  difficulty: 'medium',
  entries: PRESENTMENT_STATEMENTS,
  key: PRESENTMENT_VERDICTS,
  version: 2,
  hints: ['Presentment for acceptance applies to bills; presentment for payment applies to all three instruments.'],
});

// ---------------------------------------------------------------- presentment: when, where and to whom

const PRESENT_SCENARIOS: McqScenario[] = [
  {
    id: 'instalment',
    text: '{p} made a promissory note of {amt} in favour of {q}, payable in six monthly instalments, one on the first day of each month.',
    answer: 'Each instalment is presented for payment on the third day after the date fixed for it',
    wrong: [
      err('Each instalment is presented on the date fixed for it', 'Forgot the three days.', 'Section 67 fixes the third day after the date of each instalment.', true),
      err('The whole note is presented once, after the last instalment', 'Treated it as one payment.', 'Each instalment is presented separately.'),
      err('Each instalment is presented within a reasonable time', 'Used the rule for demand instruments.', 'Section 67 fixes the day.'),
    ],
    rule: 'Section 67: a note payable by instalments is presented on the third day after the date fixed for each instalment, and non-payment has the effect of non-payment at maturity.',
  },
  {
    id: 'note-sight',
    text: '{p} made a promissory note of {amt} payable sixty days after sight, in favour of {q}. {q} has not yet shown it to {p}.',
    answer: '{q} must present it to {p} for sight within a reasonable time, in business hours on a business day',
    wrong: [
      err('{q} need not present it, because a note is never accepted', 'Mixed up sight with acceptance.', 'Section 62 requires presentment for sight, which is not acceptance.', true),
      err('{q} must present it on the third day after it is made', 'Used the days of grace.', 'Section 62 says within a reasonable time.'),
      err('{q} may present it at any hour', 'Ignored the hours.', 'Section 62 requires business hours on a business day.'),
    ],
    rule: 'Section 62: a note payable a period after sight must be presented to the maker for sight within a reasonable time after it is made, in business hours on a business day.',
  },
  {
    id: 'bill-sight',
    text: 'A bill of {amt} drawn by {p} on {q} is payable thirty days after sight and fixes no time or place for presentment. {r}, the holder, keeps it for eighteen months without showing it to {q}, with no excuse for the delay.',
    answer: 'No party to the bill is liable to {r}, because it was not presented for acceptance within a reasonable time',
    wrong: [
      err('All the parties stay liable, because no time is stated in the bill', 'Thought no stated time means no limit.', 'Section 61 then requires a reasonable time.', true),
      err('Only {q} is discharged', 'Limited the effect to the drawee.', 'Section 61 says no party is liable to the person in default.'),
      err('The bill becomes payable on demand', 'Thought delay changes the bill.', 'Delay affects liability, not the bill’s terms.'),
    ],
    rule: 'Section 61: a bill payable after sight must be presented for acceptance within a reasonable time after it is drawn, in business hours on a business day; in default, no party is liable to the person in default.',
  },
  {
    id: 'only-place',
    text: 'A bill of {amt} accepted by {p} is payable at {co} Bank, {in1}, and not elsewhere. {q}, the holder, presents it at {p}’s home in {in2} instead.',
    answer: 'The presentment does not charge any party, because it had to be made at the place named',
    wrong: [
      err('The presentment is good, because presenting to the acceptor in person is enough', 'Ignored the words “and not elsewhere”.', 'Section 68 requires presentment at that place to charge any party.', true),
      err('The presentment is good, because a home is the usual residence', 'Used the rule for no named place.', 'That rule applies only where no place is named.'),
      err('The presentment charges the acceptor but no one else', 'Treated it like a place named without those words.', 'With “and not elsewhere”, Section 68 covers any party.'),
    ],
    rule: 'Section 68: an instrument payable at a specified place and not elsewhere must be presented there in order to charge any party.',
  },
  {
    id: 'no-place',
    text: 'A promissory note of {amt} made by {p} names no place of payment. {p} has a shop in {in1} and lives in {in2}.',
    answer: 'It is presented at {p}’s place of business, if any, or usual residence',
    wrong: [
      err('It cannot be presented, because no place is named', 'Thought a named place is essential.', 'Section 70 supplies the place.', true),
      err('It is presented at the holder’s own bank', 'Used the holder’s place.', 'The place is that of the party who must pay.'),
      err('It is presented at a court in {in1}', 'Thought a court is involved.', 'Presentment is made to the party, not a court.'),
    ],
    rule: 'Section 70: an instrument with no specified place is presented at the place of business, if any, or the usual residence of the maker, drawee or acceptor.',
  },
  {
    id: 'no-address',
    text: 'A bill of {amt} accepted by {p} names no place of payment, and {p} has no known place of business or fixed residence.',
    answer: 'It may be presented to {p} in person wherever {p} can be found',
    wrong: [
      err('It need not be presented, and the bill is at once dishonoured', 'Skipped the rule for an unknown address.', 'Section 71 still allows presentment in person.', true),
      err('It must be presented at the holder’s place of business', 'Used the holder’s place.', 'The rule looks to the party who must pay.'),
      err('It must be presented at the drawer’s place of business', 'Used the drawer’s place.', 'The acceptor is the person to whom it is presented.'),
    ],
    rule: 'Section 71: where the party has no known place of business or fixed residence and no place is specified, presentment may be made to that party in person wherever found.',
  },
  {
    id: 'demand-note',
    text: '{p} made a promissory note of {amt} payable on demand, naming no place of payment. {q}, the holder, sues {p} without first presenting it.',
    answer: 'The claim stands, because such a note need not be presented to charge the maker',
    wrong: [
      err('The claim fails, because every instrument must be presented for payment', 'Forgot the exception.', 'Section 64 excepts a note payable on demand and not payable at a specified place.', true),
      err('The claim fails, because a note on demand must first be noted', 'Thought noting is compulsory.', 'Noting is not a condition of suing the maker.'),
      err('The claim fails, because demand must be made in writing', 'Applied the Section 138 rule.', 'That rule is for the cheque offence.'),
    ],
    rule: 'Section 64, exception: where a note is payable on demand and not payable at a specified place, no presentment is necessary to charge the maker.',
  },
  {
    id: 'cheque-endorser',
    text: '{q}, the payee of a cheque of {amt} drawn by {p}, endorsed it to {r}. {r} kept it for an unreasonably long time before presenting it, and it was then refused.',
    answer: '{q} is not charged, because a cheque must be presented within a reasonable time to charge anyone but the drawer',
    wrong: [
      err('{q} stays fully liable, because the delay concerns only the drawer', 'Reversed the two rules.', 'Section 73 protects a party other than the drawer.', true),
      err('{p} and {q} are both discharged at once', 'Applied the rule to the drawer as well.', 'The drawer is covered by Section 72.'),
      err('{q} stays liable because a cheque has no time limit', 'Ignored the rule on time.', 'Section 73 requires a reasonable time.'),
    ],
    rule: 'Section 73: to charge any person except the drawer, a cheque must be presented within a reasonable time after that person delivered it.',
  },
  {
    id: 'demand-time',
    text: '{q} received a bill of {amt} payable on demand, and wants to know when it must be presented for payment.',
    answer: 'Within a reasonable time after {q} received it',
    wrong: [
      err('On the third day after {q} received it', 'Gave a demand bill days of grace.', 'Section 74 fixes a reasonable time, and a demand instrument has no days of grace.', true),
      err('At any time, because no date is stated', 'Thought no date means no limit.', 'Section 74 requires a reasonable time.'),
      err('Within one month after {q} received it', 'Took a period from the cheque offence.', 'Section 74 fixes no number of days.'),
    ],
    rule: 'Section 74: an instrument payable on demand must be presented for payment within a reasonable time after the holder receives it.',
  },
  {
    id: 'deceased',
    text: '{p}, the acceptor of a bill of {amt}, died before it matured. {r} is {p}’s legal representative, and {q} holds the bill.',
    answer: 'It may be presented to {r}',
    wrong: [
      err('It need not be presented, and the bill lapses on the death', 'Thought death ends the bill.', 'Section 75 allows presentment to the legal representative.', true),
      err('It may be presented only to the drawer', 'Went to the wrong party.', 'Presentment for payment goes to the acceptor’s side.'),
      err('It may be presented only to a court', 'Thought a court must act.', 'The legal representative stands in for the acceptor.'),
    ],
    rule: 'Section 75: presentment may be made to a duly authorised agent or, where the party has died, to the legal representative, or, on insolvency, to the assignee.',
  },
  {
    id: 'part-payment',
    text: 'A note of {amt} made by {p} was not presented at maturity. Afterwards {r}, an endorser who knew this, paid part of the amount to {q}, the holder.',
    answer: '{r} cannot rely on the failure to present, because the part payment waived it',
    wrong: [
      err('{r} is discharged, because the note was never presented', 'Forgot the exception.', 'Section 76(c) applies to a party who pays part after maturity knowing of the default.', true),
      err('{r} is liable only for the part paid', 'Limited liability to the part paid.', 'The part payment waives the default in presentment.'),
      err('The part payment is void', 'Thought a late payment is void.', 'The payment stands, and it has a legal effect.'),
    ],
    rule: 'Section 76(c): no presentment is necessary against a party who, after maturity and knowing it has not been presented, makes a part payment, promises to pay, or otherwise waives the default.',
  },
  {
    id: 'banker',
    text: 'A bill of {amt} accepted payable at {co} Bank was duly presented there and dishonoured. The bank carelessly handed the bill back to the wrong person, and {q}, the holder, lost money as a result.',
    answer: 'The bank must compensate {q} for the loss',
    wrong: [
      err('The bank owes nothing, because a banker is only a payer', 'Thought a banker has no duty.', 'Section 77 makes a negligent banker liable to the holder.', true),
      err('The acceptor must make good the whole loss from the bank’s act', 'Put the loss on the wrong party.', 'Section 77 puts it on the banker.'),
      err('The drawer must make good the whole loss from the bank’s act', 'Put the loss on the wrong party.', 'Section 77 puts it on the banker.'),
    ],
    rule: 'Section 77: a banker who negligently or improperly keeps, deals with or delivers back a dishonoured bill so as to cause loss to the holder must compensate the holder.',
  },
];

const PRESENT_KEY: Record<string, string> = {
  instalment: 'Each instalment is presented for payment on the third day after the date fixed for it',
  'note-sight': '{q} must present it to {p} for sight within a reasonable time, in business hours on a business day',
  'bill-sight': 'No party to the bill is liable to {r}, because it was not presented for acceptance within a reasonable time',
  'only-place': 'The presentment does not charge any party, because it had to be made at the place named',
  'no-place': 'It is presented at {p}’s place of business, if any, or usual residence',
  'no-address': 'It may be presented to {p} in person wherever {p} can be found',
  'demand-note': 'The claim stands, because such a note need not be presented to charge the maker',
  'cheque-endorser': '{q} is not charged, because a cheque must be presented within a reasonable time to charge anyone but the drawer',
  'demand-time': 'Within a reasonable time after {q} received it',
  deceased: 'It may be presented to {r}',
  'part-payment': '{r} cannot rely on the failure to present, because the part payment waived it',
  banker: 'The bank must compensate {q} for the loss',
};

export const mcqPresentmentTemplate = bankMcq({
  id: 'L20.mcq-presentment',
  conceptId: 'c6',
  difficulty: 'medium',
  ask: 'Which statement is correct under the rules of presentment?',
  scenarios: PRESENT_SCENARIOS,
  key: PRESENT_KEY,
  hints: ['Is it presentment for acceptance, for sight or for payment?', 'Then ask when, where and to whom.'],
});

export const maturityTemplates: Template[] = [mcqMaturityMonthsTemplate, mcqMaturityDaysTemplate, mcqMaturityHolidayTemplate, tfPresentmentTemplate, mcqPresentmentTemplate];
