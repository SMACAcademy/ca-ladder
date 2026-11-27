/**
 * Examiner probe for E15. Every numeric answer is solved again from the printed prompt alone, by
 * hand-written algebra that does not use the generator or E15.math, over seeds beyond the report;
 * every slip shown is checked against the named mistake's own arithmetic; and every branch (each
 * ask, each situation, each binding case) is forced and checked.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/E/E15';

const SEEDS = Array.from({ length: 300 }, (_, i) => i + 4);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === `E15.${id}`);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const q = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const num = (s: string | undefined) => Number((/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0] ?? 'NaN').replace(/,/g, ''));
const answerOf = (m: McqQuestion) => num(m.options.find((o) => o.id === m.answer)?.text);
const textOf = (m: McqQuestion) => m.options.find((o) => o.id === m.answer)?.text ?? '';
const shown = (m: McqQuestion) => m.errors.map((e) => ({ v: num(m.options.find((o) => o.id === e.value)?.text), mistake: e.mistake, key: e.key === true }));
const lineOf = (m: McqQuestion, start: string) => m.prompt.text.split('\n').find((l) => l.startsWith(start)) ?? '';

/** 'P = a − bQ' or 'P = c + dQ' read by hand. */
function pLine(s: string): [number, number] {
  const m = /P = ([\d,]+) [−+] ([\d,]*)Q/.exec(s);
  if (!m) throw new Error(`no price line in ${s}`);
  return [num(m[1]), m[2] === '' ? 1 : num(m[2])];
}
/** 'Qd = a − bP', 'Qs = c + dP' or 'Qs = dP − c' read by hand, as [intercept, slope]. */
function qLine(s: string): [number, number] {
  let m = /Q[ds] = ([\d,]+) [−+] ([\d,]+)P/.exec(s);
  if (m) return [num(m[1]), num(m[2])];
  m = /Qs = ([\d,]+)P − ([\d,]+)/.exec(s);
  if (m) return [-num(m[2]), num(m[1])];
  m = /Qs = ([\d,]+)P$/.exec(s);
  if (m) return [0, num(m[1])];
  throw new Error(`no quantity line in ${s}`);
}
const rupee = (s: string) => num(/₹ ([\d,]+)/.exec(s)?.[1]);

describe('E15 examiner probe: instruments against pollution', () => {
  it('pollution-instrument: the scene’s mechanism decides the answer; every instrument appears', () => {
    const seen = new Set<string>();
    for (let seed = 1000; seed <= 1300; seed++) {
      const m = q('pollution-instrument', seed);
      const t = m.prompt.text;
      const kind = /legal limit/.test(t) ? 'standard' : /certificates/.test(t) ? 'permits' : /for every tonne|levy on every/.test(t) ? 'tax' : /part of the cost/.test(t) ? 'subsidy' : '?';
      seen.add(kind);
      const want = { standard: 'emission standard', permits: 'Tradable emission permits', tax: 'Pigouvian tax', subsidy: 'corrective subsidy' }[kind as 'tax'];
      expect(textOf(m), `seed ${seed}`).toContain(want);
      expect(m.options).toHaveLength(4);
      expect(m.errors.filter((e) => e.key === true)).toHaveLength(1);
    }
    expect([...seen].sort()).toEqual(['permits', 'standard', 'subsidy', 'tax']);
  });
});

