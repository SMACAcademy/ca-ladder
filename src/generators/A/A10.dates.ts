/**
 * A10 due-date templates (concept c2). `generate` works dates with JavaScript UTC dates; `verify` reads the
 * printed facts back and recomputes the due date by counting days from 1 January 1900 (route B in
 * A10.shared.ts), then applies the holiday rule from the printed calendar.
 */
import type { CommonError, McqQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  DAY_COUNT,
  DAY_NAMES,
  GRACE,
  NO_HOLIDAY,
  SUNDAYS,
  addDays,
  addMonths,
  addMonthsOverflow,
  byRules,
  datesIn,
  detail,
  details,
  err,
  fmt,
  fromOrdinal,
  mcqOk,
  mcqParts,
  meta,
  monthLength,
  months,
  monthsLaterB,
  ordinal,
  pair,
  parseDate,
  parties,
  randomDate,
  rupees,
  sameDate,
  tfTemplate,
  weekday,
  weekdayB,
  type Body,
  type TfItem,
  type Ymd,
} from './A10.shared';

// ---------------------------------------------------------------- shared pieces

type Basis = 'date' | 'sight';
type Unit = 'months' | 'days';

const termText = (n: number, unit: Unit, basis: Basis) => `${n} ${n === 1 ? unit.slice(0, -1) : unit} after ${basis}`;

/** Term read back from a cell such as '3 months after date'. */
function readTerm(cell: string | undefined): { n: number; unit: Unit; basis: Basis } | null {
  const m = /^(\d+) (months?|days?) after (date|sight)$/.exec(cell ?? '');
  return m ? { n: Number(m[1]), unit: (m[2]?.startsWith('month') ? 'months' : 'days') as Unit, basis: m[3] as Basis } : null;
}

/** Route B: the due date before any holiday, from the printed bill date, acceptance date and term. */
function dueB(q: { prompt: { tables?: Table[] } }): Ymd | null {
  const term = readTerm(detail(q, 'Term'));
  const drawn = parseDate(detail(q, 'Date of the bill'));
  const accepted = parseDate(detail(q, 'Date of acceptance')) ?? drawn;
  if (term === null || drawn === undefined || accepted === undefined) return null;
  const start = term.basis === 'sight' ? accepted : drawn;
  const end = term.unit === 'months' ? monthsLaterB(start, term.n) : fromOrdinal(ordinal(start) + term.n);
  return fromOrdinal(ordinal(end) + 3);
}

const HINTS_BASIC = [
  'Find the date the term ends: count months by the calendar, days one by one.',
  'Then add the three days of grace.',
];

function factsTable(drawer: string, drawee: string, amount: number, drawn: Ymd, accepted: Ymd, term: string): Table {
  return details([
    ['Drawer', drawer],
    ['Drawee', drawee],
    ['Amount of the bill', rupees(amount)],
    ['Date of the bill', fmt(drawn)],
    ['Date of acceptance', fmt(accepted)],
    ['Term', term],
  ]);
}

// ---------------------------------------------------------------- months, days and after sight

interface DueSpec {
  id: string;
  difficulty: McqQuestion['difficulty'];
  units: Unit[];
  basis: Basis;
  version: number;
}

