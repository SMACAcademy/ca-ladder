import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { templates } from '@/generators/L/L04';
import { ITEMS, necessariesFigures, readNecessaries } from '@/generators/L/L04.capacity';
import { SCENARIOS, STATUS_LABEL, factorCase, statusCase } from '@/generators/L/L04.scenarios';
import { fill, findOne, patternOf, pickVars, readVars } from '@/generators/L/L04.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L04.mcq-minor-position', 'mcq', 'easy', 'c1'],
  ['L04.tf-minor', 'tf', 'easy', 'c1'],
  ['L04.mcq-necessaries-amount', 'mcq', 'medium', 'c1'],
  ['L04.set-necessaries-case', 'set', 'complex', 'c1'],
  ['L04.long-minor-agreement', 'long', 'complex', 'c1'],
  ['L04.mcq-sound-mind', 'mcq', 'easy', 'c2'],
  ['L04.mcq-disqualified', 'mcq', 'medium', 'c2'],
  ['L04.tf-capacity', 'tf', 'medium', 'c2'],
  ['L04.mcq-coercion-or-undue-influence', 'mcq', 'easy', 'c3'],
  ['L04.mcq-presumed-domination', 'mcq', 'medium', 'c3'],
  ['L04.tf-coercion-undue-influence', 'tf', 'easy', 'c3'],
  ['L04.long-coercion-undue-influence', 'long', 'medium', 'c3'],
  ['L04.mcq-fraud-or-misrepresentation', 'mcq', 'medium', 'c4'],
  ['L04.tf-fraud-misrepresentation', 'tf', 'medium', 'c4'],
  ['L04.mcq-consent-remedy', 'mcq', 'complex', 'c4'],
  ['L04.long-fraud-misrepresentation', 'long', 'complex', 'c4'],
  ['L04.mcq-mistake-effect', 'mcq', 'medium', 'c5'],
  ['L04.tf-mistake', 'tf', 'medium', 'c5'],
  ['L04.mcq-void-or-voidable', 'mcq', 'medium', 'c8'],
  ['L04.tf-void-or-voidable', 'tf', 'easy', 'c8'],
  ['L04.set-consent-case', 'set', 'complex', 'c8'],
  ['L04.mcq-unlawful-object', 'mcq', 'medium', 'c6'],
  ['L04.tf-lawful-object', 'tf', 'easy', 'c6'],
  ['L04.mcq-expressly-void', 'mcq', 'easy', 'c7'],
  ['L04.mcq-void-agreement-exceptions', 'mcq', 'complex', 'c7'],
  ['L04.tf-void-agreements', 'tf', 'medium', 'c7'],
  ['L04.set-sale-clauses-case', 'set', 'complex', 'c7'],
  ['L04.long-void-agreements', 'long', 'complex', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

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

describe('L04 capacity, free consent, legality and void agreements generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(25);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L04']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('uses only the kinds of a law topic, at every difficulty', () => {
    expect(new Set(templates.map((t) => t.kind))).toEqual(new Set(['mcq', 'tf', 'set', 'long']));
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all L04 templates pass the harness over 300 seeds', () => {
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
      const seen = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        seen.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []) + (q.kind === 'mcq' ? q.options.map((o) => o.text).sort().join('|') : ''));
      }
      expect(seen.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('every fact situation of a bank is drawn within 300 seeds', () => {
    const facts = (id: string) => {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) seen.add(build<Question>(id, seed).working[0]?.text ?? '');
      return seen.size;
    };
    expect(facts('L04.mcq-void-or-voidable')).toBeGreaterThanOrEqual(SCENARIOS.length - 1);
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(10);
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
        expect(key, t.id).toBeDefined();
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('set and long answers can be marked correct with their own answers', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      const q = buildQuestion(t, 5).question as SetQuestion;
      for (const item of q.items) {
        const r =
          item.kind === 'mcq'
            ? mark(item, { kind: 'mcq', option: item.answer })
            : item.kind === 'tf'
              ? mark(item, { kind: 'tf', value: item.answer })
              : item.kind === 'numeric'
                ? mark(item, { kind: 'numeric', text: String(item.answer) })
                : null;
        expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
      }
    }
    for (const t of templates.filter((x) => x.kind === 'long')) {
      const q = buildQuestion(t, 5).question as LongQuestion;
      expect(mark(q, { kind: 'long', tickedSteps: q.steps.map((_, i) => i) }).score, t.id).toBe(q.marks);
    }
  });

  it('long answers follow provision, facts applied, conclusion, variation and its conclusion in 2, 2, 1, 1 and 1 marks', () => {
    for (const t of templates.filter((x) => x.kind === 'long')) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = buildQuestion(t, seed).question as LongQuestion;
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Provision', 'Facts applied', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.prompt.text).toMatch(/What would be your answer if[ ,]/);
        expect(q.explanation).toMatch(/ On the changed facts: /);
      }
    }
  });

  it('no learner-facing text names a source or leaves a placeholder', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook publisher|\bthe book\b|publisher|\{[A-Z]\}/i);
          expect(s, t.id).not.toMatch(/Indian Penal Code/);
        }
      }
    }
  });
});

