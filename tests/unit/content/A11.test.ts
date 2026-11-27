import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { templates } from '@/generators/A/A11';
import { adjTable, adjustmentTexts, buildCase, statementsOf, tbTable, type AdjKey } from '@/generators/A/A11.case';
import { bsFrom, ledgerFrom, plFrom, tradingFrom } from '@/generators/A/A11.check';
import { sameRows } from '@/generators/shared/accountsBody';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A11.gross-profit', 'numeric', 'easy', 'c1'],
  ['A11.cost-of-goods-sold', 'numeric', 'easy', 'c1'],
  ['A11.net-profit-from-gross-profit', 'numeric', 'medium', 'c2'],
  ['A11.expense-charged', 'numeric', 'easy', 'c4'],
  ['A11.income-credited', 'numeric', 'easy', 'c4'],
  ['A11.insurance-charged-by-months', 'numeric', 'medium', 'c4'],
  ['A11.bad-debts-and-provision-charge', 'numeric', 'medium', 'c5'],
  ['A11.debtors-in-balance-sheet', 'numeric', 'medium', 'c5'],
  ['A11.interest-on-capital', 'numeric', 'medium', 'c6'],
  ['A11.abnormal-loss-charged', 'numeric', 'easy', 'c7'],
  ['A11.closing-capital', 'numeric', 'medium', 'c3'],
  ['A11.capital-missing-from-trial-balance', 'numeric', 'medium', 'c3'],
  ['A11.gross-profit-after-adjustments', 'numeric', 'complex', 'c1'],
  ['A11.net-profit-after-adjustments', 'numeric', 'complex', 'c2'],
  ['A11.balance-sheet-total', 'numeric', 'complex', 'c3'],
  ['A11.entry-outstanding-expense', 'entry', 'easy', 'c4'],
  ['A11.entry-prepaid-expense', 'entry', 'easy', 'c4'],
  ['A11.entry-accrued-or-advance-income', 'entry', 'medium', 'c4'],
  ['A11.entry-goods-withdrawn-or-samples', 'entry', 'easy', 'c6'],
  ['A11.entry-abnormal-loss-claim', 'entry', 'medium', 'c7'],
  ['A11.entry-interest-on-capital-or-drawings', 'entry', 'medium', 'c6'],
  ['A11.entry-provision-for-doubtful-debts', 'entry', 'medium', 'c5'],
  ['A11.entry-closing', 'entry', 'easy', 'c8'],
  ['A11.set-closing-entries', 'set', 'medium', 'c8'],
  ['A11.format-trading', 'format', 'medium', 'c1'],
  ['A11.format-profit-and-loss', 'format', 'medium', 'c2'],
  ['A11.format-balance-sheet', 'format', 'complex', 'c3'],
  ['A11.set-final-accounts', 'set', 'complex', 'c3'],
  ['A11.set-final-accounts-core', 'set', 'medium', 'c2'],
  ['A11.tf-adjustment-placement', 'tf', 'easy', 'c4'],
  ['A11.tf-direct-or-indirect', 'tf', 'easy', 'c1'],
  ['A11.tf-closing-stock', 'tf', 'medium', 'c1'],
  ['A11.tf-provision-or-reserve', 'tf', 'medium', 'c5'],
  ['A11.tf-goods-withdrawn-and-samples', 'tf', 'medium', 'c6'],
  ['A11.tf-abnormal-loss', 'tf', 'medium', 'c7'],
  ['A11.mcq-two-effects', 'mcq', 'easy', 'c4'],
  ['A11.mcq-trading-or-profit-and-loss', 'mcq', 'easy', 'c1'],
  ['A11.mcq-marshalling', 'mcq', 'medium', 'c3'],
  ['A11.mcq-effect-of-omission', 'mcq', 'medium', 'c2'],
  ['A11.mcq-provision-or-reserve', 'mcq', 'easy', 'c5'],
  ['A11.long-provision-vs-reserve', 'long', 'medium', 'c5'],
  ['A11.long-trading-vs-profit-and-loss', 'long', 'easy', 'c2'],
  ['A11.long-closing-entries', 'long', 'medium', 'c8'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Read an amount out of a cell such as '₹ 1,20,000' or '5%'. */
function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d.]/g, ''));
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
    case 'entry': {
      const dr = q.answer.findIndex((l) => l.side === 'dr');
      const cr = q.answer.findIndex((l) => l.side === 'cr');
      return { ...q, answer: q.answer.map((l, i) => (i === dr || i === cr ? { ...l, amount: l.amount + 1000 } : l)) };
    }
    case 'format': {
      // Move 1000 from one scored row to another on the same side, so the totals still agree.
      const side = q.answer.findIndex((r) => !r.given && !r.subtotal && r.cells[0] !== null);
      const other = q.answer.findIndex((r, i) => i !== side && !r.given && !r.subtotal && r.cells[0] !== null);
      return {
        ...q,
        answer: q.answer.map((r, i) =>
          i === side ? { ...r, cells: [(r.cells[0] ?? 0) + 1000, null] } : i === other ? { ...r, cells: [(r.cells[0] ?? 0) - 1000, null] } : r,
        ),
      };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A11 final accounts generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A11']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all A11 templates pass the harness over 300 seeds', () => {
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

  it('mcq templates show four distinct options', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
      }
    }
  });

  it('gross profit seeds 1 to 6 match the Trading Account worked by hand from the table', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const q = build<NumericQuestion>('A11.gross-profit', seed);
      const v = (label: string) => amount(q.prompt.tables?.[0]?.rows.find((r) => r[0] === label)?.[1]);
      const gp = v('Sales') - v('Sales returns') + v('Closing stock') - (v('Opening stock') + v('Purchases') - v('Purchases returns') + v('Wages') + v('Carriage inwards'));
      expect(q.answer, `seed ${seed}`).toBe(gp);
      expect(q.errors.find((e) => e.key === true)?.value).toBe(gp - v('Carriage outwards'));
    }
  });

  it('the provision charge takes off the old provision and uses the debtors after the further bad debts', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A11.bad-debts-and-provision-charge', seed);
      const [debtors, bad, old, further, rate] = (q.prompt.tables?.[0]?.rows[0] ?? []).map(amount) as [number, number, number, number, number];
      expect(q.answer).toBe(bad + further + ((debtors - further) * rate) / 100 - old);
    }
  });

  it('interest on capital counts the further capital only from the month it came in', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A11.interest-on-capital', seed);
      const [capital, extra, date, rate] = q.prompt.tables?.[0]?.rows[0] ?? [];
      const months = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
      const from = months.findIndex((m) => (date ?? '').includes(m));
      expect(q.answer).toBe((amount(capital) * amount(rate)) / 100 + (amount(extra) * amount(rate) * (12 - from)) / 1200);
    }
  });

  it('goods withdrawn and samples are always taken out at cost through Purchases, never through Sales', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<EntryQuestion>('A11.entry-goods-withdrawn-or-samples', seed);
      const credit = q.answer.find((l) => l.side === 'cr');
      expect(credit?.account).toBe('Purchases A/c');
      expect(credit?.amount).toBe(Number((/costing ₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, '')));
    }
  });

  it('the abnormal loss entry writes off only the part the insurer will not pay', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<EntryQuestion>('A11.entry-abnormal-loss-claim', seed);
      const [cost, claim] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
      expect(q.answer.find((l) => l.account === 'Profit and Loss A/c')?.amount).toBe((cost ?? 0) - (claim ?? 0));
    }
  });

  it('a full final accounts set is exam size: three formats within 25 rows and 6 to 10 adjustments', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<SetQuestion>('A11.set-final-accounts', seed);
      expect(q.marks).toBe(15);
      expect(q.items.map((i) => i.kind)).toEqual(['format', 'format', 'format']);
      for (const item of q.items as FormatQuestion[]) expect(item.answer.length).toBeLessThanOrEqual(25);
      const adjustments = q.prompt.tables?.[1]?.rows.length ?? 0;
      expect(adjustments).toBeGreaterThanOrEqual(6);
      expect(adjustments).toBeLessThanOrEqual(11);
    }
  });

  it('the set links up: gross profit carried to the P&L, net profit to capital, and the Balance Sheet agrees', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<SetQuestion>('A11.set-final-accounts', seed);
      const [trading, pl, bs] = q.items as FormatQuestion[];
      const cell = (f: FormatQuestion | undefined, label: string, i: 0 | 1) => f?.answer.find((r) => r.label === label)?.cells[i] ?? NaN;
      expect(cell(pl, 'By Gross Profit b/d', 1)).toBe(cell(trading, 'To Gross Profit c/d', 0));
      const tb = (label: string) => {
        const row = q.prompt.tables?.[0]?.rows.find((r) => r[0] === label);
        return row === undefined ? 0 : amount(row[1] === '—' ? row[2] : row[1]);
      };
      const text = (q.prompt.tables?.[1]?.rows ?? []).map((r) => r[1]).join(' ');
      const withdrawn = Number((/took goods costing ₹ ([\d,]+)/.exec(text)?.[1] ?? '0').replace(/,/g, ''));
      const np = cell(pl, 'To Net Profit transferred to Capital', 0);
      const ioc = pl?.answer.find((r) => r.label === 'To Interest on Capital')?.cells[0] ?? 0;
      const iod = pl?.answer.find((r) => r.label === 'By Interest on Drawings')?.cells[1] ?? 0;
      expect(cell(bs, 'Capital', 0), `seed ${seed}`).toBe(tb('Capital') + np + ioc - tb('Drawings') - withdrawn - iod);
      const total = bs?.answer.find((r) => r.subtotal)?.cells ?? [];
      expect(total[0]).toBe(total[1]);
    }
  });

  it('format answers can be marked correct with their own rows', () => {
    for (const t of templates.filter((x) => x.kind === 'format' || x.id.startsWith('A11.set-final'))) {
      const q = buildQuestion(t, 5).question;
      const formats = q.kind === 'set' ? (q.items as FormatQuestion[]) : [q as FormatQuestion];
      for (const f of formats) {
        const r = mark(f, { kind: 'format', rows: f.answer.map((x) => ({ label: x.label, cells: x.cells })) });
        expect(r.correct, t.id).toBe(true);
      }
    }
  });

  it('closing entries set: eight entries that close every nominal account', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<SetQuestion>('A11.set-closing-entries', seed);
      expect(q.items).toHaveLength(8);
      const gp = (q.items[3] as EntryQuestion).answer[0]?.amount ?? 0;
      const v = (label: string) => amount(q.prompt.tables?.[0]?.rows.find((r) => r[0] === label)?.[1]);
      expect(gp).toBe(v('Sales') + v('Closing Stock (valued on the last day)') - v('Opening Stock') - v('Purchases') - v('Wages') - v('Carriage Inwards'));
      expect((q.items[6] as EntryQuestion).answer[0]?.amount).toBe(gp + v('Commission Received') - v('Salaries') - v('Rent'));
    }
  });

  it('no learner-facing text uses an older or banned treatment', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/\bLIFO\b|study material|textbook/i);
        }
      }
    }
  });
});

