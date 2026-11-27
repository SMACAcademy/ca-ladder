/**
 * Examiner probe for E17. Every numeric answer is recomputed from the printed question alone (prompt
 * and tables), with plain arithmetic written here, for seeds 1000 to 1400. Every wrong option is
 * matched to its named mistake and recomputed from the same printed figures, so a wrong option that
 * is not the exact result of its slip fails. Each test records the branches it saw and fails if one
 * the template can take never appears. The word banks are forced through every item, and a wrong
 * option may not reach the conclusion of the answer by a wrong reason.
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/E/E17.pack';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E17';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cell = (q: McqQuestion, label: string) => num(q.prompt.tables?.flatMap((t) => t.rows).find((r) => r[0]?.startsWith(label))?.[1]);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** Every wrong option against the value its mistake's own label calls for, at the shown decimals. */
function eachSlip(q: McqQuestion, dp: number, expected: (mistake: string) => number | null) {
  for (const e of q.errors) {
    const want = expected(e.mistake);
    expect(want, `unmatched mistake: ${e.mistake}`).not.toBeNull();
    expect(Math.abs(num(optionText(q, e.value)) - (want as number)), `${q.id} ${e.mistake}`).toBeLessThanOrEqual(0.5000001 * 10 ** -dp);
  }
}
const close = (q: McqQuestion, want: number, dp: number) => expect(Math.abs(num(answerText(q)) - want), q.id).toBeLessThanOrEqual(0.5000001 * 10 ** -dp);

