import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L18';
import { addDays, addMonths, readDate } from '@/generators/L/L18.formation';
import { MEETS, NAMED_HEAD, NO_RESIDENT, TOO_FEW, namedVerdict } from '@/generators/L/L18.partners';
import { ACT, CONTRIBUTION_LAKH, DESIGNATED_RULE, RESIDENT_DAYS, SMALL_LIMITS, TURNOVER_LAKH, readBack } from '@/generators/L/L18.shared';
import { NOT_BOTH, NOT_CONTRIBUTION, NOT_TURNOVER, SMALL, smallOf } from '@/generators/L/L18.small';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L18.mcq-feature', 'mcq', 'easy', 'c1'],
  ['L18.tf-features', 'tf', 'easy', 'c1'],
  ['L18.mcq-liability', 'mcq', 'medium', 'c1'],
  ['L18.mcq-partner-eligible', 'mcq', 'easy', 'c2'],
  ['L18.mcq-designated', 'mcq', 'medium', 'c2'],
  ['L18.tf-designated', 'tf', 'medium', 'c2'],
  ['L18.long-designated', 'long', 'complex', 'c2'],
  ['L18.mcq-incorporation-order', 'mcq', 'medium', 'c3'],
  ['L18.tf-incorporation', 'tf', 'easy', 'c3'],
  ['L18.mcq-name-rule', 'mcq', 'easy', 'c4'],
  ['L18.tf-name', 'tf', 'medium', 'c4'],
  ['L18.set-name-case', 'set', 'complex', 'c4'],
  ['L18.mcq-small-llp', 'mcq', 'medium', 'c5'],
  ['L18.tf-small', 'tf', 'medium', 'c5'],
  ['L18.set-small-case', 'set', 'complex', 'c5'],
  ['L18.long-small', 'long', 'complex', 'c5'],
  ['L18.mcq-compare-match', 'mcq', 'medium', 'c6'],
  ['L18.mcq-compare-fact', 'mcq', 'medium', 'c6'],
  ['L18.mcq-scheme', 'mcq', 'easy', 'c7'],
  ['L18.tf-scheme', 'tf', 'easy', 'c7'],
  ['L18.tf-compare', 'tf', 'easy', 'c6'],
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

const optionOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

describe('L18 Limited Liability Partnership Act, 2008 generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L18']);
    }
  });

  it('all L18 templates pass the harness over 300 seeds', () => {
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

  it('every question names the governing Act first in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 9, 17]) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions[0], t.id).toBe(ACT);
        if (q.kind === 'set') for (const item of q.items) expect(item.conventions[0], item.id).toBe(ACT);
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(10);
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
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

  it('mcq templates show four distinct options and mark the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19, 27]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('no yes/no option reaches the right conclusion for a wrong reason', () => {
    for (const id of ['L18.mcq-partner-eligible', 'L18.mcq-name-rule']) {
      for (let seed = 1; seed <= 80; seed++) {
        const q = build<McqQuestion>(id, seed);
        const verdict = (s: string) => s.split(',')[0];
        const right = verdict(optionOf(q) ?? '');
        for (const o of q.options) if (o.id !== q.answer) expect(verdict(o.text), o.text).not.toBe(right);
      }
    }
  });

  it('set answers can be marked correct with their own answers', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [5, 6, 7]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        expect(q.items).toHaveLength(5);
        expect(q.items.reduce((s, x) => s + x.marks, 0)).toBe(7);
        for (const item of q.items) {
          const r = item.kind === 'mcq' ? mark(item, { kind: 'mcq', option: item.answer }) : item.kind === 'tf' ? mark(item, { kind: 'tf', value: item.answer }) : null;
          expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
        }
      }
    }
  });

  it('long answers follow provision, facts, conclusion, variation, variation conclusion for 2/2/1/1/1 of 7 marks', () => {
    for (const t of templates.filter((x) => x.kind === 'long')) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question as LongQuestion;
        expect(q.marks, t.id).toBe(7);
        expect(q.steps.map((s) => s.marks), t.id).toEqual([2, 2, 1, 1, 1]);
        expect(q.working.map((w) => w.title), t.id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.map((s) => s.text.split(':')[0]), t.id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.prompt.text, t.id).toMatch(/\(b\) What would be your answer if /);
        expect(q.explanation, t.id).toMatch(/^On the facts given: .+ On the changed facts: /);
      }
    }
  });

  it('cites sections only as "Section N" and names no source or case', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|the book|\bv\.\s|\bvs\.?\s|\bs\.\s?\d|\bsec\.\s?\d|\bu\/s\b|AIR \d|SCC/i);
        }
      }
    }
  });

  it('dated figures are printed with their dates wherever an answer depends on them', () => {
    expect(SMALL_LIMITS).toContain(`₹ ${CONTRIBUTION_LAKH} lakh`);
    expect(SMALL_LIMITS).toContain(`₹ ${TURNOVER_LAKH} lakh`);
    expect(SMALL_LIMITS).toContain('1 April 2022');
    expect(DESIGNATED_RULE).toContain(`${RESIDENT_DAYS} days`);
    expect(DESIGNATED_RULE).toContain('1 April 2022');
    for (const id of ['L18.mcq-small-llp', 'L18.tf-small', 'L18.set-small-case', 'L18.long-small']) expect(build(id, 1).conventions, id).toContain(SMALL_LIMITS);
    for (const id of ['L18.mcq-designated', 'L18.tf-designated', 'L18.long-designated']) expect(build(id, 1).conventions, id).toContain(DESIGNATED_RULE);
  });
});

