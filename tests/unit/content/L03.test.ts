import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L03';
import { ACT, FACTS_COMPLETE, optionText, readBack } from '@/generators/L/L03.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L03.mcq-form-of-consideration', 'mcq', 'easy', 'c1'],
  ['L03.mcq-good-consideration', 'mcq', 'medium', 'c2'],
  ['L03.tf-essentials', 'tf', 'medium', 'c2'],
  ['L03.mcq-adequacy', 'mcq', 'medium', 'c3'],
  ['L03.long-adequacy-case', 'long', 'medium', 'c3'],
  ['L03.mcq-past-present-future', 'mcq', 'easy', 'c4'],
  ['L03.tf-past-present-future', 'tf', 'medium', 'c4'],
  ['L03.mcq-who-can-sue', 'mcq', 'medium', 'c5'],
  ['L03.tf-privity', 'tf', 'easy', 'c5'],
  ['L03.long-privity-case', 'long', 'complex', 'c5'],
  ['L03.mcq-privity-exception', 'mcq', 'medium', 'c6'],
  ['L03.set-outsider-enforce', 'set', 'complex', 'c6'],
  ['L03.mcq-which-exception', 'mcq', 'easy', 'c7'],
  ['L03.mcq-exception-met', 'mcq', 'complex', 'c7'],
  ['L03.tf-exceptions', 'tf', 'medium', 'c7'],
  ['L03.long-exception-case', 'long', 'complex', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'tf':
      return { ...q, answer: !q.answer, errors: q.errors.map((e) => ({ ...e, value: q.answer })) };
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

const answerOf = (q: McqQuestion) => optionText(q, q.answer);

/** Every printed mcq of a template over many seeds, so each bank entry is seen. */
function each(id: string, n = 200): McqQuestion[] {
  return Array.from({ length: n }, (_, i) => build<McqQuestion>(id, i + 1));
}

describe('L03 consideration generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L03']);
    }
  });

  it('all L03 templates pass the harness over 300 seeds', () => {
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
      for (let seed = 1; seed <= 40; seed++) prompts.add(buildQuestion(t, seed).question.prompt.text);
      // A true/false statement often has no names, so its bank size is the limit.
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.kind === 'tf' ? 6 : 10);
    }
  });

  it('every question states the Act first, cites sections as "Section N" and names no case or source', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions[0], t.id).toBe(ACT);
        if (q.kind === 'set') for (const item of q.items) expect(item.conventions[0], t.id).toBe(ACT);
        for (const s of visibleStrings(q)) {
          expect(s, t.id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|\bv\.\s|\bvs\.?\s|\bAIR\b|\bSCC\b|study material|the book\b|textbook|\bauthors?\b/i);
          expect(s, t.id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
          expect(s, t.id).not.toMatch(/\.\.|\.,|\{|\}/);
        }
      }
    }
  });

  it('true/false templates give both verdicts about evenly, each with a real reason', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(q.errors.every((e) => e.value !== q.answer && e.key === true), t.id).toBe(true);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('every mcq marks its own answer right and each wrong option wrong with its named slip', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        expect(q.errors.filter((e) => e.key === true), t.id).toHaveLength(1);
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, t.id).toBe(e.mistake);
      }
    }
  });

  it('no wrong option on a yes/no law question reaches the right conclusion', () => {
    const conclusion = (s: string) => s.split(':')[0]?.trim();
    for (const id of ['L03.mcq-good-consideration', 'L03.mcq-who-can-sue', 'L03.mcq-exception-met']) {
      for (const q of each(id, 200)) {
        const right = conclusion(answerOf(q));
        for (const o of q.options.filter((x) => x.id !== q.answer)) expect(conclusion(o.text), `${id}: ${o.text}`).not.toBe(right);
      }
    }
  });

  it('every bank entry is served', () => {
    const counts: [string, number][] = [
      ['L03.mcq-form-of-consideration', 8],
      ['L03.mcq-good-consideration', 10],
      ['L03.mcq-adequacy', 5],
      ['L03.mcq-past-present-future', 7],
      ['L03.mcq-who-can-sue', 7],
      ['L03.mcq-privity-exception', 7],
      ['L03.mcq-which-exception', 8],
      ['L03.mcq-exception-met', 10],
    ];
    const strip = (s: string) => s.split(/\s+/).slice(4, 10).join(' ');
    for (const [id, n] of counts) expect(new Set(each(id, 300).map((q) => strip(q.prompt.text))).size, id).toBeGreaterThanOrEqual(n);
  });
});

