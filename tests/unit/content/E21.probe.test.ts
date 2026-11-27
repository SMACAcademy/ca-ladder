/**
 * Examiner probe for E21. Every figure answer is recomputed from the printed question alone, with plain
 * arithmetic written here, for seeds 1000 to 1400, and every wrong option is matched to its named
 * mistake and recomputed from the same printed figures, so a wrong option that is not the exact result
 * of its slip fails. Each test records the branches it saw and fails if one never appears. The word
 * banks are walked through every item by the marker in their prompts.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { pack } from '@/content/E/E21.pack';
import { templates } from '@/generators/E/E21';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === `E21.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const all = (id: string) => SEEDS.map((s) => build(id, s));
const answer = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const text = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const num = (s: string) => {
  const m = /\d[\d,]*(\.\d+)?/.exec(s);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
};
const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const rs = (x: number) => Math.round(x);

/** Each wrong option equals the value its named mistake gives, to the option's own rounding. */
function slips(q: McqQuestion, table: Record<string, number>, dp: number) {
  for (const e of q.errors) {
    const v = table[e.mistake];
    expect(v, `no slip named: ${e.mistake}`).toBeDefined();
    expect(Math.abs(num(text(q, e.value)) - (v as number)), `${e.mistake} in ${q.prompt.text}`).toBeLessThanOrEqual(0.5 * 10 ** -dp + 1e-9);
  }
}