function dueDateTemplate(spec: DueSpec): Template<McqQuestion> {
  return {
    ...meta(spec.id, 'c2', 'mcq', spec.difficulty, 1, spec.version),
    generate(rng): Body<McqQuestion> | null {
      const [drawer, drawee] = parties(rng, 2) as [string, string];
      const unit = rng.pick(spec.units);
      const n = unit === 'months' ? rng.int(1, 5) : rng.pick([30, 45, 60, 75, 90, 120]);
      const drawn = randomDate(rng);
      const accepted = addDays(drawn, rng.int(2, 6));
      const amount = rng.step(15000, 400000, 500);
      const start = spec.basis === 'sight' ? accepted : drawn;
      const other = spec.basis === 'sight' ? drawn : accepted;
      const later = (from: Ymd, k: number) => (unit === 'months' ? addMonths(from, k) : addDays(from, k));
      const end = later(start, n);
      const due = addDays(end, 3);
      if (weekday(due) === 0) return null; // a Sunday would move the date; this template keeps holidays out
      const errors: CommonError<string>[] = [
        err(fmt(end), 'Left out the three days of grace.', `A bill payable after ${spec.basis} gets three days of grace, so the term ending on ${fmt(end)} becomes ${fmt(due)}.`, true),
        spec.basis === 'sight'
          ? err(fmt(addDays(later(other, n), 3)), 'Counted the term from the date of the bill.', `A bill payable after sight runs from the date of acceptance, ${fmt(accepted)}, not from the date it was drawn.`)
          : err(fmt(addDays(later(other, n), 3)), 'Counted the term from the date of acceptance.', `A bill payable after date runs from the date of the bill, ${fmt(drawn)}; the acceptance date does not matter.`),
        err(fmt(later(other, n)), spec.basis === 'sight' ? 'Counted from the date of the bill and left out the days of grace.' : 'Counted from the date of acceptance and left out the days of grace.', `Start from the date of ${spec.basis === 'sight' ? 'acceptance' : 'the bill'} and then add three days of grace.`),
        ...(unit === 'months'
          ? [err(fmt(addDays(start, 30 * n + 3)), 'Counted every month as 30 days.', 'A term in months runs to the same date of the final month, whatever the number of days in between.')]
          : [
              err(fmt(addDays(start, n + 2)), 'Counted the starting day as the first day of the term.', 'The day the term starts is excluded, so the term ends exactly the stated number of days later.'),
              ...(n % 30 === 0 ? [err(fmt(addDays(addMonths(start, n / 30), 3)), `Read ${n} days as ${n / 30} calendar ${n === 30 ? 'month' : 'months'}.`, 'A term stated in days is counted day by day, not by calendar months.')] : []),
            ]),
      ];
      const parts = mcqParts(rng, fmt(due), errors);
      if (parts === null) return null;
      const term = termText(n, unit, spec.basis);
      const text = rng.pick([
        `${drawer} draws a bill of exchange on ${drawee} for ${rupees(amount)}, payable ${term}. The details are given below. On what date does the bill fall due?`,
        `The bill below was drawn by ${drawer} and accepted by ${drawee}. Find its due date.`,
        `${drawee} has accepted a bill drawn by ${drawer}, payable ${term}. Using the details below, find the date of maturity.`,
      ]);
      return {
        prompt: rich(text, [factsTable(drawer, drawee, amount, drawn, accepted, term)]),
        // The due-date rules are what this question tests, so they are taught in the lesson and cards, not printed here.
        conventions: [NO_HOLIDAY],
        hints: spec.basis === 'sight' ? ['Which date does a bill payable after sight run from?', ...HINTS_BASIC] : HINTS_BASIC,
        working: [
          { title: 'Term starts', text: `The term runs from ${fmt(start)}, the date of ${spec.basis === 'sight' ? 'acceptance' : 'the bill'}.` },
          { title: 'Term ends', text: `${fmt(start)} + ${term.replace(/ after .*$/, '')} = ${fmt(end)}` },
          { title: 'Days of grace', text: `${fmt(end)} + 3 days = ${fmt(due)}` },
        ],
        explanation: `The term ends on ${fmt(end)}; adding three days of grace gives the due date, ${fmt(due)}.`,
        ...parts,
      };
    },
    verify(q) {
      const due = dueB(q);
      return due !== null && weekdayB(due) !== 0 && mcqOk(q, fmt(due));
    },
  };
}

export const dueMonthsTemplate = dueDateTemplate({ id: 'A10.mcq-due-date-months', difficulty: 'easy', units: ['months'], basis: 'date', version: 2 });
export const dueDaysTemplate = dueDateTemplate({ id: 'A10.mcq-due-date-days', difficulty: 'medium', units: ['days'], basis: 'date', version: 2 });
export const dueSightTemplate = dueDateTemplate({ id: 'A10.mcq-due-date-after-sight', difficulty: 'medium', units: ['months', 'days'], basis: 'sight', version: 2 });

// ---------------------------------------------------------------- month end

interface MonthEndCase {
  drawn: Ymd;
  n: number;
}

