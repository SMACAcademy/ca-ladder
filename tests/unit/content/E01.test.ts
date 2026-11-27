import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/E/E01';
import {
  BRANCH_TERMS,
  ECONOMICS_CASES,
  ECONOMICS_STATEMENTS,
  GRID_ITEMS,
  MACRO,
  MICRO,
  MICRO_MACRO_ITEMS,
  MICRO_MACRO_STATEMENTS,
  MICRO_MACRO_TF,
  NORMATIVE,
  POSITIVE,
  POSITIVE_NORMATIVE_ITEMS,
  POSITIVE_NORMATIVE_STATEMENTS,
  POSITIVE_NORMATIVE_TF,
  pairLabel,
} from '@/generators/E/E01.meaning';
import {
  ART,
  FEATURES,
  FEATURE_TERMS,
  NATURE_CASES,
  NATURE_TF,
  SCIENCE,
  SCIENCE_ART_CASES,
  SCIENCE_ART_ITEMS,
  SCIENCE_ART_STATEMENTS,
} from '@/generators/E/E01.nature';
import {
  DECISIONS,
  DECISION_CASES,
  DECISION_STATEMENTS,
  ENVIRONMENTAL,
  ENVIRONMENT_PARTS,
  ISSUE_ITEMS,
  OPERATIONAL,
  OPERATIONAL_AREAS,
  RESPONSE_ITEMS,
  SCOPE_TF,
} from '@/generators/E/E01.scope';
import { categoriesSound, fixedItemsSound, sidedSound, statementsSound, termsSound } from '@/generators/E/E01.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['E01.branch-term', 'mcq', 'easy', 'c1'],
  ['E01.micro-or-macro', 'mcq', 'easy', 'c2'],
  ['E01.positive-or-normative', 'mcq', 'easy', 'c3'],
  ['E01.science-or-art', 'mcq', 'easy', 'c4'],
  ['E01.feature-term', 'mcq', 'easy', 'c5'],
  ['E01.operational-or-environmental', 'mcq', 'easy', 'c6'],
  ['E01.decision-area', 'mcq', 'easy', 'c8'],
  ['E01.tf-positive-normative', 'tf', 'easy', 'c3'],
  ['E01.economics-and-business-economics', 'mcq', 'medium', 'c1'],
  ['E01.micro-macro-statements', 'mcq', 'medium', 'c2'],
  ['E01.positive-normative-statements', 'mcq', 'medium', 'c3'],
  ['E01.science-and-art-statements', 'mcq', 'medium', 'c4'],
  ['E01.feature-at-work', 'mcq', 'medium', 'c5'],
  ['E01.operational-area', 'mcq', 'medium', 'c6'],
  ['E01.environment-part', 'mcq', 'medium', 'c7'],
  ['E01.decision-making-statements', 'mcq', 'medium', 'c8'],
  ['E01.tf-micro-macro', 'tf', 'medium', 'c2'],
  ['E01.tf-scope', 'tf', 'medium', 'c6'],
  ['E01.positive-normative-micro-macro', 'mcq', 'complex', 'c3'],
  ['E01.theory-and-application', 'mcq', 'complex', 'c1'],
  ['E01.nature-reasoning', 'mcq', 'complex', 'c5'],
  ['E01.science-and-art-at-work', 'mcq', 'complex', 'c4'],
  ['E01.change-or-response', 'mcq', 'complex', 'c7'],
  ['E01.decision-reasoning', 'mcq', 'complex', 'c8'],
  ['E01.tf-nature', 'tf', 'complex', 'c5'],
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

/** The same question with the answer moved to another option: verify must reject it. */
function tampered(q: McqQuestion): McqQuestion {
  const other = q.options.find((o) => o.id !== q.answer)?.id as OptionId;
  return { ...q, answer: other };
}

/** Templates raised above version 1 by the examiner's corrections. */
const VERSIONS: Record<string, number> = { 'E01.feature-at-work': 3, 'E01.environment-part': 3, 'E01.decision-reasoning': 2, 'E01.feature-term': 2 };

