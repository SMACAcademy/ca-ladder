/**
 * A20 examiner probe: every answer recomputed from the printed question alone (prompt text and tables),
 * for seeds well beyond the report, with every branch the generators can take forced to appear.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { fact } from '@/content/facts';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/A/A20';

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 4);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;

const num = (s: string | undefined): number => {
  if (s === undefined) throw new Error('missing figure');
  return Number(s.replace(/[^\d.]/g, ''));
};
const grab = (text: string, re: RegExp): number => num(re.exec(text)?.[1]);
const row = (q: Question, label: string, table = 1): string | undefined => q.prompt.tables?.[table]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];
const fig = (q: Question, label: string, table = 1) => num(row(q, label, table));

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthIndex = (d: string) => {
  const [, m, y] = /1 (\w+) (\d{4})/.exec(d) ?? [];
  return Number(y) * 12 + MONTHS.indexOf(m ?? '');
};

interface Terms {
  app: number;
  allot: number;
  premium: number;
  calls: number[];
  face: number;
}
function terms(q: Question, table = 0): Terms {
  const rows = q.prompt.tables?.[table]?.rows ?? [];
  const app = num(rows.find((r) => r[0] === 'On application')?.[1]);
  const allotRow = rows.find((r) => (r[0] ?? '').startsWith('On allotment'));
  const allot = num(allotRow?.[1]);
  const pm = /premium of ₹ ([\d,]+)/.exec(allotRow?.[0] ?? '');
  const premium = pm ? num(pm[1]) : 0;
  const calls = rows.filter((r) => / call$/.test(r[0] ?? '')).map((r) => num(r[1]));
  return { app, allot, premium, calls, face: app + allot - premium + calls.reduce((a, b) => a + b, 0) };
}

/** Capital still unpaid per share, and whether the allotment (and with it any premium) is unpaid. */
function unpaid(cell: string, t: Terms) {
  const parts = cell.toLowerCase().split('; ');
  const allot = parts.includes('allotment');
  const callNames = t.calls.length === 1 ? ['first and final call'] : ['first call', 'final call'];
  const calls = callNames.map((n) => parts.includes(n));
  const capital = (allot ? t.allot - t.premium : 0) + t.calls.reduce((s, c, i) => s + (calls[i] ? c : 0), 0);
  return { allot, calls, capital, paidCapital: t.face - capital };
}

const key = (l: EntryLine) => `${l.side}|${l.account}|${l.amount}`;
const same = (a: EntryLine[], b: EntryLine[]) => expect([...a].map(key).sort()).toEqual([...b].filter((l) => l.amount !== 0).map(key).sort());
const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });
const callAc = (i: number, n: number) => (n === 1 ? 'Equity Share First and Final Call A/c' : i === 0 ? 'Equity Share First Call A/c' : 'Equity Share Final Call A/c');

function forfeitEntry(t: Terms, u: ReturnType<typeof unpaid>, k: number): EntryLine[] {
  return [
    dr('Equity Share Capital A/c', k * t.face),
    ...(u.allot && t.premium > 0 ? [dr('Securities Premium A/c', k * t.premium)] : []),
    ...(u.allot ? [cr('Equity Share Allotment A/c', k * t.allot)] : []),
    ...t.calls.flatMap((c, i) => (u.calls[i] ? [cr(callAc(i, t.calls.length), k * c)] : [])),
    cr('Share Forfeiture A/c', k * u.paidCapital),
  ];
}

