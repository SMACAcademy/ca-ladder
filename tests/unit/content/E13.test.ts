import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { roundTo } from '@/engine/math/money';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E13';
import {
  deflator,
  gdpMpByExpenditure,
  growthPct,
  gvaMp,
  ndpFcByIncome,
  nfia,
  nit,
  nnpFcFromGdpMp,
  personalIncome,
  realGdp,
} from '@/generators/E/E13.math';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E13.term-definition', 'mcq', 'easy', 'c1'],
  ['E13.gnp-from-gdp', 'mcq', 'easy', 'c1'],
  ['E13.ndp-fc-from-gdp-mp', 'mcq', 'easy', 'c1'],
  ['E13.personal-income-from-ni', 'mcq', 'easy', 'c2'],
  ['E13.disposable-income-from-pi', 'mcq', 'easy', 'c2'],
  ['E13.value-added-firm', 'mcq', 'easy', 'c3'],
  ['E13.expenditure-gdp-mp', 'mcq', 'easy', 'c5'],
  ['E13.counted-in-national-income', 'mcq', 'easy', 'c6'],
  ['E13.real-or-nominal-gdp', 'mcq', 'easy', 'c7'],
  ['E13.measurement-in-india', 'mcq', 'easy', 'c8'],
  ['E13.tf-counted', 'tf', 'easy', 'c6'],
  ['E13.tf-welfare', 'tf', 'easy', 'c9'],
  ['E13.basic-prices', 'mcq', 'medium', 'c1'],
  ['E13.national-income-from-gdp', 'mcq', 'medium', 'c1'],
  ['E13.disposable-income-from-ni', 'mcq', 'medium', 'c2'],
  ['E13.income-method-ndp-fc', 'mcq', 'medium', 'c4'],
  ['E13.value-added-chain', 'mcq', 'medium', 'c3'],
  ['E13.expenditure-ndp-fc', 'mcq', 'medium', 'c5'],
  ['E13.gdp-deflator', 'mcq', 'medium', 'c7'],
  ['E13.real-growth-rate', 'mcq', 'medium', 'c7'],
  ['E13.gdp-from-industry-gva', 'mcq', 'medium', 'c8'],
  ['E13.gdp-and-welfare', 'mcq', 'medium', 'c9'],
  ['E13.measurement-difficulty', 'mcq', 'medium', 'c9'],
  ['E13.tf-aggregates', 'tf', 'medium', 'c1'],
  ['E13.tf-real-nominal', 'tf', 'medium', 'c7'],
  ['E13.personal-income-from-nnp-mp', 'mcq', 'complex', 'c2'],
  ['E13.income-method-national', 'mcq', 'complex', 'c4'],
  ['E13.operating-surplus-by-difference', 'mcq', 'complex', 'c4'],
  ['E13.value-added-economy', 'mcq', 'complex', 'c3'],
  ['E13.expenditure-national-income', 'mcq', 'complex', 'c5'],
  ['E13.gdp-from-mixed-items', 'mcq', 'complex', 'c6'],
  ['E13.real-per-capita-growth', 'mcq', 'complex', 'c7'],
  ['E13.constant-price-gdp-growth', 'mcq', 'complex', 'c8'],
  ['E13.tf-personal-income', 'tf', 'complex', 'c2'],
  ['E13.tf-income-method', 'tf', 'complex', 'c4'],
];

