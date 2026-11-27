/**
 * Examiner probe for A21: seeds 1000 to 1300 of every template, each recomputed from the printed question
 * alone with its own arithmetic (no generator helpers), plus a check that every branch was reached.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, LongQuestion, NumericQuestion, Question, SetQuestion, Table, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/A/A21';
import { pack } from '@/content/A/A21.pack';

const SEEDS = Array.from({ length: 301 }, (_, k) => 1000 + k);
const num = (s: string | undefined) => Number((/[\d,]+(\.\d+)?/.exec(s ?? '')?.[0] ?? 'NaN').replace(/,/g, ''));
const cell = (t: Table | undefined, label: string) => t?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];
const signed = (s: string | undefined): number => {
  if (s === 'At par') return 0;
  const m = /^At a (premium|discount) of (\d+)%$/.exec(s ?? '');
  if (!m) throw new Error(`bad price ${s}`);
  return (m[1] === 'premium' ? 1 : -1) * Number(m[2]);
};

interface Terms { n: number; face: number; rate: number; iss: number; red: number }
const terms = (t: Table | undefined): Terms => ({ n: num(cell(t, 'Debentures')), face: num(cell(t, 'Face value')), rate: num(cell(t, 'Coupon rate')), iss: signed(cell(t, 'Issued')), red: signed(cell(t, 'Redeemable')) });
const each = (t: Terms) => ({ issGap: (t.face * Math.abs(t.iss)) / 100, redGap: (t.face * Math.abs(t.red)) / 100, price: (t.face * (100 + t.iss)) / 100 });

const canon = (ls: EntryLine[]) => ls.map((l) => `${l.side} ${l.account} ${l.amount}`).sort();
const D = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const C = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });

const DISC = 'Discount on Issue of Debentures A/c';
const LOSS = 'Loss on Issue of Debentures A/c';
const RED = 'Premium on Redemption of Debentures A/c';
const SP = 'Securities Premium A/c';
const APP = 'Debenture Application A/c';

function allotment(t: Terms, n = t.n): EntryLine[] {
  const { issGap, redGap, price } = each(t);
  const out = [D(APP, n * price), C(`${t.rate}% Debentures A/c`, n * t.face)];
  if (t.iss < 0) out.push(D(DISC, n * issGap));
  if (t.iss > 0) out.push(C(SP, n * issGap));
  if (t.red > 0) out.push(D(LOSS, n * redGap), C(RED, n * redGap));
  return out;
}

/** Every entry error balances, differs from the answer, and can be built from the accounts offered. */
function entrySound(q: EntryQuestion) {
  for (const e of q.errors) {
    expect(canon(e.value), e.mistake).not.toEqual(canon(q.answer));
    for (const l of e.value) expect(q.accounts, `${q.id} ${e.mistake}`).toContain(l.account);
    const side = (s: string) => e.value.filter((l) => l.side === s).reduce((a, l) => a + l.amount, 0);
    expect(side('dr'), e.mistake).toBe(side('cr'));
  }
}

function slips(q: NumericQuestion, want: Record<string, number>) {
  for (const e of q.errors) {
    expect(want[e.mistake], `${q.id}: ${e.mistake}`).toBeDefined();
    expect(e.value, `${q.id}: ${e.mistake}`).toBeCloseTo(want[e.mistake] as number, 6);
    expect(Math.abs(e.value - q.answer)).toBeGreaterThan(q.tolerance);
  }
  expect(new Set(q.errors.map((e) => e.value)).size).toBe(q.errors.length);
  expect(q.errors.some((e) => e.key === true)).toBe(true);
}

const seen = new Set<string>();
const hit = (id: string, branch: string) => seen.add(`${id}:${branch}`);

