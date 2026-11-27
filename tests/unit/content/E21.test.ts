import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E21';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E21.exchange-terms', 'easy', 'c1'],
  ['E21.invert-quote', 'easy', 'c1'],
  ['E21.regime-terms', 'easy', 'c2'],
  ['E21.real-terms', 'easy', 'c3'],
  ['E21.forex-terms', 'easy', 'c4'],
  ['E21.demand-or-supply', 'easy', 'c5'],
  ['E21.quote-direction', 'easy', 'c6'],
  ['E21.devaluation-terms', 'easy', 'c7'],
  ['E21.effects-basic', 'easy', 'c8'],
  ['E21.cross-rate', 'medium', 'c1'],
  ['E21.regime-merits', 'medium', 'c2'],
  ['E21.real-rate-one-good', 'medium', 'c3'],
  ['E21.real-rate-indices', 'medium', 'c3'],
  ['E21.forward-premium', 'medium', 'c4'],
  ['E21.equilibrium-from-schedule', 'medium', 'c5'],
  ['E21.event-and-rupee', 'medium', 'c6'],
  ['E21.percent-change', 'medium', 'c6'],
  ['E21.policy-or-market', 'medium', 'c7'],
  ['E21.rupee-bill', 'medium', 'c8'],
  ['E21.intervention-case', 'complex', 'c2'],
  ['E21.real-rate-change', 'complex', 'c3'],
  ['E21.reer-from-neer', 'complex', 'c3'],
  ['E21.arbitrage-profit', 'complex', 'c4'],
  ['E21.equilibrium-after-shift', 'complex', 'c5'],
  ['E21.fell-most', 'complex', 'c6'],
  ['E21.par-value-change', 'complex', 'c7'],
  ['E21.foreign-debt-burden', 'complex', 'c8'],
  ['E21.effects-case', 'complex', 'c8'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const seedsOf = (id: string, seeds: number, fn: (q: McqQuestion, seed: number) => void) => {
  for (let seed = 1; seed <= seeds; seed++) fn(build(id, seed), seed);
};
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 100) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const texts = (q: McqQuestion) => q.options.map((o) => o.text);
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const nums = (s: string) => [...s.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, '')));
const pct = (x: number) => `${x.toFixed(2)}%`;

