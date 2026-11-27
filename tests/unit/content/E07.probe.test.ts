/**
 * Examiner probe for E07. Every answer is recomputed from the printed question alone (prompt text,
 * tables) with plain arithmetic written here, for seeds 1000 to 1300 of every numeric template. Each
 * numeric wrong option is recomputed from its named mistake. Each test records the branch a seed took
 * and fails if a branch never appears. The theory templates are checked for every pool entry: every
 * scene and statement is reached, and no barred category is offered with a scene.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E07';
import { COST_SCENES } from '@/generators/E/E07.concepts';
import { CURVES } from '@/generators/E/E07.short';
import { LONG_RUN_STATEMENTS, SCALE_STATEMENTS, TF_SCALE, SCALE_GRID, INTERNAL_KINDS } from '@/generators/E/E07.long';
import { SHORT_LONG_TF, BEHAVIOURS } from '@/generators/E/E07.concepts';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === `E07.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const n = (s: string | undefined) => Number(/\d[\d,]*(?:\.\d+)?/.exec(s ?? '')?.[0]?.replace(/,/g, '') ?? NaN);
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => n(m[1]));
const text = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answer = (q: McqQuestion) => text(q, q.answer);
const rows = (q: McqQuestion) => q.prompt.tables?.[0]?.rows ?? [];
const column = (q: McqQuestion, c: number) => rows(q).map((r) => n(r[c]));
const outputsIn = (s: string) => [...s.matchAll(/output of ([\d,]+) units/g)].map((m) => n(m[1]));
const round = (x: number) => Math.round(x);

/** Each wrong option equals the value of its named mistake; the answer equals `want`. */
function figures(q: McqQuestion, want: number, slips: Record<string, number>) {
  expect(n(answer(q)), `${q.id} answer`).toBe(round(want));
  for (const e of q.errors ?? []) {
    const value = slips[e.mistake];
    expect(value, `${q.id}: unknown mistake ${e.mistake}`).toBeDefined();
    expect(n(text(q, e.value as string)), `${q.id}: ${e.mistake}`).toBe(round(value as number));
  }
  expect((q.errors ?? []).some((e) => e.key === true)).toBe(true);
  expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
}

