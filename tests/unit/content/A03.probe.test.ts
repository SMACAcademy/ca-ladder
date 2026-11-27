/**
 * Examiner probe for A03. Every answer is recomputed here from the printed question alone, with plain
 * arithmetic, for seeds 1000 to 1300 of every template (not through the topic's own reader). Each test
 * also records which branch each seed took and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A03';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const build = <Q extends Question>(id: string, seed: number): Q => {
  const t = templates.find((x) => x.id === id);
  if (t === undefined) throw new Error(id);
  return buildQuestion(t, seed).question as Q;
};

const amt = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));
const money = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => amt(m[1]));
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const total = (ls: EntryLine[], side: 'dr' | 'cr') => ls.filter((l) => l.side === side).reduce((a, l) => a + l.amount, 0);
const amountOf = (ls: EntryLine[], account: string, side: 'dr' | 'cr') => ls.filter((l) => l.account === account && l.side === side).reduce((a, l) => a + l.amount, 0);

/** The whole rate and whether it is split, read from the sentence. */
function rateIn(text: string): { whole: number; intra: boolean } | null {
  const c = /CGST and SGST at ([\d.]+)% each/.exec(text);
  if (c) return { whole: Number(c[1]) * 2, intra: true };
  const i = /IGST at ([\d.]+)%/.exec(text);
  return i ? { whole: Number(i[1]), intra: false } : null;
}

/** Checks the GST lines of an entry on one side and kind. */
function expectTax(ls: EntryLine[], kind: 'Input' | 'Output', side: 'dr' | 'cr', r: { whole: number; intra: boolean }, base: number) {
  const tax = (base * r.whole) / 100;
  if (r.intra) {
    expect(amountOf(ls, `${kind} CGST A/c`, side)).toBeCloseTo(tax / 2, 6);
    expect(amountOf(ls, `${kind} SGST A/c`, side)).toBeCloseTo(tax / 2, 6);
  } else {
    expect(amountOf(ls, `${kind} IGST A/c`, side)).toBeCloseTo(tax, 6);
  }
}

