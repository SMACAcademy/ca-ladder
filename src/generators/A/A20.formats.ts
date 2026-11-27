/**
 * A20 format templates: the Share Forfeiture Account after a re-issue, and the share capital note of
 * a balance sheet under Schedule III. Each `verify` rebuilds every row from the prompt's figures.
 */
import type { CommonError, FormatQuestion, FormatRow } from '@/content/types';
import { rich } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { paidCapital, readUnpaid, unpaidCell, type Unpaid } from './A20.numeric';
import {
  CALLS_MADE,
  FORFEIT_CREDIT,
  SCHEDULE_III,
  WHOLE,
  err,
  factOf,
  factText,
  factsTable,
  grouped,
  meta,
  near,
  pickCompany,
  pickHolders,
  pickTerms,
  pickYear,
  readTerms,
  rupees,
  sumOf,
  termsTable,
  yearEnd,
  type Terms,
} from './A20.shared';

type FormatBody = Omit<FormatQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

const row = (label: string, cells: (number | null)[], extra: { given?: boolean; subtotal?: boolean } = {}): FormatRow => ({ label, cells, ...extra });

/** Rows equal, cell by cell; every scored label offered; every cell a whole rupee. */
function formatOk(q: FormatQuestion, expected: FormatRow[]): boolean {
  return (
    q.answer.length === expected.length &&
    q.answer.every((r, i) => {
      const w = expected[i];
      return (
        w !== undefined &&
        r.label === w.label &&
        r.given === w.given &&
        r.subtotal === w.subtotal &&
        r.cells.length === q.columns.length &&
        r.cells.every((c, j) => (c === null ? w.cells[j] === null : near(c, w.cells[j] ?? NaN)))
      );
    }) &&
    q.answer.every((r) => r.given === true || q.labels.includes(r.label))
  );
}

function formatBody(rng: Rng, p: Omit<FormatBody, 'labels'> & { needed: string[]; distractors: string[] }): FormatBody | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && (!isWhole(c) || c < 0)))) return null;
  const { needed, distractors, ...rest } = p;
  return { ...rest, labels: rng.shuffle([...new Set([...needed, ...distractors])]) };
}

// ---------------------------------------------------------------- c7: Share Forfeiture Account

const F = {
  forfeited: 'By Equity Share Capital A/c',
  discount: 'To Equity Share Capital A/c',
  capRes: 'To Capital Reserve A/c',
  cd: 'To Balance c/d',
  total: 'Totals',
  bd: 'By Balance b/d',
} as const;

const UNPAID_LABEL = 'Instalments not paid';

function forfeitureRows(k: number, f: number, j: number, d: number): FormatRow[] {
  const total = k * f;
  return [
    row(F.forfeited, [null, total]),
    row(F.discount, [j * d, null]),
    row(F.capRes, [j * (f - d), null]),
    row(F.cd, [(k - j) * f, null]),
    row(F.total, [total, total], { subtotal: true }),
    row(F.bd, [null, (k - j) * f]),
  ];
}

const PART: [number, number][] = [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [2, 5]];

function stopAt(t: Terms, from: 'allotment' | number): Unpaid {
  return from === 'allotment' ? { allot: true, calls: t.calls.map(() => true) } : { allot: false, calls: t.calls.map((_, i) => i >= from) };
}