const NUMERIC: Record<string, (q: NumericQuestion, id: string) => void> = {
  'A21.num-discount-on-issue': (q) => {
    const t = terms(q.prompt.tables?.[0]);
    const { issGap, price } = each(t);
    expect(q.answer).toBe(t.n * issGap);
    slips(q, { 'Gave the cash received.': t.n * price, 'Gave the discount on one debenture.': issGap, 'Used the coupon rate.': (t.n * t.face * t.rate) / 100 });
  },
  'A21.num-excess-refund': (q, id) => {
    const t = terms(q.prompt.tables?.[0]);
    const m = num(/for ([\d,]+) debentures/.exec(q.prompt.text)?.[1]);
    const { price } = each(t);
    hit(id, t.iss < 0 ? 'discount' : 'premium');
    expect(q.answer).toBe((m - t.n) * price);
    slips(q, { 'Refunded at face value.': (m - t.n) * t.face, 'Gave the money kept on the debentures allotted.': t.n * price, 'Gave all the money received.': m * price });
  },
  'A21.num-true-rate': (q, id) => {
    const t = terms(q.prompt.tables?.[0]);
    expect(t.red).toBe(0);
    hit(id, t.iss < 0 ? 'discount' : 'premium');
    const exact = (t.rate * 100) / (100 + t.iss);
    expect(q.answer).toBeCloseTo(Math.round(exact * 100) / 100, 6);
    expect(q.tolerance).toBe(0.01);
    expect(q.answer > t.rate).toBe(t.iss < 0);
    slips(q, { 'Gave the coupon rate.': t.rate, 'Added or took off the percentage of the issue price.': t.rate - t.iss, 'Multiplied by the price instead of dividing.': Math.round(t.rate * (100 + t.iss)) / 100 });
  },
  'A21.num-loss-par-premium': (q) => {
    const t = terms(q.prompt.tables?.[0]);
    const { redGap } = each(t);
    expect(q.answer).toBe(t.n * redGap);
    slips(q, { 'Took the whole redemption price as the loss.': t.n * (t.face + redGap), 'Gave the premium on one debenture.': redGap, 'Used the coupon rate.': (t.n * t.face * t.rate) / 100 });
  },
  'A21.num-loss-combined': (q, id) => {
    const t = terms(q.prompt.tables?.[0]);
    const { issGap: g, redGap: r } = each(t);
    hit(id, t.iss < 0 ? 'discount' : r > g ? 'premium-smaller' : 'premium-larger');
    if (t.iss < 0) {
      expect(q.answer).toBe(t.n * (g + r));
      slips(q, { 'Left out the discount.': t.n * r, 'Left out the redemption premium.': t.n * g, 'Took the difference between the two.': t.n * Math.abs(g - r), 'Gave the amount repayable.': t.n * (t.face + r) });
    } else {
      expect(q.answer).toBe(t.n * r);
      const want: Record<string, number> = { 'Added the issue premium to the loss.': t.n * (g + r), 'Gave the issue premium.': t.n * g, 'Gave the amount repayable.': t.n * (t.face + r) };
      if (r > g) want['Set the issue premium off against the redemption premium.'] = t.n * (r - g);
      slips(q, want);
    }
  },
  'A21.num-vendor-count': (q, id) => {
    const f = q.prompt.tables?.[0];
    const pc = num(cell(f, 'Purchase consideration'));
    const face = num(cell(f, 'Face value'));
    const iss = signed(cell(f, 'Issued'));
    hit(id, iss < 0 ? 'discount' : 'premium');
    const n = (pc * 100) / (face * (100 + iss));
    expect(Number.isInteger(n)).toBe(true);
    expect(q.answer).toBe(n);
    expect(Number.isInteger(pc / face)).toBe(true);
    slips(q, { 'Divided by face value.': pc / face, 'Gave the nominal value of the debentures.': n * face, 'Gave the purchase consideration.': pc });
  },
  'A21.num-writeoff-slm': (q, id) => {
    const t = terms(q.prompt.tables?.[0]);
    const life = num(/end of (\d) years/.exec(q.prompt.text)?.[1]);
    const { issGap, redGap } = each(t);
    hit(id, t.red > 0 ? 'with-premium' : 'at-par');
    hit(id, `life-${life}`);
    const total = t.n * (issGap + redGap);
    expect(q.answer).toBe(total / life);
    expect(Number.isInteger(q.answer)).toBe(true);
    expect(life).toBeGreaterThanOrEqual(3);
    expect(life).toBeLessThanOrEqual(5);
    slips(q, { 'Wrote the whole amount off in one year.': total, 'Spread it over one year too few.': total / (life - 1), 'Spread the nominal value.': (t.n * t.face) / life });
  },
  'A21.num-writeoff-outstanding': (q, id) => {
    const p = q.prompt.text;
    const n = num(/issued ([\d,]+) debentures/.exec(p)?.[1]);
    const face = num(/of ₹ ([\d,]+) each/.exec(p)?.[1]);
    const pct = num(/discount of (\d+)%/.exec(p)?.[1]);
    const k = num(/written off in Year (\d)/.exec(p)?.[1]);
    const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
    const sum = rows.reduce((a, b) => a + b, 0);
    hit(id, `years-${rows.length}`);
    expect(rows[0]).toBe(n * face);
    const total = (n * face * pct) / 100;
    expect(q.answer).toBeCloseTo((total * (rows[k - 1] as number)) / sum, 6);
    const flipped = rows[rows.length - k] as number;
    slips(q, { 'Wrote the discount off in equal amounts.': total / rows.length, 'Reversed the ratio.': (total * flipped) / sum, 'Applied the ratio to the nominal value.': (n * face * (rows[k - 1] as number)) / sum, 'Wrote off the whole discount.': total });
  },
  'A21.num-interest-net': (q, id) => {
    const t = terms(q.prompt.tables?.[0]);
    const half = /half-yearly/.test(q.prompt.text);
    hit(id, half ? 'half' : 'annual');
    const part = half ? 0.5 : 1;
    const gross = (t.n * t.face * t.rate * part) / 100;
    expect(q.answer).toBeCloseTo(gross * 0.9, 6);
    slips(q, { 'Did not deduct the tax.': gross, 'Gave the tax deducted.': gross * 0.1, 'Worked the interest on the issue price.': (((t.n * each(t).price * t.rate * part) / 100) * 9) / 10 });
  },
  'A21.num-charge-for-year': (q) => {
    const t = terms(q.prompt.tables?.[0]);
    const life = num(/after (\d) years/.exec(q.prompt.text)?.[1]);
    const { issGap, redGap } = each(t);
    const interest = (t.n * t.face * t.rate) / 100;
    const loss = t.n * (issGap + redGap);
    expect(q.answer).toBe(interest + loss / life);
    slips(q, { 'Charged the interest alone.': interest, 'Left out the redemption premium.': interest + (t.n * issGap) / life, 'Charged the whole loss in the first year.': interest + loss });
  },
};