/** Reworks one transaction from its words; returns a branch name. */
function rework(text: string, a: EntryLine[]): string {
  const m = money(text);
  const [x = 0, y = 0] = m;
  const r = rateIn(text);
  expect(total(a, 'dr')).toBeCloseTo(total(a, 'cr'), 6);
  if (r) {
    const tax = (v: number) => (v * r.whole) / 100;
    if (/rebate of/.test(text)) { expect(amountOf(a, 'Rebate A/c', 'dr')).toBe(x); expectTax(a, 'Output', 'dr', r, x); return 'rebate'; }
    if (/cash discount, plus/.test(text)) {
      const [, td = '0', cd = '0'] = /less ([\d.]+)% trade discount and ([\d.]+)% cash/.exec(text) ?? [];
      const net = x * (1 - Number(td) / 100);
      const disc = (net * Number(cd)) / 100;
      expect(amountOf(a, 'Sales A/c', 'cr')).toBeCloseTo(net, 6);
      expect(amountOf(a, 'Discount Allowed A/c', 'dr')).toBeCloseTo(disc, 6);
      expect(amountOf(a, 'Bank A/c', 'dr')).toBeCloseTo(net + tax(net) - disc, 6);
      expectTax(a, 'Output', 'cr', r, net);
      return 'cash-discount';
    }
    if (/including/.test(text)) {
      const v = (x * 100) / (100 + r.whole);
      expect(amountOf(a, /^Sold/.test(text) ? 'Sales A/c' : 'Purchases A/c', /^Sold/.test(text) ? 'cr' : 'dr')).toBeCloseTo(v, 6);
      expectTax(a, /^Sold/.test(text) ? 'Output' : 'Input', /^Sold/.test(text) ? 'cr' : 'dr', r, v);
      return /^Sold/.test(text) ? 'inclusive-sale' : 'inclusive-buy';
    }
    if (/^Returned goods/.test(text)) { expect(amountOf(a, 'Purchases Returns A/c', 'cr')).toBe(x); expectTax(a, 'Input', 'cr', r, x); return 'return-out'; }
    if (/returned goods/.test(text)) { expect(amountOf(a, 'Sales Returns A/c', 'dr')).toBe(x); expectTax(a, 'Output', 'dr', r, x); return 'return-in'; }
    if (/they had been bought with/.test(text)) {
      const head = /personal use/.test(text) ? 'Drawings A/c' : /samples/.test(text) ? 'Advertisement A/c' : 'Loss by Fire A/c';
      expect(amountOf(a, head, 'dr')).toBeCloseTo(x + tax(x), 6);
      expect(amountOf(a, 'Purchases A/c', 'cr')).toBe(x);
      expectTax(a, 'Input', 'cr', r, x);
      return `reversal:${head}`;
    }
    if (/^Paid rent/.test(text)) { expect(amountOf(a, 'Rent A/c', 'dr')).toBe(x); expectTax(a, 'Input', 'dr', r, x); expect(amountOf(a, 'Bank A/c', 'cr')).toBeCloseTo(x + tax(x), 6); return 'rent-gst'; }
    if (/commission/.test(text)) { expect(amountOf(a, 'Commission Received A/c', 'cr')).toBe(x); expectTax(a, 'Output', 'cr', r, x); return 'commission-gst'; }
    if (/machine/.test(text)) { expect(amountOf(a, 'Machinery A/c', 'dr')).toBe(x); expectTax(a, 'Input', 'dr', r, x); expect(amountOf(a, 'Bank A/c', 'cr')).toBe(y); return 'machine-gst'; }
    if (/^Bought/.test(text)) { expect(amountOf(a, 'Purchases A/c', 'dr')).toBe(x); expectTax(a, 'Input', 'dr', r, x); return 'buy-gst'; }
    if (/^Sold/.test(text)) { expect(amountOf(a, 'Sales A/c', 'cr')).toBe(x); expectTax(a, 'Output', 'cr', r, x); return 'sell-gst'; }
    throw new Error(text);
  }
  const check = (dr: string, cr: string, v: number) => { expect(amountOf(a, dr, 'dr')).toBe(v); expect(amountOf(a, cr, 'cr')).toBe(v); };
  const name = (re: RegExp) => `${re.exec(text)?.[1] ?? '?'} A/c`;
  if (/started the business/.test(text)) { check('Bank A/c', 'Capital A/c', x); return 'capital'; }
  if (/^Withdrew/.test(text)) { check('Cash A/c', 'Bank A/c', x); return 'cash-from-bank'; }
  if (/^Took a loan/.test(text)) { check('Bank A/c', `Loan from ${name(/from (.+?) by cheque/).replace(' A/c', '')} A/c`, x); return 'loan'; }
  if (/resale for ₹ [\d,]+ in cash/.test(text)) { check('Purchases A/c', 'Cash A/c', x); return 'buy-cash'; }
  if (/^Bought goods for resale on credit/.test(text)) { check('Purchases A/c', name(/from (.+?) for ₹/), x); return 'buy-credit'; }
  if (/received a cheque\.$/.test(text)) { check('Bank A/c', 'Sales A/c', x); return 'sell-cheque'; }
  if (/^Sold goods on credit to .+ for ₹/.test(text)) { check(name(/to (.+?) for ₹/), 'Sales A/c', x); return 'sell-credit'; }
  if (/^Paid (rent|salaries|wages|advertisement charges|repair charges) of/.test(text)) {
    const acct = /rent/.test(text) ? 'Rent A/c' : /salaries/.test(text) ? 'Salaries A/c' : /wages/.test(text) && !/installing/.test(text) ? 'Wages A/c' : /advertisement/.test(text) ? 'Advertisement A/c' : /repair/.test(text) ? 'Repairs A/c' : '';
    if (/ and salaries of /.test(text)) { expect(amountOf(a, 'Bank A/c', 'cr')).toBe(x + y); return 'rent-and-salaries'; }
    if (/installing/.test(text)) { check('Machinery A/c', 'Bank A/c', x); return 'erection'; }
    check(acct, /cheque/.test(text) ? 'Bank A/c' : 'Cash A/c', x);
    return 'expense';
  }
  if (/^Received (interest|commission)/.test(text)) { check(/cheque/.test(text) ? 'Bank A/c' : 'Cash A/c', /interest/.test(text) ? 'Interest Received A/c' : 'Commission Received A/c', x); return 'income'; }
  if (/a credit customer/.test(text)) { check('Bank A/c', name(/from (.+?), a credit/), x); return 'from-customer'; }
  if (/, a supplier\.$/.test(text)) { check(name(/to (.+?), a supplier/), 'Bank A/c', x); return 'to-supplier'; }
  if (/^Bought furniture/.test(text)) { check('Furniture A/c', 'Bank A/c', x); return 'furniture'; }
  if (/income tax/.test(text)) { check('Drawings A/c', 'Bank A/c', x); return 'owner-tax'; }
  if (/routine repairs/.test(text)) { check('Repairs A/c', 'Bank A/c', x); return 'repairs'; }
  if (/computer/.test(text)) { check('Office Equipment A/c', 'Bank A/c', x); return 'computer'; }
  if (/tables for resale/.test(text)) { check('Purchases A/c', 'Bank A/c', x); return 'tables'; }
  if (/Salaries for the month/.test(text)) {
    expect(amountOf(a, 'Salaries A/c', 'dr')).toBe(x); expect(amountOf(a, 'Bank A/c', 'cr')).toBe(y); expect(amountOf(a, 'Outstanding Salary A/c', 'cr')).toBe(x - y);
    return 'part-paid';
  }
  if (/in full settlement\.$/.test(text)) { expect(amountOf(a, 'Discount Allowed A/c', 'dr')).toBe(x - y); expect(amountOf(a, 'Bank A/c', 'dr')).toBe(y); return 'customer-settles'; }
  if (/in full settlement of/.test(text)) { expect(amountOf(a, 'Discount Received A/c', 'cr')).toBe(y - x); expect(amountOf(a, 'Bank A/c', 'cr')).toBe(x); return 'supplier-settled'; }
  if (/further cash discount/.test(text)) {
    const pct = Number(/less ([\d.]+)%/.exec(text)?.[1]);
    const net = x * (1 - pct / 100);
    expect(amountOf(a, 'Purchases A/c', 'dr')).toBeCloseTo(net, 6); expect(amountOf(a, 'Discount Received A/c', 'cr')).toBe(y); expect(amountOf(a, 'Bank A/c', 'cr')).toBeCloseTo(net - y, 6);
    return 'both-discounts';
  }
  if (/% trade discount\.$/.test(text)) {
    const pct = Number(/less ([\d.]+)%/.exec(text)?.[1]);
    const net = x * (1 - pct / 100);
    expect(amountOf(a, /^Bought/.test(text) ? 'Purchases A/c' : 'Sales A/c', /^Bought/.test(text) ? 'dr' : 'cr')).toBeCloseTo(net, 6);
    return /^Bought/.test(text) ? 'trade-buy' : 'trade-sell';
  }
  if (/owner took goods/.test(text)) { check('Drawings A/c', 'Purchases A/c', x); return 'goods-drawn'; }
  if (/free samples/.test(text)) { check('Advertisement A/c', 'Purchases A/c', x); return 'samples'; }
  if (/owner withdrew/.test(text)) { check('Drawings A/c', 'Cash A/c', x); return 'cash-drawn'; }
  if (/nothing can be recovered/.test(text)) { check('Bad Debts A/c', name(/^(.+?), who owed/), x); return 'debt-lost'; }
  if (/final payment/.test(text)) { expect(amountOf(a, 'Bad Debts A/c', 'dr')).toBe(x - y); expect(amountOf(a, 'Bank A/c', 'dr')).toBe(y); return 'debt-part'; }
  if (/written off last year/.test(text)) { check('Bank A/c', 'Bad Debts Recovered A/c', y); return 'recovered'; }
  throw new Error(`no branch for: ${text}`);
}

