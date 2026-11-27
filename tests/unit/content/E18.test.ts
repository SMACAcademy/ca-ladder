import { describe, expect, it } from 'vitest';
import { fact } from '@/content/facts';
import type { Difficulty, McqQuestion, OptionId } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E18';
import {
  depositsByRounds,
  depositsNoDrain,
  highPoweredNeeded,
  moneyMultiplier,
  moneySupply,
  moneySupplyByBalances,
} from '@/generators/E/E18.math';
import { ACTIONS, CHAIN, MPC, QUALITATIVE, QUANTITATIVE, TARGET, missed } from '@/generators/E/E18.theory';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, difficulty and concept, as planned. */
const PLAN: [string, Difficulty, string][] = [
  ['E18.who-creates-money', 'easy', 'c1'],
  ['E18.measure-first-includes', 'easy', 'c2'],
  ['E18.m1-m2-from-parts', 'easy', 'c2'],
  ['E18.high-powered-money', 'easy', 'c4'],
  ['E18.money-multiplier', 'easy', 'c4'],
  ['E18.deposit-multiplier', 'easy', 'c4'],
  ['E18.instrument-effect', 'easy', 'c7'],
  ['E18.instrument-meaning', 'easy', 'c7'],
  ['E18.crypto-cbdc-terms', 'easy', 'c5'],
  ['E18.quantitative-or-qualitative', 'easy', 'c6'],
  ['E18.reserve-money-sources', 'medium', 'c1'],
  ['E18.m3-from-parts', 'medium', 'c2'],
  ['E18.m4-from-parts', 'medium', 'c2'],
  ['E18.money-supply-from-h', 'medium', 'c4'],
  ['E18.multiplier-from-balances', 'medium', 'c4'],
  ['E18.determinant-effect', 'medium', 'c3'],
  ['E18.policy-package', 'medium', 'c7'],
  ['E18.mpc-make-up', 'medium', 'c8'],
  ['E18.transmission-next-link', 'medium', 'c9'],
  ['E18.cbdc-or-crypto', 'medium', 'c5'],
  ['E18.new-monetary-aggregates', 'medium', 'c2'],
  ['E18.omo-money-change', 'complex', 'c4'],
  ['E18.reserve-ratio-change', 'complex', 'c4'],
  ['E18.excess-reserves-multiplier', 'complex', 'c4'],
  ['E18.h-for-target-money', 'complex', 'c4'],
  ['E18.currency-ratio-from-balances', 'complex', 'c3'],
  ['E18.currency-ratio-change', 'complex', 'c3'],
  ['E18.instrument-for-situation', 'complex', 'c7'],
  ['E18.inflation-target-check', 'complex', 'c8'],
  ['E18.transmission-channel', 'complex', 'c9'],
  ['E18.framework-roles', 'complex', 'c6'],
];

/** Templates whose options are figures (a multiplier or an amount); the rest offer words. */
const NUMERIC = new Set([
  'E18.m1-m2-from-parts',
  'E18.high-powered-money',
  'E18.money-multiplier',
  'E18.deposit-multiplier',
  'E18.reserve-money-sources',
  'E18.m3-from-parts',
  'E18.m4-from-parts',
  'E18.money-supply-from-h',
  'E18.multiplier-from-balances',
  'E18.omo-money-change',
  'E18.reserve-ratio-change',
  'E18.excess-reserves-multiplier',
  'E18.h-for-target-money',
  'E18.currency-ratio-from-balances',
  'E18.currency-ratio-change',
]);

/** Templates that use the money multiplier with a currency leak, where 1 ÷ r is the key slip. */
const ONE_OVER_R_KEY = ['E18.money-multiplier', 'E18.money-supply-from-h', 'E18.omo-money-change', 'E18.reserve-ratio-change', 'E18.h-for-target-money', 'E18.currency-ratio-change'];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const each = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of templates) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
/** The value in the table row whose first cell is `label`. */
const cell = (q: McqQuestion, label: string) => num(q.prompt.tables?.flatMap((t) => t.rows).find((r) => r[0] === label)?.[1]);
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';

