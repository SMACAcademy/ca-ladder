/**
 * Examiner probe for E18. Every numeric answer, and every wrong option with its named slip, is
 * recomputed from the printed question alone (table cells and prompt text) for seeds 1000 to 1300,
 * with a model of each slip written here. Each test records the branch every seed took (target
 * measure, buy or sell, raise or lower, every slip shown, every inflation pattern, every bank item)
 * and keeps drawing past seed 1300 until every branch the template can take has appeared. It also
 * holds the examiner's rulings: the 2026–31 inflation target with its date, and the standing deposit
 * facility, not the fixed-rate reverse repo, as the live floor rate.
 */
import { describe, expect, it } from 'vitest';
import { fact, factEntry } from '@/content/facts';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E18';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

function build(id: string, seed: number): McqQuestion {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

class Branches {
  private seen = new Set<string>();
  hit(...names: string[]) {
    for (const n of names) this.seen.add(n);
  }
  hasAll(want: string[]) {
    return want.every((w) => this.seen.has(w));
  }
  missing(want: string[]) {
    return want.filter((w) => !this.seen.has(w));
  }
}

function sweep(want: string[], body: (seed: number, b: Branches) => void) {
  const b = new Branches();
  for (const seed of SEEDS) body(seed, b);
  for (let seed = 1301; !b.hasAll(want) && seed <= 20000; seed++) body(seed, b);
  expect(b.missing(want)).toEqual([]);
}

const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const cell = (q: McqQuestion, label: string) => num(q.prompt.tables?.flatMap((t) => t.rows).find((r) => r[0] === label)?.[1]);
const text = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answerText = (q: McqQuestion) => text(q, q.answer);
const after = (q: McqQuestion, re: RegExp) => num(re.exec(q.prompt.text)?.[1]);

/** A slip model: mistake wording → the value it gives, from the printed inputs. */
type Model = Record<string, number>;

/** Checks the answer and every wrong option against the model; returns the mistakes shown. */
function check(q: McqQuestion, answer: number, model: Model, dp: 0 | 2, where: string): string[] {
  const tol = dp === 0 ? 0.5 + 1e-6 : 0.005 + 1e-6;
  expect(Math.abs(num(answerText(q)) - answer), `${where} answer ${answerText(q)} vs ${answer}`).toBeLessThanOrEqual(tol);
  const shown: string[] = [];
  for (const e of q.errors) {
    const v = model[e.mistake];
    expect(v, `${where}: unmodelled mistake “${e.mistake}”`).toBeDefined();
    expect(Math.abs(num(text(q, e.value)) - (v ?? NaN)), `${where}: “${e.mistake}” shows ${text(q, e.value)}, model ${v}`).toBeLessThanOrEqual(tol);
    shown.push(e.mistake);
  }
  expect(q.errors.filter((e) => e.key === true), where).toHaveLength(1);
  return shown;
}

const mm = (c: number, r: number) => (1 + c) / (c + r);

describe('E18 examiner probe: numeric templates recomputed from the printed question', () => {
  it('M1 and M2 from parts, both targets, every slip', () => {
    const L = {
      cash: 'Currency with the public',
      demand: 'Demand deposits with banks',
      other: '‘Other’ deposits with the RBI',
      po: 'Savings deposits with post office savings banks',
      time: 'Time deposits with banks',
    };
    const m1Slips = [
      'Left out ‘other’ deposits with the RBI.',
      'Added post office savings deposits, which gives M2.',
      'Added time deposits, which gives M3.',
      'Counted time deposits instead of ‘other’ deposits with the RBI.',
      'Left out demand deposits with banks.',
      'Left out currency with the public.',
    ];
    const m2Slips = ['Added time deposits with banks, which gives M3.', 'Stopped at M1.', 'Added both time deposits and post office savings deposits.'];
    sweep(['M1', 'M2', ...m1Slips.map((s) => `M1:${s}`), ...m2Slips.map((s) => `M2:${s}`)], (seed, b) => {
      const q = build('E18.m1-m2-from-parts', seed);
      const [cash, demand, other, po, time] = [L.cash, L.demand, L.other, L.po, L.time].map((l) => cell(q, l)) as number[];
      const m1 = cash! + demand! + other!;
      const target = /what is (M[12])\?/i.exec(q.prompt.text)?.[1] as 'M1' | 'M2';
      const model: Model =
        target === 'M1'
          ? {
              [m1Slips[0]!]: cash! + demand!,
              [m1Slips[1]!]: m1 + po!,
              [m1Slips[2]!]: m1 + time!,
              [m1Slips[3]!]: cash! + demand! + time!,
              [m1Slips[4]!]: cash! + other!,
              [m1Slips[5]!]: demand! + other!,
            }
          : {
              [m2Slips[0]!]: m1 + time!,
              'Left out ‘other’ deposits with the RBI.': cash! + demand! + po!,
              [m2Slips[1]!]: m1,
              [m2Slips[2]!]: m1 + time! + po!,
            };
      const shown = check(q, target === 'M1' ? m1 : m1 + po!, model, 0, `m1-m2 ${seed}`);
      b.hit(target, ...shown.map((s) => `${target}:${s}`));
    });
  });

  it('M3 and M4 from parts, every slip', () => {
    const P = (q: McqQuestion) => ({
      cash: cell(q, 'Currency with the public'),
      demand: cell(q, 'Demand deposits with banks'),
      other: cell(q, '‘Other’ deposits with the RBI'),
      po: cell(q, 'Savings deposits with post office savings banks'),
      time: cell(q, 'Time deposits with banks'),
      poAll: cell(q, 'Total deposits with post office savings organisations (excluding National Savings Certificates)'),
      nsc: cell(q, 'National Savings Certificates'),
    });
    const m3Model = (p: ReturnType<typeof P>): Model => {
      const m1 = p.cash + p.demand + p.other;
      const m3 = m1 + p.time;
      return {
        'Added post office savings deposits instead of bank time deposits, which gives M2.': m1 + p.po,
        'Left out ‘other’ deposits with the RBI.': p.cash + p.demand + p.time,
        'Added all post office deposits as well, which gives M4.': m3 + p.poAll,
        'Added post office savings deposits as well as time deposits.': m3 + p.po,
      };
    };
    sweep(Object.keys(m3Model(P(build('E18.m3-from-parts', 1)))), (seed, b) => {
      const q = build('E18.m3-from-parts', seed);
      const p = P(q);
      b.hit(...check(q, p.cash + p.demand + p.other + p.time, m3Model(p), 0, `m3 ${seed}`));
    });
    const m4Model = (p: ReturnType<typeof P>): Model => {
      const m1 = p.cash + p.demand + p.other;
      const m3 = m1 + p.time;
      const m4 = m3 + p.poAll;
      return {
        'Included National Savings Certificates.': m4 + p.nsc,
        'Left out time deposits with banks.': m1 + p.poAll,
        'Stopped at M3.': m3,
        'Added post office savings deposits again.': m4 + p.po,
        'Left out ‘other’ deposits with the RBI.': m4 - p.other,
      };
    };
    sweep(Object.keys(m4Model(P(build('E18.m4-from-parts', 1)))), (seed, b) => {
      const q = build('E18.m4-from-parts', seed);
      const p = P(q);
      b.hit(...check(q, p.cash + p.demand + p.other + p.time + p.poAll, m4Model(p), 0, `m4 ${seed}`));
    });
  });

  it('reserve money from its sources (the RBI’s sources-side identity), every slip', () => {
    const model = (q: McqQuestion) => {
      const govt = cell(q, 'Net RBI credit to the Government');
      const banks = cell(q, 'RBI credit to banks');
      const comm = cell(q, 'RBI credit to the commercial sector');
      const forex = cell(q, 'Net foreign exchange assets of the RBI');
      const coins = cell(q, 'Government’s currency liabilities to the public');
      const nnml = cell(q, 'Net non-monetary liabilities of the RBI');
      const m0 = govt + banks + comm + forex + coins - nnml;
      return {
        m0,
        slips: {
          'Added the net non-monetary liabilities instead of taking them off.': m0 + 2 * nnml,
          'Ignored the net non-monetary liabilities.': m0 + nnml,
          'Left out the net foreign exchange assets.': m0 - forex,
          'Left out the Government’s currency liabilities.': m0 - coins,
          'Left out RBI credit to banks.': m0 - banks,
        } as Model,
      };
    };
    sweep(Object.keys(model(build('E18.reserve-money-sources', 1)).slips), (seed, b) => {
      const q = build('E18.reserve-money-sources', seed);
      const { m0, slips } = model(q);
      b.hit(...check(q, m0, slips, 0, `reserve money ${seed}`));
    });
  });

  it('high-powered money and the multiplier from balances, every slip', () => {
    const R = 'Reserves of banks (cash in hand and deposits with the RBI)';
    sweep(
      [
        'Took bank reserves alone as high-powered money.',
        'Gave money supply (currency + deposits) instead.',
        'Added deposits as well.',
        'Used deposits instead of currency with the public.',
        'Took currency with the public alone as high-powered money.',
      ],
      (seed, b) => {
        const q = build('E18.high-powered-money', seed);
        const [c, d, r] = [cell(q, 'Currency held by the public'), cell(q, 'Deposits with banks'), cell(q, R)];
        b.hit(
          ...check(q, c + r, {
            'Took bank reserves alone as high-powered money.': r,
            'Gave money supply (currency + deposits) instead.': c + d,
            'Added deposits as well.': c + d + r,
            'Used deposits instead of currency with the public.': d + r,
            'Took currency with the public alone as high-powered money.': c,
          }, 0, `hpm ${seed}`),
        );
      },
    );
    const balSlips = (c: number, d: number, r: number): Model => ({
      'Divided by bank reserves, confusing reserves with high-powered money.': (c + d) / r,
      'Gave deposits ÷ reserves, the simple deposit multiplier 1 ÷ r.': d / r,
      'Left currency out of money supply.': d / (c + r),
      'Added bank reserves to money supply.': (c + d + r) / (c + r),
    });
    sweep(Object.keys(balSlips(1, 1, 1)), (seed, b) => {
      const q = build('E18.multiplier-from-balances', seed);
      const [c, d, r] = [cell(q, 'Currency held by the public'), cell(q, 'Deposits with banks'), cell(q, R)];
      b.hit(...check(q, (c + d) / (c + r), balSlips(c, d, r), 2, `balances ${seed}`));
    });
  });

  it('the money multiplier, the deposit multiplier and money supply from H, every slip', () => {
    const C = 'Currency–deposit ratio (c)';
    const RR = 'Reserve–deposit ratio (r)';
    const multSlips = (c: number, r: number): Model => ({
      'Used 1 ÷ r, the simple deposit multiplier.': 1 / r,
      'Left the 1 + c out of the top.': 1 / (c + r),
      'Left the currency ratio out of the bottom.': (1 + c) / r,
      'Put r instead of c on the top.': (1 + r) / (c + r),
    });
    sweep(Object.keys(multSlips(0.2, 0.1)), (seed, b) => {
      const q = build('E18.money-multiplier', seed);
      const [c, r] = [cell(q, C), cell(q, RR)];
      b.hit(...check(q, mm(c, r), multSlips(c, r), 2, `multiplier ${seed}`));
    });
    const depSlips = (x: number, r: number): Model => ({
      'Gave the new deposits created and left out the first deposit.': x / r - x,
      'Stopped after one round of lending.': x + x * (1 - r),
      'Divided by the share lent instead of the share kept.': x / (1 - r),
      'Took first deposit ÷ r as the new deposits only and added the first deposit again.': x / r + x,
      'Took the deposits to stay at the first deposit.': x,
    });
    sweep(['r=0.1', 'r=0.125', 'r=0.16', 'r=0.2', 'r=0.25', ...Object.keys(depSlips(1, 0.1))], (seed, b) => {
      const q = build('E18.deposit-multiplier', seed);
      const x = after(q, /₹ ([\d,]+)/);
      const r = Number(/([\d.]+)% of/.exec(q.prompt.text)?.[1]) / 100;
      // Sum the rounds of lending: first deposit, then (1 − r) of it, and so on.
      let total = 0;
      for (let k = 0, round = x; k < 4000; k++, round *= 1 - r) total += round;
      b.hit(`r=${r}`, ...check(q, total, depSlips(x, r), 0, `deposit ${seed}`));
    });
    const supplySlips = (h: number, c: number, r: number): Model => ({
      'Used 1 ÷ r instead of (1 + c) ÷ (c + r).': h / r,
      'Gave deposits only, leaving out currency with the public.': h / (c + r),
      'Left the currency ratio out of the bottom of the multiplier.': (h * (1 + c)) / r,
      'Multiplied H by (1 + c) only.': h * (1 + c),
    });
    sweep(Object.keys(supplySlips(1, 0.2, 0.1)), (seed, b) => {
      const q = build('E18.money-supply-from-h', seed);
      const [h, c, r] = [cell(q, 'High-powered money (H)'), cell(q, C), cell(q, RR)];
      // Balance-sheet route: deposits use up c + r of H each; money is deposits plus currency.
      const d = h / (c + r);
      b.hit(...check(q, d + c * d, supplySlips(h, c, r), 0, `supply ${seed}`));
    });
  });

  it('open market operations both ways, and reserve-ratio changes both ways, every slip', () => {
    const C = 'Currency–deposit ratio (c)';
    const RR = 'Reserve–deposit ratio (r)';
    const omoSlips = (x: number, c: number, r: number): Model => ({
      'Used 1 ÷ r instead of (1 + c) ÷ (c + r).': x / r,
      'Took the change in money supply to equal the operation itself.': x,
      'Left the currency ratio out of the bottom of the multiplier.': (x * (1 + c)) / r,
      'Gave the change in deposits only.': x / (c + r),
    });
    sweep(['buy', 'sell', ...Object.keys(omoSlips(1, 0.2, 0.1))], (seed, b) => {
      const q = build('E18.omo-money-change', seed);
      const buy = /buys government securities/.test(q.prompt.text);
      expect(q.prompt.text, `omo ${seed}`).toMatch(buy ? /rise once/ : /fall once/);
      const x = after(q, /worth ₹ ([\d,]+) crore/);
      const [c, r] = [cell(q, C), cell(q, RR)];
      b.hit(buy ? 'buy' : 'sell', ...check(q, x * mm(c, r), omoSlips(x, c, r), 0, `omo ${seed}`));
    });
    sweep(
      ['raise', 'lower', 'Used 1 ÷ r for both multipliers.', 'Worked out the change in deposits only.', 'Left the currency ratio out of the bottom of the multiplier.', 'Gave the new money supply instead of the change.', 'Gave only the change in reserves banks must hold on the old deposits.'],
      (seed, b) => {
        const q = build('E18.reserve-ratio-change', seed);
        const m = /from (0\.\d+) to (0\.\d+) of deposits/.exec(q.prompt.text);
        const [r1, r2] = [Number(m?.[1]), Number(m?.[2])];
        const h = after(q, /stays at ₹ ([\d,]+) crore/);
        const c = Number(/ratio stays at (0\.\d+)/.exec(q.prompt.text)?.[1]);
        const raise = /raises/.test(q.prompt.text);
        expect(raise, `rr ${seed}`).toBe(r2 > r1);
        expect(q.prompt.text, `rr ${seed}`).toMatch(raise ? /fall\?$/ : /rise\?$/);
        const change = Math.abs(h * mm(c, r1) - h * mm(c, r2));
        b.hit(
          raise ? 'raise' : 'lower',
          ...check(q, change, {
            'Used 1 ÷ r for both multipliers.': Math.abs(h / r1 - h / r2),
            'Worked out the change in deposits only.': change / (1 + c),
            'Left the currency ratio out of the bottom of the multiplier.': Math.abs((h * (1 + c)) / r1 - (h * (1 + c)) / r2),
            'Gave the new money supply instead of the change.': h * mm(c, r2),
            'Gave only the change in reserves banks must hold on the old deposits.': (Math.abs(r2 - r1) * h) / (c + r1),
          }, 0, `rr ${seed}`),
        );
      },
    );
  });

  it('excess reserves, H for a target, and the currency ratio (level and change), every slip', () => {
    const C = 'Currency–deposit ratio (c)';
    const exSlips = (c: number, rr: number, e: number): Model => ({
      'Left out the excess reserves.': mm(c, rr),
      'Used 1 ÷ r, leaving out currency with the public.': 1 / (rr + e),
      'Used 1 ÷ required ratio only.': 1 / rr,
      'Left the currency ratio out of the bottom.': (1 + c) / (rr + e),
      'Left the 1 + c out of the top.': 1 / (c + rr + e),
    });
    sweep(Object.keys(exSlips(0.2, 0.1, 0.01)), (seed, b) => {
      const q = build('E18.excess-reserves-multiplier', seed);
      const [c, rr, e] = [cell(q, C), cell(q, 'Required reserve ratio'), cell(q, 'Excess reserve ratio (reserves kept above the requirement)')];
      b.hit(...check(q, mm(c, rr + e), exSlips(c, rr, e), 2, `excess ${seed}`));
    });
    const hSlips = (m: number, c: number, r: number): Model => ({
      'Used 1 ÷ r as the multiplier.': m * r,
      'Left out the 1 + c.': m * (c + r),
      'Left the currency ratio out of the bottom of the multiplier.': (m * r) / (1 + c),
      'Multiplied money supply by the multiplier instead of dividing by it.': m * mm(c, r),
      'Divided money supply by 1 + c and left out the c + r.': m / (1 + c),
    });
    sweep(Object.keys(hSlips(1, 0.2, 0.1)), (seed, b) => {
      const q = build('E18.h-for-target-money', seed);
      const m = after(q, /reach ₹ ([\d,]+) crore/);
      const [c, r] = [cell(q, C), cell(q, 'Reserve–deposit ratio (r)')];
      b.hit(...check(q, m / mm(c, r), hSlips(m, c, r), 0, `h-for ${seed}`));
    });
    const crSlips = (cash: number, dep: number, r: number): Model => {
      const c = cash / dep;
      return {
        'Took c as currency ÷ (currency + deposits).': mm(cash / (cash + dep), r),
        'Used 1 ÷ r, leaving out the currency leak.': 1 / r,
        'Left the currency ratio out of the bottom.': (1 + c) / r,
        'Left the 1 + c out of the top.': 1 / (c + r),
      };
    };
    sweep(Object.keys(crSlips(1, 4, 0.1)), (seed, b) => {
      const q = build('E18.currency-ratio-from-balances', seed);
      const [cash, dep] = [...q.prompt.text.matchAll(/₹ ([\d,]+) crore/g)].map((x) => num(x[1]));
      const r = Number(/reserves of (0\.\d+)/.exec(q.prompt.text)?.[1]);
      b.hit(...check(q, mm(cash! / dep!, r), crSlips(cash!, dep!, r), 2, `currency ratio ${seed}`));
    });
    sweep(
      ['up', 'down', 'Used 1 ÷ r, which leaves the currency ratio out altogether.', 'Used the old currency–deposit ratio.', 'Left the currency ratio out of the bottom of the multiplier.', 'Gave deposits only, leaving out currency with the public.'],
      (seed, b) => {
        const q = build('E18.currency-ratio-change', seed);
        const h = after(q, /money is ₹ ([\d,]+) crore/);
        const r = Number(/reserves of (0\.\d+)/.exec(q.prompt.text)?.[1]);
        const m = /moves from (0\.\d+) to (0\.\d+)/.exec(q.prompt.text);
        const [c1, c2] = [Number(m?.[1]), Number(m?.[2])];
        const up = c2 > c1;
        expect(q.explanation, `cr change ${seed}`).toMatch(up ? /multiplier falls/ : /multiplier rises/);
        b.hit(
          up ? 'up' : 'down',
          ...check(q, h * mm(c2, r), {
            'Used 1 ÷ r, which leaves the currency ratio out altogether.': h / r,
            'Used the old currency–deposit ratio.': h * mm(c1, r),
            'Left the currency ratio out of the bottom of the multiplier.': (h * (1 + c2)) / r,
            'Gave deposits only, leaving out currency with the public.': h / (c2 + r),
          }, 0, `cr change ${seed}`),
        );
      },
    );
  });
});

describe('E18 examiner probe: word-option templates and rulings', () => {
  it('the inflation-target check uses the 2026–31 notification and the three-quarter rule, over every pattern', () => {
    const on = '2026-10-24';
    const [target, upper, lower] = [fact('inflationTargetCpiPct', on), fact('inflationUpperTolerancePct', on), fact('inflationLowerTolerancePct', on)];
    expect(factEntry('inflationTargetCpiPct', on).from).toBe('2026-04-01');
    sweep(['above3', 'below3', 'above2', 'inBand', 'aboveSplit'], (seed, b) => {
      const q = build('E18.inflation-target-check', seed);
      expect(q.prompt.text).toContain(`For the five years from 1 April 2026 to 31 March 2031, the Central Government has set the inflation target at ${target}% CPI inflation, with an upper tolerance level of ${upper}% and a lower tolerance level of ${lower}% (notified with effect from 1 April 2026`);
      const qs = (q.prompt.tables?.[0]?.rows ?? []).map((r) => Number((r[1] ?? '').replace('%', '')));
      expect(qs).toHaveLength(4);
      let miss = false;
      for (let i = 0; i + 2 < 4; i++) {
        const run = qs.slice(i, i + 3);
        if (run.every((x) => x > upper) || run.every((x) => x < lower)) miss = true;
      }
      expect(answerText(q).startsWith(miss ? 'Yes: the RBI must report to the Central Government' : 'No:'), `seed ${seed}`).toBe(true);
      const above = qs.filter((x) => x > upper).length;
      const below = qs.filter((x) => x < lower).length;
      if (below === 3) b.hit('below3');
      else if (above === 3 && miss) b.hit('above3');
      else if (above === 3) b.hit('aboveSplit');
      else if (above === 2) b.hit('above2');
      else if (above === 0 && below === 0 && qs.every((x) => x > target)) b.hit('inBand');
      else throw new Error(`unexpected pattern ${qs.join(', ')} at seed ${seed}`);
    });
  });

  it('policy packages: both goals, every set one-way or visibly mixed, never both moves of one instrument', () => {
    const MOVES = [
      ['cut the repo rate', 'raise the repo rate'],
      ['lower the cash reserve ratio', 'raise the cash reserve ratio'],
      ['buy government securities in the open market', 'sell government securities in the open market'],
      ['lower the statutory liquidity ratio', 'raise the statutory liquidity ratio'],
      ['lower the standing deposit facility rate', 'raise the standing deposit facility rate'],
    ];
    const eases = (a: string) => MOVES.some(([e]) => e === a);
    sweep(['expand', 'contract'], (seed, b) => {
      const q = build('E18.policy-package', seed);
      const expand = /revive|support growth|cheaper and more plentiful/.test(q.prompt.text);
      b.hit(expand ? 'expand' : 'contract');
      for (const o of q.options) {
        const acts = o.text.split('; ');
        expect(acts.every((a) => MOVES.flat().includes(a)), o.text).toBe(true);
        for (const [e, t] of MOVES) expect(acts.includes(e!) && acts.includes(t!), `seed ${seed}: ${o.text}`).toBe(false);
        expect(acts.every((a) => eases(a) === expand), `seed ${seed}: ${o.text}`).toBe(o.id === q.answer);
      }
      expect(q.errors.map((e) => e.mistake).join(' ')).not.toMatch(/\ba expansionary/);
    });
  });

  it('no question presents the fixed-rate reverse repo rate as a lever moved up or down; the corridor floor is the SDF rate', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 120; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const all = [q.prompt.text, ...q.options.map((o) => o.text), q.explanation, ...q.errors.map((e) => `${e.mistake} ${e.why}`)].join(' ');
        expect(all, `${t.id} seed ${seed}`).not.toMatch(/(raise|raises|raising|lower|lowers|lowering|cut|cuts) the reverse repo rate/i);
        if (/liquidity corridor/.test(q.prompt.text)) expect(answerText(q)).toMatch(/standing deposit facility rate.*is the floor/);
      }
    }
  });

  it('every bank item and every instrument move is reachable', () => {
    const distinctAnswers: [string, number][] = [
      ['E18.who-creates-money', 5],
      ['E18.measure-first-includes', 5],
      ['E18.instrument-meaning', 14],
      ['E18.new-monetary-aggregates', 12],
      ['E18.crypto-cbdc-terms', 14],
      ['E18.determinant-effect', 6],
      ['E18.mpc-make-up', 4],
      ['E18.transmission-next-link', 5],
      ['E18.cbdc-or-crypto', 4],
      ['E18.instrument-for-situation', 6],
      ['E18.transmission-channel', 5],
      ['E18.framework-roles', 6],
      ['E18.instrument-effect', 12],
    ];
    for (const [id, n] of distinctAnswers) {
      const want = Array.from({ length: n }, (_, i) => String(i));
      const seen = new Set<string>();
      sweep(want, (seed, b) => {
        seen.add(answerText(build(id, seed)));
        b.hit(...Array.from({ length: seen.size }, (_, i) => String(i)));
      });
      expect(seen.size, id).toBe(n);
    }
    const markers = ['raises the repo rate', 'lowers the repo rate', 'raises the standing deposit facility rate', 'lowers the standing deposit facility rate', 'raises the cash reserve ratio', 'lowers the cash reserve ratio', 'raises the statutory liquidity ratio', 'lowers the statutory liquidity ratio', 'raises the marginal standing facility rate', 'lowers the marginal standing facility rate', 'sells government securities', 'buys government securities'];
    sweep(markers, (seed, b) => {
      const q = build('E18.instrument-effect', seed);
      const m = markers.find((x) => q.prompt.text.includes(x));
      expect(m, q.prompt.text).toBeDefined();
      const tighten = /^(raises|sells)/.test(m ?? '');
      expect(answerText(q)).toMatch(tighten ? /^Liquidity tightens/ : /^Liquidity eases/);
      b.hit(m!);
    });
  });

  it('liquidity and broad-money items never say an instrument was “placed” in a measure', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const q = build('E18.measure-first-includes', seed);
      if (/most liquid|least liquid|called broad money/.test(q.prompt.text)) {
        expect(q.errors.map((e) => e.mistake).join(' '), `seed ${seed}`).not.toMatch(/Placed it/);
      }
    }
  });

  it('quantitative and qualitative: both questions, every instrument in each class is offered as the answer', () => {
    const quant = ['Cash reserve ratio', 'Statutory liquidity ratio', 'Repo rate', 'Open market operations', 'Marginal standing facility rate', 'Bank rate'];
    const qual = ['Margin requirements on loans against goods', 'Moral suasion', 'Credit rationing', 'Direct action against a bank', 'Selective credit controls'];
    sweep([...quant.map((x) => `quant:${x}`), ...qual.map((x) => `qual:${x}`)], (seed, b) => {
      const q = build('E18.quantitative-or-qualitative', seed);
      const askQual = /qualitative \(selective\)/.test(q.prompt.text);
      const [pool, other] = askQual ? [qual, quant] : [quant, qual];
      expect(pool).toContain(answerText(q));
      for (const o of q.options) if (o.id !== q.answer) expect(other).toContain(o.text);
      b.hit(`${askQual ? 'qual' : 'quant'}:${answerText(q)}`);
    });
  });
});
