import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E19';
import { CAPITAL_GOODS, LABOUR_GOODS } from '@/generators/E/E19.advantage';
import { EXPORT_CASES, EXPORT_MEASURES, EXPORT_TERMS, NON_TECHNICAL, NTM_CASES, NTM_ITEMS, NTM_KINDS, TECHNICAL } from '@/generators/E/E19.measures';
import { FALLS, RISES, TARIFF_CASES, TARIFF_EFFECTS, TARIFF_TERMS, TARIFF_TF, TRIGGER_RESPONSES } from '@/generators/E/E19.tariff';
import {
  CLAIM_AGAINST,
  CLAIM_FOR,
  CLASSICAL,
  CLASSICAL_MODERN,
  COMPARATIVE_CASES,
  ENDOWMENT_CASES,
  MODERN,
  NEW_TRADE_CASES,
  NEW_TRADE_STATEMENTS,
  THEORY_TERMS,
  THEORY_TF,
  TRADE_CLAIMS,
  TRADE_STATEMENTS,
} from '@/generators/E/E19.theory';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E01.shared';
import { readNumber, rupeesIn } from '@/generators/shared/objective';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E19.for-or-against-open-trade', 'mcq', 'easy', 'c1'],
  ['E19.theory-by-name', 'mcq', 'easy', 'c2'],
  ['E19.absolute-from-table', 'mcq', 'easy', 'c2'],
  ['E19.opportunity-cost', 'mcq', 'easy', 'c3'],
  ['E19.tariff-form', 'mcq', 'easy', 'c6'],
  ['E19.ad-valorem-duty', 'mcq', 'easy', 'c6'],
  ['E19.tariff-rises-or-falls', 'mcq', 'easy', 'c7'],
  ['E19.technical-or-non-technical', 'mcq', 'easy', 'c8'],
  ['E19.export-measure', 'mcq', 'easy', 'c9'],
  ['E19.tf-trade-theories', 'tf', 'easy', 'c2'],
  ['E19.trade-statements', 'mcq', 'medium', 'c1'],
  ['E19.comparative-from-table', 'mcq', 'medium', 'c3'],
  ['E19.gain-in-hours', 'mcq', 'medium', 'c3'],
  ['E19.factor-endowment-prediction', 'mcq', 'medium', 'c4'],
  ['E19.comparative-costs-or-modern', 'mcq', 'medium', 'c4'],
  ['E19.new-trade-statements', 'mcq', 'medium', 'c5'],
  ['E19.mixed-duty', 'mcq', 'medium', 'c6'],
  ['E19.compound-duty', 'mcq', 'medium', 'c6'],
  ['E19.specific-duty-as-share', 'mcq', 'medium', 'c6'],
  ['E19.response-to-distortion', 'mcq', 'medium', 'c6'],
  ['E19.name-the-measure', 'mcq', 'medium', 'c8'],
  ['E19.export-measure-scene', 'mcq', 'medium', 'c9'],
  ['E19.tf-tariff-effects', 'tf', 'medium', 'c7'],
  ['E19.rate-both-gain', 'mcq', 'complex', 'c3'],
  ['E19.comparative-reasoning', 'mcq', 'complex', 'c3'],
  ['E19.factor-stocks', 'mcq', 'complex', 'c4'],
  ['E19.endowment-reasoning', 'mcq', 'complex', 'c4'],
  ['E19.new-trade-reasoning', 'mcq', 'complex', 'c5'],
  ['E19.tariff-rate-quota', 'mcq', 'complex', 'c6'],
  ['E19.tariff-reasoning', 'mcq', 'complex', 'c6'],
  ['E19.tariff-on-a-schedule', 'mcq', 'complex', 'c7'],
  ['E19.quota-rent', 'mcq', 'complex', 'c8'],
  ['E19.ntm-reasoning', 'mcq', 'complex', 'c8'],
  ['E19.export-reasoning', 'mcq', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const money = (s: string) => Number(s.replace(/[₹ ,]/g, ''));

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

/** The figures of a two-country table. */
function cost(q: McqQuestion) {
  const rows = q.prompt.tables?.[0]?.rows ?? [];
  const nums = rows.map((r) => r.slice(1).map(readNumber));
  return { a: rows[0]?.[0] ?? '', b: rows[1]?.[0] ?? '', a1: nums[0]?.[0] ?? NaN, a2: nums[0]?.[1] ?? NaN, b1: nums[1]?.[0] ?? NaN, b2: nums[1]?.[1] ?? NaN, g1: q.prompt.tables?.[0]?.head[1] ?? '', g2: q.prompt.tables?.[0]?.head[2] ?? '' };
}

describe('E19 trade theories and trade policy generators', () => {
  it('E19 has 34 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E19');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(1);
    }
  });

  it('meets the Paper 4 rule: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E19 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  });

  it('the banks behind the templates are sound', () => {
    for (const terms of [TARIFF_TERMS, THEORY_TERMS, EXPORT_TERMS]) expect(termsSound(terms)).toBe(true);
    for (const list of [TRIGGER_RESPONSES, NTM_KINDS, EXPORT_MEASURES]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(TRADE_CLAIMS, [CLAIM_FOR, CLAIM_AGAINST])).toBe(true);
    expect(sidedSound(CLASSICAL_MODERN, [CLASSICAL, MODERN])).toBe(true);
    expect(sidedSound(TARIFF_EFFECTS, [RISES, FALLS])).toBe(true);
    expect(sidedSound(NTM_ITEMS, [TECHNICAL, NON_TECHNICAL])).toBe(true);
    for (const list of [TRADE_STATEMENTS, THEORY_TF, NEW_TRADE_STATEMENTS, TARIFF_TF]) expect(statementsSound(list)).toBe(true);
    for (const list of [COMPARATIVE_CASES, ENDOWMENT_CASES, NEW_TRADE_CASES, TARIFF_CASES, NTM_CASES, EXPORT_CASES]) expect(fixedItemsSound(list)).toBe(true);
  });

  it('the classifications are the agreed ones', () => {
    const side = (items: { text: string; side: string }[], text: string) => items.find((x) => x.text === text)?.side;
    expect(side(CLASSICAL_MODERN, 'Normative: it tries to show the gains from international trade.')).toBe(CLASSICAL);
    expect(side(CLASSICAL_MODERN, 'Positive: it concentrates on the basis of trade.')).toBe(MODERN);
    expect(side(NTM_ITEMS, 'A rule that imported air conditioners must carry an energy rating label')).toBe(TECHNICAL);
    expect(side(NTM_ITEMS, 'A rule that car makers must buy a set share of parts locally')).toBe(NON_TECHNICAL);
    expect(side(TARIFF_EFFECTS, 'The surplus of home consumers of the good')).toBe(FALLS);
    expect(side(TARIFF_EFFECTS, 'The surplus of home producers of the good')).toBe(RISES);
  });

  it('every MCQ shows its key mistake, has four distinct options, is markable and spreads the answer over the letters', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      const letters = new Map<string, number>();
      for (let seed = 1; seed <= 80; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(q.errors.filter((e) => e.key === true), `${t.id} ${seed}`).toHaveLength(1);
        expect(keyText(q), `${t.id} ${seed}`).not.toBe('');
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        expect(q.errors.map((e) => e.value).sort()).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        letters.set(q.answer, (letters.get(q.answer) ?? 0) + 1);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, `${t.id} ${seed}`).toBe(true);
        expect(t.verify(tampered(q) as never), `${t.id} ${seed} accepts a wrong answer`).toBe(false);
      }
      expect(letters.size, t.id).toBe(4);
    }
  });

  it('absolute-from-table: each country exports the good it makes in fewer hours', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E19.absolute-from-table', seed);
      const c = cost(q);
      const one = c.a1 < c.b1 ? c.a : c.b;
      const two = c.a2 < c.b2 ? c.a : c.b;
      expect(one).not.toBe(two);
      expect(answerText(q)).toContain(`${one} exports ${c.g1}`);
      expect(answerText(q)).toContain(`${two} exports ${c.g2}`);
    }
  });

  it('opportunity-cost: the answer is the hours ratio in the country asked about', () => {
    const q = mcq('E19.opportunity-cost', 5);
    const c = cost(q);
    expect(readNumber(answerText(q))).toBeCloseTo(c.a1 / c.a2, 2);
    expect(readNumber(keyText(q))).toBeCloseTo(c.a2 / c.a1, 2);
  });

  it('comparative-from-table: the lower opportunity cost exports the good, by hours or by output', () => {
    const forms = new Set<boolean>();
    for (let seed = 1; seed <= 150; seed++) {
      const q = mcq('E19.comparative-from-table', seed);
      const hours = q.prompt.tables?.[0]?.head[0]?.startsWith('Labour hours') === true;
      forms.add(hours);
      const c = cost(q);
      // Comparing the same goods in the two countries: with hours the lower ratio is the better.
      const ratio1 = c.a1 / c.b1;
      const ratio2 = c.a2 / c.b2;
      const aExportsG1 = hours ? ratio1 < ratio2 : ratio1 > ratio2;
      expect(answerText(q)).toContain(aExportsG1 ? `${c.a} exports ${c.g1}` : `${c.a} exports ${c.g2}`);
      expect(keyText(q)).toContain('No trade');
    }
    expect(forms.size).toBe(2);
  });

  it('gain-in-hours: works a hand-checked case and every seed', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E19.gain-in-hours', seed);
      const c = cost(q);
      const lots = /for (\d+(?:\.\d+)?) units? of [a-z]+\. How many/.exec(q.prompt.text);
      const r = Number(lots?.[1]);
      expect(r).toBeGreaterThan(c.a1 / c.a2);
      expect(r).toBeLessThan(c.b1 / c.b2);
      expect(readNumber(answerText(q))).toBe(r * c.a2 - c.a1);
      expect(readNumber(keyText(q))).toBe(r * c.a2);
    }
  });

  it('rate-both-gain: only the answer lies strictly between the two opportunity costs', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E19.rate-both-gain', seed);
      const c = cost(q);
      const rate = (s: string) => Number(/for (\d+\.\d+) units/.exec(s)?.[1]);
      const inside = q.options.filter((o) => rate(o.text) > c.a1 / c.a2 && rate(o.text) < c.b1 / c.b2);
      expect(inside.map((o) => o.id)).toEqual([q.answer]);
    }
  });

  it('factor-stocks: the country with more of both is still the labour-abundant one', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E19.factor-stocks', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const big = rows.find((r) => readNumber(r[1]) > 500);
      const small = rows.find((r) => r !== big);
      expect(readNumber(big?.[1])).toBeGreaterThan(readNumber(small?.[1]));
      expect(readNumber(big?.[2])).toBeGreaterThan(readNumber(small?.[2]));
      expect(readNumber(big?.[1]) / readNumber(big?.[2])).toBeLessThan(readNumber(small?.[1]) / readNumber(small?.[2]));
      expect(LABOUR_GOODS.some((g) => answerText(q).startsWith(`${big?.[0]} exports ${g}`))).toBe(true);
      expect(CAPITAL_GOODS.some((g) => keyText(q).startsWith(`${big?.[0]} exports ${g}`))).toBe(true);
    }
  });

  it('duty templates: recompute each from the printed figures', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const adv = mcq('E19.ad-valorem-duty', seed);
      const [price = NaN] = rupeesIn(adv.prompt.text);
      const n = readNumber(adv.prompt.text.split(' imports ')[1]);
      const rate = Number(/tariff is (\d+)%/.exec(adv.prompt.text)?.[1]);
      expect(money(answerText(adv))).toBe((n * price * rate) / 100);
      expect(money(keyText(adv))).toBe(n * price + (n * price * rate) / 100);

      const mix = mcq('E19.mixed-duty', seed);
      const [mp = NaN, mu = NaN] = rupeesIn(mix.prompt.text);
      const mn = readNumber(mix.prompt.text.split(' imports ')[1]);
      const mr = Number(/tariff is (\d+)%/.exec(mix.prompt.text)?.[1]);
      const pair = [(mn * mp * mr) / 100, mn * mu];
      expect(money(answerText(mix))).toBe(mix.prompt.text.includes('whichever is higher') ? Math.max(...pair) : Math.min(...pair));
      expect(money(keyText(mix))).toBe(pair[0]! + pair[1]!);

      const com = mcq('E19.compound-duty', seed);
      const [cp = NaN, cu = NaN] = rupeesIn(com.prompt.text);
      const cn = readNumber(com.prompt.text.split(' imports ')[1]);
      const cr = Number(/tariff is (\d+)%/.exec(com.prompt.text)?.[1]);
      expect(money(answerText(com))).toBe((cn * cp * cr) / 100 + cn * cu);

      const trq = mcq('E19.tariff-rate-quota', seed);
      const [tp = NaN] = rupeesIn(trq.prompt.text);
      const quota = readNumber(/first ([\d,]+)/.exec(trq.prompt.text)?.[1]);
      const total = readNumber(/brings in ([\d,]+)/.exec(trq.prompt.text)?.[1]);
      const high = Number(/pay (\d+)%/.exec(trq.prompt.text)?.[1]);
      const low = trq.prompt.text.includes('free of duty') ? 0 : Number(/at (\d+)%/.exec(trq.prompt.text)?.[1]);
      expect(money(answerText(trq))).toBe((quota * tp * low) / 100 + ((total - quota) * tp * high) / 100);
      expect(money(keyText(trq))).toBe((total * tp * high) / 100);
    }
  });

  it('specific-duty-as-share: the percentage falls as the price rises', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E19.specific-duty-as-share', seed);
      const [duty = NaN, p1 = NaN, p2 = NaN] = rupeesIn(q.prompt.text);
      expect(p2).toBeGreaterThan(p1);
      expect(readNumber(answerText(q))).toBeCloseTo((duty / p2) * 100, 2);
      expect(readNumber(keyText(q))).toBeCloseTo((duty / p1) * 100, 2);
    }
  });

  it('tariff-on-a-schedule: all three questions recompute from the table', () => {
    const asks = new Set<string>();
    for (let seed = 1; seed <= 150; seed++) {
      const q = mcq('E19.tariff-on-a-schedule', seed);
      const [world = NaN, tariff = NaN] = rupeesIn(q.prompt.text);
      const rows = q.prompt.tables?.[0]?.rows.map((r) => r.map(readNumber)) ?? [];
      const a = rows.find((r) => r[0] === world) as number[];
      const b = rows.find((r) => r[0] === world + tariff) as number[];
      const m0 = (a[1] as number) - (a[2] as number);
      const m1 = (b[1] as number) - (b[2] as number);
      expect(m1).toBeGreaterThan(0);
      expect(m1).toBeLessThan(m0);
      if (q.prompt.text.includes('tariff revenue')) {
        asks.add('revenue');
        expect(money(answerText(q))).toBe(tariff * m1);
        expect(money(keyText(q))).toBe(tariff * m0);
      } else if (q.prompt.text.includes('imports fall')) {
        asks.add('imports');
        expect(readNumber(answerText(q))).toBe(m0 - m1);
      } else {
        asks.add('output');
        expect(readNumber(answerText(q))).toBe((b[2] as number) - (a[2] as number));
      }
    }
    expect(asks.size).toBe(3);
  });

  it('quota-rent: the margin times the quota goes to the licence holders', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('E19.quota-rent', seed);
      const [world, home, quota] = (q.prompt.tables?.[0]?.rows ?? []).map((r) => readNumber(r[1])) as [number, number, number];
      expect(rupeesIn(answerText(q))[0]).toBe((home - world) * quota);
      expect(answerText(q)).toContain('to the licence holders');
      expect(keyText(q)).toContain('to the government');
    }
  });

  it('category and term templates: the answer owns the scene or definition, and the key is its confused partner', () => {
    const cats: [string, typeof NTM_KINDS][] = [
      ['E19.name-the-measure', NTM_KINDS],
      ['E19.response-to-distortion', TRIGGER_RESPONSES],
      ['E19.export-measure-scene', EXPORT_MEASURES],
    ];
    for (const [id, list] of cats) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const scene = q.prompt.text.split('\n\n')[0];
        const owner = list.find((c) => c.scenes.includes(scene ?? ''));
        expect(owner?.name, id).toBe(answerText(q));
        expect(keyText(q), id).toBe(owner?.confused);
      }
    }
  });

  it('true/false templates mark both verdicts and carry a reason', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      const verdicts = new Set<boolean>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        verdicts.add(q.answer);
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(mark(q, { kind: 'tf', value: q.answer }).correct).toBe(true);
        expect(mark(q, { kind: 'tf', value: !q.answer }).correct).toBe(false);
        expect(t.verify({ ...q, answer: !q.answer } as never), t.id).toBe(false);
      }
      expect(verdicts.size, t.id).toBe(2);
    }
  });

  it('prints no source, no dated figure and no diagram reference', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q: Question = buildQuestion(t, seed).question;
        const text = [q.prompt.text, ...q.conventions, q.explanation, ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : [])].join(' ');
        expect(text, t.id).not.toMatch(/study material|textbook|publisher|the book|\bchapter\b/i);
        expect(text, t.id).not.toMatch(/diagram shows|the figure shows/i);
        expect(text, t.id).not.toMatch(/\b(19|20)\d{2}\b/);
      }
    }
  });
});