/** Every bill date from 2024 to 2026 on the 29th, 30th or 31st whose final month is too short for it. */
const MONTH_END_CASES: MonthEndCase[] = (() => {
  const out: MonthEndCase[] = [];
  for (let y = 2024; y <= 2026; y++) {
    for (let m = 1; m <= 12; m++) {
      for (let d = 29; d <= monthLength(y, m); d++) {
        for (let n = 1; n <= 6; n++) {
          const end = addMonths({ y, m, d: 1 }, n);
          if (monthLength(end.y, end.m) < d) out.push({ drawn: { y, m, d }, n });
        }
      }
    }
  }
  return out;
})();

export const MONTH_END_CASE_COUNT = MONTH_END_CASES.length;

export const dueMonthEndTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-due-date-month-end', 'c2', 'mcq', 'complex', 1, 2),
  generate(rng) {
    const [drawer, drawee] = parties(rng, 2) as [string, string];
    const { drawn, n } = rng.pick(MONTH_END_CASES);
    const accepted = addDays(drawn, rng.int(1, 3));
    const amount = rng.step(20000, 500000, 1000);
    const end = addMonths(drawn, n);
    const due = addDays(end, 3);
    if (weekday(due) === 0) return null;
    const overflow = addMonthsOverflow(drawn, n);
    const errors: CommonError<string>[] = [
      err(fmt(addDays(overflow, 3)), 'Carried the missing days into the next month.', `${MONTH_NAMES_OF(end)} has no ${nth(drawn.d)}, so the term ends on its last day, ${fmt(end)}, not in the following month.`, true),
      err(fmt(end), 'Left out the three days of grace.', `The term ends on ${fmt(end)}; three days of grace make the due date ${fmt(due)}.`),
      err(fmt(addDays(drawn, 30 * n + 3)), 'Counted every month as 30 days.', 'A term in months runs by the calendar to the matching date, or the last day, of the final month.'),
      err(fmt(overflow), 'Carried the missing days into the next month and left out the days of grace.', `The term ends on the last day of ${MONTH_NAMES_OF(end)}, and three days of grace are then added.`),
    ];
    const parts = mcqParts(rng, fmt(due), errors);
    if (parts === null) return null;
    const term = termText(n, 'months', 'date');
    const text = rng.pick([
      `On ${fmt(drawn)}, ${drawer} draws a bill on ${drawee} for ${rupees(amount)}, payable ${term}. Find the due date of the bill.`,
      `${drawee} accepts the bill below, drawn by ${drawer} on ${fmt(drawn)}. On what date does it mature?`,
    ]);
    return {
      prompt: rich(text, [factsTable(drawer, drawee, amount, drawn, accepted, term)]),
      // The month-end rule and the days of grace are what this question tests, so they are not printed here.
      conventions: [NO_HOLIDAY],
      hints: [`Does ${MONTH_NAMES_OF(end)} have a ${nth(drawn.d)}?`, 'If not, the term ends on the last day of that month.', 'Then add the three days of grace.'],
      working: [
        { title: 'Term ends', text: `${months(n)} after ${fmt(drawn)} falls in ${MONTH_NAMES_OF(end)}, which has only ${monthLength(end.y, end.m)} days, so the term ends on ${fmt(end)}.` },
        { title: 'Days of grace', text: `${fmt(end)} + 3 days = ${fmt(due)}` },
      ],
      explanation: `The month in which the term ends has no ${nth(drawn.d)}, so the term ends on ${fmt(end)}. Adding three days of grace gives ${fmt(due)}.`,
      ...parts,
    };
  },
  verify(q) {
    const due = dueB(q);
    return due !== null && weekdayB(due) !== 0 && mcqOk(q, fmt(due));
  },
};

function MONTH_NAMES_OF(x: Ymd): string {
  return fmt(x).replace(/^\d+ /, '');
}

/** '29th', '30th', '31st' */
const nth = (d: number) => `${d}${d % 10 === 1 && d !== 11 ? 'st' : 'th'}`;

// ---------------------------------------------------------------- holidays

type Variant = 'public' | 'sunday' | 'emergency';

const STATUS = {
  business: 'Business day',
  sunday: 'Public holiday (Sunday)',
  public: 'Public holiday',
  emergency: 'Emergency holiday declared by the Government',
} as const;

