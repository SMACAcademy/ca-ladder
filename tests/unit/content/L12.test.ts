import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L12';
import { caveatApplies } from '@/generators/L/L12.caveat';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L12.mcq-condition-or-warranty', 'mcq', 'easy', 'c1'],
  ['L12.tf-condition-warranty', 'tf', 'easy', 'c1'],
  ['L12.mcq-remedy-for-breach', 'mcq', 'medium', 'c1'],
  ['L12.mcq-time-stipulation', 'mcq', 'medium', 'c1'],
  ['L12.mcq-condition-as-warranty', 'mcq', 'medium', 'c2'],
  ['L12.tf-condition-as-warranty', 'tf', 'medium', 'c2'],
  ['L12.set-case-remedy', 'set', 'complex', 'c2'],
  ['L12.long-case-remedy', 'long', 'complex', 'c2'],
  ['L12.mcq-title', 'mcq', 'easy', 'c3'],
  ['L12.mcq-description', 'mcq', 'easy', 'c3'],
  ['L12.tf-title-description', 'tf', 'medium', 'c3'],
  ['L12.mcq-sample', 'mcq', 'medium', 'c4'],
  ['L12.tf-sample', 'tf', 'medium', 'c4'],
  ['L12.mcq-fitness-for-purpose', 'mcq', 'medium', 'c5'],
  ['L12.mcq-merchantable-quality', 'mcq', 'complex', 'c5'],
  ['L12.tf-quality-fitness', 'tf', 'complex', 'c5'],
  ['L12.long-implied-conditions', 'long', 'medium', 'c5'],
  ['L12.mcq-implied-warranty', 'mcq', 'easy', 'c6'],
  ['L12.tf-implied-warranties', 'tf', 'easy', 'c6'],
  ['L12.mcq-caveat-emptor-exception', 'mcq', 'medium', 'c7'],
  ['L12.mcq-caveat-emptor-applies', 'mcq', 'complex', 'c7'],
  ['L12.tf-caveat-emptor', 'tf', 'medium', 'c7'],
  ['L12.set-case-caveat-emptor', 'set', 'complex', 'c7'],
  ['L12.long-case-caveat-emptor', 'long', 'complex', 'c7'],
  ['L12.long-caveat-emptor-exceptions', 'long', 'medium', 'c7'],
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

describe('L12 conditions and warranties generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L12']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all L12 templates pass the harness over 300 seeds', () => {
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
    for (const t of templates.filter((x) => x.kind === 'mcq' && x.id !== 'L12.mcq-caveat-emptor-applies')) {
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

  it('long case answers follow provision, facts, conclusion, variation and its conclusion, marked 2/2/1/1/1', () => {
    for (const id of ['L12.long-case-remedy', 'L12.long-case-caveat-emptor']) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/What would be your answer if/);
        expect(q.explanation, id).toMatch(/ On the changed facts: /);
        expect(q.conventions).toEqual(['Answer under the Sale of Goods Act, 1930.']);
      }
    }
  });

  it('the caveat emptor case answer, seeds 1 to 40: the verdict follows the printed facts', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<LongQuestion>('L12.long-case-caveat-emptor', seed);
      const examined = /saw while examining it/.test(q.prompt.text);
      expect(q.steps[2]?.text.includes(examined ? 'succeeds:' : 'fails:'), `seed ${seed}`).toBe(true);
      expect(q.steps[4]?.text.includes(examined ? 'would then fail' : /private owner/.test(q.prompt.text) ? 'Caveat emptor would then apply' : 'would then succeed'), `seed ${seed}`).toBe(true);
    }
  });

  it('the remedy case answer, seeds 1 to 40: rejection only where the buyer neither accepted nor elected', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<LongQuestion>('L12.long-case-remedy', seed);
      const rejects = /calls it a "warranty"/.test(q.prompt.text);
      expect(q.steps[2]?.text.includes(rejects ? 'may reject' : 'may claim damages'), `seed ${seed}`).toBe(true);
    }
  });

  it('the caveat emptor situations: exactly one option shows the rule applying, and it is the answer', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L12.mcq-caveat-emptor-applies', seed);
      const applying = q.options.filter((o) => caveatApplies(o.text) === true);
      expect(applying.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      expect(q.options.every((o) => caveatApplies(o.text) !== undefined)).toBe(true);
    }
  });

  it('the case sets give three parts worth six marks, with a true and a false variation over the seeds', () => {
    for (const id of ['L12.set-case-remedy', 'L12.set-case-caveat-emptor']) {
      const verdicts = new Set<boolean>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = build<SetQuestion>(id, seed);
        expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'mcq', 'tf']);
        expect(q.marks).toBe(6);
        verdicts.add((q.items[2] as TfQuestion).answer);
      }
      expect([...verdicts].sort(), id).toEqual([false, true]);
    }
  });

  it('every question names the Sale of Goods Act in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) expect(buildQuestion(t, seed).question.conventions[0], t.id).toBe('Answer under the Sale of Goods Act, 1930.');
    }
  });

  it('every concept is exercised by templates of at least two kinds', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']) {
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
