/**
 * Examiner probe for A16 (goodwill in partnership). Every answer and every named wrong answer that has a
 * figure is recomputed from the printed question alone with plain floating-point arithmetic written here,
 * for seeds 1000 to 1300 of every template. Nothing from the generators' engine or readers is used. Each
 * check records the branch its seed took (each statement, each balance sheet mode, each one-item
 * adjustment, retirement or death, a gain or a debit, a key mistake or its fallback), and the sweep runs
 * on past seed 1300 until every branch has appeared.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, LongQuestion, NumericQuestion, Question, SetQuestion, Table, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A16';

const FIRST = 1000;
const LAST = 1300;
const LIMIT = 6000;

const near = (a: number, b: number) => Math.abs(a - b) < 0.51;
const exact = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const amounts = (t: string) => [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const amt = (cell: string | undefined) => amounts(cell ?? '')[0] ?? NaN;
const after = (t: string, label: string) => amt(t.slice(t.indexOf(label)));
const pct = (t: string, label: string) => Number(/(\d+)%/.exec(t.slice(t.indexOf(label)))?.[1]);
const years = (t: string) => Number(/([\d.]+) years’ purchase/.exec(t)?.[1]);
const ratio = (t: string, label: string) => (/\d+(?::\d+)+/.exec(t.slice(t.indexOf(label)))?.[0] ?? '').split(':').map(Number);
const shares = (r: readonly number[]) => r.map((x) => x / sum(r));
const profits = (t: Table | undefined) => (t?.rows ?? []).map((r) => ((r[1] ?? '').startsWith('Loss') ? -amt(r[1]) : amt(r[1])));

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** The partners named before "are partners". */
const partners = (t: string) => (/^(.+?) are partners/.exec(t)?.[1] ?? '').split(/, | and /);
const cap = (n: string) => `${n}'s Capital A/c`;

/** Entry lines as sorted text, dropping nil amounts. */
const norm = (ls: readonly EntryLine[]) =>
  ls
    .filter((l) => Math.abs(l.amount) > 1e-6)
    .map((l) => `${l.side} ${l.account} ${Math.round(l.amount)}`)
    .sort();

function entry(q: EntryQuestion, want: EntryLine[]) {
  expect(norm(q.answer), q.id).toEqual(norm(want));
  expect(sum(q.answer.filter((l) => l.side === 'dr').map((l) => l.amount)), q.id).toBeCloseTo(sum(q.answer.filter((l) => l.side === 'cr').map((l) => l.amount)), 6);
  for (const l of q.answer) expect(q.accounts, q.id).toContain(l.account);
  for (const e of q.errors) expect(norm(e.value as EntryLine[]), q.id).not.toEqual(norm(q.answer));
  expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
}

const lines = (names: readonly string[], xs: readonly number[], side: 'dr' | 'cr'): EntryLine[] => names.map((n, i) => ({ account: cap(n), side, amount: xs[i] ?? NaN }));

/** Each [pattern, figure] must name a wrong answer with exactly that figure. */
function wrong(q: NumericQuestion, want: [RegExp, number][]) {
  expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
  for (const e of q.errors) expect(exact(e.value, q.answer), `${q.id} ${e.mistake}`).toBe(false);
  for (const [re, v] of want) {
    const e = q.errors.find((x) => re.test(x.mistake));
    if (e !== undefined) expect(near(e.value, v), `${q.id} ${e.mistake}: ${e.value} against ${v}`).toBe(true);
  }
}
const right = (q: NumericQuestion, v: number) => expect(near(q.answer, v), `${q.id}: ${q.answer} against ${v}`).toBe(true);

/** Annuity factors to four places, from the formula. */
const pv = (r: number, n: number) => Number(((1 - (1 + r / 100) ** -n) / (r / 100)).toFixed(4));

type Tag = (t: string) => void;
type Check = (q: never, tag: Tag) => void;

const superGoodwill = (q: NumericQuestion, avg: number, normal: number) => {
  const y = years(q.prompt.text);
  right(q, (avg - normal) * y);
  expect(q.answer, q.id).toBeLessThanOrEqual(2.5 * avg + 1);
  wrong(q, [
    [/years’ purchase to the average/, avg * y],
    [/Stopped at the super/, avg - normal],
    [/years’ purchase to the normal/, normal * y],
  ]);
};