export const dueHolidayTemplate: Template<McqQuestion> = {
  ...meta('A10.mcq-due-date-holiday', 'c2', 'mcq', 'complex', 1, 2),
  generate(rng) {
    const [drawer, drawee] = parties(rng, 2) as [string, string];
    const n = rng.int(1, 4);
    const drawn = randomDate(rng);
    const amount = rng.step(20000, 500000, 1000);
    const end = addMonths(drawn, n);
    const raw = addDays(end, 3);
    const variant: Variant = weekday(raw) === 0 ? 'sunday' : rng.pick(['public', 'emergency'] as const);

    // A decoy public holiday that does not touch the answer: after the due date, or before it for an emergency holiday.
    const decoyOptions = [2, 3].map((k) => addDays(raw, variant === 'emergency' ? -k : k)).filter((x) => weekday(x) !== 0);
    const decoy = decoyOptions.length === 0 ? null : rng.pick(decoyOptions);
    const special = (x: Ymd) => (sameDate(x, raw) && variant !== 'sunday') || (decoy !== null && sameDate(x, decoy));
    const isBusiness = (x: Ymd) => weekday(x) !== 0 && !special(x);
    const step = (from: Ymd, dir: 1 | -1) => {
      let x = addDays(from, dir);
      while (!isBusiness(x)) x = addDays(x, dir);
      return x;
    };
    const back = step(raw, -1);
    const forward = step(raw, 1);
    const due = variant === 'emergency' ? forward : back;
    const statusOf = (x: Ymd): string =>
      weekday(x) === 0 ? STATUS.sunday : sameDate(x, raw) && variant === 'emergency' ? STATUS.emergency : special(x) ? STATUS.public : STATUS.business;
    const offset = rng.int(3, 5);
    const calendar = Array.from({ length: 8 }, (_, i) => addDays(raw, i - offset));

    const errors: CommonError<string>[] =
      variant === 'emergency'
        ? [
            err(fmt(back), 'Moved the due date to the preceding business day.', 'That rule is for a public holiday. When the Government declares an emergency holiday on the due date, the bill is payable on the next business day.', true),
            err(fmt(raw), 'Ignored the emergency holiday.', 'No payment can be demanded on the emergency holiday, so the bill becomes payable on the next business day.'),
            err(fmt(end), 'Left out the three days of grace.', `The term ends on ${fmt(end)}; three days of grace take it to ${fmt(raw)}, which is then moved for the holiday.`),
            ...(weekday(addDays(raw, 1)) === 0 ? [err(fmt(addDays(raw, 1)), 'Moved one day forward onto a Sunday.', 'A Sunday is a public holiday, so the bill moves on to the next business day.')] : []),
          ]
        : [
            err(fmt(forward), 'Moved the due date to the next business day.', 'When the due date is a public holiday, the bill is payable on the preceding business day.', true),
            err(fmt(raw), variant === 'sunday' ? 'Ignored that the due date is a Sunday.' : 'Ignored the public holiday.', 'A bill cannot be presented for payment on a public holiday, so the due date moves to the preceding business day.'),
            err(fmt(end), 'Left out the three days of grace.', `The term ends on ${fmt(end)}; three days of grace take it to ${fmt(raw)}, which is then moved for the holiday.`),
            ...(weekday(addDays(raw, -1)) === 0 ? [err(fmt(addDays(raw, -1)), 'Moved one day back onto a Sunday.', 'A Sunday is a public holiday as well, so the bill moves back again to the business day before it.')] : []),
          ];
    const parts = mcqParts(rng, fmt(due), errors);
    if (parts === null) return null;
    const term = termText(n, 'months', 'date');
    const text = rng.pick([
      `${drawer} draws the bill below on ${drawee}, who accepts it the same day. The calendar for the days around its maturity is also given. On what date is the bill payable?`,
      `Find the date on which the bill below, accepted by ${drawee}, is payable. Use the calendar given for the days around its maturity.`,
    ]);
    return {
      prompt: rich(text, [
        factsTable(drawer, drawee, amount, drawn, drawn, term),
        table(['Date', 'Day', 'Status'], calendar.map((x) => [fmt(x), DAY_NAMES[weekday(x)] as string, statusOf(x)]), 'Calendar'),
      ]),
      // The holiday rules are what this question tests, so only the days of grace and the calendar facts are printed.
      conventions: [GRACE, SUNDAYS],
      hints: ['First find the due date with the three days of grace, ignoring holidays.', 'Look that date up in the calendar.', 'A public holiday moves the date back; an emergency holiday moves it forward, always to a business day.'],
      working: [
        { title: 'Due date before holidays', text: `${fmt(drawn)} + ${months(n)} = ${fmt(end)}; + 3 days of grace = ${fmt(raw)}` },
        { title: 'Holiday check', text: `${fmt(raw)} is shown as: ${statusOf(raw)}.` },
        {
          title: 'Payable on',
          text: variant === 'emergency' ? `Move forward to the next business day: ${fmt(due)}.` : `Move back to the preceding business day: ${fmt(due)}.`,
        },
      ],
      explanation:
        variant === 'emergency'
          ? `The bill falls due on ${fmt(raw)}, an emergency holiday declared by the Government, so it is payable on the next business day, ${fmt(due)}.`
          : `The bill falls due on ${fmt(raw)}, a public holiday, so it is payable on the preceding business day, ${fmt(due)}.`,
      ...parts,
    };
  },
  verify(q) {
    const raw = dueB(q);
    const cal = q.prompt.tables?.[1]?.rows ?? [];
    if (raw === null || cal.length === 0) return false;
    // The printed weekdays must agree with route B.
    if (!cal.every((r) => { const x = parseDate(r[0]); return x !== undefined && DAY_NAMES[weekdayB(x)] === r[1] && (r[2] === STATUS.sunday) === (weekdayB(x) === 0); })) return false;
    const status = (x: Ymd) => cal.find((r) => r[0] === fmt(x))?.[2];
    const walk = (dir: number) => {
      let n = ordinal(raw) + dir;
      while (status(fromOrdinal(n)) !== STATUS.business) {
        if (status(fromOrdinal(n)) === undefined) return null;
        n += dir;
      }
      return fromOrdinal(n);
    };
    const s = status(raw);
    const due = s === STATUS.business ? raw : s === STATUS.emergency ? walk(1) : s === STATUS.public || s === STATUS.sunday ? walk(-1) : null;
    return due !== null && s !== STATUS.business && mcqOk(q, fmt(due));
  },
};

