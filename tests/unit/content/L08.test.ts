import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L08';
import { coSuretyShares, levelShare } from '@/generators/L/L08.amounts';
import { EVENTS } from '@/generators/L/L08.cases';
import { ACT, amountOf, optionText, readsAs } from '@/generators/L/L08.shared';
import { CO_SURETY_BANK, CONTINUING_BANK, DEFINITION_BANK, DISCHARGE_BANK, INDEMNITY_HOLDER_BANK, RIGHTS_BANK, SURETY_LIABILITY_BANK } from '@/generators/L/L08.theory';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L08.tf-definitions', 'tf', 'easy', 'c1'],
  ['L08.tf-indemnity-holder', 'tf', 'medium', 'c2'],
  ['L08.tf-surety-liability', 'tf', 'easy', 'c3'],
  ['L08.tf-continuing', 'tf', 'medium', 'c4'],
  ['L08.tf-discharge', 'tf', 'medium', 'c5'],
  ['L08.tf-rights-of-surety', 'tf', 'medium', 'c6'],
  ['L08.tf-co-sureties', 'tf', 'easy', 'c7'],
  ['L08.mcq-indemnity-or-guarantee', 'mcq', 'easy', 'c1'],
  ['L08.mcq-differences', 'mcq', 'medium', 'c1'],
  ['L08.mcq-specific-or-continuing', 'mcq', 'easy', 'c4'],
  ['L08.mcq-guarantee-binding', 'mcq', 'medium', 'c3'],
  ['L08.mcq-surety-discharged', 'mcq', 'medium', 'c5'],
  ['L08.mcq-indemnity-recovery', 'mcq', 'medium', 'c2'],
  ['L08.mcq-surety-liability-amount', 'mcq', 'medium', 'c3'],
  ['L08.num-surety-liability', 'numeric', 'medium', 'c3'],
  ['L08.mcq-revocation-amount', 'mcq', 'complex', 'c4'],
  ['L08.mcq-security-released', 'mcq', 'complex', 'c6'],
  ['L08.mcq-surety-recovery', 'mcq', 'medium', 'c6'],
  ['L08.mcq-co-surety-share', 'mcq', 'medium', 'c7'],
  ['L08.set-discharge-events', 'set', 'complex', 'c5'],
  ['L08.set-co-sureties', 'set', 'complex', 'c7'],
  ['L08.long-discharge-case', 'long', 'complex', 'c5'],
  ['L08.long-indemnity-case', 'long', 'complex', 'c2'],
  ['L08.long-continuing-case', 'long', 'complex', 'c4'],
  ['L08.long-surety-rights-case', 'long', 'complex', 'c6'],
  ['L08.long-distinguish', 'long', 'medium', 'c1'],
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
    case 'numeric':
      return { ...q, answer: q.answer + 10000 };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

/** Figures in a table row, read back from '₹ 1,20,000' cells. */
const figures = (q: Question) => (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => Number(c.replace(/[^\d]/g, '')));
const answerAmount = (q: McqQuestion) => amountOf(optionText(q, q.answer));