export const formatForfeitureAccountTemplate: Template<FormatQuestion> = {
  ...meta('A20.format-forfeiture-account', 'c7', 'format', 'complex', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const [a] = pickHolders(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const u = stopAt(t, rng.bool(0.4) ? 'allotment' : rng.int(0, t.calls.length - 1));
    const [pn, pd] = rng.pick(PART);
    const k = pd * (t.face === 10 ? 100 : 20) * rng.int(1, 12);
    const j = (k / pd) * pn;
    const f = paidCapital(t, u);
    const step = t.face === 10 ? 1 : 5;
    const top = Math.floor((f - 1) / step);
    if (top < 1) return null;
    const d = step * rng.int(1, top);
    const price = t.face - d;
    const y = pickYear(rng);
    const answer = forfeitureRows(k, f, j, d);
    const errors: CommonError<string>[] = [
      err(F.capRes, 'Transferred the forfeited amount on all the forfeited shares to Capital Reserve.', `Only the ${grouped(j)} re-issued shares give a capital profit; the rest is carried down.`, true),
      err(F.discount, 'Debited the whole forfeited amount on the re-issued shares to share capital.', 'Only the discount allowed on re-issue is debited here.'),
      err(F.cd, 'Carried down nothing, as if the account were closed.', `The forfeited amount on the ${grouped(k - j)} shares not re-issued stays in the account.`),
      err(F.forfeited, 'Credited the called-up value of the forfeited shares.', 'The account is credited only with the amount received on them before forfeiture.'),
    ];
    return formatBody(rng, {
      prompt: rich(
        `During the year ended ${yearEnd(y)}, ${company} forfeited ${a}’s shares, issued at par on the terms below, for non-payment of the instalments listed. It then re-issued part of them as fully paid. Prepare the Share Forfeiture Account for the year, transferring the gain on the re-issued shares to Capital Reserve.`,
        [
          termsTable(t),
          factsTable([
            [`Shares held by ${a}`, grouped(k)],
            [UNPAID_LABEL, unpaidCell(t, u)],
            ['Shares re-issued', grouped(j)],
            ['Re-issue price per share, as fully paid', rupees(price)],
          ]),
        ],
      ),
      conventions: [CALLS_MADE, FORFEIT_CREDIT, 'The discount on re-issue is debited to the Share Forfeiture Account.', 'The account had no opening balance.', 'Close the account for the year and bring down any balance.', WHOLE],
      hints: ['Credit the account with the amount received on the forfeited shares.', 'Debit the discount on re-issue, then the gain on the re-issued shares.', 'What is left belongs to the shares not yet re-issued.'],
      working: [
        { title: 'Forfeited', text: `${grouped(k)} × ${rupees(f)} = ${rupees(k * f)}` },
        { title: 'Discount on re-issue', text: `${grouped(j)} × (${rupees(t.face)} - ${rupees(price)}) = ${rupees(j * d)}` },
        { title: 'To Capital Reserve', text: `${grouped(j)} × (${rupees(f)} - ${rupees(d)}) = ${rupees(j * (f - d))}` },
        { title: 'Balance carried down', text: `${grouped(k - j)} × ${rupees(f)} = ${rupees((k - j) * f)}` },
      ],
      explanation: `The account receives ${rupees(k * f)} on forfeiture. ${rupees(j * d)} meets the discount on re-issue and ${rupees(j * (f - d))} is the capital profit on the re-issued shares; ${rupees((k - j) * f)} on the shares not yet re-issued is carried down and shown with share capital.`,
      title: 'Share Forfeiture Account',
      columns: ['Dr ₹', 'Cr ₹'],
      answer,
      alternatives: {
        [F.forfeited]: ['By Share Capital A/c', 'By Equity Share Capital Account'],
        [F.discount]: ['To Share Capital A/c', 'To Equity Share Capital Account'],
        [F.capRes]: ['To Capital Reserve Account'],
        [F.cd]: ['To Balance carried down', 'To Closing Balance c/d'],
        [F.total]: ['Total'],
        [F.bd]: ['By Balance brought down', 'By Opening Balance b/d'],
      },
      needed: Object.values(F),
      distractors: ['To Securities Premium A/c', 'By Bank A/c', 'To Profit and Loss A/c', 'By Capital Reserve A/c'],
      errors,
    });
  },
  verify(q) {
    const t = readTerms(q.prompt.tables?.[0]);
    const f = q.prompt.tables?.[1];
    if (t === null) return false;
    const u = readUnpaid(factText(f, UNPAID_LABEL), t);
    const k = factOf(f, 'Shares held by');
    const j = factOf(f, 'Shares re-issued');
    const price = factOf(f, 'Re-issue price');
    if (u === null) return false;
    const forfeited = t.face - (u.allot ? t.allot - t.premium : 0) - sumOf(t.calls.filter((_, i) => u.calls[i]));
    const d = t.face - price;
    if (!(d > 0 && d < forfeited && j < k)) return false;
    const dr = q.answer.reduce((s, r) => s + (r.subtotal || r.label === F.bd ? 0 : (r.cells[0] ?? 0)), 0);
    const cr = q.answer.reduce((s, r) => s + (r.subtotal || r.label === F.bd ? 0 : (r.cells[1] ?? 0)), 0);
    return near(dr, cr) && formatOk(q, forfeitureRows(k, forfeited, j, d));
  },
};

// ---------------------------------------------------------------- c9: share capital note

const N = {
  authorised: 'Authorised capital',
  issued: 'Issued capital',
  called: 'Subscribed and called-up capital',
  arrears: 'Less: Calls in arrears',
  forfeit: 'Add: Forfeited shares (amount originally paid up)',
  total: 'Total share capital',
} as const;

function noteRows(p: { auth: number; issued: number; subscribed: number; face: number; called: number; k1: number; f: number; k2: number; u: number }): FormatRow[] {
  const calledUp = (p.subscribed - p.k1) * p.called;
  return [
    row(N.authorised, [p.auth * p.face], { given: true }),
    row(N.issued, [p.issued * p.face]),
    row(N.called, [calledUp]),
    row(N.arrears, [p.k2 * p.u]),
    row(N.forfeit, [p.k1 * p.f]),
    row(N.total, [calledUp - p.k2 * p.u + p.k1 * p.f], { subtotal: true }),
  ];
}

export const formatShareCapitalNoteTemplate: Template<FormatQuestion> = {
  ...meta('A20.format-share-capital-note', 'c9', 'format', 'complex', 5),
  generate(rng) {
    const company = pickCompany(rng);
    const t = pickTerms(rng, { premium: 'none' });
    const y = pickYear(rng);
    const face = t.face;
    const unit = face === 10 ? 10000 : 1000;
    const auth = unit * rng.int(30, 60);
    const issued = unit * rng.int(15, 29);
    const subscribed = issued - unit * rng.int(0, 4);
    const lastMade = t.calls.length === 2 && rng.bool() ? 0 : t.calls.length - 1;
    const called = face - sumOf(t.calls.slice(lastMade + 1));
    const k1 = (face === 10 ? 100 : 20) * rng.int(1, 30);
    const k2 = (face === 10 ? 100 : 20) * rng.int(1, 30);
    const f = t.app + t.allot + sumOf(t.calls.slice(0, lastMade));
    const u = t.calls[lastMade] ?? 0;
    const p = { auth, issued, subscribed, face, called, k1, f, k2, u };
    const answer = noteRows(p);
    const total = answer.at(-1)?.cells[0] ?? 0;
    return formatBody(rng, {
      prompt: rich(`Prepare the share capital note to the balance sheet of ${company} as at ${yearEnd(y)} from the details below. The authorised capital row is filled in for you.`, [
        factsTable([
          ['Authorised equity shares', grouped(auth)],
          ['Equity shares issued', grouped(issued)],
          ['Equity shares subscribed', grouped(subscribed)],
          ['Face value per share', rupees(face)],
          ['Amount called up per share', rupees(called)],
          ['Shares forfeited, none re-issued', grouped(k1)],
          ['Amount received per forfeited share before forfeiture', rupees(f)],
          ['Shares (not forfeited) on which the latest call made is unpaid', grouped(k2)],
          ['Unpaid call per share on those shares', rupees(u)],
        ]),
      ]),
      conventions: [SCHEDULE_III, 'Issued capital is shown at the number of shares originally issued.', 'Forfeited shares are no longer part of subscribed capital.', 'Enter each amount as a positive figure; the row label says whether it is added or deducted.', WHOLE],
      hints: ['Authorised and issued capital are shown for information; the total starts from subscribed and called-up capital.', 'Leave the forfeited shares out of subscribed capital, then add back what was received on them.', 'Deduct the calls unpaid on shares still held by members.'],
      working: [
        { title: 'Issued', text: `${grouped(issued)} × ${rupees(face)} = ${rupees(issued * face)}` },
        { title: 'Subscribed and called up', text: `(${grouped(subscribed)} - ${grouped(k1)}) × ${rupees(called)} = ${rupees((subscribed - k1) * called)}` },
        { title: 'Calls in arrears', text: `${grouped(k2)} × ${rupees(u)} = ${rupees(k2 * u)}` },
        { title: 'Forfeited shares', text: `${grouped(k1)} × ${rupees(f)} = ${rupees(k1 * f)}` },
        { title: 'Total', text: `${rupees((subscribed - k1) * called)} - ${rupees(k2 * u)} + ${rupees(k1 * f)} = ${rupees(total)}` },
      ],
      explanation: `The note shows authorised and issued capital for information, then subscribed and called-up capital on the shares still held, less calls in arrears, plus the amount received on forfeited shares not re-issued: ${rupees(total)}, the figure carried to the balance sheet.`,
      title: `Note: Share capital of ${company}`,
      columns: ['₹'],
      answer,
      alternatives: {
        [N.called]: ['Subscribed and called up capital', 'Subscribed, called up and paid up'],
        [N.arrears]: ['Less: Calls unpaid', 'Less: Calls in arrears (calls unpaid)'],
        [N.forfeit]: ['Add: Forfeited shares', 'Add: Share Forfeiture Account'],
        [N.total]: ['Total'],
      },
      needed: [N.issued, N.called, N.arrears, N.forfeit, N.total],
      distractors: ['Add: Calls in advance', 'Add: Securities premium', 'Less: Share forfeiture', 'Add: Capital reserve'],
      errors: [
        err(N.forfeit, 'Added the forfeited shares at their called-up value.', 'Forfeited shares are added only at the amount actually received on them.', true),
        err(N.called, 'Kept the forfeited shares in subscribed capital.', 'Forfeited shares are cancelled; they leave subscribed capital.'),
        err(N.arrears, 'Deducted the calls unpaid on the forfeited shares too.', 'Calls unpaid on forfeited shares were cancelled on forfeiture; only calls unpaid on shares still held are deducted.'),
        err(N.issued, 'Showed only the subscribed shares as issued.', 'Issued capital is the number of shares offered.'),
      ],
    });
  },
  verify(q) {
    const f = q.prompt.tables?.[0];
    const p = {
      auth: factOf(f, 'Authorised equity shares'),
      issued: factOf(f, 'Equity shares issued'),
      subscribed: factOf(f, 'Equity shares subscribed'),
      face: factOf(f, 'Face value'),
      called: factOf(f, 'Amount called up'),
      k1: factOf(f, 'Shares forfeited'),
      f: factOf(f, 'Amount received per forfeited'),
      k2: factOf(f, 'Shares (not forfeited)'),
      u: factOf(f, 'Unpaid call'),
    };
    if (!(p.subscribed <= p.issued && p.issued <= p.auth && p.called <= p.face && p.f < p.called + 1e-9)) return false;
    return formatOk(q, noteRows(p));
  },
};

export const formatTemplates: Template[] = [formatForfeitureAccountTemplate, formatShareCapitalNoteTemplate];