describe('E17 probe: figures recomputed from the printed question', () => {
  it('fisher-velocity', () => {
    for (const seed of SEEDS) {
      const q = build('E17.fisher-velocity', seed);
      const [M, P, T] = [cell(q, 'Money in circulation'), cell(q, 'Average price'), cell(q, 'Number of transactions')];
      close(q, (P * T) / M, 2);
      eachSlip(q, 2, (m) =>
        /Left the price level out/.test(m) ? T / M : /Swapped M and T/.test(m) ? (P * M) / T : /turned the fraction/.test(m) ? M / T : /Added P/.test(m) ? P + T / M : null,
      );
    }
  });

  it('fisher-expanded', () => {
    for (const seed of SEEDS) {
      const q = build('E17.fisher-expanded', seed);
      const [M, V, C, W, T] = [cell(q, 'Money in circulation'), cell(q, 'Velocity of money'), cell(q, 'Credit money'), cell(q, 'Velocity of credit'), cell(q, 'Number of transactions')];
      close(q, (M * V + C * W) / T, 2);
      eachSlip(q, 2, (m) =>
        /Left credit money out/.test(m)
          ? (M * V) / T
          : /left both velocities out/.test(m)
            ? (M + C) / T
            : /added the velocities/.test(m)
              ? ((M + C) * (V + W)) / T
              : /credit money alone/.test(m)
                ? (C * W) / T
                : /Crossed/.test(m)
                  ? (M * W + C * V) / T
                  : null,
      );
    }
  });

  it('fisher-new-price', () => {
    for (const seed of SEEDS) {
      const q = build('E17.fisher-new-price', seed);
      const old = (cell(q, 'Money in circulation') * cell(q, 'Velocity of money')) / cell(q, 'Number of transactions');
      const [a, b] = [cell(q, 'Rise in M'), cell(q, 'Rise in T')];
      const [up, upT] = [1 + a / 100, 1 + b / 100];
      close(q, (old * up) / upT, 2);
      eachSlip(q, 2, (m) =>
        /Ignored the rise in transactions/.test(m)
          ? old * up
          : /Multiplied by the rise in T/.test(m)
            ? old * up * upT
            : /Ignored the rise in money/.test(m)
              ? old / upT
              : /Added the two/.test(m)
                ? old * (1 + (a + b) / 100)
                : /rise in M twice/.test(m)
                  ? old * up * up
                  : null,
      );
    }
  });

  it('cambridge-demand', () => {
    for (const seed of SEEDS) {
      const q = build('E17.cambridge-demand', seed);
      const [k, P, Y] = [cell(q, 'Share of nominal'), cell(q, 'Price level'), cell(q, 'Real national income')];
      close(q, k * P * Y, 0);
      eachSlip(q, 0, (m) => (/Left the price level out/.test(m) ? k * Y : /Stopped at nominal/.test(m) ? P * Y : /share not held/.test(m) ? (1 - k) * P * Y : /Divided by the price/.test(m) ? (k * Y) / P : null));
    }
  });

  it('cambridge-k', () => {
    for (const seed of SEEDS) {
      const q = build('E17.cambridge-k', seed);
      const [Md, P, Y] = [cell(q, 'Money balances'), cell(q, 'Price level'), cell(q, 'Real national income')];
      const k = Md / (P * Y);
      close(q, k, 2);
      eachSlip(q, 2, (m) => (/real income Y/.test(m) ? Md / Y : /not held/.test(m) ? 1 - k : /once more/.test(m) ? k / P : /fraction over/.test(m) ? (P * Y) / Md : null));
    }
  });

  it('cambridge-price, in both directions', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('E17.cambridge-price', seed);
      const [M, Y, k1, k2] = [cell(q, 'Money stock'), cell(q, 'Real national income'), cell(q, 'k before'), cell(q, 'k after')];
      seen.add(k2 > k1 ? 'rise' : 'fall');
      expect(q.prompt.text, q.id).toContain(`after the ${k2 > k1 ? 'rise' : 'fall'} in k`);
      close(q, M / (k2 * Y), 2);
      eachSlip(q, 2, (m) =>
        /from before/.test(m) ? M / (k1 * Y) : /Left k out/.test(m) ? M / Y : /same way as k/.test(m) ? (M / (k1 * Y)) * (k2 / k1) : /Multiplied by k/.test(m) ? (M * k2) / Y : null,
      );
    }
    expect([...seen].sort()).toEqual(['fall', 'rise']);
  });

  it('keynes-total, on every row of the table', () => {
    const rows = new Set<number>();
    for (const seed of SEEDS) {
      const q = build('E17.keynes-total', seed);
      const r = cell(q, 'Current rate');
      const table = q.prompt.tables?.[1]?.rows ?? [];
      const at = table.findIndex((x) => num(x[0]) === r);
      rows.add(at);
      const S = table.map((x) => num(x[1]));
      for (let i = 1; i < S.length; i++) expect(S[i] as number, q.id).toBeLessThan(S[i - 1] as number);
      const Y = cell(q, 'National income');
      const [t, p] = [cell(q, 'Share of income kept for transactions'), cell(q, 'Share of income kept for precautions')];
      const fromIncome = ((t + p) * Y) / 100;
      const spec = S[at] as number;
      close(q, fromIncome + spec, 0);
      eachSlip(q, 0, (m) =>
        /Left speculative/.test(m)
          ? fromIncome
          : /Left precautionary/.test(m)
            ? (t * Y) / 100 + spec
            : /wrong end/.test(m)
              ? fromIncome + (S[3 - at] as number)
              : /whole income/.test(m)
                ? Y + spec
                : /every row/.test(m)
                  ? fromIncome + S.reduce((a, b) => a + b, 0)
                  : null,
      );
    }
    expect([...rows].sort()).toEqual([0, 1, 2, 3]);
  });

  it('aggregate-speculative: cash only where the critical rate is above the current rate', () => {
    for (const seed of SEEDS) {
      const q = build('E17.aggregate-speculative', seed);
      const current = Number(/is (\d+)%/.exec(q.prompt.text)?.[1]);
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => ({ name: r[0] ?? '', wealth: num(r[1]), critical: num(r[2]) }));
      for (const r of rows) expect(r.critical, q.id).not.toBe(current);
      const cash = rows.filter((r) => r.critical > current);
      const sum = (l: typeof rows) => l.reduce((a, r) => a + r.wealth, 0);
      close(q, sum(cash), 0);
      const nearest = cash.reduce((a, r) => (r.critical < a.critical ? r : a));
      eachSlip(q, 0, (m) =>
        /Reversed the rule/.test(m)
          ? sum(rows) - sum(cash)
          : /everyone/.test(m)
            ? sum(rows)
            : /^Left out/.test(m) && m.includes(nearest.name)
              ? sum(cash) - nearest.wealth
              : /largest cash holder/.test(m)
                ? Math.max(...cash.map((r) => r.wealth))
                : null,
      );
    }
  });

  it('square-root-rule', () => {
    const rates = new Set<number>();
    for (const seed of SEEDS) {
      const q = build('E17.square-root-rule', seed);
      const [Y, b, pct] = [cell(q, 'Income for the period'), cell(q, 'Broker’s fee'), cell(q, 'Interest rate')];
      const r = pct / 100;
      rates.add(pct);
      close(q, Math.sqrt((2 * b * Y) / r), 0);
      eachSlip(q, 0, (m) =>
        /Left out the 2/.test(m)
          ? Math.sqrt((b * Y) / r)
          : /broker’s fee out/.test(m)
            ? Math.sqrt((2 * Y) / r)
            : /interest rate out/.test(m)
              ? Math.sqrt(2 * b * Y)
              : /before dividing/.test(m)
                ? Math.sqrt(2 * b * Y) / r
                : /^Used \d+ for r/.test(m)
                  ? Math.sqrt((2 * b * Y) / pct)
                  : null,
      );
      expect(q.conventions.join(' '), q.id).toContain('also the average withdrawal');
    }
    expect([...rates].sort((a, b) => a - b)).toEqual([4, 5, 6, 8, 10, 12]);
  });

  it('square-root-scale, through every set of multipliers', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build('E17.square-root-scale', seed);
      const [C, mY, mb, mr] = [cell(q, 'Cost-minimising withdrawal'), cell(q, 'Income is'), cell(q, 'Broker’s fee is'), cell(q, 'Interest rate is')];
      seen.add(`${mY}/${mb}/${mr}`);
      const inside = (mY * mb) / mr;
      const f = Math.sqrt(inside);
      close(q, C * f, 0);
      eachSlip(q, 0, (m) => (/Forgot the square root/.test(m) ? C * inside : /wrong way/.test(m) ? C / f : /unchanged/.test(m) ? C : /second time/.test(m) ? C * Math.sqrt(2 * inside) : null));
    }
    expect(seen.size).toBe(10);
  });

  it('friedman-wealth', () => {
    for (const seed of SEEDS) {
      const q = build('E17.friedman-wealth', seed);
      const [Yp, Yc] = [cell(q, 'Permanent income'), cell(q, 'Current income')];
      const [rm, rb, re, rp, rh] = ['money', 'bonds', 'equity', 'physical capital', 'human capital'].map((n) => cell(q, `Return on ${n}`)) as [number, number, number, number, number];
      const sum = rm + rb + re + rp + rh;
      const avg = sum / 5;
      close(q, Yp / (avg / 100), 0);
      eachSlip(q, 0, (m) =>
        /current income/.test(m) ? Yc / (avg / 100) : /return on bonds/.test(m) ? Yp / (rb / 100) : /return on equity/.test(m) ? Yp / (re / 100) : /without dividing/.test(m) ? Yp / (sum / 100) : null,
      );
    }
  });
});