const CASE_TERMS: Record<string, (t: Terms) => boolean> = {
  'A21.entry-case-par-par': (t) => t.iss === 0 && t.red <= 0,
  'A21.entry-case-discount-par': (t) => t.iss < 0 && t.red <= 0,
  'A21.entry-case-premium-par': (t) => t.iss > 0 && t.red <= 0,
  'A21.entry-case-par-premium': (t) => t.iss === 0 && t.red > 0,
  'A21.entry-case-discount-premium': (t) => t.iss < 0 && t.red > 0,
  'A21.entry-case-premium-premium': (t) => t.iss > 0 && t.red > 0,
};

function checkEntry(q: EntryQuestion, id: string) {
  entrySound(q);
  const p = q.prompt.text;
  if (id in CASE_TERMS) {
    const t = terms(q.prompt.tables?.[0]);
    expect((CASE_TERMS[id] as (t: Terms) => boolean)(t)).toBe(true);
    if (t.red <= 0) hit(id, t.red < 0 ? 'redeem-discount' : 'redeem-par');
    expect(canon(q.answer)).toEqual(canon(allotment(t)));
    return;
  }
  if (id === 'A21.entry-instalment-allotment') {
    const t = terms(q.prompt.tables?.[0]);
    const m = /payable (₹ [\d,]+) on application and (₹ [\d,]+) on allotment/.exec(p);
    const app = num(m?.[1]);
    const allot = num(m?.[2]);
    hit(id, t.iss < 0 ? 'discount' : 'premium');
    expect(app + allot).toBe(each(t).price);
    const deb = C(`${t.rate}% Debentures A/c`, t.n * (t.face - app));
    const extra = t.iss < 0 ? D(DISC, t.n * each(t).issGap) : C(SP, t.n * each(t).issGap);
    expect(canon(q.answer)).toEqual(canon([D('Debenture Allotment A/c', t.n * allot), deb, extra]));
    return;
  }
  if (id === 'A21.entry-collateral') {
    const rate = num(/(\d+)% debentures/.exec(p)?.[1]);
    const nominal = num(/nominal value (₹ [\d,]+)/.exec(p)?.[1]);
    const cancel = /cancel them/.test(p);
    hit(id, cancel ? 'cancel' : 'issue');
    const [a, b] = ['Debentures Suspense A/c', `${rate}% Debentures A/c`];
    expect(canon(q.answer)).toEqual(canon(cancel ? [D(b, nominal), C(a, nominal)] : [D(a, nominal), C(b, nominal)]));
    return;
  }
  if (id === 'A21.entry-vendor') {
    const f = q.prompt.tables?.[0];
    const pc = num(cell(f, 'Purchase consideration'));
    const face = num(cell(f, 'Face value'));
    const iss = signed(cell(f, 'Issued'));
    const rate = num(/(\d+)% debentures/.exec(p)?.[1]);
    const vendor = /crediting (.+? A\/c)\./.exec(p)?.[1] as string;
    hit(id, iss < 0 ? 'discount' : iss > 0 ? 'premium' : 'par');
    const n = (pc * 100) / (face * (100 + iss));
    const want = [D(vendor, pc), C(`${rate}% Debentures A/c`, n * face)];
    if (iss < 0) want.push(D(DISC, n * face - pc));
    if (iss > 0) want.push(C(SP, pc - n * face));
    expect(canon(q.answer)).toEqual(canon(want));
    return;
  }
  if (id === 'A21.entry-writeoff') {
    const n = num(/issued ([\d,]+) debentures/.exec(p)?.[1]);
    const face = num(/of (₹ [\d,]+) each/.exec(p)?.[1]);
    const pct = num(/discount of (\d+)%/.exec(p)?.[1]);
    const life = num(/after (\d) years/.exec(p)?.[1]);
    const y = (n * face * pct) / 100 / life;
    expect(canon(q.answer)).toEqual(canon([D('Profit and Loss A/c', y), C(DISC, y)]));
    return;
  }
  if (id === 'A21.entry-interest-paid') {
    const t = terms(q.prompt.tables?.[0]);
    const gross = (t.n * t.face * t.rate) / 100;
    expect(p).toMatch(/has been credited with a full year’s interest/);
    expect(canon(q.answer)).toEqual(canon([D('Debenture Holders A/c', gross), C('TDS Payable A/c', gross / 10), C('Bank A/c', (gross * 9) / 10)]));
    return;
  }
  throw new Error(`no probe for ${id}`);
}

