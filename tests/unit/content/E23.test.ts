import { describe, expect, it } from 'vitest';
import { fact } from '@/content/facts';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E01.shared';
import { templates } from '@/generators/E/E23';
import {
  ANCIENT_TERMS,
  COLONIAL_CASES,
  COLONIAL_ITEMS,
  COLONIAL_STATEMENTS,
  CONTROL_CASES,
  CONTROL_STATEMENTS,
  EARLY_TF,
  FARMING,
  MANUFACTURES,
  PLANNING_STATEMENTS,
  PLANNING_TERMS,
} from '@/generators/E/E23.history';
import { CRISIS_CASES, EARLY_REFORM_CASES, EARLY_REFORM_TERMS, REFORM_AREAS, REFORM_KINDS, REFORM_TERMS, STABILISATION, STRUCTURAL } from '@/generators/E/E23.reform';
import { FIGURES, FIGURES_ON, longDate } from '@/generators/E/E23.shared';
import { MSP_RIGHT, NITI_STATEMENTS, RANK_GAIN, RECORD_CASES, SCHEME_TERMS, SECTOR_CASES, SECTOR_TF } from '@/generators/E/E23.today';
import { runHarness } from '@/generators/harness';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E23.ancient-terms', 'mcq', 'easy', 'c1'],
  ['E23.colonial-effects', 'mcq', 'easy', 'c2'],
  ['E23.planning-terms', 'mcq', 'easy', 'c3'],
  ['E23.early-reform-terms', 'mcq', 'easy', 'c5'],
  ['E23.reform-terms', 'mcq', 'easy', 'c7'],
  ['E23.scheme-aims', 'mcq', 'easy', 'c9'],
  ['E23.tf-early-economy', 'tf', 'easy', 'c1'],
  ['E23.colonial-statements', 'mcq', 'medium', 'c2'],
  ['E23.planning-statements', 'mcq', 'medium', 'c3'],
  ['E23.green-control-statements', 'mcq', 'medium', 'c4'],
  ['E23.stabilise-or-structure', 'mcq', 'medium', 'c6'],
  ['E23.reform-area', 'mcq', 'medium', 'c7'],
  ['E23.niti-statements', 'mcq', 'medium', 'c8'],
  ['E23.tf-sectors', 'tf', 'medium', 'c9'],
  ['E23.colonial-reasoning', 'mcq', 'complex', 'c2'],
  ['E23.control-era-reasoning', 'mcq', 'complex', 'c4'],
  ['E23.early-reform-reasoning', 'mcq', 'complex', 'c5'],
  ['E23.crisis-reasoning', 'mcq', 'complex', 'c6'],
  ['E23.record-reasoning', 'mcq', 'complex', 'c8'],
  ['E23.sector-reasoning', 'mcq', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

function allText(q: Question): string {
  return [q.prompt.text, ...q.conventions, q.explanation, ...q.hints, ...q.working.map((w) => w.text), ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : []), ...(q.kind === 'mcq' || q.kind === 'tf' ? q.errors.flatMap((e) => [e.mistake, e.why]) : [])].join(' ');
}