describe('E18 money supply and monetary policy generators', () => {
  it('E18 has 30 templates as planned, all one-mark MCQs', () => {
    expect(templates).toHaveLength(31);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe('mcq');
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E18');
      expect(t.marks, id).toBe(1);
    }
  });

  it('meets the Paper 4 minimums: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(templates.filter((t) => t.kind === 'mcq').length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E18 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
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
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    each((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('answer letters are spread across a to d', () => {
    for (const t of templates) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[build(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('numeric options share one format, keep the minimum gap and stay within ten times the answer', () => {
    for (const t of templates.filter((x) => NUMERIC.has(x.id))) {
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(t.id, seed);
        const kinds = new Set(q.options.map((o) => o.text.replace(/[\d,.]+/g, '#')));
        expect([...kinds], `${t.id} seed ${seed}`).toHaveLength(1);
        const answer = num(answerText(q));
        const values = q.options.map((o) => num(o.text));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) expect(Math.abs((values[i] ?? 0) - (values[j] ?? 0)), `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(gap - 1e-9);
        for (const v of values) {
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct figure does not sit in one place among the sorted options', () => {
    for (const t of templates.filter((x) => NUMERIC.has(x.id))) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = build(t.id, seed);
        const answer = num(answerText(q));
        tally[q.options.map((o) => num(o.text)).filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
    }
  });

  // ------------------------------------------------------------ the arithmetic

  it('the formula route and the balance-sheet route agree', () => {
    for (const [h, c, r] of [[50000, 0.25, 0.1], [10000, 0.2, 0.05], [72500, 0.36, 0.19]] as const) {
      expect(moneySupply(h, c, r)).toBeCloseTo(moneySupplyByBalances(h, c, r), 6);
      expect(highPoweredNeeded(moneySupply(h, c, r), c, r)).toBeCloseTo(h, 6);
    }
    expect(moneyMultiplier(0.2, 0.05)).toBeCloseTo(4.8, 10);
    expect(moneyMultiplier(0, 0.1)).toBeCloseTo(10, 10);
    expect(moneySupply(60000, 0.2, 0.1)).toBeCloseTo(240000, 6);
    expect(depositsNoDrain(20000, 0.1)).toBeCloseTo(200000, 6);
    expect(depositsByRounds(20000, 0.1)).toBeCloseTo(200000, 4);
  });

  it('measure answers add the right parts, recomputed from the table', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const m12 = build('E18.m1-m2-from-parts', seed);
      const m1 = cell(m12, 'Currency with the public') + cell(m12, 'Demand deposits with banks') + cell(m12, '‘Other’ deposits with the RBI');
      const target = /M2\?/.test(m12.prompt.text) ? m1 + cell(m12, 'Savings deposits with post office savings banks') : m1;
      expect(num(answerText(m12)), `m1-m2 seed ${seed}`).toBe(target);

      const m3 = build('E18.m3-from-parts', seed);
      expect(num(answerText(m3)), `m3 seed ${seed}`).toBe(
        cell(m3, 'Currency with the public') + cell(m3, 'Demand deposits with banks') + cell(m3, '‘Other’ deposits with the RBI') + cell(m3, 'Time deposits with banks'),
      );

      const m4 = build('E18.m4-from-parts', seed);
      const po = cell(m4, 'Total deposits with post office savings organisations (excluding National Savings Certificates)');
      const m4value = cell(m4, 'Currency with the public') + cell(m4, 'Demand deposits with banks') + cell(m4, '‘Other’ deposits with the RBI') + cell(m4, 'Time deposits with banks') + po;
      expect(num(answerText(m4)), `m4 seed ${seed}`).toBe(m4value);
      expect(num(keyText(m4)), `m4 seed ${seed}`).toBe(m4value + cell(m4, 'National Savings Certificates'));
    }
  });

  it('multiplier answers match (1 + c) ÷ (c + r), and 1 ÷ r is the key slip wherever the public holds currency', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E18.money-multiplier', seed);
      const c = cell(q, 'Currency–deposit ratio (c)');
      const r = cell(q, 'Reserve–deposit ratio (r)');
      expect(answerText(q)).toBe(moneyMultiplier(c, r).toFixed(2));
      expect(keyText(q)).toBe((1 / r).toFixed(2));

      const h = build('E18.high-powered-money', seed);
      expect(num(answerText(h))).toBe(cell(h, 'Currency held by the public') + cell(h, 'Reserves of banks (cash in hand and deposits with the RBI)'));
      expect(num(keyText(h))).toBe(cell(h, 'Reserves of banks (cash in hand and deposits with the RBI)'));

      const b = build('E18.multiplier-from-balances', seed);
      const cash = cell(b, 'Currency held by the public');
      const reserves = cell(b, 'Reserves of banks (cash in hand and deposits with the RBI)');
      expect(keyText(b)).toBe(((cash + cell(b, 'Deposits with banks')) / reserves).toFixed(2));
    }
    for (const id of ONE_OVER_R_KEY) {
      for (let seed = 1; seed <= 20; seed++) expect(build(id, seed).errors.find((e) => e.key === true)?.mistake, `${id} seed ${seed}`).toMatch(/1 ÷ r/);
    }
    for (let seed = 1; seed <= 20; seed++) {
      expect(build('E18.excess-reserves-multiplier', seed).errors.find((e) => e.key === true)?.mistake).toMatch(/excess reserves/);
      expect(build('E18.currency-ratio-from-balances', seed).errors.find((e) => e.key === true)?.mistake).toMatch(/currency ÷ \(currency \+ deposits\)/);
    }
  });

  it('money-supply and OMO answers agree with the balance-sheet route', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E18.money-supply-from-h', seed);
      const exact = moneySupplyByBalances(cell(q, 'High-powered money (H)'), cell(q, 'Currency–deposit ratio (c)'), cell(q, 'Reserve–deposit ratio (r)'));
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round(exact));
      const o = build('E18.omo-money-change', seed);
      const x = num(/worth (₹ [\d,]+ crore)/.exec(o.prompt.text)?.[1]);
      expect(num(answerText(o)), `omo seed ${seed}`).toBe(Math.round(moneySupply(x, cell(o, 'Currency–deposit ratio (c)'), cell(o, 'Reserve–deposit ratio (r)'))));
      expect(o.prompt.text).toMatch(/buys .* rise once|sells .* fall once/);
    }
  });

  it('a higher reserve ratio or currency ratio lowers money supply, and the wording says which way', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E18.reserve-ratio-change', seed);
      expect(q.prompt.text).toMatch(/raises the required reserve ratio from (0\.\d+) to (0\.\d+).*fall\?|lowers the required reserve ratio from (0\.\d+) to (0\.\d+).*rise\?/);
      const [r1, r2] = [...q.prompt.text.matchAll(/(0\.\d+)/g)].slice(0, 2).map((m) => Number(m[1]));
      expect(/raises/.test(q.prompt.text), `seed ${seed}`).toBe((r2 ?? 0) > (r1 ?? 0));
      const c = build('E18.currency-ratio-change', seed);
      const ratios = /moves from (0\.\d+) to (0\.\d+)/.exec(c.prompt.text);
      const h = num(/money is (₹ [\d,]+ crore)/.exec(c.prompt.text)?.[1]);
      const r = Number(/reserves of (0\.\d+)/.exec(c.prompt.text)?.[1]);
      const before = moneySupply(h, Number(ratios?.[1]), r);
      const after = num(answerText(c));
      expect(after < before, `seed ${seed}`).toBe(Number(ratios?.[2]) > Number(ratios?.[1]));
    }
  });

  // ------------------------------------------------------------ policy, the MPC and dated facts

  it('the MPC and inflation-target figures come from the facts module', () => {
    expect(MPC.members).toBe(fact('mpcMembers', '2026-10-24'));
    expect(MPC.appointees).toBe(fact('mpcGovernmentAppointees', '2026-10-24'));
    // The make-up names three RBI members by office; the rest are appointed by the Government.
    expect(MPC.members - MPC.appointees).toBe(3);
    expect(TARGET).toEqual({
      target: fact('inflationTargetCpiPct', '2026-04-01'),
      upper: fact('inflationUpperTolerancePct', '2026-04-01'),
      lower: fact('inflationLowerTolerancePct', '2026-04-01'),
      from: '2026-04-01',
    });
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E18.inflation-target-check', seed);
      expect(q.prompt.text).toContain('1 April 2026 to 31 March 2031');
      expect(q.prompt.text).toContain('1 April 2026,');
      expect(q.prompt.text).toContain('5 August 2016');
      const m = build('E18.mpc-make-up', seed);
      if (/make-up/.test(m.prompt.text)) expect(m.prompt.text).toContain('27 June 2016');
    }
  });

  it('the inflation-target check covers both verdicts and follows the three-quarter rule', () => {
    const verdicts = new Set<string>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = build('E18.inflation-target-check', seed);
      const qs = (q.prompt.tables?.[0]?.rows ?? []).map((r) => Number((r[1] ?? '').replace('%', '')));
      const verdict = answerText(q).split(':')[0] ?? '';
      verdicts.add(verdict);
      expect(verdict === 'Yes', `seed ${seed}`).toBe(missed(qs, TARGET.upper, TARGET.lower));
    }
    expect([...verdicts].sort()).toEqual(['No', 'Yes']);
    expect(missed([6.2, 6.4, 6.1, 5.0], 6, 2)).toBe(true);
    expect(missed([6.2, 6.4, 5.9, 6.1], 6, 2)).toBe(false);
    expect(missed([3.0, 1.8, 1.5, 1.9], 6, 2)).toBe(true);
  });

  it('policy packages are all one way, and both goals are asked', () => {
    const goals = new Set<boolean>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E18.policy-package', seed);
      const expand = /revive|support growth|cheaper and more plentiful/.test(q.prompt.text);
      goals.add(expand);
      const acts = answerText(q).split('; ').map((s) => ACTIONS.find((a) => a.text === s));
      expect(acts.every((a) => a?.easy === expand), `seed ${seed}`).toBe(true);
      expect(keyText(q).split('; ').every((s) => ACTIONS.find((a) => a.text === s)?.easy === !expand), `seed ${seed}`).toBe(true);
    }
    expect(goals.size).toBe(2);
  });

  it('instrument classes and the transmission chain are offered as taught', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build('E18.quantitative-or-qualitative', seed);
      const qual = /qualitative \(selective\)/.test(q.prompt.text);
      expect((qual ? QUALITATIVE : QUANTITATIVE).includes(answerText(q)), `seed ${seed}`).toBe(true);
      const t = build('E18.transmission-next-link', seed);
      const step = CHAIN.findIndex((s) => t.prompt.text.includes(s));
      expect(answerText(t), `seed ${seed}`).toBe(CHAIN[step + 1]);
    }
  });

  it('every instrument effect names its direction and a mechanism, with the opposite direction as the key', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build('E18.instrument-effect', seed);
      const tighten = /raises|sells/.test(q.prompt.text);
      expect(answerText(q), `seed ${seed}`).toMatch(tighten ? /^Liquidity tightens and credit contracts, because / : /^Liquidity eases and credit expands, because /);
      expect(keyText(q), `seed ${seed}`).toMatch(tighten ? /^Liquidity eases/ : /^Liquidity tightens/);
    }
  });

  it('never states a current policy rate or reserve ratio', () => {
    each((t, q, seed) => {
      const text = [q.prompt.text, ...q.conventions, ...q.options.map((o) => o.text), q.explanation].join(' ');
      expect(text, `${t.id} seed ${seed}`).not.toMatch(/(repo|reverse repo|bank|MSF|marginal standing facility) rate (is|of|at) \d/i);
      expect(text, `${t.id} seed ${seed}`).not.toMatch(/(cash reserve ratio|statutory liquidity ratio|CRR|SLR) (is|of|at) \d/i);
      expect(text, `${t.id} seed ${seed}`).not.toMatch(/\bcurrent(ly)? (repo|policy|CRR|SLR)/i);
      if (/reserve-ratio-change|money-multiplier|money-supply|omo|excess|h-for-target|currency-ratio|deposit-multiplier/.test(t.id)) {
        expect(q.prompt.text, `${t.id} seed ${seed}`).toMatch(/imaginary economy|banking system|in a bank/);
      }
    });
  });
});
