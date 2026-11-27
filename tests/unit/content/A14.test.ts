import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { templates } from '@/generators/A/A14';
import { caseForTest } from '@/generators/A/A14.conversion';
import { parsePct3, pct3 } from '@/generators/A/A14.ratio';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A14.capital-from-affairs', 'numeric', 'easy', 'c2'],
  ['A14.mcq-capital-from-affairs', 'mcq', 'medium', 'c2'],
  ['A14.format-statement-of-affairs', 'format', 'medium', 'c2'],
  ['A14.profit-by-capital-comparison', 'numeric', 'easy', 'c3'],
  ['A14.opening-capital-from-profit', 'numeric', 'medium', 'c3'],
  ['A14.profit-from-two-statements', 'numeric', 'medium', 'c3'],
  ['A14.format-statement-of-profit', 'format', 'medium', 'c3'],
  ['A14.mcq-capital-comparison', 'mcq', 'medium', 'c3'],
  ['A14.profit-after-adjustments', 'numeric', 'complex', 'c3'],
  ['A14.credit-sales-from-debtors', 'numeric', 'easy', 'c4'],
  ['A14.cash-from-debtors', 'numeric', 'medium', 'c4'],
  ['A14.format-total-debtors', 'format', 'medium', 'c4'],
  ['A14.credit-sales-via-bills', 'numeric', 'complex', 'c4'],
  ['A14.credit-purchases-from-creditors', 'numeric', 'easy', 'c5'],
  ['A14.format-total-creditors', 'format', 'medium', 'c5'],
  ['A14.total-purchases-via-bills', 'numeric', 'complex', 'c5'],
  ['A14.closing-cash-balance', 'numeric', 'easy', 'c6'],
  ['A14.missing-cash-item', 'numeric', 'medium', 'c6'],
  ['A14.format-cash-summary', 'format', 'complex', 'c6'],
  ['A14.cogs-from-margin', 'numeric', 'easy', 'c7'],
  ['A14.mcq-sales-from-cost', 'mcq', 'easy', 'c7'],
  ['A14.mcq-markup-to-margin', 'mcq', 'medium', 'c7'],
  ['A14.tf-margin-markup', 'tf', 'easy', 'c7'],
  ['A14.closing-stock-by-gp', 'numeric', 'medium', 'c7'],
  ['A14.purchases-by-gp', 'numeric', 'complex', 'c7'],
  ['A14.entry-opening-entry', 'entry', 'medium', 'c8'],
  ['A14.format-trading-incomplete', 'format', 'complex', 'c8'],
  ['A14.net-profit-conversion', 'numeric', 'complex', 'c8'],
  ['A14.set-missing-figures', 'set', 'medium', 'c8'],
  ['A14.set-final-accounts-incomplete', 'set', 'complex', 'c8'],
  ['A14.long-conversion-steps', 'long', 'medium', 'c8'],
  ['A14.tf-single-entry', 'tf', 'easy', 'c1'],
  ['A14.mcq-single-entry', 'mcq', 'easy', 'c1'],
  ['A14.long-single-vs-double', 'long', 'medium', 'c1'],
  ['A14.tf-statement-of-affairs', 'tf', 'medium', 'c2'],
  ['A14.long-affairs-vs-balance-sheet', 'long', 'medium', 'c2'],
  ['A14.tf-total-accounts', 'tf', 'medium', 'c4'],
  ['A14.mcq-control-account-side', 'mcq', 'easy', 'c5'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Read an amount out of a cell such as '₹ 1,20,000'. */
function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d]/g, ''));
}

const row = (q: Question, label: string, t = 0, col = 1) => amount(q.prompt.tables?.[t]?.rows.find((r) => r[0] === label)?.[col]);
const num = (s: string, re: RegExp) => Number((re.exec(s)?.[1] ?? '').replace(/,/g, ''));

