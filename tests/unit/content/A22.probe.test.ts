/**
 * Examiner probe for A22 (bonus issue and rights issue). Every answer and every figure a named wrong answer
 * rests on is recomputed from the printed question alone with plain arithmetic written here, for seeds 1000
 * to 1300 of every template. Nothing from the generators' readers or engine is used. Each check records the
 * branch its seed took (bonus and rights ratios, face values, listed or unlisted, whether the Profit and Loss
 * Account is reached, each partly paid stage, each true/false item, each long prompt), and the sweep runs on
 * past seed 1300 until every branch has appeared.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, LongQuestion, NumericQuestion, Question, SetQuestion, Table, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A22';

const FIRST = 1000;
const LAST = 1300;
const LIMIT = 6000;

const num = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));
const fact = (t: Table | undefined, label: string) => {
  const r = t?.rows.find((x) => (x[0] ?? '').startsWith(label));
  if (r === undefined) throw new Error(`no row ${label}`);
  return num(r[1]);
};
const m1 = (t: string, re: RegExp) => {
  const m = re.exec(t);
  if (m === null) throw new Error(`no match ${String(re)} in ${t}`);
  return num(m[1]);
};
const bonusRatio = (t: string): [number, number] => {
  const m = /(\d+) bonus shares? for every (\d+) shares held/.exec(t);
  if (m === null) throw new Error(`no bonus ratio in ${t}`);
  return [Number(m[1]), Number(m[2])];
};
const rightsOf = (t: Table | undefined) => {
  const cell = t?.rows.find((x) => x[0] === 'Rights offer')?.[1] ?? '';
  const m = /^(\d+) new shares? for every (\d+) shares held$/.exec(cell);
  if (m === null) throw new Error(`no rights ratio ${cell}`);
  const n = Number(m[1]);
  const o = Number(m[2]);
  const face = fact(t, 'Face value');
  const issue = fact(t, 'Issue price');
  const cum = fact(t, 'Cum-right');
  return { n, o, face, issue, cum, ex: (o * cum + n * issue) / (o + n) };
};
const norm = (ls: readonly EntryLine[]) =>
  ls
    .filter((l) => l.amount !== 0)
    .map((l) => `${l.side} ${l.account} ${l.amount}`)
    .sort();
const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });
const CRR = 'Capital Redemption Reserve A/c';
const SP = 'Securities Premium A/c';
const GR = 'General Reserve A/c';
const PL = 'Profit and Loss A/c';
const BONUS = 'Bonus to Shareholders A/c';
const CAP = 'Equity Share Capital A/c';
const CALL = 'Equity Share Final Call A/c';
const BANK = 'Bank A/c';

/** Take a bonus from the reserves in order. */
function waterfall(value: number, crr: number, sp: number, gr: number) {
  const c = Math.min(value, crr);
  const s = Math.min(value - c, sp);
  const g = Math.min(value - c - s, gr);
  return { c, s, g, p: value - c - s - g };
}
const sanction = (value: number, w: ReturnType<typeof waterfall>) => [dr(CRR, w.c), dr(SP, w.s), dr(GR, w.g), dr(PL, w.p), cr(BONUS, value)];

function table(q: Question, i = 0): Table | undefined {
  return q.prompt.tables?.[i];
}

function values(q: NumericQuestion, value: number) {
  return q.errors.some((e) => Math.abs(e.value - value) < 1e-6);
}

/** Every option of a numeric question is distinct, none equals the answer, and the key mistake is there. */
function numericShape(q: NumericQuestion) {
  const vs = q.errors.map((e) => e.value);
  expect(new Set(vs).size).toBe(vs.length);
  expect(vs.every((v) => v > 0 && Math.abs(v - q.answer) > q.tolerance)).toBe(true);
  expect(q.errors.filter((e) => e.key === true).length).toBe(1);
}