describe('E21 examiner probe: figures', () => {
  it('invert-quote: both ways, every currency', () => {
    const seen = new Set<string>();
    for (const q of all('invert-quote')) {
      const m = /quotes (.) ([\d.]+) per (.) 1\. What is the same rate as an? (direct|indirect)/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [, counter, fig, base, form] = m;
      seen.add(`${form}${counter}${base}`);
      expect(form === 'direct' ? counter !== '₹' : counter === '₹').toBe(true);
      const inverse = Number((1 / Number(fig)).toFixed(6));
      expect(num(answer(q).replace(/^.\s/, ''))).toBeCloseTo(inverse, 6);
      expect(answer(q).startsWith(base as string)).toBe(true);
    }
    expect(seen.size).toBe(6);
  });

  it('cross-rate: both ways round, and the answer sits between the extremes on a quarter of seeds or more', () => {
    const ways = new Set<string>();
    let mid = 0;
    for (const q of all('cross-rate')) {
      const m = /(.) 1 = ₹ ([\d.]+) and (.) 1 = ₹ ([\d.]+)\. What is the cross rate: how many (\w+)s does (.) 1 buy/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [a, b] = [Number(m[2]), Number(m[4])];
      expect(a).toBeLessThan(b);
      const reverse = m[6] === m[1];
      ways.add(reverse ? 'cheaper buys dearer' : 'dearer buys cheaper');
      const [unit, asked] = reverse ? [m[1], m[3]] : [m[3], m[1]];
      expect(m[6]).toBe(unit);
      const want = reverse ? a / b : b / a;
      expect(Math.abs(num(answer(q)) - want)).toBeLessThanOrEqual(0.005 + 1e-9);
      expect(answer(q).startsWith(asked as string)).toBe(true);
      const exact = Math.abs(want * 100 - Math.round(want * 100)) < 1e-9;
      if (!exact) expect(q.conventions).toContain('Amounts in the options are rounded to two decimal places.');
      slips(q, reverse
        ? { 'Divided the rates the wrong way round.': b / a, 'Found the percentage gap between the rates.': (b - a) / a, 'Found the gap as a share of the larger rate.': (b - a) / b }
        : { 'Divided the rates the wrong way round.': a / b, 'Found the percentage gap between the rates.': (b - a) / a, 'Found the gap as a share of the larger rate.': (b - a) / b, 'Subtracted the two rates.': b - a }, 2);
      const vs = q.options.map((o) => num(o.text));
      const x = num(answer(q));
      if (x !== Math.min(...vs) && x !== Math.max(...vs)) mid++;
      if (reverse) expect(x !== Math.min(...vs) && x !== Math.max(...vs)).toBe(true);
    }
    expect([...ways].sort()).toEqual(['cheaper buys dearer', 'dearer buys cheaper']);
    expect(mid / SEEDS.length).toBeGreaterThanOrEqual(0.25);
  });

  it('quote-direction: both forms and both ways, each with the right slip label and a believable size', () => {
    const seen = new Set<string>();
    for (const q of all('quote-direction')) {
      const d = /from ₹ (\d+) per dollar in June to ₹ (\d+)/.exec(q.prompt.text);
      const i = /from \$ ([\d.]+) per rupee in June to \$ ([\d.]+)/.exec(q.prompt.text);
      const rupeeBefore = d ? 1 / Number(d[1]) : Number(i?.[1]);
      const rupeeAfter = d ? 1 / Number(d[2]) : Number(i?.[2]);
      const falls = rupeeAfter < rupeeBefore;
      expect(answer(q).startsWith(falls ? 'The rupee has depreciated' : 'The rupee has appreciated')).toBe(true);
      expect(Math.abs(rupeeAfter / rupeeBefore - 1)).toBeLessThan(0.15);
      const key = q.errors.find((e) => e.key === true);
      if (d) expect(key?.mistake).toBe(falls ? 'Read a higher rupee figure as a stronger rupee.' : 'Read a lower rupee figure as a weaker rupee.');
      seen.add(`${d ? 'direct' : 'indirect'}-${falls}`);
    }
    expect(seen.size).toBe(4);
  });

  it('percent-change: all four asks', () => {
    const seen = new Set<string>();
    for (const q of all('percent-change')) {
      const m = /from ₹ (\d+) to ₹ (\d+) per dollar\. By what percentage has the (rupee|dollar) (\w+)\?/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [r0, r1] = [Number(m[1]), Number(m[2])];
      const gap = Math.abs(r1 - r0);
      const own = m[3] === 'rupee' ? gap / r1 : gap / r0;
      const other = m[3] === 'rupee' ? gap / r0 : gap / r1;
      const dollarUp = r1 > r0;
      expect(m[4]).toBe((m[3] === 'dollar') === dollarUp ? 'appreciated' : 'depreciated');
      expect(num(answer(q))).toBeCloseTo(own * 100, 2);
      slips(q, { 'Gave the dollar’s percentage change, measured in rupees per dollar.': other * 100, 'Gave the rupee’s percentage change, measured from the new rate.': other * 100, 'Measured the change from the average of the two rates.': (gap / ((r0 + r1) / 2)) * 100, 'Took the gap in rupees as a percentage.': gap }, 2);
      seen.add(`${m[3]}-${m[4]}`);
    }
    expect(seen.size).toBe(4);
  });

  it('fell-most: largest share wins, the rows are in their own bands, each slip is its row', () => {
    for (const q of all('fell-most')) {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(rows).toHaveLength(4);
      const move = rows.map((r) => ({ name: r[0] as string, o: Number(r[1]), c: Number(r[2]) }));
      const rupeeFall = (m: { o: number; c: number }) => 1 - m.o / m.c;
      const byFall = [...move].sort((a, b) => rupeeFall(b) - rupeeFall(a));
      expect(answer(q)).toBe(byFall[0]?.name);
      expect(rupeeFall(byFall[0] as { o: number; c: number })).toBeGreaterThan(rupeeFall(byFall[1] as { o: number; c: number }));
      for (const e of q.errors) {
        const row = move.find((m) => m.name === text(q, e.value));
        if (!row) throw new Error('no row');
        const gap = row.c - row.o;
        if (e.mistake === 'Compared the gaps in rupees.') expect(gap).toBe(Math.max(...move.map((m) => m.c - m.o)));
        else if (e.mistake === 'Picked the smallest rise.') expect(gap).toBe(1);
        else if (e.mistake === 'Read a fall in the rate as a fall in the rupee.') expect(gap).toBeLessThan(0);
        else throw new Error(e.mistake);
      }
      for (const m of move) {
        if (['Euro', 'Pound sterling', 'Swiss franc'].includes(m.name)) expect(m.o).toBeGreaterThanOrEqual(100);
        if (m.name === 'US dollar') expect(m.o).toBeGreaterThanOrEqual(80);
        if (['Australian dollar', 'Canadian dollar', 'New Zealand dollar'].includes(m.name)) expect(m.o).toBeLessThanOrEqual(60);
      }
    }
  });

  it('real-rate-one-good', () => {
    for (const q of all('real-rate-one-good')) {
      const m = /costs ₹ ([\d,]+) in India and \$ (\d+) in the United States\. The nominal exchange rate is \$ 1 = ₹ (\d+)/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [p, f, r] = [n(m[1]), n(m[2]), n(m[3])];
      const k = p / r / f;
      expect(num(answer(q))).toBeCloseTo(k, 2);
      slips(q, { 'Turned the ratio upside down.': 1 / k, 'Stopped at the Indian price in dollars.': p / r, 'Took the gap between the two prices.': Math.abs(p / r - f), 'Took the gap as a share of the American price.': Math.abs(k - 1) }, 2);
    }
  });

  it('real-rate-indices', () => {
    for (const q of all('real-rate-indices')) {
      const m = /exchanges for ([\d.]+) Japanese yen\. India’s price index is (\d+) and Japan’s is (\d+)/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [e, pd, pf] = [Number(m[1]), Number(m[2]), Number(m[3])];
      expect(q.conventions.some((c) => c.includes('foreign currency per one unit of domestic currency'))).toBe(true);
      expect(num(answer(q))).toBeCloseTo((e * pd) / pf, 3);
      slips(q, { 'Turned the price ratio upside down.': (e * pf) / pd, 'Ignored the two price levels.': e, 'Left out the nominal rate.': pd / pf, 'Divided by the nominal rate.': pd / pf / e }, 3);
    }
  });

  it('real-rate-change: with and without a nominal change, the additive key always shown', () => {
    const seen = new Set<boolean>();
    for (const q of all('real-rate-change')) {
      const m = /domestic prices rise by (\d+)% and foreign prices rise by (\d+)%\. The nominal exchange rate (?:does not change|rises by (\d+)%)/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [h, a, e] = [Number(m[1]) / 100, Number(m[2]) / 100, Number(m[3] ?? 0) / 100];
      seen.add(e > 0);
      expect(num(answer(q))).toBeCloseTo((((1 + e) * (1 + h)) / (1 + a) - 1) * 100, 2);
      expect(q.errors.find((x) => x.key === true)?.mistake).toBe('Added and subtracted the percentages.');
      slips(q, { 'Added and subtracted the percentages.': (h - a + e) * 100, 'Added foreign inflation.': (h + a + e) * 100, 'Turned the price ratio upside down and dropped the minus sign.': Math.abs(((1 + e) * (1 + a)) / (1 + h) - 1) * 100, 'Left out foreign prices.': ((1 + e) * (1 + h) - 1) * 100 }, 2);
    }
    expect(seen.size).toBe(2);
  });

  it('reer-from-neer', () => {
    for (const q of all('reer-from-neer')) {
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => [Number(r[1]), Number(r[2])] as [number, number]);
      const d = Number(/deflator stands at (\d+)/.exec(q.prompt.text)?.[1]);
      expect(rows.reduce((s, r) => s + r[0], 0)).toBe(100);
      const neer = rows.reduce((s, r) => s + r[0] * r[1], 0) / 100;
      const simple = rows.reduce((s, r) => s + r[1], 0) / 3;
      expect(num(answer(q))).toBeCloseTo(neer / (d / 100), 2);
      slips(q, { 'Stopped at NEER.': neer, 'Used a simple average, without the weights.': simple / (d / 100), 'Multiplied by the deflator.': neer * (d / 100), 'Used a simple average and stopped there.': simple }, 2);
    }
  });

  it('forward-premium: both branches', () => {
    const seen = new Set<string>();
    for (const q of all('forward-premium')) {
      const m = /spot rate is ₹ ([\d.]+) per dollar and the three-month forward rate is ₹ ([\d.]+)/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [s, f] = [Number(m[1]), Number(m[2])];
      const word = f > s ? 'premium' : 'discount';
      seen.add(word);
      expect(answer(q).startsWith(`A forward ${word} of`)).toBe(true);
      expect(num(answer(q))).toBeCloseTo(Math.abs(f - s), 2);
      for (const e of q.errors) {
        const t = text(q, e.value);
        if (e.mistake.startsWith('Took a ')) expect([t.includes(word), num(t)]).toEqual([false, Math.abs(f - s)]);
        else if (e.mistake.startsWith('Multiplied')) expect(num(t)).toBeCloseTo(Math.abs(f - s) * 4, 2);
        else if (e.mistake.startsWith('Gave the forward')) expect(num(t)).toBeCloseTo(f, 2);
        else throw new Error(e.mistake);
      }
    }
    expect(seen.size).toBe(2);
  });

  it('arbitrage-profit: either order of the two quotes', () => {
    const seen = new Set<boolean>();
    for (const q of all('arbitrage-profit')) {
      const m = /has ₹ ([\d,]+) to deal with\. At the same moment, the dollar is quoted at ₹ ([\d.]+) in .+ and ₹ ([\d.]+) in /.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [money, a, b] = [n(m[1]), Number(m[2]), Number(m[3])];
      seen.add(a < b);
      const [low, high] = [Math.min(a, b), Math.max(a, b)];
      const profit = (money / low) * high - money;
      expect(num(answer(q))).toBe(rs(profit));
      slips(q, { 'Bought at the dearer rate.': rs((money / high) * (high - low)), 'Treated the rupee gap as a percentage.': rs((money * (high - low)) / 100), 'Counted the gap on both deals.': 2 * profit, 'Halved the gap as if it were shared between the two centres.': profit / 2 }, 0);
    }
    expect(seen.size).toBe(2);
  });

  it('equilibrium-from-schedule: one clearing row, never the first, last or middle', () => {
    for (const q of all('equilibrium-from-schedule')) {
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.map(n));
      const hit = rows.findIndex((r) => r[1] === r[2]);
      expect(rows.filter((r) => r[1] === r[2])).toHaveLength(1);
      expect([1, 3]).toContain(hit);
      for (let i = 1; i < 5; i++) {
        expect((rows[i] as number[])[1]).toBeLessThan((rows[i - 1] as number[])[1] as number);
        expect((rows[i] as number[])[2]).toBeGreaterThan((rows[i - 1] as number[])[2] as number);
      }
      expect(num(answer(q))).toBe((rows[hit] as number[])[0]);
      slips(q, { 'Took the rate with the highest demand.': (rows[0] as number[])[0] as number, 'Took the rate with the highest supply.': (rows[4] as number[])[0] as number, 'Took the middle rate of the table.': (rows[2] as number[])[0] as number }, 0);
    }
  });

  it('equilibrium-after-shift: all four shifts, both parts of each option', () => {
    const seen = new Set<string>();
    for (const q of all('equilibrium-after-shift')) {
      const m = /D = ([\d,]+) − (\d+)R and S = ([\d,]+) \+ (\d+)R/.exec(q.prompt.text);
      const k = /Dollars (demanded|supplied) (rise|fall) by (\d+) million/.exec(q.prompt.text);
      if (!m || !k) throw new Error(q.prompt.text);
      seen.add(`${k[1]}-${k[2]}`);
      const [a, b, c, d, by] = [n(m[1]), n(m[2]), n(m[3]), n(m[4]), n(k[3])];
      const signed = (k[2] === 'rise' ? 1 : -1) * by;
      const r0 = (a - c) / (b + d);
      const r1 = k[1] === 'demanded' ? (a + signed - c) / (b + d) : (a - c - signed) / (b + d);
      expect(Number.isInteger(r0) && Number.isInteger(r1)).toBe(true);
      const word = r1 > r0 ? 'depreciates' : 'appreciates';
      const other = r1 > r0 ? 'appreciates' : 'depreciates';
      expect(answer(q)).toBe(`₹ ${r1} per dollar; the rupee ${word}`);
      for (const e of q.errors) {
        const t = text(q, e.value);
        if (e.mistake.startsWith('Read a')) expect(t).toBe(`₹ ${r1} per dollar; the rupee ${other}`);
        else if (e.mistake === 'Moved the rate the wrong way.') expect(t).toBe(`₹ ${2 * r0 - r1} per dollar; the rupee ${other}`);
        else if (e.mistake === 'Divided the shift by the demand slope alone.') {
          expect(num(t)).toBeCloseTo(r0 + (Math.sign(r1 - r0) * by) / b, 2);
          expect(t.endsWith(word)).toBe(true);
        } else throw new Error(e.mistake);
      }
    }
    expect(seen.size).toBe(4);
  });

  it('par-value-change: both ways', () => {
    const seen = new Set<string>();
    for (const q of all('par-value-change')) {
      const m = /from (\d+) zed per dollar to (\d+) zed per dollar/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [from, to] = [Number(m[1]), Number(m[2])];
      const down = to > from;
      const own = (Math.abs(1 / to - 1 / from) / (1 / from)) * 100;
      const dollar = (Math.abs(to - from) / from) * 100;
      const name = down ? 'Devaluation' : 'Revaluation';
      seen.add(name);
      expect(answer(q)).toBe(`${name} of ${own.toFixed(2)}%`);
      for (const e of q.errors) {
        const t = text(q, e.value);
        if (e.mistake.startsWith('Measured')) expect(t).toBe(`${name} of ${dollar.toFixed(2)}%`);
        else if (e.mistake.startsWith('Used the market')) expect(t).toBe(`${down ? 'Depreciation' : 'Appreciation'} of ${own.toFixed(2)}%`);
        else if (e.mistake.startsWith('Got the direction')) expect(t).toBe(`${down ? 'Revaluation' : 'Devaluation'} of ${own.toFixed(2)}%`);
        else throw new Error(e.mistake);
      }
    }
    expect(seen.size).toBe(2);
  });

  it('rupee-bill: importer, exporter, foreign buyer, both ways', () => {
    const seen = new Set<string>();
    for (const q of all('rupee-bill')) {
      const t = q.prompt.text;
      if (t.includes('rupee price of')) {
        const m = /rupee price of ₹ ([\d,]+)\. The rate moves from ₹ (\d+) to ₹ (\d+)/.exec(t);
        if (!m) throw new Error(t);
        const [p, r0, r1] = [n(m[1]), Number(m[2]), Number(m[3])];
        seen.add(`buyer-${r1 > r0}`);
        expect(num(answer(q))).toBeCloseTo(p / r1, 2);
        expect(q.explanation.startsWith(r1 > r0 ? 'After depreciation' : 'After appreciation')).toBe(true);
        slips(q, { 'Used the old rate.': p / r0, 'Moved the rate the wrong way.': p / (2 * r0 - r1), 'Took the average of the two dollar prices.': (p / r0 + p / r1) / 2 }, 2);
      } else {
        const m = /\$ ([\d,]+)\. When the order was (?:placed|taken) the rate was ₹ (\d+) per dollar; on the day of (?:payment|receipt) it is ₹ (\d+)/.exec(t);
        if (!m) throw new Error(t);
        const [x, r0, r1] = [n(m[1]), Number(m[2]), Number(m[3])];
        seen.add(`${t.includes('imports') ? 'importer' : 'exporter'}-${r1 > r0}`);
        expect(num(answer(q))).toBe(x * r1);
        slips(q, { 'Used the rate on the date of the order.': x * r0, 'Moved the rate the wrong way.': x * (2 * r0 - r1), 'Took the average of the two rates.': (x * (r0 + r1)) / 2 }, 0);
      }
    }
    expect(seen.size).toBe(6);
  });

  it('foreign-debt-burden', () => {
    for (const q of all('foreign-debt-burden')) {
      const m = /borrowed \$ ([\d,]+) abroad at (\d+)% a year, when the rate was ₹ (\d+) per dollar.*when the rate is ₹ (\d+) per dollar/.exec(q.prompt.text);
      if (!m) throw new Error(q.prompt.text);
      const [x, i, r0, r1] = [n(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
      const due = x * (1 + i / 100);
      expect(num(answer(q))).toBe(rs(due * r1 - due * r0));
      slips(q, { 'Left the interest out.': x * (r1 - r0), 'Compared the full repayment with the principal at the old rate.': due * r1 - x * r0, 'Took the interest at the new rate only.': (x * i * r1) / 100, 'Took the interest at the old rate.': (x * i * r0) / 100 }, 0);
    }
  });
});

