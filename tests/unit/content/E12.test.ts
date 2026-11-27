import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E12';
import { BUSINESSES, CYCLICAL, DECISION_CASES, HISTORY_CASES, HISTORY_TF, STEADIER } from '@/generators/E/E12.business';
import { CAUSES, CAUSE_SIDES, ECONOMISTS, EXTERNAL, EXTERNAL_CASES, INTERNAL, INTERNAL_CASES, KALDOR, HAWTREY, PIGOU, SCHUMPETER, KEYNES } from '@/generators/E/E12.causes';
import { CONTRACTION, CYCLE, EXPANSION, MEANING_TERMS, MEANING_TF, PEAK, PHASES, PHASE_CASES, PHASE_STATEMENTS, PHASE_TERMS, TROUGH } from '@/generators/E/E12.phases';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E12.shared';
import {
  COINCIDENT,
  FEATURE_STATEMENTS,
  FEATURE_TF,
  INDICATORS,
  INDICATOR_CASES,
  IS_COINCIDENT,
  IS_LAGGING,
  IS_LEADING,
  LAGGING,
  LEADING,
  NOT_AHEAD,
  NOT_IN_STEP,
} from '@/generators/E/E12.signals';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E12.meaning-term', 'mcq', 'easy', 'c1'],
  ['E12.phase-term', 'mcq', 'easy', 'c2'],
  ['E12.phase-order', 'mcq', 'easy', 'c2'],
  ['E12.indicator-kind', 'mcq', 'easy', 'c4'],
  ['E12.economist-theory', 'mcq', 'easy', 'c6'],
  ['E12.internal-or-external', 'mcq', 'easy', 'c7'],
  ['E12.tf-meaning', 'tf', 'easy', 'c1'],
  ['E12.phase-scene', 'mcq', 'medium', 'c2'],
  ['E12.phase-statements', 'mcq', 'medium', 'c3'],
  ['E12.indicator-timing', 'mcq', 'medium', 'c4'],
  ['E12.feature-statements', 'mcq', 'medium', 'c5'],
  ['E12.cause-scene', 'mcq', 'medium', 'c6'],
  ['E12.cyclical-business', 'mcq', 'medium', 'c9'],
  ['E12.tf-features', 'tf', 'medium', 'c5'],
  ['E12.tf-history', 'tf', 'medium', 'c8'],
  ['E12.phase-reasoning', 'mcq', 'complex', 'c3'],
  ['E12.indicator-reasoning', 'mcq', 'complex', 'c4'],
  ['E12.internal-cause-reasoning', 'mcq', 'complex', 'c6'],
  ['E12.external-cause-reasoning', 'mcq', 'complex', 'c7'],
  ['E12.history-reasoning', 'mcq', 'complex', 'c8'],
  ['E12.decision-reasoning', 'mcq', 'complex', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';
const ASK_CORRECT = 'Which of these statements is correct?';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

describe('E12 business cycles generators', () => {
  it('E12 has 21 templates as planned', () => {
    expect(templates).toHaveLength(21);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E12');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(1);
    }
  });

  it('meets the Paper 4 rule: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    expect(mcqs.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E12 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    for (const terms of [MEANING_TERMS, PHASE_TERMS, ECONOMISTS]) expect(termsSound(terms)).toBe(true);
    for (const list of [PHASES, CAUSES]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(INDICATORS, [LEADING, LAGGING, COINCIDENT], 3)).toBe(true);
    expect(sidedSound(CAUSE_SIDES, [INTERNAL, EXTERNAL])).toBe(true);
    expect(sidedSound(BUSINESSES, [CYCLICAL, STEADIER])).toBe(true);
    for (const list of [MEANING_TF, PHASE_STATEMENTS, FEATURE_STATEMENTS, FEATURE_TF, HISTORY_TF]) expect(statementsSound(list)).toBe(true);
    for (const list of [PHASE_CASES, INDICATOR_CASES, INTERNAL_CASES, EXTERNAL_CASES, HISTORY_CASES, DECISION_CASES]) expect(fixedItemsSound(list)).toBe(true);
  });

  it('the classifications are the agreed ones', () => {
    const side = (items: { text: string; side: string }[], text: string) => items.find((x) => x.text === text)?.side;
    expect(CYCLE).toEqual([EXPANSION, PEAK, CONTRACTION, TROUGH]);
    expect(side(INDICATORS, 'New orders for plant and equipment')).toBe(LEADING);
    expect(side(INDICATORS, 'The unemployment rate')).toBe(LAGGING);
    expect(side(INDICATORS, 'Gross Domestic Product')).toBe(COINCIDENT);
    expect(side(CAUSE_SIDES, 'Variations in government spending')).toBe(INTERNAL);
    expect(side(CAUSE_SIDES, 'Post-war reconstruction')).toBe(EXTERNAL);
    expect(side(CAUSE_SIDES, 'Population growth')).toBe(EXTERNAL);
    expect(side(BUSINESSES, 'A house-builder')).toBe(CYCLICAL);
    const said = (name: string) => ECONOMISTS.find((e) => e.term === name)?.definition ?? '';
    expect(said(KEYNES)).toContain('effective demand');
    expect(said(HAWTREY)).toContain('monetary');
    expect(said(PIGOU)).toContain('optimism');
    expect(said(SCHUMPETER)).toContain('innovations');
    expect(said(KALDOR)).toContain('cobweb');
  });

  it('no indicator bank uses a name that is listed under two kinds', () => {
    const banned = /share|stock|interest|profit|inflation|consumer price/i;
    for (const i of INDICATORS) expect(i.text, i.text).not.toMatch(banned);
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

  it('phase-order: the answer is the next phase and the key is the one before', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed++) {
      const q = mcq('E12.phase-order', seed);
      const i = CYCLE.findIndex((p) => q.prompt.text.includes(`the ${p.toLowerCase()} phase`));
      seen.add(CYCLE[i] as string);
      expect(answerText(q)).toBe(CYCLE[(i + 1) % 4]);
      expect(keyText(q)).toBe(CYCLE[(i + 3) % 4]);
      expect(new Set(q.options.map((o) => o.text))).toEqual(new Set(CYCLE));
    }
    expect(seen.size).toBe(4);
  });

  it('indicator-timing: recomputes the kind from the two months in the table, on all three branches', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 300; seed++) {
      const q = mcq('E12.indicator-timing', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const output = MONTHS.indexOf(rows[0]?.[1] ?? '');
      const series = MONTHS.indexOf(rows[1]?.[1] ?? '');
      expect(output).toBeGreaterThanOrEqual(0);
      expect(series).toBeGreaterThanOrEqual(0);
      const want = series < output ? IS_LEADING : series > output ? IS_LAGGING : IS_COINCIDENT;
      expect(answerText(q)).toBe(want);
      seen.add(want);
      const texts = q.options.map((o) => o.text);
      // The "not an indicator" option never claims the kind that is right.
      expect(texts).toContain(want === IS_LEADING ? NOT_IN_STEP : NOT_AHEAD);
      expect(keyText(q)).toBe(want === IS_LEADING ? IS_LAGGING : IS_LEADING);
    }
    expect(seen.size).toBe(3);
  });

  it('pickers: exactly one option on the side asked', () => {
    const pools: [string, { text: string; side: string }[], Record<string, string>][] = [
      ['E12.indicator-kind', INDICATORS, { 'a leading': LEADING, 'a lagging': LAGGING, 'a coincident': COINCIDENT }],
      ['E12.internal-or-external', CAUSE_SIDES, { 'an internal': INTERNAL, 'an external': EXTERNAL }],
      ['E12.cyclical-business', BUSINESSES, { 'a cyclical business': CYCLICAL, 'hold up best': STEADIER }],
    ];
    for (const [id, pool, asks] of pools) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 120; seed++) {
        const q = mcq(id, seed);
        const phrase = Object.keys(asks).find((a) => q.prompt.text.includes(a));
        if (phrase === undefined) throw new Error(`no ask in ${q.prompt.text}`);
        const asked = asks[phrase] as string;
        seen.add(asked);
        const sides = q.options.map((o) => pool.find((x) => x.text === o.text)?.side);
        expect(sides.filter((s) => s === asked), id).toHaveLength(1);
        expect(pool.find((x) => x.text === answerText(q))?.side, id).toBe(asked);
      }
      expect(seen.size, id).toBe(Object.keys(asks).length);
    }
  });

  it('statement templates: one statement of the asked verdict, three of the other', () => {
    const pools: [string, { text: string; truth: boolean }[]][] = [
      ['E12.phase-statements', PHASE_STATEMENTS],
      ['E12.feature-statements', FEATURE_STATEMENTS],
    ];
    for (const [id, pool] of pools) {
      const asks = new Set<boolean>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const askCorrect = q.prompt.text.endsWith(ASK_CORRECT);
        asks.add(askCorrect);
        const truths = q.options.map((o) => pool.find((s) => s.text === o.text)?.truth);
        expect(truths.filter((t) => t === askCorrect), id).toHaveLength(1);
        expect(pool.find((s) => s.text === answerText(q))?.truth, id).toBe(askCorrect);
      }
      expect(asks.size, id).toBe(2);
    }
  });

  it('category and term templates: the answer owns the scene or meaning, and the key is its confused partner', () => {
    for (const [id, list] of [
      ['E12.phase-scene', PHASES],
      ['E12.cause-scene', CAUSES],
    ] as const) {
      const owners = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = mcq(id, seed);
        const scene = q.prompt.text.split('\n\n')[0] ?? '';
        const owner = list.find((c) => c.scenes.includes(scene));
        expect(owner?.name, id).toBe(answerText(q));
        expect(keyText(q), id).toBe(owner?.confused);
        for (const barred of owner?.alsoFits ?? []) expect(q.options.map((o) => o.text), id).not.toContain(barred);
        owners.add(owner?.name ?? '');
      }
      expect(owners.size, id).toBe(list.length);
    }
    for (const [id, terms] of [
      ['E12.meaning-term', MEANING_TERMS],
      ['E12.phase-term', PHASE_TERMS],
      ['E12.economist-theory', ECONOMISTS],
    ] as const) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const answer = answerText(q);
        const t = terms.find((x) => x.term === answer || x.definition === answer);
        expect(t, id).toBeDefined();
        expect(q.prompt.text.includes(t?.definition ?? '') || q.prompt.text.includes(t?.term ?? ''), id).toBe(true);
        const confused = terms.find((x) => x.term === t?.confused);
        expect([confused?.term, confused?.definition], id).toContain(keyText(q));
      }
    }
  });

  it('every hand-made item is reachable', () => {
    for (const [id, list] of [
      ['E12.phase-reasoning', PHASE_CASES],
      ['E12.indicator-reasoning', INDICATOR_CASES],
      ['E12.internal-cause-reasoning', INTERNAL_CASES],
      ['E12.external-cause-reasoning', EXTERNAL_CASES],
      ['E12.history-reasoning', HISTORY_CASES],
      ['E12.decision-reasoning', DECISION_CASES],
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

  it('prints no source and no diagram reference; only the history questions print a year', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q: Question = buildQuestion(t, seed).question;
        const text = [q.prompt.text, ...q.conventions, q.explanation, ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : [])].join(' ');
        expect(text, t.id).not.toMatch(/study material|textbook|publisher|the book|\bchapter\b/i);
        expect(text, t.id).not.toMatch(/diagram shows|the figure shows/i);
        if (t.conceptId !== 'c8') expect(text, t.id).not.toMatch(/\b(19|20)\d{2}\b/);
      }
    }
  });
});