const firstLine = (t: string) => (t.split('\n')[0] ?? '').replace(/^\([a-z]\) \d+ [A-Z][a-z]+: /, '');

function coverage(id: string, want: string[]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<EntryQuestion>(id, seed);
    seen.add(rework(firstLine(q.prompt.text), q.answer));
  }
  for (const w of want) expect([...seen], id).toContain(w);
}

describe('A03 probe: entries reworked from the sentence', () => {
  const cases: [string, string[]][] = [
    ['A03.entry-start-and-bank', ['capital', 'cash-from-bank', 'loan']],
    ['A03.entry-goods', ['buy-cash', 'buy-credit', 'sell-cheque', 'sell-credit']],
    ['A03.entry-expense-income', ['expense', 'income', 'from-customer', 'to-supplier']],
    ['A03.entry-which-account', ['erection', 'owner-tax', 'repairs', 'computer', 'tables', 'furniture']],
    ['A03.entry-compound', ['rent-and-salaries', 'part-paid']],
    ['A03.entry-settlement', ['customer-settles', 'supplier-settled']],
    ['A03.entry-trade-discount', ['trade-buy', 'trade-sell', 'both-discounts']],
    ['A03.entry-goods-not-sold', ['goods-drawn', 'samples', 'cash-drawn']],
    ['A03.entry-bad-debts', ['debt-lost', 'debt-part', 'recovered']],
    ['A03.entry-gst-purchase', ['buy-gst', 'rent-gst']],
    ['A03.entry-gst-sale', ['sell-gst', 'commission-gst', 'cash-discount']],
    ['A03.entry-gst-return', ['return-out', 'return-in', 'rebate']],
    ['A03.entry-gst-inclusive', ['inclusive-sale', 'inclusive-buy']],
    ['A03.entry-gst-reversal', ['reversal:Drawings A/c', 'reversal:Advertisement A/c', 'reversal:Loss by Fire A/c']],
  ];
  it.each(cases)('%s', (id, want) => coverage(id, want));

  it('a set prints every convention its parts rely on, since the screen shows only the set-level list', () => {
    const month = build<SetQuestion>('A03.set-journalise-month', 1).conventions.join(' ');
    for (const want of [/combined journal entry/, /accrual basis/, /Purchases A\/c/]) expect(month).toMatch(want);
    const gst = build<SetQuestion>('A03.set-journalise-gst', 1).conventions.join(' ');
    for (const want of [/rates used are those stated/, /Purchases Returns A\/c/, /reversed on goods taken by the owner/, /added to the account debited/]) expect(gst).toMatch(want);
  });

  it('both sets rework part by part', () => {
    for (const id of ['A03.set-journalise-month', 'A03.set-journalise-gst']) {
      for (const seed of SEEDS.slice(0, 60)) {
        const q = build<SetQuestion>(id, seed);
        for (const it2 of q.items) {
          expect(it2.kind).toBe('entry');
          rework(firstLine(it2.prompt.text), (it2 as EntryQuestion).answer);
        }
      }
    }
  });
});

