import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L17';
import { figures } from '@/generators/L/L17.settlement';
import { isBarred } from '@/generators/L/L17.suits';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const ACT = 'Answer under the Indian Partnership Act, 1932.';

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L17.mcq-registration-procedure', 'mcq', 'easy', 'c1'],
  ['L17.tf-registration', 'tf', 'easy', 'c1'],
  ['L17.mcq-registration-order', 'mcq', 'medium', 'c1'],
  ['L17.mcq-register-changes', 'mcq', 'medium', 'c1'],
  ['L17.tf-non-registration', 'tf', 'easy', 'c2'],
  ['L17.mcq-can-the-suit-be-brought', 'mcq', 'medium', 'c2'],
  ['L17.set-case-can-the-firm-sue', 'set', 'complex', 'c2'],
  ['L17.long-case-can-the-firm-sue', 'long', 'complex', 'c2'],
  ['L17.mcq-section-69-exception', 'mcq', 'medium', 'c3'],
  ['L17.mcq-barred-proceeding', 'mcq', 'complex', 'c3'],
  ['L17.tf-section-69-exceptions', 'tf', 'medium', 'c3'],
  ['L17.long-section-69', 'long', 'medium', 'c3'],
  ['L17.mcq-firm-or-partnership', 'mcq', 'easy', 'c4'],
  ['L17.tf-firm-or-partnership', 'tf', 'medium', 'c4'],
  ['L17.long-firm-or-partnership', 'long', 'medium', 'c4'],
  ['L17.mcq-mode-of-dissolution', 'mcq', 'easy', 'c5'],
  ['L17.tf-modes-of-dissolution', 'tf', 'easy', 'c5'],
  ['L17.mcq-court-ground', 'mcq', 'medium', 'c5'],
  ['L17.mcq-is-the-firm-dissolved', 'mcq', 'complex', 'c5'],
  ['L17.set-case-dissolution', 'set', 'complex', 'c5'],
  ['L17.long-case-dissolution', 'long', 'complex', 'c5'],
  ['L17.mcq-after-dissolution', 'mcq', 'medium', 'c6'],
  ['L17.tf-consequences', 'tf', 'medium', 'c6'],
  ['L17.mcq-liability-after-dissolution', 'mcq', 'complex', 'c6'],
  ['L17.tf-settlement', 'tf', 'medium', 'c7'],
  ['L17.mcq-settlement-order', 'mcq', 'medium', 'c7'],
  ['L17.mcq-settlement-amount', 'mcq', 'complex', 'c7'],
  ['L17.mcq-settlement-deficiency', 'mcq', 'complex', 'c7'],
  ['L17.long-settlement', 'long', 'medium', 'c7'],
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
      return { ...q, items: q.items.map((item, i) => (i === 1 ? (tampered(item) as typeof item) : item)) };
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

describe('L17 registration and dissolution generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L17']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all L17 templates pass the harness over 300 seeds', () => {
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(3);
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
    for (const id of ['L17.long-case-can-the-firm-sue', 'L17.long-case-dissolution']) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/What would be your answer if/);
        expect(q.explanation, id).toMatch(/ On the changed facts: /);
        expect(q.conventions[0]).toBe(ACT);
      }
    }
  });

  it('the suit case answer, seeds 1 to 40: the verdict follows who is suing', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<LongQuestion>('L17.long-case-can-the-firm-sue', seed);
      const third = /pleads that no suit lies/.test(q.prompt.text);
      expect(q.steps[2]?.text.includes(third ? 'fails, and the suit can go ahead' : 'barred and cannot succeed'), `seed ${seed}`).toBe(true);
    }
  });

  it('the case sets give three parts worth six marks, with a true and a false variation over the seeds', () => {
    for (const id of ['L17.set-case-can-the-firm-sue', 'L17.set-case-dissolution']) {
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

  it('the barred-proceeding question: exactly one option is barred, and it is the answer', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L17.mcq-barred-proceeding', seed);
      expect(q.options.filter((o) => isBarred(o.text) === true).map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      expect(q.options.every((o) => isBarred(o.text) !== undefined)).toBe(true);
    }
  });

  it('the settlement amount: hand-worked receipts follow from the printed figures', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L17.mcq-settlement-amount', seed);
      const [cash, debts, loan, capP, capQ] = figures(q.prompt.text) as [number, number, number, number, number];
      const m = /ratio (\d+):(\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const b = Number(m?.[2]);
      const residue = cash - debts - loan - capP - capQ;
      expect(residue).toBeGreaterThan(0);
      expect(figures(answerOf(q))[0]).toBe(loan + capP + (residue * a) / (a + b));
    }
  });

  it('the settlement deficiency: the shortfall is shared in the profit ratio and both partners get something', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L17.mcq-settlement-deficiency', seed);
      const [cash, debts, capP, capQ] = figures(q.prompt.text) as [number, number, number, number];
      const m = /ratio (\d+):(\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const b = Number(m?.[2]);
      const shortfall = capP + capQ - (cash - debts);
      expect(shortfall).toBeGreaterThan(0);
      const got = capP - (shortfall * a) / (a + b);
      expect(figures(answerOf(q))[0]).toBe(got);
      expect(got).toBeGreaterThan(0);
      expect(capQ - (shortfall * b) / (a + b)).toBeGreaterThan(0);
      expect(Number.isInteger(got)).toBe(true);
    }
  });

  it('every option of an amount question is a whole-rupee figure', () => {
    for (const id of ['L17.mcq-settlement-amount', 'L17.mcq-settlement-deficiency']) {
      for (let seed = 1; seed <= 60; seed++) {
        for (const o of build<McqQuestion>(id, seed).options) expect(o.text, id).toMatch(/^₹ [\d,]+$/);
      }
    }
  });

  it('the small-claims figure in learner text is the one in the Act', () => {
    const q = (() => {
      for (let seed = 1; seed <= 200; seed++) {
        const x = build<McqQuestion>('L17.mcq-section-69-exception', seed);
        if (/not of a kind listed/.test(x.prompt.text)) return x;
      }
      throw new Error('no small-claim scenario');
    })();
    expect(q.explanation).toContain('₹ 100');
  });

  it('every question names the Indian Partnership Act in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) expect(buildQuestion(t, seed).question.conventions[0], t.id).toBe(ACT);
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