describe('E21 exchange rates generators', () => {
  it('E21 has 28 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(28);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E21');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 minimums: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E21 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    });
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q) => {
      expect(mark(q, { kind: 'mcq', option: q.answer }), t.id).toMatchObject({ correct: true, score: 1 });
      const key = q.errors.find((e) => e.key === true);
      if (!key) throw new Error(t.id);
      const wrong = mark(q, { kind: 'mcq', option: key.value });
      expect(wrong.correct, t.id).toBe(false);
      expect(wrong.feedback?.mistake, t.id).toBe(key.mistake);
    }, 20);
  });

  it('never leaves a curve to a diagram, and marks every printed rate as given data', () => {
    each((t, q) => {
      expect(q.prompt.text, t.id).not.toMatch(/diagram|figure shows|graph/i);
      if (/₹ \d|\$ \d|per dollar|yen|zed per/.test(q.prompt.text) || q.prompt.tables) expect(q.conventions.join(' '), t.id).toContain('given data');
    }, 20);
  });

  it('never prints a rate as a claim about today', () => {
    each((t, q) => expect(q.prompt.text, t.id).not.toMatch(/\b(today|now stands|currently|at present)\b/i), 20);
  });

  it('invert-quote: the answer is the reciprocal with base and counter swapped, both ways', () => {
    const forms = new Set<string>();
    seedsOf('E21.invert-quote', 80, (q) => {
      const direct = /quotes ₹/.test(q.prompt.text);
      forms.add(String(direct));
      const given = /(₹|\$|€|£) ([\d.]+) per (₹|\$|€|£) 1/.exec(q.prompt.text);
      const got = /(₹|\$|€|£) ([\d.]+) per (₹|\$|€|£) 1/.exec(answerText(q));
      expect(Number(given?.[2]) * Number(got?.[2])).toBeCloseTo(1, 9);
      expect(got?.[1]).toBe(given?.[3]);
      expect(got?.[3]).toBe(given?.[1]);
      expect(keyText(q)).toContain(`${given?.[2]} per ${given?.[1]} 1`);
    });
    expect(forms.size).toBe(2);
  });

  it('cross-rate: seeds recomputed and the key is the inverse', () => {
    seedsOf('E21.cross-rate', 80, (q) => {
      const a = /= ₹ ([\d.]+) and/.exec(q.prompt.text);
      const b = /and . 1 = ₹ ([\d.]+)\./.exec(q.prompt.text);
      const [low, high] = [Number(a?.[1]), Number(b?.[1])];
      const lowSymbol = q.prompt.text.slice('In Mumbai, '.length, 'In Mumbai, '.length + 1);
      const reverse = q.prompt.text.includes(`does ${lowSymbol} 1 buy`);
      const want = reverse ? low / high : high / low;
      expect(num(answerText(q))).toBeCloseTo(Number(want.toFixed(2)), 9);
      expect(num(keyText(q))).toBeCloseTo(Number((1 / want).toFixed(2)), 9);
    });
  });

  it('quote-direction covers both forms and both directions', () => {
    const seen = new Set<string>();
    seedsOf('E21.quote-direction', 200, (q) => {
      const [x, y] = nums(q.prompt.text) as [number, number];
      const direct = q.prompt.text.includes('₹');
      const rupeeFalls = direct ? y > x : y < x;
      seen.add(`${direct}-${rupeeFalls}`);
      expect(answerText(q)).toBe(rupeeFalls ? 'The rupee has depreciated and the dollar has appreciated' : 'The rupee has appreciated and the dollar has depreciated');
    });
    expect(seen.size).toBe(4);
  });

  it('percent-change: each currency is measured on its own price, and the key is the other one', () => {
    const asks = new Set<string>();
    seedsOf('E21.percent-change', 200, (q) => {
      const [r0, r1] = nums(q.prompt.text) as [number, number];
      const who = /has the (rupee|dollar) (\w+)/.exec(q.prompt.text);
      asks.add(`${who?.[1]} ${who?.[2]}`);
      const dollar = (Math.abs(r1 - r0) / r0) * 100;
      const rupee = (Math.abs(r1 - r0) / r1) * 100;
      expect(answerText(q)).toBe(pct(who?.[1] === 'rupee' ? rupee : dollar));
      expect(keyText(q)).toBe(pct(who?.[1] === 'rupee' ? dollar : rupee));
      const rupeeFell = r1 > r0;
      expect(who?.[2]).toBe((who?.[1] === 'rupee') === rupeeFell ? 'depreciated' : 'appreciated');
    });
    expect(asks.size).toBe(4);
  });

  it('fell-most: the largest percentage wins over the largest gap', () => {
    seedsOf('E21.fell-most', 100, (q) => {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const moves = rows.map((r) => ({ name: r[0], gap: Number(r[2]) - Number(r[1]), share: (Number(r[2]) - Number(r[1])) / Number(r[1]) }));
      const byShare = [...moves].sort((a, b) => b.share - a.share);
      const byGap = [...moves].sort((a, b) => b.gap - a.gap);
      expect(answerText(q)).toBe(byShare[0]?.name);
      expect(keyText(q)).toBe(byGap[0]?.name);
      expect(byShare[0]?.name).not.toBe(byGap[0]?.name);
      expect(moves.filter((m) => m.gap < 0)).toHaveLength(1);
    });
  });

  it('real-rate-one-good: both prices in one currency, and the key is upside down', () => {
    seedsOf('E21.real-rate-one-good', 80, (q) => {
      const p = num(/costs ₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
      const f = num(/and \$ (\d+) in the/.exec(q.prompt.text)?.[1]);
      const r = num(/\$ 1 = ₹ (\d+)/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q))).toBeCloseTo(p / r / f, 9);
      expect(keyText(q)).toBe(((f * r) / p).toFixed(2));
    });
  });

  it('real-rate-indices: nominal × domestic ÷ foreign, with the rate in foreign currency per rupee', () => {
    seedsOf('E21.real-rate-indices', 80, (q) => {
      const [ner, pd, pf] = nums(q.prompt.text) as [number, number, number];
      expect(answerText(q)).toBe(((ner * pd) / pf).toFixed(3));
      expect(keyText(q)).toBe(((ner * pf) / pd).toFixed(3));
      expect(q.conventions.join(' ')).toContain('units of foreign currency per one unit of domestic currency');
    });
  });

  it('real-rate-change: factors compounded, with the additive slip as key', () => {
    seedsOf('E21.real-rate-change', 80, (q) => {
      const [h, a] = nums(q.prompt.text) as [number, number];
      const n = num(/rises by (\d+)%\. By what/.exec(q.prompt.text)?.[1]) || 0;
      expect(num(answerText(q))).toBeCloseTo(((1 + n / 100) * (1 + h / 100)) / (1 + a / 100) * 100 - 100, 1);
      expect(answerText(q)).toBe(pct(((1 + n / 100) * (1 + h / 100)) / (1 + a / 100) * 100 - 100));
      expect(keyText(q)).toBe(pct(h - a + n));
    });
  });

  it('reer-from-neer: weighted average, then the deflator', () => {
    seedsOf('E21.reer-from-neer', 80, (q) => {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const neer = rows.reduce((s, r) => s + (Number(r[1]) * Number(r[2])) / 100, 0);
      const d = num(/stands at (\d+)/.exec(q.prompt.text)?.[1]);
      expect(answerText(q)).toBe(((neer * 100) / d).toFixed(2));
      expect(keyText(q)).toBe(neer.toFixed(2));
    });
  });

  it('forward-premium: above spot is a premium, below spot a discount', () => {
    const kinds = new Set<string>();
    seedsOf('E21.forward-premium', 80, (q) => {
      const [s, f] = nums(q.prompt.text) as [number, number];
      const word = f > s ? 'premium' : 'discount';
      kinds.add(word);
      expect(answerText(q).startsWith(`A forward ${word} of`)).toBe(true);
      expect(num(answerText(q))).toBeCloseTo(Math.abs(f - s), 9);
      expect(keyText(q).startsWith(`A forward ${word} of`)).toBe(false);
    });
    expect(kinds.size).toBe(2);
  });

  it('arbitrage-profit: bought at the lower rate and sold at the higher', () => {
    seedsOf('E21.arbitrage-profit', 80, (q) => {
      const m = /has ₹ ([\d,]+) to deal/.exec(q.prompt.text);
      const r = [...q.prompt.text.matchAll(/₹ ([\d.]+) in/g)].map((x) => Number(x[1]));
      const money = num(m?.[1]);
      const [low, high] = [Math.min(...r), Math.max(...r)];
      expect(num(answerText(q))).toBeCloseTo((money / low) * (high - low), 6);
    });
  });

  it('equilibrium-from-schedule: the answer clears the market and is not the middle row', () => {
    seedsOf('E21.equilibrium-from-schedule', 80, (q) => {
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.map((c) => num(c)));
      const hit = rows.filter((r) => r[1] === r[2]);
      expect(hit).toHaveLength(1);
      expect(num(answerText(q))).toBe(hit[0]?.[0]);
      for (let i = 1; i < rows.length; i++) {
        expect(rows[i]?.[1]).toBeLessThan(rows[i - 1]?.[1] as number);
        expect(rows[i]?.[2]).toBeGreaterThan(rows[i - 1]?.[2] as number);
      }
    });
  });

  it('equilibrium-after-shift: all four shifts, both lines agree, and the rupee moves against the rate', () => {
    const kinds = new Set<string>();
    seedsOf('E21.equilibrium-after-shift', 200, (q) => {
      const t = q.prompt.text;
      const m = /D = ([\d,]+) − (\d+)R and S = ([\d,]+) \+ (\d+)R/.exec(t);
      const k = /(demanded|supplied) (rise|fall) by (\d+) million/.exec(t);
      if (!m || !k) throw new Error(t);
      kinds.add(`${k[1]} ${k[2]}`);
      const [a, b, c, d] = [num(m[1]), num(m[2]), num(m[3]), num(m[4])];
      const by = Number(k[3]) * (k[2] === 'rise' ? 1 : -1);
      const r0 = (a - c) / (b + d);
      const r1 = k[1] === 'demanded' ? (a + by - c) / (b + d) : (a - c - by) / (b + d);
      expect(Number.isInteger(r0)).toBe(true);
      expect(answerText(q)).toBe(`₹ ${r1} per dollar; the rupee ${r1 > r0 ? 'depreciates' : 'appreciates'}`);
      expect(keyText(q)).toBe(`₹ ${r1} per dollar; the rupee ${r1 > r0 ? 'appreciates' : 'depreciates'}`);
    });
    expect(kinds.size).toBe(4);
  });

  it('par-value-change: official word, right direction, measured on the home currency', () => {
    const words = new Set<string>();
    seedsOf('E21.par-value-change', 100, (q) => {
      const [from, to] = nums(q.prompt.text) as [number, number];
      const word = to > from ? 'Devaluation' : 'Revaluation';
      words.add(word);
      expect(answerText(q)).toBe(`${word} of ${pct((Math.abs(to - from) / to) * 100)}`);
      expect(keyText(q)).toBe(`${word} of ${pct((Math.abs(to - from) / from) * 100)}`);
    });
    expect(words.size).toBe(2);
  });

  it('rupee-bill: all three cases, at the settlement rate, with the old rate as key', () => {
    const kinds = new Set<string>();
    seedsOf('E21.rupee-bill', 200, (q) => {
      const t = q.prompt.text;
      const rates = [...t.matchAll(/₹ (\d+)(?= to| per dollar)/g)].map((m) => Number(m[1]));
      const [r0, r1] = rates as [number, number];
      if (t.includes('rupee price of')) {
        kinds.add('buyer');
        const price = num(/rupee price of ₹ ([\d,]+)/.exec(t)?.[1]);
        expect(answerText(q)).toBe(`$ ${(price / r1).toFixed(2)}`);
        expect(keyText(q)).toBe(`$ ${(price / r0).toFixed(2)}`);
      } else {
        kinds.add(t.includes('imports') ? 'importer' : 'exporter');
        const usd = num(/\$ ([\d,]+)/.exec(t)?.[1]);
        expect(num(answerText(q))).toBe(usd * r1);
        expect(num(keyText(q))).toBe(usd * r0);
      }
    });
    expect(kinds.size).toBe(3);
  });

  it('foreign-debt-burden: principal and interest both cost more, and the key leaves interest out', () => {
    seedsOf('E21.foreign-debt-burden', 80, (q) => {
      const t = q.prompt.text;
      const x = num(/borrowed \$ ([\d,]+)/.exec(t)?.[1]);
      const i = num(/at (\d+)% a year/.exec(t)?.[1]);
      const [r0, r1] = [...t.matchAll(/₹ (\d+) per dollar/g)].map((m) => Number(m[1])) as [number, number];
      expect(num(answerText(q))).toBe((x * (100 + i) * (r1 - r0)) / 100);
      expect(num(keyText(q))).toBe(x * (r1 - r0));
    });
  });

  it('every bank item reaches a learner over the seeds', () => {
    const banks = ['E21.exchange-terms', 'E21.regime-terms', 'E21.real-terms', 'E21.forex-terms', 'E21.effects-case'];
    for (const id of banks) {
      const answers = new Set<string>();
      seedsOf(id, 200, (q) => answers.add(answerText(q)));
      expect(answers.size, id).toBeGreaterThanOrEqual(5);
    }
  });
});