function admission(q: EntryQuestion | Extract<SetQuestion['items'][number], { kind: 'entry' }>, t: string, g: number, ns: readonly string[], oldR: readonly number[], newR: readonly number[]) {
  const [o, n] = [shares(oldR), shares(newR)];
  const sac = o.map((x, i) => g * (x - (n[i] ?? NaN)));
  const inc = ns[ns.length - 1] ?? '';
  entry(q as EntryQuestion, [{ account: cap(inc), side: 'dr', amount: g * (n[n.length - 1] ?? NaN) }, ...lines(ns.slice(0, -1), sac, 'cr')]);
  expect(t.length).toBeGreaterThan(0);
}

const CHECKS: Record<string, Check> = {
  'A16.purchased-goodwill': (q: NumericQuestion) => {
    const [a = 0, l = 0, p = 0] = amounts(q.prompt.text);
    right(q, p - (a - l));
    wrong(q, [[/ignored the liabilities/, p - a], [/net assets as the goodwill/, a - l], [/whole price/, p]]);
  },
  'A16.entry-purchased-goodwill': (q: EntryQuestion) => {
    const [a = 0, l = 0, p = 0] = amounts(q.prompt.text);
    entry(q, [
      { account: 'Sundry Assets A/c', side: 'dr', amount: a },
      { account: 'Goodwill A/c', side: 'dr', amount: p - (a - l) },
      { account: 'Sundry Liabilities A/c', side: 'cr', amount: l },
      { account: 'Bank A/c', side: 'cr', amount: p },
    ]);
  },
  'A16.simple-average': (q: NumericQuestion, tag) => {
    const xs = profits(q.prompt.tables?.[0]);
    const y = years(q.prompt.text);
    tag(`y${y}`);
    tag(`n${xs.length}`);
    right(q, (sum(xs) / xs.length) * y);
    wrong(q, [[/Stopped at the average/, sum(xs) / xs.length], [/total profit/, sum(xs) * y], [/latest year/, (xs[xs.length - 1] ?? 0) * y]]);
  },
  'A16.average-with-loss': (q: NumericQuestion, tag) => {
    const xs = profits(q.prompt.tables?.[0]);
    const y = years(q.prompt.text);
    const n = xs.length;
    const pos = sum(xs.filter((x) => x > 0));
    tag(`n${n}`);
    expect(xs.filter((x) => x < 0)).toHaveLength(1);
    right(q, (sum(xs) / n) * y);
    wrong(q, [
      [/as if it were a profit/, (sum(xs.map(Math.abs)) / n) * y],
      [/Left the loss year out/, (pos / (n - 1)) * y],
      [/left its loss out/, (pos / n) * y],
      [/Stopped at the average/, sum(xs) / n],
    ]);
  },
  'A16.weighted-average': (q: NumericQuestion, tag) => {
    const t = q.prompt.tables?.[0];
    const xs = profits(t);
    const w = (t?.rows ?? []).map((r) => Number(r[2]));
    const y = years(q.prompt.text);
    const avg = sum(xs.map((x, i) => x * (w[i] ?? NaN))) / sum(w);
    const rising = (xs[xs.length - 1] ?? 0) > (xs[0] ?? 0);
    tag(rising ? 'rising' : 'falling');
    expect(w).toEqual(w.map((_, i) => i + 1));
    right(q, avg * y);
    const rev = [...w].reverse();
    wrong(q, [
      [/simple average/, (sum(xs) / xs.length) * y],
      [/number of years/, (sum(xs.map((x, i) => x * (w[i] ?? NaN))) / xs.length) * y],
      [/oldest year/, (sum(xs.map((x, i) => x * (rev[i] ?? NaN))) / sum(w)) * y],
      [/Stopped at/, avg],
    ]);
  },
  'A16.adjusted-one-item': (q: NumericQuestion, tag) => {
    const t = q.prompt.text;
    const [p = 0, x = 0] = amounts(t);
    const add = /after charging/.test(t);
    tag(/fire/.test(t) ? 'fire' : /damages/.test(t) ? 'claim' : /land/.test(t) ? 'land' : 'non-trade');
    right(q, add ? p + x : p - x);
    wrong(q, [[/second time/, add ? p - x : p + x], [/unadjusted/, p], [/adjustment instead/, x]]);
  },
  'A16.remuneration-interest': (q: NumericQuestion, tag) => {
    const t = q.prompt.text;
    const k = Number(/has (\d) partners/.exec(t)?.[1]);
    const xs = profits(q.prompt.tables?.[0]);
    const y = years(t);
    const avg = sum(xs) / xs.length;
    const i = (after(t, 'capital employed of') * Number(/interest at (\d+)%/.exec(t)?.[1])) / 100;
    const m = after(t, 'remuneration of');
    tag(`k${k}`);
    right(q, (avg - i - 12 * m * k) * y);
    wrong(q, [
      [/one partner only/, (avg - i - 12 * m) * y],
      [/one month/, (avg - i - m * k) * y],
      [/Left out the interest/, (avg - 12 * m * k) * y],
      [/no deductions/, avg * y],
    ]);
  },
  'A16.rectified-profits': (q: NumericQuestion, tag) => {
    const t = q.prompt.text;
    const [a = 0, b = 0, c = 0] = profits(q.prompt.tables?.[0]);
    const y = years(t);
    const fire = after(t, 'fire of');
    const cost = after(t, 'costing');
    const stock = after(t, 'overvalued by');
    const rate = Number(/at (\d+)% a year on the written-down/.exec(t)?.[1]);
    const month = /bought on 1 (\w+) /.exec(t)?.[1] ?? '';
    const left = ({ July: 9, October: 6, January: 3 } as Record<string, number>)[month] ?? NaN;
    tag(month);
    tag(`r${rate}`);
    const d1 = (cost * rate * left) / 1200;
    const d2 = ((cost - d1) * rate) / 100;
    const fixed = a + fire + (b + cost - d1 - stock) + (c - d2 + stock);
    const g = (x: number) => (x / 3) * y;
    right(q, g(fixed));
    wrong(q, [
      [/stock in one year/, g(fixed - stock)],
      [/without charging depreciation/, g(fixed + d1 + d2)],
      [/Deducted the abnormal loss/, g(fixed - 2 * fire)],
      [/as they stood/, g(a + b + c)],
    ]);
  },
  'A16.normal-profit': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const [ce = 0, avg = 0] = amounts(t);
    const r = pct(t, 'rate of return');
    right(q, (ce * r) / 100);
    wrong(q, [[/rate to the average/, (avg * r) / 100], [/super profit/, avg - (ce * r) / 100], [/Added the return/, ce + (ce * r) / 100]]);
  },
  'A16.super-profit': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const xs = profits(q.prompt.tables?.[0]);
    superGoodwill(q, sum(xs) / xs.length, (after(t, 'Capital employed is') * pct(t, 'rate of return')) / 100);
  },
  'A16.super-with-remuneration': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const xs = profits(q.prompt.tables?.[0]);
    const y = years(t);
    const ce = after(t, 'on a capital of');
    const pay = after(t, 'fair remuneration is');
    const m = Number(/earn (\d+)% a year/.exec(t)?.[1]);
    const risk = Number(/further (\d+)%/.exec(t)?.[1]);
    const avg = sum(xs) / 4;
    const adj = avg - 2 * pay;
    const normal = (ce * (m + risk)) / 100;
    right(q, (adj - normal) * y);
    expect(q.answer).toBeLessThanOrEqual(2.5 * adj + 1);
    wrong(q, [
      [/market rate alone/, (adj - (ce * m) / 100) * y],
      [/one partner only/, (avg - pay - normal) * y],
      [/Left out the partners/, (avg - normal) * y],
      [/as if it were a profit/, (sum(xs.map(Math.abs)) / 4 - 2 * pay - normal) * y],
    ]);
  },
  'A16.capital-employed-goodwill': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const v = (label: string) => amt(rows.find((r) => r[0] === label)?.[1]);
    const trade = v('Land and Building') + v('Stock') + v('Sundry Debtors') + v('Cash at Bank');
    const out = v('Sundry Creditors') + v('Bills Payable');
    const inv = v('Non-trade Investments');
    const avg = after(t, 'average profit is');
    const inc = after(t, 'includes');
    const r = pct(t, 'rate of return');
    const y = years(t);
    const ce = trade - out;
    const g = (c: number, p: number) => (p - (c * r) / 100) * y;
    right(q, g(ce, avg - inc));
    expect(q.answer).toBeGreaterThan(0);
    expect(q.answer).toBeLessThanOrEqual(2.5 * (avg - inc) + 1);
    wrong(q, [
      [/investments in capital employed/, g(ce + inv, avg - inc)],
      [/income in the profit/, g(ce, avg)],
      [/outside liabilities/, g(trade, avg - inc)],
      [/average profit/, avg * y],
    ]);
  },
  'A16.format-super-statement': (q: FormatQuestion) => {
    const t = q.prompt.text;
    const xs = profits(q.prompt.tables?.[0]);
    const avg = sum(xs) / xs.length;
    const normal = (after(t, 'Capital employed is') * pct(t, 'rate of return')) / 100;
    const cell = (l: string) => q.answer.find((r) => r.label === l)?.cells[0];
    expect(cell('Total of the profits')).toBe(sum(xs));
    expect(cell('Average profit')).toBe(avg);
    expect(cell('Normal profit')).toBe(normal);
    expect(cell('Super profit')).toBe(avg - normal);
    expect(cell('Goodwill')).toBe((avg - normal) * years(t));
  },
  'A16.annuity': (q: NumericQuestion, tag) => {
    const t = q.prompt.text;
    const m = /for (\d) years at (\d+)% is (\d\.\d{4})\./.exec(t);
    const [n, r, f] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
    tag(`${r}/${n}`);
    expect(f).toBe(pv(r, n));
    const avg = after(t, 'average profit of');
    const sp = avg - (after(t, 'capital employed of') * pct(t, 'rate of return')) / 100;
    right(q, sp * f);
    expect(q.answer).toBe(Math.round(sp * f));
    wrong(q, [[/number of years/, sp * n], [/factor to the average/, avg * f], [/Capitalised/, (sp * 100) / r], [/Stopped/, sp]]);
  },
  'A16.capitalise-average': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const [avg = 0, ce = 0] = amounts(t);
    const r = pct(t, 'rate of return');
    right(q, (avg * 100) / r - ce);
    wrong(q, [[/capitalised value/, (avg * 100) / r], [/Multiplied/, (avg * r) / 100], [/super profit/, avg - (ce * r) / 100]]);
  },
  'A16.capitalise-super': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const [avg = 0, ce = 0] = amounts(t);
    const r = pct(t, 'rate of return');
    const sp = avg - (ce * r) / 100;
    right(q, (sp * 100) / r);
    expect(q.answer).toBeCloseTo((avg * 100) / r - ce, 6);
    wrong(q, [[/whole average/, (avg * 100) / r], [/Multiplied/, (sp * r) / 100], [/Stopped/, sp]]);
  },
  'A16.hidden-goodwill': (q: NumericQuestion, tag) => {
    const t = q.prompt.text;
    const [a = 0, b = 0, k = 0] = amounts(t);
    const m = /for a (\d+)\/(\d+) share/.exec(t);
    const [p, d] = [Number(m?.[1]), Number(m?.[2])];
    tag(`${p}/${d}`);
    const whole = (k * d) / p;
    right(q, whole - a - b - k);
    expect(q.answer).toBeGreaterThan(0);
    wrong(q, [[/own capital out/, whole - a - b], [/share of the goodwill/, ((whole - a - b - k) * p) / d], [/implied capital/, whole]]);
  },
  'A16.sacrificing-ratio': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const o = shares(ratio(t, 'the ratio'));
    const nr = ratio(t, 'the new ratio');
    const n = shares(nr);
    const [x = 0, y = 0] = [(o[0] ?? 0) - (n[0] ?? 0), (o[1] ?? 0) - (n[1] ?? 0)];
    expect(x).toBeGreaterThan(0);
    expect(y).toBeGreaterThan(0);
    expect(q.answer).toBeCloseTo(x / y, 9);
    const [a = 0, b = 0] = (q.display ?? '').split(':').map(Number);
    expect(gcd(a, b)).toBe(1);
    expect(a / b).toBeCloseTo(x / y, 9);
  },
  'A16.gaining-ratio': (q: NumericQuestion) => {
    const t = q.prompt.text;
    const old = ratio(t, 'in the ratio');
    const next = ratio(t, 'agree to share profits');
    const ns = partners(t);
    const out = /(\w+) retires/.exec(t)?.[1] ?? '';
    const stay = ns.flatMap((_, i) => (ns[i] === out ? [] : [i]));
    const o = shares(old);
    const n = shares(next);
    const g = stay.map((i, j) => (n[j] ?? 0) - (o[i] ?? 0));
    expect(g.every((x) => x > 0)).toBe(true);
    expect(q.answer).toBeCloseTo((g[0] ?? 0) / (g[1] ?? 1), 9);
  },
  'A16.entry-change-in-ratio': (q: EntryQuestion, tag) => {
    const t = q.prompt.text;
    const ns = partners(t);
    const o = shares(ratio(t, 'in the ratio'));
    const n = shares(ratio(t.slice(t.indexOf('They agree')), 'in the ratio'));
    const g = after(t, 'valued at');
    const d = ns.map((_, i) => g * ((n[i] ?? 0) - (o[i] ?? 0)));
    tag(d.filter((x) => Math.abs(x) < 1e-6).length > 0 ? 'one unchanged' : 'all change');
    entry(q, [...ns.flatMap((m, i) => ((d[i] ?? 0) > 1e-6 ? lines([m], [d[i] ?? 0], 'dr') : (d[i] ?? 0) < -1e-6 ? lines([m], [-(d[i] ?? 0)], 'cr') : []))]);
  },
  'A16.entry-admission-capital': (q: EntryQuestion, tag) => {
    const t = q.prompt.text;
    const old = ratio(t, 'in the ratio');
    const next = ratio(t, 'the new ratio');
    const ns = (/new ratio of (.+?) is /.exec(t)?.[1] ?? '').split(/, | and /);
    const [o, n] = [shares(old), shares(next)];
    tag(o.some((x, i) => Math.abs(x - (n[i] ?? 0)) < 1e-9) ? 'one gives up nothing' : 'all give up');
    admission(q, t, after(t, 'valued at'), ns, old, next);
  },
  'A16.entry-cash-direct': (q: EntryQuestion) => {
    const t = q.prompt.text;
    const ns = partners(t);
    const o = shares(ratio(t, 'in the ratio'));
    const m = /for a (\d+)\/(\d+) share/.exec(t);
    const s = Number(m?.[1]) / Number(m?.[2]);
    const inc = /(\w+) is admitted/.exec(t)?.[1] ?? '';
    const g = after(t, 'valued at');
    const k = after(t, 'brings');
    const pr = g * s;
    entry(q, [{ account: 'Bank A/c', side: 'dr', amount: k + pr }, ...lines([inc], [k], 'cr'), ...lines(ns, o.map((x) => x * pr), 'cr')]);
    expect(q.accounts).not.toContain('Premium for Goodwill A/c');
    expect(q.conventions.join(' ')).toMatch(/no Premium for Goodwill Account/);
  },
  'A16.entry-retire-or-death': (q: EntryQuestion, tag) => {
    const t = q.prompt.text;
    const ns = partners(t);
    const dies = /(\w+) dies/.exec(t)?.[1];
    const out = dies ?? /(\w+) retires/.exec(t)?.[1] ?? '';
    tag(dies === undefined ? 'retires' : 'dies');
    const stay = ns.filter((n) => n !== out);
    const o = shares(ratio(t, 'in the ratio'));
    const nr = ratio(t.slice(t.indexOf('will share')), 'in the ratio');
    const n = shares(nr);
    const g = after(t, 'valued at');
    const gains = stay.map((m, j) => (n[j] ?? 0) - (o[ns.indexOf(m)] ?? 0));
    expect(gains.every((x) => x > 0)).toBe(true);
    entry(q, [...lines(stay, gains.map((x) => x * g), 'dr'), ...lines([out], [g * (o[ns.indexOf(out)] ?? 0)], 'cr')]);
  },
  'A16.entry-existing-goodwill': (q: EntryQuestion) => {
    const t = q.prompt.text;
    const ns = partners(t);
    const o = shares(ratio(t, 'in the ratio'));
    const g = after(t, 'shows Goodwill of');
    entry(q, [...lines(ns, o.map((x) => x * g), 'dr'), { account: 'Goodwill A/c', side: 'cr', amount: g }]);
  },
  'A16.entry-retire-and-admit': (q: EntryQuestion, tag) => {
    const t = q.prompt.text;
    const ns = partners(t);
    const out = /(\w+) retires/.exec(t)?.[1] ?? '';
    const inc = /and (\w+) is admitted/.exec(t)?.[1] ?? '';
    const after3 = (/new ratio of (.+?) is /.exec(t)?.[1] ?? '').split(/, | and /);
    const o = shares(ratio(t, 'in the ratio'));
    const n = shares(ratio(t, 'The new ratio'));
    const g = after(t, 'valued at');
    const change = new Map<string, number>();
    ns.forEach((m, i) => change.set(m, -(o[i] ?? 0)));
    after3.forEach((m, i) => change.set(m, (change.get(m) ?? 0) + (n[i] ?? 0)));
    expect(change.get(out)).toBeLessThan(0);
    expect(change.get(inc)).toBeGreaterThan(0);
    const all = [...change.entries()];
    tag(all.filter(([, v]) => v > 1e-9).length > 1 ? 'a continuing partner gains' : 'only the new partner gains');
    entry(q, all.flatMap(([m, v]) => (Math.abs(v) < 1e-9 ? [] : lines([m], [Math.abs(v) * g], v > 0 ? 'dr' : 'cr'))));
  },
  'A16.unrecorded-stages': (q: NumericQuestion, tag) => {
    const t = q.prompt.text;
    const pair = /^(\w+) and (\w+) shared profits/.exec(t);
    const inc = /(\w+) was admitted/.exec(t)?.[1] ?? '';
    const ns = [pair?.[1] ?? '', pair?.[2] ?? '', inc];
    const who = /net amount for (\w+)/.exec(t)?.[1] ?? '';
    const i = ns.indexOf(who);
    const o = [...shares(ratio(t, 'in the ratio')), 0];
    const n1 = shares(ratio(t, 'being'));
    const n2 = shares(ratio(t, 'changed their ratio'));
    const g1 = after(t, 'goodwill agreed at');
    const g2 = after(t.slice(t.indexOf('changed their ratio')), 'goodwill agreed at');
    const p1 = g1 * ((o[i] ?? 0) - (n1[i] ?? 0));
    const p2 = g2 * ((n1[i] ?? 0) - (n2[i] ?? 0));
    tag(i === 2 ? 'new partner' : 'old partner');
    tag(p1 + p2 > 0 ? 'net credit' : 'net debit');
    right(q, p1 + p2);
    wrong(q, [
      [/later goodwill/, g2 * ((o[i] ?? 0) - (n2[i] ?? 0))],
      [/later date only/, p2],
      [/earlier date only/, p1],
      [/Reversed the sign/, -(p1 + p2)],
    ]);
  },
  'A16.format-balance-sheet': (q: FormatQuestion, tag) => {
    const t = q.prompt.text;
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [a = '', b = ''] = partners(t);
    const n = /(\w+) is admitted/.exec(t)?.[1] ?? '';
    const o = shares(ratio(t, 'in the ratio'));
    const nx = shares(ratio(t, 'The new ratio'));
    const g = after(t, 'valued at');
    const k = after(t, 'brings');
    const pr = g * (nx[2] ?? 0);
    const cr = [0, 1].map((i) => g * ((o[i] ?? 0) - (nx[i] ?? 0)));
    const mode = /privately/.test(t) ? 'private' : /withdraw/.test(t) ? 'withdrawn' : /stays in the business/.test(t) ? 'cash' : 'capital';
    tag(mode);
    const credited = mode === 'capital' || mode === 'cash';
    const vals = {
      a: amt(rows[1]?.[1]) + (credited ? (cr[0] ?? 0) : 0),
      b: amt(rows[2]?.[1]) + (credited ? (cr[1] ?? 0) : 0),
      n: mode === 'capital' ? k - pr : k,
      bank: amt(rows[0]?.[3]) + k + (mode === 'cash' ? pr : 0),
    };
    const cell = (l: string, c: number) => q.answer.find((r) => r.label === l)?.cells[c] ?? NaN;
    expect(cell(`${a}'s Capital`, 0)).toBeCloseTo(vals.a, 6);
    expect(cell(`${b}'s Capital`, 0)).toBeCloseTo(vals.b, 6);
    expect(cell(`${n}'s Capital`, 0)).toBeCloseTo(vals.n, 6);
    expect(cell('Cash at Bank', 1)).toBeCloseTo(vals.bank, 6);
    expect(cell('Sundry Assets', 1)).toBe(amt(rows[1]?.[3]));
    const total = amt(rows[0]?.[1]) + vals.a + vals.b + vals.n;
    expect(cell('Total', 0)).toBeCloseTo(total, 6);
    expect(cell('Total', 1)).toBeCloseTo(vals.bank + amt(rows[1]?.[3]), 6);
    expect(q.answer.some((r) => r.label === 'Goodwill')).toBe(false);
    if (mode !== 'capital') expect(q.conventions.join(' ')).not.toMatch(/adjusted through the partners’ capital accounts/);
  },
  'A16.set-value-three-ways': (q: SetQuestion, tag) => {
    const t = q.prompt.text;
    const xs = profits(q.prompt.tables?.[0]);
    const [ia, ib, ic, id, ie] = q.items as [NumericQuestion, NumericQuestion, NumericQuestion, NumericQuestion, EntryQuestion];
    const avg = sum(xs) / 4;
    const r = pct(t, 'rate of return');
    const normal = (after(t, 'Capital employed is') * r) / 100;
    const sp = avg - normal;
    right(ia, sp);
    const y = years(ib.prompt.text);
    right(ib, sp * y);
    const m = /for (\d) years, the present value of an annuity of ₹ 1 for (\d) years at (\d+)% being (\d\.\d{4})\./.exec(ic.prompt.text);
    const [n, n2, rr, f] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3]), Number(m?.[4])];
    expect(n2).toBe(n);
    expect(rr).toBe(r);
    expect(n).toBe(y);
    expect(f).toBe(pv(r, n));
    right(ic, sp * f);
    expect(ic.answer).toBeLessThan(ib.answer);
    right(id, (sp * 100) / r);
    const ns = (/new ratio of (.+?) is /.exec(ie.prompt.text)?.[1] ?? '').split(/, | and /);
    const key = ie.errors.find((e) => e.key === true);
    tag(/old ratio/.test(key?.mistake ?? '') ? 'old-ratio slip' : 'reversed fallback');
    admission(ie, ie.prompt.text, ib.answer, ns, ratio(t, 'in the ratio'), ratio(ie.prompt.text, 'the new ratio'));
    expect(sum(q.items.map((i) => i.marks))).toBe(q.marks);
  },
  'A16.set-goodwill-on-retirement': (q: SetQuestion) => {
    const t = q.prompt.text;
    const xs = profits(q.prompt.tables?.[0]);
    const [ia, ib, ic, id] = q.items as [NumericQuestion, NumericQuestion, NumericQuestion, EntryQuestion];
    const ns = partners(t);
    const out = /(\w+) retires/.exec(t)?.[1] ?? '';
    const y = years(t);
    const i = (after(t, 'capital employed of') * Number(/interest at (\d+)%/.exec(t)?.[1])) / 100;
    const m = after(t, 'remuneration of');
    const adj = sum(xs) / 4 - i - 36 * m;
    right(ia, adj);
    right(ib, adj * y);
    const o = shares(ratio(t, 'in the ratio'));
    const io = ns.indexOf(out);
    right(ic, adj * y * (o[io] ?? 0));
    const stay = ns.filter((x) => x !== out);
    const n = shares(ratio(id.prompt.text, 'in the ratio'));
    const gains = stay.map((x, j) => adj * y * ((n[j] ?? 0) - (o[ns.indexOf(x)] ?? 0)));
    entry(id, [...lines(stay, gains, 'dr'), ...lines([out], [adj * y * (o[io] ?? 0)], 'cr')]);
    expect(sum(q.items.map((x) => x.marks))).toBe(q.marks);
  },
};