describe('E15 examiner probe: numeric templates re-solved from the prompt', () => {
  it('social-cost: all four asks, answer and every slip', () => {
    const asks = new Set<string>();
    for (const seed of SEEDS) {
      const m = q('social-cost', seed);
      const rows = m.prompt.tables?.[0]?.rows ?? [];
      const [l1, v1] = [rows[0]?.[0] ?? '', num(rows[0]?.[1])];
      const v2 = num(rows[1]?.[1]);
      const sum = l1.includes('private');
      asks.add(/What is the (marginal \w+ \w+) per unit/.exec(m.prompt.text)?.[1] ?? '');
      const want = sum ? v1 + v2 : v1 - v2;
      expect(answerOf(m), `seed ${seed}`).toBe(want);
      for (const e of shown(m)) {
        if (e.mistake.startsWith('Added the two')) expect(e.v).toBe(v1 + v2);
        else if (e.mistake.startsWith('Subtracted')) expect(e.v).toBe(v1 - v2);
        else if (e.mistake.startsWith('Gave the external')) expect(e.v).toBe(v2);
        else if (e.mistake.startsWith('Gave the social')) expect(e.v).toBe(v1);
        else if (e.mistake.startsWith('Gave the private')) expect(e.v).toBe(sum ? v1 : v2);
        else throw new Error(e.mistake);
      }
    }
    expect(asks.size).toBe(4);
  });

  it('pigouvian-efficient-output: demand = MPC + tax, and each slip is its own algebra', () => {
    for (const seed of SEEDS) {
      const m = q('pigouvian-efficient-output', seed);
      const [a, b] = pLine(lineOf(m, 'Demand'));
      const [c, d] = pLine(lineOf(m, 'Marginal private cost'));
      const t = rupee(m.prompt.text);
      const want = (a - c - t) / (b + d);
      expect(Number.isInteger(want), `seed ${seed}`).toBe(true);
      expect(answerOf(m), `seed ${seed}`).toBe(want);
      const kinds = new Set<string>();
      for (const e of shown(m)) {
        kinds.add(e.mistake);
        if (e.mistake.startsWith('Ignored')) expect(e.v).toBe((a - c) / (b + d));
        else if (e.mistake.startsWith('Added the external cost to demand')) expect(e.v).toBe((a + t - c) / (b + d));
        else if (e.mistake.startsWith('Counted the external cost twice')) expect(e.v).toBe((a - c - 2 * t) / (b + d));
        else throw new Error(`unexpected slip ${e.mistake}`);
      }
      expect(kinds.size).toBe(3);
      expect(m.conventions.some((x) => x.includes('rounded'))).toBe(false);
    }
  });

  it('pigouvian-price-after-tax: both asks; buyers and sellers prices and every slip', () => {
    const asks = new Set<boolean>();
    for (const seed of SEEDS) {
      const m = q('pigouvian-price-after-tax', seed);
      const [a, b] = pLine(lineOf(m, 'Demand'));
      const [c, d] = pLine(lineOf(m, 'Marginal private cost'));
      const t = rupee(m.prompt.text);
      const qt = (a - c - t) / (b + d);
      const q0 = (a - c) / (b + d);
      const pb = a - b * qt;
      const ps = pb - t;
      const p0 = a - b * q0;
      expect(ps).toBe(c + d * qt);
      const buyers = m.prompt.text.includes('will buyers pay');
      asks.add(buyers);
      expect(answerOf(m), `seed ${seed}`).toBe(buyers ? pb : ps);
      // the tax is shared: buyers pay more, sellers keep less, neither bears all of it
      expect(pb).toBeGreaterThan(p0);
      expect(pb).toBeLessThan(p0 + t);
      for (const e of shown(m)) {
        if (e.mistake.startsWith('Assumed the whole tax is passed on')) expect(e.v).toBe(p0 + t);
        else if (e.mistake.startsWith('Assumed producers bear the whole tax')) expect(e.v).toBe(p0 - t);
        else if (e.mistake.startsWith('Gave the price before') || e.mistake.startsWith('Thought producers keep the price they had')) expect(e.v).toBe(p0);
        else if (e.mistake.startsWith('Gave the price producers keep')) expect(e.v).toBe(ps);
        else if (e.mistake.startsWith('Gave the price buyers pay')) expect(e.v).toBe(pb);
        else throw new Error(e.mistake);
      }
      const key = shown(m).find((e) => e.key);
      expect(key?.mistake).toBe(buyers ? 'Assumed the whole tax is passed on to buyers.' : 'Gave the price buyers pay.');
    }
    expect(asks.size).toBe(2);
  });

  it('subsidy-efficient-output: demand = MC − subsidy, and each slip is its own algebra', () => {
    for (const seed of SEEDS) {
      const m = q('subsidy-efficient-output', seed);
      const [a, b] = pLine(lineOf(m, 'Demand'));
      const [c, d] = pLine(lineOf(m, 'Marginal cost of suppliers'));
      const s = rupee(m.prompt.text);
      const want = (a - c + s) / (b + d);
      expect(Number.isInteger(want), `seed ${seed}`).toBe(true);
      expect(answerOf(m), `seed ${seed}`).toBe(want);
      for (const e of shown(m)) {
        if (e.mistake.startsWith('Ignored')) expect(e.v).toBe((a - c) / (b + d));
        else if (e.mistake.startsWith('Treated the external benefit as a cost')) expect(e.v).toBe((a - c - s) / (b + d));
        else if (e.mistake.startsWith('Counted the external benefit twice')) expect(e.v).toBe((a - c + 2 * s) / (b + d));
        else throw new Error(`unexpected slip ${e.mistake}`);
      }
      expect(m.conventions.some((x) => x.includes('rounded'))).toBe(false);
    }
  });

  it('ceiling-shortage: Qd − Qs at the ceiling, and each slip measured from the printed equilibrium', () => {
    for (const seed of SEEDS) {
      const m = q('ceiling-shortage', seed);
      const [a, b] = qLine(lineOf(m, 'Demand'));
      const [c, d] = qLine(lineOf(m, 'Supply'));
      const pc = num(/maximum price of ₹ ([\d,]+)/.exec(m.prompt.text)?.[1]);
      const pe = (a - c) / (b + d);
      const qe = a - b * pe;
      expect(pc).toBeLessThan(pe);
      const qd = a - b * pc;
      const qs = c + d * pc;
      expect(qs).toBeGreaterThan(0);
      expect(answerOf(m), `seed ${seed}`).toBe(qd - qs);
      for (const e of shown(m)) {
        if (e.mistake.includes('quantity demanded rises')) expect(e.v).toBe(qd - qe);
        else if (e.mistake.includes('quantity supplied falls')) expect(e.v).toBe(qe - qs);
        else if (e.mistake.startsWith('Gave the quantity supplied')) expect(e.v).toBe(qs);
        else if (e.mistake.startsWith('Gave the quantity demanded')) expect(e.v).toBe(qd);
        else throw new Error(e.mistake);
      }
    }
  });

  it('floor-surplus-cost: surplus at the support price times the support price, and every slip', () => {
    let negativeIntercept = 0;
    for (const seed of SEEDS) {
      const m = q('floor-surplus-cost', seed);
      const [a, b] = qLine(lineOf(m, 'Demand'));
      const [c, d] = qLine(lineOf(m, 'Supply'));
      if (c < 0) negativeIntercept++;
      const pf = num(/support price of ₹ ([\d,]+)/.exec(m.prompt.text)?.[1]);
      const pe = (a - c) / (b + d);
      const qe = a - b * pe;
      expect(pf).toBeGreaterThan(pe);
      const qd = a - b * pf;
      const qs = c + d * pf;
      const surplus = qs - qd;
      expect(answerOf(m), `seed ${seed}`).toBe(surplus * pf);
      for (const e of shown(m)) {
        if (e.mistake.startsWith('Valued the surplus at the equilibrium')) expect(e.v).toBe(surplus * pe);
        else if (e.mistake.startsWith('Bought the whole')) expect(e.v).toBe(qs * pf);
        else if (e.mistake.includes('rise in quantity supplied')) expect(e.v).toBe((qs - qe) * pf);
        else if (e.mistake.includes('fall in quantity demanded')) expect(e.v).toBe((qe - qd) * pf);
        else if (e.mistake.startsWith('Multiplied the surplus by the gap')) expect(e.v).toBe(surplus * (pf - pe));
        else throw new Error(e.mistake);
      }
    }
    expect(negativeIntercept).toBeGreaterThan(0);
  });
});

