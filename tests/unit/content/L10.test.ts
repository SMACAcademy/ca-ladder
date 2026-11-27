import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L10';
import { CONSENT_WORDS, LUMP_WORDS, MISCONDUCT_ROW, OWN_SALE_ROW, payOver } from '@/generators/L/L10.amounts';
import { ENDING_EVENT_TRUE, ENDING_EVENTS, LIABILITY_EVENT_TRUE, LIABILITY_EVENTS } from '@/generators/L/L10.cases';
import { ACT, amountOf, optionText, readBack } from '@/generators/L/L10.shared';
import { TF_BANKS } from '@/generators/L/L10.statements';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L10.tf-basics', 'tf', 'easy', 'c1'],
  ['L10.tf-creation', 'tf', 'easy', 'c2'],
  ['L10.tf-ratification', 'tf', 'medium', 'c3'],
  ['L10.tf-delegation', 'tf', 'medium', 'c4'],
  ['L10.tf-duties', 'tf', 'easy', 'c5'],
  ['L10.tf-rights', 'tf', 'medium', 'c6'],
  ['L10.tf-principal', 'tf', 'medium', 'c7'],
  ['L10.tf-undisclosed', 'tf', 'medium', 'c8'],
  ['L10.tf-termination', 'tf', 'easy', 'c9'],
  ['L10.mcq-capacity', 'mcq', 'medium', 'c1'],
  ['L10.mcq-agency-type', 'mcq', 'easy', 'c2'],
  ['L10.mcq-emergency-estoppel', 'mcq', 'medium', 'c2'],
  ['L10.mcq-ratification', 'mcq', 'medium', 'c3'],
  ['L10.mcq-sub-or-substituted', 'mcq', 'easy', 'c4'],
  ['L10.mcq-delegate-liability', 'mcq', 'complex', 'c4'],
  ['L10.mcq-agent-duty', 'mcq', 'medium', 'c5'],
  ['L10.mcq-agent-right', 'mcq', 'easy', 'c6'],
  ['L10.mcq-principal-bound', 'mcq', 'medium', 'c7'],
  ['L10.mcq-who-pays-seller', 'mcq', 'medium', 'c8'],
  ['L10.mcq-termination-effect', 'mcq', 'medium', 'c9'],
  ['L10.mcq-pay-over', 'mcq', 'complex', 'c6'],
  ['L10.mcq-secret-profit', 'mcq', 'complex', 'c5'],
  ['L10.mcq-excess-amount', 'mcq', 'complex', 'c7'],
  ['L10.set-principal-liability', 'set', 'complex', 'c7'],
  ['L10.set-termination-events', 'set', 'complex', 'c9'],
  ['L10.long-ratification-case', 'long', 'complex', 'c3'],
  ['L10.long-subagent-case', 'long', 'complex', 'c4'],
  ['L10.long-duties-case', 'long', 'complex', 'c5'],
  ['L10.long-rights-case', 'long', 'complex', 'c6'],
  ['L10.long-principal-case', 'long', 'complex', 'c7'],
  ['L10.long-undisclosed-case', 'long', 'complex', 'c8'],
  ['L10.long-termination-case', 'long', 'complex', 'c9'],
  ['L10.long-modes', 'long', 'medium', 'c2'],
  ['L10.long-distinguish', 'long', 'medium', 'c4'],
];

const CASE_IDS = IDS.filter(([id]) => id.endsWith('-case')).map(([id]) => id);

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

const answerAmount = (q: McqQuestion) => amountOf(optionText(q, q.answer));
const money = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));