/** Each statement, with the verdict a careful student gives from the current treatment. */
const TF: Record<string, [RegExp, boolean][]> = {
  'A16.tf-nature': [
    [/cannot be given a money value/, false],
    [/value of its reputation/, true],
    [/does not need to be valued/, false],
    [/good location and a well-known trademark/, true],
    [/sold as a going concern/, true],
  ],
  'A16.tf-recording': [
    [/paid for goodwill when it bought/, true],
    [/Goodwill Account should be opened/, false],
    [/written off at once/, true],
    [/No entry is needed/, false],
  ],
  'A16.tf-average': [
    [/risen steadily/, true],
    [/oldest year should carry/, false],
    [/only for rising/, false],
    [/selling land/, true],
    [/fire loss/, false],
  ],
  'A16.tf-super-methods': [
    [/depends on its own past/, false],
    [/earns exactly the normal/, true],
    [/comes out above/, false],
    [/gives the same goodwill/, true],
  ],
  'A16.tf-hidden': [
    [/can still be inferred/, true],
    [/old partners’ capitals only/, false],
    [/does not open a Goodwill Account/, true],
  ],
  'A16.tf-treatment': [
    [/always share it equally/, false],
    [/takes no part of the premium/, true],
    [/privately to the old partners/, false],
    [/gaining ratio/, true],
    [/left out of the settlement/, false],
  ],
};