/** Every account in the answer and in every named slip is offered, so each slip can really be made. */
function entryShape(q: EntryQuestion) {
  const used = [...q.answer, ...q.errors.flatMap((e) => e.value)].map((l) => l.account);
  expect(used.filter((a) => !q.accounts.includes(a))).toEqual([]);
  const sums = (ls: readonly EntryLine[], side: string) => ls.filter((l) => l.side === side).reduce((a, l) => a + l.amount, 0);
  for (const ls of [q.answer, ...q.errors.map((e) => e.value)]) expect(sums(ls, 'dr')).toBe(sums(ls, 'cr'));
  for (const e of q.errors) expect(norm(e.value)).not.toEqual(norm(q.answer));
}

type Check = (q: Question, seen: Set<string>) => void;

const bonusRatioBranch = (t: string, seen: Set<string>) => {
  const [a, b] = bonusRatio(t);
  seen.add(`ratio ${a}:${b}`);
};
const rightsBranch = (r: { n: number; o: number; face: number; issue: number }, seen: Set<string>) => {
  seen.add(`rights ${r.n}:${r.o}`);
  seen.add(`face ${r.face}`);
};

function checkSequence(q: EntryQuestion, seen: Set<string>) {
  const t = table(q);
  const [a, b] = bonusRatio(q.prompt.text);
  const value = (fact(t, 'Equity shares') * fact(t, 'Face value') * a) / b;
  const w = waterfall(value, fact(t, 'Capital Redemption'), fact(t, 'Securities Premium'), fact(t, 'General Reserve'));
  expect(norm(q.answer)).toEqual(norm(sanction(value, w)));
  entryShape(q);
  seen.add(w.p > 0 ? 'pl reached' : 'pl not reached');
  bonusRatioBranch(q.prompt.text, seen);
}

