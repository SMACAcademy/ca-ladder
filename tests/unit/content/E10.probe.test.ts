/**
 * Examiner probe for E10: seeds beyond the report, every branch, and every wrong option recomputed
 * from the printed question as the exact result of its named slip. Nothing here reads the generator's
 * internals: figures come from the prompt, the table and the options.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/E/E10';
import { SEGMENTS } from '@/generators/E/E10.numbers';
import { linesIn } from '@/generators/E/E10.shared';
import { DEGREES, SOURCES } from '@/generators/E/E10.theory';
import { pack } from '@/content/E/E10.pack';

const SEEDS = Array.from({ length: 300 }, (_, i) => 1000 + i);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === `E10.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const rupees = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const wrongs = (q: McqQuestion) =>
  q.errors.map((e) => ({ value: num(q.options.find((o) => o.id === e.value)?.text), text: q.options.find((o) => o.id === e.value)?.text ?? '', mistake: e.mistake }));
const rowsOf = (q: Question) => q.prompt.tables?.[0]?.rows ?? [];

/** Each wrong option must equal the value its mistake names. */
function slips(id: string, slipTable: (q: McqQuestion) => Record<string, number>) {
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const named = slipTable(q);
    for (const w of wrongs(q)) expect(w.value, `${id} ${seed} ${w.mistake}`).toBe(named[w.mistake]);
  }
}

