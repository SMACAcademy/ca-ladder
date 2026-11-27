import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L13';
import { MODE_CASES, QTY, RULE_CASES, readQtyKind } from '@/generators/L/L13.delivery';
import { APPROVAL_CASES, NOT_YET, PASS_CASES, readAppropriation, readNoticeDate } from '@/generators/L/L13.property';
import { BEARER, readRisk, riskAnswer } from '@/generators/L/L13.risk';
import { addDays, datesIn, dayText, fill, fills, judgeStatement, rupees, rupeesIn, type TfPair } from '@/generators/L/L13.shared';
import { TITLE, TITLE_CASES } from '@/generators/L/L13.title';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L13.mcq-property-rule', 'mcq', 'easy', 'c1'],
  ['L13.mcq-property-date', 'mcq', 'medium', 'c1'],
  ['L13.tf-property-rules', 'tf', 'easy', 'c1'],
  ['L13.mcq-appropriation', 'mcq', 'medium', 'c2'],
  ['L13.tf-appropriation', 'tf', 'medium', 'c2'],
  ['L13.long-appropriation-case', 'long', 'complex', 'c2'],
  ['L13.mcq-approval', 'mcq', 'medium', 'c3'],
  ['L13.tf-approval', 'tf', 'easy', 'c3'],
  ['L13.mcq-risk', 'mcq', 'complex', 'c4'],
  ['L13.tf-risk', 'tf', 'medium', 'c4'],
  ['L13.long-risk-case', 'long', 'complex', 'c4'],
  ['L13.mcq-title-exception', 'mcq', 'easy', 'c5'],
  ['L13.tf-title', 'tf', 'medium', 'c5'],
  ['L13.set-title-dispute', 'set', 'complex', 'c5'],
  ['L13.long-title-note', 'long', 'medium', 'c5'],
  ['L13.mcq-delivery-mode', 'mcq', 'easy', 'c6'],
  ['L13.mcq-delivery-rule', 'mcq', 'medium', 'c6'],
  ['L13.tf-delivery-rules', 'tf', 'medium', 'c6'],
  ['L13.mcq-wrong-quantity', 'mcq', 'easy', 'c7'],
  ['L13.num-wrong-quantity', 'numeric', 'medium', 'c7'],
  ['L13.num-buyer-neglect', 'numeric', 'medium', 'c7'],
  ['L13.tf-instalments-acceptance', 'tf', 'medium', 'c7'],
  ['L13.set-excess-delivery', 'set', 'complex', 'c7'],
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

describe('L13 transfer of ownership and delivery generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L13']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('uses the kinds a Paper 2 theory topic needs, at every difficulty', () => {
    for (const kind of ['mcq', 'tf', 'set', 'long', 'numeric'] as const) expect(templates.some((t) => t.kind === kind), kind).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(5);
  });

  it('all L13 templates pass the harness over 300 seeds', () => {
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
    for (const id of ['L13.long-appropriation-case', 'L13.long-risk-case']) {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const q = build<LongQuestion>(id, seed);
        const heads = q.steps.map((s) => /^(Provision|Facts applied|Conclusion|Variation conclusion|Variation):/.exec(s.text)?.[1]);
        expect(heads, id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.marks), id).toEqual([2, 2, 1, 1, 1]);
        expect(q.prompt.text, id).toMatch(/\(b\) What would your answer be if/);
        expect(q.explanation, id).toMatch(/ On the changed facts: /);
        expect(q.conventions, id).toContain('Answer under the Sale of Goods Act, 1930.');
      }
    }
  });

  it('every question states the Act and cites sections only as "Section N(x)"', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions, t.id).toContain('Answer under the Sale of Goods Act, 1930.');
        for (const s of visibleStrings(q)) {
          expect(s, t.id).not.toMatch(/\b[Ss]ec\.|\bs\.\s?\d|\bss\.\s?\d|§/);
          expect(s, t.id).not.toMatch(/Sections? \d+\s?\(\w+\)\s?\(/);
        }
      }
    }
  });

  it('no learner-facing text names a case, a source or a repealed rule', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/ v\. | vs\.? |study material|textbook|publisher|the book\b|%[A-Z]%/i);
        }
      }
    }
  });
});