function checkSet(q: SetQuestion, id: string) {
  const items = q.items as EntryQuestion[];
  for (const it of items) entrySound(it);
  if (id === 'A21.set-six-cases') {
    const rate = num(/six series of (\d+)%/.exec(q.prompt.text)?.[1]);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    expect(items).toHaveLength(6);
    const cases = new Set<string>();
    rows.forEach((r, k) => {
      const t: Terms = { n: num(r[1]), face: 100, rate, iss: signed(r[2]), red: signed(r[3]) };
      cases.add(`${Math.sign(t.iss)}/${t.red > 0 ? 'high' : 'low'}`);
      if (t.red < 0) hit(id, 'redeem-discount');
      expect(canon(items[k]?.answer ?? [])).toEqual(canon(allotment(t)));
    });
    expect(cases.size).toBe(6);
    return;
  }
  const t = terms(q.prompt.tables?.[0]);
  const life = num(/after (\d) years/.exec(q.prompt.text)?.[1]);
  const deb = `${t.rate}% Debentures A/c`;
  const base = t.n * t.face;
  const { issGap, redGap, price } = each(t);
  const loss = t.n * (issGap + redGap);
  const half = (base * t.rate) / 200;
  expect(q.conventions.join(' ')).toMatch(/full interest is credited to the Debenture Holders Account/);
  const want = [
    [D('Bank A/c', t.n * price), D(LOSS, loss), C(deb, base), C(RED, t.n * redGap)],
    [D('Debenture Interest A/c', half), C('Debenture Holders A/c', half)],
    [D('Debenture Holders A/c', half), C('TDS Payable A/c', half / 10), C('Bank A/c', (half * 9) / 10)],
    [D('TDS Payable A/c', half / 10), C('Bank A/c', half / 10)],
    [D('Profit and Loss A/c', half * 2), C('Debenture Interest A/c', half * 2)],
    [D('Profit and Loss A/c', loss / life), C(LOSS, loss / life)],
  ];
  want.forEach((w, k) => expect(canon(items[k]?.answer ?? [])).toEqual(canon(w)));
}

