import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A23';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A23.num-crr-profits', 'numeric', 'easy', 'c4'],
  ['A23.num-crr-fresh-par', 'numeric', 'easy', 'c5'],
  ['A23.num-crr-fresh-premium', 'numeric', 'medium', 'c5'],
  ['A23.num-amount-payable', 'numeric', 'easy', 'c6'],
  ['A23.num-min-proceeds', 'numeric', 'medium', 'c7'],
  ['A23.num-min-shares', 'numeric', 'medium', 'c7'],
  ['A23.num-min-shares-funds', 'numeric', 'complex', 'c7'],
  ['A23.num-min-shares-both', 'numeric', 'complex', 'c7'],
  ['A23.num-partly-called-crr', 'numeric', 'complex', 'c8'],
  ['A23.num-forfeited-crr', 'numeric', 'complex', 'c8'],
  ['A23.num-cash-untraced', 'numeric', 'medium', 'c9'],
  ['A23.entry-fresh-issue', 'entry', 'easy', 'c3'],
  ['A23.entry-redeem-premium', 'entry', 'easy', 'c6'],
  ['A23.entry-crr-transfer', 'entry', 'medium', 'c4'],
  ['A23.entry-sale-investments', 'entry', 'medium', 'c7'],
  ['A23.entry-final-call', 'entry', 'medium', 'c8'],
  ['A23.entry-forfeit-preference', 'entry', 'complex', 'c8'],
  ['A23.set-redemption-fresh-issue', 'set', 'complex', 'c5'],
  ['A23.format-reserves-note', 'format', 'medium', 'c9'],
  ['A23.format-bs-extract', 'format', 'complex', 'c9'],
  ['A23.format-holders-account', 'format', 'medium', 'c9'],
  ['A23.tf-purpose', 'tf', 'easy', 'c1'],
  ['A23.tf-section-55', 'tf', 'easy', 'c2'],
  ['A23.tf-fresh-issue', 'tf', 'medium', 'c3'],
  ['A23.tf-crr', 'tf', 'medium', 'c4'],
  ['A23.tf-partly-paid', 'tf', 'medium', 'c8'],
  ['A23.mcq-crr-source', 'mcq', 'easy', 'c4'],
  ['A23.mcq-permitted-source', 'mcq', 'easy', 'c3'],
  ['A23.mcq-crr-figure', 'mcq', 'medium', 'c5'],
  ['A23.mcq-premium-use', 'mcq', 'medium', 'c6'],
  ['A23.long-purpose', 'long', 'easy', 'c1'],
  ['A23.long-section-55', 'long', 'medium', 'c2'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d.]/g, ''));
}

function detail(q: Question, label: string): number {
  return amount(q.prompt.tables?.[0]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1]);
}