describe('E07 probe: figures', () => {
  it('atc-from-schedule', () => {
    for (const s of SEEDS) {
      const q = build('atc-from-schedule', s);
      const o = outputsIn(q.prompt.text)[0] as number;
      const r = rows(q).find((x) => n(x[0]) === o) ?? [];
      const f = n(r[1]);
      const v = n(r[2]);
      figures(q, (f + v) / o, {
        'Left out the fixed cost.': v / o,
        'Left out the variable cost.': f / o,
        'Divided by the next output.': (f + v) / (o + 1),
        'Added average variable cost to total fixed cost.': f + v / o,
      });
    }
  });

  it('afc-at-new-output', () => {
    for (const s of SEEDS) {
      const q = build('afc-at-new-output', s);
      const [a = 0] = rupees(q.prompt.text);
      const [q1 = 0, q2 = 0] = outputsIn(q.prompt.text);
      figures(q, (a * q1) / q2, {
        'Thought average fixed cost stays the same.': a,
        'Moved the average in the same direction as output.': (a * q2) / q1,
        'Divided by the two outputs added together.': (a * q1) / (q1 + q2),
        'Changed the average by the change in units.': a + q1 - q2,
      });
    }
  });

  it('avc-from-total-cost and marginal-cost-from-total', () => {
    for (const s of SEEDS) {
      const q = build('avc-from-total-cost', s);
      const tc = column(q, 1);
      const o = outputsIn(q.prompt.text)[0] as number;
      const f = tc[0] as number;
      const t = tc[o] as number;
      figures(q, (t - f) / o, {
        'Divided the whole of total cost by output.': t / o,
        'Divided the fixed cost by output.': f / o,
        'Took the last step in total cost.': t - (tc[o - 1] as number),
        'Forgot to divide by output.': t - f,
      });

      const m = build('marginal-cost-from-total', s);
      const mt = column(m, 1);
      const u = n(/unit (\d+)\?/.exec(m.prompt.text)?.[1]);
      figures(m, (mt[u] as number) - (mt[u - 1] as number), {
        'Worked out average total cost.': (mt[u] as number) / u,
        'Took the step to the next unit.': (mt[u + 1] as number) - (mt[u] as number),
        'Subtracted the cost at zero output.': (mt[u] as number) - (mt[0] as number),
        'Read off total cost.': mt[u] as number,
        'Took the step to the unit before.': (mt[u - 1] as number) - (mt[u - 2] as number),
        'Worked out average variable cost.': ((mt[u] as number) - (mt[0] as number)) / u,
      });
    }
  });

  it('total-cost-from-averages', () => {
    for (const s of SEEDS) {
      const q = build('total-cost-from-averages', s);
      const [afc = 0, avc = 0] = rupees(q.prompt.text);
      const [q1 = 0, q2 = 0] = outputsIn(q.prompt.text);
      figures(q, afc * q1 + avc * q2, {
        'Used the same average fixed cost at the larger output.': (afc + avc) * q2,
        'Left out the fixed cost.': avc * q2,
        'Worked at the smaller output.': (afc + avc) * q1,
        'Left out the variable cost.': afc * q1,
      });
    }
  });

  it('marginal-cost-over-a-range and marginal-cost-from-averages', () => {
    for (const s of SEEDS) {
      const q = build('marginal-cost-over-a-range', s);
      const [t1 = 0, t2 = 0] = rupees(q.prompt.text);
      const [q1 = 0, q2 = 0] = outputsIn(q.prompt.text);
      figures(q, (t2 - t1) / (q2 - q1), {
        'Did not divide by the change in output.': t2 - t1,
        'Worked out average total cost.': t2 / q2,
        'Divided by the whole output.': (t2 - t1) / q2,
        'Worked out average total cost at the first output.': t1 / q1,
      });

      const m = build('marginal-cost-from-averages', s);
      const [a = 0, b = 0] = rupees(m.prompt.text);
      const [x = 0, y = 0] = outputsIn(m.prompt.text);
      expect(y).toBe(x + 1);
      figures(m, b * y - a * x, {
        'Subtracted the two averages.': b - a,
        'Took average total cost as marginal cost.': b,
        'Took total cost as marginal cost.': b * y,
        'Took the mean of the two averages.': (a + b) / 2,
      });
    }
  });

  it('economic-profit', () => {
    for (const s of SEEDS) {
      const q = build('economic-profit', s);
      const [rev = 0, w = 0, m = 0, r = 0, sal = 0, cap = 0] = column(q, 1);
      const rate = n(/(\d+)% a year/.exec(q.prompt.text)?.[1]);
      const int = (cap * rate) / 100;
      const acc = rev - w - m - r;
      figures(q, acc - sal - int, {
        'Stopped at the accounting profit.': acc,
        'Left out the interest forgone on the owner’s capital.': acc - sal,
        'Left out the salary the owner gave up.': acc - int,
        'Charged the interest rate on sales revenue instead of on the capital.': acc - sal - (rev * rate) / 100,
        'Deducted normal profit on top of the implicit costs.': acc - 2 * (sal + int),
      });
    }
  });

  it('opportunity-cost-choice', () => {
    for (const s of SEEDS) {
      const q = build('opportunity-cost-choice', s);
      const chosen = /chooses (.+?)\. What/.exec(q.prompt.text)?.[1] ?? '';
      const all = rows(q).map((r) => ({ use: (r[0] ?? '').toLowerCase(), v: n(r[1]) }));
      const mine = all.find((x) => x.use === chosen)?.v as number;
      const rest = all.filter((x) => x.use !== chosen).map((x) => x.v);
      expect(rest).toHaveLength(3);
      const vs = all.map((x) => x.v);
      figures(q, Math.max(...rest), {
        'Added up all the alternatives given up.': rest.reduce((a, b) => a + b, 0),
        'Took the worst alternative.': Math.min(...rest),
        'Took the earnings of the use chosen.': mine,
        'Took the gap between the highest and the lowest earnings.': Math.max(...vs) - Math.min(...vs),
      });
    }
  });
});

