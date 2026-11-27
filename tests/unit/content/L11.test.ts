import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L11';
import { CONTRACT_KEY, CONTRACT_SCENARIOS, CONTRACT_TF, CONTRACT_TF_KEY, IS_SALE, SALE_TF, SALE_TF_KEY, WHICH, WHICH_KEY, WHICH_SCENARIOS } from '@/generators/L/L11.formation';
import { GOODS_KEY, GOODS_SCENARIOS, GOODS_TF, GOODS_TF_KEY, KIND, KIND_KEY, KIND_SCENARIOS, KIND_TF, KIND_TF_KEY } from '@/generators/L/L11.goods';
import { HIRE_KEY, HIRE_SCENARIOS, HIRE_TF, HIRE_TF_KEY } from '@/generators/L/L11.hire';
import { EFFECT, PERISH_KEY, PERISH_SCENARIOS, PERISH_TF, PERISH_TF_KEY } from '@/generators/L/L11.perishing';
import { ROUTE, ROUTE_KEY, ROUTE_SCENARIOS } from '@/generators/L/L11.price';
import { DELIVERY_KEY, DELIVERY_SCENARIOS, TERMS_TF, TERMS_TF_KEY } from '@/generators/L/L11.terms';
import { datesIn, fill, pickVars, readBack, rupees, rupeesIn, type McqScenario, type TfEntry } from '@/generators/L/L11.shared';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L11.mcq-contract-of-sale', 'mcq', 'easy', 'c1'],
  ['L11.tf-contract-of-sale', 'tf', 'easy', 'c1'],
  ['L11.mcq-sale-or-agreement', 'mcq', 'easy', 'c2'],
  ['L11.tf-sale-agreement', 'tf', 'medium', 'c2'],
  ['L11.long-sale-note', 'long', 'medium', 'c2'],
  ['L11.mcq-goods', 'mcq', 'easy', 'c3'],
  ['L11.tf-goods', 'tf', 'medium', 'c3'],
  ['L11.mcq-goods-kind', 'mcq', 'easy', 'c4'],
  ['L11.tf-goods-kind', 'tf', 'medium', 'c4'],
  ['L11.mcq-hire', 'mcq', 'medium', 'c5'],
  ['L11.set-hire-default', 'set', 'complex', 'c5'],
  ['L11.mcq-price-route', 'mcq', 'medium', 'c6'],
  ['L11.num-price', 'numeric', 'easy', 'c6'],
  ['L11.num-valuation', 'numeric', 'medium', 'c6'],
  ['L11.long-price-case', 'long', 'complex', 'c6'],
  ['L11.mcq-perishing', 'mcq', 'complex', 'c7'],
  ['L11.tf-perishing', 'tf', 'medium', 'c7'],
  ['L11.set-perishing', 'set', 'complex', 'c7'],
  ['L11.long-perishing-case', 'long', 'complex', 'c7'],
  ['L11.mcq-delivery', 'mcq', 'easy', 'c8'],
  ['L11.tf-terms', 'tf', 'easy', 'c8'],
];

const BANKS: [McqScenario[], Record<string, string>][] = [
  [CONTRACT_SCENARIOS, CONTRACT_KEY],
  [WHICH_SCENARIOS, WHICH_KEY],
  [GOODS_SCENARIOS, GOODS_KEY],
  [KIND_SCENARIOS, KIND_KEY],
  [HIRE_SCENARIOS, HIRE_KEY],
  [ROUTE_SCENARIOS, ROUTE_KEY],
  [PERISH_SCENARIOS, PERISH_KEY],
  [DELIVERY_SCENARIOS, DELIVERY_KEY],
];

