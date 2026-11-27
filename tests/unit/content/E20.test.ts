import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E01.shared';
import { templates } from '@/generators/E/E20';
import { AGREEMENT_CASES, AGREEMENT_SCENES, AGREEMENT_TERMS } from '@/generators/E/E20.agreements';
import { CONCERN_CASES, DOHA_STATEMENTS, GATT_STATEMENTS, GATT_WTO, ROUND_CASES, ROUND_TF, SIDE_CONCERN, SIDE_GATT, SIDE_STRENGTH, SIDE_WTO, WTO_VIEWS } from '@/generators/E/E20.history';
import { INTEGRATION_CASES, RTA_SCENES, RTA_TERMS, RTA_TF } from '@/generators/E/E20.rtas';
import { BODY_SCENES, BODY_TERMS, BREACH_MFN, BREACH_NT, OK_DUTY, OK_FTA, PRINCIPLE_TERMS, TREATMENT_CASES, TREATMENT_SCENES } from '@/generators/E/E20.wto';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E20.rta-form-by-name', 'mcq', 'easy', 'c1'],
  ['E20.gatt-or-wto', 'mcq', 'easy', 'c3'],
  ['E20.wto-body-by-name', 'mcq', 'easy', 'c5'],
  ['E20.wto-principle-by-name', 'mcq', 'easy', 'c7'],
  ['E20.wto-agreement-by-name', 'mcq', 'easy', 'c8'],
  ['E20.concern-or-strength', 'mcq', 'easy', 'c9'],
  ['E20.tf-regional-agreements', 'tf', 'easy', 'c1'],
  ['E20.rta-form-from-scene', 'mcq', 'medium', 'c2'],
  ['E20.gatt-statements', 'mcq', 'medium', 'c3'],
  ['E20.wto-body-from-scene', 'mcq', 'medium', 'c5'],
  ['E20.mfn-or-national-treatment', 'mcq', 'medium', 'c6'],
  ['E20.wto-agreement-from-scene', 'mcq', 'medium', 'c8'],
  ['E20.doha-and-g20-statements', 'mcq', 'medium', 'c9'],
  ['E20.tf-uruguay-round', 'tf', 'medium', 'c4'],
  ['E20.integration-reasoning', 'mcq', 'complex', 'c2'],
  ['E20.uruguay-reasoning', 'mcq', 'complex', 'c4'],
  ['E20.non-discrimination-reasoning', 'mcq', 'complex', 'c6'],
  ['E20.bound-rate-ceiling', 'mcq', 'complex', 'c7'],
  ['E20.agreement-reasoning', 'mcq', 'complex', 'c8'],
  ['E20.concerns-reasoning', 'mcq', 'complex', 'c9'],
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