describe('L08 indemnity and guarantee generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L08']);
    }
  });

  it('uses only the question kinds set for Paper 2 theory topics', () => {
    for (const t of templates) expect(['mcq', 'tf', 'numeric', 'set', 'long'], t.id).toContain(t.kind);
  });

  it('all L08 templates pass the harness over 300 seeds', () => {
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.id === 'L08.mcq-differences' ? 6 : 8);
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
    for (const bank of [DEFINITION_BANK, INDEMNITY_HOLDER_BANK, SURETY_LIABILITY_BANK, CONTINUING_BANK, DISCHARGE_BANK, RIGHTS_BANK, CO_SURETY_BANK]) {
      const trues = bank.filter((s) => s.answer).length;
      expect(trues).toBeGreaterThanOrEqual(4);
      expect(bank.length - trues).toBeGreaterThanOrEqual(3);
      expect(new Set(bank.map((s) => s.statement)).size).toBe(bank.length);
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
    for (const id of ['L08.mcq-indemnity-or-guarantee', 'L08.mcq-specific-or-continuing', 'L08.mcq-guarantee-binding', 'L08.mcq-surety-discharged']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build<McqQuestion>(id, seed);
        const right = conclusion(optionText(q, q.answer));
        for (const o of q.options.filter((x) => x.id !== q.answer)) expect(conclusion(o.text), `${id} ${seed}: ${o.text}`).not.toBe(right);
      }
    }
  });

  it('indemnity holder recovers damages, and costs only when orders were obeyed (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L08.mcq-indemnity-recovery', seed);
      const [damages, costs, unrelated] = figures(q);
      const obeyed = q.prompt.text.includes('without going against any instruction');
      expect(answerAmount(q)).toBe((damages ?? 0) + (obeyed ? (costs ?? 0) : 0));
      expect(answerAmount(q)).not.toBe((damages ?? 0) + (costs ?? 0) + (unrelated ?? 0));
    }
  });

  it('surety liability is the debt owed, capped by any limit (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L08.mcq-surety-liability-amount', seed);
      const [loan = 0, repaid = 0, interest = 0] = figures(q);
      const limit = /up to a limit of ₹ ([\d,]+)/.exec(q.prompt.text)?.[1];
      const owed = loan - repaid + interest;
      expect(answerAmount(q)).toBe(limit ? Math.min(owed, Number(limit.replace(/,/g, ''))) : owed);
    }
  });

  it('revocation leaves only the earlier supplies covered (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L08.mcq-revocation-amount', seed);
      const [before] = figures(q);
      expect(answerAmount(q)).toBe(before);
      expect(q.explanation).toMatch(q.prompt.text.includes('died') ? /Section 131/ : /Section 130/);
    }
  });

  it('a security given up without consent reduces the surety’s liability by its value (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L08.mcq-security-released', seed);
      const [owed = 0, value = 0] = figures(q);
      expect(answerAmount(q)).toBe(q.prompt.text.includes('written consent') ? owed : owed - value);
    }
  });

  it('surety recovers the debt, and costs only for a defence the debtor asked for (hand check)', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L08.mcq-surety-recovery', seed);
      const [paid = 0, costs = 0] = figures(q);
      expect(answerAmount(q)).toBe(q.prompt.text.includes('written request') ? paid + costs : paid);
    }
  });

  it('co-surety shares follow Section 147 by two routes and add up to the loss', () => {
    expect(coSuretyShares([10000, 20000, 40000], 30000)).toEqual([10000, 10000, 10000]);
    expect(coSuretyShares([10000, 20000, 40000], 40000)).toEqual([10000, 15000, 15000]);
    expect(coSuretyShares([40000, 10000, 20000], 70000)).toEqual([40000, 10000, 20000]);
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L08.mcq-co-surety-share', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const limits = rows.map((r) => Number((r[1] ?? '').replace(/[^\d]/g, '')));
      const loss = Number((/leaving ₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      const shares = coSuretyShares(limits, loss);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(loss);
      shares.forEach((s, i) => expect(levelShare(limits, loss, i)).toBe(s));
      const who = rows.findIndex((r) => q.prompt.text.includes(`must ${r[0]} finally bear`));
      expect(answerAmount(q)).toBe(shares[who]);
    }
  });

  it('the discharge set mixes verdicts and each verdict follows its event', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L08.set-discharge-events', seed);
      const verdicts = q.items.map((i) => (i as TfQuestion).answer);
      expect(verdicts).toContain(true);
      expect(verdicts).toContain(false);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      lines.forEach((line, n) => {
        const event = EVENTS.find((e) => readsAs(e.text, line.slice(4)));
        expect(event, line).toBeDefined();
        expect(verdicts[n]).toBe(event?.discharged);
      });
    }
  });

  it('the co-surety set has three shares that add up to the loss and a release item that is false', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<SetQuestion>('L08.set-co-sureties', seed);
      const loss = Number((/leaving ₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      const shares = q.items.slice(0, 3).map((i) => answerAmount(i as McqQuestion));
      expect(shares.reduce((a, b) => a + b, 0)).toBe(loss);
      expect((q.items[3] as TfQuestion).answer).toBe(false);
    }
  });

  it('law-case long answers follow provision, facts applied, conclusion, variation, variation conclusion (2/2/1/1/1)', () => {
    for (const id of ['L08.long-discharge-case', 'L08.long-indemnity-case', 'L08.long-continuing-case', 'L08.long-surety-rights-case']) {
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
        const result = mark(q, { kind: 'long', tickedSteps: [0, 1, 2, 3, 4] });
        expect(result.score).toBe(7);
      }
    }
  });

  it('the distinction answer gives six one-mark points', () => {
    const q = build<LongQuestion>('L08.long-distinguish', 1);
    expect(q.marks).toBe(6);
    expect(q.steps).toHaveLength(6);
  });
});