const TF_BANKS: [TfEntry[], Record<string, boolean>][] = [
  [CONTRACT_TF, CONTRACT_TF_KEY],
  [SALE_TF, SALE_TF_KEY],
  [GOODS_TF, GOODS_TF_KEY],
  [KIND_TF, KIND_TF_KEY],
  [HIRE_TF, HIRE_TF_KEY],
  [PERISH_TF, PERISH_TF_KEY],
  [TERMS_TF, TERMS_TF_KEY],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

const optionOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

describe('L11 formation of the contract generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L11']);
    }
  });

  it('uses the kinds the plan asks for, at every difficulty', () => {
    for (const kind of ['mcq', 'tf', 'set', 'long', 'numeric'] as const) expect(templates.some((t) => t.kind === kind), kind).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(5);
  });

  it('all L11 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(buildQuestion(t, seed).question.prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.id.endsWith('note') ? 3 : 12);
    }
  });

  it('every bank key agrees with its bank, and each wrong option differs from the answer', () => {
    for (const [bank, key] of BANKS) {
      for (const s of bank) {
        expect(key[s.id], s.id).toBe(s.answer);
        expect(s.wrong, s.id).toHaveLength(3);
        expect(s.wrong.filter((e) => e.key === true), s.id).toHaveLength(1);
        expect(s.wrong.map((e) => e.value), s.id).not.toContain(s.answer);
      }
    }
    for (const [bank, key] of TF_BANKS) {
      for (const e of bank) expect(key[e.id], e.id).toBe(e.answer);
      expect(new Set(bank.map((e) => e.answer)).size).toBe(2);
    }
  });

  it('each bank entry reads back as itself and as no other entry', () => {
    const v = pickVars(makeRng('L11-readback'));
    for (const [bank] of BANKS) {
      for (const s of bank) expect(bank.filter((x) => readBack(x.text, fill(s.text, v)) !== null).map((x) => x.id)).toEqual([s.id]);
    }
    for (const [bank] of TF_BANKS) {
      for (const e of bank) expect(bank.filter((x) => readBack(x.text, fill(e.text, v)) !== null).map((x) => x.id)).toEqual([e.id]);
    }
  });

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const seed of [3, 7, 11]) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
      }
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.errors.every((e) => e.value !== q.answer), t.id).toBe(true);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options and mark the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.find((e) => e.key === true);
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
      }
    }
  });

  it('set items are markable with their own answers and add up to the set marks', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [2, 5, 9]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        expect(q.items.reduce((s, i) => s + i.marks, 0), t.id).toBe(q.marks);
        for (const item of q.items) {
          const r =
            item.kind === 'mcq'
              ? mark(item, { kind: 'mcq', option: item.answer })
              : item.kind === 'numeric'
                ? mark(item, { kind: 'numeric', text: String(item.answer) })
                : item.kind === 'tf'
                  ? mark(item, { kind: 'tf', value: item.answer })
                  : null;
          expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
        }
      }
    }
  });

  it('case-style long answers follow the house pattern', () => {
    for (const id of ['L11.long-price-case', 'L11.long-perishing-case']) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build<LongQuestion>(id, seed);
        const heads = q.steps.map((s) => /^(Provision|Facts applied|Conclusion|Variation conclusion|Variation):/.exec(s.text)?.[1]);
        expect(heads, id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks), id).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/\(b\) What would your answer be if/);
        expect(q.explanation, id).toMatch(/ On the changed facts: /);
      }
    }
  });

  it('every question states the Act and cites sections only as "Section N(x)"', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions, t.id).toContain('Answer under the Sale of Goods Act, 1930.');
        for (const s of visibleStrings(q)) {
          expect(s, t.id).not.toMatch(/\b[Ss]ec\.|\bs\.\s?\d|\bss\.\s?\d|§/);
          expect(s, t.id).not.toMatch(/Sections? \d+\s?\(\w+\)\s?\(/);
        }
      }
    }
  });

  it('no learner-facing text names a case, a source or an unfilled token', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/ v\. | vs\.? |study material|textbook|publisher|the book\b|\{\w+\}/i);
        }
      }
    }
  });

  it('the key tables give the settled answers', () => {
    // A contract of sale needs a price in money: both exchanges and gifts are refused.
    expect(CONTRACT_KEY.barter).toBe(IS_SALE.noPrice);
    expect(CONTRACT_KEY.gift).toBe(IS_SALE.noPrice);
    expect(CONTRACT_KEY['part-owner']).toBe(IS_SALE.yes);
    expect(WHICH_KEY.now).toBe(WHICH.sale);
    expect(KIND_KEY.marked).toBe(KIND.ascertained);
  });
});

