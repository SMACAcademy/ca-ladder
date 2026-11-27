/**
 * A22 format templates: the Reserves and Surplus note and the share capital note after a bonus issue.
 * Each `verify` rebuilds every row from the prompt's figures.
 */
import type { FormatQuestion, FormatRow } from '@/content/types';
import { rich } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  ORDER,
  RESOLVED,
  SCHEDULE_III,
  WHOLE,
  bonusTable,
  bonusWords,
  err,
  factOf,
  factsTable,
  grouped,
  meta,
  near,
  pickBonus,
  readBonusRatio,
  readBonusTable,
  rupees,
  reservesUsed,
  type Reserves,
} from './A22.shared';

type FormatBody = Omit<FormatQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

const row = (label: string, cells: (number | null)[], extra: { given?: boolean; subtotal?: boolean } = {}): FormatRow => ({ label, cells, ...extra });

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

// ---------------------------------------------------------------- c5: Reserves and Surplus note

const R = {
  crr: 'Capital Redemption Reserve',
  sp: 'Securities Premium',
  reval: 'Revaluation Reserve',
  gr: 'General Reserve',
  pl: 'Profit and Loss Account',
  total: 'Total Reserves and Surplus',
} as const;

function reservesRows(value: number, r: Reserves & { reval: number }): FormatRow[] {
  const u = reservesUsed(value, r);
  const rows: FormatRow[] = [
    row(R.crr, [u.crr, r.crr - u.crr]),
    row(R.sp, [u.sp, r.sp - u.sp]),
    row(R.reval, [0, r.reval]),
    row(R.gr, [u.gr, r.gr - u.gr]),
    row(R.pl, [u.pl, r.pl - u.pl]),
  ];
  return [...rows, row(R.total, [value, r.crr + r.sp + r.reval + r.gr + r.pl - value], { subtotal: true })];
}

export const formatReservesNoteTemplate: Template<FormatQuestion> = {
  ...meta('A22.format-reserves-note', 'c5', 'format', 'complex', 5),
  generate(rng) {
    const s = pickBonus(rng);
    const answer = reservesRows(s.value, s);
    const left = answer.at(-1)?.cells[1] ?? 0;
    return formatBody(rng, {
      prompt: rich(`${s.company} issues ${bonusWords(s.a, s.b)}, as fully paid. Prepare the Reserves and Surplus note to its balance sheet immediately after the issue, showing what each reserve gave to the bonus and what is left.`, [bonusTable(s, { reval: true })]),
      conventions: [SCHEDULE_III, RESOLVED, ORDER, 'Enter 0 where nothing is used or nothing is left.', WHOLE],
      hints: ['Value the bonus at face value and take the reserves in the stated order.', 'One reserve in the table cannot be used at all, but it stays in the note.', 'The Used column must add up to the bonus.'],
      working: [
        { title: 'Bonus at face value', text: `${grouped(s.bs)} × ${rupees(s.face)} = ${rupees(s.value)}` },
        { title: 'Reserves before the issue', text: `${rupees(s.crr)} + ${rupees(s.sp)} + ${rupees(s.reval)} + ${rupees(s.gr)} + ${rupees(s.pl)} = ${rupees(left + s.value)}` },
        { title: 'Left after the issue', text: `${rupees(left + s.value)} - ${rupees(s.value)} = ${rupees(left)}` },
      ],
      explanation: `The note falls by the ${rupees(s.value)} capitalised, to ${rupees(left)}. The Revaluation Reserve is untouched, because it cannot fund a bonus issue.`,
      title: `Note: Reserves and Surplus of ${s.company}`,
      columns: ['Used for bonus ₹', 'Balance after ₹'],
      answer,
      alternatives: {
        [R.crr]: ['Capital Redemption Reserve A/c'],
        [R.sp]: ['Securities Premium A/c', 'Securities Premium Account'],
        [R.reval]: ['Revaluation Reserve A/c'],
        [R.gr]: ['General Reserve A/c'],
        [R.pl]: ['Profit and Loss A/c', 'Surplus in Statement of Profit and Loss'],
        [R.total]: ['Total'],
      },
      needed: Object.values(R),
      distractors: ['Capital Reserve', 'Bonus to Shareholders', 'Equity Share Capital'],
      errors: [
        err(R.reval, 'Used the Revaluation Reserve for the bonus.', 'Reserves created by revaluation of assets cannot be capitalised.', true),
        err(R.pl, 'Charged the Profit and Loss Account before the General Reserve.', 'The stated order leaves the Profit and Loss Account until last.'),
        err(R.total, 'Left the bonus in the total.', 'The amount capitalised has become share capital, so it leaves this note.'),
      ],
    });
  },
  verify(q) {
    const f = readBonusTable(q.prompt.tables?.[0]);
    const r = readBonusRatio(q.prompt.text);
    if (r === null) return false;
    const value = (f.n * f.face * r[0]) / r[1];
    const body = q.answer.filter((x) => !x.subtotal);
    return near(body.reduce((t, x) => t + (x.cells[0] ?? 0), 0), value) && formatOk(q, reservesRows(value, f));
  },
};