describe('L04 reading a printed situation back', () => {
  it('reads the names and amounts back from a filled text, and repeated names must agree', () => {
    const v = pickVars(makeRng('l04-read'));
    const text = '{B} threatens {A}; {A} pays {X}.';
    expect(readVars(text, fill(text, v))).toEqual({ A: v.A, B: v.B, X: v.X });
    expect(readVars(text, `${v.B} threatens ${v.A}; ${v.C} pays ${v.X}.`)).toBeNull();
    expect(patternOf(text).test(`${v.B} threatens ${v.A}; ${v.A} pays 4000.`)).toBe(false);
  });

  it('every fact situation fits only itself', () => {
    const v = pickVars(makeRng('l04-unique'));
    for (const s of SCENARIOS) {
      const hit = findOne(SCENARIOS, (x) => x.facts, fill(s.facts, v));
      expect(hit?.item.key, s.key).toBe(s.key);
    }
  });

  it('each factor and status case has one correct answer, three or more slips and one key', () => {
    for (const s of SCENARIOS) {
      const cases = s.factor === null ? [statusCase(s)] : [statusCase(s), factorCase(s)];
      for (const c of cases) {
        expect(c.wrongs.length, s.key).toBeGreaterThanOrEqual(3);
        expect(c.wrongs.filter((w) => w.key === true), s.key).toHaveLength(1);
        expect(c.wrongs.some((w) => w.text === c.correct), s.key).toBe(false);
      }
    }
  });
});

