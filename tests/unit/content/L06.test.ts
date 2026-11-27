import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L06';
import { BREACH, readBreach } from '@/generators/L/L06.breach';
import { KIND_CASES, LOSS, readQty, toldAtContract } from '@/generators/L/L06.damages';
import { REMEDY, REMEDY_CASES, S74 } from '@/generators/L/L06.remedies';
import { datesIn, fill, fills, judgeStatement, patternOf, rupeesIn, type TfPair } from '@/generators/L/L06.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L06.mcq-type-of-breach', 'mcq', 'easy', 'c1'],
  ['L06.tf-anticipatory-breach', 'tf', 'easy', 'c1'],
  ['L06.mcq-anticipatory-election', 'mcq', 'medium', 'c1'],
  ['L06.long-anticipatory-breach-case', 'long', 'complex', 'c1'],
  ['L06.num-ordinary-damages', 'numeric', 'easy', 'c2'],
  ['L06.num-special-damages', 'numeric', 'medium', 'c2'],
  ['L06.num-mitigation', 'numeric', 'complex', 'c2'],
  ['L06.mcq-recoverable-loss', 'mcq', 'medium', 'c2'],
  ['L06.tf-damages-rules', 'tf', 'medium', 'c2'],
  ['L06.mcq-kind-of-damages', 'mcq', 'easy', 'c3'],
  ['L06.tf-kinds-of-damages', 'tf', 'easy', 'c3'],
  ['L06.set-supply-dispute', 'set', 'complex', 'c2'],
  ['L06.long-damages-case', 'long', 'complex', 'c2'],
  ['L06.num-stipulated-sum', 'numeric', 'medium', 'c4'],
  ['L06.mcq-section-74', 'mcq', 'medium', 'c4'],
  ['L06.tf-section-74', 'tf', 'medium', 'c4'],
  ['L06.set-penalty-clause', 'set', 'complex', 'c4'],
  ['L06.mcq-quantum-meruit', 'mcq', 'medium', 'c5'],
  ['L06.num-quantum-meruit', 'numeric', 'medium', 'c5'],
  ['L06.tf-quantum-meruit', 'tf', 'easy', 'c5'],
  ['L06.mcq-equitable-remedy', 'mcq', 'medium', 'c6'],
  ['L06.tf-equitable-remedies', 'tf', 'medium', 'c6'],
  ['L06.num-rescission-compensation', 'numeric', 'complex', 'c7'],
  ['L06.tf-rescission', 'tf', 'medium', 'c7'],
  ['L06.long-remedies-note', 'long', 'medium', 'c7'],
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

const optionOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

describe('L06 breach and remedies generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L06']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('uses the kinds a Paper 2 theory topic needs, at every difficulty', () => {
    for (const kind of ['mcq', 'tf', 'set', 'long'] as const) expect(templates.some((t) => t.kind === kind), kind).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(5);
  });

  it('all L06 templates pass the harness over 300 seeds', () => {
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.kind === 'long' && t.id.endsWith('note') ? 3 : 12);
    }
  });

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const seed of [3, 7, 11]) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(q.errors.length, t.id).toBeGreaterThanOrEqual(2);
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
      }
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

  it('mcq templates show four distinct options and mark the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
      }
    }
  });

  it('set items are markable with their own answers and add up to the set marks', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [2, 5, 9]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        expect(q.items.reduce((s, i) => s + i.marks, 0), t.id).toBe(q.marks);
        for (const item of q.items) {
          const r =
            item.kind === 'mcq'
              ? mark(item, { kind: 'mcq', option: item.answer })
              : item.kind === 'numeric'
                ? mark(item, { kind: 'numeric', text: String(item.answer) })
                : item.kind === 'tf'
                  ? mark(item, { kind: 'tf', value: item.answer })
                  : null;
          expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
        }
      }
    }
  });

  it('law-style long answers follow the house pattern: provision 2, facts applied 2, conclusion 1, variation 1, variation conclusion 1', () => {
    for (const id of ['L06.long-anticipatory-breach-case', 'L06.long-damages-case']) {
      for (const seed of [1, 2, 3, 4]) {
        const q = build<LongQuestion>(id, seed);
        const heads = q.steps.map((s) => /^(Provision|Facts applied|Conclusion|Variation conclusion|Variation):/.exec(s.text)?.[1]);
        expect(heads, id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks), id).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/\(b\) What would your answer be if/);
      }
    }
  });

  it('no learner-facing text names a case, a source or a repealed rule', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/ v\. | vs\.? |study material|textbook|publisher|the book\b|%[A-Z]%/i);
          expect(s, t.id).not.toMatch(/only (?:when|where|if) damages (?:are|would be) (?:not )?(?:an )?(?:in)?adequate/i);
        }
      }
    }
  });
});