/** The same question with its answer changed in a way that still looks well formed. */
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
      // Raise the first scored figure by 1000.
      const at = q.answer.findIndex((r) => !r.given && !r.subtotal);
      return { ...q, answer: q.answer.map((r, i) => (i === at ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1000)) } : r)) };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A14 incomplete records generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A14']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all A14 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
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

  it('mcq templates show four distinct options with the key mistake among them', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19, 27]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.filter((e) => e.key === true), t.id).toHaveLength(1);
      }
    }
  });

  it('format answers can be marked correct with their own rows, and every format has given rows', () => {
    for (const t of templates.filter((x) => x.kind === 'format' || x.kind === 'set')) {
      for (const seed of [2, 5]) {
        const q = buildQuestion(t, seed).question;
        const formats = q.kind === 'set' ? (q.items.filter((i) => i.kind === 'format') as FormatQuestion[]) : [q as FormatQuestion];
        for (const f of formats) {
          expect(f.answer.some((r) => r.given), t.id).toBe(true);
          expect(f.answer.some((r) => !r.given), t.id).toBe(true);
          const r = mark(f, { kind: 'format', rows: f.answer.map((x) => ({ label: x.label, cells: x.cells })) });
          expect(r.correct, t.id).toBe(true);
        }
      }
    }
  });

  it('credit sales seeds 1 to 6 match the total debtors account worked by hand', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const q = build<NumericQuestion>('A14.credit-sales-from-debtors', seed);
      const v = (l: string) => row(q, l);
      const cs = v('Cash received from debtors') + v('Discount allowed') + v('Sales returns') + v('Bad debts written off') + v('Debtors on 31 March') - v('Debtors on 1 April');
      expect(q.answer, `seed ${seed}`).toBe(cs);
      expect(q.errors.find((e) => e.key === true)?.value).toBe(cs - v('Discount allowed') - v('Sales returns') - v('Bad debts written off'));
    }
  });

  it('credit sales through bills: bills received from the B/R account, dishonoured bills debited back', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A14.credit-sales-via-bills', seed);
      const v = (l: string) => row(q, l);
      const brIn = v('Bills receivable on 31 March') + v('Bills receivable collected on maturity') + v('Bills receivable dishonoured') - v('Bills receivable on 1 April');
      expect(q.answer).toBe(v('Cash received from debtors') + v('Discount allowed') + brIn + v('Debtors on 31 March') - v('Debtors on 1 April') - v('Bills receivable dishonoured'));
    }
  });

  it('profit by capital comparison: closing + drawings - fresh capital - opening', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A14.profit-by-capital-comparison', seed);
      const v = (l: string) => row(q, l);
      expect(q.answer).toBe(v('Capital at the end of the year') + v('Drawings during the year') - v('Additional capital introduced') - v('Capital at the beginning of the year'));
    }
  });

  it('net profit after adjustments deducts interest on capital from the capital comparison', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A14.profit-after-adjustments', seed);
      const adj = (q.prompt.tables?.[1]?.rows ?? []).map((r) => r[1] ?? '');
      const v = (l: string, c: 1 | 2) => row(q, l, 0, c);
      const open = v('Cash and bank', 1) + v('Sundry debtors', 1) + v('Stock', 1) + v('Furniture', 1) - v('Sundry creditors', 1);
      const close =
        v('Cash and bank', 2) +
        (v('Sundry debtors', 2) * (100 - num(adj[1] ?? '', /of (\d+)%/))) / 100 +
        v('Stock', 2) +
        (v('Furniture', 2) * (100 - num(adj[0] ?? '', /by (\d+)%/))) / 100 -
        v('Sundry creditors', 2) -
        num(adj[2] ?? '', /of ₹ ([\d,]+)/);
      const before = close + 12 * num(adj[3] ?? '', /withdrew ₹ ([\d,]+)/) - open;
      expect(q.answer).toBe(before - (open * num(adj[4] ?? '', /at (\d+)%/)) / 100);
    }
  });

  it('the conversion of percentages on cost and on sales is exact', () => {
    expect([pct3(60), pct3(75), pct3(100), pct3(150), pct3(250)]).toEqual(['20%', '25%', '33⅓%', '50%', '83⅓%']);
    expect(parsePct3('a profit of 16⅔% on cost')).toBe(50);
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('A14.mcq-markup-to-margin', seed);
      const given = parsePct3(q.prompt.text) / 300;
      const ans = parsePct3(q.options.find((o) => o.id === q.answer)?.text ?? '') / 300;
      const forward = /on cost\. What/.test(q.prompt.text);
      expect(ans).toBeCloseTo(forward ? given / (1 + given) : given / (1 - given), 9);
    }
  });

  it('closing stock from the ratio: goods available less cost of goods sold', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const q = build<NumericQuestion>('A14.closing-stock-by-gp', seed);
      const m = /(\d+(?:⅓|⅔)?%) on (cost|sales)/.exec(q.prompt.text);
      const f = parsePct3(m?.[1] ?? '') / 300;
      const sales = row(q, 'Sales');
      const cogs = m?.[2] === 'cost' ? sales / (1 + f) : sales * (1 - f);
      expect(q.answer).toBe(Math.round(row(q, 'Stock on 1 April') + row(q, 'Purchases') - cogs));
    }
  });

  it('the opening entry debits assets, credits liabilities and credits capital with the difference', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<EntryQuestion>('A14.entry-opening-entry', seed);
      const dr = q.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
      const cr = q.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
      expect(dr).toBe(cr);
      expect(q.answer.find((l) => l.account === 'Capital A/c')?.side).toBe('cr');
      expect(q.answer.filter((l) => l.side === 'dr').map((l) => l.account).sort()).toEqual(['Bank A/c', 'Furniture A/c', 'Stock A/c', 'Sundry Debtors A/c']);
    }
  });

  it('a full final accounts set is exam size and links up', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('A14.set-final-accounts-incomplete', seed);
      expect(q.marks).toBe(10);
      expect(q.items.map((i) => i.kind)).toEqual(['numeric', 'format', 'format', 'format', 'format', 'format']);
      const [cap, td, tc, trading, pl, bs] = q.items as [NumericQuestion, FormatQuestion, FormatQuestion, FormatQuestion, FormatQuestion, FormatQuestion];
      const cell = (f: FormatQuestion, label: string, i: 0 | 1) => f.answer.find((r) => r.label === label)?.cells[i] ?? NaN;
      const cashSales = row(q, 'Cash sales', 1);
      const cashPurchases = row(q, 'Cash purchases', 1);
      expect(cell(trading, 'By Sales', 1)).toBe(cell(td, 'To Credit Sales', 0) + cashSales);
      expect(cell(trading, 'To Purchases', 0)).toBe(cell(tc, 'By Credit Purchases', 1) + cashPurchases);
      expect(cell(pl, 'By Gross Profit b/d', 1)).toBe(cell(trading, 'To Gross Profit c/d', 0));
      expect(cell(bs, 'Capital', 0)).toBe(cap.answer + cell(pl, 'To Net Profit transferred to Capital', 0) - row(q, 'Drawings', 1));
      const total = bs.answer.find((r) => r.subtotal)?.cells ?? [];
      expect(total[0]).toBe(total[1]);
      for (const f of [td, tc, trading, pl, bs]) expect(f.answer.length).toBeLessThanOrEqual(25);
    }
  });

  it('no learner-facing text uses an older or banned treatment or names a source', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/\bLIFO\b|study material|textbook/i);
        }
      }
    }
  });
});

describe('A14 conversion case model', () => {
  it('the formulas of generate and the ledger of verify agree over 300 random cases', () => {
    let built = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const c = caseForTest.buildCase(makeRng(`a14-case:${seed}`));
      if (c === null) continue;
      built++;
      const p = caseForTest.readPrinted(caseForTest.caseTables(c.m));
      expect(p, `seed ${seed}`).not.toBeNull();
      if (p === null) continue;
      expect(caseForTest.ledgerResults(p), `seed ${seed}`).toEqual(c.res);
    }
    expect(built).toBeGreaterThan(200);
  });

  it('the capital comparison of the case gives the same net profit as the conversion', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const c = caseForTest.buildCase(makeRng(`a14-compare:${seed}`));
      if (c === null) continue;
      const { m, res } = c;
      const closingAssets = m.furniture - res.dep + m.closeStock + m.closeDebtors + res.closeCash;
      const closingCapital = closingAssets - m.closeCreditors;
      expect(closingCapital + m.drawings - res.openCapital).toBe(res.np);
    }
  });
});