/** Text found in the prompt of each bank item, by template. */
const BANKS: Record<string, string[]> = {
  'E17.money-function': ['pays a plumber', 'price list shows', 'sets aside ₹ 2,000', 'sells wheat at harvest', 'repay a loan', 'lease fixes the rent'],
  'E17.money-quality': ['exactly ₹ 7', 'years of handling', 'All ₹ 100 notes', 'fakes very hard', 'small wallet', 'worth almost nothing'],
  'E17.demand-factor': ['Incomes in a town', 'prices doubles', 'bonds and deposits rises', 'payment apps spread', 'savings falls sharply'],
  'E17.demand-nature': ['wanted for what it can buy', 'people want real balances', 'opportunity cost of holding', 'given stock of wealth', 'turn an asset into cash', 'currency and transferable deposits', 'not be counted in broad money'],
  'E17.keynes-motive': ['first of the month', 'pay suppliers', 'hospital bill', 'machine breaks down', 'bond prices to fall', 'precautionary balances respond'],
  'E17.fisher-ideas': ['product PT', 'T as fixed', 'took the place of T', 'what does V measure'],
  'E17.cambridge-ideas': ['two ways', 'temporary abode', 'Cambridge k reflect', 'chiefly see money'],
  'E17.speculative-logic': ['well above', 'well below', 'exactly equals', 'market rate of interest goes up', 'expected return on bonds', 'one wealth-holder to the aggregate'],
  'E17.liquidity-trap': ['adds to the money supply', 'shape of the speculative', 'near-zero', 'wishes to hold bonds', 'for monetary policy'],
  'E17.inventory-idea': ['money viewed', 'two media', 'fee for moving funds', 'optimal average money holding'],
  'E17.friedman-determinants': ['Which income', 'bonds and shares both decline', 'rate of inflation', 'price level rises in Friedman', 'approach the demand', 'five asset classes'],
  'E17.tobin-portfolio': ['risk averter choose', 'return on bonds rises', 'function drawn by Tobin', 'risk aversion', 'money in Tobin'],
  'E17.theory-compare': ['only thing that moves', 'stated motives', 'transactions demand itself', 'settles the price level', 'dislike risk', 'common ground'],
};