describe('L13 hand-worked checks', () => {
  it('fill-in patterns read back only their own fillings, and dates move on the calendar', () => {
    const p = 'When %A% sells, %B% may act.';
    expect(fill(p, { A: 'Patil and Sons', B: 'Annapurna Foods' })).toBe('When Patil and Sons sells, Annapurna Foods may act.');
    expect(fills(p, 'When Patil and Sons sells, Annapurna Foods may act.')).toBe(true);
    expect(fills(p, 'When Patil and Sons sells, Annapurna Foods must wait.')).toBe(false);
    const pair: TfPair = { truth: '%A% may end it.', lie: '%A% must wait.', rule: 'r', slip: 's', slipWhy: 'w' };
    expect(judgeStatement([pair], 'Annapurna Foods may end it.')).toBe(true);
    expect(judgeStatement([pair], 'Annapurna Foods must wait.')).toBe(false);
    expect(dayText(addDays({ d: 26, m: 1, y: 2026 }, 5))).toBe('3 March 2026');
    expect(datesIn('On 31 January 2026 and 3 March 2026.')).toEqual([20260131, 20260303]);
  });

  it('classification banks give each scenario exactly one reading', () => {
    const slots = { S: 'Patil and Sons', B: 'Annapurna Foods', C: 'Komal Arora', G: 'silk carpet', O: 'Aditi Joshi', X: 'Bilal Ansari' };
    for (const c of PASS_CASES) expect(PASS_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    for (const c of APPROVAL_CASES) expect(APPROVAL_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    for (const c of TITLE_CASES) expect(TITLE_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    for (const c of MODE_CASES) expect(MODE_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    for (const c of RULE_CASES) expect(RULE_CASES.filter((x) => fills(x.text, fill(c.text, slots)))).toHaveLength(1);
    // The thief is the only case decided by the general rule.
    expect(TITLE_CASES.filter((c) => c.correct === 'none').map((c) => c.id)).toEqual(['thief']);
  });

  it('property in specific goods passes on notice of the work or weighing, never on payment', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L13.mcq-property-date', seed);
      const [made, done, told, paid] = datesIn(q.prompt.text);
      expect(made !== undefined && done !== undefined && told !== undefined && paid !== undefined).toBe(true);
      expect(datesIn(optionOf(q) ?? '')[0]).toBe(told);
      expect(readNoticeDate(q.prompt.text)).toBe(told);
      expect(q.errors.find((e) => e.key === true)?.value).toBe(q.options.find((o) => datesIn(o.text)[0] === done)?.id);
    }
    // Section 20: the printing machine passes on the contract.
    const s20 = PASS_CASES.find((c) => c.id === 's20');
    expect(s20?.correct).toBe('contract');
  });

  it('unascertained goods pass on appropriation with assent, or on delivery to a carrier, and not under a reserved right of disposal', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L13.mcq-appropriation', seed);
      const t = q.prompt.text;
      const ds = datesIn(t);
      const answer = optionOf(q) ?? '';
      if (/wrote back approving/.test(t)) {
        seen.add('assent');
        expect(datesIn(answer)[0]).toBe(ds[2]);
      } else if (/without reserving any right of disposal/.test(t)) {
        seen.add('carrier');
        expect(datesIn(answer)[0]).toBe(ds[1]);
      } else {
        seen.add('none');
        expect(answer).toBe(NOT_YET);
      }
      expect(readAppropriation(t)).toBeDefined();
    }
    expect(seen.size).toBe(3);
  });

  it('risk follows the property, except where a party at fault delayed delivery', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L13.mcq-risk', seed);
      const r = readRisk(q.prompt.text);
      expect(r, q.prompt.text).toBeDefined();
      if (!r) continue;
      kinds.add(r.kind);
      const answer = optionOf(q) ?? '';
      expect(answer).toBe(riskAnswer(r.kind, r.S, r.B));
      expect(answer.startsWith(BEARER[r.kind] === 'seller' ? r.S : r.B)).toBe(true);
      // No wrong option names the right party: the right conclusion is never reached for a wrong reason.
      const bearer = BEARER[r.kind] === 'seller' ? r.S : r.B;
      for (const o of q.options.filter((x) => x.id !== q.answer)) expect(o.text.startsWith(`${bearer} bears`)).toBe(false);
    }
    expect(kinds.size).toBe(5);
  });

  it('the risk case puts the loss on the buyer in (a) and on the seller in (b)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<LongQuestion>('L13.long-risk-case', seed);
      const [price] = rupeesIn(q.prompt.text);
      const B = /^On .+?, (.+?) agreed to buy from (.+?) a particular/.exec(q.prompt.text);
      expect(q.steps[2]?.text).toBe(`Conclusion: ${B?.[1]} bears the loss and must pay ${B?.[2]} the price of ${rupees(price ?? 0)}.`);
      expect(q.steps[4]?.text).toMatch(new RegExp(`^Variation conclusion: ${B?.[2]} bears the loss`));
    }
  });

  it('the appropriation case puts the loss on the seller in (a) and on the buyer at the full price in (b)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<LongQuestion>('L13.long-appropriation-case', seed);
      const m = /^On .+?, (.+?) agreed to buy ([\d,]+) .+? from (.+?) at/.exec(q.prompt.text);
      const [price] = rupeesIn(q.prompt.text);
      const total = Number((m?.[2] ?? '').replace(/,/g, '')) * (price ?? 0);
      expect(q.steps[2]?.text).toBe(`Conclusion: ${m?.[3]} bears the loss and cannot recover the price from ${m?.[1]}.`);
      expect(q.steps[4]?.text).toBe(`Variation conclusion: ${m?.[1]} bears the loss and must pay ${m?.[3]} the price of ${rupees(total)}.`);
    }
  });

  it('goods on approval pass on adoption, approval or keeping them too long, never on delivery', () => {
    for (const c of APPROVAL_CASES) {
      expect(c.errors.some((e) => e.key === true)).toBe(true);
      expect(c.errors.map((e) => e.value)).not.toContain(c.correct);
    }
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L13.mcq-approval', seed);
      expect(optionOf(q)).not.toBe('When the goods were delivered to the buyer');
    }
  });

  it('a buyer from a thief gets nothing; the set rebuilds that from the names', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<McqQuestion>('L13.mcq-title-exception', seed);
      if (/stole a laptop/.test(q.prompt.text)) expect(optionOf(q)).toBe(TITLE.none);
      else expect(optionOf(q)).not.toBe(TITLE.none);
      const s = build<SetQuestion>('L13.set-title-dispute', seed);
      const c = s.items[2];
      if (c?.kind !== 'mcq') throw new Error('kind');
      expect(optionOf(c)).toMatch(/ gets no title, and .+ can recover the car from /);
    }
  });

  it('wrong quantities are paid for at the contract rate, whatever the market price', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<NumericQuestion>('L13.num-wrong-quantity', seed);
      const t = q.prompt.text;
      const sold = Number(/agreed to sell ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
      const delivered = Number(/ delivered ([\d,]+) /.exec(t)?.[1]?.replace(/,/g, ''));
      const [price] = rupeesIn(t);
      const kept = /keep the contract quantity/.test(t) ? sold : delivered;
      expect(q.answer).toBe(kept * (price ?? 0));
    }
    // A hand-worked case: 400 bags bought at ₹ 420, 460 delivered, all kept: 460 × 420.
    expect(460 * 420).toBe(193200);
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<McqQuestion>('L13.mcq-wrong-quantity', seed);
      const kind = readQtyKind(q.prompt.text);
      expect(optionOf(q)).toBe(kind === undefined ? undefined : QTY[kind]);
    }
  });

  it('a buyer who neglects to take delivery pays the custody charge for the weeks of default and the loss', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('L13.num-buyer-neglect', seed);
      const weeks = Number(/only (\d+) weeks/.exec(q.prompt.text)?.[1]);
      const [charge, loss] = rupeesIn(q.prompt.text);
      expect(q.answer).toBe(weeks * (charge ?? 0) + (loss ?? 0));
      expect(q.errors.find((e) => e.key === true)?.value).toBe(weeks * (charge ?? 0));
    }
  });

  it('the excess delivery set charges the whole quantity sent at the contract rate', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<SetQuestion>('L13.set-excess-delivery', seed);
      const sent = Number(/ handed ([\d,]+) /.exec(q.prompt.text)?.[1]?.replace(/,/g, ''));
      const [price] = rupeesIn(q.prompt.text);
      const b = q.items[1];
      if (b?.kind !== 'numeric') throw new Error('kind');
      expect(b.answer).toBe(sent * (price ?? 0));
      const a = q.items[0];
      if (a?.kind !== 'mcq') throw new Error('kind');
      expect(optionOf(a)).toBe(QTY.excess);
    }
  });
});