describe('L03 hand checks on the law', () => {
  it('form of consideration: read from the words of the facts', () => {
    for (const q of each('L03.mcq-form-of-consideration')) {
      const t = q.prompt.text;
      const expected = /asks for nothing/.test(t) ? 'There is no consideration' : /not to file|stops using/.test(t) ? 'An abstinence' : /next month|next week/.test(t) ? 'A return promise' : 'An act done';
      expect(answerOf(q).startsWith(expected), t).toBe(true);
    }
  });

  it('good consideration: an existing duty, an impossibility or the desire of a third person defeats it', () => {
    for (const q of each('L03.mcq-good-consideration')) {
      const t = q.prompt.text;
      const yes = /At the desire of|genuine claim|no part of the engagement/.test(t);
      expect(answerOf(q).startsWith(yes ? 'Yes:' : 'No:'), t).toBe(true);
    }
  });

  it('adequacy: inadequate consideration stands, no consideration does not, and a court may weigh it on free consent', () => {
    for (const q of each('L03.mcq-adequacy')) {
      const t = q.prompt.text;
      if (/pays nothing/.test(t)) expect(answerOf(q)).toMatch(/void: there is no consideration/);
      else if (/was not free/.test(t)) expect(answerOf(q)).toMatch(/court may weigh it/);
      else expect(answerOf(q)).toMatch(/valid|stands/);
    }
  });

  it('time of consideration: read from the words of the facts', () => {
    for (const q of each('L03.mcq-past-present-future')) {
      const t = q.prompt.text;
      const expected = /Without being asked/.test(t) ? 'None under' : /Last year|In January/.test(t) ? 'Past' : /that same moment/.test(t) ? 'Present' : 'Future';
      expect(answerOf(q).startsWith(expected), t).toBe(true);
    }
  });

  it('who can sue: the promisee can, the mere beneficiary cannot', () => {
    for (const q of each('L03.mcq-who-can-sue')) {
      const promiseToClaimant = /addressed to|signed letter|written promise to/.test(q.prompt.text);
      expect(answerOf(q).startsWith(promiseToClaimant ? 'Yes:' : 'No:'), q.prompt.text).toBe(true);
      expect(q.conventions).toContain(FACTS_COMPLETE);
    }
  });

  it('exception met: only the part-payment promise is enforceable', () => {
    for (const q of each('L03.mcq-exception-met')) {
      const enforceable = /in full settlement/.test(q.prompt.text);
      expect(answerOf(q).startsWith(enforceable ? 'Yes:' : 'No:'), q.prompt.text).toBe(true);
    }
  });

  it('which exception: a registered promise, a signed barred debt, Section 185', () => {
    for (const q of each('L03.mcq-which-exception')) {
      const t = q.prompt.text;
      if (/registered document/.test(t)) expect(answerOf(q)).toMatch(/Section 25\(1\)/);
      if (/barred/.test(t)) expect(answerOf(q)).toMatch(/Section 25\(3\)/);
      if (/collect rents/.test(t)) expect(answerOf(q)).toMatch(/Section 185/);
      if (/gold chain/.test(t)) expect(answerOf(q)).toMatch(/Explanation 1/);
    }
  });

  it('the set mixes verdicts, and a mere gift to the outsider is never enforceable', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<SetQuestion>('L03.set-outsider-enforce', seed);
      expect(q.marks).toBe(6);
      const verdicts = q.items.map((i) => (i as TfQuestion).answer);
      expect(verdicts).toContain(true);
      expect(verdicts).toContain(false);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      lines.forEach((line, n) => {
        if (/as a birthday gift|laid|lay the floors|resold|give a job|word of mouth|personal skill/.test(line)) expect(verdicts[n], line).toBe(false);
        if (/trust|settlement|confirming|the right to the price|authorised agent|marriage contract|adjoining plots/.test(line)) expect(verdicts[n], line).toBe(true);
      });
      for (const item of q.items) expect(mark(item, { kind: 'tf', value: (item as TfQuestion).answer }).correct).toBe(true);
    }
  });

  it('law cases follow provision, facts applied, conclusion, variation, variation conclusion (2/2/1/1/1)', () => {
    for (const id of ['L03.long-privity-case', 'L03.long-exception-case']) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => [s.text.split(':')[0], s.marks])).toEqual([
          ['Provision', 2],
          ['Facts applied', 2],
          ['Conclusion', 1],
          ['Variation', 1],
          ['Variation conclusion', 1],
        ]);
        expect(q.steps[0]?.text).toMatch(/Section \d+/);
        expect(q.prompt.text).toMatch(/What would be your answer/);
        expect(q.prompt.text.endsWith(ACT)).toBe(true);
        expect(q.explanation).toContain(' On the changed facts: ');
        expect(mark(q, { kind: 'long', tickedSteps: [0, 1, 2, 3, 4] }).score).toBe(7);
      }
    }
  });

  it('the short case on adequacy has four one-mark steps and cites Explanation 2', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<LongQuestion>('L03.long-adequacy-case', seed);
      expect(q.marks).toBe(4);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1]);
      expect(q.steps[0]?.text).toMatch(/Explanation 2 to Section 25/);
      expect(mark(q, { kind: 'long', tickedSteps: [0, 1, 2, 3] }).score).toBe(4);
    }
  });

  it('reads a filled text back to its tokens', () => {
    expect(readBack('{p} pays {q} and {p} leaves', 'Ana pays Ravi and Ana leaves')).toEqual({ p: 'Ana', q: 'Ravi' });
    expect(readBack('{p} pays {q} and {p} leaves', 'Ana pays Ravi and Uma leaves')).toBeNull();
  });
});