describe('L11 hand-worked checks', () => {
  it('the price follows the printed manner or the course of dealing', () => {
    let formula = 0;
    let dealing = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('L11.num-price', seed);
      const t = q.prompt.text;
      const qty = Number(/ ([\d,]+) (?:quintals|bales)/.exec(t)?.[1]?.replace(/,/g, ''));
      if (/less ₹/.test(t)) {
        formula++;
        const [off, early, late] = rupeesIn(t);
        expect(q.answer).toBe(qty * ((late ?? 0) - (off ?? 0)));
        expect(q.errors.find((e) => e.key === true)?.value).toBe(qty * ((early ?? 0) - (off ?? 0)));
      } else {
        dealing++;
        const pct = Number(/less (\d+)%/.exec(t)?.[1]);
        const [list] = rupeesIn(t);
        expect(q.answer).toBeCloseTo((qty * (list ?? 0) * (100 - pct)) / 100, 6);
        expect(q.errors.find((e) => e.key === true)?.value).toBe(qty * (list ?? 0));
      }
      expect(Number.isInteger(q.answer)).toBe(true);
    }
    expect(formula).toBeGreaterThan(10);
    expect(dealing).toBeGreaterThan(10);
    // Hand-worked: 200 quintals at a rate of ₹ 5,000 less ₹ 100.
    expect(200 * (5000 - 100)).toBe(980000);
  });

  it('a failed valuation charges only the goods delivered and appropriated, at the reasonable price', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<NumericQuestion>('L11.num-valuation', seed);
      const part = Number(/ delivered ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const qty = Number(/ agreed to sell ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const [asked, fair] = rupeesIn(q.prompt.text);
      expect(asked).toBeGreaterThan(fair ?? 0);
      expect(part).toBeLessThan(qty);
      expect(q.answer).toBe(part * (fair ?? 0));
      expect(q.errors.find((e) => e.key === true)?.value).toBe(qty * (fair ?? 0));
    }
    expect(ROUTE_KEY['valuer-part']).toBe(ROUTE.part);
    expect(ROUTE_KEY['valuer-none']).toBe(ROUTE.avoided);
    expect(ROUTE_KEY['valuer-fault']).toBe(ROUTE.damages);
  });

  it('the price case reaches the reasonable price of the goods delivered, and each variation its own provision', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('L11.long-price-case', seed);
      const part = Number(/ delivered ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const [fair] = rupeesIn(q.prompt.text);
      expect(q.steps[2]?.text).toContain(rupees(part * (fair ?? 0)));
      seen.add(/would not allow/.test(q.prompt.text) ? 'fault' : 'silent');
      expect(q.steps[3]?.text).toMatch(/would not allow/.test(q.prompt.text) ? /Section 10\(2\)/ : /Section 9\(2\)/);
    }
    expect(seen.size).toBe(2);
  });

  it('hire purchase: the owner keeps the down payment and the instalments paid', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L11.set-hire-default', seed);
      const [down, inst] = rupeesIn(q.prompt.text);
      const paid = Number(/ and (\d+) instalments, and then/.exec(q.prompt.text)?.[1]);
      const total = Number(/ and (\d+) monthly instalments/.exec(q.prompt.text)?.[1]);
      expect(paid).toBeLessThan(total);
      const b = q.items[1];
      if (b?.kind !== 'numeric') throw new Error('kind');
      expect(b.answer).toBe((down ?? 0) + paid * (inst ?? 0));
      expect(b.errors.find((e) => e.key === true)?.value).toBe(paid * (inst ?? 0));
    }
  });

  it('the perishing bank applies Sections 7 and 8 to specific goods only, and only without knowledge or fault', () => {
    expect(PERISH_KEY['s7-fire']).toBe(EFFECT.void);
    expect(PERISH_KEY['s7-known']).toBe(EFFECT.sellerLiable);
    expect(PERISH_KEY['s8-accident']).toBe(EFFECT.avoided);
    expect(PERISH_KEY['s8-fault']).toBe(EFFECT.sellerLiable);
    expect(PERISH_KEY.passed).toBe(EFFECT.buyerPays);
    expect(PERISH_KEY.generic).toBe(EFFECT.sellerLiable);
  });

  it('the perishing set returns the advance and no damages, and dates run contract, flood, passing', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L11.set-perishing', seed);
      const [price, advance] = rupeesIn(q.prompt.text);
      const [made, pass, flood] = datesIn(q.prompt.text);
      expect(made).toBeLessThan(flood ?? 0);
      expect(flood).toBeLessThan(pass ?? 0);
      expect(advance).toBeLessThan(price ?? 0);
      const b = q.items[1];
      if (b?.kind !== 'numeric') throw new Error('kind');
      expect(b.answer).toBe(advance);
    }
  });

  it('the perishing case gives Section 7 or Section 8 on the right order of dates', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('L11.long-perishing-case', seed);
      const [first, second] = datesIn(q.prompt.text);
      if (/Unknown to /.test(q.prompt.text)) {
        seen.add('s7');
        expect(second).toBeLessThan(first ?? 0);
        expect(q.steps[0]?.text).toMatch(/Section 7/);
      } else {
        seen.add('s8');
        expect(first).toBeLessThan(second ?? 0);
        expect(q.steps[0]?.text).toMatch(/Section 8/);
      }
    }
    expect(seen.size).toBe(2);
    expect(optionOf(build<McqQuestion>('L11.mcq-perishing', 1))).toBeDefined();
  });
});
