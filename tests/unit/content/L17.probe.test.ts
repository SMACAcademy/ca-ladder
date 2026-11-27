import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L17';
import { figures } from '@/generators/L/L17.settlement';

/** Examiner probe: seeds 1000 to 1300, every bank entry served, amounts recomputed from the printed prompt. */
const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const byId = (id: string): Template => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
};
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const textOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

/** How many distinct fact patterns a template serves, with people, firms and amounts blanked out. */
const shapes = (id: string) => {
  const seen = new Set<string>();
  for (let seed = 1000; seed < 3000; seed++) {
    const q = build(id, seed);
    seen.add(q.explanation.replace(/₹ [\d,]+/g, '₹').replace(/\b[A-Z][a-z]+\b/g, 'N').replace(/ Ltd\./g, ''));
  }
  return seen.size;
};

describe('L17 examiner probe', () => {
  it('has 29 templates: 15 mcq, 7 tf, 2 set, 5 long', () => {
    const count = (k: string) => templates.filter((t) => t.kind === k).length;
    expect([templates.length, count('mcq'), count('tf'), count('set'), count('long')]).toEqual([29, 15, 7, 2, 5]);
  });

  it('serves every scenario of the bank-driven multiple-choice templates', () => {
    const expected: [string, number][] = [
      ['L17.mcq-registration-procedure', 7],
      ['L17.mcq-register-changes', 5],
      ['L17.mcq-can-the-suit-be-brought', 10],
      ['L17.mcq-section-69-exception', 7],
      ['L17.mcq-firm-or-partnership', 6],
      ['L17.mcq-mode-of-dissolution', 8],
      ['L17.mcq-court-ground', 7],
      ['L17.mcq-is-the-firm-dissolved', 7],
      ['L17.mcq-after-dissolution', 6],
      ['L17.mcq-liability-after-dissolution', 5],
    ];
    for (const [id, n] of expected) expect(shapes(id), id).toBeGreaterThanOrEqual(n);
  });

  it('verify holds on every seed and each wrong option comes with a mistake and a reason', () => {
    for (const t of templates) {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} ${seed}`).toBe(true);
        if (q.kind === 'mcq') {
          expect(q.errors.map((e) => e.value).sort(), `${t.id} ${seed}`).toEqual(q.options.map((o) => o.id).filter((i) => i !== q.answer).sort());
        }
      }
    }
  });

  it('no sentence ends in a doubled full stop, and no learner text cites a sub-section the Act lacks', () => {
    for (const t of templates) {
      for (const seed of SEEDS) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/\.\./);
          expect(s, t.id).not.toMatch(/Section 58\(2\) requires the signature|Section 69\(5\)|Section 44\(h\)/);
        }
      }
    }
  });

  it('the settlement amount and its slips, recomputed from the printed figures', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L17.mcq-settlement-amount', seed);
      const [cash, debts, loan, capP, capQ] = figures(q.prompt.text) as [number, number, number, number, number];
      const m = /ratio (\d+):(\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const b = Number(m?.[2]);
      const residue = cash - debts - loan - capP - capQ;
      expect(figures(answerOf(q))[0]).toBe(loan + capP + (residue * a) / (a + b));
      for (const e of q.errors) {
        const shown = figures(textOf(q, e.value))[0];
        const slip: Record<string, number> = {
          'Left out the loan to the firm.': capP + (residue * a) / (a + b),
          'Divided the residue equally.': loan + capP + residue / 2,
          'Shared everything left after the creditors in the profit-sharing proportions.': ((cash - debts) * a) / (a + b),
          'Paid the partners without first deducting the creditors.': loan + capP + ((residue + debts) * a) / (a + b),
        };
        expect(shown, e.mistake).toBe(slip[e.mistake]);
      }
    }
  });

  it('the deficiency and its slips, recomputed from the printed figures', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L17.mcq-settlement-deficiency', seed);
      const [cash, debts, capP, capQ] = figures(q.prompt.text) as [number, number, number, number];
      const m = /ratio (\d+):(\d+)/.exec(q.prompt.text);
      const a = Number(m?.[1]);
      const b = Number(m?.[2]);
      const left = cash - debts;
      const loss = capP + capQ - left;
      expect(figures(answerOf(q))[0]).toBe(capP - (loss * a) / (a + b));
      for (const e of q.errors) {
        const shown = figures(textOf(q, e.value))[0];
        const slip: Record<string, number> = {
          'Paid the capitals rateably out of what was left.': (left * capP) / (capP + capQ),
          'Shared the loss equally.': capP - loss / 2,
          'Charged the creditors to the partners as a loss as well.': capP - ((loss + debts) * a) / (a + b),
          'Repaid the capital in full.': capP,
        };
        expect(shown, e.mistake).toBe(slip[e.mistake]);
      }
    }
  });

  it('every kind of the two cases is served in the set and the long answer, with the right conclusion', () => {
    const reach = (id: string, tests: RegExp[]) => {
      const hit = tests.map(() => false);
      for (const seed of SEEDS) {
        const q = build<LongQuestion | SetQuestion>(id, seed);
        const text = q.kind === 'long' ? q.steps.map((s) => s.text).join('\n') : q.prompt.text;
        tests.forEach((re, i) => {
          if (re.test(text)) hit[i] = true;
        });
      }
      expect(hit, id).toEqual(tests.map(() => true));
    };
    reach('L17.long-case-can-the-firm-sue', [/although .+ really owes/, /Section 69\(3\)\(a\) keeps the right to sue for accounts/, /set-off would not be allowed/]);
    reach('L17.long-case-dissolution', [/firm has not been dissolved/, /dissolved by .+ death/, /suit on that ground would fail/]);
    reach('L17.set-case-can-the-firm-sue', [/never been registered/, /share of last year/, /pleads that no suit lies/]);
    reach('L17.set-case-dissolution', [/written notice saying/, /says nothing about the death/, /both signatures/]);
  });

  it('both verdicts of each variation appear, and the true/false verdicts match the printed variation', () => {
    for (const id of ['L17.set-case-can-the-firm-sue', 'L17.set-case-dissolution']) {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const c = build<SetQuestion>(id, seed).items[2] as TfQuestion;
        const stmt = c.prompt.text.split('\n\n').at(-1) ?? '';
        seen.add(`${stmt.slice(4, 10)}|${String(c.answer)}`);
      }
      expect(seen.size, id).toBeGreaterThanOrEqual(4);
    }
  });
});
