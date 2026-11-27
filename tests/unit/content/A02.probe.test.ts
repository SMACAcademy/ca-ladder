/**
 * Examiner probe for A02: recomputes answers from the printed prompt alone, for seeds beyond the report,
 * and forces every branch (scenario, outcome, variant) the generators can take.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/A/A02';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 4);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const ans = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const rs = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
const rupeeList = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => rs(m[1]));
const rateOf = (q: Question) => Number(/at (\d+)% a year/.exec(q.conventions.join(' '))?.[1]);
/** Months in use from "1 <Month>" to 31 March. */
const monthsTo31March = (month: string) => {
  const m = MONTHS.indexOf(month); // 0 = January
  return m >= 3 ? 12 - (m - 3) : 3 - m;
};
function allText(q: Question): string[] {
  const out: string[] = [q.prompt.text, ...q.conventions, ...q.hints, q.explanation, ...q.working.map((w) => w.text)];
  if (q.kind === 'mcq') out.push(...q.options.map((o) => o.text));
  if ('errors' in q && Array.isArray(q.errors)) for (const e of q.errors) out.push(e.mistake, e.why);
  if (q.kind === 'tf') out.push(q.reason);
  if (q.kind === 'set') for (const it of q.items) out.push(...allText(it));
  return out;
}

describe('A02 probe: profit effects', () => {
  it('num-capex-charged-to-revenue: cost less depreciation for the months in use, and each slip', () => {
    const monthsSeen = new Set<number>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A02.num-capex-charged-to-revenue', seed);
      const m = /On 1 (\w+) \d{4}, .* bought a machine for ₹ ([\d,]+)/.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      const months = monthsTo31March(m?.[1] ?? '');
      monthsSeen.add(months);
      const cost = rs(m?.[2]);
      const dep = (cost * rateOf(q) * months) / 1200;
      expect(q.answer, `seed ${seed}`).toBe(cost - dep);
      const vals = q.errors.map((e) => e.value);
      expect(vals).toContain(cost);
      expect(vals).toContain(dep);
      expect(vals).toContain(cost + dep);
      if (months < 12) expect(vals).toContain(cost - (cost * rateOf(q)) / 100);
    }
    expect(monthsSeen.size).toBeGreaterThan(5);
  });

  it('mcq-net-profit-effect: machine understatement less capitalised repairs', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A02.mcq-net-profit-effect', seed);
      const m = /On 1 (\w+) \d{4} a new machine costing ₹ ([\d,]+).* routine repairs of ₹ ([\d,]+)/.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      const cost = rs(m?.[2]);
      const repairs = rs(m?.[3]);
      const net = cost - (cost * rateOf(q) * monthsTo31March(m?.[1] ?? '')) / 1200 - repairs;
      expect(net).toBeGreaterThan(0);
      expect(ans(q)).toBe(`Profit is understated by ₹ ${net.toLocaleString('en-IN')}`);
      const key = q.errors.find((e) => e.key);
      expect(q.options.find((o) => o.id === key?.value)?.text).toBe(`Profit is understated by ₹ ${(cost - repairs).toLocaleString('en-IN')}`);
    }
  });

  it('num-repair-or-improvement: own upkeep/improvement split, both questions asked', () => {
    const asks = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A02.num-repair-or-improvement', seed);
      const upkeep = /servicing|Oil and cleaning|worn-out|tuning|Insurance premium|identical|Repainting|Repairing|Pest control/;
      let rev = 0;
      let cap = 0;
      for (const [item, amt] of q.prompt.tables?.[0]?.rows ?? []) {
        if (upkeep.test(item ?? '')) rev += rs(amt);
        else cap += rs(amt);
      }
      const toProfit = /charged to the Profit and Loss Account/.test(q.prompt.text);
      asks.add(toProfit ? 'revenue' : 'capital');
      expect(q.answer, `seed ${seed}: ${q.prompt.text}`).toBe(toProfit ? rev : cap);
    }
    expect(asks.size).toBe(2);
  });

  it('num-revenue-receipts: own revenue classification', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A02.num-revenue-receipts', seed);
      const revenue = /Interest|Rent|Commission|Dividend|Bad debts recovered|stock destroyed|Discount/i;
      let sum = 0;
      for (const [item, amt] of q.prompt.tables?.[0]?.rows ?? []) if (revenue.test(item ?? '')) sum += rs(amt);
      expect(q.answer, `seed ${seed}`).toBe(sum);
    }
  });

  it('num-revised-life-effect: book value over remaining life less the old charge, and each slip', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A02.num-revised-life-effect', seed);
      const m = /for ₹ ([\d,]+) on .* useful life of (\d+) years.* after (\d+) full years .* only (\d+) years/.exec(q.prompt.text);
      expect(m).not.toBeNull();
      const [cost, life, used, rem] = [rs(m?.[1]), Number(m?.[2]), Number(m?.[3]), Number(m?.[4])];
      const old = cost / life;
      const fresh = (cost - used * old) / rem;
      expect(q.answer).toBe(fresh - old);
      expect(Number.isInteger(q.answer)).toBe(true);
      const key = q.errors.find((e) => e.key);
      expect(key?.value).toBe(fresh);
    }
  });
});

