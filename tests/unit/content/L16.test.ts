import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L16';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L16.mcq-mutual-rights', 'mcq', 'easy', 'c1'],
  ['L16.tf-mutual-duties', 'tf', 'easy', 'c1'],
  ['L16.mcq-profit-share', 'mcq', 'medium', 'c1'],
  ['L16.mcq-advance-interest', 'mcq', 'medium', 'c1'],
  ['L16.mcq-firm-property', 'mcq', 'easy', 'c2'],
  ['L16.mcq-personal-profit', 'mcq', 'medium', 'c2'],
  ['L16.tf-property-profits', 'tf', 'medium', 'c2'],
  ['L16.mcq-implied-authority', 'mcq', 'easy', 'c3'],
  ['L16.mcq-firm-bound', 'mcq', 'medium', 'c3'],
  ['L16.tf-implied-authority', 'tf', 'medium', 'c3'],
  ['L16.set-case-authority', 'set', 'complex', 'c3'],
  ['L16.long-case-authority', 'long', 'complex', 'c3'],
  ['L16.mcq-liability-acts', 'mcq', 'medium', 'c4'],
  ['L16.mcq-joint-several', 'mcq', 'medium', 'c4'],
  ['L16.mcq-wrongful-act', 'mcq', 'complex', 'c4'],
  ['L16.tf-liability', 'tf', 'medium', 'c4'],
  ['L16.mcq-holding-out', 'mcq', 'medium', 'c5'],
  ['L16.tf-holding-out', 'tf', 'easy', 'c5'],
  ['L16.mcq-minor-position', 'mcq', 'easy', 'c6'],
  ['L16.tf-minor', 'tf', 'medium', 'c6'],
  ['L16.mcq-notice-date', 'mcq', 'complex', 'c6'],
  ['L16.set-case-minor', 'set', 'complex', 'c6'],
  ['L16.long-case-minor', 'long', 'complex', 'c6'],
  ['L16.mcq-incoming-outgoing', 'mcq', 'medium', 'c7'],
  ['L16.mcq-share-transfer', 'mcq', 'medium', 'c7'],
  ['L16.tf-outgoing', 'tf', 'medium', 'c7'],
  ['L16.mcq-expulsion', 'mcq', 'medium', 'c8'],
  ['L16.tf-expulsion', 'tf', 'easy', 'c8'],
  ['L16.set-case-expulsion', 'set', 'complex', 'c8'],
  ['L16.long-case-expulsion', 'long', 'complex', 'c8'],
  ['L16.mcq-competing-business', 'mcq', 'medium', 'c9'],
  ['L16.tf-competing', 'tf', 'medium', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** The figure and date templates, whose answers are worked from the printed prompt. */
const FIGURE = ['L16.mcq-profit-share', 'L16.mcq-advance-interest', 'L16.mcq-joint-several', 'L16.mcq-notice-date'];

const amount = (s: string) => Number(s.replace(/\D/g, ''));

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

describe('L16 relations of partners generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L16']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all L16 templates pass the harness over 300 seeds', () => {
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
    for (const t of templates.filter((x) => x.kind === 'mcq' && !FIGURE.includes(x.id))) {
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
    for (const id of ['L16.long-case-authority', 'L16.long-case-minor', 'L16.long-case-expulsion']) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/What would be your answer if/);
        expect(q.explanation, id).toMatch(/ On the changed facts: /);
        expect(q.conventions[0]).toBe('Answer under the Indian Partnership Act, 1932.');
      }
    }
  });

  it('the figure templates: worked by hand from the printed amounts', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const share = build<McqQuestion>('L16.mcq-profit-share', seed);
      const figures = [...share.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => amount(m[1] ?? ''));
      expect(amount(answerOf(share))).toBe((figures[3] ?? 0) / 3);

      const advance = build<McqQuestion>('L16.mcq-advance-interest', seed);
      const sum = amount(/a further (₹ [\d,]+)/.exec(advance.prompt.text)?.[1] ?? '');
      const months = { three: 3, four: 4, five: 5, six: 6, eight: 8, nine: 9, ten: 10 }[/after (\w+) months/.exec(advance.prompt.text)?.[1] ?? ''] ?? 0;
      expect(amount(answerOf(advance))).toBe(Math.round((sum * 6 * months) / 1200));

      const debt = build<McqQuestion>('L16.mcq-joint-several', seed);
      const owed = amount(/owes .+? (₹ [\d,]+) for goods/.exec(debt.prompt.text)?.[1] ?? '');
      const paid = amount(/sold and (₹ [\d,]+) paid to/.exec(debt.prompt.text)?.[1] ?? '0');
      expect(amount(answerOf(debt))).toBe(owed - paid);
    }
  });

  it('no figure option is a fraction of a rupee', () => {
    for (const id of FIGURE) {
      for (let seed = 1; seed <= 100; seed++) {
        for (const o of build<McqQuestion>(id, seed).options) expect(o.text, id).not.toMatch(/\d\.\d/);
      }
    }
  });

  it('the notice date runs from the later of the two printed dates, whichever is printed first', () => {
    const when = (s: string) => Date.parse(`${s} UTC`);
    const orders = new Set<boolean>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<McqQuestion>('L16.mcq-notice-date', seed);
      const [one, two] = [...q.prompt.text.matchAll(/\b(\d{1,2} [A-Z][a-z]+ \d{4})\b/g)].map((m) => m[1] ?? '');
      const later = new Date(Math.max(when(one ?? ''), when(two ?? '')));
      later.setUTCMonth(later.getUTCMonth() + 6);
      expect(when(answerOf(q)), `seed ${seed}`).toBe(later.getTime());
      orders.add(/attained majority on .* first learned/.test(q.prompt.text));
    }
    expect(orders.size).toBe(2);
  });

  it('every case of a set or long answer is served over 200 seeds', () => {
    for (const [id, n] of [['L16.set-case-authority', 3], ['L16.set-case-minor', 2], ['L16.set-case-expulsion', 2], ['L16.long-case-authority', 3], ['L16.long-case-minor', 2], ['L16.long-case-expulsion', 2]] as const) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 200; seed++) {
        const q = build<Question>(id, seed);
        seen.add(q.kind === 'long' ? (q.steps[0]?.text ?? '') : ((q.kind === 'set' && q.working[0]?.text.replace(/[A-Z][a-z]+/g, '').slice(0, 40)) || ''));
      }
      expect(seen.size, id).toBeGreaterThanOrEqual(n);
    }
  });

  it('the case sets give three parts worth six marks, with a true and a false variation over the seeds', () => {
    for (const id of ['L16.set-case-authority', 'L16.set-case-minor', 'L16.set-case-expulsion']) {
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

  it('every question names the Partnership Act in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) expect(buildQuestion(t, seed).question.conventions[0], t.id).toBe('Answer under the Indian Partnership Act, 1932.');
    }
  });

  it('every concept is exercised by templates of at least two kinds', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']) {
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
