import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L07';
import { CONT, ENFORCEMENT, ESSENTIALS, EVENTS, NOW, POSITION, VOID, VOID0, WAGER, WAGERS, WAIT } from '@/generators/L/L07.contingent';
import { BENEFIT, CLAIMS, FINDER, MISTAKE, NATURE, recoverable } from '@/generators/L/L07.quasi';
import { ACT, fill, optionText, readBack, rupeesIn } from '@/generators/L/L07.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L07.tf-essentials', 'tf', 'easy', 'c1'],
  ['L07.mcq-is-contingent', 'mcq', 'medium', 'c1'],
  ['L07.tf-enforcement', 'tf', 'medium', 'c2'],
  ['L07.mcq-enforce-when', 'mcq', 'medium', 'c2'],
  ['L07.set-enforcement', 'set', 'complex', 'c2'],
  ['L07.long-enforcement-case', 'long', 'complex', 'c2'],
  ['L07.mcq-wager-or-contingent', 'mcq', 'easy', 'c3'],
  ['L07.long-distinguish', 'long', 'medium', 'c3'],
  ['L07.tf-quasi-nature', 'tf', 'easy', 'c4'],
  ['L07.mcq-classify-quasi', 'mcq', 'medium', 'c4'],
  ['L07.tf-benefit', 'tf', 'medium', 'c5'],
  ['L07.mcq-benefit-claim', 'mcq', 'complex', 'c5'],
  ['L07.tf-finder', 'tf', 'easy', 'c6'],
  ['L07.mcq-finder-rights', 'mcq', 'medium', 'c6'],
  ['L07.long-finder-case', 'long', 'complex', 'c6'],
  ['L07.tf-mistake', 'tf', 'easy', 'c7'],
  ['L07.mcq-mistake-amount', 'mcq', 'medium', 'c7'],
  ['L07.set-mistake-claims', 'set', 'complex', 'c7'],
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

const amountOption = (q: McqQuestion) => {
  const t = optionText(q, q.answer);
  return t === 'Nil' ? 0 : (rupeesIn(t)[0] ?? NaN);
};