function checkFormat(q: FormatQuestion, id: string) {
  const rows = q.answer.map((r) => [r.label, ...r.cells]);
  if (id === 'A21.format-discount-account') {
    const t = terms(q.prompt.tables?.[0]);
    const life = num(/after (\d) years/.exec(q.prompt.text)?.[1]);
    const total = t.n * each(t).issGap;
    expect(q.conventions.join(' ')).toMatch(/by charging the Profit and Loss Account/);
    expect(rows).toEqual([[`To ${t.rate}% Debentures A/c`, total, null], ['By Profit and Loss A/c', null, total / life], ['By Balance c/d', null, total - total / life], ['Totals', total, total], ['To Balance b/d', total - total / life, null]]);
  } else if (id === 'A21.format-holders-account') {
    const t = terms(q.prompt.tables?.[0]);
    const g = (t.n * t.face * t.rate) / 100;
    expect(q.conventions.join(' ')).toMatch(/full interest is credited to the Debenture Holders Account/);
    expect(rows).toEqual([['To Bank A/c', (g * 9) / 10, null], ['To TDS Payable A/c', g / 10, null], ['By Debenture Interest A/c', null, g], ['Totals', g, g]]);
  } else {
    const f = q.prompt.tables?.[0];
    const cash = num(cell(f, 'Debentures sold for cash'));
    const vendor = num(cell(f, 'Debentures issued to a vendor'));
    const loan = num(cell(f, 'Bank loan outstanding'));
    expect(num(cell(f, 'Debentures lodged'))).toBeGreaterThan(loan);
    expect(num(cell(f, 'Cash received'))).toBeLessThan(cash);
    expect(rows.map((r) => r[1])).toEqual([cash, vendor, loan, cash + vendor + loan]);
  }
}

const TF_PATTERNS = 6;