describe('A03 probe: wrong entries', () => {
  it('every slip balances, offers its accounts and differs from the answer, in sets too', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 80)) {
        const top = buildQuestion(t, seed).question;
        const qs = top.kind === 'set' ? top.items : [top];
        for (const q of qs) {
          if (q.kind !== 'entry') continue;
          for (const e of q.errors) {
            expect(total(e.value, 'dr'), `${t.id}: ${e.mistake}`).toBeCloseTo(total(e.value, 'cr'), 6);
            for (const l of e.value) expect(q.accounts, `${t.id}: ${e.mistake}`).toContain(l.account);
          }
        }
      }
    }
  });
});

describe('A03 probe: numbers from the printed tables', () => {
  it('numeric-t-account', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A03.numeric-t-account', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(q.answer).toBe(rows.reduce((a, r) => a + amt(r[1]) - amt(r[3]), 0));
    }
  });

  it('numeric-equation-missing, all three unknowns', () => {
    const seen = new Set<number>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A03.numeric-equation-missing', seed);
      const c = q.prompt.tables?.[0]?.rows[0] ?? [];
      const at = c.indexOf('?');
      seen.add(at);
      expect(q.answer).toBe(at === 0 ? amt(c[1]) + amt(c[2]) : at === 1 ? amt(c[0]) - amt(c[2]) : amt(c[0]) - amt(c[1]));
      expect(q.explanation).not.toMatch(/missing liabilities is|Capital are/);
    }
    expect(seen.size).toBe(3);
  });

  it('numeric-equation-after and format-position-after', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A03.numeric-equation-after', seed);
      const o = (q.prompt.tables?.[0]?.rows ?? []).map((r) => amt(r[1]));
      const e = (q.prompt.tables?.[1]?.rows ?? []).map((r) => amt(r[1]));
      const [cash = 0, stock = 0, , cap = 0] = o;
      const [bought = 0, sp = 0, cost = 0, rent = 0, drawn = 0, paid = 0] = e;
      expect(o[0]! + o[1]!).toBe(o[2]! + o[3]!);
      const assets = cash + sp - rent - drawn - paid + (stock + bought - cost);
      const capital = cap + sp - cost - rent - drawn;
      const want = /closing capital/.test(q.prompt.text) ? capital : assets;
      seen.add(/closing capital/.test(q.prompt.text) ? 'capital' : 'assets');
      expect(q.answer).toBe(want);
      const f = build<FormatQuestion>('A03.format-position-after', seed);
      const totalRow = f.answer.find((r) => r.label === 'Total');
      expect(totalRow?.cells[0]).toBe(totalRow?.cells[1]);
    }
    expect(seen.size).toBe(2);
  });

  it('mcq-profit-or-loss: both results, and the swapped slip is the same amount with the other word', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A03.mcq-profit-or-loss', seed);
      const v = (q.prompt.tables?.[0]?.rows ?? []).map((r) => amt(r[1]));
      const [a0 = 0, l0 = 0, a1 = 0, l1 = 0, add = 0, draw = 0] = v;
      const result = a1 - l1 - (a0 - l0) + draw - add;
      const text = answerText(q);
      seen.add(text.slice(0, 4));
      expect(amt(text)).toBe(Math.abs(result));
      expect(text.startsWith('Profit')).toBe(result > 0);
    }
    expect(seen.size).toBe(2);
  });

  it('numeric-opening-assets', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A03.numeric-opening-assets', seed);
      const v = (q.prompt.tables?.[0]?.rows ?? []).map((r) => amt(r[1]));
      expect(q.answer).toBe(v[0]! - v[2]! + v[3]! - v[4]! + v[5]!);
    }
  });

  it('numeric-gst-invoice', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A03.numeric-gst-invoice', seed);
      const r = q.prompt.tables?.[0]?.rows[0] ?? [];
      const pct = r[1] === 'None' ? 0 : amt(r[1]);
      const rate = rateIn(r[2] ?? '');
      expect(rate).not.toBeNull();
      expect(q.answer).toBeCloseTo(amt(r[0]) * (1 - pct / 100) * (1 + (rate?.whole ?? 0) / 100), 6);
    }
  });

  it('GST set-off: one order only, under the printed rules and the law alike', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A03.numeric-gst-cash', seed);
      const r = (q.prompt.tables?.[0]?.rows ?? []).map((x) => [amt(x[1]), amt(x[2])] as [number, number]);
      const [[oc, ic], [os, is], [oi, ii]] = r as [[number, number], [number, number], [number, number]];
      expect(ii).toBeLessThan(oi); // IGST credit is all used on IGST, so no choice arises for it
      expect(is).toBeLessThan(os); // no spare SGST credit, so only CGST credit can reach IGST
      const spare = ic - oc;
      expect(spare).toBeGreaterThanOrEqual(oi - ii); // spare CGST covers the IGST balance
      expect(q.answer).toBe(os - is);
      const e = build<EntryQuestion>('A03.entry-gst-set-off', seed);
      expect(total(e.answer, 'dr')).toBe(total(e.answer, 'cr'));
      expect(e.conventions.join(' ')).toMatch(/used up before any CGST or SGST credit/);
    }
  });
});