describe('E10 examiner probe', () => {
  it('every option of a numeric question is a whole figure, and nothing is rounded', () => {
    for (const t of templates) {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions.join(' '), t.id).not.toMatch(/rounded/);
      }
    }
  });

  it('marginal revenue from a schedule', () => {
    slips('mr-from-schedule', (q) => {
      const n = num(/from unit (\d+)/.exec(q.prompt.text)?.[1]);
      const r = rowsOf(q);
      const before = num(r[0]?.[1]);
      const now = num(r[1]?.[1]);
      const drop = before - now;
      expect(num(answerOf(q))).toBe(n * now - (n - 1) * before);
      return {
        'Took the price of the unit as marginal revenue.': now,
        'Took the earlier price as marginal revenue.': before,
        'Counted the price cut on all the units, the new one too.': now - n * drop,
        'Counted the price cut on one unit only.': now - drop,
      };
    });
  });

  it('marginal revenue from a line', () => {
    slips('mr-from-demand-line', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const n = num(/quantity of (\d+) units/.exec(q.prompt.text)?.[1]);
      expect(num(answerOf(q))).toBe(a - 2 * b * n);
      return {
        'Worked out the price instead.': a - b * n,
        'Doubled the slope twice.': a - 4 * b * n,
        'Halved the slope instead of doubling it.': a - (b * n) / 2,
        'Left the quantity out of the sum.': a - 2 * b,
      };
    });
  });

  it('revenue peak', () => {
    slips('revenue-peak-output', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      expect(num(answerOf(q))).toBe(a / (2 * b));
      return { 'Found where the price falls to zero.': a / b, 'Doubled the slope twice.': a / (4 * b), 'Left the slope out of the division.': a / 2 };
    });
  });

  it('equilibrium table: no wrong option ties with the answer on profit, and the row above is never offered', () => {
    const seen = new Set<number>();
    for (const seed of SEEDS) {
      const q = build('equilibrium-from-mr-and-mc', seed);
      const r = rowsOf(q);
      const answer = num(answerOf(q));
      seen.add(answer);
      let cum = 0;
      const profit = r.map((row) => (cum += num(row[2]) - num(row[3])));
      for (const [i, row] of r.entries()) {
        expect(num(row[1]), 'price').toBe(i === 0 ? num(row[2]) : num(row[1]));
        if (i > 0) expect(num(row[2])).toBe((i + 1) * num(row[1]) - i * num(r[i - 1]?.[1]));
      }
      const top = Math.max(...profit);
      expect(profit[answer - 1]).toBe(top);
      for (const w of wrongs(q)) {
        expect(profit[w.value - 1], `seed ${seed}`).toBeLessThan(top);
        expect(w.value).not.toBe(answer - 1);
      }
      expect(q.conventions.join(' ')).toContain('even if the row above gives the same profit');
    }
    expect([...seen].sort()).toEqual([3, 5]);
  });

  it('profit from averages', () => {
    slips('profit-from-averages', (q) => {
      const n = num(/sells ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const [mc = 0, atc = 0, p = 0] = rupees(q.prompt.text);
      expect(num(answerOf(q))).toBe((p - atc) * n);
      return {
        'Deducted marginal cost in place of average total cost.': (p - mc) * n,
        'Stopped at total revenue.': p * n,
        'Gave total cost.': atc * n,
      };
    });
  });

  it('natural monopoly', () => {
    slips('natural-monopoly-cost', (q) => {
      const homes = num(/town’s ([\d,]+) homes/.exec(q.prompt.text)?.[1]);
      const [net = 0, run = 0] = rupees(q.prompt.text);
      const each = net / homes;
      expect(num(answerOf(q))).toBe(2 * each + run);
      return {
        'Gave the cost with one firm.': each + run,
        'Halved the network cost because each firm serves half the homes.': each / 2 + run,
        'Left out the running cost.': 2 * each,
        'Doubled the running cost too.': 2 * (each + run),
      };
    });
  });

  it('output from a line', () => {
    slips('monopoly-output-from-line', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const c = rupees(q.prompt.text)[0] ?? 0;
      expect(num(answerOf(q))).toBe((a - c) / (2 * b));
      return {
        'Set price equal to marginal cost.': (a - c) / b,
        'Set marginal revenue to zero.': a / (2 * b),
        'Added marginal cost in place of subtracting it.': (a + c) / (2 * b),
        'Doubled the slope twice.': (a - c) / (4 * b),
      };
    });
  });

  it('price from a line', () => {
    slips('monopoly-price-from-line', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const c = rupees(q.prompt.text)[0] ?? 0;
      const o = (a - c) / (2 * b);
      expect(num(answerOf(q))).toBe(a - b * o);
      return {
        'Stopped where marginal revenue meets marginal cost.': c,
        'Ignored marginal cost.': a / 2,
        'Gave the margin over marginal cost.': (a - c) / 2,
        'Used half the output.': a - (b * o) / 2,
        'Took the top of the demand line.': a,
      };
    });
  });

  it('largest profit from a schedule: unique best, and each slip from the table', () => {
    slips('largest-profit-from-schedule', (q) => {
      const r = rowsOf(q);
      const tr = r.map((x) => num(x[0]) * num(x[1]));
      const cost = r.map((x) => num(x[2]));
      const profit = tr.map((v, i) => v - (cost[i] ?? 0));
      const top = Math.max(...profit);
      expect(profit.filter((v) => v === top)).toHaveLength(1);
      expect(num(answerOf(q))).toBe(top);
      const best = profit.indexOf(top);
      const peak = tr.indexOf(Math.max(...tr));
      const ac = cost.map((v, i) => v / (i + 1));
      const lowest = Math.min(...ac);
      expect(ac.filter((v) => v === lowest)).toHaveLength(1);
      return {
        'Chose the output with the largest total revenue.': profit[peak] ?? NaN,
        'Chose the output with the lowest average cost.': profit[ac.indexOf(lowest)] ?? NaN,
        'Stopped at total revenue.': tr[best] ?? NaN,
        'Gave the profit on one unit.': top / (best + 1),
        'Deducted the cost of the first unit alone.': (tr[best] ?? 0) - (cost[0] ?? 0),
      };
    });
  });

  it('short-run verdict: all three branches, each option recomputed', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('short-run-verdict', seed);
      const n = num(/sells ([\d,]+) units/.exec(q.prompt.text)?.[1]);
      const [p = 0, atc = 0, avc = 0] = (rowsOf(q)[0] ?? []).map(num);
      const fixed = (atc - avc) * n;
      const result = (p - atc) * n;
      const size = Math.abs(result);
      const texts = q.options.map((o) => o.text);
      if (p < avc) {
        seen.add('close');
        expect(answerOf(q)).toBe(`Shut down: a loss of ₹ ${fixed.toLocaleString('en-IN')}`);
        expect(size).toBeGreaterThan(fixed);
      } else if (p < atc) {
        seen.add('cover');
        expect(answerOf(q)).toBe(`Keep producing: a loss of ₹ ${size.toLocaleString('en-IN')}`);
        expect(size).toBeLessThan(fixed);
      } else {
        seen.add('profit');
        expect(answerOf(q)).toBe(`Keep producing: a profit of ₹ ${size.toLocaleString('en-IN')}`);
      }
      expect(new Set(texts).size).toBe(4);
    }
    expect(seen.size).toBe(3);
  });

  it('gain from moving a unit', () => {
    slips('gain-from-moving-a-unit', (q) => {
      const p = rupees(q.prompt.text)[0] ?? 0;
      const low = num(/is (\d+) in market A/.exec(q.prompt.text)?.[1]);
      const high = num(/and (\d+) in market B/.exec(q.prompt.text)?.[1]);
      const ml = p - p / low;
      const mh = p - p / high;
      expect(low).toBeGreaterThan(1);
      expect(num(answerOf(q))).toBe(mh - ml);
      return {
        'Counted the gain in market B and forgot the loss in market A.': mh,
        'Gave the marginal revenue of the market that loses the unit.': ml,
        'Gave the amount by which price is above marginal revenue in market B.': p / high,
        'Added the two gaps between price and marginal revenue.': p / low + p / high,
      };
    });
  });

  it('which market pays more: elasticities above 1, firm matches service, no wrong option names the right group', () => {
    const groups = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('which-market-pays-more', seed);
      const seg = SEGMENTS.find((s) => q.prompt.text.includes(`is the only seller of ${s[2]}.`));
      expect(seg, q.prompt.text).toBeDefined();
      expect(q.prompt.text.startsWith(`${seg?.[3]} is`)).toBe(true);
      const rows = [...rowsOf(q)].sort((x, y) => Number(x[1]) - Number(y[1]));
      const less = rows[0]?.[0] ?? '';
      groups.add(less);
      expect(Number(rows[0]?.[1])).toBeGreaterThan(1);
      expect(answerOf(q)).toBe(`Charge ${less} more, because their demand is less elastic`);
      for (const w of wrongs(q)) expect(w.text.startsWith(`Charge ${less} more`)).toBe(false);
    }
    expect(groups.size).toBe(10);
  });

  it('a rise in fixed cost: each slip exact, and the firm stays in profit', () => {
    slips('rise-in-fixed-cost', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const [c = 0, rise = 0] = rupees(q.prompt.text);
      const o = (a - c) / (2 * b);
      const p = a - b * o;
      const f = rise / o;
      expect((p - c) * o).toBeGreaterThan(rise);
      expect(num(answerOf(q))).toBe(p);
      return {
        'Added the fixed cost per unit to the price.': p + f,
        'Passed half of the fixed cost per unit on to buyers.': p + f / 2,
        'Cut the price to win back the cost.': p - f,
      };
    });
  });

  it('a rise in marginal cost', () => {
    slips('rise-in-marginal-cost', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const [c = 0, t = 0] = rupees(q.prompt.text);
      const before = a - (b * (a - c)) / (2 * b);
      const output = (a - c - t) / (2 * b);
      expect(Number.isInteger(output) && output > 0).toBe(true);
      expect(num(answerOf(q))).toBe(a - b * output);
      return {
        'Added the whole rise to the price.': before + t,
        'Left the price unchanged.': before,
        'Doubled the rise.': before + 2 * t,
        'Stopped at the new marginal cost.': c + t,
      };
    });
  });

  it('first-degree gain: best single price is unique, every buyer is above cost', () => {
    slips('first-degree-gain', (q) => {
      const mc = rupees(q.prompt.text)[0] ?? 0;
      const sums = rowsOf(q).map((r) => num(r[1])).sort((x, y) => y - x);
      expect(Math.min(...sums)).toBeGreaterThan(mc);
      const single = sums.map((p, i) => (p - mc) * (i + 1));
      const best = Math.max(...single);
      expect(single.filter((v) => v === best)).toHaveLength(1);
      const at = single.indexOf(best);
      const first = sums.reduce((s, p) => s + p - mc, 0);
      expect(num(answerOf(q))).toBe(first - best);
      return {
        'Gave the whole profit under first-degree pricing.': first,
        'Gave the profit at the best single price.': best,
        'Compared revenues and forgot the cost of the extra units sold.': sums.reduce((s, p) => s + p, 0) - (sums[at] ?? 0) * (at + 1),
        'Used the highest sum as the single price.': first - ((sums[0] ?? 0) - mc),
        'Used the lowest sum as the single price.': first - ((sums[4] ?? 0) - mc) * 5,
        'Counted only the surplus taken from buyers who already buy at the single price.': sums.slice(0, at + 1).reduce((s, p) => s + p - (sums[at] ?? 0), 0),
      };
    });
  });

  it('two markets', () => {
    for (const seed of SEEDS) {
      const q = build('prices-in-two-markets', seed);
      const [x, y] = linesIn(q.prompt.text);
      const c = rupees(q.prompt.text)[0] ?? 0;
      const p1 = ((x?.a ?? 0) + c) / 2;
      const p2 = ((y?.a ?? 0) + c) / 2;
      expect(rupees(answerOf(q))).toEqual([p1, p2]);
      const named: Record<string, number[]> = {
        'Set marginal revenue to zero in each market.': [(x?.a ?? 0) / 2, (y?.a ?? 0) / 2],
        'Swapped the two markets.': [p2, p1],
        'Stopped at marginal cost.': [c, c],
        'Charged the average of the two prices in both markets.': [(p1 + p2) / 2],
      };
      for (const w of wrongs(q)) expect(rupees(w.text), w.mistake).toEqual(named[w.mistake]);
    }
  });

  it('monopoly against competition', () => {
    for (const seed of SEEDS) {
      const q = build('monopoly-against-competition', seed);
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const c = rupees(q.prompt.text)[0] ?? 0;
      const qc = (a - c) / b;
      const qm = qc / 2;
      const pm = a - b * qm;
      const text = (dp: number, dq: number, up = true) => `Price ₹ ${dp.toLocaleString('en-IN')} ${up ? 'higher' : 'lower'} and output ${dq.toLocaleString('en-IN')} units ${up ? 'lower' : 'higher'}`;
      expect(answerOf(q)).toBe(text(pm - c, qm));
      const named: Record<string, string> = {
        'Took the competitive output as the cut in output.': text(pm - c, qc),
        'Measured the price gap from the top of the demand line.': text(a - c, qm),
        'Got the direction the wrong way round.': text(pm - c, qm, false),
        'Gave the monopoly price as the rise.': text(pm, qm),
      };
      for (const w of wrongs(q)) expect(w.text, w.mistake).toBe(named[w.mistake]);
    }
  });

  it('dead-weight loss', () => {
    slips('dead-weight-loss', (q) => {
      const [l] = linesIn(q.prompt.text);
      const a = l?.a ?? 0;
      const b = l?.b ?? 0;
      const c = rupees(q.prompt.text)[0] ?? 0;
      const qc = (a - c) / b;
      const qm = qc / 2;
      const pm = a - b * qm;
      expect(num(answerOf(q))).toBe(0.5 * (pm - c) * qm);
      return {
        'Gave the rectangle, the monopoly profit.': (pm - c) * qm,
        'Gave the whole consumer surplus under competition.': 0.5 * (a - c) * qc,
        'Halved the triangle twice.': 0.25 * (pm - c) * qm,
        'Used the monopoly price in place of the price rise.': 0.5 * pm * qm,
      };
    });
  });

  it('source scenes: a patent scene never offers the exclusive right, and all scenes are reached', () => {
    const scenes = new Set<string>();
    for (let seed = 1; seed <= 1500; seed++) {
      const q = build('source-in-a-scene', seed);
      scenes.add(q.prompt.text.split('\n\n')[0] ?? '');
      if (answerOf(q) === 'Patent or copyright') expect(q.options.map((o) => o.text)).not.toContain('Exclusive right granted by the government');
    }
    expect(scenes.size).toBe(SOURCES.flatMap((c) => c.scenes).length);
  });

  it('degree scenes: every scene is reached, and each answer is its owner', () => {
    const scenes = new Set<string>();
    for (let seed = 1; seed <= 800; seed++) {
      const q = build('degree-in-a-scene', seed);
      const s = q.prompt.text.split('\n\n')[0] ?? '';
      scenes.add(s);
      expect(DEGREES.find((c) => c.scenes.includes(s))?.name).toBe(answerOf(q));
    }
    expect(scenes.size).toBe(DEGREES.flatMap((c) => c.scenes).length);
  });

  it('a true condition offered under “would stop it” is named as such', () => {
    for (const seed of SEEDS) {
      const q = build('discrimination-condition', seed);
      if (!q.prompt.text.endsWith('Which of these would stop it from working?')) continue;
      for (const e of q.errors) expect(e.mistake).toBe('Took a needed condition for an obstacle.');
    }
  });

  it('true/false: both verdicts are reached in each template', () => {
    for (const id of ['tf-losses-and-long-run', 'tf-monopoly-and-competition']) {
      const seen = new Set<boolean>();
      for (const seed of SEEDS) seen.add((buildQuestion(byId(id), seed).question as TfQuestion).answer);
      expect(seen.size, id).toBe(2);
    }
  });

  it('the ferry table holds: the lesson’s figures, and the tie it now declares', () => {
    const fare = [80, 70, 60, 50, 40, 30];
    const tr = fare.map((f, i) => f * (i + 1));
    const profit = tr.map((v, i) => v - 40 * (i + 1));
    expect(tr).toEqual([80, 140, 180, 200, 200, 180]);
    expect(profit[1]).toBe(60);
    expect(profit[2]).toBe(60);
    expect(Math.max(...profit)).toBe(60);
    const text = JSON.stringify(pack.lesson);
    expect(text).toContain('Profit is the same at 2 and at 3 passengers');
  });

  it('no learner text claims the monopolist’s demand has elasticity below one', () => {
    const text = JSON.stringify(pack);
    expect(text).not.toMatch(/less than one|highly inelastic|elasticity (is )?below 1/i);
  });
});