describe('L10 agency generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L10']);
    }
  });

  it('all L10 templates pass the harness over 300 seeds', () => {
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
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        prompts.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(8);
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
          expect(s, t.id).not.toMatch(/\.\.|\.,|\{|\}/);
        }
      }
    }
  });

  it('true/false banks are balanced and every statement is unique', () => {
    for (const bank of TF_BANKS) {
      const trues = bank.filter((s) => s.answer).length;
      expect(trues).toBeGreaterThanOrEqual(4);
      expect(bank.length - trues).toBeGreaterThanOrEqual(3);
      expect(new Set(bank.map((s) => s.text)).size).toBe(bank.length);
      expect(new Set(bank.map((s) => s.id)).size).toBe(bank.length);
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
    const conclusion = (s: string) => s.split(':')[0]?.trim();
    for (const id of ['L10.mcq-capacity', 'L10.mcq-emergency-estoppel', 'L10.mcq-ratification']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build<McqQuestion>(id, seed);
        const right = conclusion(optionText(q, q.answer));
        for (const o of q.options.filter((x) => x.id !== q.answer)) expect(conclusion(o.text), `${id} ${seed}: ${o.text}`).not.toBe(right);
      }
    }
  });

  it('the agent pays over the receipts less commission on proper sales, expenses and advance (hand check)', () => {
    expect(payOver(600000, 0, 5, 18000, 50000)).toBe(502000);
    expect(payOver(500000, 100000, 4, 10000, 60000)).toBe(510000);
    let breach = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L10.mcq-pay-over', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const at = (label: string) => money(rows.find((r) => r[0] === label)?.[1]);
      const rate = Number(/is (\d)% of sales/.exec(q.prompt.text)?.[1]);
      const good = at(OWN_SALE_ROW);
      const bad = at(MISCONDUCT_ROW);
      if (bad > 0) breach++;
      expect(answerAmount(q)).toBe(payOver(good, bad, rate, money(rows.at(-2)?.[1]), money(rows.at(-1)?.[1])));
    }
    expect(breach).toBeGreaterThan(10);
  });

  it('the secret profit is the agent’s gain, and nil where the principal consented (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L10.mcq-secret-profit', seed);
      const [cost, price] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1]));
      expect(answerAmount(q)).toBe(q.prompt.text.includes(CONSENT_WORDS) ? 0 : (price ?? 0) - (cost ?? 0));
    }
  });

  it('a separable excess leaves the authorised part and a lump sum leaves nothing (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L10.mcq-excess-amount', seed);
      const first = /for ₹ ([\d,]+)/.exec(q.prompt.text)?.[1];
      expect(answerAmount(q)).toBe(q.prompt.text.includes(LUMP_WORDS) ? 0 : money(first));
    }
  });

  it('each event set mixes verdicts and each verdict follows its event', () => {
    const cases = [
      ['L10.set-principal-liability', LIABILITY_EVENTS, LIABILITY_EVENT_TRUE],
      ['L10.set-termination-events', ENDING_EVENTS, ENDING_EVENT_TRUE],
    ] as const;
    for (const [id, bank, truths] of cases) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build<SetQuestion>(id, seed);
        const verdicts = q.items.map((i) => (i as TfQuestion).answer);
        expect(verdicts).toContain(true);
        expect(verdicts).toContain(false);
        const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
        lines.forEach((line, n) => {
          const event = bank.find((e) => readBack(e.text, line.slice(4)) !== null);
          expect(event, line).toBeDefined();
          expect(verdicts[n]).toBe(truths.includes(event?.id ?? ''));
        });
      }
    }
  });

  it('law-case long answers follow provision, facts applied, conclusion, variation, variation conclusion (2/2/1/1/1)', () => {
    for (const id of CASE_IDS) {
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
        expect(q.explanation).toContain(' On the changed facts: ');
        expect(mark(q, { kind: 'long', tickedSteps: [0, 1, 2, 3, 4] }).score).toBe(7);
      }
    }
  });

  it('the two explanations give six one-mark points', () => {
    for (const id of ['L10.long-modes', 'L10.long-distinguish']) {
      const q = build<LongQuestion>(id, 1);
      expect(q.marks).toBe(6);
      expect(q.steps).toHaveLength(6);
    }
  });
});