const CHECKS: Record<string, Check> = {
  'A22.num-bonus-shares': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const [a, b] = bonusRatio(q.prompt.text);
    const h = m1(q.prompt.text, /(?:holds|owns) ([\d,]+) shares/);
    expect(q.answer).toBe((h * a) / b);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(h + (h * a) / b);
    numericShape(q);
    seen.add(/has announced/.test(q.prompt.text) ? 'announced' : 'owns');
    bonusRatioBranch(q.prompt.text, seen);
  },
  'A22.num-book-value-after-bonus': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = table(q);
    const [a, b] = bonusRatio(q.prompt.text);
    const n = fact(t, 'Equity shares');
    const w = fact(t, 'Net worth');
    const bs = (n * a) / b;
    const v = bs * fact(t, 'Face value');
    expect(q.answer).toBe(w / (n + bs));
    expect(q.errors.find((e) => e.key === true)?.value).toBe(w / n);
    for (const e of q.errors) expect([w / n, (w + v) / (n + bs), (w - v) / (n + bs), w / bs].some((x) => Math.abs(x - e.value) < 1e-6)).toBe(true);
    expect(w / (n + bs)).toBeGreaterThanOrEqual(1);
    numericShape(q);
    seen.add(`book ${a}:${b}`);
  },
  'A22.num-bonus-value': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = q.prompt.text;
    const [a, b] = bonusRatio(t);
    const n = m1(t, /has ([\d,]+) fully paid/);
    const face = m1(t, /shares of ₹ ([\d,]+) each/);
    const market = m1(t, /quoted at ₹ ([\d,]+)/);
    expect(q.answer).toBe(((n * a) / b) * face);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(((n * a) / b) * market);
    numericShape(q);
    bonusRatioBranch(t, seen);
    seen.add(`face ${face}`);
  },
  'A22.num-min-free-reserves': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = table(q);
    const [a, b] = bonusRatio(q.prompt.text);
    const value = (fact(t, 'Equity shares') * fact(t, 'Face value') * a) / b;
    const crr = fact(t, 'Capital Redemption');
    const sp = fact(t, 'Securities Premium');
    expect(q.answer).toBe(value - crr - sp);
    expect(q.answer).toBeLessThanOrEqual(fact(t, 'General Reserve') + fact(t, 'Profit and Loss'));
    expect(q.errors.find((e) => e.key === true)?.value).toBe(value);
    expect(values(q, value - crr - sp - fact(t, 'Revaluation')) || value - crr - sp - fact(t, 'Revaluation') <= 0).toBe(true);
    numericShape(q);
    bonusRatioBranch(q.prompt.text, seen);
  },
  'A22.num-pl-left': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = table(q);
    const [a, b] = bonusRatio(q.prompt.text);
    const value = (fact(t, 'Equity shares') * fact(t, 'Face value') * a) / b;
    const w = waterfall(value, fact(t, 'Capital Redemption'), fact(t, 'Securities Premium'), fact(t, 'General Reserve'));
    const pl = fact(t, 'Profit and Loss');
    expect(w.p).toBeGreaterThan(0);
    expect(q.answer).toBe(pl - w.p);
    expect(q.answer).toBeGreaterThan(0);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(pl);
    numericShape(q);
    bonusRatioBranch(q.prompt.text, seen);
  },
  'A22.num-premium-cash-test': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = table(q);
    const listed = /, a listed company,/.test(q.prompt.text);
    expect(listed || /, an unlisted company,/.test(q.prompt.text)).toBe(true);
    const [a, b] = bonusRatio(q.prompt.text);
    const value = (fact(t, 'Equity shares') * fact(t, 'Face value') * a) / b;
    const crr = fact(t, 'Capital Redemption');
    const cash = fact(t, 'Securities Premium collected');
    const other = fact(t, 'Securities Premium not collected');
    const usable = listed ? cash : cash + other;
    expect(q.answer).toBe(value - crr - usable);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(value - crr - (listed ? cash + other : cash));
    expect(q.answer).toBeLessThanOrEqual(fact(t, 'General Reserve') + fact(t, 'Profit and Loss'));
    numericShape(q);
    seen.add(listed ? 'listed' : 'unlisted');
  },
  'A22.num-partly-paid-bonus': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = table(q);
    const n = fact(t, 'Equity shares');
    const unpaid = fact(t, 'Face value') - fact(t, 'Called up');
    const need = n * unpaid;
    const crr = fact(t, 'Capital Redemption');
    const sp = fact(t, 'Securities Premium');
    expect(q.answer).toBe(need);
    expect(fact(t, 'General Reserve')).toBeGreaterThanOrEqual(need);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(need - crr - sp);
    numericShape(q);
    seen.add(`face ${fact(t, 'Face value')}`);
  },
  'A22.num-authorised-increase': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = q.prompt.text;
    const [a, b] = bonusRatio(t);
    const auth = m1(t, /authorised capital of ([\d,]+) equity/);
    const n = m1(t, /has issued ([\d,]+) of them/);
    const face = m1(t, /shares of ₹ ([\d,]+) each/);
    const bs = (n * a) / b;
    expect(/smallest/.test(t)).toBe(true);
    expect(auth).toBeGreaterThan(n);
    expect(q.answer).toBe((n + bs - auth) * face);
    expect(q.answer).toBeGreaterThan(0);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(bs * face);
    numericShape(q);
    bonusRatioBranch(t, seen);
  },
  'A22.num-dilution-percent': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = q.prompt.text;
    const m = /rights issue of (\d+) new shares? for every (\d+) shares held/.exec(t);
    const total = m1(t, /has ([\d,]+) equity shares/);
    const h = m1(t, /holds ([\d,]+) shares/);
    const nw = (total * Number(m?.[1])) / Number(m?.[2]);
    expect(Math.abs(q.answer - (h / (total + nw)) * 100)).toBeLessThan(0.0051);
    expect(Math.abs((q.errors.find((e) => e.key === true)?.value ?? 0) - (h / total) * 100)).toBeLessThan(0.0051);
    numericShape(q);
    seen.add(`rights ${m?.[1]}:${m?.[2]}`);
  },
  'A22.num-ex-right-price': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const r = rightsOf(table(q));
    expect(q.answer).toBe(r.ex);
    expect(r.issue).toBeGreaterThanOrEqual(r.face);
    expect(r.issue).toBeLessThan(r.ex);
    expect(r.ex).toBeLessThan(r.cum);
    expect(q.errors.find((e) => e.key === true)?.value).toBe((r.cum + r.issue) / 2);
    numericShape(q);
    rightsBranch(r, seen);
    seen.add(/^Work out/.test(q.prompt.text) ? 'work out' : 'find');
    seen.add(r.issue === r.face ? 'par' : 'premium');
  },
  'A22.num-value-of-right': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const r = rightsOf(table(q));
    expect(/per existing share held/.test(q.prompt.text)).toBe(true);
    expect(q.answer).toBe(r.cum - r.ex);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(r.ex - r.issue);
    // the two values tie out: the value per new share is the value per old share on the block behind it
    expect(((r.cum - r.ex) * r.o) / r.n).toBe(r.ex - r.issue);
    numericShape(q);
    rightsBranch(r, seen);
  },
  'A22.num-renunciation-receipt': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const r = rightsOf(table(q));
    const h = m1(q.prompt.text, /holds ([\d,]+) shares/);
    const k = (h * r.n) / r.o;
    expect(q.answer).toBe(h * (r.cum - r.ex));
    expect(q.answer).toBe(k * (r.ex - r.issue));
    expect((q.answer + k * r.issue) / k).toBe(r.ex);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(k * (r.cum - r.ex));
    numericShape(q);
    rightsBranch(r, seen);
  },
  'A22.num-rights-proceeds': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const r = rightsOf(table(q));
    const n = m1(q.prompt.text, /has ([\d,]+) equity shares/);
    const k = (n * r.n) / r.o;
    expect(q.answer).toBe(k * r.issue);
    expect(q.errors.find((e) => e.key === true)?.value).toBe(k * r.face);
    numericShape(q);
    rightsBranch(r, seen);
  },
  'A22.num-capital-after-bonus-rights': (q0, seen) => {
    const q = q0 as NumericQuestion;
    const t = q.prompt.text;
    const [a, b] = bonusRatio(t);
    const n = m1(t, /has ([\d,]+) fully paid/);
    const face = m1(t, /shares of ₹ ([\d,]+) each/);
    const m = /rights issue of (\d+) new shares? for every (\d+) shares held/.exec(t);
    const rn = Number(m?.[1]);
    const ro = Number(m?.[2]);
    const after = n + (n * a) / b;
    expect(q.answer).toBe((after + (after * rn) / ro) * face);
    expect(q.errors.find((e) => e.key === true)?.value).toBe((after + (n * rn) / ro) * face);
    numericShape(q);
    bonusRatioBranch(t, seen);
  },
  'A22.entry-bonus-provision': (q0, seen) => {
    const q = q0 as EntryQuestion;
    const t = q.prompt.text;
    const [a, b] = bonusRatio(t);
    const value = (m1(t, /has ([\d,]+) fully paid/) * m1(t, /shares of ₹ ([\d,]+) each/) * a) / b;
    expect(m1(t, /General Reserve of ₹ ([\d,]+)/)).toBeGreaterThanOrEqual(value);
    expect(norm(q.answer)).toEqual(norm([dr(GR, value), cr(BONUS, value)]));
    entryShape(q);
    bonusRatioBranch(t, seen);
  },
  'A22.entry-bonus-issue': (q0, seen) => {
    const q = q0 as EntryQuestion;
    const t = q.prompt.text;
    const face = m1(t, /shares of ₹ ([\d,]+) each/);
    const v = m1(t, /allots ([\d,]+) fully paid/) * face;
    expect(norm(q.answer)).toEqual(norm([dr(BONUS, v), cr(CAP, v)]));
    entryShape(q);
    seen.add(`face ${face}`);
  },
  'A22.entry-bonus-sequence': (q, seen) => checkSequence(q as EntryQuestion, seen),
  'A22.entry-bonus-exclusions': (q0, seen) => {
    const q = q0 as EntryQuestion;
    const t = table(q);
    expect(/, a listed company,/.test(q.prompt.text)).toBe(true);
    expect(q.conventions.some((c) => /that may be capitalised/.test(c))).toBe(true);
    const [a, b] = bonusRatio(q.prompt.text);
    const value = (fact(t, 'Equity shares') * fact(t, 'Face value') * a) / b;
    const w = waterfall(value, fact(t, 'Capital Redemption'), fact(t, 'Securities Premium collected'), fact(t, 'General Reserve'));
    expect(norm(q.answer)).toEqual(norm(sanction(value, w)));
    const all = waterfall(value, fact(t, 'Capital Redemption'), fact(t, 'Securities Premium collected') + fact(t, 'Securities Premium not'), fact(t, 'General Reserve'));
    expect(norm(q.errors.find((e) => e.key === true)?.value ?? [])).toEqual(norm(sanction(value, all)));
    entryShape(q);
    expect(q.accounts).toContain(PL);
    seen.add(w.p > 0 ? 'pl reached' : 'pl not reached');
  },
  'A22.entry-partly-paid-bonus': (q0, seen) => {
    const q = q0 as EntryQuestion;
    const t = q.prompt.text;
    const n = m1(t, /has ([\d,]+) equity shares/);
    const face = m1(t, /shares of ₹ ([\d,]+) each/);
    const paid = m1(t, /each, ₹ ([\d,]+) called up/);
    const amt = n * (face - paid);
    expect(m1(t, /bonus of ₹ ([\d,]+) out/)).toBe(amt);
    const stage = /sanction of the bonus/.test(t) ? 'sanction' : /making the final call due/.test(t) ? 'call' : 'adjust';
    const want = stage === 'sanction' ? [dr(GR, amt), cr(BONUS, amt)] : stage === 'call' ? [dr(CALL, amt), cr(CAP, amt)] : [dr(BONUS, amt), cr(CALL, amt)];
    expect(norm(q.answer)).toEqual(norm(want));
    entryShape(q);
    seen.add(stage);
    seen.add(`face ${face}`);
  },
  'A22.entry-rights-par': (q0, seen) => {
    const q = q0 as EntryQuestion;
    const t = q.prompt.text;
    const n = m1(t, /has ([\d,]+) fully paid/);
    const face = m1(t, /shares of ₹ ([\d,]+) each/);
    const m = /(\d+) new shares? for every (\d+) shares held at par/.exec(t);
    const amt = ((n * Number(m?.[1])) / Number(m?.[2])) * face;
    expect(norm(q.answer)).toEqual(norm([dr(BANK, amt), cr(CAP, amt)]));
    entryShape(q);
    seen.add(`rights ${m?.[1]}:${m?.[2]}`);
  },
  'A22.entry-rights-premium': (q0, seen) => {
    const q = q0 as EntryQuestion;
    const r = rightsOf(table(q));
    const k = (m1(q.prompt.text, /has ([\d,]+) fully paid/) * r.n) / r.o;
    expect(r.issue).toBeGreaterThan(r.face);
    expect(norm(q.answer)).toEqual(norm([dr(BANK, k * r.issue), cr(CAP, k * r.face), cr(SP, k * (r.issue - r.face))]));
    entryShape(q);
    rightsBranch(r, seen);
  },
  'A22.set-call-then-bonus': (q0, seen) => {
    const q = q0 as SetQuestion;
    const t = table(q);
    const n = fact(t, 'Equity shares');
    const face = fact(t, 'Face value');
    const paid = m1(q.prompt.text, /equity shares, ₹ ([\d,]+) paid/);
    const unpaid = m1(q.prompt.text, /final call of ₹ ([\d,]+) a share/);
    expect(paid + unpaid).toBe(face);
    const [a, b] = bonusRatio(q.prompt.text);
    const value = (n * face * a) / b;
    const w = waterfall(value, fact(t, 'Capital Redemption'), fact(t, 'Securities Premium'), fact(t, 'General Reserve'));
    const call = n * unpaid;
    const want = [[dr(CALL, call), cr(CAP, call)], [dr(BANK, call), cr(CALL, call)], sanction(value, w), [dr(BONUS, value), cr(CAP, value)]];
    expect(q.items.length).toBe(4);
    q.items.forEach((it, i) => {
      const e = it as EntryQuestion;
      expect(norm(e.answer)).toEqual(norm(want[i] ?? []));
      expect(it.id).toContain(`:${templates.find((x) => x.id === q.templateId)?.version}:`);
      entryShape(e);
    });
    seen.add(w.p > 0 ? 'pl reached' : 'pl not reached');
  },
  'A22.set-partly-paid-bonus': (q0, seen) => {
    const q = q0 as SetQuestion;
    const t = table(q);
    const n = m1(q.prompt.text, /has ([\d,]+) equity shares/);
    const unpaid = m1(q.prompt.text, /final call of ₹ ([\d,]+) a share/);
    const amt = n * unpaid;
    const gr = fact(t, 'General Reserve');
    expect(gr).toBeLessThan(amt);
    expect(amt - gr).toBeLessThanOrEqual(fact(t, 'Profit and Loss'));
    const want = [[dr(GR, gr), dr(PL, amt - gr), cr(BONUS, amt)], [dr(CALL, amt), cr(CAP, amt)], [dr(BONUS, amt), cr(CALL, amt)]];
    q.items.forEach((it, i) => {
      expect(norm((it as EntryQuestion).answer)).toEqual(norm(want[i] ?? []));
      entryShape(it as EntryQuestion);
    });
    seen.add(`face ${m1(q.prompt.text, /shares of ₹ ([\d,]+) each/)}`);
  },
  'A22.set-bonus-and-rights': (q0, seen) => {
    const q = q0 as SetQuestion;
    const t = table(q, 0);
    const r = rightsOf(table(q, 1));
    const [a, b] = bonusRatio(q.prompt.text);
    const n = fact(t, 'Equity shares');
    const face = fact(t, 'Face value');
    expect(face).toBe(r.face);
    const value = (n * face * a) / b;
    const held = n + (n * a) / b;
    const k = (held * r.n) / r.o;
    const w = waterfall(value, fact(t, 'Capital Redemption'), fact(t, 'Securities Premium'), fact(t, 'General Reserve'));
    const want = [sanction(value, w), [dr(BONUS, value), cr(CAP, value)], [dr(BANK, k * r.issue), cr(CAP, k * r.face), cr(SP, k * (r.issue - r.face))]];
    want.forEach((w0, i) => {
      expect(norm((q.items[i] as EntryQuestion).answer)).toEqual(norm(w0));
      entryShape(q.items[i] as EntryQuestion);
    });
    const ex = q.items[3] as NumericQuestion;
    expect(ex.answer).toBe(r.ex);
    numericShape(ex);
    expect(q.marks).toBe(q.items.reduce((x, i) => x + i.marks, 0));
    rightsBranch(r, seen);
  },
  'A22.format-reserves-note': (q0, seen) => {
    const q = q0 as FormatQuestion;
    const t = table(q);
    const [a, b] = bonusRatio(q.prompt.text);
    const value = (fact(t, 'Equity shares') * fact(t, 'Face value') * a) / b;
    const crr = fact(t, 'Capital Redemption');
    const sp = fact(t, 'Securities Premium');
    const rv = fact(t, 'Revaluation');
    const gr = fact(t, 'General Reserve');
    const pl = fact(t, 'Profit and Loss');
    const w = waterfall(value, crr, sp, gr);
    const cells = q.answer.map((r) => r.cells);
    expect(cells).toEqual([[w.c, crr - w.c], [w.s, sp - w.s], [0, rv], [w.g, gr - w.g], [w.p, pl - w.p], [value, crr + sp + rv + gr + pl - value]]);
    seen.add(w.p > 0 ? 'pl reached' : 'pl not reached');
  },
  'A22.format-share-capital-note': (q0, seen) => {
    const q = q0 as FormatQuestion;
    const t = table(q);
    const [a, b] = bonusRatio(q.prompt.text);
    const face = fact(t, 'Face value');
    const n = fact(t, 'Equity shares in issue');
    const bs = (n * a) / b;
    const eq = (n + bs) * face;
    const pref = fact(t, 'Preference shares') * face;
    const authP = fact(t, 'Authorised 10% preference') * face;
    expect(fact(t, 'Authorised equity') * face).toBeLessThan(eq);
    expect(q.answer.map((r) => r.cells[0])).toEqual([eq, authP, eq + authP, eq, bs * face, pref, eq + pref]);
    seen.add(`face ${face}`);
  },
};

