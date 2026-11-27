/**
 * Examiner probe for E19. Every numeric answer is recomputed from the printed question alone (prompt
 * and tables), with plain arithmetic written here, for seeds 1000 to 1400. Every wrong option is
 * matched to its named mistake and recomputed from the same printed figures, so a wrong option that
 * is not the exact result of its slip fails. Each test records the branches it saw and fails if one
 * the template can take never appears. The recognition banks are forced through every item.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E19';
import { EXPORT_CASES, EXPORT_MEASURES, EXPORT_TERMS, NTM_CASES, NTM_ITEMS, NTM_KINDS } from '@/generators/E/E19.measures';
import { TARIFF_CASES, TARIFF_EFFECTS, TARIFF_TERMS, TARIFF_TF, TRIGGER_RESPONSES } from '@/generators/E/E19.tariff';
import {
  CLASSICAL_MODERN,
  COMPARATIVE_CASES,
  ENDOWMENT_CASES,
  NEW_TRADE_CASES,
  NEW_TRADE_STATEMENTS,
  THEORY_TERMS,
  THEORY_TF,
  TRADE_CLAIMS,
  TRADE_STATEMENTS,
} from '@/generators/E/E19.theory';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

function num(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+(?:\.\d+)?)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** The figures of a two-country table. */
function cost(q: McqQuestion) {
  const t = q.prompt.tables?.[0];
  const [r1 = [], r2 = []] = t?.rows ?? [];
  return { a: r1[0] ?? '', b: r2[0] ?? '', a1: num(r1[1]), a2: num(r1[2]), b1: num(r2[1]), b2: num(r2[2]), g1: t?.head[1] ?? '', g2: t?.head[2] ?? '' };
}

/** Every wrong option, with the value the mistake's own label says it should be. */
function eachSlip(q: McqQuestion, value: (s: string) => number, expected: (mistake: string) => number | null, close = 1e-6) {
  for (const e of q.errors) {
    const want = expected(e.mistake);
    expect(want, `unmatched mistake: ${e.mistake}`).not.toBeNull();
    expect(Math.abs(value(optionText(q, e.value)) - (want as number)), `${q.id} ${e.mistake}`).toBeLessThanOrEqual(close);
  }
}