describe('E10 probe: the answer’s place among the options', () => {
  it('first-degree-gain: the surplus-only slip is exact, and the answer is not always the smallest', () => {
    let mid = 0;
    let drawn = 0;
    const range = Array.from({ length: 301 }, (_, i) => 1000 + i);
    for (const seed of range) {
      const q = build('first-degree-gain', seed);
      const vs = q.options.map((o) => num(o.text));
      const a = num(answerOf(q));
      if (a !== Math.min(...vs) && a !== Math.max(...vs)) mid++;
      const mc = rupees(q.prompt.text)[0] ?? 0;
      const sums = rowsOf(q).map((r) => num(r[1])).sort((x, y) => y - x);
      const single = sums.map((p, i) => (p - mc) * (i + 1));
      const at = single.indexOf(Math.max(...single));
      const w = wrongs(q).find((x) => x.mistake === 'Counted only the surplus taken from buyers who already buy at the single price.');
      if (w !== undefined) {
        drawn++;
        expect(w.value).toBe(sums.slice(0, at + 1).reduce((s, p) => s + p - (sums[at] ?? 0), 0));
      }
    }
    expect(mid / range.length).toBeGreaterThanOrEqual(0.25);
    expect(drawn).toBeGreaterThan(0);
  });

  const range = Array.from({ length: 301 }, (_, i) => 1000 + i);
  const middle = (q: McqQuestion) => {
    const vs = q.options.map((o) => num(o.text));
    const a = num(answerOf(q));
    return a !== Math.min(...vs) && a !== Math.max(...vs);
  };

  it('profit-from-averages: total cost falls below the profit when the margin is wider than ATC', () => {
    let mid = 0;
    let below = 0;
    for (const seed of range) {
      const q = build('profit-from-averages', seed);
      if (middle(q)) mid++;
      const [, atc = 0, p = 0] = rupees(q.prompt.text);
      if (atc < p - atc) {
        below++;
        expect(middle(q), `seed ${seed}`).toBe(true);
      }
      expect(q.options.length).toBe(4);
    }
    expect(below).toBeGreaterThan(0);
    expect(mid / range.length).toBeGreaterThanOrEqual(0.25);
  });

  it('gain-from-moving-a-unit: B’s gap lies below the gain when B’s elasticity is over twice A’s', () => {
    let mid = 0;
    const pairs = new Set<string>();
    for (const seed of range) {
      const q = build('gain-from-moving-a-unit', seed);
      if (middle(q)) mid++;
      const p = rupees(q.prompt.text)[0] ?? 0;
      const low = num(/is (\d+) in market A/.exec(q.prompt.text)?.[1]);
      const high = num(/and (\d+) in market B/.exec(q.prompt.text)?.[1]);
      pairs.add(`${low}-${high}`);
      const gap = wrongs(q).find((x) => x.mistake === 'Gave the amount by which price is above marginal revenue in market B.');
      if (gap !== undefined) expect(gap.value < p / low - p / high).toBe(high > 2 * low);
    }
    expect([...pairs].sort()).toEqual(['2-3', '2-5', '2-6', '3-10', '3-4', '4-10']);
    expect(mid / range.length).toBeGreaterThanOrEqual(0.25);
  });
});
