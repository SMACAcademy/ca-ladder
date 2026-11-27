import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E22';
import {
  ATTRACTS,
  BENEFIT,
  BENEFIT_STATEMENTS,
  DISCOURAGES,
  FDI_EFFECTS,
  HOST_FACTORS,
  INDIA_CASES,
  INDIA_TF,
  MOTIVES,
  MOTIVE_CASES,
  PROBLEM,
  PROBLEMS,
  PROBLEM_CASES,
} from '@/generators/E/E22.effects';
import {
  CAPITAL_FLOWS,
  CAPITAL_TERMS,
  FDI_BASICS_TF,
  FDI_FPI_CASES,
  FDI_FPI_ITEMS,
  FDI_SIDE,
  FPI_SIDE,
  KIND_SCENES,
  KIND_TERMS,
  MODE_SCENES,
  MODE_TERMS,
  ROW_DEPOSITS,
  ROW_EQUITY,
  ROW_LOANS,
  ROW_PORTFOLIO,
  ROW_REINVESTED,
} from '@/generators/E/E22.forms';
import { FDI, FPI, LINE_RULE, STAKE_LINE, STAKE_LINE_FROM } from '@/generators/E/E22.shared';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound, type Category } from '@/generators/E/E01.shared';
import { readNumber } from '@/generators/shared/objective';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E22.capital-term', 'mcq', 'easy', 'c1'],
  ['E22.fdi-kind-term', 'mcq', 'easy', 'c3'],
  ['E22.fdi-or-fpi', 'mcq', 'easy', 'c4'],
  ['E22.attracts-or-discourages', 'mcq', 'easy', 'c5'],
  ['E22.fdi-mode-term', 'mcq', 'easy', 'c6'],
  ['E22.benefit-or-problem', 'mcq', 'easy', 'c7'],
  ['E22.tf-fdi-basics', 'tf', 'easy', 'c2'],
  ['E22.capital-flow-scene', 'mcq', 'medium', 'c1'],
  ['E22.stake-after-issue', 'mcq', 'medium', 'c2'],
  ['E22.fdi-kind-scene', 'mcq', 'medium', 'c3'],
  ['E22.fdi-motive-scene', 'mcq', 'medium', 'c5'],
  ['E22.fdi-mode-scene', 'mcq', 'medium', 'c6'],
  ['E22.fdi-problem-scene', 'mcq', 'medium', 'c8'],
  ['E22.tf-india-routes', 'tf', 'medium', 'c9'],
  ['E22.fdi-from-components', 'mcq', 'complex', 'c2'],
  ['E22.fdi-fpi-reasoning', 'mcq', 'complex', 'c4'],
  ['E22.fdi-motive-reasoning', 'mcq', 'complex', 'c5'],
  ['E22.benefit-statements', 'mcq', 'complex', 'c7'],
  ['E22.fdi-problem-reasoning', 'mcq', 'complex', 'c8'],
  ['E22.india-fdi-reasoning', 'mcq', 'complex', 'c9'],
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