// ---------------------------------------------------------------- true/false: days of grace and holidays

const graceItems: ((rng: Rng, names: string[]) => TfItem | null)[] = [
  (rng) =>
    pair(rng, {
      right: 'A bill payable on demand is due on the day it is presented for payment; no days of grace are allowed on it.',
      wrong: 'A bill payable on demand is entitled to three days of grace after it is presented for payment.',
      reason: 'Days of grace are allowed only on a bill payable after a stated period (after date or after sight); a bill payable on demand is due as soon as it is presented.',
      mistakeIfTrue: 'Thought every bill gets three days of grace.',
      mistakeIfFalse: 'Thought every bill gets three days of grace.',
      why: 'Days of grace apply only where a term is stated, after date or after sight.',
      working: 'Is a term stated? A bill on demand has none, so no days of grace.',
    }),
  (rng) =>
    pair(rng, {
      right: 'A bill payable at sight is due on presentation, without any days of grace.',
      wrong: 'A bill payable at sight gets three days of grace, just like a bill payable after sight.',
      reason: 'A bill payable at sight is a bill payable on demand, so no days of grace are added; only a bill payable a stated period after sight gets them.',
      mistakeIfTrue: 'Confused "at sight" with "after sight".',
      mistakeIfFalse: 'Confused "at sight" with "after sight".',
      why: '"At sight" means on demand; "after sight" means a stated period after acceptance.',
      working: 'At sight = on demand: no term, so no days of grace.',
    }),
  (rng, names) =>
    pair(rng, {
      right: `A bill accepted by ${names[0]} falls due on a public holiday. It is payable on the preceding business day.`,
      wrong: `A bill accepted by ${names[0]} falls due on a public holiday. It is payable on the next business day.`,
      reason: 'Under the Negotiable Instruments Act, a bill whose due date is a public holiday is payable on the preceding business day.',
      mistakeIfTrue: 'Thought payment moves forward past a public holiday.',
      mistakeIfFalse: 'Thought payment moves forward past a public holiday.',
      why: 'For a public holiday the date moves back; only an emergency holiday declared by the Government moves it forward.',
      working: 'Public holiday on the due date: move back to the preceding business day.',
    }),
  (rng, names) =>
    pair(rng, {
      right: `The Government declares an emergency holiday on the due date of a bill accepted by ${names[0]}. The bill is payable on the next business day.`,
      wrong: `The Government declares an emergency holiday on the due date of a bill accepted by ${names[0]}. The bill is payable on the preceding business day.`,
      reason: 'When an emergency holiday is declared on the due date, the bill becomes payable on the next business day after the holiday.',
      mistakeIfTrue: 'Applied the public holiday rule to an emergency holiday.',
      mistakeIfFalse: 'Applied the public holiday rule to an emergency holiday.',
      why: 'An emergency holiday is declared at short notice, so the date moves forward, not back.',
      working: 'Emergency holiday on the due date: move forward to the next business day.',
    }),
  (rng, names) => {
    const drawn = randomDate(rng);
    const n = rng.int(2, 5);
    const end = addMonths(drawn, n);
    const due = addDays(end, 3);
    const truth = rng.bool();
    const stated = truth ? due : end;
    return {
      statement: `Ignoring holidays, a bill dated ${fmt(drawn)} drawn by ${names[1]} and payable ${n} months after date falls due on ${fmt(stated)}.`,
      answer: truth,
      reason: `The term ends on ${fmt(end)} and three days of grace are added, so the bill falls due on ${fmt(due)}.`,
      mistake: truth ? 'Thought the due date is the day the term ends.' : 'Left out the three days of grace.',
      why: 'A bill payable after date gets three days of grace after its term ends.',
      working: `${fmt(drawn)} + ${months(n)} = ${fmt(end)}; + 3 days of grace = ${fmt(due)}`,
    };
  },
  (rng, names) => {
    const drawn = randomDate(rng);
    const n = rng.pick([30, 45, 60, 90]);
    const due = addDays(drawn, n + 3);
    const truth = rng.bool();
    const stated = truth ? due : addDays(drawn, n);
    return {
      statement: `Ignoring holidays, a bill dated ${fmt(drawn)} drawn by ${names[1]} and payable ${n} days after date falls due on ${fmt(stated)}.`,
      answer: truth,
      reason: `Counting ${n} days from ${fmt(drawn)} (excluding that day) gives ${fmt(addDays(drawn, n))}, and three days of grace make it ${fmt(due)}.`,
      mistake: truth ? 'Thought the due date is the day the term ends.' : 'Left out the three days of grace.',
      why: 'A bill payable after date gets three days of grace after its term ends.',
      working: `${fmt(drawn)} + ${n} days = ${fmt(addDays(drawn, n))}; + 3 days of grace = ${fmt(due)}`,
    };
  },
];