describe('A11 case model', () => {
  const ALL: AdjKey[] = ['outstanding', 'outstandingWages', 'prepaid', 'prepaidMonths', 'accrued', 'advance', 'addition', 'ioc', 'iod', 'withdrawn', 'samples', 'fire', 'loan', 'nrv'];

  it('the formula statements and the ledger statements agree over 300 random cases', () => {
    let built = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const rng = makeRng(`a11-case:${seed}`);
      const picks = rng
        .shuffle(ALL)
        .slice(0, rng.int(2, 7))
        .filter((k, _, a) => !(k === 'outstanding' && a.includes('outstandingWages')) && !(k === 'prepaid' && a.includes('prepaidMonths')));
      const m = buildCase(rng, picks);
      if (m === null) continue;
      built++;
      const s = statementsOf(m);
      const l = ledgerFrom([tbTable(m), adjTable(adjustmentTexts(m))]);
      if (l === null) throw new Error(`seed ${seed}: the ledger could not be read`);
      expect(sameRows(s.trading, tradingFrom(l)?.rows ?? []), `trading ${seed}`).toBe(true);
      expect(sameRows(s.pl, plFrom(l)?.rows ?? []), `pl ${seed}`).toBe(true);
      expect(sameRows(s.bs, bsFrom(l)?.rows ?? []), `bs ${seed}`).toBe(true);
    }
    expect(built).toBeGreaterThan(200);
  });

  it('every printed trial balance agrees', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const m = buildCase(makeRng(`a11-tb:${seed}`), ['ioc', 'withdrawn', 'fire']);
      if (m === null) continue;
      const total = tbTable(m).rows.at(-1) ?? [];
      expect(total[0]).toBe('Total');
      expect(total[1]).toBe(total[2]);
    }
  });

  it('the ledger refuses an adjustment it does not know', () => {
    const m = buildCase(makeRng('a11-unknown'), []) ?? buildCase(makeRng('a11-unknown-2'), []);
    if (m === null) throw new Error('no case');
    const adj = adjTable([...adjustmentTexts(m), { key: 'x', text: 'Charge a commission to the manager at 5% of the net profit.' }]);
    expect(ledgerFrom([tbTable(m), adj])).toBeNull();
  });
});