describe('L07 contingent and quasi contract generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L07']);
    }
  });

  it('all L07 templates pass the harness over 300 seeds', () => {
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
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(buildQuestion(t, seed).question.prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.kind === 'tf' ? 6 : 8);
    }
  });

  it('every question states the Act, cites sections only as "Section N" and names no case or source', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions, t.id).toContain(ACT);
        if (q.kind === 'set') for (const item of q.items) expect(item.conventions, t.id).toContain(ACT);
        for (const s of visibleStrings(q)) {
          expect(s, t.id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|\bv\.\s|\bvs\.?\s|\bAIR\b|\bSCC\b|study material|the book\b|textbook|\bauthors?\b/i);
          expect(s, t.id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
          expect(s, t.id).not.toMatch(/\.\.|\.,/);
        }
      }
    }
  });

  it('true/false banks are balanced and every statement is unique', () => {
    for (const bank of [ESSENTIALS, ENFORCEMENT, NATURE, BENEFIT, FINDER, MISTAKE]) {
      const trues = bank.filter((s) => s.answer).length;
      expect(trues).toBeGreaterThanOrEqual(4);
      expect(bank.length - trues).toBeGreaterThanOrEqual(3);
      expect(new Set(bank.map((s) => s.text)).size).toBe(bank.length);
    }
  });

  it('true/false verdicts come out about evenly', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 100; seed++) if ((buildQuestion(t, seed).question as TfQuestion).answer) trues++;
      expect(trues, t.id).toBeGreaterThan(30);
      expect(trues, t.id).toBeLessThan(70);
    }
  });

  it('every mcq marks its own answer right and each wrong option wrong with its named slip', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, t.id).toBe(e.mistake);
      }
    }
  });

  it('no wrong option on a yes/no law question reaches the right conclusion', () => {
    const conclusion = (s: string) => s.split(/[:,]/)[0]?.trim();
    for (const id of ['L07.mcq-is-contingent', 'L07.mcq-benefit-claim']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build<McqQuestion>(id, seed);
        const right = conclusion(optionText(q, q.answer));
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          if (id === 'L07.mcq-is-contingent' || right === 'Yes') expect(conclusion(o.text), `${id} ${seed}: ${o.text}`).not.toBe(right);
        }
      }
    }
  });

  it('each scenario of the position question has the answer the rules give (hand check)', () => {
    const expected: Record<string, string> = { 's32-happened': NOW, 's32-waiting': WAIT, 's32-impossible': VOID, 's33-impossible': NOW, 's33-early': WAIT, 's33-happened': VOID, 's35-expired': VOID, 's35-not-happening': NOW, 's35-impossible-early': VOID, 's35-certain-early': NOW, s34: VOID, s36: VOID0, 's36-nature': VOID0 };
    expect(POSITION.map((s) => [s.id, s.answer])).toEqual(Object.entries(expected));
    for (const s of POSITION) expect(s.wrong.map((e) => e.value).sort()).toEqual([NOW, WAIT, VOID, VOID0].filter((o) => o !== s.answer).sort());
  });

  it('wagers are void and real bargains are contingent (hand check)', () => {
    expect(WAGERS.map((s) => [s.id, s.answer])).toEqual([
      ['match', WAGER],
      ['rain', WAGER],
      ['gold', WAGER],
      ['fire', CONT],
      ['lease', CONT],
      ['bonus', CONT],
    ]);
  });

  it('the finder may sell only when charges reach two-thirds of the value (hand check)', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<McqQuestion>('L07.mcq-finder-rights', seed);
      if (!q.prompt.text.includes('mountain bicycle')) continue;
      const [value = 0, charges = 0] = rupeesIn(q.prompt.text);
      const canSell = 3 * charges === 2 * value;
      expect(optionText(q, q.answer)).toBe(canSell ? 'The finder may sell the goods' : 'The finder may not sell the goods');
      if (!canSell) expect(3 * charges).toBe(value);
    }
  });

  it('section 72 recovers the double payment or only the illegal excess (hand check)', () => {
    expect(recoverable('twice', [30000])).toBe(30000);
    expect(recoverable('carrier', [50000, 32000])).toBe(18000);
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L07.mcq-mistake-amount', seed);
      const facts = q.prompt.text.split('\n\n')[0] ?? '';
      const amounts = rupeesIn(facts);
      const twice = facts.includes('again');
      const [paid = 0, lawful = 0] = amounts;
      expect(amountOption(q)).toBe(twice ? paid : paid - lawful);
      expect(q.options.map((o) => o.text)).toContain(twice ? 'Nil' : `₹ ${paid.toLocaleString('en-IN')}`);
    }
  });

  it('the case sets mix verdicts and each verdict follows its event', () => {
    for (const [id, bank] of [['L07.set-enforcement', EVENTS], ['L07.set-mistake-claims', CLAIMS]] as const) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build<SetQuestion>(id, seed);
        const verdicts = q.items.map((i) => (i as TfQuestion).answer);
        expect(verdicts).toContain(true);
        expect(verdicts).toContain(false);
        expect(q.marks).toBe(6);
        const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
        lines.forEach((line, n) => {
          const event = bank.find((e) => readBack(e.text, line.slice(4)) !== null);
          expect(event, line).toBeDefined();
          expect(verdicts[n]).toBe(event?.answer);
        });
      }
    }
  });

  it('case answers follow the five house steps, marked 2/1/1/1/1 of 6', () => {
    for (const id of ['L07.long-enforcement-case', 'L07.long-finder-case']) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(6);
        expect(q.steps.map((s) => [s.text.split(':')[0], s.marks])).toEqual([
          ['Provision', 2],
          ['Facts applied', 1],
          ['Conclusion', 1],
          ['Variation', 1],
          ['Variation conclusion', 1],
        ]);
        expect(q.steps[0]?.text).toMatch(/Section \d+/);
        expect(q.prompt.text).toMatch(/What would be your answer/);
        expect(q.explanation).toContain(' On the changed facts: ');
        expect(mark(q, { kind: 'long', tickedSteps: [0, 1, 2, 3, 4] }).score).toBe(6);
      }
    }
  });

  it('the distinction answer gives seven one-mark points', () => {
    const q = build<LongQuestion>('L07.long-distinguish', 1);
    expect(q.marks).toBe(7);
    expect(q.steps).toHaveLength(7);
  });

  it('readBack recovers the tokens of a filled text', () => {
    const v = { a: 'Ritu Sharma', b: 'Anil Mehta', x: '₹ 25,000' };
    const pattern = '{a} paid {b} {x}, and {a} regrets it.';
    expect(readBack(pattern, fill(pattern, v))).toEqual(v);
  });
});