// ---------------------------------------------------------------- c5: share capital note

const N = {
  authEq: 'Authorised: equity shares',
  authPref: 'Authorised: preference shares',
  authTotal: 'Total authorised capital',
  eq: 'Issued, subscribed and fully paid: equity shares',
  bonus: 'Of the equity shares, issued as bonus shares (for information)',
  pref: 'Issued, subscribed and fully paid: preference shares',
  total: 'Total share capital',
} as const;

function capitalRows(p: { n: number; bs: number; face: number; authPref: number; pref: number; prefFace: number }): FormatRow[] {
  const eq = (p.n + p.bs) * p.face;
  const authP = p.authPref * p.prefFace;
  return [
    row(N.authEq, [eq]),
    row(N.authPref, [authP], { given: true }),
    row(N.authTotal, [eq + authP]),
    row(N.eq, [eq]),
    row(N.bonus, [p.bs * p.face]),
    row(N.pref, [p.pref * p.prefFace]),
    row(N.total, [eq + p.pref * p.prefFace], { subtotal: true }),
  ];
}

export const formatShareCapitalNoteTemplate: Template<FormatQuestion> = {
  ...meta('A22.format-share-capital-note', 'c5', 'format', 'complex', 5),
  generate(rng) {
    const s = pickBonus(rng);
    const prefFace = s.face;
    const pref = (s.face === 10 ? 1000 : 100) * rng.int(5, 20);
    const authPref = pref + (s.face === 10 ? 1000 : 100) * rng.int(1, 5);
    const authEq = s.n + Math.floor((s.bs * rng.int(10, 60)) / 100 / 100) * 100;
    const p = { n: s.n, bs: s.bs, face: s.face, authPref, pref, prefFace };
    const answer = capitalRows(p);
    const eq = (s.n + s.bs) * s.face;
    return formatBody(rng, {
      prompt: rich(`${s.company} issues ${bonusWords(s.a, s.b)} to its equity shareholders, as fully paid. Authorised equity capital is first raised just far enough to allow it. Prepare the share capital note immediately after the issue. The authorised preference row is filled in for you.`, [
        factsTable(
          [
            ['Authorised equity shares', grouped(authEq)],
            ['Authorised 10% preference shares', grouped(authPref)],
            ['Equity shares in issue, fully paid', grouped(s.n)],
            ['Preference shares in issue, fully paid', grouped(pref)],
            ['Face value of each share, equity and preference', rupees(s.face)],
          ],
          'Before the bonus issue',
        ),
      ]),
      conventions: [SCHEDULE_III, 'Preference shareholders receive no bonus shares.', 'Enter each amount as a positive figure.', WHOLE],
      hints: ['Bonus shares are worked on the equity shares only.', 'Authorised equity capital must equal the equity capital issued after the bonus.', 'The bonus row is shown for information and is not added again.'],
      working: [
        { title: 'Bonus shares', text: `${grouped(s.n)} ÷ ${s.b} × ${s.a} = ${grouped(s.bs)}` },
        { title: 'Equity capital', text: `${grouped(s.n + s.bs)} × ${rupees(s.face)} = ${rupees(eq)}` },
        { title: 'Total', text: `${rupees(eq)} + ${rupees(pref * prefFace)} = ${rupees(eq + pref * prefFace)}` },
      ],
      explanation: `Equity capital rises to ${rupees(eq)}, and the note says how much of it, ${rupees(s.value)}, came from the bonus. Authorised equity capital has been raised to match.`,
      title: `Note: Share capital of ${s.company}`,
      columns: ['₹'],
      answer,
      alternatives: {
        [N.authTotal]: ['Total authorised'],
        [N.bonus]: ['Of which bonus shares'],
        [N.total]: ['Total'],
      },
      needed: [N.authEq, N.authTotal, N.eq, N.bonus, N.pref, N.total],
      distractors: ['Add: Forfeited shares', 'Less: Calls unpaid', 'Add: Securities premium'],
      errors: [
        err(N.authEq, 'Left authorised equity capital where it was.', 'Issued capital may not exceed authorised capital, so it had to be raised.', true),
        err(N.total, 'Added the bonus row into the total a second time.', 'The bonus shares are already in the equity row.'),
        err(N.pref, 'Gave bonus shares on the preference shares as well.', 'The bonus goes to the equity shareholders only.'),
      ],
    });
  },
  verify(q) {
    const f = q.prompt.tables?.[0];
    const r = readBonusRatio(q.prompt.text);
    if (r === null) return false;
    const n = factOf(f, 'Equity shares in issue');
    const face = factOf(f, 'Face value');
    const bs = (n * r[0]) / r[1];
    if (!(factOf(f, 'Authorised equity') < n + bs)) return false;
    return formatOk(q, capitalRows({ n, bs, face, authPref: factOf(f, 'Authorised 10%'), pref: factOf(f, 'Preference shares in issue'), prefFace: face }));
  },
};

export const formatTemplates: Template[] = [formatReservesNoteTemplate, formatShareCapitalNoteTemplate];