/** The part of an option before its reason. */
const conclusion = (s: string) => s.split(/,| because | as /)[0]?.trim() ?? s;

describe('E17 probe: word banks', () => {
  it('every word template is covered here, and every item of its bank is served', () => {
    const numeric = ['fisher-velocity', 'fisher-expanded', 'fisher-new-price', 'cambridge-demand', 'cambridge-k', 'cambridge-price', 'keynes-total', 'aggregate-speculative', 'square-root-rule', 'square-root-scale', 'friedman-wealth'];
    expect(Object.keys(BANKS).length + numeric.length).toBe(templates.length);
    for (const [id, markers] of Object.entries(BANKS)) {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const hits = markers.filter((m) => q.prompt.text.includes(m));
        expect(hits, `${id}: ${q.prompt.text}`).toHaveLength(1);
        seen.add(hits[0] as string);
      }
      expect([...seen].sort(), id).toEqual([...markers].sort());
    }
  });

  it('no wrong option reaches the answer’s conclusion by a wrong reason', () => {
    for (const id of Object.keys(BANKS)) {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const right = conclusion(answerText(q));
        if (!/^(It|Holds) /.test(right)) continue;
        for (const o of q.options) if (o.id !== q.answer) expect(conclusion(o.text), `${id}: ${q.prompt.text}`).not.toBe(right);
      }
    }
  });
});

describe('E17 probe: hand-written questions', () => {
  const hw = (n: number) => pack.handwritten[n - 1] as McqQuestion;
  const value = (n: number, id: string) => num(optionText(hw(n), id));

  it('every figure of the numeric questions is exact', () => {
    expect([value(2, 'a'), value(2, 'b'), value(2, 'c'), value(2, 'd')]).toEqual([(25 * 400), (25 * 400) / 5, 25 * 400 * 5, 400 / 5]);
    expect([value(5, 'a'), value(5, 'b'), value(5, 'c'), value(5, 'd')]).toEqual([18000 / 50000, 0.3, 0.7, 0.3 / 1.2].map((x) => Number(x.toFixed(2))));
    const [M, V, C, W, T] = [4000, 5, 3200, 4, 1600];
    expect([value(11, 'a'), value(11, 'b'), value(11, 'c'), value(11, 'd')]).toEqual([(C * W) / T, (M * V) / T, (M * V + C * W) / T, C / T]);
  });

  it('hand-written mistakes are all different', () => {
    for (const q of pack.handwritten as McqQuestion[]) expect(new Set(q.errors.map((e) => e.mistake)).size, q.id).toBe(3);
  });
});