function checkTf(id: string, q: TfQuestion, tag: Tag) {
  const t = q.prompt.text;
  const figures = /Goodwill by capitalising the super profit is/.exec(t);
  if (figures !== null) {
    const [ce = 0, avg = 0, claimed = 0] = amounts(t);
    const r = pct(t, 'rate of return');
    const truth = exact(((avg - (ce * r) / 100) * 100) / r, claimed);
    tag(`figures ${truth}`);
    expect(q.answer, t).toBe(truth);
    return;
  }
  const hit = (TF[id] ?? []).find(([re]) => re.test(t));
  expect(hit, t).toBeDefined();
  tag(String(hit?.[0]));
  expect(q.answer, t).toBe(hit?.[1]);
}

const BRANCHES: Record<string, string[]> = {
  'A16.adjusted-one-item': ['fire', 'claim', 'land', 'non-trade'],
  'A16.weighted-average': ['rising', 'falling'],
  'A16.rectified-profits': ['July', 'October', 'January', 'r10', 'r15', 'r20'],
  'A16.remuneration-interest': ['k2', 'k3'],
  'A16.hidden-goodwill': ['1/3', '1/4', '1/5', '1/6', '2/7', '3/10'],
  'A16.entry-change-in-ratio': ['one unchanged', 'all change'],
  'A16.entry-admission-capital': ['one gives up nothing', 'all give up'],
  'A16.entry-retire-or-death': ['retires', 'dies'],
  'A16.entry-retire-and-admit': ['a continuing partner gains'],
  'A16.unrecorded-stages': ['new partner', 'old partner', 'net credit', 'net debit'],
  'A16.format-balance-sheet': ['capital', 'cash', 'withdrawn', 'private'],
  'A16.set-value-three-ways': ['old-ratio slip', 'reversed fallback'],
  'A16.annuity': ['10/3', '10/4', '10/5', '12/3', '12/4', '12/5', '15/3', '15/4', '15/5', '20/3', '20/4', '20/5'],
  ...Object.fromEntries(Object.entries(TF).map(([id, xs]) => [id, xs.map(([re]) => String(re))])),
};
(BRANCHES['A16.tf-super-methods'] as string[]).push('figures true', 'figures false');

