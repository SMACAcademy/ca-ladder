import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E08';
import { eqPrice, eqQuantity, marketIn } from '@/generators/E/E08.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E08.market-meaning', 'easy', 'c1'],
  ['E08.market-classes', 'easy', 'c2'],
  ['E08.structure-feature', 'easy', 'c3'],
  ['E08.revenue-terms', 'easy', 'c4'],
  ['E08.ar-from-total-revenue', 'easy', 'c4'],
  ['E08.mr-from-total-revenue', 'easy', 'c4'],
  ['E08.mr-sign-from-elasticity', 'easy', 'c5'],
  ['E08.behavioural-principle', 'easy', 'c6'],
  ['E08.equilibrium-from-schedule', 'easy', 'c7'],
  ['E08.equilibrium-terms', 'easy', 'c7'],
  ['E08.single-shift', 'easy', 'c8'],
  ['E08.value-and-price', 'medium', 'c1'],
  ['E08.classify-example', 'medium', 'c2'],
  ['E08.structure-traits', 'medium', 'c3'],
  ['E08.mr-from-price-schedule', 'medium', 'c4'],
  ['E08.highest-revenue-output', 'medium', 'c4'],
  ['E08.mr-from-ar-elasticity', 'medium', 'c5'],
  ['E08.shutdown-decision', 'medium', 'c6'],
  ['E08.equilibrium-from-lines', 'medium', 'c7'],
  ['E08.surplus-or-shortage', 'medium', 'c7'],
  ['E08.shifts-same-direction', 'medium', 'c8'],
  ['E08.loss-on-earlier-units', 'complex', 'c4'],
  ['E08.elasticity-from-ar-mr', 'complex', 'c5'],
  ['E08.straight-line-position', 'complex', 'c5'],
  ['E08.profit-max-from-table', 'complex', 'c6'],
  ['E08.profit-max-from-lines', 'complex', 'c6'],
  ['E08.shutdown-price-from-table', 'complex', 'c6'],
  ['E08.better-of-two-losses', 'complex', 'c6'],
  ['E08.equilibrium-after-shift', 'complex', 'c8'],
  ['E08.both-curves-shift', 'complex', 'c8'],
  ['E08.shifts-combined', 'complex', 'c8'],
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
const money = (s: string) => {
  const m = /(−?)₹ ([\d,]+)/.exec(s);
  return m ? Number((m[2] ?? '').replace(/,/g, '')) * (m[1] === '−' ? -1 : 1) : NaN;
};
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const rows = (q: McqQuestion) => (q.prompt.tables?.[0]?.rows ?? []).map((r) => r.map(num));

