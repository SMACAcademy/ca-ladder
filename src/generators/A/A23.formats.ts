/**
 * A23 format templates: the reserves note and the balance sheet extract after a redemption, and the
 * Preference Shareholders Account when some holders cannot be traced. Each `verify` rebuilds every
 * row from the prompt's figures.
 */
import type { FormatQuestion, FormatRow } from '@/content/types';
import { rich } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import type { Body } from '../shared/accountsBody';
import {
  CRR_ORDER,
  MIXED,
  PREMIUM_PL,
  PROCEEDS,
  S133,
  SCHEDULE_III,
  WHOLE,
  atWords,
  details,
  err,
  factsTable,
  freshCapital,
  freshCash,
  freshWords,
  grouped,
  meta,
  near,
  nominalOf,
  payableOf,
  perShare,
  pickCompany,
  pickFresh,
  pickPref,
  pickYear,
  prefRows,
  prefWords,
  premiumOf,
  readPref,
  rupees,
  shares,
  yearEnd,
} from './A23.shared';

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

function formatBody(rng: Rng, p: Omit<Body<FormatQuestion>, 'labels'> & { distractors: string[] }): Body<FormatQuestion> | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && (!isWhole(c) || c <= 0)))) return null;
  const { distractors, ...rest } = p;
  const needed = p.answer.filter((r) => r.given !== true).map((r) => r.label);
  return { ...rest, labels: rng.shuffle([...new Set([...needed, ...distractors])]) };
}

// ---------------------------------------------------------------- reserves note

const R = {
  crr: 'Capital Redemption Reserve',
  sp: 'Securities Premium',
  gen: 'General Reserve',
  pl: 'Surplus in Profit and Loss',
  total: 'Total reserves and surplus',
} as const;

function reserveRows(a: { crr: number; sp: number; gen: number; pl: number }): FormatRow[] {
  return [row(R.crr, [a.crr]), row(R.sp, [a.sp]), row(R.gen, [a.gen]), row(R.pl, [a.pl]), row(R.total, [a.crr + a.sp + a.gen + a.pl], { subtotal: true })];
}

const RESERVE_ALTS = {
  [R.crr]: ['Capital Redemption Reserve Account'],
  [R.sp]: ['Securities Premium Account'],
  [R.pl]: ['Profit and Loss Account', 'Profit and Loss'],
  [R.total]: ['Total', 'Reserves and surplus'],
};

/** Balances that keep every reserve positive after a transfer met wholly from General Reserve. */
function pickReserves(rng: Rng, crr: number, premium: number) {
  return { gen: crr + rng.step(20000, 150000, 10000), pl: premium + rng.step(20000, 150000, 10000), sp: rng.step(20000, 120000, 10000) };
}