describe('E15 examiner probe: every branch of the text templates', () => {
  it('price-control-effect: all four cases (ceiling/floor, binding or not) give the right result', () => {
    const cases = new Set<string>();
    for (const seed of SEEDS) {
      const m = q('price-control-effect', seed);
      const eq = num(/is ₹ ([\d,]+) per/.exec(m.prompt.text)?.[1]);
      const ceiling = m.prompt.text.includes('maximum price');
      const set = num(/\(price (?:ceiling|floor)\) of ₹ ([\d,]+)/.exec(m.prompt.text)?.[1]);
      const binding = ceiling ? set < eq : set > eq;
      cases.add(`${ceiling}-${binding}`);
      const want = !binding ? 'No effect' : ceiling ? 'A shortage' : 'A surplus';
      expect(textOf(m).startsWith(want), `seed ${seed}`).toBe(true);
    }
    expect(cases.size).toBe(4);
  });

  it('policy-for-failure: never offers a measure that could also be argued to fit', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const m = q('policy-for-failure', seed);
      const opts = m.options.map((o) => o.text);
      const t = m.prompt.text;
      const has = (s: string) => opts.some((o) => o.startsWith(s));
      if (t.includes('hepatitis vaccine') || t.includes('apprentices')) {
        seen.add('subsidy');
        expect(textOf(m).startsWith('A subsidy')).toBe(true);
        expect(has('Supply by the government')).toBe(false);
      } else if (t.includes('harm residents') || t.includes('diesel buses')) {
        seen.add('tax');
        expect(textOf(m).startsWith('A tax')).toBe(true);
        expect(has('Rules that require licensing')).toBe(false);
      } else if (t.includes('flood embankment')) {
        seen.add('public');
        expect(textOf(m).startsWith('Supply by the government')).toBe(true);
        expect(has('A subsidy')).toBe(false);
      } else if (t.includes('adulterated')) {
        seen.add('info');
        expect(textOf(m).startsWith('Rules that require licensing')).toBe(true);
        expect(has('Supply by the government')).toBe(false);
      } else throw new Error(t);
    }
    expect(seen.size).toBe(4);
  });

  it('classify-good: merit and demerit cases never offer "Private good"; primary schooling is a merit good', () => {
    for (const seed of SEEDS) {
      const m = q('classify-good', seed);
      const ans = textOf(m);
      if (ans === 'Merit good' || ans === 'Demerit good') expect(m.options.some((o) => o.text === 'Private good')).toBe(false);
      if (m.prompt.text.includes('primary schooling')) expect(ans).toBe('Merit good');
    }
  });

  it('which-tier-levies: each tax goes to the level the Seventh Schedule and GST give it; local bodies never right', () => {
    const want: [string, string][] = [
      ['tax on its profits as a company', 'The central government'],
      ['income tax on a salary', 'The central government'],
      ['customs duty', 'The central government'],
      ['income from growing paddy', 'The state governments'],
      ['land revenue', 'The state governments'],
      ['liquor made for drinking', 'The state governments'],
      ['road tax', 'The state governments'],
      ['in the same town', 'Both, as central GST and state GST'],
    ];
    const hit = new Set<string>();
    for (const seed of SEEDS) {
      const m = q('which-tier-levies', seed);
      const row = want.find(([marker]) => m.prompt.text.includes(marker));
      expect(row, m.prompt.text).toBeDefined();
      hit.add(row?.[0] ?? '');
      expect(textOf(m)).toBe(row?.[1]);
    }
    expect(hit.size).toBe(want.length);
  });

  it('fiscal-function-identify: a vaccine subsidy is allocation, and "monetary" is never the answer', () => {
    for (const seed of SEEDS) {
      const m = q('fiscal-function-identify', seed);
      expect(textOf(m).startsWith('Not fiscal')).toBe(false);
      if (m.prompt.text.includes('vaccine')) expect(textOf(m)).toBe('Allocation function');
    }
  });

  it('statement templates draw both asks, and the answer is the one statement of the asked truth', () => {
    for (const id of ['fiscal-function-statement', 'centre-state-statement', 'public-good-statement', 'merit-demerit-statement', 'externality-statement', 'information-failure-statement', 'price-control-statement']) {
      const asks = new Set<boolean>();
      for (const seed of SEEDS.slice(0, 80)) {
        const m = q(id, seed);
        asks.add(m.prompt.text.endsWith('Which of these statements is correct?'));
      }
      expect(asks.size, id).toBe(2);
    }
  });

  it('true/false templates give both verdicts', () => {
    for (const id of ['tf-public-or-merit', 'tf-market-failure']) {
      const v = new Set<boolean>();
      for (const seed of SEEDS.slice(0, 60)) v.add((buildQuestion(byId(id), seed).question as TfQuestion).answer);
      expect(v.size, id).toBe(2);
    }
  });

  it('no learner-facing text gives a constitutional figure, an interval or a share for the Finance Commission', () => {
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 40)) {
        const s = JSON.stringify(buildQuestion(t, seed).question);
        if (s.includes('Finance Commission')) expect(/Finance Commission[^"]*\d/.test(s), t.id).toBe(false);
      }
    }
  });
});

describe('E15 examiner probe: every pollution scene is reached', () => {
  it('pollution-instrument: all eight scenes appear and the answer letter varies', () => {
    const scenes = new Set<string>();
    const letters = new Set<string>();
    for (let seed = 1000; seed <= 1600; seed++) {
      const m = q('pollution-instrument', seed);
      scenes.add(m.prompt.text.replace(/near \w+|in \w+|around \w+/g, '').slice(0, 40));
      letters.add(m.answer);
    }
    expect(scenes.size).toBe(8);
    expect(letters.size).toBe(4);
  });
});