describe('A20 probe: numeric answers from the printed question', () => {
  it('allotment due, cash before the final call, and both interest templates', () => {
    const seen = { cashPremium: 0, cashPar: 0, arrearsYears: new Set<number>() };
    for (const s of SEEDS) {
      let q = build<NumericQuestion>('A20.num-allotment-due', s);
      expect(q.answer).toBe(grab(q.prompt.text, /([\d,]+) equity shares/) * terms(q).allot);

      q = build<NumericQuestion>('A20.num-cash-before-final-call', s);
      const t = terms(q);
      const k = fig(q, 'Shares issued and allotted');
      const a = num(q.prompt.tables?.[1]?.rows.find((r) => /did not pay the first call/.test(r[0] ?? ''))?.[1]);
      const b = num(q.prompt.tables?.[1]?.rows.find((r) => /paid the final call along/.test(r[0] ?? ''))?.[1]);
      expect(t.calls).toHaveLength(2);
      expect(q.answer).toBe(k * (t.app + t.allot) + (k - a) * (t.calls[0] ?? 0) + b * (t.calls[1] ?? 0));
      if (t.premium > 0) seen.cashPremium++;
      else seen.cashPar++;

      q = build<NumericQuestion>('A20.num-interest-arrears', s);
      const due = /due on (1 \w+ \d{4})/.exec(q.prompt.text)?.[1] ?? '';
      const paid = /paid on (1 \w+ \d{4})/.exec(q.prompt.text)?.[1] ?? '';
      const rate = fact('tableFCallsInArrearsMaxPct', `${due.slice(-4)}-01-01`);
      expect(rate).toBe(10);
      expect(q.conventions.join(' ')).toContain('10% a year, the Table F rate in force from 1 April 2014');
      const owed = grab(q.prompt.text, /holds ([\d,]+) shares/) * grab(q.prompt.text, /call of ₹ ([\d,]+) per share/);
      expect(q.answer).toBe(Math.round((owed * rate * (monthIndex(paid) - monthIndex(due))) / 1200));
      seen.arrearsYears.add(Number(due.slice(-4)));

      q = build<NumericQuestion>('A20.num-interest-advance', s);
      expect(q.prompt.text).not.toMatch(/Ltd\.\./);
      const from = /on (1 \w+ \d{4})\. The company/.exec(q.prompt.text)?.[1] ?? '';
      const to = /payable on (1 \w+ \d{4})/.exec(q.prompt.text)?.[1] ?? '';
      expect(q.conventions.join(' ')).toContain('12% a year, the Table F ceiling in force from 1 April 2014');
      const adv = grab(q.prompt.text, /holds ([\d,]+) shares/) * grab(q.prompt.text, /final call of ₹ ([\d,]+) per share/);
      expect(q.answer).toBe(Math.round((adv * 12 * (monthIndex(to) - monthIndex(from))) / 1200));
    }
    expect(seen.cashPremium).toBeGreaterThan(0);
    expect(seen.cashPar).toBeGreaterThan(0);
    expect(Math.min(...seen.arrearsYears)).toBeGreaterThanOrEqual(2015);
  });

  it('pro-rata allotment cash and refunds, with the surplus-refund branch forced', () => {
    let surplus = 0;
    let none = 0;
    for (let s = 1; s <= 400; s++) {
      let q = build<NumericQuestion>('A20.num-prorata-allotment-cash', s);
      let t = terms(q);
      const n = grab(q.prompt.text, /offered ([\d,]+) equity/);
      const m = grab(q.prompt.text, /received for ([\d,]+) shares/);
      const applied = grab(q.prompt.text, /applied for ([\d,]+) shares/);
      const allotted = (applied * n) / m;
      expect(Number.isInteger(allotted)).toBe(true);
      expect((applied - allotted) * t.app).toBeLessThan(allotted * t.allot);
      expect(q.answer).toBe(allotted * t.allot - (applied - allotted) * t.app);

      q = build<NumericQuestion>('A20.num-prorata-refund', s);
      t = terms(q);
      const offered = grab(q.prompt.text, /offered ([\d,]+) equity/);
      const received = grab(q.prompt.text, /received for ([\d,]+) shares/);
      const rejected = grab(q.prompt.text, /Applications for ([\d,]+) shares were rejected/);
      const excess = (received - rejected - offered) * t.app;
      const extra = Math.max(0, excess - offered * t.allot);
      expect(q.answer).toBe(rejected * t.app + extra);
      if (extra > 0) surplus++;
      else none++;
    }
    expect(surplus).toBeGreaterThan(0);
    expect(none).toBeGreaterThan(0);
  });

  it('forfeited amounts, capital reserve, lowest re-issue price, with every unpaid pattern forced', () => {
    const seen = { premAllot: 0, premCalls: 0, crAllot: 0, crCalls: 0, minPrem: 0, minAllot: 0 };
    for (const s of SEEDS) {
      let q = build<NumericQuestion>('A20.num-forfeited-amount-par', s);
      let t = terms(q);
      let u = unpaid(row(q, 'Instalments not paid') ?? '', t);
      expect(t.premium).toBe(0);
      expect(q.answer).toBe(fig(q, 'Shares held by') * u.paidCapital);

      q = build<NumericQuestion>('A20.num-forfeit-premium', s);
      t = terms(q);
      u = unpaid(row(q, 'Instalments not paid') ?? '', t);
      expect(t.premium).toBeGreaterThan(0);
      expect(q.answer).toBe(fig(q, 'Shares held by') * u.paidCapital);
      if (u.allot) {
        seen.premAllot++;
        expect(u.paidCapital).toBe(t.app);
      } else seen.premCalls++;

      q = build<NumericQuestion>('A20.num-capital-reserve', s);
      t = terms(q);
      u = unpaid(row(q, 'Instalments not paid') ?? '', t);
      const j = fig(q, 'Shares re-issued');
      const d = t.face - fig(q, 'Re-issue price');
      expect(d).toBeGreaterThan(0);
      expect(d).toBeLessThanOrEqual(u.paidCapital);
      expect(j).toBeLessThan(fig(q, 'Shares held by'));
      expect(q.answer).toBe(j * (u.paidCapital - d));
      if (u.allot) seen.crAllot++;
      else seen.crCalls++;

      q = build<NumericQuestion>('A20.num-min-reissue-price', s);
      t = terms(q);
      u = unpaid(row(q, 'Instalments not paid') ?? '', t);
      expect(q.answer).toBe(t.face - u.paidCapital);
      expect(q.answer).toBe(u.capital);
      if (t.premium > 0) seen.minPrem++;
      if (u.allot) seen.minAllot++;
    }
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
  });

  it('capital reserve after a pro-rata allotment forfeits all the application money', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A20.num-capital-reserve-prorata', s);
      const t = terms(q);
      const n = grab(q.prompt.text, /offered ([\d,]+) equity/);
      const m = grab(q.prompt.text, /received for ([\d,]+) shares/);
      const applied = grab(q.prompt.text, /applied for ([\d,]+) shares/);
      const j = grab(q.prompt.text, /Later ([\d,]+) of them/);
      const price = grab(q.prompt.text, /at ₹ ([\d,]+) per share as fully paid/);
      const allotted = (applied * n) / m;
      // The excess is fully absorbed by allotment, so nothing was refunded to this applicant.
      expect((applied - allotted) * t.app).toBeLessThan(allotted * t.allot);
      const perShare = (applied * t.app) / allotted;
      expect(t.face - price).toBeLessThanOrEqual(perShare);
      expect(q.answer).toBeCloseTo(j * perShare - j * (t.face - price), 6);
      expect(Number.isInteger(q.answer)).toBe(true);
    }
  });

  it('shares issued to a vendor and the total share capital', () => {
    for (const s of SEEDS) {
      let q = build<NumericQuestion>('A20.num-shares-to-vendor', s);
      const price = grab(q.prompt.text, /for ₹ ([\d,]+)\./);
      const cheque = grab(q.prompt.text, /paid ₹ ([\d,]+) by cheque/);
      const face = grab(q.prompt.text, /shares of ₹ ([\d,]+) each/);
      const pm = /premium of ₹ ([\d,]+)/.exec(q.prompt.text);
      expect(q.answer).toBe((price - cheque) / (face + (pm ? num(pm[1]) : 0)));

      q = build<NumericQuestion>('A20.num-share-capital-total', s);
      const sub = fig(q, 'Equity shares issued and subscribed', 0);
      const called = fig(q, 'Amount called up per share', 0);
      const forf = fig(q, 'Shares forfeited', 0);
      const recd = fig(q, 'Amount received per forfeited share', 0);
      const arrears = fig(q, 'Shares (not forfeited)', 0) * fig(q, 'Unpaid call per share', 0);
      expect(recd).toBeLessThan(called);
      expect(q.answer).toBe((sub - forf) * called - arrears + forf * recd);
    }
  });
});