describe('E22 international capital movements generators', () => {
  it('E22 has 20 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E22');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(1);
    }
  });

  it('meets the Paper 4 rule: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E22 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  });

  it('the banks behind the templates are sound', () => {
    for (const terms of [CAPITAL_TERMS, KIND_TERMS, MODE_TERMS]) expect(termsSound(terms)).toBe(true);
    for (const list of [CAPITAL_FLOWS, KIND_SCENES, MODE_SCENES, MOTIVES, PROBLEMS]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(FDI_FPI_ITEMS, [FDI_SIDE, FPI_SIDE])).toBe(true);
    expect(sidedSound(HOST_FACTORS, [ATTRACTS, DISCOURAGES])).toBe(true);
    expect(sidedSound(FDI_EFFECTS, [BENEFIT, PROBLEM])).toBe(true);
    for (const list of [FDI_BASICS_TF, INDIA_TF, BENEFIT_STATEMENTS]) expect(statementsSound(list)).toBe(true);
    for (const list of [FDI_FPI_CASES, MOTIVE_CASES, PROBLEM_CASES, INDIA_CASES]) expect(fixedItemsSound(list)).toBe(true);
  });

  it('overlapping modes are never offered against a scene they also fit', () => {
    const acquire = MODE_SCENES.find((c) => c.name === 'Acquiring a controlling interest');
    expect(acquire?.alsoFits).toEqual(['Brownfield investment', 'Merger']);
    for (let seed = 1; seed <= 300; seed++) {
      const q = mcq('E22.fdi-mode-scene', seed);
      const owner = MODE_SCENES.find((c) => c.scenes.includes(q.prompt.text.split('\n\n')[0] ?? ''));
      for (const o of q.options) expect(owner?.alsoFits ?? [], q.id).not.toContain(o.text);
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
        expect(t.verify(tampered(q) as never), `${t.id} ${seed} accepts a wrong answer`).toBe(false);
      }
      expect(letters.size, t.id).toBe(4);
    }
  });

  it('stake-after-issue: recomputes on the capital after the issue and reaches every shape', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      const q = mcq('E22.stake-after-issue', seed);
      const before = readNumber(/has ([\d,]+) equity/.exec(q.prompt.text)?.[1]);
      const issued = readNumber(/further ([\d,]+) equity/.exec(q.prompt.text)?.[1]);
      const stake = (issued * 100) / (before + issued);
      const pre = (issued * 100) / before;
      expect(answerText(q).startsWith(`${stake.toFixed(2)}%`), q.id).toBe(true);
      expect(answerText(q).endsWith(stake >= STAKE_LINE ? FDI : FPI), q.id).toBe(true);
      expect(keyText(q).startsWith(`${stake.toFixed(2)}%`), q.id).toBe(true);
      expect(q.conventions).toContain(LINE_RULE);
      if (stake === STAKE_LINE) seen.add('on the line');
      else if (stake < STAKE_LINE && pre >= STAKE_LINE) seen.add('between the bases');
      else if (stake < STAKE_LINE) seen.add('below');
      else seen.add('above');
    }
    expect([...seen].sort()).toEqual(['above', 'below', 'between the bases', 'on the line']);
  });

  it('stake-after-issue: a hand case', () => {
    expect((1000000 * 100) / (9000000 + 1000000)).toBe(STAKE_LINE);
    expect(STAKE_LINE).toBe(10);
    expect(STAKE_LINE_FROM).toBe('17 October 2019');
    expect(LINE_RULE).toContain('17 October 2019');
  });

  it('fdi-from-components: only the three components are added', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('E22.fdi-from-components', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const amt = (l: string) => readNumber(rows.find((r) => r[0] === l)?.[1]);
      const fdi = amt(ROW_EQUITY) + amt(ROW_REINVESTED) + amt(ROW_LOANS);
      expect(readNumber(answerText(q)), q.id).toBe(fdi);
      expect(readNumber(keyText(q)), q.id).toBe(amt(ROW_EQUITY));
      expect(amt(ROW_PORTFOLIO) + amt(ROW_DEPOSITS)).toBeGreaterThan(0);
    }
  });

  it('category templates: the answer owns the scene, and the key is its confused partner', () => {
    const cats: [string, Category[]][] = [
      ['E22.capital-flow-scene', CAPITAL_FLOWS],
      ['E22.fdi-kind-scene', KIND_SCENES],
      ['E22.fdi-mode-scene', MODE_SCENES],
      ['E22.fdi-motive-scene', MOTIVES],
      ['E22.fdi-problem-scene', PROBLEMS],
    ];
    for (const [id, list] of cats) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const owner = list.find((c) => c.scenes.includes(q.prompt.text.split('\n\n')[0] ?? ''));
        expect(owner?.name, id).toBe(answerText(q));
        expect(keyText(q), id).toBe(owner?.confused);
      }
    }
  });

  it('the classifications are the agreed ones', () => {
    const side = (items: { text: string; side: string }[], text: string) => items.find((x) => x.text === text)?.side;
    expect(side(FDI_FPI_ITEMS, 'It is largely speculative.')).toBe(FPI_SIDE);
    expect(side(FDI_FPI_ITEMS, 'It often brings technology along with the money.')).toBe(FDI_SIDE);
    expect(side(FDI_EFFECTS, 'The market power of domestic monopolies is weakened.')).toBe(BENEFIT);
    expect(side(FDI_EFFECTS, 'Large repatriation of profits strains the balance of payments.')).toBe(PROBLEM);
    expect(side(HOST_FACTORS, 'High inflation and a volatile exchange rate')).toBe(DISCOURAGES);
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

  it('prints no source, no flow or cap figure, and no date but the fact’s', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q: Question = buildQuestion(t, seed).question;
        const text = [q.prompt.text, ...q.conventions, q.explanation, ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : [])].join(' ');
        expect(text, t.id).not.toMatch(/study material|textbook|publisher|the book|\bchapter\b/i);
        expect(text.replaceAll(STAKE_LINE_FROM, ''), t.id).not.toMatch(/\b(19|20)\d{2}\b/);
        expect(text, t.id).not.toMatch(/US\$|\bbillion\b|\d+% FDI/i);
      }
    }
  });
});