describe('L06 hand-worked checks', () => {
  it('fill-in patterns read back only their own fillings', () => {
    const p = 'When %A% refuses, %B% may act.';
    expect(fill(p, { A: 'Kaveri Foods', B: 'Indus Hardware' })).toBe('When Kaveri Foods refuses, Indus Hardware may act.');
    expect(fills(p, 'When Kaveri Foods refuses, Indus Hardware may act.')).toBe(true);
    expect(fills(p, 'When Kaveri Foods refuses, Indus Hardware must wait.')).toBe(false);
    expect(patternOf('Cost (₹ 5) is %A%.').test('Cost (₹ 5) is low.')).toBe(true);
    const pair: TfPair = { truth: '%A% may end it.', lie: '%A% must wait.', rule: 'r', slip: 's', slipWhy: 'w' };
    expect(judgeStatement([pair], 'Sona Electricals may end it.')).toBe(true);
    expect(judgeStatement([pair], 'Sona Electricals must wait.')).toBe(false);
    expect(judgeStatement([pair], 'Sona Electricals may sue.')).toBeUndefined();
  });

  it('reads dates and classifies the breach from the printed facts', () => {
    expect(datesIn('On 5 March 2026 and 20 June 2026.')).toEqual([20260305, 20260620]);
    const base = 'On 5 March 2026, Kaveri Foods agreed to deliver 200 quintals of sugar to Indus Hardware on 20 June 2026.';
    expect(readBreach(`${base} On 10 April 2026, Kaveri Foods wrote to Indus Hardware that Kaveri Foods would not deliver the goods. How is the breach best described?`)).toBe('express');
    expect(readBreach(`${base} On 10 April 2026, Kaveri Foods sold the whole lot of sugar set aside for Indus Hardware to another buyer, and had no other stock to deliver. How?`)).toBe('implied');
    expect(readBreach(`${base} On 20 June 2026, Kaveri Foods failed to deliver the goods, without any lawful excuse. How?`)).toBe('actual');
    expect(readBreach(`${base} On 25 June 2026, Kaveri Foods wrote to Indus Hardware that Kaveri Foods would not deliver the goods. How?`)).toBeUndefined();
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L06.mcq-type-of-breach', seed);
      const [made, due, event] = datesIn(q.prompt.text);
      expect(made !== undefined && due !== undefined && event !== undefined && made < due).toBe(true);
      const answer = optionOf(q);
      if (answer === BREACH.actual) expect(event).toBe(due);
      else expect((event ?? 0) < (due ?? 0)).toBe(true);
      expect(answer).not.toBe(BREACH.none);
    }
  });

  it('ordinary damages are the rise in price on the due date, times the quantity', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('L06.num-ordinary-damages', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const [contractPrice] = rupeesIn(q.prompt.text);
      const market = rupeesIn(rows[1]?.[1] ?? '')[0];
      const later = rupeesIn(rows[2]?.[1] ?? '')[0];
      const qty = readQty(q.prompt.text);
      expect(rupeesIn(rows[0]?.[1] ?? '')[0]).toBe(contractPrice);
      expect(q.answer).toBe(((market ?? 0) - (contractPrice ?? 0)) * qty);
      expect(q.errors.find((e) => e.key === true)?.value).toBe(((later ?? 0) - (contractPrice ?? 0)) * qty);
    }
  });

  it('special damages count only when the seller knew of the resale at the time of contracting', () => {
    let seen = { told: 0, not: 0 };
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('L06.num-special-damages', seed);
      const [p, m, k, r] = rupeesIn(q.prompt.text);
      const qty = readQty(q.prompt.text);
      const ordinary = ((m ?? 0) - (p ?? 0)) * qty;
      const told = toldAtContract(q.prompt.text);
      if (told) seen = { ...seen, told: seen.told + 1 };
      else seen = { ...seen, not: seen.not + 1 };
      expect(q.answer).toBe(ordinary + (told ? (k ?? 0) : 0));
      expect(q.answer).not.toBe(ordinary + (k ?? 0) + (r ?? 0));
    }
    expect(seen.told).toBeGreaterThan(5);
    expect(seen.not).toBeGreaterThan(5);
    // A hand-worked case: 300 quintals at ₹ 4,000 against ₹ 4,250; ₹ 60,000 resale loss known when contracting; ₹ 25,000 remote.
    expect((4250 - 4000) * 300 + 60000).toBe(135000);
  });

  it('mitigation measures the loss at the due date, plus carriage, never the remote claim', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('L06.num-mitigation', seed);
      const [p, m1, m2, carriage, r] = rupeesIn(q.prompt.text);
      const qty = readQty(q.prompt.text);
      expect(q.answer).toBe(((m1 ?? 0) - (p ?? 0)) * qty + (carriage ?? 0));
      expect(q.errors.find((e) => e.key === true)?.value).toBe(((m2 ?? 0) - (p ?? 0)) * qty + (carriage ?? 0));
      expect(q.errors.map((e) => e.value)).toContain(q.answer + (r ?? 0));
    }
  });

  it('Section 74 gives the lower of the reasonable compensation and the sum named', () => {
    const branches = new Set<boolean>();
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<NumericQuestion>('L06.num-stipulated-sum', seed);
      const [named, loss] = rupeesIn(q.prompt.text);
      branches.add((loss ?? 0) < (named ?? 0));
      expect(q.answer).toBe(Math.min(named ?? 0, loss ?? 0));
    }
    expect(branches.size).toBe(2);
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L06.mcq-section-74', seed);
      const answer = optionOf(q);
      if (/bond for the performance of a public duty/.test(q.prompt.text)) expect(answer).toBe(S74.whole);
      else if (/interest will be charged at 36%/.test(q.prompt.text)) expect(answer).toMatch(/may be a penalty/);
      else expect(answer).toBe(S74.capped);
    }
  });

  it('quantum meruit pays for the share of work done, and rescission keeps the claim to compensation', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('L06.num-quantum-meruit', seed);
      const m = /completed (\d+) of the (\d+) /.exec(q.prompt.text);
      const [lump] = rupeesIn(q.prompt.text);
      expect(q.answer).toBe(((lump ?? 0) / Number(m?.[2])) * Number(m?.[1]));
      const r = build<NumericQuestion>('L06.num-rescission-compensation', seed);
      const [price, advance, market] = rupeesIn(r.prompt.text);
      expect(r.answer).toBe((advance ?? 0) + ((market ?? 0) - (price ?? 0)) * readQty(r.prompt.text));
      expect(r.errors.find((e) => e.key === true)?.value).toBe(advance);
    }
  });

  it('classification banks give each scenario exactly one reading', () => {
    const slots = { A: 'Ritu Saxena', B: 'Joseph Mathew', C: 'Kaveri Foods' };
    for (const c of KIND_CASES) expect(KIND_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    for (const c of REMEDY_CASES) expect(REMEDY_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    for (const v of Object.values(LOSS)) expect(Object.values(LOSS).filter((x) => fills(x, fill(v, slots)))).toHaveLength(1);
    // The personal-skill case is the one where specific performance is refused.
    expect(REMEDY_CASES.filter((c) => c.remedy === 'dam').every((c) => /portrait painter/.test(c.text))).toBe(true);
    expect(REMEDY.sp).toBe('Specific performance');
  });
});