describe('L18 hand-computed checks', () => {
  it('tests the named designated partners by hand', () => {
    expect(NAMED_HEAD).toHaveLength(3);
    const person = 'Individual partner';
    const nominee = 'Individual nominee of a partner that is a body corporate';
    const corporate = 'Body corporate partner';
    expect(namedVerdict([['A', person, '120'], ['B', person, '10']])).toBe(MEETS);
    expect(namedVerdict([['A', person, '119'], ['B', person, '10']])).toBe(NO_RESIDENT);
    expect(namedVerdict([['A', person, '300'], ['B', nominee, '0']])).toBe(MEETS);
    expect(namedVerdict([['A', person, '300'], ['B Limited', corporate, '—']])).toBe(TOO_FEW);
  });

  it('tests a small LLP by hand: boundaries and each failure', () => {
    expect(smallOf(['X', '₹ 25 lakh', '₹ 40 lakh'])).toBe(SMALL);
    expect(smallOf(['X', '₹ 25.5 lakh', '₹ 40 lakh'])).toBe(NOT_CONTRIBUTION);
    expect(smallOf(['X', '₹ 25 lakh', '₹ 41 lakh'])).toBe(NOT_TURNOVER);
    expect(smallOf(['X', '₹ 30 lakh', '₹ 60 lakh'])).toBe(NOT_BOTH);
    // Between the limit and the ceiling is still outside the definition.
    expect(smallOf(['X', '₹ 400 lakh', '₹ 3000 lakh'])).toBe(NOT_BOTH);
  });

  it('counts the name case dates by hand', () => {
    expect(addMonths('2025-11-28', 3)).toBe('2026-02-28');
    expect(addMonths('2024-01-15', 36)).toBe('2027-01-15');
    expect(addDays('2026-02-20', 15)).toBe('2026-03-07');
    expect(readDate('7 March 2026')).toBe('2026-03-07');
    for (let seed = 1; seed <= 100; seed++) {
      const q = build<SetQuestion>('L18.set-name-case', seed);
      const inc = readDate(/incorporated on (\d+ \w+ \d{4})/.exec(q.prompt.text)?.[1]);
      const dir = readDate(/On (\d+ \w+ \d{4}) the Central/.exec(q.prompt.text)?.[1]);
      expect(dir > inc).toBe(true);
      const deadline = q.items[1] as McqQuestion;
      expect(readDate(optionOf(deadline))).toBe(addMonths(dir, 3));
    }
  });

  it('the incorporation order runs from the name to the agreement', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L18.mcq-incorporation-order', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const labelOf = (s: string) => rows.find((r) => r[1]?.startsWith(s))?.[0];
      expect(optionOf(q)).toBe([labelOf('Have the proposed'), labelOf('Subscribe'), labelOf('Receive'), labelOf('File the LLP')].join(', '));
    }
  });

  it('the matching question gives each printed feature its form', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L18.mcq-compare-match', seed);
      const pairs = (optionOf(q) ?? '').split(', ');
      expect(pairs).toHaveLength(4);
      (q.prompt.tables?.[0]?.rows ?? []).forEach((r, i) => {
        const letter = pairs[i]?.split('-')[1];
        if (/designated|Named|contribution|but not of the other/.test(r[1] ?? '') || /Named partners/.test(r[1] ?? '')) expect(letter, r[1]).toBe('A');
        if (/Board|memorandum/.test(r[1] ?? '')) expect(letter, r[1]).toBe('C');
        if (/without any registration|without limit|of the other partners and/.test(r[1] ?? '')) expect(letter, r[1]).toBe('B');
      });
    }
  });

  it('reads a filled bank statement back to its tokens', () => {
    expect(readBack('{llp} LLP owes {llp} LLP', 'Ganga Logistics LLP owes Ganga Logistics LLP')).toEqual({ llp: 'Ganga Logistics' });
    expect(readBack('{llp} LLP owes {llp} LLP', 'Ganga Logistics LLP owes Thar Renewables LLP')).toBeNull();
  });

  it('long answers conclude as the printed figures require', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<LongQuestion>('L18.long-small', seed);
      const m = /contribution of ₹ ([\d.]+) lakh\. Its turnover, .+ is ₹ ([\d.]+) lakh\./.exec(q.prompt.text);
      const small = Number(m?.[1]) <= CONTRIBUTION_LAKH && Number(m?.[2]) <= TURNOVER_LAKH;
      expect(q.steps[2]?.text.endsWith(small ? 'is a small LLP.' : 'is not a small LLP.'), q.prompt.text).toBe(true);
    }
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<LongQuestion>('L18.long-designated', seed);
      const m = /stayed in India for (\d+) days and .+? for (\d+) days\./.exec(q.prompt.text);
      const yes = Math.max(Number(m?.[1]), Number(m?.[2])) >= RESIDENT_DAYS;
      expect(q.steps[2]?.text, q.prompt.text).toContain(yes ? 'meet the requirement' : 'do not meet the requirement');
    }
  });

  it('a set on small LLPs always has one small LLP for its fourth part', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const q = build<SetQuestion>('L18.set-small-case', seed);
      expect((q.prompt.tables?.[0]?.rows ?? []).filter((r) => smallOf(r) === SMALL)).toHaveLength(1);
    }
  });
});