describe('E07 probe: branches', () => {
  it('profit-verdict: zero, gain and loss, with every option its slip', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('profit-verdict', s);
      const [rev = 0, w = 0, m = 0, r = 0, sal = 0, cap = 0] = column(q, 1);
      const rate = n(/(\d+)% a year/.exec(q.prompt.text)?.[1]);
      const acc = rev - w - m - r;
      const imp = sal + (cap * rate) / 100;
      const econ = acc - imp;
      const way = econ === 0 ? 'zero' : econ > 0 ? 'gain' : 'loss';
      seen.add(way);
      expect(answer(q).startsWith(way === 'zero' ? 'Zero' : way === 'gain' ? 'Positive' : 'An economic loss')).toBe(true);
      if (way !== 'zero') expect(n(answer(q))).toBe(Math.abs(econ));
      expect(acc).toBeGreaterThan(0);
      const key = (q.errors ?? []).find((e) => e.key);
      expect(n(text(q, key?.value as string))).toBe(acc);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
    }
    expect(seen.size).toBe(3);
  });

  it('sunk-cost-in-a-decision: gain and loss, sunk cost never counted', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('sunk-cost-in-a-decision', s);
      const [sunk = 0, more = 0, income = 0] = rupees(q.prompt.text);
      const net = income - more;
      seen.add(net > 0 ? 'gain' : 'loss');
      expect(income).toBeGreaterThan(0);
      expect(answer(q)).toBe(`A ${net > 0 ? 'gain' : 'loss'} of ₹ ${Math.abs(net).toLocaleString('en-IN')}`);
      const byMistake = Object.fromEntries((q.errors ?? []).map((e) => [e.mistake, text(q, e.value as string)]));
      expect(byMistake['Counted the sunk cost in the decision.']).toBe(`A loss of ₹ ${(sunk - net).toLocaleString('en-IN')}`);
      expect(byMistake['Left out the further cost.']).toBe(`A gain of ₹ ${income.toLocaleString('en-IN')}`);
      expect(byMistake['Added up the costs and left out the receipts.']).toBe(`A loss of ₹ ${(sunk + more).toLocaleString('en-IN')}`);
    }
    expect(seen.size).toBe(2);
  });

  it('diminishing-returns-from-costs: first rise of marginal cost, and each slip', () => {
    const lows = new Set<number>();
    for (const s of SEEDS) {
      const q = build('diminishing-returns-from-costs', s);
      const tc = column(q, 1);
      const mc = tc.slice(1).map((v, i) => v - (tc[i] as number));
      const k = mc.findIndex((m, i) => i > 0 && m > (mc[i - 1] as number));
      lows.add(k);
      for (let i = 1; i < k; i++) expect(mc[i]).toBeLessThan(mc[i - 1] as number);
      for (let i = k + 1; i < mc.length; i++) expect(mc[i]).toBeGreaterThan(mc[i - 1] as number);
      expect(n(answer(q))).toBe(k);
      const atc = tc.slice(1).map((v, i) => v / (i + 1));
      const j = atc.indexOf(Math.min(...atc)) + 1;
      const key = (q.errors ?? []).find((e) => e.key);
      expect(n(text(q, key?.value as string))).toBe(j);
    }
    expect(lows).toEqual(new Set([3, 4]));
  });

  it('rise-in-fixed-cost: marginal cost is untouched, and each slip', () => {
    for (const s of SEEDS) {
      const q = build('rise-in-fixed-cost', s);
      const tc = column(q, 1);
      const [rise = 0] = rupees(q.prompt.text);
      const u = n(/marginal cost of unit (\d+)/.exec(q.prompt.text)?.[1]);
      const m = (tc[u] as number) - (tc[u - 1] as number);
      const a = (tc[u] as number) / u;
      const pair = (x: number, y: number) => `Marginal cost ₹ ${x.toLocaleString('en-IN')}; average total cost ₹ ${y.toLocaleString('en-IN')}`;
      expect(answer(q)).toBe(pair(m, a + rise / u));
      const texts = q.options.map((o) => o.text);
      expect(texts).toContain(pair(m + rise / u, a + rise / u));
      expect(texts).toContain(pair(m, a));
      expect(texts).toContain(pair(m + rise, a + rise));
    }
  });

  it('average-cost-after-next-unit: all three directions, and no wrong option reaches the right direction', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build('average-cost-after-next-unit', s);
      const [q1 = 0, q2 = 0] = rows(q).map((r) => n(r[0]));
      const a = n(rows(q)[0]?.[1]);
      const m = n(rows(q)[1]?.[2]);
      expect(q2).toBe(q1 + 1);
      expect(m).toBeGreaterThan(n(rows(q)[0]?.[2]));
      const way = m < a ? 'falls' : m > a ? 'rises' : 'stays';
      seen.add(way);
      expect(answer(q).startsWith(`It ${way}`)).toBe(true);
      for (const o of q.options) if (o.id !== q.answer) expect(o.text.startsWith(`It ${way}`), o.text).toBe(false);
    }
    expect(seen.size).toBe(3);
  });

  it('lowest-average-total-cost: lowest found from the column, and each slip', () => {
    for (const s of SEEDS) {
      const q = build('lowest-average-total-cost', s);
      const tc = column(q, 1);
      const pos = tc.slice(1);
      const low = (xs: number[]) => xs.indexOf(Math.min(...xs)) + 1;
      const atc = pos.map((v, i) => v / (i + 1));
      const avc = pos.map((v, i) => (v - (tc[0] as number)) / (i + 1));
      const mc = pos.map((v, i) => v - (tc[i] as number));
      expect(n(answer(q))).toBe(low(atc));
      expect(answer(q)).not.toMatch(/^1 units/);
      for (const e of q.errors ?? []) {
        const v = n(text(q, e.value as string));
        if (e.mistake.includes('marginal cost')) expect(v).toBe(low(mc));
        else if (e.mistake.includes('average variable')) expect(v).toBe(low(avc));
        else if (e.mistake.includes('smallest output')) expect(text(q, e.value as string)).toBe('1 unit');
        else expect(v).toBe(8);
      }
    }
  });

  it('plant-choice and optimum-output: every plant wins, the optimum moves, the envelope is a U', () => {
    const winners = new Set<string>();
    const rowsSeen = new Set<number>();
    for (const s of SEEDS) {
      const q = build('optimum-output', s);
      const table = rows(q).map((r) => r.slice(1).map(n));
      const out = rows(q).map((r) => n(r[0]));
      const lac = table.map((r) => Math.min(...r));
      const at = lac.indexOf(Math.min(...lac));
      expect(n(answer(q))).toBe(out[at]);
      rowsSeen.add(at);
      for (let i = 1; i <= at; i++) expect(lac[i]).toBeLessThan(lac[i - 1] as number);
      for (let i = at + 1; i < lac.length; i++) expect(lac[i]).toBeGreaterThan(lac[i - 1] as number);
      const plant = (table[at] as number[]).indexOf(lac[at] as number);
      winners.add('ABC'[plant] as string);
      expect(q.explanation).toContain(`plant ${'ABC'[plant]} at`);
      for (const e of q.errors ?? []) {
        const row = out.indexOf(n(text(q, e.value as string)));
        const p = /plant ([ABC])\./.exec(e.mistake)?.[1];
        if (p === undefined) expect(row).toBe(6);
        else {
          const col = table.map((r) => r['ABC'.indexOf(p)] as number);
          expect(col.indexOf(Math.min(...col))).toBe(row);
        }
      }

      const c = build('plant-choice', s);
      const planned = n(/produce ([\d,]+) units/.exec(c.prompt.text)?.[1]);
      const pr = rows(c).find((r) => n(r[0]) === planned)?.slice(1).map(n) ?? [];
      const best = Math.min(...pr);
      expect(answer(c)).toBe(`Plant ${'ABC'[pr.indexOf(best)]}, at ₹ ${best} a unit`);
      const whole = rows(c).flatMap((r) => r.slice(1).map(n));
      const key = (c.errors ?? []).find((e) => e.key);
      expect(rupees(text(c, key?.value as string))[0]).toBe(Math.min(...whole));
    }
    expect(winners).toEqual(new Set(['A', 'B', 'C']));
    expect(rowsSeen).toEqual(new Set([1, 2, 3, 4, 5]));
  });
});

