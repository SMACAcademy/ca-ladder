import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { templates } from '@/generators/A/A12';
import { buildCase, caseFromTables, adjustmentsTable, profitByNominals, statementsOf, tbTable } from '@/generators/A/A12.case';
import { costFigures, stages } from '@/generators/A/A12.numeric';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A12.raw-materials-consumed', 'numeric', 'easy', 'c2'],
  ['A12.raw-materials-from-creditors', 'numeric', 'medium', 'c2'],
  ['A12.prime-cost', 'numeric', 'easy', 'c3'],
  ['A12.unit-rate-prime-cost', 'numeric', 'medium', 'c3'],
  ['A12.factory-cost', 'numeric', 'medium', 'c4'],
  ['A12.apportioned-factory-charge', 'numeric', 'medium', 'c4'],
  ['A12.cost-of-production', 'numeric', 'medium', 'c5'],
  ['A12.cost-per-unit', 'numeric', 'medium', 'c7'],
  ['A12.closing-finished-stock', 'numeric', 'medium', 'c7'],
  ['A12.gross-profit-from-cost-of-production', 'numeric', 'medium', 'c7'],
  ['A12.profit-on-manufacture', 'numeric', 'medium', 'c8'],
  ['A12.gross-profit-at-market-transfer', 'numeric', 'complex', 'c8'],
  ['A12.corrected-cost-of-production', 'numeric', 'complex', 'c9'],
  ['A12.net-profit-of-manufacturer', 'numeric', 'complex', 'c9'],
  ['A12.format-manufacturing', 'format', 'medium', 'c5'],
  ['A12.format-manufacturing-adjusted', 'format', 'complex', 'c9'],
  ['A12.format-trading', 'format', 'medium', 'c7'],
  ['A12.set-final-accounts', 'set', 'complex', 'c9'],
  ['A12.tf-manufacturing-account-purpose', 'tf', 'easy', 'c1'],
  ['A12.tf-direct-or-overhead', 'tf', 'easy', 'c4'],
  ['A12.tf-work-in-progress', 'tf', 'medium', 'c5'],
  ['A12.tf-by-products', 'tf', 'medium', 'c6'],
  ['A12.mcq-raw-materials-consumed', 'mcq', 'medium', 'c2'],
  ['A12.mcq-direct-or-overhead', 'mcq', 'easy', 'c3'],
  ['A12.mcq-where-it-goes', 'mcq', 'easy', 'c4'],
  ['A12.mcq-by-product-value', 'mcq', 'medium', 'c6'],
  ['A12.mcq-work-in-progress-error', 'mcq', 'medium', 'c5'],
  ['A12.mcq-quantity-columns', 'mcq', 'medium', 'c7'],
  ['A12.entry-close-sale-of-scrap', 'entry', 'easy', 'c6'],
  ['A12.entry-transfer-of-output', 'entry', 'medium', 'c8'],
  ['A12.long-purpose-of-manufacturing-account', 'long', 'easy', 'c1'],
  ['A12.long-direct-vs-indirect-expenses', 'long', 'medium', 'c4'],
  ['A12.long-by-products', 'long', 'medium', 'c6'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const amount = (cell: string | undefined) => Number((cell ?? '').replace(/[^\d.]/g, ''));
const value = (q: { prompt: { tables?: { rows: string[][] }[] } }, label: string) => amount(q.prompt.tables?.[0]?.rows.find((r) => r[0] === label)?.[1]);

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
      const side = q.answer.findIndex((r) => !r.given && !r.subtotal && r.cells[0] !== null);
      const other = q.answer.findIndex((r, i) => i !== side && !r.subtotal && r.cells[0] !== null);
      return {
        ...q,
        answer: q.answer.map((r, i) => (i === side ? { ...r, cells: [(r.cells[0] ?? 0) + 1000, null] } : i === other ? { ...r, cells: [(r.cells[0] ?? 0) - 1000, null] } : r)),
      };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A12 manufacturing accounts generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A12']);
    }
  });

  it('all A12 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 30_000);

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
      for (let seed = 1; seed <= 40; seed++) prompts.add(JSON.stringify(buildQuestion(t, seed).question.prompt));
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      const q = buildQuestion(t, 7).question as NumericQuestion;
      const key = q.errors.find((e) => e.key === true);
      expect(key, t.id).toBeDefined();
      expect(q.errors.length, t.id).toBeGreaterThanOrEqual(3);
      const r = mark(q, { kind: 'numeric', text: String(key?.value) });
      expect(r.correct, t.id).toBe(false);
      expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
      expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
    }
  });

  it('numeric slips are exact: every error value was whole before tidying (no value rounded)', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const values = q.errors.map((e) => e.value);
        expect(new Set(values).size, t.id).toBe(values.length);
        expect(values.every((v) => Number.isInteger(v) && v !== q.answer), t.id).toBe(true);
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

  it('mcq templates show four distinct options, one of them the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer).sort());
        expect(q.errors.some((e) => e.key === true), t.id).toBe(true);
      }
    }
  });

  it('every account in an entry slip is offered', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as EntryQuestion;
        for (const e of q.errors) for (const l of e.value) expect(q.accounts, `${t.id}: ${l.account}`).toContain(l.account);
      }
    }
  });

  it('every label named by a format slip is scored and offered', () => {
    const check = (q: FormatQuestion, id: string) => {
      for (const e of q.errors) {
        expect(q.labels, `${id}: ${e.value}`).toContain(e.value);
        expect(q.answer.find((r) => r.label === e.value)?.given, `${id}: ${e.value}`).not.toBe(true);
      }
    };
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'format') check(q, t.id);
        if (q.kind === 'set') for (const x of q.items) if (x.kind === 'format') check(x, t.id);
      }
    }
  });

  it('cost figures follow the hand route on printed rows', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A12.cost-of-production', seed);
      const v = (l: string) => value(q, l);
      const credit = v('By-product at net realisable value') + v('Sale of scrap');
      const raw = v('Opening stock of raw materials') + v('Purchases of raw materials') - v('Returns of raw materials to suppliers') - v('Closing stock of raw materials');
      const direct = v('Carriage on purchases') + v('Direct wages') + v('Royalty based on units produced');
      const over = v('Wages for factory maintenance') + v('Stores and lubricants for repairs') + v('Factory rent') + v('Insurance of factory shed') + v('Repairs to plant') + v('Depreciation of plant');
      expect(q.answer).toBe(raw + direct + over + v('Opening work-in-progress') - v('Closing work-in-progress') - credit);
    }
  });

  it('stages add up by hand for one set of figures', () => {
    const f = costFigures(makeRng('a12'));
    const s = stages(f);
    expect(s.production).toBe(s.raw + s.direct + f.wages + s.overheads + f.wipOpen - f.wipClose - f.credit);
  });

  it('closing finished stock takes this year’s cost per unit', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A12.closing-finished-stock', seed);
      const cost = value(q, 'Cost of production of the year') / value(q, 'Units produced in the year');
      expect(q.answer).toBe(cost * value(q, 'Closing stock of finished goods (units)'));
    }
  });

  it('profit on manufacture and the Trading Account together give the profit at cost', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A12.gross-profit-at-market-transfer', seed);
      const atCost = value(q, 'Sales') + value(q, 'Closing stock of finished goods at cost') - value(q, 'Opening stock of finished goods at cost') - value(q, 'Cost of production');
      const profit = value(q, 'Units produced') * value(q, 'Market price per unit') - value(q, 'Cost of production');
      expect(q.answer + profit).toBe(atCost);
    }
  });

  it('a case balances, and its printed tables rebuild the same statements', () => {
    let built = 0;
    for (let i = 0; i < 300; i++) {
      const c = buildCase(makeRng(`case${i}`));
      if (c === null) continue;
      built++;
      const s = statementsOf(c);
      const tb = tbTable(c);
      const total = tb.rows[tb.rows.length - 1];
      expect(total?.[1]).toBe(total?.[2]);
      expect(profitByNominals(c)).toBe(s.np);
      const left = s.bs.filter((r) => !r.subtotal).reduce((a, r) => a + (r.cells[0] ?? 0), 0);
      const right = s.bs.filter((r) => !r.subtotal).reduce((a, r) => a + (r.cells[1] ?? 0), 0);
      expect(left).toBe(right);
      const back = caseFromTables([tb, adjustmentsTable(c)]);
      expect(back).not.toBeNull();
      if (back) expect(statementsOf(back).bs).toEqual(s.bs);
    }
    expect(built).toBeGreaterThan(200);
  });

  it('the set has four parts worth 16 marks in the order of preparation', () => {
    const q = build<SetQuestion>('A12.set-final-accounts', 3);
    expect(q.items.map((x) => x.marks)).toEqual([5, 3, 4, 4]);
    expect(q.items.map((x) => (x.kind === 'format' ? x.title.split(' of ')[0] : ''))).toEqual(['Manufacturing Account', 'Trading Account', 'Profit and Loss Account', 'Balance Sheet']);
  });
});