describe('L04 hand-checked rulings', () => {
  it('rules on each situation as worked out by hand', () => {
    const expected: Record<string, ['void' | 'voidable' | 'valid', string | null]> = {
      'co-godown': ['voidable', 'Coercion'],
      'co-goods': ['voidable', 'Coercion'],
      'co-stranger': ['voidable', 'Coercion'],
      'ui-guide': ['voidable', 'Undue influence'],
      'ui-doctor': ['voidable', 'Undue influence'],
      'ui-elder': ['voidable', 'Undue influence'],
      'fr-car': ['voidable', 'Fraud'],
      'fr-cracks': ['voidable', 'Fraud'],
      'fr-nopay': ['voidable', 'Fraud'],
      'fr-speech': ['voidable', 'Fraud'],
      'mr-machine': ['voidable', 'Misrepresentation'],
      'mr-land': ['voidable', 'Misrepresentation'],
      'no-silence': ['valid', 'None: the consent is free'],
      'no-opinion': ['valid', 'None: the consent is free'],
      'mi-tea': ['void', 'Mistake of fact'],
      'mi-house': ['void', 'Mistake of fact'],
      'mi-ring': ['valid', null],
      'mi-law': ['valid', null],
      'mi-value': ['valid', null],
      'mi-foreign': ['void', null],
      'cap-minor': ['void', null],
      'cap-delirium': ['void', null],
      'leg-gambling': ['void', null],
      'leg-wager': ['void', null],
    };
    expect(SCENARIOS.map((s) => s.key).sort()).toEqual(Object.keys(expected).sort());
    for (const s of SCENARIOS) {
      const [status, factor] = expected[s.key] ?? ['valid', null];
      expect(s.status, s.key).toBe(status);
      expect(s.factor === null ? null : factorCase(s).correct, s.key).toBe(factor);
      expect(statusCase(s).correct, s.key).toBe(status === 'voidable' ? STATUS_LABEL.voidableA : status === 'void' ? STATUS_LABEL.void : STATUS_LABEL.valid);
    }
  });

  it('the void-or-voidable answer follows the printed situation for 60 seeds', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L04.mcq-void-or-voidable', seed);
      const facts = q.prompt.text.split('\n\n')[0] ?? '';
      const hit = findOne(SCENARIOS, (s) => s.facts, facts);
      expect(hit, facts).not.toBeNull();
      if (hit === null) continue;
      const want = hit.item.status === 'voidable' ? `Voidable at the option of ${hit.vars.A}` : hit.item.status === 'void' ? 'Void' : 'Valid';
      expect(answerText(q), facts).toBe(want);
    }
  });

  it('necessaries: only necessaries count, at their reasonable value, as worked by hand', () => {
    const textbooks = ITEMS.find((i) => i.label.startsWith('Textbooks'));
    const medicines = ITEMS.find((i) => i.label.startsWith('Medicines'));
    const mess = ITEMS.find((i) => i.label.startsWith('Hostel'));
    const chain = ITEMS.find((i) => i.label.startsWith('A gold chain'));
    if (!textbooks || !medicines || !mess || !chain) throw new Error('missing item');
    const f = necessariesFigures([
      { item: textbooks, charged: 6500, reasonable: 5000 },
      { item: medicines, charged: 2500, reasonable: 2500 },
      { item: mess, charged: 13000, reasonable: 12000 },
      { item: chain, charged: 41000, reasonable: 40000 },
    ]);
    expect(f).toEqual({ reasonableNec: 19500, chargedNec: 22000, reasonableAll: 59500, chargedAll: 63000 });
  });

  it('the necessaries question answers the reasonable value of the necessaries for 60 seeds', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L04.mcq-necessaries-amount', seed);
      const f = readNecessaries(q);
      expect(f, q.prompt.text).not.toBeNull();
      const rupees = Number(answerText(q).replace(/[^\d]/g, ''));
      expect(rupees).toBe(f?.reasonableNec);
      expect(f?.chargedNec).toBeGreaterThan(f?.reasonableNec ?? 0);
    }
  });

  it('the necessaries case caps the recovery at the property of the minor, and both branches occur', () => {
    let capped = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const q = build<SetQuestion>('L04.set-necessaries-case', seed);
      expect(q.marks).toBe(7);
      const f = readNecessaries(q);
      const savings = Number((/a balance of ₹ ([\d,]+)\./.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      const num = q.items[2] as NumericQuestion;
      expect(num.answer).toBe(Math.min(savings, f?.reasonableNec ?? NaN));
      if (savings < (f?.reasonableNec ?? 0)) {
        capped++;
        expect(num.errors.find((e) => e.key === true)?.value).toBe(f?.reasonableNec);
      } else {
        expect(num.errors.find((e) => e.key === true)?.value).toBe(f?.chargedNec);
      }
      expect((q.items[0] as TfQuestion).answer).toBe(false);
    }
    expect(capped).toBeGreaterThan(5);
    expect(capped).toBeLessThan(95);
  });

  it('the three-agreement case uses three different factors and asks a factor and a status for each', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L04.set-consent-case', seed);
      const factors = [0, 2, 4].map((i) => answerText(q.items[i] as McqQuestion));
      expect(new Set(factors).size).toBe(3);
      expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'mcq', 'mcq', 'mcq', 'mcq', 'mcq']);
    }
  });

  it('the sale clauses case keeps a valid clause and a void restraint, and never voids the whole sale', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L04.set-sale-clauses-case', seed);
      const answers = q.items.slice(0, 4).map((i) => answerText(i as McqQuestion));
      expect(answers).toContain('Valid');
      expect(answers.some((a) => a === 'Void: restraint of trade' || a === 'Void: restraint of legal proceedings')).toBe(true);
      expect((q.items[4] as TfQuestion).answer).toBe(false);
    }
  });

  it('the presumed-domination question never offers spouses as the right answer', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L04.mcq-presumed-domination', seed);
      expect(answerText(q)).not.toMatch(/spouse|landlord|creditor|shopkeeper/);
      expect(q.options.some((o) => o.text.includes('spouse'))).toBe(true);
    }
  });

  it('the unlawful-object question offers exactly one unlawful agreement', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L04.mcq-unlawful-object', seed);
      expect(answerText(q)).not.toMatch(/property broker|a lawyer|12% a year|wheat crop|drug licence|knowing its true worth/);
    }
  });
});