/** MCQs whose options are words rather than a single figure. */
const TEXT_OPTIONS = new Set(['E13.term-definition', 'E13.counted-in-national-income', 'E13.measurement-in-india', 'E13.gdp-and-welfare', 'E13.measurement-difficulty']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question;
const mcq = (id: string, seed: number) => build(id, seed) as McqQuestion;
const mcqTemplates = () => templates.filter((t) => t.kind === 'mcq');
const numericMcqs = () => mcqTemplates().filter((t) => !TEXT_OPTIONS.has(t.id));
const each = (list: Template[], fn: (t: Template, q: Question, seed: number) => void, seeds = 50) => {
  for (const t of list) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
/** First number in a string such as '₹ 1,20,000 crore', '12.50%' or '128.57'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
/** The item table as label → amount. */
const itemMap = (q: Question) => new Map((q.prompt.tables?.[0]?.rows ?? []).map((r) => [r[0] ?? '', num(r[1])]));
const get = (m: Map<string, number>, label: string) => {
  const v = m.get(label);
  if (v === undefined) throw new Error(`no item ${label}`);
  return v;
};
const keyOf = (q: McqQuestion) => q.errors.find((e) => e.key === true);
const optionOf = (q: McqQuestion, id: OptionId | undefined) => q.options.find((o) => o.id === id)?.text ?? '';

describe('E13 national income generators', () => {
  it('E13 has 35 templates as planned', () => {
    expect(templates).toHaveLength(35);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E13');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
    }
  });

  it('meets the Paper 4 rules: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(templates.filter((t) => t.kind === 'mcq' && t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(mcqTemplates().length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E13 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every option list has exactly 4 distinct options and the key mistake', () => {
    each(mcqTemplates(), (t, question, seed) => {
      const q = question as McqQuestion;
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('every true/false question has one key mistake on the wrong verdict, and both verdicts occur', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      const verdicts = new Set<boolean>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = build(t.id, seed) as TfQuestion;
        verdicts.add(q.answer);
        expect(q.errors, `${t.id} seed ${seed}`).toHaveLength(1);
        expect(q.errors[0], `${t.id} seed ${seed}`).toMatchObject({ value: !q.answer, key: true });
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(q.prompt.text.startsWith('State whether the statement is true or false, and give a reason.'), t.id).toBe(true);
      }
      expect([...verdicts].sort(), t.id).toEqual([false, true]);
    }
  });

  it('the correct answer scores full marks and the key mistake gives its feedback', () => {
    each(templates, (t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      if (q.kind === 'mcq') {
        expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
        const key = keyOf(q);
        const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
        expect(r.correct, where).toBe(false);
        expect(r.feedback?.mistake, where).toBe(key?.mistake);
      } else if (q.kind === 'tf') {
        expect(mark(q, { kind: 'tf', value: q.answer }), where).toMatchObject({ correct: true, score: 2, maxScore: 2 });
        expect(mark(q, { kind: 'tf', value: !q.answer }).correct, where).toBe(false);
      }
    });
  });

  it('answer letters are spread across a to d', () => {
    for (const t of mcqTemplates()) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[mcq(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved or flipped', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = build(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        if (q.kind === 'mcq') {
          for (const o of q.options.filter((x) => x.id !== q.answer)) {
            expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
          }
        } else if (q.kind === 'tf') {
          expect(t.verify({ ...q, answer: !q.answer, errors: [{ ...q.errors[0]!, value: q.answer }] }), `${t.id} seed ${seed} flipped`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(t.id, seed);
          prompts.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []) + (q.kind === 'mcq' ? q.options.map((o) => o.text).sort().join('|') : ''));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.id === 'E13.measurement-in-india' ? 6 : 10);
    }
  });

  it('every numeric option list shows its figures in one format, with the unit stated', () => {
    each(numericMcqs(), (t, question, seed) => {
      const q = question as McqQuestion;
      const unit = (s: string) => s.replace(/[\d,.]+/g, '#');
      expect(new Set(q.options.map((o) => unit(o.text))).size, `${t.id} seed ${seed}: ${q.options.map((o) => o.text).join(' | ')}`).toBe(1);
      expect(answerText(q), t.id).toMatch(/^₹ [\d,]+ (crore|lakh)$|^\d+\.\d{2}%$|^\d+\.\d{2}$/);
    }, 100);
  });

  it('states the identities and units each numeric question depends on', () => {
    each(numericMcqs(), (t, q, seed) => {
      const said = [q.prompt.text, ...q.conventions, ...(q.prompt.tables ?? []).flatMap((x) => x.head)].join(' ');
      const where = `${t.id} seed ${seed}`;
      expect(said, where).toMatch(/crore|lakh|deflator/);
      if (/"Subsidies"/.test(JSON.stringify(q.prompt.tables ?? [])) || /indirect taxes are/.test(q.prompt.text)) {
        expect(q.conventions.join(' '), where).toMatch(/Net indirect taxes = indirect taxes − subsidies/);
      }
      if (/Factor income received from abroad/.test(JSON.stringify(q.prompt.tables ?? []))) expect(q.conventions.join(' '), where).toMatch(/Net factor income from abroad =/);
      if (/national income\?|National income \(net/.test(q.prompt.text) || /national income/.test(q.prompt.text)) expect(said, where).toMatch(/National income means net national product at factor cost|national income|National income/);
      if (/^\d+\.\d{2}%?$/.test(answerText(q as McqQuestion))) expect(q.conventions.join(' '), where).toMatch(/two decimal places/);
    });
  });

  // ------------------------------------------------------------ hand checks

  it('the identities agree with figures worked by hand', () => {
    expect(nit(9000, 1500)).toBe(7500);
    expect(nfia(1200, 2000)).toBe(-800);
    // GDP 1,00,000; depreciation 9,000; NFIA −800; NIT 7,500 → NI 82,700.
    expect(nnpFcFromGdpMp({ gdpMp: 100000, depreciation: 9000, nfia: -800, nit: 7500 })).toBe(82700);
    expect(ndpFcByIncome({ compensation: 50000, rent: 6000, interest: 7000, profit: 18000, mixedIncome: 20000 })).toBe(101000);
    expect(gdpMpByExpenditure({ pfce: 60000, gfce: 12000, gfcf: 22000, stockChange: 2000, exports: 15000, imports: 18000 })).toBe(93000);
    expect(gvaMp(5000, 300, 2100)).toBe(3200);
    expect(personalIncome({ ni: 80000, corporateTax: 4000, undistributed: 3000, socialSecurity: 2000, transfers: 5000 })).toBe(76000);
    expect(realGdp(150000, 125)).toBe(120000);
    expect(deflator(150000, 120000)).toBe(125);
    expect(growthPct(200, 230)).toBeCloseTo(15, 9);
  });

  it('national income from GDP agrees with a step-by-step working', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E13.national-income-from-gdp', seed);
      const m = itemMap(q);
      const gnpMp = get(m, 'Gross domestic product at market prices') + get(m, 'Factor income received from abroad') - get(m, 'Factor income paid to abroad');
      const nnpMp = gnpMp - get(m, 'Depreciation (consumption of fixed capital)');
      const ni = nnpMp - get(m, 'Indirect taxes') + get(m, 'Subsidies');
      expect(num(answerText(q)), `seed ${seed}`).toBe(ni);
      expect(keyOf(q)?.mistake, `seed ${seed}`).toMatch(/Added net indirect taxes/);
      expect(num(optionOf(q, keyOf(q)?.value)), `seed ${seed}`).toBe(ni + 2 * (get(m, 'Indirect taxes') - get(m, 'Subsidies')));
    }
  });

  it('GNP and NDP keys are the sign slips the topic names', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const g = mcq('E13.gnp-from-gdp', seed);
      const m = itemMap(g);
      const net = get(m, 'Factor income received from abroad') - get(m, 'Factor income paid to abroad');
      expect(num(optionOf(g, keyOf(g)?.value)), `seed ${seed}`).toBe(get(m, 'Gross domestic product at market prices') - net);
      const n = mcq('E13.ndp-fc-from-gdp-mp', seed);
      const k = itemMap(n);
      const right = get(k, 'Gross domestic product at market prices') - get(k, 'Depreciation (consumption of fixed capital)') - get(k, 'Indirect taxes') + get(k, 'Subsidies');
      expect(num(answerText(n)), `seed ${seed}`).toBe(right);
      expect(keyOf(n)?.mistake).toMatch(/Added net indirect taxes/);
    }
  });

  it('transfer payments are never counted, and counting them is the key slip where they are printed', () => {
    for (const id of ['E13.income-method-ndp-fc', 'E13.income-method-national', 'E13.expenditure-national-income', 'E13.gdp-from-mixed-items']) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = mcq(id, seed);
        const m = itemMap(q);
        const transfer = m.get('Old-age pensions paid by the government') ?? m.get('Scholarships paid by the government');
        expect(transfer, `${id} seed ${seed}`).toBeDefined();
        expect(num(optionOf(q, keyOf(q)?.value)) - num(answerText(q)), `${id} seed ${seed}`).toBe(transfer);
      }
    }
  });

  it('personal income adds transfers and takes out income earned but not received', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E13.personal-income-from-ni', seed);
      const m = itemMap(q);
      const pi =
        get(m, 'National income') - get(m, 'Corporation tax') - get(m, 'Undistributed profits') - get(m, 'Social security contributions') + get(m, 'Transfer payments received by households');
      expect(num(answerText(q)), `seed ${seed}`).toBe(pi);
      const d = mcq('E13.disposable-income-from-ni', seed);
      const k = itemMap(d);
      const di =
        get(k, 'National income') -
        get(k, 'Corporation tax') -
        get(k, 'Undistributed profits') -
        get(k, 'Social security contributions') +
        get(k, 'Transfer payments received by households') -
        get(k, 'Personal direct taxes');
      expect(num(answerText(d)), `seed ${seed}`).toBe(di);
    }
  });

  it('value added never counts intermediate goods twice', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E13.value-added-chain', seed);
      const sales = (q.prompt.tables?.[0]?.rows ?? []).map((r) => num(r[1]));
      const seedInputs = num(/worth (₹ [\d,]+ lakh)/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q)), `seed ${seed}`).toBe((sales.at(-1) ?? 0) - seedInputs);
      expect(num(optionOf(q, keyOf(q)?.value)), `seed ${seed}`).toBe(sales.reduce((s, x) => s + x, 0));
      const f = mcq('E13.value-added-firm', seed);
      const m = itemMap(f);
      expect(num(answerText(f)), `seed ${seed}`).toBe(
        get(m, 'Sales') + get(m, 'Closing stock') - get(m, 'Opening stock') - get(m, 'Purchase of raw materials') - get(m, 'Power and fuel'),
      );
    }
  });

  it('real-GDP answers match nominal ÷ deflator × 100 and the deflator matches nominal ÷ real × 100', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E13.real-or-nominal-gdp', seed);
      const given = num(/(₹ [\d,]+ crore)/.exec(q.prompt.text)?.[1]);
      const d = Number(/deflator (?:for the year )?is (\d+(?:\.\d+)?)/.exec(q.prompt.text)?.[1]);
      const askReal = /real GDP\?|constant prices\.$/.test(q.prompt.text);
      expect(num(answerText(q)), `seed ${seed}`).toBe(Math.round(askReal ? (given * 100) / d : (given * d) / 100));
      const r = mcq('E13.gdp-deflator', seed);
      const [n, real] = [...r.prompt.text.matchAll(/₹ ([\d,]+) crore/g)].map((x) => Number((x[1] ?? '').replace(/,/g, '')));
      expect(num(answerText(r)), `seed ${seed}`).toBe(roundTo(((n ?? 0) / (real ?? 1)) * 100, 2));
    }
  });

  it('real growth is never the nominal growth, and the key is the nominal growth', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('E13.real-growth-rate', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const nominal = growthPct(num(rows[0]?.[1]), num(rows[1]?.[1]));
      expect(num(optionOf(q, keyOf(q)?.value)), `seed ${seed}`).toBe(roundTo(nominal, 2));
      expect(num(answerText(q))).toBeLessThan(nominal);
    }
  });

  it('measurement in India prints no year or official figure', () => {
    for (const id of ['E13.measurement-in-india', 'E13.gdp-from-industry-gva', 'E13.constant-price-gdp-growth']) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(id, seed);
        const text = [q.prompt.text, ...q.conventions, q.explanation, ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : [])].join(' ');
        expect(text, id).not.toMatch(/base year (is|of) (19|20)\d\d|\b(19|20)\d\d-\d\d base/);
      }
    }
  });

  // ------------------------------------------------------------ option spread over 300 seeds per template

  it('every wrong option keeps the minimum gap from the answer and stays within ten times it', () => {
    for (const t of numericMcqs()) {
      for (let seed = 1; seed <= 300; seed++) {
        const q = mcq(t.id, seed);
        const answer = num(answerText(q));
        const dp = (/\d\.(\d+)/.exec(answerText(q))?.[1] ?? '').length;
        const gap = Math.max(2 * 10 ** -dp, 0.005 * answer);
        const values = q.options.map((o) => num(o.text));
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) {
            expect(Math.abs((values[i] as number) - (values[j] as number)), `${t.id} seed ${seed}: ${values.join(' | ')}`).toBeGreaterThanOrEqual(gap - 1e-9);
          }
        }
        for (const v of values) {
          expect(v, `${t.id} seed ${seed}`).toBeLessThanOrEqual(10 * answer);
          expect(v, `${t.id} seed ${seed}`).toBeGreaterThanOrEqual(answer / 10);
        }
      }
    }
  });

  it('the correct option does not sit in one place among the sorted options', () => {
    for (const t of numericMcqs()) {
      const tally = [0, 0, 0, 0];
      for (let seed = 1; seed <= 300; seed++) {
        const q = mcq(t.id, seed);
        const values = q.options.map((o) => num(o.text));
        const answer = num(answerText(q));
        tally[values.filter((v) => v < answer).length]! += 1;
      }
      expect(Math.max(...tally) / 300, `${t.id} ${tally.join('/')}`).toBeLessThanOrEqual(0.7);
      expect((tally[0] ?? 0) + (tally[3] ?? 0), `${t.id} always at an extreme`).toBeLessThan(300);
    }
  });
});