describe('E20 trade negotiations generators', () => {
  it('E20 has 20 templates as planned', () => {
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E20');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(['E20.rta-form-by-name', 'E20.wto-body-by-name', 'E20.wto-body-from-scene', 'E20.bound-rate-ceiling', 'E20.doha-and-g20-statements', 'E20.uruguay-reasoning', 'E20.wto-agreement-from-scene'].includes(id) ? 2 : 1);
    }
  });

  it('meets the Paper 4 rule: at least 6 MCQs per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    for (const d of ['easy', 'medium', 'complex'] as const) expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E20 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  });

  it('the banks behind the templates are sound', () => {
    for (const terms of [RTA_TERMS, BODY_TERMS, PRINCIPLE_TERMS, AGREEMENT_TERMS]) expect(termsSound(terms)).toBe(true);
    for (const list of [RTA_SCENES, BODY_SCENES, TREATMENT_SCENES, AGREEMENT_SCENES]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(GATT_WTO, [SIDE_GATT, SIDE_WTO])).toBe(true);
    expect(sidedSound(WTO_VIEWS, [SIDE_CONCERN, SIDE_STRENGTH])).toBe(true);
    for (const list of [RTA_TF, GATT_STATEMENTS, ROUND_TF, DOHA_STATEMENTS]) expect(statementsSound(list)).toBe(true);
    for (const list of [INTEGRATION_CASES, ROUND_CASES, TREATMENT_CASES, AGREEMENT_CASES, CONCERN_CASES]) expect(fixedItemsSound(list)).toBe(true);
  });

  it('the classifications are the agreed ones', () => {
    const owner = (text: string) => TREATMENT_SCENES.find((c) => c.scenes.some((s) => s.startsWith(text)))?.name;
    expect(owner('After clearing customs')).toBe(BREACH_NT);
    expect(owner('Country R cuts')).toBe(BREACH_MFN);
    expect(owner('Country U charges')).toBe(OK_DUTY);
    expect(owner('Members of a free-trade area')).toBe(OK_FTA);
    const side = (items: { text: string; side: string }[], text: string) => items.find((x) => x.text === text)?.side;
    expect(side(GATT_WTO, 'It covers services and intellectual property as well as goods.')).toBe(SIDE_WTO);
    expect(side(WTO_VIEWS, 'Tariffs rise with each stage of processing of a product.')).toBe(SIDE_CONCERN);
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

  it('bound-rate-ceiling: compares the proposal with the bound rate, and no wrong option reaches the right conclusion', () => {
    const verdicts = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('E20.bound-rate-ceiling', seed);
      const [bound, applied, proposed] = [...q.prompt.text.matchAll(/(\d+)%/g)].map((m) => Number(m[1])) as [number, number, number];
      expect(applied).toBeLessThan(bound);
      expect(proposed).toBeGreaterThan(applied);
      const yes = proposed <= bound;
      verdicts.add(yes ? 'yes' : 'no');
      expect(answerText(q).startsWith(yes ? 'Yes:' : 'No:')).toBe(true);
      for (const o of q.options) if (o.id !== q.answer) expect(o.text.startsWith(yes ? 'No:' : 'Yes:')).toBe(true);
      expect(keyText(q)).toContain(yes ? `${applied}% now charged is the ceiling` : 'floor');
    }
    expect(verdicts.size).toBe(2);
  });

  it('category templates: the answer owns the scene and the key is its confused partner', () => {
    const cats: [string, typeof RTA_SCENES][] = [
      ['E20.rta-form-from-scene', RTA_SCENES],
      ['E20.wto-body-from-scene', BODY_SCENES],
      ['E20.mfn-or-national-treatment', TREATMENT_SCENES],
      ['E20.wto-agreement-from-scene', AGREEMENT_SCENES],
    ];
    for (const [id, list] of cats) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = mcq(id, seed);
        const scene = q.prompt.text.split('\n\n')[0];
        const owner = list.find((c) => c.scenes.includes(scene ?? ''));
        expect(owner?.name, id).toBe(answerText(q));
        expect(keyText(q), id).toBe(owner?.confused);
        for (const barred of owner?.alsoFits ?? []) expect(q.options.map((o) => o.text), id).not.toContain(barred);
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

  it('prints no source, no changing figure and only the fixed historic years', () => {
    const fixed = new Set(['1948', '1974', '1986', '1990', '1993', '1994', '1995', '2001', '2009']);
    for (const t of templates) {
      for (let seed = 1; seed <= 60; seed++) {
        const q: Question = buildQuestion(t, seed).question;
        const text = [q.prompt.text, ...q.conventions, q.explanation, ...q.working.map((w) => w.text), ...(q.kind === 'mcq' ? q.options.map((o) => o.text) : [])].join(' ');
        expect(text, t.id).not.toMatch(/study material|textbook|publisher|the book|\bchapter\b/i);
        expect(text, t.id).not.toMatch(/\b16[4-9] members\b|\b95%|\bJuly 1995\b|\bJanuary 1995\b/);
        for (const m of text.matchAll(/\b(19|20)\d{2}\b/g)) expect(fixed.has(m[0]), `${t.id}: ${m[0]}`).toBe(true);
      }
    }
  });
});