describe('A02 probe: contingencies', () => {
  it('num-provisions-total: only probable claims against the firm, at the best estimate', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A02.num-provisions-total', seed);
      let sum = 0;
      for (const [name, , est, view] of q.prompt.tables?.[0]?.rows ?? []) if (!/by the firm/.test(name ?? '') && view === 'Probable') sum += rs(est);
      expect(q.answer).toBe(sum);
    }
  });

  it('mcq-contingent-liability-total: only possible claims; disclosed at the estimated financial effect', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A02.mcq-contingent-liability-total', seed);
      expect(q.prompt.tables?.[0]?.head[1]).toBe('Estimated financial effect');
      let sum = 0;
      for (const [name, amt, view] of q.prompt.tables?.[0]?.rows ?? []) if (!/by the firm/.test(name ?? '') && view === 'Possible') sum += rs(amt);
      expect(rs(ans(q))).toBe(sum);
    }
  });

  it('mcq-contingency-treatment: every outcome is reached and treated as AS 29 requires', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A02.mcq-contingency-treatment', seed);
      const p = q.prompt.text;
      const a = ans(q);
      expect(a).not.toMatch(/contingent asset in the notes/);
      if (/decided finally in its favour/.test(p)) {
        seen.add('recognise-asset');
        expect(a).toMatch(/^Recognise .* as an asset/);
      } else if (/probably win/.test(p)) {
        seen.add('contingent-asset');
        expect(a).toMatch(/it is a contingent asset/);
      } else if (/will probably lose/.test(p)) {
        seen.add('provision');
        const est = rupeeList(p)[1];
        expect(a).toBe(`Recognise a provision for the best estimate of ₹ ${est?.toLocaleString('en-IN')}`);
      } else if (/may lose, but a loss is not probable/.test(p)) {
        seen.add('cl');
        expect(a).toMatch(/^Disclose it as a contingent liability/);
      } else if (/remote/.test(p)) {
        seen.add('nothing');
        expect(a).toBe('Neither recognise nor disclose it');
      } else throw new Error(p);
    }
    expect(seen.size).toBe(5);
  });

  it('tf-deferred-revenue: every carry-forward statement is false; every statement reached', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('A02.tf-deferred-revenue', seed);
      seen.add(q.prompt.text.replace(/^[\s\S]*\n\n/, '').slice(0, 40));
      if (/written off over|carried forward|carried in the Balance Sheet|shown as an asset/.test(q.prompt.text)) expect(q.answer).toBe(false);
    }
    expect(seen.size).toBeGreaterThanOrEqual(7);
  });

  it('mcq-asset-or-expense: only qualifying development or a bought patent is an asset', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A02.mcq-asset-or-expense', seed);
      expect(ans(q)).toMatch(/meets every AS 26 condition|patent/);
      expect(q.working[0]?.text).not.toMatch(/aS 26/);
    }
  });
});

describe('A02 probe: measurement and estimates', () => {
  it('num-present-value: discounted year-end inflows, safely rounded', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A02.num-present-value', seed);
      const r = Number(/Discount at (\d+)%/.exec(q.conventions.join(' '))?.[1]) / 100;
      const flows = (q.prompt.tables?.[0]?.rows ?? []).map((row) => rs(row[1]));
      const pv = flows.reduce((s, f, i) => s + f / (1 + r) ** (i + 1), 0);
      expect(q.answer).toBe(Math.round(pv));
      expect(Math.abs((pv % 1) - 0.5)).toBeGreaterThan(0.02);
      expect(q.errors.find((e) => e.key)?.value).toBe(flows.reduce((s, f) => s + f, 0));
    }
  });

  it('mcq-value-under-basis: picks the figure for the asked basis; wording fits a figure question', () => {
    const rowFor: Record<string, RegExp> = {
      'historical cost': /Price paid when/,
      'current cost': /Price to buy/,
      'present value': /Discounted value/,
      'realisable (settlement) value': /would fetch/,
    };
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A02.mcq-value-under-basis', seed);
      const basis = /if the (.+) basis is used/.exec(q.prompt.text)?.[1] ?? '';
      const row = (q.prompt.tables?.[0]?.rows ?? []).find((rw) => rowFor[basis]?.test(rw[0] ?? ''));
      expect(row, basis).toBeDefined();
      expect(rs(ans(q))).toBe(rs(row?.[1]));
      for (const e of q.errors) expect(e.why).not.toMatch(/The description fits/);
    }
  });

  it('mcq-policy-or-estimate: every scenario reached; a change of depreciation method is an estimate (AS 10)', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A02.mcq-policy-or-estimate', seed);
      const p = q.prompt.text;
      expect(p).not.toMatch(/Under AS 5/);
      seen.add(p.replace(/^During the year, [^,]*? (revises|changes|raises|lowers|finds|loses)/, '$1').slice(0, 50));
      const want = /cost formula/.test(p)
        ? 'A change in an accounting policy'
        : /left out of that year/.test(p)
          ? 'A prior period item'
          : /earthquake/.test(p)
            ? 'An extraordinary item'
            : 'A change in an accounting estimate';
      expect(ans(q), p).toBe(want);
    }
    expect(seen.size).toBe(9);
  });
});