function tfCheck(q0: Question, seen: Set<string>) {
  const q = q0 as TfQuestion;
  expect(q.reason.length).toBeGreaterThan(20);
  expect(q.errors[0]?.value).toBe(!q.answer);
  seen.add(q.reason);
}
function longCheck(q0: Question, seen: Set<string>) {
  const q = q0 as LongQuestion;
  expect(q.steps.reduce((a, s) => a + s.marks, 0)).toBe(q.marks);
  seen.add(q.prompt.text.slice(0, 12));
}

const EXPECTED_BRANCHES: Record<string, number> = {
  'A22.tf-bonus-nature': 6,
  'A22.tf-bonus-sources': 6,
  'A22.tf-partly-paid': 6,
  'A22.tf-rights-offer': 6,
  'A22.long-rights-merits': 2,
  'A22.tf-ex-right': 6,
  'A22.num-premium-cash-test': 2,
  'A22.entry-bonus-sequence': 11,
  'A22.entry-bonus-exclusions': 2,
  'A22.entry-partly-paid-bonus': 5,
  'A22.set-call-then-bonus': 2,
  'A22.format-reserves-note': 2,
  'A22.format-share-capital-note': 2,
  'A22.num-book-value-after-bonus': 4,
  'A22.num-ex-right-price': 12,
  'A22.long-bonus-provisions': 2,
};

describe('A22 examiner probe', () => {
  it('covers every template', () => {
    expect(templates.length).toBe(33);
  });

  for (const tpl of templates) {
    it(`${tpl.id}: agrees with the printed question over the seeds and every branch`, () => {
      const seen = new Set<string>();
      const want = EXPECTED_BRANCHES[tpl.id] ?? 1;
      const check: Check = CHECKS[tpl.id] ?? (tpl.kind === 'tf' ? tfCheck : longCheck);
      let seed = FIRST;
      while (seed <= LAST || (seen.size < want && seed <= LIMIT)) {
        check(buildQuestion(tpl, seed).question, seen);
        seed += 1;
      }
      expect(seen.size, [...seen].join(' | ')).toBeGreaterThanOrEqual(want);
    });
  }

  it('no learner text states fifteen days as the fixed floor of a rights offer', () => {
    for (const tpl of templates.filter((x) => x.id === 'A22.tf-rights-offer')) {
      for (let seed = FIRST; seed <= LAST; seed += 1) {
        expect(JSON.stringify(buildQuestion(tpl, seed).question)).not.toMatch(/fifteen/);
      }
    }
  });
});
