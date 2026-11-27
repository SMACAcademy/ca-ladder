import { describe, expect, it } from 'vitest';
import { factEntry } from '@/content/facts';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L15';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L15.mcq-missing-element', 'mcq', 'easy', 'c1'],
  ['L15.tf-definition', 'tf', 'easy', 'c1'],
  ['L15.mcq-partnership-deed', 'mcq', 'easy', 'c1'],
  ['L15.mcq-co-owner-or-partner', 'mcq', 'medium', 'c2'],
  ['L15.tf-contract-not-status', 'tf', 'medium', 'c2'],
  ['L15.long-compare', 'long', 'medium', 'c2'],
  ['L15.mcq-form-of-business', 'mcq', 'easy', 'c3'],
  ['L15.tf-firm-and-company', 'tf', 'medium', 'c3'],
  ['L15.mcq-share-of-profits', 'mcq', 'medium', 'c4'],
  ['L15.tf-tests-of-partnership', 'tf', 'medium', 'c4'],
  ['L15.mcq-is-it-a-partnership', 'mcq', 'complex', 'c4'],
  ['L15.set-case-is-it-a-partnership', 'set', 'complex', 'c4'],
  ['L15.long-case-is-it-a-partnership', 'long', 'complex', 'c4'],
  ['L15.mcq-type-of-partnership', 'mcq', 'medium', 'c5'],
  ['L15.mcq-extent-and-expiry', 'mcq', 'medium', 'c5'],
  ['L15.tf-duration', 'tf', 'easy', 'c5'],
  ['L15.mcq-partner-type', 'mcq', 'easy', 'c6'],
  ['L15.mcq-partner-liability', 'mcq', 'complex', 'c6'],
  ['L15.tf-types-of-partner', 'tf', 'medium', 'c6'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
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

/** Every multiple-choice question in a built question, set items included. */
function mcqsOf(q: Question): McqQuestion[] {
  if (q.kind === 'mcq') return [q];
  if (q.kind === 'set') return q.items.filter((i): i is McqQuestion => i.kind === 'mcq');
  return [];
}

describe('L15 partnership general nature generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L15']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all L15 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        prompts.add([q.prompt.text, ...(q.kind === 'set' ? q.items.map((i) => i.prompt.text) : [])].join('\n'));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('every case of a bank is served over 300 seeds', () => {
    // Each mcq bank is told apart by the first words of its right answer.
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      const answers = new Set<string>();
      for (let seed = 1; seed <= 300; seed++) answers.add(answerOf(buildQuestion(t, seed).question as McqQuestion).split(':')[0]?.slice(0, 40) ?? '');
      expect(answers.size, t.id).toBeGreaterThanOrEqual(2);
    }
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

  it('mcq templates show four distinct options with one key mistake, and mark the key mistake wrong', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19, 27]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.filter((e) => e.key === true);
        expect(key, t.id).toHaveLength(1);
        const r = mark(q, { kind: 'mcq', option: key[0]?.value ?? 'a' });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key[0]?.mistake);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('no wrong option reaches the right verdict: a Yes or No answer has only opposite-verdict wrong options', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq' || x.kind === 'set')) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const q of mcqsOf(buildQuestion(t, seed).question)) {
          const verdict = /^(Yes|No)\b/.exec(answerOf(q))?.[1];
          if (verdict === undefined) continue;
          for (const o of q.options.filter((x) => x.id !== q.answer)) expect(o.text.startsWith(verdict), `${t.id} seed ${seed}: ${o.text}`).toBe(false);
        }
      }
    }
  });

  it('the long case follows provision, facts, conclusion, variation and its conclusion, marked 2/2/1/1/1 of 7', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('L15.long-case-is-it-a-partnership', seed);
      expect(q.marks).toBe(7);
      expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      expect(q.prompt.text).toMatch(/What would be your answer if/);
      expect(q.explanation).toMatch(/ On the changed facts: /);
    }
  });

  it('the long case: every case serves, and the verdict follows the printed facts', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<LongQuestion>('L15.long-case-is-it-a-partnership', seed);
      const text = q.prompt.text;
      const kind = /manages a shop/.test(text) ? 'manager' : /inherit a building/.test(text) ? 'property' : 'venture';
      seen.add(kind);
      const expected: Record<string, [RegExp, RegExp]> = {
        manager: [/is not a partner/, /would then be a partner/],
        property: [/co-owners and not partners/, /would then be partners/],
        venture: [/are partners in this venture/, /no partnership/],
      };
      const [main, changed] = expected[kind] as [RegExp, RegExp];
      expect(q.steps[2]?.text, `seed ${seed}`).toMatch(main);
      expect(q.steps[4]?.text, `seed ${seed}`).toMatch(changed);
    }
    expect(seen.size).toBe(3);
  });

  it('the comparison answer gives five one-mark points', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<LongQuestion>('L15.long-compare', seed);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1, 1]);
      expect(q.marks).toBe(5);
      seen.add(q.steps[0]?.text ?? '');
    }
    expect(seen.size).toBe(4);
  });

  it('share-of-profits verdicts: only the person who also acts for the others is a partner', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L15.mcq-share-of-profits', seed);
      expect(answerOf(q).startsWith('Yes'), `seed ${seed}`).toBe(/buy and sell for all of them/.test(q.prompt.text));
    }
  });

  it('a partnership at will is the answer only where the contract is silent on duration and on ending', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L15.mcq-type-of-partnership', seed);
      expect(answerOf(q) === 'A partnership at will', `seed ${seed}`).toBe(/nothing about how long/.test(q.prompt.text));
    }
  });

  it('the limit on persons is printed from the facts module with its date', () => {
    const limit = factEntry('partnershipMaxPartners', '2026-10-30');
    let printed = 0;
    for (const id of ['L15.tf-contract-not-status', 'L15.tf-firm-and-company', 'L15.long-compare']) {
      for (let seed = 1; seed <= 60; seed++) {
        const text = visibleStrings(build(id, seed)).join(' ');
        if (text.includes(`${limit.value} persons`)) {
          printed++;
          expect(text, id).toContain('1 April 2014');
        }
      }
    }
    expect(printed).toBeGreaterThan(0);
  });

  it('the case set gives three parts worth six marks, with a true and a false variation over the seeds', () => {
    const id = 'L15.set-case-is-it-a-partnership';
    const verdicts = new Set<boolean>();
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>(id, seed);
      expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'mcq', 'tf']);
      expect(q.marks).toBe(6);
      verdicts.add((q.items[2] as TfQuestion).answer);
    }
    expect([...verdicts].sort()).toEqual([false, true]);
  });

  it('every question names the Partnership Act in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) expect(buildQuestion(t, seed).question.conventions[0], t.id).toBe('Answer under the Indian Partnership Act, 1932.');
    }
  });

  it('every concept is exercised by templates of at least two kinds', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6']) {
      expect(new Set(templates.filter((t) => t.conceptId === c).map((t) => t.kind)).size, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('no learner-facing text names a source or a case report, or cites a section other than as "Section N"', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|\bedition\b|the book\b|\bs\. ?\d|\bss\. ?\d|\bSec\. ?\d/i);
          expect(s, t.id).not.toMatch(/ v\. | vs\.? [A-Z]|\bAIR\b|\bSCC\b/);
        }
      }
    }
  });
});