describe('E19 examiner probe', () => {
  it('opportunity-cost: answer and every slip from the printed table', () => {
    for (const seed of SEEDS) {
      const q = build('E19.opportunity-cost', seed);
      const c = cost(q);
      const rd = (x: number) => Math.round(x * 100) / 100;
      expect(num(answerText(q))).toBeCloseTo(rd(c.a1 / c.a2), 6);
      expect(answerText(q)).toContain(`units of ${c.g2}`);
      eachSlip(
        q,
        num,
        (m) => {
          if (m.startsWith('Turned')) return rd(c.a2 / c.a1);
          if (m.startsWith('Used the row')) return rd(c.b1 / c.b2);
          if (m.startsWith('Compared the same')) return rd(c.a1 / c.b1);
          if (m.startsWith('Mixed')) return rd(c.a1 / c.b2);
          return null;
        },
        1e-6,
      );
    }
  });

  it('absolute-from-table: the lower total is the country named by that slip', () => {
    for (const seed of SEEDS) {
      const q = build('E19.absolute-from-table', seed);
      const c = cost(q);
      expect(c.a1).toBeLessThan(c.b1);
      expect(c.b2).toBeLessThan(c.a2);
      const lower = c.a1 + c.a2 < c.b1 + c.b2 ? c.a : c.b;
      const e = q.errors.find((x) => x.mistake.startsWith('Added the hours'));
      expect(optionText(q, e?.value ?? 'a')).toBe(`${lower} exports both goods`);
    }
  });

  it('comparative-from-table: one country better at both, both forms, and the leads never print alike', () => {
    const forms = new Set<boolean>();
    for (const seed of SEEDS) {
      const q = build('E19.comparative-from-table', seed);
      const c = cost(q);
      const hours = q.prompt.tables?.[0]?.head[0]?.startsWith('Labour hours') === true;
      forms.add(hours);
      const aBetter = hours ? c.a1 < c.b1 && c.a2 < c.b2 : c.a1 > c.b1 && c.a2 > c.b2;
      const bBetter = hours ? c.b1 < c.a1 && c.b2 < c.a2 : c.b1 > c.a1 && c.b2 > c.a2;
      expect(aBetter || bBetter).toBe(true);
      const oc1a = hours ? c.a1 / c.a2 : c.a2 / c.a1;
      const oc1b = hours ? c.b1 / c.b2 : c.b2 / c.b1;
      expect(oc1a).not.toBe(oc1b);
      const x = oc1a < oc1b ? c.a : c.b;
      const y = x === c.a ? c.b : c.a;
      const want = [`${x} exports ${c.g1} and ${y} exports ${c.g2}`, `${y} exports ${c.g2} and ${x} exports ${c.g1}`];
      expect(want).toContain(answerText(q));
      const leads = /: (\d+) ÷ (\d+) = ([\d.]+); .+?: (\d+) ÷ (\d+) = ([\d.]+)\./.exec(q.working.find((w) => w.title === 'How wide is the lead')?.text ?? '');
      expect(leads?.[3]).not.toBe(leads?.[6]);
    }
    expect(forms.size).toBe(2);
  });

  it('gain-in-hours: the rate lies strictly inside the range, and every slip is exact', () => {
    const rates = new Set<number>();
    for (const seed of SEEDS) {
      const q = build('E19.gain-in-hours', seed);
      const c = cost(q);
      const r = Number(/for (\d+(?:\.\d+)?) units? of [a-z]+\. How many/.exec(q.prompt.text)?.[1]);
      rates.add(r);
      expect(r * c.a2 > c.a1 && r * c.b2 < c.b1).toBe(true);
      const home = r * c.a2;
      expect(num(answerText(q))).toBe(home - c.a1);
      eachSlip(q, num, (m) => {
        if (m.startsWith('Counted the home')) return home;
        if (m.startsWith('Ignored the rate')) return c.a2 - c.a1;
        if (m.startsWith('Added the hours')) return home + c.a1;
        if (m.startsWith('Worked out the gain')) return c.b1 - r * c.b2;
        if (m.startsWith('Gave the hours')) return c.a1;
        return null;
      });
    }
    expect([...rates].sort()).toEqual([1, 1.5, 2]);
  });

  it('rate-both-gain: exactly one printed rate helps both, the boundaries print exactly, the flip is outside', () => {
    const ranks = new Set<number>();
    for (const seed of SEEDS) {
      const q = build('E19.rate-both-gain', seed);
      const c = cost(q);
      const low = c.a1 / c.a2;
      const high = c.b1 / c.b2;
      const rate = (s: string) => Number(/for (\d+\.\d+) units/.exec(s)?.[1]);
      expect(q.options.filter((o) => rate(o.text) * c.a2 > c.a1 && rate(o.text) * c.b2 < c.b1).map((o) => o.id)).toEqual([q.answer]);
      const r = rate(answerText(q));
      eachSlip(
        q,
        rate,
        (m) => {
          if (m.startsWith('Turned')) return Math.round((100 / r)) / 100;
          if (m.includes(`${c.a}’s own`)) return low;
          if (m.includes(`${c.b}’s own`)) return high;
          return null;
        },
        1e-9,
      );
      ranks.add([...q.options].sort((x, y) => rate(x.text) - rate(y.text)).findIndex((o) => o.id === q.answer));
    }
    // The answer does not always sit in the same place among the sorted rates.
    expect(ranks.size).toBeGreaterThanOrEqual(2);
  });

  it('factor-stocks: abundance by capital per unit of labour, against the larger stock', () => {
    const order = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('E19.factor-stocks', seed);
      const [r1 = [], r2 = []] = q.prompt.tables?.[0]?.rows ?? [];
      const [big, small] = num(r1[1]) > num(r2[1]) ? [r1, r2] : [r2, r1];
      order.add(big === r1 ? 'big first' : 'small first');
      expect(num(big[2])).toBeGreaterThan(num(small[2]));
      expect(num(big[1]) / num(big[2])).toBeLessThan(num(small[1]) / num(small[2]));
      const m = /\. (.+?) are capital-intensive and (.+?) are labour-intensive\./.exec(q.prompt.text);
      const cap = (m?.[1] ?? '').toLowerCase();
      const lab = m?.[2] ?? '';
      expect(answerText(q)).toBe(`${big[0]} exports ${lab} and ${small[0]} exports ${cap}`);
    }
    expect(order.size).toBe(2);
  });

  it('duty templates: answers and slips from the printed consignment', () => {
    const variants = new Set<string>();
    for (const seed of SEEDS) {
      const adv = build('E19.ad-valorem-duty', seed);
      const [p = NaN] = rupeesIn(adv.prompt.text);
      const n = num(adv.prompt.text.split(' imports ')[1]);
      const rate = num(/tariff is (\d+)%/.exec(adv.prompt.text)?.[1]);
      const duty = (n * p * rate) / 100;
      expect(num(answerText(adv))).toBe(duty);
      eachSlip(
        adv,
        num,
        (m) => {
          if (m.startsWith('Added the duty')) return n * p + duty;
          if (m.startsWith('Treated the rate')) return n * rate;
          if (m.startsWith('Treated the stated')) return Math.round((n * p * rate) / (100 + rate));
          if (m.startsWith('Worked out the duty on one')) return Math.round((p * rate) / 100);
          return null;
        },
        0.5,
      );

      const mix = build('E19.mixed-duty', seed);
      const [mp = NaN, mu = NaN] = rupeesIn(mix.prompt.text);
      const mn = num(mix.prompt.text.split(' imports ')[1]);
      const mr = num(/tariff is (\d+)%/.exec(mix.prompt.text)?.[1]);
      const av = (mn * mp * mr) / 100;
      const sp = mn * mu;
      const hi = mix.prompt.text.includes('whichever is higher');
      variants.add(hi ? 'higher' : 'lower');
      const pick = hi ? Math.max(av, sp) : Math.min(av, sp);
      const other = hi ? Math.min(av, sp) : Math.max(av, sp);
      expect(num(answerText(mix))).toBe(pick);
      eachSlip(mix, num, (m) => {
        if (m.startsWith('Added the two')) return av + sp;
        if (m.startsWith('Took the lower') || m.startsWith('Took the higher')) return other;
        if (m.startsWith('Took the average')) return (av + sp) / 2;
        if (m.startsWith('Added the value')) return mn * mp + pick;
        return null;
      });

      const com = build('E19.compound-duty', seed);
      const [cp = NaN, cu = NaN] = rupeesIn(com.prompt.text);
      const cn = num(com.prompt.text.split(' imports ')[1]);
      const cr = num(/tariff is (\d+)%/.exec(com.prompt.text)?.[1]);
      const cav = (cn * cp * cr) / 100;
      const csp = cn * cu;
      expect(num(answerText(com))).toBe(cav + csp);
      eachSlip(com, num, (m) => {
        if (m.startsWith('Took the higher')) return Math.max(cav, csp);
        if (m.startsWith('Took only the lower')) return Math.min(cav, csp);
        if (m.startsWith('Charged the percentage')) return csp + (cp * cr) / 100;
        if (m.startsWith('Added the value')) return cn * cp + cav + csp;
        return null;
      });

      const trq = build('E19.tariff-rate-quota', seed);
      const [tp = NaN] = rupeesIn(trq.prompt.text);
      const quota = num(/first ([\d,]+)/.exec(trq.prompt.text)?.[1]);
      const total = num(/brings in ([\d,]+)/.exec(trq.prompt.text)?.[1]);
      const high = num(/pay (\d+)%/.exec(trq.prompt.text)?.[1]);
      const free = trq.prompt.text.includes('free of duty');
      variants.add(free ? 'free' : 'low rate');
      const low = free ? 0 : num(/at (\d+)%/.exec(trq.prompt.text)?.[1]);
      const tduty = (quota * tp * low) / 100 + ((total - quota) * tp * high) / 100;
      expect(num(answerText(trq))).toBe(tduty);
      eachSlip(trq, num, (m) => {
        if (m.startsWith('Charged the higher rate on all')) return (total * tp * high) / 100;
        if (m.startsWith('Charged the lower rate')) return (total * tp * low) / 100;
        if (m.startsWith('Swapped')) return (quota * tp * high) / 100 + ((total - quota) * tp * low) / 100;
        if (m.startsWith('Charged the higher rate on the quota')) return (quota * tp * high) / 100;
        if (m.startsWith('Added the value')) return total * tp + tduty;
        return null;
      });
    }
    expect(variants).toEqual(new Set(['higher', 'lower', 'free', 'low rate']));
  });

  it('specific-duty-as-share: answer and slips, at every rise in price', () => {
    const rises = new Set<number>();
    for (const seed of SEEDS) {
      const q = build('E19.specific-duty-as-share', seed);
      const [d = NaN, p1 = NaN, p2 = NaN] = rupeesIn(q.prompt.text);
      rises.add(p2 / p1);
      const rd = (x: number) => Math.round(x * 100) / 100;
      expect(num(answerText(q))).toBe(rd((d / p2) * 100));
      eachSlip(
        q,
        num,
        (m) => {
          if (m.startsWith('Kept')) return rd((d / p1) * 100);
          if (m.startsWith('Divided')) return rd((d / (p2 + d)) * 100);
          if (m.startsWith('Gave the fall')) return rd((d / p1) * 100 - (d / p2) * 100);
          if (m.startsWith('Raised')) return rd(((d / p1) * 100 * p2) / p1);
          return null;
        },
        0.011,
      );
    }
    expect(rises).toEqual(new Set([1.25, 1.5, 2]));
  });

  it('tariff-on-a-schedule: all three asks, each slip from the table', () => {
    const asks = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('E19.tariff-on-a-schedule', seed);
      const [world = NaN, tariff = NaN] = rupeesIn(q.prompt.text);
      const rows = q.prompt.tables?.[0]?.rows.map((r) => r.map(num)) ?? [];
      const a = rows.find((r) => r[0] === world) as number[];
      const b = rows.find((r) => r[0] === world + tariff) as number[];
      const [, d0 = NaN, s0 = NaN] = a;
      const [p1 = NaN, d1 = NaN, s1 = NaN] = b;
      const m0 = d0 - s0;
      const m1 = d1 - s1;
      if (q.prompt.text.includes('tariff revenue')) {
        asks.add('revenue');
        expect(num(answerText(q))).toBe(tariff * m1);
        eachSlip(q, num, (m) => {
          if (m.startsWith('Charged the tariff on the imports')) return tariff * m0;
          if (m.startsWith('Charged the tariff on everything')) return tariff * d1;
          if (m.startsWith('Multiplied imports by the home')) return p1 * m1;
          if (m.startsWith('Multiplied imports by the world')) return world * m1;
          return null;
        });
      } else if (q.prompt.text.includes('imports fall')) {
        asks.add('imports');
        expect(num(answerText(q))).toBe(m0 - m1);
        eachSlip(q, num, (m) => {
          if (m.startsWith('Gave the imports after')) return m1;
          if (m.startsWith('Counted only the fall')) return d0 - d1;
          if (m.startsWith('Counted only the rise')) return s1 - s0;
          if (m.startsWith('Gave the imports of free')) return m0;
          return null;
        });
      } else {
        asks.add('output');
        expect(num(answerText(q))).toBe(s1 - s0);
        eachSlip(q, num, (m) => {
          if (m.startsWith('Gave the fall in imports')) return m0 - m1;
          if (m.startsWith('Gave the fall in demand')) return d0 - d1;
          if (m.startsWith('Gave the new home')) return s1;
          if (m.startsWith('Gave the imports after')) return m1;
          return null;
        });
      }
    }
    expect(asks.size).toBe(3);
  });

  it('quota-rent: rent and slips from the table; only the answer gives the margin to the holders', () => {
    for (const seed of SEEDS) {
      const q = build('E19.quota-rent', seed);
      const [world = NaN, home = NaN, quota = NaN] = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
      expect(home).toBeGreaterThan(world);
      const rent = (home - world) * quota;
      expect(num(answerText(q))).toBe(rent);
      expect(answerText(q)).toContain('to the licence holders, and nothing to the government');
      eachSlip(q, num, (m) => {
        if (m.startsWith('Treated the quota')) return rent;
        if (m.startsWith('Used the full')) return home * quota;
        if (m.startsWith('Used the world')) return world * quota;
        return null;
      });
    }
  });

  it('every item of every bank is served, and each answer is the bank’s own', () => {
    const served = (id: string) => {
      const texts = new Set<string>();
      for (let seed = 1; seed <= 1500; seed++) {
        const q = build(id, seed);
        texts.add(answerText(q));
        for (const o of q.options) texts.add(o.text);
        texts.add(q.prompt.text);
      }
      return [...texts].join('\n');
    };
    const fixed: [string, { prompt: string; correct: string }[]][] = [
      ['E19.comparative-reasoning', COMPARATIVE_CASES],
      ['E19.endowment-reasoning', ENDOWMENT_CASES],
      ['E19.new-trade-reasoning', NEW_TRADE_CASES],
      ['E19.tariff-reasoning', TARIFF_CASES],
      ['E19.ntm-reasoning', NTM_CASES],
      ['E19.export-reasoning', EXPORT_CASES],
    ];
    for (const [id, list] of fixed) {
      const all = served(id);
      for (const c of list) {
        expect(all, c.prompt).toContain(c.prompt);
        expect(all, c.correct).toContain(c.correct);
      }
    }
    const lists: [string, string[]][] = [
      ['E19.for-or-against-open-trade', TRADE_CLAIMS.map((x) => x.text)],
      ['E19.comparative-costs-or-modern', CLASSICAL_MODERN.map((x) => x.text)],
      ['E19.tariff-rises-or-falls', TARIFF_EFFECTS.map((x) => x.text)],
      ['E19.technical-or-non-technical', NTM_ITEMS.map((x) => x.text)],
      ['E19.trade-statements', TRADE_STATEMENTS.map((x) => x.text)],
      ['E19.new-trade-statements', NEW_TRADE_STATEMENTS.map((x) => x.text)],
      ['E19.theory-by-name', THEORY_TERMS.map((x) => x.term)],
      ['E19.tariff-form', TARIFF_TERMS.map((x) => x.term)],
      ['E19.export-measure', EXPORT_TERMS.map((x) => x.term)],
      ['E19.name-the-measure', NTM_KINDS.flatMap((x) => x.scenes)],
      ['E19.response-to-distortion', TRIGGER_RESPONSES.flatMap((x) => x.scenes)],
      ['E19.export-measure-scene', EXPORT_MEASURES.flatMap((x) => x.scenes)],
    ];
    for (const [id, texts] of lists) {
      const all = served(id);
      for (const t of texts) expect(all, `${id}: ${t}`).toContain(t);
    }
    for (const [id, list] of [['E19.tf-trade-theories', THEORY_TF], ['E19.tf-tariff-effects', TARIFF_TF]] as const) {
      const t = templates.find((x) => x.id === id);
      if (!t) throw new Error(id);
      probed.add(id);
      const all = new Set<string>();
      for (let seed = 1; seed <= 800; seed++) all.add((buildQuestion(t, seed).question as Question).prompt.text);
      const joined = [...all].join('\n');
      for (const s of list) expect(joined, s.text).toContain(s.text);
    }
  });

  it('the anti-dumping or countervailing heading is never asked as a non-tariff measure', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const q = build('E19.name-the-measure', seed);
      expect(q.options.map((o) => o.text).join(' ')).not.toMatch(/Anti-dumping|Countervailing/);
    }
  });

  it('the factor-endowment-prediction template is served both ways, and no template was missed', () => {
    const kinds = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('E19.factor-endowment-prediction', seed);
      kinds.add(q.prompt.text.includes('many workers') ? 'labour' : 'capital');
    }
    expect(kinds.size).toBe(2);
    const missing = templates.map((t) => t.id).filter((id) => !probed.has(id));
    expect(missing).toEqual([]);
  });
});