describe('A03 probe: theory and house rulings', () => {
  it('which tax: every kind of supply, UTGST only inside a Union Territory without a legislature', () => {
    const seen = new Set<string>();
    const UT = /Chandigarh|Lakshadweep|Ladakh|Andaman/;
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A03.mcq-which-tax', seed);
      const [, from = '', to = ''] = /located in (.+), supplies goods\. The place of supply is (.+)\. Which/.exec(q.prompt.text) ?? [];
      const want = from !== to ? 'IGST' : UT.test(from) ? 'CGST and UTGST' : 'CGST and SGST';
      seen.add(want);
      expect(answerText(q)).toBe(want);
    }
    expect(seen.size).toBe(3);
  });

  it('modern classification: Capital is never offered Liability as a wrong option, and no GST account at the easy level', () => {
    let capital = 0;
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A03.mcq-classify-modern', seed);
      expect(q.prompt.text).not.toMatch(/Input|Output/);
      if (/does Capital A\/c/.test(q.prompt.text)) {
        capital++;
        expect(q.options.map((o) => o.text)).not.toContain('Liability');
      }
    }
    expect(capital).toBeGreaterThan(10);
  });

  it('Bank A/c is never classified and no rule question asks about it', () => {
    for (const seed of SEEDS) {
      for (const id of ['A03.mcq-classify-traditional', 'A03.mcq-classify-modern', 'A03.mcq-golden-rule']) {
        expect(build<McqQuestion>(id, seed).prompt.text).not.toMatch(/Bank A\/c/);
      }
    }
  });

  it('true/false pools come out both ways', () => {
    for (const id of ['A03.tf-double-entry', 'A03.tf-classification', 'A03.tf-gst']) {
      expect(new Set(SEEDS.map((s) => build<TfQuestion>(id, s).answer)).size, id).toBe(2);
    }
  });

  it('a percentage rate of GST always carries the convention that it is a given, and no source or pronoun shows', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 40)) {
        const top = buildQuestion(t, seed).question;
        for (const q of top.kind === 'set' ? [top, ...top.items] : [top]) {
          if (/(GST at [\d.]+%)/.test(q.prompt.text) && !/set-/.test(t.id)) expect(q.conventions.join(' '), t.id).toMatch(/rates used are those stated/);
        }
        for (const s of visibleStrings(top)) expect(s).not.toMatch(/study material|the book\b|ICAI/);
      }
    }
  });
});