describe('E07 probe: theory pools', () => {
  const SWEEP = Array.from({ length: 1500 }, (_, i) => 1000 + i);

  it('every scene is reached, and no barred category is offered with it', () => {
    for (const [id, list] of [
      ['cost-concept-in-a-scene', COST_SCENES],
      ['cost-behaviour-scene', BEHAVIOURS],
      ['internal-economy-kind', INTERNAL_KINDS],
      ['cost-curve-in-words', CURVES],
    ] as const) {
      const seen = new Set<string>();
      for (const s of SWEEP) {
        const q = build(id, s);
        const scene = q.prompt.text.split('\n\n')[0] ?? '';
        seen.add(scene);
        const owner = list.find((c) => c.scenes.includes(scene));
        expect(answer(q)).toBe(owner?.name);
        for (const o of q.options) expect(owner?.alsoFits ?? []).not.toContain(o.text);
        expect(q.explanation.split('. ')[1]?.charAt(0)).toMatch(/[A-Z]/);
      }
      expect(seen.size).toBe(list.flatMap((c) => c.scenes).length);
    }
  });

  it('every statement is reached in both asks, and every grid scene is reached', () => {
    for (const [id, list] of [
      ['long-run-curve-statements', LONG_RUN_STATEMENTS],
      ['limits-of-scale', SCALE_STATEMENTS],
    ] as const) {
      const seen = new Set<string>();
      for (const s of SWEEP) {
        const q = build(id, s);
        const askCorrect = q.prompt.text.endsWith('is correct?');
        for (const o of q.options) {
          const st = list.find((x) => x.text === o.text);
          expect(st).toBeDefined();
          expect(st?.truth === askCorrect).toBe(o.id === q.answer);
          seen.add(o.text);
        }
      }
      expect(seen.size).toBe(list.length);
    }
    const grid = new Set<string>();
    for (const s of SWEEP) grid.add(build('scale-grid', s).prompt.text.split('\n\n')[0] ?? '');
    expect(grid.size).toBe(SCALE_GRID.length);
  });

  it('every true/false statement is served with its own verdict', () => {
    for (const [id, list] of [
      ['tf-short-and-long-run', SHORT_LONG_TF],
      ['tf-scale-economies', TF_SCALE],
    ] as const) {
      const seen = new Set<string>();
      for (const s of SWEEP) {
        const q = build(id, s) as unknown as TfQuestion;
        const st = list.find((x) => q.prompt.text.includes(`“${x.text}”`));
        expect(q.answer).toBe(st?.truth);
        seen.add(st?.text ?? '');
      }
      expect(seen.size).toBe(list.length);
    }
  });

  it('the paper rules hold: mcq counts by difficulty and share', () => {
    const mcq = templates.filter((t) => t.kind === 'mcq');
    for (const d of ['easy', 'medium', 'complex']) expect(mcq.filter((t) => t.difficulty === d).length).toBeGreaterThanOrEqual(6);
    expect(mcq.length).toBeGreaterThanOrEqual(18);
    expect(mcq.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });
});

describe('E07 probe: the answer’s place among the options', () => {
  const middle = (q: McqQuestion) => {
    const vs = q.options.map((o) => n(o.text));
    const a = n(answer(q));
    return a !== Math.min(...vs) && a !== Math.max(...vs);
  };
  const shown = (q: McqQuestion, mistake: string) => {
    const e = q.errors.find((x) => x.mistake === mistake);
    return e === undefined ? undefined : n(text(q, e.value as string));
  };

  it('marginal-cost-from-total: new slips are exact, and the answer is not always the smallest', () => {
    let mid = 0;
    const drawn = new Set<string>();
    for (const s of SEEDS) {
      const q = build('marginal-cost-from-total', s);
      if (middle(q)) mid++;
      const tc = column(q, 1);
      const u = n(/unit (\d+)\?/.exec(q.prompt.text)?.[1]);
      const before = shown(q, 'Took the step to the unit before.');
      if (before !== undefined) {
        drawn.add('before');
        expect(before).toBe((tc[u - 1] as number) - (tc[u - 2] as number));
      }
      const avc = shown(q, 'Worked out average variable cost.');
      if (avc !== undefined) {
        drawn.add('avc');
        expect(avc).toBe(((tc[u] as number) - (tc[0] as number)) / u);
      }
    }
    expect(mid / SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect([...drawn].sort()).toEqual(['avc', 'before']);
  });

  it('economic-profit: new slips are exact, and the answer is not always the smallest', () => {
    let mid = 0;
    const drawn = new Set<string>();
    for (const s of SEEDS) {
      const q = build('economic-profit', s);
      if (middle(q)) mid++;
      const [rev = 0, w = 0, m = 0, r = 0, sal = 0, cap = 0] = column(q, 1);
      const rate = n(/(\d+)% a year/.exec(q.prompt.text)?.[1]);
      const acc = rev - w - m - r;
      const onRevenue = shown(q, 'Charged the interest rate on sales revenue instead of on the capital.');
      if (onRevenue !== undefined) {
        drawn.add('revenue');
        expect(onRevenue).toBe(acc - sal - (rev * rate) / 100);
      }
      const twice = shown(q, 'Deducted normal profit on top of the implicit costs.');
      if (twice !== undefined) {
        drawn.add('twice');
        expect(twice).toBe(acc - 2 * (sal + (cap * rate) / 100));
      }
    }
    expect(mid / SEEDS.length).toBeGreaterThanOrEqual(0.25);
    expect([...drawn].sort()).toEqual(['revenue', 'twice']);
  });
});