describe('E23 Indian economy generators', () => {
  it('E23 has 20 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E23');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(1);
    }
  });

  it('meets the Paper 4 rule: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    expect(mcqs.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E23 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    for (const terms of [ANCIENT_TERMS, PLANNING_TERMS, EARLY_REFORM_TERMS, REFORM_TERMS, SCHEME_TERMS]) expect(termsSound(terms)).toBe(true);
    expect(categoriesSound(REFORM_AREAS)).toBe(true);
    expect(sidedSound(COLONIAL_ITEMS, [MANUFACTURES, FARMING])).toBe(true);
    expect(sidedSound(REFORM_KINDS, [STABILISATION, STRUCTURAL])).toBe(true);
    for (const list of [EARLY_TF, COLONIAL_STATEMENTS, PLANNING_STATEMENTS, CONTROL_STATEMENTS, NITI_STATEMENTS, SECTOR_TF]) expect(statementsSound(list)).toBe(true);
    for (const list of [COLONIAL_CASES, CONTROL_CASES, EARLY_REFORM_CASES, CRISIS_CASES, RECORD_CASES, SECTOR_CASES]) expect(fixedItemsSound(list)).toBe(true);
  });

  it('the current figures come from the facts module, with their dates', () => {
    expect(FIGURES.servicesShare).toBe(fact('indiaServicesGvaSharePct', FIGURES_ON));
    expect(FIGURES.farmWorkers).toBe(fact('indiaAgricultureWorkforcePct', FIGURES_ON));
    expect(FIGURES.innovationRank).toBe(fact('indiaInnovationRank', FIGURES_ON));
    expect(FIGURES.doingBusinessRank).toBe(fact('indiaDoingBusinessRank', FIGURES_ON));
    expect(FIGURES.mspMultiple).toBe(fact('mspCostMultiple', FIGURES_ON));
    expect(longDate('2026-01-29')).toBe('29 January 2026');
    const prompts = SECTOR_CASES.map((c) => c.prompt).join(' ');
    for (const date of [FIGURES.servicesAsOf, FIGURES.farmWorkersAsOf, FIGURES.innovationAsOf, FIGURES.doingBusinessAsOf, FIGURES.mspAsOf]) expect(prompts).toContain(date);
  });

  it('sector-reasoning: the worked figures are recomputed', () => {
    expect(MSP_RIGHT).toBe('₹ 3,600');
    expect(RANK_GAIN).toBe(14);
    const wrongMsp = SECTOR_CASES.find((c) => c.correct === MSP_RIGHT)?.wrong.map((w) => w.value);
    expect(wrongMsp).toEqual(['₹ 2,400', '₹ 6,000', '₹ 1,600']);
  });

  it('offers no figure that has gone stale, and nothing that the newer law has overtaken', () => {
    const stale = /53\.89|18\.8%|18\.8 per|47 per cent|\b74 per cent|12\.1 crore|retail trade|40th|63rd/i;
    for (const t of templates) {
      for (let seed = 1; seed <= 120; seed++) expect(allText(buildQuestion(t, seed).question), t.id).not.toMatch(stale);
    }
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

  it('pickers: exactly one option on the side asked', () => {
    const pools: [string, { text: string; side: string }[], Record<string, string>][] = [
      ['E23.colonial-effects', COLONIAL_ITEMS, { 'bring down Indian manufactures': MANUFACTURES, 'consequence seen in Indian farming': FARMING }],
      ['E23.stabilise-or-structure', REFORM_KINDS, { 'a stabilisation measure': STABILISATION, 'a structural reform': STRUCTURAL }],
    ];
    for (const [id, pool, asks] of pools) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 120; seed++) {
        const q = mcq(id, seed);
        const phrase = Object.keys(asks).find((a) => q.prompt.text.includes(a));
        if (phrase === undefined) throw new Error(`no ask in ${q.prompt.text}`);
        const asked = asks[phrase] as string;
        seen.add(asked);
        expect(q.options.map((o) => pool.find((x) => x.text === o.text)?.side).filter((s) => s === asked), id).toHaveLength(1);
        expect(pool.find((x) => x.text === answerText(q))?.side, id).toBe(asked);
      }
      expect(seen.size, id).toBe(2);
    }
  });

  it('reform-area: the answer owns the scene, and the key is its confused partner', () => {
    const owners = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('E23.reform-area', seed);
      const scene = q.prompt.text.split('\n\n')[0] ?? '';
      const owner = REFORM_AREAS.find((c) => c.scenes.includes(scene));
      expect(owner?.name).toBe(answerText(q));
      expect(keyText(q)).toBe(owner?.confused);
      owners.add(owner?.name ?? '');
    }
    expect(owners.size).toBe(REFORM_AREAS.length);
  });

  it('every hand-made item is reachable', () => {
    for (const [id, list] of [
      ['E23.colonial-reasoning', COLONIAL_CASES],
      ['E23.control-era-reasoning', CONTROL_CASES],
      ['E23.early-reform-reasoning', EARLY_REFORM_CASES],
      ['E23.crisis-reasoning', CRISIS_CASES],
      ['E23.record-reasoning', RECORD_CASES],
      ['E23.sector-reasoning', SECTOR_CASES],
    ] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 150; seed++) seen.add(mcq(id, seed).prompt.text);
      expect(seen.size, id).toBe(list.length);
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

  it('prints no source and no diagram reference', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const text = allText(buildQuestion(t, seed).question);
        expect(text, t.id).not.toMatch(/study material|textbook|publisher|the book|\bchapter\b/i);
        expect(text, t.id).not.toMatch(/diagram shows|the figure shows/i);
      }
    }
  });
});
