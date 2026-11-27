import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L19';
import { PRIVATE_NOT_SMALL, PRIVATE_SMALL, PUBLIC_NOT_SMALL, classOf } from '@/generators/L/L19.classes';
import { relationOf, subsidiariesOf, type Holdings } from '@/generators/L/L19.groups';
import { ACT, readBack, SMALL_CAPITAL_CRORE, SMALL_TURNOVER_CRORE } from '@/generators/L/L19.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L19.mcq-feature', 'mcq', 'easy', 'c1'],
  ['L19.tf-features', 'tf', 'easy', 'c1'],
  ['L19.mcq-lifting-veil', 'mcq', 'medium', 'c2'],
  ['L19.tf-veil', 'tf', 'medium', 'c2'],
  ['L19.mcq-classify-company', 'mcq', 'medium', 'c3'],
  ['L19.tf-opc', 'tf', 'easy', 'c3'],
  ['L19.set-classify-case', 'set', 'complex', 'c3'],
  ['L19.long-small-company', 'long', 'complex', 'c3'],
  ['L19.mcq-other-classes', 'mcq', 'easy', 'c5'],
  ['L19.tf-other-classes', 'tf', 'medium', 'c5'],
  ['L19.tf-government-company', 'tf', 'medium', 'c5'],
  ['L19.mcq-subsidiary', 'mcq', 'medium', 'c4'],
  ['L19.tf-holding', 'tf', 'medium', 'c4'],
  ['L19.set-subsidiary-chain', 'set', 'complex', 'c4'],
  ['L19.long-subsidiary', 'long', 'complex', 'c4'],
  ['L19.mcq-capital-category', 'mcq', 'easy', 'c6'],
  ['L19.mcq-paid-up-capital', 'mcq', 'medium', 'c6'],
  ['L19.tf-share-capital', 'tf', 'easy', 'c6'],
  ['L19.mcq-moa-clause', 'mcq', 'easy', 'c7'],
  ['L19.mcq-alteration', 'mcq', 'medium', 'c7'],
  ['L19.mcq-ultra-vires', 'mcq', 'medium', 'c7'],
  ['L19.tf-moa', 'tf', 'medium', 'c7'],
  ['L19.long-ultra-vires', 'long', 'complex', 'c7'],
  ['L19.mcq-indoor-management', 'mcq', 'medium', 'c8'],
  ['L19.tf-aoa', 'tf', 'medium', 'c8'],
  ['L19.long-indoor-management', 'long', 'complex', 'c8'],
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

describe('L19 Companies Act, 2013 generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L19']);
    }
  });

  it('all L19 templates pass the harness over 300 seeds', () => {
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
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L19.mcq-indoor-management', seed);
      const verdict = (s: string) => s.split(',')[0];
      const right = verdict(optionOf(q) ?? '');
      for (const o of q.options) if (o.id !== q.answer) expect(verdict(o.text), o.text).not.toBe(right);
    }
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L19.mcq-classify-company', seed);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
    }
  });

  it('set answers can be marked correct with their own answers', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [5, 6, 7]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        expect(q.items).toHaveLength(5);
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
});