describe('E08 markets, revenue and price determination generators', () => {
  it('E08 has 31 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(31);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E08');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 minimums: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E08 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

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

  it('never leaves a curve to a diagram', () => {
    each((t, q) => expect(q.prompt.text, t.id).not.toMatch(/diagram|figure shows|graph/i), 20);
  });

  it('AR and MR from revenue totals: seeds recomputed', () => {
    seedsOf('E08.ar-from-total-revenue', 60, (q) => {
      const [tr0, tr1] = rupees(q.prompt.text) as [number, number];
      const [q0, q1] = [...q.prompt.text.matchAll(/(\d+) units/g)].map((m) => Number(m[1])) as [number, number];
      expect(money(answerText(q))).toBe(tr1 / q1);
      expect(money(keyText(q))).toBe((tr1 - tr0) / (q1 - q0));
    });
    seedsOf('E08.mr-from-total-revenue', 60, (q) => {
      const [tr0, tr1] = rupees(q.prompt.text) as [number, number];
      const m = /from (\d+) to (\d+) units/.exec(q.prompt.text);
      expect(money(answerText(q))).toBe((tr1 - tr0) / (Number(m?.[2]) - Number(m?.[1])));
      expect(money(keyText(q))).toBe(tr1 / Number(m?.[2]));
    });
  });

  it('MR of a unit from a price schedule, with the price as the key slip', () => {
    seedsOf('E08.mr-from-price-schedule', 60, (q) => {
      const n = Number(/of unit (\d+)/.exec(q.prompt.text)?.[1]);
      const prices = rows(q).map((r) => r[1] as number);
      const p = prices[n - 1] as number;
      const before = prices[n - 2] as number;
      expect(money(answerText(q))).toBe(n * p - (n - 1) * before);
      expect(money(keyText(q))).toBe(p);
    });
  });

  it('highest revenue output, and the worked case Price = 100 − Q style schedule', () => {
    seedsOf('E08.highest-revenue-output', 60, (q) => {
      const tr = rows(q).map((r) => (r[0] as number) * (r[1] as number));
      const top = Math.max(...tr);
      expect(tr.filter((x) => x === top)).toHaveLength(1);
      expect(num(answerText(q))).toBe(rows(q)[tr.indexOf(top)]?.[0]);
      expect(num(keyText(q))).toBe(10);
    });
  });

  it('loss on earlier units: MR = new TR − old TR', () => {
    seedsOf('E08.loss-on-earlier-units', 60, (q) => {
      const [p0, p1] = rupees(q.prompt.text) as [number, number];
      const n = Number(/sells (\d+) units/.exec(q.prompt.text)?.[1]);
      expect(money(answerText(q))).toBe(p1 * (n + 1) - p0 * n);
      expect(money(keyText(q))).toBe(p1);
    });
  });

  it('MR = AR × (e − 1) ÷ e, positive and negative, with the sign kept', () => {
    let negatives = 0;
    seedsOf('E08.mr-from-ar-elasticity', 120, (q) => {
      const [ar] = rupees(q.prompt.text) as [number];
      const e = Number(/at this price is (\d+\.\d+)/.exec(q.prompt.text)?.[1]);
      const mr = (ar * (e - 1)) / e;
      expect(money(answerText(q))).toBeCloseTo(mr, 9);
      if (mr < 0) {
        negatives += 1;
        expect(answerText(q).startsWith('−')).toBe(true);
        expect(money(keyText(q))).toBeCloseTo(-mr, 9);
      }
    });
    expect(negatives).toBeGreaterThan(0);
  });

  it('elasticity from AR and MR', () => {
    seedsOf('E08.elasticity-from-ar-mr', 60, (q) => {
      const [ar, mr] = rupees(q.prompt.text) as [number, number];
      expect(num(answerText(q))).toBeCloseTo(ar / (ar - mr), 9);
    });
  });

  it('sign of MR and position on a straight line cover every branch', () => {
    const signs = new Set<string>();
    seedsOf('E08.mr-sign-from-elasticity', 120, (q) => {
      const e = Number(/demand is (\d+\.\d+)/.exec(q.prompt.text)?.[1]);
      signs.add(answerText(q));
      expect(answerText(q)).toContain(e > 1 ? 'positive' : e === 1 ? 'zero' : 'negative');
    });
    expect(signs.size).toBe(3);
    const lines = new Set<string>();
    seedsOf('E08.straight-line-position', 120, (q) => {
      const [a, b] = rupees(q.prompt.text) as [number, number];
      const sold = Number(/sells (\d+) units/.exec(q.prompt.text)?.[1]);
      const mr = a - 2 * b * sold;
      lines.add(answerText(q));
      expect(answerText(q)).toContain(mr > 0 ? 'MR is positive' : mr === 0 ? 'MR is zero' : 'MR is negative');
    });
    expect(lines.size).toBe(3);
  });

  it('shut-down decision covers four branches and reads the two minimum costs', () => {
    const seen = new Set<string>();
    seedsOf('E08.shutdown-decision', 120, (q) => {
      const [avc, atc, p] = rupees(q.prompt.text) as [number, number, number];
      expect(p).not.toBe(avc);
      seen.add(answerText(q));
      const text = answerText(q);
      if (p < avc) expect(text).toMatch(/^Shut down/);
      else if (p < atc) expect(text).toMatch(/at a loss$/);
      else if (p === atc) expect(text).toMatch(/at normal profit$/);
      else expect(text).toMatch(/at supernormal profit$/);
    });
    expect(seen.size).toBe(4);
  });

  it('profit table: the answer has the highest profit, one lot up or down is worse, and the key is the revenue peak', () => {
    seedsOf('E08.profit-max-from-table', 80, (q) => {
      const r = rows(q);
      const profit = r.map((x) => (x[1] as number) - (x[2] as number));
      const top = Math.max(...profit);
      expect(profit.filter((x) => x === top)).toHaveLength(1);
      expect(num(answerText(q))).toBe(r[profit.indexOf(top)]?.[0]);
      const tr = r.map((x) => x[1] as number);
      expect(num(keyText(q))).toBe(r[tr.indexOf(Math.max(...tr))]?.[0]);
    });
  });

  it('profit from lines: MR = MC at the answer and AR = MC at the key', () => {
    seedsOf('E08.profit-max-from-lines', 60, (q) => {
      const m = /AR = (\d+) − (\d+)Q and marginal cost MC = (\d+) \+ (\d+)Q/.exec(q.prompt.text);
      const [a, b, c, d] = (m?.slice(1) ?? []).map(Number) as [number, number, number, number];
      expect(num(answerText(q))).toBe((a - c) / (2 * b + d));
      expect(Math.abs(num(keyText(q)) - (a - c) / (b + d))).toBeLessThanOrEqual(0.5);
    });
  });

  it('shut-down price is the lowest AVC and the key is minimum ATC', () => {
    seedsOf('E08.shutdown-price-from-table', 80, (q) => {
      const fixed = rupees(q.prompt.text)[0] as number;
      const r = rows(q);
      const avc = r.map((x) => (x[1] as number) / (x[0] as number));
      const atc = r.map((x) => ((x[1] as number) + fixed) / (x[0] as number));
      expect(money(answerText(q))).toBe(Math.min(...avc));
      expect(money(keyText(q))).toBe(Math.round(Math.min(...atc)));
    });
  });

  it('better of two losses takes the smaller loss, on both branches', () => {
    let stops = 0;
    let goes = 0;
    seedsOf('E08.better-of-two-losses', 120, (q) => {
      const [avc, fixed, p] = rupees(q.prompt.text) as [number, number, number];
      const units = num(/best output is ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const producing = fixed - (p - avc) * units;
      expect(money(answerText(q))).toBe(Math.min(producing, fixed));
      if (p < avc) {
        stops += 1;
        expect(money(keyText(q))).toBe(producing);
      } else {
        goes += 1;
        expect(money(keyText(q))).toBe(fixed);
      }
    });
    expect(stops).toBeGreaterThan(0);
    expect(goes).toBeGreaterThan(0);
  });

  it('equilibrium from a schedule and from lines', () => {
    seedsOf('E08.equilibrium-from-schedule', 60, (q) => {
      const equal = rows(q).filter((x) => x[1] === x[2]);
      expect(equal).toHaveLength(1);
      expect(money(answerText(q))).toBe(equal[0]?.[0]);
      const key = rows(q).find((x) => x[0] === money(keyText(q)));
      expect(key?.[2]).toBeGreaterThan(key?.[1] as number);
    });
    seedsOf('E08.equilibrium-from-lines', 60, (q) => {
      const m = marketIn(q.prompt.text);
      if (!m) throw new Error('no market');
      expect(money(answerText(q))).toBe(eqPrice(m));
      expect(Math.abs(money(keyText(q)) - (m.a + m.c) / (m.b + m.d))).toBeLessThanOrEqual(0.5);
    });
  });

  it('surplus or shortage: gap and pressure are read from the two lines', () => {
    const kinds = new Set<string>();
    seedsOf('E08.surplus-or-shortage', 100, (q) => {
      const m = marketIn(q.prompt.text);
      const [at] = rupees(q.prompt.text) as [number];
      if (!m) throw new Error('no market');
      const gap = m.c + m.d * at - (m.a - m.b * at);
      const text = answerText(q);
      kinds.add(text.split(' ')[0] as string);
      expect(text).toBe(`${gap > 0 ? 'Surplus' : 'Shortage'} of ${Math.abs(gap).toLocaleString('en-IN')} kg; price tends to ${gap > 0 ? 'fall' : 'rise'}`);
    });
    expect(kinds.size).toBe(2);
  });

  it('after one shift, the new price clears the market, and every shift kind appears', () => {
    const kinds = new Set<string>();
    seedsOf('E08.equilibrium-after-shift', 120, (q) => {
      const m = marketIn(q.prompt.text);
      const hit = /Now (demand|supply) (rises|falls) by (\d+) kg/.exec(q.prompt.text);
      if (!m || !hit) throw new Error('no market');
      kinds.add(`${hit[1]} ${hit[2]}`);
      const k = Number(hit[3]) * (hit[2] === 'rises' ? 1 : -1);
      const next = hit[1] === 'demand' ? { ...m, a: m.a + k } : { ...m, c: m.c + k };
      const p = money(answerText(q));
      expect(next.a - next.b * p).toBeCloseTo(next.c + next.d * p, 9);
      // The price moves the right way for the curve that moved.
      const up = (hit[1] === 'demand') === (hit[2] === 'rises');
      expect(Math.sign(p - eqPrice(m))).toBe(up ? 1 : -1);
    });
    expect(kinds.size).toBe(4);
  });

  it('after two shifts, both lines agree at the printed price and quantity', () => {
    seedsOf('E08.both-curves-shift', 80, (q) => {
      const m = marketIn(q.prompt.text);
      if (!m) throw new Error('no market');
      let { a, c } = m;
      for (const h of q.prompt.text.matchAll(/(demand|supply) (rises|falls) by (\d+) kg/g)) {
        const k = Number(h[3]) * (h[2] === 'rises' ? 1 : -1);
        if (h[1] === 'demand') a += k;
        else c += k;
      }
      const next = { ...m, a, c };
      expect(answerText(q)).toContain(`₹ ${eqPrice(next).toLocaleString('en-IN')} per kg`);
      expect(answerText(q)).toContain(`quantity ${eqQuantity(next).toLocaleString('en-IN')} kg`);
    });
  });

  it('shift questions never leave a wrong option with the right conclusion', () => {
    seedsOf('E08.shifts-same-direction', 60, (q) => {
      for (const o of q.options) if (o.id !== q.answer) expect(o.text).not.toBe(answerText(q));
    });
  });
});