/** Route B for a stated due date: the term and dates are read from the statement. */
function statedDueTrue(text: string): boolean | undefined {
  const m = /payable (\d+) (months|days) after date falls due on/.exec(text);
  const [drawn, stated] = datesIn(text);
  if (!m || drawn === undefined || stated === undefined) return undefined;
  const n = Number(m[1]);
  const end = m[2] === 'months' ? monthsLaterB(drawn, n) : fromOrdinal(ordinal(drawn) + n);
  return ordinal(stated) === ordinal(end) + 3;
}

export const tfGraceTemplate = tfTemplate({
  id: 'A10.tf-days-of-grace',
  conceptId: 'c2',
  difficulty: 'easy',
  items: graceItems,
  hints: ['Is a term stated (after date or after sight), or is the bill payable on demand?', 'A public holiday moves the date back; an emergency holiday moves it forward.'],
  conventions: [DAY_COUNT],
  judge: byRules([
    [/falls due on \d/, statedDueTrue],
    [/on demand.*no days of grace/, true],
    [/on demand.*three days of grace/, false],
    [/at sight is due on presentation, without/, true],
    [/at sight gets three days/, false],
    [/emergency holiday.*next business day/, true],
    [/emergency holiday.*preceding business day/, false],
    [/public holiday\. It is payable on the preceding/, true],
    [/public holiday\. It is payable on the next/, false],
  ]),
});

export const dateTemplates: Template[] = [
  dueMonthsTemplate,
  dueDaysTemplate,
  dueSightTemplate,
  dueMonthEndTemplate,
  dueHolidayTemplate,
  tfGraceTemplate,
] as Template[];