describe('A20 probe: entries, formats and sets from the printed question', () => {
  it('instalment, arrears, advance, pro-rata and vendor entries', () => {
    for (const s of SEEDS) {
      let q = build<EntryQuestion>('A20.entry-allotment-due', s);
      let t = terms(q);
      let n = grab(q.prompt.text, /([\d,]+) equity shares/);
      same(q.answer, [dr('Equity Share Allotment A/c', n * t.allot), cr('Equity Share Capital A/c', n * (t.allot - t.premium)), cr('Securities Premium A/c', n * t.premium)]);

      q = build<EntryQuestion>('A20.entry-application-received', s);
      t = terms(q);
      n = grab(q.prompt.text, /received for ([\d,]+) shares/);
      same(q.answer, [dr('Bank A/c', n * t.app), cr('Equity Share Application A/c', n * t.app)]);

      q = build<EntryQuestion>('A20.entry-call-arrears', s);
      t = terms(q);
      n = grab(q.prompt.text, /has ([\d,]+) equity shares/);
      const k = grab(q.prompt.text, /who holds ([\d,]+) shares/);
      const name = /The (first and final call|first call|final call) was made/.exec(q.prompt.text)?.[1] ?? '';
      const i = name === 'final call' ? 1 : 0;
      const c = t.calls[i] ?? NaN;
      same(q.answer, [dr('Bank A/c', (n - k) * c), dr('Calls in Arrears A/c', k * c), cr(callAc(i, t.calls.length), n * c)]);

      q = build<EntryQuestion>('A20.entry-calls-in-advance', s);
      t = terms(q);
      n = grab(q.prompt.text, /allotted ([\d,]+) equity/);
      const h = grab(q.prompt.text, /who holds ([\d,]+) shares/);
      const nm = /paid the (first and final call|first call|final call) money in advance/.exec(q.prompt.text)?.[1] ?? '';
      const adv = h * (t.calls[nm === 'final call' ? 1 : 0] ?? NaN);
      same(q.answer, [dr('Bank A/c', n * t.allot + adv), cr('Equity Share Allotment A/c', n * t.allot), cr('Calls in Advance A/c', adv)]);
      expect(q.accounts).toContain('Calls in Advance A/c');

      q = build<EntryQuestion>('A20.entry-prorata-adjustment', s);
      t = terms(q);
      const off = grab(q.prompt.text, /offered ([\d,]+) equity/);
      const rec = grab(q.prompt.text, /applications for ([\d,]+) shares/);
      const rej = grab(q.prompt.text, /Applications for ([\d,]+) shares were rejected/);
      const excess = (rec - rej - off) * t.app;
      const toAllot = Math.min(excess, off * t.allot);
      same(q.answer, [dr('Equity Share Application A/c', rec * t.app), cr('Equity Share Capital A/c', off * t.app), cr('Equity Share Allotment A/c', toAllot), cr('Bank A/c', rej * t.app + excess - toAllot)]);

      q = build<EntryQuestion>('A20.entry-vendor-shares', s);
      const price = grab(q.prompt.text, /for ₹ ([\d,]+), and/);
      const face = grab(q.prompt.text, /shares of ₹ ([\d,]+) each/);
      const pm = /premium of ₹ ([\d,]+)/.exec(q.prompt.text);
      const prem = pm ? num(pm[1]) : 0;
      const vendor = /crediting (.+? A\/c)\./.exec(q.prompt.text)?.[1] ?? '';
      const count = price / (face + prem);
      expect(Number.isInteger(count)).toBe(true);
      same(q.answer, [dr(vendor, price), cr('Equity Share Capital A/c', count * face), cr('Securities Premium A/c', count * prem)]);
    }
  });

  it('forfeiture entries, at par and at a premium, with the premium reversed only when unpaid', () => {
    const seen = { parTwoCalls: 0, parOneCall: 0, premAllot: 0, premCalls: 0 };
    for (const s of SEEDS) {
      for (const id of ['A20.entry-forfeit-par', 'A20.entry-forfeit-premium']) {
        const q = build<EntryQuestion>(id, s);
        const t = terms(q);
        const u = unpaid(row(q, 'Instalments not paid') ?? '', t);
        same(q.answer, forfeitEntry(t, u, fig(q, 'Shares held by')));
        // Every account used by a named mistake can be chosen, so the mistake can be made and diagnosed.
        for (const e of q.errors) for (const l of e.value) expect(q.accounts, `${id} ${s}: ${e.mistake}`).toContain(l.account);
        if (id.endsWith('par')) {
          if (t.calls.length === 2) seen.parTwoCalls++;
          else seen.parOneCall++;
        } else if (u.allot) seen.premAllot++;
        else seen.premCalls++;
        if (id.endsWith('premium')) {
          for (const e of q.errors) {
            const d = e.value.filter((l) => l.side === 'dr').reduce((a, l) => a + l.amount, 0);
            const c = e.value.filter((l) => l.side === 'cr').reduce((a, l) => a + l.amount, 0);
            expect(d, `${s}: ${e.mistake}`).toBe(c);
          }
        }
      }
    }
    for (const [k, v] of Object.entries(seen)) expect(v, k).toBeGreaterThan(0);
  });

  it('re-issue and capital-reserve transfer entries, including a re-issue above face value', () => {
    const seen = { discount: 0, premium: 0 };
    for (let s = 1; s <= 300; s++) {
      let q = build<EntryQuestion>('A20.entry-reissue', s);
      const face = grab(q.prompt.text, /shares of ₹ ([\d,]+) each/);
      let j = fig(q, 'Shares re-issued', 0);
      let price = fig(q, 'Re-issue price', 0);
      let f = fig(q, 'Amount forfeited per share', 0);
      expect(face - price).toBeLessThanOrEqual(f);
      same(q.answer, [dr('Bank A/c', j * price), dr('Share Forfeiture A/c', j * Math.max(0, face - price)), cr('Equity Share Capital A/c', j * face), cr('Securities Premium A/c', j * Math.max(0, price - face))]);
      if (price > face) seen.premium++;
      else seen.discount++;

      q = build<EntryQuestion>('A20.entry-capital-reserve-transfer', s);
      const face2 = grab(q.prompt.text, /shares of ₹ ([\d,]+) each/);
      j = fig(q, 'Shares re-issued', 0);
      price = fig(q, 'Re-issue price', 0);
      f = fig(q, 'Amount forfeited per share', 0);
      expect(j).toBeLessThan(fig(q, 'Shares forfeited earlier', 0));
      const gain = j * (f - Math.max(0, face2 - price));
      same(q.answer, [dr('Share Forfeiture A/c', gain), cr('Capital Reserve A/c', gain)]);
    }
    expect(seen.premium).toBeGreaterThan(0);
    expect(seen.discount).toBeGreaterThan(0);
  });

  it('the Share Forfeiture Account and the share capital note', () => {
    const calledShort = { partly: 0, fully: 0 };
    for (const s of SEEDS) {
      let q = build<FormatQuestion>('A20.format-forfeiture-account', s);
      const t = terms(q);
      const u = unpaid(row(q, 'Instalments not paid') ?? '', t);
      const k = fig(q, 'Shares held by');
      const j = fig(q, 'Shares re-issued');
      const d = t.face - fig(q, 'Re-issue price');
      expect(d).toBeLessThanOrEqual(u.paidCapital);
      const cell = (label: string) => {
        const r = q.answer.find((x) => x.label === label);
        return r?.cells.find((c) => c !== null) ?? null;
      };
      expect(cell('By Equity Share Capital A/c')).toBe(k * u.paidCapital);
      expect(cell('To Equity Share Capital A/c')).toBe(j * d);
      expect(cell('To Capital Reserve A/c')).toBe(j * (u.paidCapital - d));
      expect(cell('To Balance c/d')).toBe((k - j) * u.paidCapital);
      expect(cell('By Balance b/d')).toBe((k - j) * u.paidCapital);

      q = build<FormatQuestion>('A20.format-share-capital-note', s);
      const face = fig(q, 'Face value per share', 0);
      const called = fig(q, 'Amount called up per share', 0);
      const forf = fig(q, 'Shares forfeited', 0);
      const sub = fig(q, 'Equity shares subscribed', 0);
      const arrears = fig(q, 'Shares (not forfeited)', 0) * fig(q, 'Unpaid call per share', 0);
      const added = forf * fig(q, 'Amount received per forfeited share', 0);
      const want: Record<string, number> = {
        'Authorised capital': fig(q, 'Authorised equity shares', 0) * face,
        'Issued capital': fig(q, 'Equity shares issued', 0) * face,
        'Subscribed and called-up capital': (sub - forf) * called,
        'Less: Calls in arrears': arrears,
        'Add: Forfeited shares (amount originally paid up)': added,
        'Total share capital': (sub - forf) * called - arrears + added,
      };
      expect(Object.fromEntries(q.answer.map((r) => [r.label, r.cells[0]]))).toEqual(want);
      if (called < face) calledShort.partly++;
      else calledShort.fully++;
    }
    expect(calledShort.partly).toBeGreaterThan(0);
    expect(calledShort.fully).toBeGreaterThan(0);
  });

  it('both sets, item by item', () => {
    for (const s of SEEDS) {
      let q = build<SetQuestion>('A20.set-forfeit-reissue', s);
      let t = terms(q);
      expect(t.calls).toHaveLength(1);
      const c = t.calls[0] ?? NaN;
      let n = grab(q.prompt.text, /issued ([\d,]+) equity/);
      const k = grab(q.prompt.text, /who held ([\d,]+) shares/);
      const it = q.items as EntryQuestion[];
      const j = grab(it[3]?.prompt.text ?? '', /re-issue of ([\d,]+) of/);
      const price = grab(it[3]?.prompt.text ?? '', /at ₹ ([\d,]+) each/);
      const d = t.face - price;
      expect(d).toBeLessThanOrEqual(t.app);
      same(it[0]?.answer ?? [], [dr('Bank A/c', (n - k) * t.allot), cr('Equity Share Allotment A/c', (n - k) * t.allot)]);
      same(it[1]?.answer ?? [], [dr('Bank A/c', (n - k) * c), cr('Equity Share First and Final Call A/c', (n - k) * c)]);
      same(it[2]?.answer ?? [], forfeitEntry(t, { allot: true, calls: [true], capital: t.face - t.app, paidCapital: t.app }, k));
      same(it[3]?.answer ?? [], [dr('Bank A/c', j * price), dr('Share Forfeiture A/c', j * d), cr('Equity Share Capital A/c', j * t.face)]);
      same(it[4]?.answer ?? [], [dr('Share Forfeiture A/c', j * (t.app - d)), cr('Capital Reserve A/c', j * (t.app - d))]);

      q = build<SetQuestion>('A20.set-issue-at-premium', s);
      t = terms(q);
      n = grab(q.prompt.text, /issued ([\d,]+) equity/);
      const items = q.items as EntryQuestion[];
      const last = items.at(-1) as EntryQuestion;
      const h = grab(last.prompt.text, /holding ([\d,]+) shares/);
      const call = t.calls[0] ?? NaN;
      expect(t.calls).toHaveLength(1);
      same(items[0]?.answer ?? [], [dr('Bank A/c', n * t.app), cr('Equity Share Application A/c', n * t.app)]);
      same(items[1]?.answer ?? [], [dr('Equity Share Application A/c', n * t.app), cr('Equity Share Capital A/c', n * t.app)]);
      same(items[2]?.answer ?? [], [dr('Equity Share Allotment A/c', n * t.allot), cr('Equity Share Capital A/c', n * (t.allot - t.premium)), cr('Securities Premium A/c', n * t.premium)]);
      same(items[3]?.answer ?? [], [dr('Bank A/c', n * t.allot), cr('Equity Share Allotment A/c', n * t.allot)]);
      same(items[4]?.answer ?? [], [dr('Equity Share First and Final Call A/c', n * call), cr('Equity Share Capital A/c', n * call)]);
      same(last.answer, [dr('Bank A/c', (n - h) * call), dr('Calls in Arrears A/c', h * call), cr('Equity Share First and Final Call A/c', n * call)]);
    }
  });
});