function allText(q: Question): string {
  return JSON.stringify(q).replace(/"(id|templateId)":"[^"]*"/g, '');
}

describe('A16 examiner probe: every template recomputed from the printed question', () => {
  for (const t of templates) {
    it(t.id, () => {
      const seen = new Set<string>();
      const want = BRANCHES[t.id] ?? [];
      for (let seed = FIRST; seed <= LIMIT; seed++) {
        if (seed > LAST && want.every((b) => seen.has(b))) break;
        const q = buildQuestion(t, seed).question;
        const tag: Tag = (b) => seen.add(b);
        if (t.kind === 'tf') checkTf(t.id, q as TfQuestion, tag);
        else if (t.kind === 'long') expect((q as LongQuestion).steps.length).toBe(4);
        else (CHECKS[t.id] as (q: Question, tag: Tag) => void)(q, tag);
        const text = allText(q);
        expect(text, t.id).not.toMatch(/\b(he|she|his|her|him)\b/i);
        expect(text, t.id).not.toMatch(/NaN|undefined/);
        expect(text, t.id).not.toMatch(/₹ [\d,]+\.\d/);
      }
      expect([...want].filter((b) => !seen.has(b)), t.id).toEqual([]);
    });
  }

  it('the probe covers every template', () => {
    const covered = new Set([...Object.keys(CHECKS), ...Object.keys(TF), 'A16.long-not-recorded', 'A16.long-treatments']);
    expect(templates.map((t) => t.id).filter((id) => !covered.has(id))).toEqual([]);
  });
});