describe('A21 examiner probe', () => {
  for (const t of templates as Template[]) {
    it(`${t.id}: seeds 1000 to 1300 recompute from the print`, () => {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question as Question;
        const shown = [q.prompt.text, q.explanation, ...q.hints].join(' ');
        expect(shown, `${t.id}:${seed}`).not.toMatch(/\.\./);
        if (q.kind === 'numeric') (NUMERIC[t.id] as (q: NumericQuestion, id: string) => void)(q as NumericQuestion, t.id);
        else if (q.kind === 'entry') checkEntry(q as EntryQuestion, t.id);
        else if (q.kind === 'set') checkSet(q as SetQuestion, t.id);
        else if (q.kind === 'format') checkFormat(q as FormatQuestion, t.id);
        else if (q.kind === 'tf') {
          const tf = q as TfQuestion;
          hit(t.id, `s:${tf.prompt.text.replace(/(?:[A-Z]\w+ ){2,4}Ltd\./, 'CO').slice(62, 160)}`);
          expect(tf.errors).toHaveLength(1);
          expect(tf.errors[0]?.value).toBe(!tf.answer);
          expect(tf.reason.length).toBeGreaterThan(20);
        } else {
          const l = q as LongQuestion;
          expect(l.steps.reduce((a, s) => a + s.marks, 0)).toBe(l.marks);
          hit(t.id, `p:${l.prompt.text.replace(/(?:[A-Z]\w+ ){2,4}Ltd\./, 'CO').slice(0, 40)}`);
        }
      }
    });
  }

  it('every branch was reached', () => {
    const want = [
      'A21.num-excess-refund:discount', 'A21.num-excess-refund:premium',
      'A21.num-true-rate:discount', 'A21.num-true-rate:premium',
      'A21.num-loss-combined:discount', 'A21.num-loss-combined:premium-smaller', 'A21.num-loss-combined:premium-larger',
      'A21.num-vendor-count:discount', 'A21.num-vendor-count:premium',
      'A21.num-writeoff-slm:with-premium', 'A21.num-writeoff-slm:at-par', 'A21.num-writeoff-slm:life-3', 'A21.num-writeoff-slm:life-4', 'A21.num-writeoff-slm:life-5',
      'A21.num-writeoff-outstanding:years-3', 'A21.num-writeoff-outstanding:years-4', 'A21.num-writeoff-outstanding:years-5',
      'A21.num-interest-net:half', 'A21.num-interest-net:annual',
      'A21.entry-case-par-par:redeem-par', 'A21.entry-case-par-par:redeem-discount',
      'A21.entry-case-discount-par:redeem-par', 'A21.entry-case-discount-par:redeem-discount',
      'A21.entry-case-premium-par:redeem-par', 'A21.entry-case-premium-par:redeem-discount',
      'A21.entry-instalment-allotment:discount', 'A21.entry-instalment-allotment:premium',
      'A21.entry-collateral:cancel', 'A21.entry-collateral:issue',
      'A21.entry-vendor:discount', 'A21.entry-vendor:premium', 'A21.entry-vendor:par',
      'A21.set-six-cases:redeem-discount',
    ];
    for (const b of want) expect(seen, b).toContain(b);
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      expect([...seen].filter((s) => s.startsWith(`${t.id}:s:`)).length, t.id).toBe(TF_PATTERNS);
    }
  });

  it('the pack keeps to its own figures, and a chapter figure does not return', () => {
    const text = JSON.stringify(pack);
    expect(text).not.toContain('13.33');
    expect(text).not.toMatch(/\.\./);
    const steps = pack.lesson.find((b) => b.type === 'steps');
    expect(JSON.stringify(steps)).toContain('11% Debentures');
    // Worked example, by hand: 20,000 × ₹ 100 at 4% discount and 6% redemption premium, 11% half-yearly.
    expect(20000 * 96).toBe(1920000);
    expect(20000 * (4 + 6)).toBe(200000);
    expect((2000000 * 11 * 6) / (100 * 12)).toBe(110000);
    expect(220000 + 200000 / 5).toBe(260000);
    expect(800000 * 0.11 * 0.5 * 0.9).toBeCloseTo(39600, 6);
    expect((11 / 92) * 100).toBeCloseTo(11.96, 2);
  });
});