export const formatReservesNoteTemplate: Template<FormatQuestion> = {
  ...meta('A23.format-reserves-note', 'c9', 'format', 'medium', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const y = pickYear(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 6));
    const crr = nominalOf(p) - freshCapital(f);
    const premium = premiumOf(p);
    const received = f.n * f.premium;
    const { gen, pl, sp } = pickReserves(rng, crr, premium);
    const after = { crr, sp: sp + received, gen: gen - crr, pl: pl - premium };
    const total = after.crr + after.sp + after.gen + after.pl;
    return formatBody(rng, {
      prompt: rich(`During the year ended ${yearEnd(y)}, ${company} redeemed its ${prefWords(p)}, ${atWords(p)}, issuing ${freshWords(f)} for the purpose. Prepare the reserves and surplus note just after the redemption.`, [
        factsTable([
          ...prefRows(p),
          ['Equity shares issued', grouped(f.n)],
          ['Face value per equity share', rupees(f.face)],
          ['Premium per equity share', rupees(f.premium)],
          ['General Reserve before redemption', rupees(gen)],
          ['Profit and Loss Account before redemption (credit)', rupees(pl)],
          ['Securities Premium before redemption', rupees(sp)],
        ]),
      ]),
      conventions: [S133, PROCEEDS, CRR_ORDER, PREMIUM_PL, 'Ignore profit for the year and every other movement.', WHOLE],
      hints: ['Work out the transfer: nominal value less proceeds.', 'Securities premium rises by the premium on the fresh issue.', 'General Reserve falls by the transfer; Profit and Loss falls by the premium on redemption.'],
      working: [
        { title: 'Capital Redemption Reserve', text: `${rupees(nominalOf(p))} - ${rupees(freshCapital(f))} = ${rupees(crr)}` },
        { title: 'Securities Premium', text: `${rupees(sp)} + ${rupees(received)} = ${rupees(after.sp)}` },
        { title: 'General Reserve', text: `${rupees(gen)} - ${rupees(crr)} = ${rupees(after.gen)}` },
        { title: 'Profit and Loss', text: `${rupees(pl)} - ${rupees(premium)} = ${rupees(after.pl)}` },
      ],
      explanation: `The transfer moves ${rupees(crr)} from General Reserve to Capital Redemption Reserve, the fresh issue adds ${rupees(received)} of premium, and the premium on redemption takes ${rupees(premium)} from Profit and Loss, giving ${rupees(total)}.`,
      title: `Note: Reserves and surplus of ${company}`,
      columns: ['₹'],
      answer: reserveRows(after),
      alternatives: RESERVE_ALTS,
      distractors: ['Capital Reserve', 'Calls in advance', 'Preference share capital', 'Premium on Redemption of Preference Shares'],
      errors: [
        err(R.crr, 'Counted the securities premium received as proceeds.', 'Proceeds are the amount credited to share capital.', true),
        err(R.pl, 'Did not write off the premium on redemption.', 'The premium is met out of profits before the shares are redeemed.'),
        err(R.sp, 'Wrote the premium on redemption off against securities premium.', 'This company must provide it out of profits.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    const n = f('Equity shares issued');
    const crr = nominal - n * f('Face value per equity');
    return formatOk(q, reserveRows({ crr, sp: f('Securities Premium before') + n * f('Premium per equity'), gen: f('General Reserve before') - crr, pl: f('Profit and Loss Account before') - premium }));
  },
};

// ---------------------------------------------------------------- balance sheet extract

const B = {
  equity: 'Equity share capital',
  pref: 'Preference share capital (partly paid)',
  ...R,
  funds: 'Total shareholders’ funds',
  bank: 'Cash and cash equivalents (bank)',
} as const;

function extractRows(a: { equity: number; pref: number; crr: number; sp: number; gen: number; pl: number; bank: number }): FormatRow[] {
  return [
    row(B.equity, [a.equity]),
    row(B.pref, [a.pref]),
    row(B.crr, [a.crr]),
    row(B.sp, [a.sp]),
    row(B.gen, [a.gen]),
    row(B.pl, [a.pl]),
    row(B.funds, [a.equity + a.pref + a.crr + a.sp + a.gen + a.pl], { subtotal: true }),
    row(B.bank, [a.bank]),
  ];
}

export const formatBsExtractTemplate: Template<FormatQuestion> = {
  ...meta('A23.format-bs-extract', 'c9', 'format', 'complex', 5),
  generate(rng) {
    const company = pickCompany(rng);
    const y = pickYear(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 6));
    const crr = nominalOf(p) - freshCapital(f);
    const premium = premiumOf(p);
    const received = f.n * f.premium;
    const { gen, pl, sp } = pickReserves(rng, crr, premium);
    const equityBefore = 100000 * rng.int(10, 40);
    const partN = (p.face === 100 ? 100 : 1000) * rng.int(5, 30);
    const partPaid = (p.face * rng.pick([60, 70, 80])) / 100;
    const bankAfter = rng.step(20000, 200000, 10000);
    const bank = bankAfter + payableOf(p) - freshCash(f);
    if (bank <= 0) return null;
    const a = { equity: equityBefore + freshCapital(f), pref: partN * partPaid, crr, sp: sp + received, gen: gen - crr, pl: pl - premium, bank: bankAfter };
    const funds = a.equity + a.pref + a.crr + a.sp + a.gen + a.pl;
    return formatBody(rng, {
      prompt: rich(`${company} redeemed its fully paid preference shares ${atWords(p)}, issuing ${freshWords(f)} for the purpose, on 31 March ${y + 1}. It also has ${grouped(partN)} partly paid preference shares of ${rupees(p.face)} each. Prepare the extract of its balance sheet just after the redemption.`, [
        factsTable([
          ...prefRows(p),
          ['Partly paid preference shares', grouped(partN)],
          ['Called up and paid per partly paid share', rupees(partPaid)],
          ['Equity share capital before', rupees(equityBefore)],
          ['Equity shares issued', grouped(f.n)],
          ['Face value per equity share', rupees(f.face)],
          ['Premium per equity share', rupees(f.premium)],
          ['General Reserve before', rupees(gen)],
          ['Profit and Loss Account before (credit)', rupees(pl)],
          ['Securities Premium before', rupees(sp)],
          ['Bank balance before', rupees(bank)],
        ]),
      ]),
      conventions: [S133, MIXED, SCHEDULE_III, PROCEEDS, CRR_ORDER, PREMIUM_PL, 'Ignore every other movement.', WHOLE],
      hints: ['Partly paid shares stay at the amount paid up.', 'The fully paid preference capital disappears; new equity capital and the reserve replace it.', 'The bank gains the whole issue price and loses the amount payable.'],
      working: [
        { title: 'Equity share capital', text: `${rupees(equityBefore)} + ${rupees(freshCapital(f))} = ${rupees(a.equity)}` },
        { title: 'Partly paid preference', text: `${grouped(partN)} × ${rupees(partPaid)} = ${rupees(a.pref)}` },
        { title: 'Capital Redemption Reserve', text: `${rupees(nominalOf(p))} - ${rupees(freshCapital(f))} = ${rupees(crr)}` },
        { title: 'Bank', text: `${rupees(bank)} + ${rupees(freshCash(f))} - ${rupees(payableOf(p))} = ${rupees(bankAfter)}` },
      ],
      explanation: `The fully paid preference shares of ${rupees(nominalOf(p))} go, but new equity capital of ${rupees(freshCapital(f))} and the reserve of ${rupees(crr)} replace them, so the capital base is kept. The partly paid shares stay, and shareholders’ funds stand at ${rupees(funds)}.`,
      title: `Balance sheet extract of ${company}`,
      columns: ['₹'],
      answer: extractRows(a),
      alternatives: {
        ...RESERVE_ALTS,
        [B.equity]: ['Equity Share Capital'],
        [B.pref]: ['Preference share capital', 'Partly paid preference share capital'],
        [B.funds]: ['Total', 'Shareholders’ funds'],
        [B.bank]: ['Bank', 'Cash and cash equivalents'],
      },
      distractors: ['Capital Reserve', 'Calls in arrears', 'Premium on Redemption of Preference Shares', 'Preference Shareholders'],
      errors: [
        err(B.pref, 'Redeemed the partly paid shares too.', 'Only fully paid shares can be redeemed.', true),
        err(B.crr, 'Counted the securities premium received as proceeds.', 'Proceeds are the amount credited to share capital.'),
        err(B.bank, 'Took the fresh issue into the bank at face value.', 'The bank receives the whole issue price, premium included.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    const n = f('Equity shares issued');
    const face = f('Face value per equity');
    const per = f('Premium per equity');
    const crr = nominal - n * face;
    return formatOk(
      q,
      extractRows({
        equity: f('Equity share capital before') + n * face,
        pref: f('Partly paid preference shares') * f('Called up and paid per partly'),
        crr,
        sp: f('Securities Premium before') + n * per,
        gen: f('General Reserve before') - crr,
        pl: f('Profit and Loss Account before') - premium,
        bank: f('Bank balance before') + n * (face + per) - nominal - premium,
      }),
    );
  },
};

// ---------------------------------------------------------------- Preference Shareholders Account

const H = {
  capital: 'By Redeemable Preference Share Capital A/c',
  premium: 'By Premium on Redemption of Preference Shares A/c',
  bank: 'To Bank A/c',
  cd: 'To Balance c/d',
  total: 'Totals',
  bd: 'By Balance b/d',
} as const;

function holderRows(nominal: number, premium: number, paid: number): FormatRow[] {
  const pay = nominal + premium;
  return [row(H.capital, [null, nominal]), row(H.premium, [null, premium]), row(H.bank, [paid, null]), row(H.cd, [pay - paid, null]), row(H.total, [pay, pay], { subtotal: true }), row(H.bd, [null, pay - paid])];
}

export const formatHoldersAccountTemplate: Template<FormatQuestion> = {
  ...meta('A23.format-holders-account', 'c9', 'format', 'medium', 4),
  generate(rng) {
    const company = pickCompany(rng);
    const y = pickYear(rng);
    const p = pickPref(rng);
    const u = p.face === 100 ? 100 * rng.int(1, 9) : 1000 * rng.int(1, 9);
    const nominal = nominalOf(p);
    const premium = premiumOf(p);
    const each = (p.face * (100 + p.pct)) / 100;
    const paid = (p.n - u) * each;
    return formatBody(rng, {
      prompt: rich(`In the year ended ${yearEnd(y)}, ${company} redeemed its ${prefWords(p)}, ${atWords(p)}. All the holders were paid except those of ${shares(u)}, who could not be traced by the year end. Prepare the Preference Shareholders Account.`, [
        factsTable([...prefRows(p), ['Shares whose holders could not be traced', grouped(u)]]),
      ]),
      conventions: [S133, 'Close the account for the year and bring down any balance.', WHOLE],
      hints: ['Credit the account with everything due: capital and premium.', 'Debit the cash actually paid.', 'The balance is what is still owed.'],
      working: [
        { title: 'Due', text: `${rupees(nominal)} + ${rupees(premium)} = ${rupees(nominal + premium)}` },
        { title: 'Paid', text: `${grouped(p.n - u)} × ${perShare(each)} = ${rupees(paid)}` },
        { title: 'Still owed', text: `${grouped(u)} × ${perShare(each)} = ${rupees(u * each)}` },
      ],
      explanation: `The account is credited with ${rupees(nominal + premium)} and debited with the ${rupees(paid)} paid. The credit balance of ${rupees(u * each)} is a liability to the holders who could not be traced.`,
      title: 'Preference Shareholders Account',
      columns: ['Dr ₹', 'Cr ₹'],
      answer: holderRows(nominal, premium, paid),
      alternatives: {
        [H.capital]: ['By Preference Share Capital A/c'],
        [H.premium]: ['By Premium on Redemption A/c'],
        [H.bank]: ['To Bank'],
        [H.cd]: ['To Balance carried down'],
        [H.total]: ['Total'],
        [H.bd]: ['By Balance brought down'],
      },
      distractors: ['By Bank A/c', 'To Capital Redemption Reserve A/c', 'By Profit and Loss A/c', 'To Securities Premium A/c'],
      errors: [
        err(H.bank, 'Recorded the whole amount as paid.', 'The holders who could not be traced have not been paid.', true),
        err(H.premium, 'Left out the premium.', 'The holders are owed the premium as well.'),
        err(H.bd, 'Treated the unpaid amount as cancelled.', 'It remains a liability until it is paid.'),
      ],
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal, premium } = readPref(f);
    const n = f('Preference shares redeemed');
    const pay = nominal + premium;
    return formatOk(q, holderRows(nominal, premium, (pay * (n - f('Shares whose holders'))) / n));
  },
};

export const formatTemplates: Template[] = [formatReservesNoteTemplate, formatBsExtractTemplate, formatHoldersAccountTemplate];