describe('E01 nature and scope of business economics generators', () => {
  it('E01 has 25 templates as planned', () => {
    expect(templates).toHaveLength(25);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('E01');
      expect(t.marks, id).toBe(kind === 'tf' ? 2 : 1);
      expect(t.version, id).toBe(VERSIONS[id] ?? 1);
    }
  });

  it('meets ruling B1: at least 18 MCQs, at least 6 per difficulty and at least 70% MCQ', () => {
    const mcqs = templates.filter((t) => t.kind === 'mcq');
    expect(mcqs.length).toBeGreaterThanOrEqual(18);
    for (const d of ['easy', 'medium', 'complex'] as const) {
      expect(mcqs.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
    }
    expect(mcqs.length / templates.length).toBeGreaterThanOrEqual(0.7);
  });

  it('all E01 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('the banks behind the templates are sound', () => {
    for (const terms of [BRANCH_TERMS, FEATURE_TERMS]) expect(termsSound(terms)).toBe(true);
    for (const list of [FEATURES, OPERATIONAL_AREAS, ENVIRONMENT_PARTS, DECISIONS]) expect(categoriesSound(list)).toBe(true);
    expect(sidedSound(MICRO_MACRO_ITEMS, [MICRO, MACRO])).toBe(true);
    expect(sidedSound(POSITIVE_NORMATIVE_ITEMS, [POSITIVE, NORMATIVE])).toBe(true);
    expect(sidedSound(SCIENCE_ART_ITEMS, [SCIENCE, ART])).toBe(true);
    expect(sidedSound(ISSUE_ITEMS, [OPERATIONAL, ENVIRONMENTAL])).toBe(true);
    expect(sidedSound(RESPONSE_ITEMS, [OPERATIONAL, ENVIRONMENTAL])).toBe(true);
    for (const list of [
      ECONOMICS_STATEMENTS,
      MICRO_MACRO_STATEMENTS,
      MICRO_MACRO_TF,
      POSITIVE_NORMATIVE_STATEMENTS,
      POSITIVE_NORMATIVE_TF,
      SCIENCE_ART_STATEMENTS,
      NATURE_TF,
      SCOPE_TF,
      DECISION_STATEMENTS,
    ]) {
      expect(statementsSound(list)).toBe(true);
    }
    for (const list of [ECONOMICS_CASES, NATURE_CASES, SCIENCE_ART_CASES, DECISION_CASES]) expect(fixedItemsSound(list)).toBe(true);
    expect(new Set(GRID_ITEMS.map((g) => g.text)).size).toBe(GRID_ITEMS.length);
  });

  it('the classifications are the agreed ones', () => {
    const side = (items: { text: string; side: string }[], text: string) => items.find((x) => x.text === text)?.side;
    // An industry is microeconomic; the general price level is macroeconomic.
    expect(side(MICRO_MACRO_ITEMS, 'The output and costs of the cement industry')).toBe(MICRO);
    expect(side(MICRO_MACRO_ITEMS, 'The general level of prices and the rate of inflation')).toBe(MACRO);
    // A testable prediction about a policy is positive; a ranking of goals and a recommendation with a figure are normative.
    expect(side(POSITIVE_NORMATIVE_ITEMS, 'Raising the tax on cigarettes will reduce smoking among the young.')).toBe(POSITIVE);
    expect(side(POSITIVE_NORMATIVE_ITEMS, 'If the minimum wage is set above the market wage, some workers will lose their jobs.')).toBe(POSITIVE);
    expect(side(POSITIVE_NORMATIVE_ITEMS, 'Controlling inflation is more important than reducing unemployment.')).toBe(NORMATIVE);
    expect(side(POSITIVE_NORMATIVE_ITEMS, 'Bus fares should be cut to ₹ 15 so that more people use buses.')).toBe(NORMATIVE);
    // Prediction is science; applying principles to a target is art.
    expect(side(SCIENCE_ART_ITEMS, 'Its relationships can be used to predict what is likely to happen, for example to sales after a price cut.')).toBe(SCIENCE);
    expect(side(SCIENCE_ART_ITEMS, 'A manager uses its principles to choose the price that best meets the firm’s profit target.')).toBe(ART);
    // The firm's borrowing decision is operational; the policy rate is environmental; the response to an outside change is operational.
    expect(side(ISSUE_ITEMS, 'Deciding how much the firm should borrow to build a new plant')).toBe(OPERATIONAL);
    expect(side(ISSUE_ITEMS, 'A change in the policy rate of the central bank')).toBe(ENVIRONMENTAL);
    expect(side(RESPONSE_ITEMS, 'Because loans have become dearer, the firm decides to put off buying a new machine.')).toBe(OPERATIONAL);
    expect(side(RESPONSE_ITEMS, 'The central bank raises its policy rate, making loans dearer for every borrower in the country.')).toBe(ENVIRONMENTAL);
    // Every grid item says positive or normative and micro or macro, and its trap names an axis.
    for (const g of GRID_ITEMS) {
      expect([POSITIVE, NORMATIVE], g.text).toContain(g.a);
      expect(['microeconomic', 'macroeconomic'], g.text).toContain(g.b);
    }
    // Statements of the nature: business economics is normative, both science and art, and micro-based.
    const truth = (list: { text: string; truth: boolean }[], text: string) => list.find((s) => s.text === text)?.truth;
    expect(truth(POSITIVE_NORMATIVE_STATEMENTS, 'Business economics is mainly normative, because it advises a firm on what it should do to reach its goals.')).toBe(true);
    expect(truth(SCIENCE_ART_STATEMENTS, 'Business economics is both a science and an art.')).toBe(true);
    expect(truth(NATURE_TF, 'Business economics deals with the economy as a whole, so it is a branch of macroeconomics.')).toBe(false);
    expect(truth(MICRO_MACRO_TF, 'Macroeconomics is the study of large firms and microeconomics the study of small firms.')).toBe(false);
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

  it('micro-or-macro: exactly one option on the side asked; the industry is the key when it is a wrong option', () => {
    let industryKey = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('E01.micro-or-macro', seed);
      const asked = q.prompt.text.endsWith('studied in macroeconomics?') ? MACRO : MICRO;
      const sides = q.options.map((o) => MICRO_MACRO_ITEMS.find((x) => x.text === o.text)?.side);
      expect(sides.filter((s) => s === asked)).toHaveLength(1);
      expect(MICRO_MACRO_ITEMS.find((x) => x.text === answerText(q))?.side).toBe(asked);
      const industry = 'The output and costs of the cement industry';
      if (asked === MACRO && q.options.some((o) => o.text === industry)) {
        expect(keyText(q)).toBe(industry);
        industryKey += 1;
      }
    }
    expect(industryKey).toBeGreaterThan(0);
  });

  it('positive-normative-micro-macro: the answer is the item’s pair and the key flips its trap axis', () => {
    const other = (pair: [string, string], v: string) => (pair[0] === v ? pair[1] : pair[0]);
    for (let seed = 1; seed <= 120; seed++) {
      const q = mcq('E01.positive-normative-micro-macro', seed);
      const quoted = /^“([^”]+)”/.exec(q.prompt.text)?.[1];
      const it = GRID_ITEMS.find((g) => g.text === quoted);
      if (!it) throw new Error(`no grid item for seed ${seed}`);
      expect(answerText(q)).toBe(pairLabel(it.a, it.b));
      const key = it.trap === 'a' ? pairLabel(other([POSITIVE, NORMATIVE], it.a), it.b) : pairLabel(it.a, other(['microeconomic', 'macroeconomic'], it.b));
      expect(keyText(q)).toBe(key);
      expect(new Set(q.options.map((o) => o.text))).toEqual(
        new Set([POSITIVE, NORMATIVE].flatMap((a) => ['microeconomic', 'macroeconomic'].map((b) => pairLabel(a, b)))),
      );
    }
  });

  it('statement templates: one statement of the asked verdict, three of the other', () => {
    const pools: [string, { text: string; truth: boolean }[]][] = [
      ['E01.economics-and-business-economics', ECONOMICS_STATEMENTS],
      ['E01.micro-macro-statements', MICRO_MACRO_STATEMENTS],
      ['E01.positive-normative-statements', POSITIVE_NORMATIVE_STATEMENTS],
      ['E01.science-and-art-statements', SCIENCE_ART_STATEMENTS],
      ['E01.decision-making-statements', DECISION_STATEMENTS],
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

  it('category and term templates: the answer owns the scene or definition, and the key is its confused partner', () => {
    const cats: [string, typeof FEATURES][] = [
      ['E01.feature-at-work', FEATURES],
      ['E01.operational-area', OPERATIONAL_AREAS],
      ['E01.environment-part', ENVIRONMENT_PARTS],
      ['E01.decision-area', DECISIONS],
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
    for (const [id, terms] of [
      ['E01.branch-term', BRANCH_TERMS],
      ['E01.feature-term', FEATURE_TERMS],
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
