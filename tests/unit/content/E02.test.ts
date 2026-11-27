import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E01.shared';
import { templates } from '@/generators/E/E02';
import {
  CAPITALIST,
  CAPITALIST_FEATURES,
  MARKET_ANSWERS,
  PRICE_TERMS,
  PRICE_TF,
  SOCIALIST,
  SYSTEM_FEATURES,
} from '@/generators/E/E02.market';
import { ALONG, INSIDE, INWARD, OUTWARD, PPC_EVENTS, PPC_TERMS } from '@/generators/E/E02.ppc';
import { BASIC_PROBLEMS, PROBLEM_CASES, SCARCITY_STATEMENTS, SCARCITY_TERMS, SCARCITY_TF } from '@/generators/E/E02.problem';
import {
  CAP_DEMERIT,
  CAP_MERIT,
  COMBINED,
  MERIT_ITEMS,
  MIXED_STATEMENTS,
  MIXED_TF,
  PRIVATE,
  PUBLIC,
  SECTOR_ITEMS,
  SOC_DEMERIT,
  SOC_MERIT,
  SOCIALIST_FEATURES,
  SOCIALIST_STATEMENTS,
  SYSTEM_CASES,
} from '@/generators/E/E02.systems';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E02.scarcity-term', 'mcq', 'easy', 'c1'],
  ['E02.basic-problem', 'mcq', 'easy', 'c2'],
  ['E02.ppc-term', 'mcq', 'easy', 'c3'],
  ['E02.capitalist-or-socialist', 'mcq', 'easy', 'c4'],
  ['E02.price-term', 'mcq', 'easy', 'c5'],
  ['E02.mixed-economy-sector', 'mcq', 'easy', 'c7'],
  ['E02.tf-scarcity', 'tf', 'easy', 'c1'],
  ['E02.scarcity-statements', 'mcq', 'medium', 'c1'],
  ['E02.opportunity-cost', 'mcq', 'medium', 'c3'],
  ['E02.market-answers', 'mcq', 'medium', 'c5'],
  ['E02.socialist-statements', 'mcq', 'medium', 'c6'],
  ['E02.mixed-statements', 'mcq', 'medium', 'c7'],
  ['E02.merit-or-demerit', 'mcq', 'medium', 'c8'],
  ['E02.tf-price-mechanism', 'tf', 'medium', 'c5'],
  ['E02.basic-problems-reasoning', 'mcq', 'complex', 'c2'],
  ['E02.ppc-events', 'mcq', 'complex', 'c3'],
  ['E02.capitalist-feature-at-work', 'mcq', 'complex', 'c4'],
  ['E02.least-cost-technique', 'mcq', 'complex', 'c5'],
  ['E02.socialist-feature-at-work', 'mcq', 'complex', 'c6'],
  ['E02.tell-the-systems-apart', 'mcq', 'complex', 'c8'],
  ['E02.tf-mixed-economy', 'tf', 'complex', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const num = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

describe('E02 basic problems and price mechanism generators', () => {
  it('E02 has 21 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E02');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(1);
    }
  });

  it('meets the Paper 4 rules: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    expect(mcqs.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E02 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    for (const terms of [SCARCITY_TERMS, PPC_TERMS, PRICE_TERMS]) expect(termsSound(terms)).toBe(true);
    for (const list of [BASIC_PROBLEMS, PPC_EVENTS, CAPITALIST_FEATURES, MARKET_ANSWERS, SOCIALIST_FEATURES]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(SYSTEM_FEATURES, [CAPITALIST, SOCIALIST])).toBe(true);
    expect(sidedSound(SECTOR_ITEMS, [PRIVATE, PUBLIC, COMBINED])).toBe(true);
    expect(sidedSound(MERIT_ITEMS, [CAP_MERIT, CAP_DEMERIT, SOC_MERIT, SOC_DEMERIT])).toBe(true);
    for (const list of [SCARCITY_STATEMENTS, SCARCITY_TF, PRICE_TF, SOCIALIST_STATEMENTS, MIXED_STATEMENTS, MIXED_TF]) expect(statementsSound(list)).toBe(true);
    for (const list of [PROBLEM_CASES, SYSTEM_CASES]) expect(fixedItemsSound(list)).toBe(true);
  });

  it('the treatments are the agreed ones', () => {
    const truth = (list: { text: string; truth: boolean }[], text: string) => list.find((s) => s.text === text)?.truth;
    expect(truth(SCARCITY_STATEMENTS, 'Even a very rich country faces scarcity.')).toBe(true);
    expect(truth(SCARCITY_STATEMENTS, 'Sharing income equally among all the people would end scarcity.')).toBe(false);
    expect(truth(SOCIALIST_STATEMENTS, 'Prices do not exist in a socialist economy.')).toBe(false);
    expect(truth(SOCIALIST_STATEMENTS, 'Small farms, workshops and trading firms may stay in private hands in a socialist economy.')).toBe(true);
    expect(truth(MIXED_STATEMENTS, 'A mixed economy is a golden path that escapes every demerit of capitalism and socialism.')).toBe(false);
    expect(truth(PRICE_TF, 'In a capitalist economy, saving is done by entrepreneurs and investment by consumers.')).toBe(false);
    // A slump leaves resources in being (inside the curve); destruction shifts the curve in.
    const owner = (scene: string) => PPC_EVENTS.find((c) => c.scenes.includes(scene))?.name;
    expect(owner('A slump leaves a fifth of the workers jobless and many factories idle, though nothing has been destroyed.')).toBe(INSIDE);
    expect(owner('An earthquake destroys a fifth of a country’s factories and farmland.')).toBe(INWARD);
    expect(owner('Resources stay fully used and unchanged, but a country now makes more medicines and fewer toys.')).toBe(ALONG);
    expect(owner('A large number of trained workers join the labour force of an economy that was already fully employed.')).toBe(OUTWARD);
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
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).correct).toBe(false);
        expect(t.verify(tampered(q) as never), `${t.id} ${seed} accepts a wrong answer`).toBe(false);
      }
      expect(letters.size, t.id).toBe(4);
    }
  });

  it('opportunity-cost: the answer is the sacrifice over the gain in the step asked, and the key is the undivided total', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('E02.opportunity-cost', seed);
      const [, from, to] = /from ([A-E]) to ([A-E])\?$/.exec(q.prompt.text) ?? [];
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const a = rows.find((r) => r[0] === from);
      const b = rows.find((r) => r[0] === to);
      const lost = num(a?.[2]) - num(b?.[2]);
      const gain = num(b?.[1]) - num(a?.[1]);
      expect(lost % gain).toBe(0);
      expect(num(answerText(q).split(' ')[0])).toBe(lost / gain);
      expect(num(keyText(q).split(' ')[0])).toBe(lost);
      // The curve bows outward: the sacrifice per unit rises at every step.
      const rates = rows.slice(1).map((r, i) => (num(rows[i]?.[2]) - num(r[2])) / (num(r[1]) - num(rows[i]?.[1])));
      for (let i = 1; i < rates.length; i++) expect(rates[i]).toBeGreaterThan(rates[i - 1] as number);
    }
  });

  it('least-cost-technique: hand-worked costs and both techniques win on some seeds', () => {
    const winners = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('E02.least-cost-technique', seed);
      const [wage, rate] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const costs = rows.map((r) => num(r[1]) * (wage as number) + num(r[2]) * (rate as number));
      const [a, b] = costs as [number, number];
      winners.add(a < b ? 'labour' : 'capital');
      expect(num(answerText(q))).toBe(Math.min(a, b));
      expect(num(keyText(q))).toBe(Math.max(a, b));
    }
    expect(winners.size).toBe(2);
  });

  it('category and term templates: the answer owns the scene or definition, and the key is its confused partner', () => {
    const cats = [
      ['E02.basic-problem', BASIC_PROBLEMS],
      ['E02.ppc-events', PPC_EVENTS],
      ['E02.capitalist-feature-at-work', CAPITALIST_FEATURES],
      ['E02.market-answers', MARKET_ANSWERS],
      ['E02.socialist-feature-at-work', SOCIALIST_FEATURES],
    ] as const;
    for (const [id, list] of cats) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const scene = q.prompt.text.split('\n\n')[0];
        const owner = list.find((c) => c.scenes.includes(scene ?? ''));
        expect(owner?.name, id).toBe(answerText(q));
        expect(keyText(q), id).toBe(owner?.confused);
        for (const o of q.options) expect(owner?.alsoFits ?? [], `${id} offers a near-fit`).not.toContain(o.text);
      }
    }
    for (const [id, terms] of [
      ['E02.scarcity-term', SCARCITY_TERMS],
      ['E02.ppc-term', PPC_TERMS],
      ['E02.price-term', PRICE_TERMS],
    ] as const) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const t = terms.find((x) => q.prompt.text.startsWith(`“${x.definition}”`) || q.prompt.text.endsWith(`“${x.term}”?`));
        expect(t, id).toBeDefined();
        const confused = terms.find((x) => x.term === t?.confused);
        expect([confused?.term, confused?.definition], id).toContain(keyText(q));
      }
    }
  });

  it('picker templates: exactly one option on the side asked', () => {
    const pools = [
      ['E02.capitalist-or-socialist', SYSTEM_FEATURES, { 'capitalist economy?': CAPITALIST, 'socialist economy?': SOCIALIST }],
      ['E02.mixed-economy-sector', SECTOR_ITEMS, { 'private sector?': PRIVATE, 'public sector?': PUBLIC, 'combined sector?': COMBINED }],
      [
        'E02.merit-or-demerit',
        MERIT_ITEMS,
        { 'a merit of capitalism?': CAP_MERIT, 'a demerit of capitalism?': CAP_DEMERIT, 'a merit of socialism?': SOC_MERIT, 'a demerit of socialism?': SOC_DEMERIT },
      ],
    ] as const;
    for (const [id, items, asks] of pools) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 120; seed++) {
        const q = mcq(id, seed);
        const side = Object.entries(asks).find(([ending]) => q.prompt.text.endsWith(ending))?.[1];
        expect(side, id).toBeDefined();
        seen.add(side as string);
        const sides = q.options.map((o) => (items as readonly { text: string; side: string }[]).find((x) => x.text === o.text)?.side);
        expect(sides.filter((s) => s === side), id).toHaveLength(1);
      }
      expect(seen.size, id).toBe(Object.keys(asks).length);
    }
  });

  it('yes/no reasoning items: no wrong option reaches the right conclusion', () => {
    for (const item of [...PROBLEM_CASES, ...SYSTEM_CASES]) {
      const word = /^(Yes|No):/.exec(item.correct)?.[1];
      if (word === undefined) continue;
      for (const w of item.wrong) expect(w.value.startsWith(`${word}:`), item.prompt).toBe(false);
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