function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'entry': {
      const dr = q.answer.findIndex((l) => l.side === 'dr');
      const cr = q.answer.findIndex((l) => l.side === 'cr');
      return { ...q, answer: q.answer.map((l, i) => (i === dr || i === cr ? { ...l, amount: l.amount + 1000 } : l)) };
    }
    case 'format': {
      const at = q.answer.findIndex((r) => !r.given && !r.subtotal);
      return { ...q, answer: q.answer.map((r, i) => (i === at ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1000)) } : r)) };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A23 redemption generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic, and nothing else', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(PLAN.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLAN) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A23']);
    }
    expect(templates.length).toBeGreaterThanOrEqual(30);
  });

  it('all A23 templates pass the harness over 300 seeds', () => {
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

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const seed of [3, 7, 11]) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(q.errors.length, t.id).toBeGreaterThanOrEqual(3);
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
      }
    }
  });

  it('every entry template marks its own answer right and its key mistake wrong with feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      const q = buildQuestion(t, 5).question as EntryQuestion;
      expect(mark(q, { kind: 'entry', lines: q.answer }).correct, t.id).toBe(true);
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'entry', lines: key?.value ?? [] });
      expect(r.correct, t.id).toBe(false);
      expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
    }
  });

  it('true/false templates are true on 35% to 65% of 300 seeds and always give a reason', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options with the key mistake among them', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [1, 9, 17, 25]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.some((e) => e.key === true), t.id).toBe(true);
      }
    }
  });

  it('states the Section 133 basis wherever a premium on redemption could change the answer', () => {
    for (const id of ['A23.num-amount-payable', 'A23.num-min-proceeds', 'A23.entry-redeem-premium', 'A23.set-redemption-fresh-issue', 'A23.format-bs-extract']) {
      expect(build(id, 4).conventions.join(' '), id).toMatch(/Section 133/);
    }
  });

  it('the mixed partly paid case states its treatment', () => {
    expect(build('A23.format-bs-extract', 2).conventions.join(' ')).toMatch(/only the fully paid shares are redeemed/);
    expect(build('A23.tf-partly-paid', 2).conventions.join(' ')).toMatch(/only the fully paid shares are redeemed/);
  });

  it('hand-checked: minimum proceeds set the premium aside and keep the board’s balance', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A23.num-min-proceeds', seed);
      const nominal = detail(q, 'Preference shares redeemed') * detail(q, 'Face value per preference');
      const premium = (nominal * detail(q, 'Premium on redemption')) / 100;
      const usable = detail(q, 'General Reserve') - detail(q, 'General Reserve to be kept') + detail(q, 'Profit and Loss');
      expect(q.answer).toBe(nominal - (usable - premium));
    }
  });

  it('hand-checked: minimum shares round up at face value and to the multiple', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const q = build<NumericQuestion>('A23.num-min-shares', seed);
      const need = detail(q, 'Nominal value') - detail(q, 'Divisible profits');
      const m = q.prompt.tables?.[0]?.rows.some((r) => r[0] === 'Issue in multiples of') === true ? detail(q, 'Issue in multiples') : 1;
      const face = detail(q, 'Face value per equity');
      expect(q.answer % m).toBe(0);
      expect(q.answer * face).toBeGreaterThanOrEqual(need);
      expect((q.answer - m) * face).toBeLessThan(need);
    }
  });

  it('hand-checked: the issue meeting both tests passes both, and one fewer share fails', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const q = build<NumericQuestion>('A23.num-min-shares-both', seed);
      const nominal = detail(q, 'Preference shares redeemed') * detail(q, 'Face value per preference');
      const pay = nominal + (nominal * detail(q, 'Premium on redemption')) / 100;
      const face = detail(q, 'Face value per equity');
      const price = face + detail(q, 'Securities premium per');
      const ok = (n: number) => n * face >= nominal - detail(q, 'Divisible profits') && n * price >= pay - detail(q, 'Cash available');
      expect(ok(q.answer)).toBe(true);
      expect(ok(q.answer - 1)).toBe(false);
    }
  });

  it('a fixed case: partly called shares count only the capital received by redemption', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<NumericQuestion>('A23.num-partly-called-crr', seed);
      const nominal = detail(q, 'Preference shares redeemed') * 100;
      expect(q.answer).toBe(nominal - detail(q, 'Equity shares allotted') * (detail(q, 'Received on application') + detail(q, 'Received on allotment towards')));
    }
  });

  it('forfeited shares leave the redemption and their balance never reduces the transfer', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<NumericQuestion>('A23.num-forfeited-crr', seed);
      const left = detail(q, 'Preference shares before') - detail(q, 'Preference shares forfeited');
      expect(q.answer).toBe(left * 100 - detail(q, 'Equity shares issued') * detail(q, 'Face value per equity'));
    }
  });

  it('per-share amounts with paise print exactly', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = build<NumericQuestion>('A23.num-cash-untraced', seed);
      if (detail(q, 'Face value per preference') === 10 && detail(q, 'Premium on redemption') === 5) {
        expect(q.working.map((w) => w.text).join(' ')).toContain('₹ 10.50');
        return;
      }
    }
    throw new Error('no seed with a paise figure');
  });

  it('the set carries 10 marks over five journal parts', () => {
    const q = build<SetQuestion>('A23.set-redemption-fresh-issue', 6);
    expect(q.marks).toBe(10);
    expect(q.items.map((i) => i.kind)).toEqual(['entry', 'entry', 'entry', 'entry', 'entry']);
    expect(q.items.reduce((s, i) => s + i.marks, 0)).toBe(10);
  });

  it('the balance sheet extract leaves the partly paid shares in and balances the bank', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<FormatQuestion>('A23.format-bs-extract', seed);
      const cell = (label: string) => q.answer.find((r) => r.label === label)?.cells[0];
      expect(cell('Preference share capital (partly paid)')).toBe(detail(q, 'Partly paid preference shares') * detail(q, 'Called up and paid per partly'));
      const nominal = detail(q, 'Preference shares redeemed') * detail(q, 'Face value per preference');
      expect(cell('Capital Redemption Reserve')).toBe(nominal - detail(q, 'Equity shares issued') * detail(q, 'Face value per equity'));
    }
  });
});