describe('E21 examiner probe: word banks', () => {
  const MARKERS: Record<string, string[]> = {
    'exchange-terms': ['an exchange rate', 'a direct quote', 'an indirect quote', 'base currency', 'cross rate', 'NOT a foreign currency transaction'],
    'regime-terms': ['exchange rate regime', 'free-floating system', 'managed float', 'pegged', 'hard peg', 'soft peg'],
    'regime-merits': ['greatest advantage of a floating', 'greatest disadvantage of a flexible', 'merit of a fixed', 'burden of a fixed', 'lower inflation', 'one-line comparison'],
    'intervention-case': ['climbing so fast', 'falling fast', 'stops rising', 'typical purpose', 'buffer'],
    'real-terms': ['nominal exchange rate', 'real exchange rate', 'trade flows', 'exchange rate index', 'NEER', 'REER'],
    'forex-terms': ['foreign exchange market', 'arbitrage', 'stay almost equal', 'market makers', 'vehicle currency', 'spot exchange rate', 'sell euros for dollars'],
    'demand-or-supply': ['buys medical equipment', 'gift to a relative', 'shares listed in New York', 'factory in Vietnam', 'dividend to its foreign owners', 'tea to the United Kingdom', 'remits part of a salary', 'builds a plant in Gujarat', 'buy Indian bonds'],
    'event-and-rupee': ['American phones', 'repay foreign loans', 'send home far more', 'cut their orders', 'fall in Indian demand', 'flood into Indian shares'],
    'devaluation-terms': ['What is devaluation', 'What is revaluation', 'regime is devaluation', 'what sets a new rate', 'pair of terms'],
    'policy-or-market': ['announces a new par value 12% lower', 'raises its pegged rate', 'fall in export earnings', 'surge of foreign investment', 'heavy buying of imports', 'formally cuts the fixed value'],
    'effects-basic': ['relative price of its exports', 'gains from a depreciation', 'appreciation of the rupee', 'overall effect of depreciation on output', 'consumer prices in the short run', 'export volumes after an appreciation', 'devalues its currency'],
    'effects-case': ['recessionary phase', 'facing a boom', 'inelastic demand', 'elastic demand for its exports', 'strong fundamentals', 'unhedged', 'foreign investors', 'central bank cut policy rates'],
  };

  it('walks every item of every word bank', () => {
    for (const [id, markers] of Object.entries(MARKERS)) {
      const prompts = all(id).map((q) => q.prompt.text);
      for (const marker of markers) expect(prompts.some((p) => p.includes(marker)), `${id}: ${marker}`).toBe(true);
    }
  });

  it('counts: 28 MCQs, at least 6 per difficulty', () => {
    expect(templates).toHaveLength(28);
    for (const d of ['easy', 'medium', 'complex']) expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length).toBeGreaterThanOrEqual(6);
  });

  it('the policy-rate question: no wrong option reaches the right conclusion', () => {
    for (const q of all('effects-case')) {
      if (!q.prompt.text.includes('central bank cut policy rates')) continue;
      expect(answer(q).startsWith('No,')).toBe(true);
      for (const e of q.errors) expect(text(q, e.value).startsWith('Yes,')).toBe(true);
    }
  });

  it('event-and-rupee: the stem asks for the side and the rupee, so each wrong option fails on a part it states', () => {
    const parts = (t: string) => /^The (demand for|supply of) dollars (rises|falls) and the rupee (\w+)$/.exec(t)?.slice(1) ?? [];
    for (const q of all('event-and-rupee')) {
      expect(q.prompt.text).toContain('which side of the dollar market moves, and what happens to the rupee');
      const [side, way, rupee] = parts(answer(q));
      for (const e of q.errors) {
        const [s2, w2, r2] = parts(text(q, e.value));
        expect(r2).toBeDefined();
        expect(s2 !== side || w2 !== way || r2 !== rupee).toBe(true);
      }
    }
  });

  it('the settlement line is gone and the current account is explained', () => {
    const lesson = JSON.stringify(pack.lesson);
    expect(lesson).not.toContain('Russia');
    expect(lesson).not.toContain('2022');
    expect(pack.glossary.some((g) => g.term === 'Current account')).toBe(true);
  });
});