describe('A02 probe: wording across every template', () => {
  it('no lower-cased standard names and receipts always take an article', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 120)) {
        const q = buildQuestion(t, seed).question as Question | SetQuestion;
        for (const s of allText(q)) {
          expect(s, t.id).not.toMatch(/\baS \d/);
          expect(s, t.id).not.toMatch(/\bis (capital|revenue) receipt\b/);
          expect(s, t.id).not.toMatch(/\bnot (capital|revenue) receipt\b/);
        }
      }
    }
  });
});

describe('A02 probe: the answer’s place among the options (seeds 1000 to 1300)', () => {
  it('mcq-contingent-liability-total: the answer is neither the smallest nor the largest on at least a quarter of seeds; the set-off slip is exact', () => {
    let inside = 0;
    let shown = 0;
    for (let seed = 1000; seed <= 1300; seed++) {
      const q = build<McqQuestion>('A02.mcq-contingent-liability-total', seed);
      const vals = q.options.map((o) => rs(o.text));
      const a = rs(ans(q));
      if (a !== Math.min(...vals) && a !== Math.max(...vals)) inside++;
      let possible = 0;
      let own = 0;
      for (const [name, amt, view] of q.prompt.tables?.[0]?.rows ?? []) {
        if (/by the firm/.test(name ?? '')) own = rs(amt);
        else if (view === 'Possible') possible += rs(amt);
      }
      expect(own).toBeGreaterThan(0);
      const e = q.errors.find((x) => x.mistake === 'Set the firm’s own claim off against the possible claims.');
      if (e !== undefined) {
        shown++;
        expect(rs(q.options.find((o) => o.id === e.value)?.text), `seed ${seed}`).toBe(possible - own);
        expect(possible - own).toBeGreaterThan(0);
      }
    }
    expect(inside / 301).toBeGreaterThanOrEqual(0.25);
    expect(shown).toBeGreaterThan(0);
  });
});

describe('A02 examiner (fix-place-al): every slip of mcq-contingent-liability-total from the printed table, seeds 2000 to 2600', () => {
  it('each shown slip is the exact result of its named mistake, the options are distinct, and the answer sits inside on a fair share', () => {
    const place = { min: 0, max: 0, inside: 0 };
    let n = 0;
    for (let seed = 2000; seed <= 2600; seed++, n++) {
      const q = build<McqQuestion>('A02.mcq-contingent-liability-total', seed);
      const sum: Record<string, number> = { Probable: 0, Possible: 0, Remote: 0 };
      let own = 0;
      for (const [name, amt, view] of q.prompt.tables?.[0]?.rows ?? []) {
        if (/by the firm/.test(name ?? '')) own = rs(amt);
        else sum[view ?? ''] = (sum[view ?? ''] ?? 0) + rs(amt);
      }
      const p = sum.Possible ?? 0;
      const pr = sum.Probable ?? 0;
      const re = sum.Remote ?? 0;
      const slips: Record<string, number> = {
        'Disclosed the remote claims as well.': p + re,
        'Included the probable claims.': p + pr,
        'Added the firm’s own claim.': p + own,
        'Treated every claim against the firm as contingent.': p + pr + re,
        'Set the firm’s own claim off against the possible claims.': p - own,
      };
      expect(rs(ans(q)), `seed ${seed}`).toBe(p);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      for (const e of q.errors) {
        expect(slips[e.mistake], `seed ${seed}: ${e.mistake}`).toBeDefined();
        expect(rs(q.options.find((o) => o.id === e.value)?.text), `seed ${seed}: ${e.mistake}`).toBe(slips[e.mistake]);
        expect(slips[e.mistake]).toBeGreaterThan(0);
      }
      const vals = q.options.map((o) => rs(o.text));
      if (p === Math.min(...vals)) place.min++;
      else if (p === Math.max(...vals)) place.max++;
      else place.inside++;
    }
    expect(place.max).toBe(0); // the answer is never above the claims it leaves out
    expect(place.inside / n).toBeGreaterThanOrEqual(0.4);
  });
});