describe('L19 hand-computed checks', () => {
  const row = (articles: 'private' | 'public', capital: number, turnover: number, other: string) => [
    'X',
    articles === 'private' ? 'Restrict share transfers, limit members to 200, bar public invitations' : 'None of the private company restrictions',
    '10',
    `₹ ${capital} crore`,
    `₹ ${turnover} crore`,
    other,
  ];
  const NONE = 'Neither a holding nor a subsidiary company; not a Section 8 company; not governed by a special Act';

  it('classifies by hand: boundaries, exclusions and the public parent', () => {
    expect(classOf(row('private', SMALL_CAPITAL_CRORE, SMALL_TURNOVER_CRORE, NONE))).toBe(PRIVATE_SMALL);
    expect(classOf(row('private', SMALL_CAPITAL_CRORE + 0.5, SMALL_TURNOVER_CRORE, NONE))).toBe(PRIVATE_NOT_SMALL);
    expect(classOf(row('private', 4, SMALL_TURNOVER_CRORE + 1, NONE))).toBe(PRIVATE_NOT_SMALL);
    expect(classOf(row('private', 4, 40, 'Holds 60% of the total voting power of Y Private Limited'))).toBe(PRIVATE_NOT_SMALL);
    expect(classOf(row('private', 4, 40, 'Holds 50% of the total voting power of Y Private Limited'))).toBe(PRIVATE_SMALL);
    expect(classOf(row('private', 4, 40, 'Y Limited, a public company, holds 51% of its total voting power'))).toBe(PUBLIC_NOT_SMALL);
    expect(classOf(row('private', 4, 40, 'Registered under Section 8 with a licence; neither a holding nor a subsidiary company'))).toBe(PRIVATE_NOT_SMALL);
    expect(classOf(row('public', 1, 5, NONE))).toBe(PUBLIC_NOT_SMALL);
  });

  it('works out subsidiaries through a chain by hand', () => {
    const h: Holdings = new Map([
      ['H>A', 60],
      ['A>B', 40],
      ['H>B', 15],
      ['B>C', 55],
    ]);
    // A is H's subsidiary; H with A controls 55% of B; B controls C, so C is H's too.
    expect([...subsidiariesOf('H', h, ['H', 'A', 'B', 'C'])].sort()).toEqual(['A', 'B', 'C']);
    expect(relationOf('H', 'C', 'B', h)).toBe('sub');
    expect(relationOf('A', 'C', 'B', h)).toBe('parent-only');
    const half: Holdings = new Map([
      ['H>A', 60],
      ['H>G', 30],
      ['A>G', 20],
    ]);
    expect(relationOf('H', 'G', 'A', half)).toBe('assoc');
  });

  it('reads a filled bank statement back to its tokens', () => {
    expect(readBack('{co} Limited holds {co} shares', 'Ganga Foods Limited holds Ganga Foods shares')).toEqual({ co: 'Ganga Foods' });
    expect(readBack('{co} Limited holds {co} shares', 'Ganga Foods Limited holds Thar Solar shares')).toBeNull();
  });

  it('government company: 51% counts, 50% does not', () => {
    const t = byId('L19.tf-government-company');
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<TfQuestion>('L19.tf-government-company', seed);
      const total = [...(q.prompt.text.split(' of the paid-up')[0] ?? '').matchAll(/(\d+)%/g)].reduce((s, m) => s + Number(m[1]), 0);
      expect(q.answer, q.prompt.text).toBe(total >= 51);
      expect(t.verify(q)).toBe(true);
    }
  });

  it('paid-up capital is called-up less calls in arrear, without premium', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const q = build<McqQuestion>('L19.mcq-paid-up-capital', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const n = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
      const subscribed = n(/^([\d,]+) shares/.exec(rows[0]?.[1] ?? '')?.[1]);
      const called = n(rows[2]?.[1]);
      const m = /Holders of ([\d,]+) shares have not paid the last call of (₹ [\d,]+)/.exec(rows[3]?.[1] ?? '');
      const expected = subscribed * called - n(m?.[1]) * n(m?.[2]);
      expect(n(optionOf(q))).toBe(expected);
    }
  });

  it('small company long answer: both limits and the variation', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<LongQuestion>('L19.long-small-company', seed);
      const m = /share capital of ₹ ([\d.]+) crore and a turnover of ₹ ([\d.]+) crore/.exec(q.prompt.text);
      const small = Number(m?.[1]) <= SMALL_CAPITAL_CRORE && Number(m?.[2]) <= SMALL_TURNOVER_CRORE;
      expect(q.steps[2]?.text.endsWith(small ? 'is a small company.' : 'is not a small company.'), q.prompt.text).toBe(true);
      if (/60% of the total voting power|public company/.test(q.prompt.text.split('(b)')[1] ?? '')) {
        expect(q.steps[4]?.text).toMatch(/would not be a small company\.$/);
      }
    }
  });
});