describe('A20 probe: theory', () => {
  const VERDICTS: [RegExp, boolean][] = [
    [/paid in advance on calls as part of its share capital/, false],
    [/pays on calls in advance is an expense/, true],
    [/calls in arrears as income/, true],
    [/unpaid amount is added to the subscribed capital/, false],
    [/transferred from Calls in Advance to the call account/, true],
    [/earns interest from/, false],
    [/premium had already been received, the Securities Premium Account is debited/, false],
    [/debits share capital with the amount called up/, true],
    [/credited to the Profit and Loss Account as income/, false],
    [/was due but never received/, true],
    [/is added to paid-up capital in the share capital note/, true],
    [/must refund the money/, false],
    [/sue and be sued/, true],
    [/dies, the company comes to an end/, false],
    [/only up to any amount unpaid/, true],
    [/private company may invite the public/, false],
    [/one person company has a single member/, true],
    [/owns part of the company’s factory/, false],
    [/maximum share capital a company may issue/, true],
    [/authorised capital of .* is added/, false],
    [/Subscribed capital can be more/, false],
    [/Reserve capital is the part of uncalled capital/, true],
    [/preferential right, over equity shareholders/, true],
    [/Paid-up capital can never be less/, false],
    [/calls received in advance under Other Current Liabilities/, true],
    [/Securities Premium Account as part of share capital/, false],
    [/re-issue of forfeited shares is shown under Reserves and Surplus/, true],
    [/calls in arrears as a current asset/, false],
    [/calls unpaid are deducted/, true],
    [/simply as shares issued for cash/, false],
    [/premium is credited to the Securities Premium Account, not to share capital/, true],
    [/Securities Premium Account to pay a dividend/, false],
    [/below their face value/, false],
    [/credited only with the face value/, true],
    [/revenue profit/, false],
    [/as fully paid bonus shares/, true],
  ];

  it('every true/false statement has the verdict the current law gives', () => {
    const statements = new Set<string>();
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      for (let s = 1; s <= 200; s++) {
        const q = buildQuestion(t, s).question as TfQuestion;
        const hit = VERDICTS.filter(([re]) => re.test(q.prompt.text));
        expect(hit, q.prompt.text).toHaveLength(1);
        expect(q.answer, q.prompt.text).toBe(hit[0]?.[1]);
        statements.add(hit[0]?.[0].source ?? '');
        if (/below their face value/.test(q.prompt.text)) {
          expect(q.reason).not.toMatch(/only exception/);
          expect(q.reason).toMatch(/Section 53/);
        }
      }
    }
    expect(statements.size).toBe(VERDICTS.length);
  });

  it('MCQ answers: pro-rata shares, capital amounts, every target and both premium-use questions', () => {
    const targets = new Set<string>();
    const asks = new Set<boolean>();
    for (const s of SEEDS) {
      let q = build<McqQuestion>('A20.mcq-prorata-shares', s);
      const ans = (x: McqQuestion) => x.options.find((o) => o.id === x.answer)?.text ?? '';
      const n = grab(q.prompt.text, /offered ([\d,]+) equity/);
      const m = grab(q.prompt.text, /applications for ([\d,]+) shares/);
      const a = grab(q.prompt.text, /applied for ([\d,]+) shares/);
      expect(num(ans(q))).toBe((a * n) / m);

      q = build<McqQuestion>('A20.mcq-capital-amount', s);
      const target = /what is the (subscribed|called-up|paid-up) capital/.exec(q.prompt.text)?.[1] ?? '';
      targets.add(target);
      const sub = fig(q, 'Equity shares subscribed', 0);
      const called = fig(q, 'Amount called up', 0);
      const want = target === 'subscribed' ? sub * fig(q, 'Face value', 0) : target === 'called-up' ? sub * called : sub * called - fig(q, 'Shares on which', 0) * fig(q, 'Unpaid call', 0);
      expect(num(ans(q))).toBe(want);

      q = build<McqQuestion>('A20.mcq-premium-use', s);
      const not = /may it NOT use/.test(q.prompt.text);
      asks.add(not);
      const allowed = /bonus shares|preliminary expenses|commission paid on|premium payable on redemption|Buying back/;
      expect(allowed.test(ans(q))).toBe(!not);
      for (const o of q.options.filter((x) => x.id !== q.answer)) expect(allowed.test(o.text), o.text).toBe(not);

      q = build<McqQuestion>('A20.mcq-company-type', s);
      for (const str of [...q.errors.map((e) => e.why), ...q.working.map((w) => w.text)]) expect(str).not.toMatch(/\b[Aa] unlimited\b|\b[Aa]n one\b/);
    }
    expect(targets).toEqual(new Set(['subscribed', 'called-up', 'paid-up']));
    expect(asks).toEqual(new Set([true, false]));
  });

  it('no learner-facing text doubles the full stop after Ltd.', () => {
    for (const t of templates) for (let s = 1; s <= 60; s++) expect(JSON.stringify(buildQuestion(t, s).question), t.id).not.toMatch(/Ltd\.\./);
  });
});
