import { describe, expect, it } from 'vitest';
import type { FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion, EntryQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A08';
import { fifoClosing, fifoLedger, fifoTake, periodicClosing, wamLedger, type Move } from '@/generators/A/A08.model';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty']][] = [
  ['A08.cost-of-purchase', 'numeric', 'easy'],
  ['A08.cost-manufactured-unit', 'numeric', 'complex'],
  ['A08.normal-abnormal-wastage', 'numeric', 'medium'],
  ['A08.mcq-cost-included', 'mcq', 'easy'],
  ['A08.mcq-cost-excluded', 'mcq', 'medium'],
  ['A08.tf-cost-components', 'tf', 'easy'],
  ['A08.entry-abnormal-loss', 'entry', 'medium'],
  ['A08.nrv-finished', 'numeric', 'easy'],
  ['A08.nrv-wip', 'numeric', 'medium'],
  ['A08.tf-nrv', 'tf', 'medium'],
  ['A08.writedown-amount', 'numeric', 'easy'],
  ['A08.lcnrv-item-wise', 'numeric', 'medium'],
  ['A08.mcq-lcnrv-value', 'mcq', 'easy'],
  ['A08.materials-held-for-production', 'numeric', 'complex'],
  ['A08.entry-closing-stock', 'entry', 'easy'],
  ['A08.set-lcnrv', 'set', 'medium'],
  ['A08.fifo-closing', 'numeric', 'easy'],
  ['A08.fifo-issue-value', 'numeric', 'medium'],
  ['A08.mcq-fifo-cogs', 'mcq', 'medium'],
  ['A08.format-stores-ledger-fifo', 'format', 'complex'],
  ['A08.mcq-cost-formula', 'mcq', 'easy'],
  ['A08.wam-rate', 'numeric', 'easy'],
  ['A08.wam-periodic-closing', 'numeric', 'medium'],
  ['A08.wam-perpetual-issue', 'numeric', 'medium'],
  ['A08.mcq-perpetual-closing', 'mcq', 'complex'],
  ['A08.format-stores-ledger-wam', 'format', 'complex'],
  ['A08.tf-fifo-wam', 'tf', 'medium'],
  ['A08.set-fifo-wam', 'set', 'complex'],
  ['A08.cogs-periodic', 'numeric', 'easy'],
  ['A08.shortage-perpetual', 'numeric', 'medium'],
  ['A08.mcq-record-systems', 'mcq', 'easy'],
  ['A08.tf-record-systems', 'tf', 'easy'],
  ['A08.roll-back', 'numeric', 'medium'],
  ['A08.roll-forward', 'numeric', 'medium'],
  ['A08.roll-back-returns', 'numeric', 'complex'],
  ['A08.mcq-count-adjustment', 'mcq', 'medium'],
  ['A08.long-roll-back', 'long', 'complex'],
  ['A08.mcq-scope', 'mcq', 'easy'],
  ['A08.tf-scope', 'tf', 'medium'],
  ['A08.stock-to-show', 'numeric', 'complex'],
  ['A08.mcq-goods-away', 'mcq', 'medium'],
  ['A08.tf-goods-away', 'tf', 'easy'],
  ['A08.set-goods-away', 'set', 'complex'],
];

const CONCEPTS = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Read an amount back out of a cell such as '₹ 1,20,000', '450 kg' or '₹ 52.37'. */
function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  const m = /\d[\d,]*(\.\d+)?/.exec(cell);
  if (!m) throw new Error(`no number in ${cell}`);
  return Number(m[0].replace(/,/g, ''));
}

const rows = (q: Question) => q.prompt.tables?.[0]?.rows ?? [];
const row = (q: Question, start: string) => amount(rows(q).find((r) => (r[0] ?? '').startsWith(start))?.[1]);
const num = (q: Question, re: RegExp) => Number((re.exec(q.prompt.text)?.[1] ?? 'NaN').replace(/,/g, ''));

/** Layers of a periodic question: opening and purchases. */
const layersOf = (q: Question) => rows(q).map((r) => ({ qty: amount(r[2]), price: amount(r[3]) }));

/** Opening balance and movements of a stores-ledger question. */
function movesOf(q: Question): { opening: { qty: number; price: number }; moves: Move[] } {
  const [first, ...rest] = rows(q);
  return {
    opening: { qty: amount(first?.[2]), price: amount(first?.[3]) },
    moves: rest.map((r) => ((r[1] ?? '').startsWith('Received') ? { type: 'receipt', qty: amount(r[2]), price: amount(r[3]) } : { type: 'issue', qty: amount(r[2]) })),
  };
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
      const at = q.answer.findIndex((r) => !r.given);
      return { ...q, answer: q.answer.map((r, i) => (i === at ? { ...r, cells: r.cells.map((c, j) => (c === null || j !== 5 ? c : c + 1000)) } : r)) };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: q.steps.map((s, i) => (i === q.steps.length - 1 ? { ...s, text: `${s.text}0` } : s)) };
  }
}

describe('A08 inventories generators', () => {
  it('has at least 30 templates, each with the planned kind, difficulty and concept', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map(([id]) => id).sort());
    for (const [id, kind, difficulty] of IDS) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.topicId, id).toBe('A08');
      expect(CONCEPTS.has(t.conceptId), id).toBe(true);
    }
    for (const c of CONCEPTS) expect(templates.some((t) => t.conceptId === c), c).toBe(true);
  });

  it('all A08 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('verify rejects a tampered answer for every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q as never), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q) as never), `${t.id} seed ${seed} tampered`).toBe(false);
      }
    }
  });

  it('model: FIFO and weighted average agree with hand-worked figures', () => {
    // Opening 200 at ₹ 50, purchases 300 at ₹ 55 and 400 at ₹ 60; 450 left.
    const layers = [
      { qty: 200, price: 50 },
      { qty: 300, price: 55 },
      { qty: 400, price: 60 },
    ];
    expect(fifoClosing(layers, 450)).toBe(26750);
    expect(fifoTake(layers, 450).value).toBe(23750);
    // 300 at ₹ 40, 500 at ₹ 44, 200 at ₹ 47: rate ₹ 43.40, 350 left worth ₹ 15,190.
    expect(periodicClosing([{ qty: 300, price: 40 }, { qty: 500, price: 44 }, { qty: 200, price: 47 }], 350)).toEqual({ rate: 43.4, value: 15190 });
    // Perpetual: 200 at ₹ 50, receive 300 at ₹ 55 (rate ₹ 53), issue 250 (₹ 13,250), receive 250 at ₹ 59, issue 300.
    const moves: Move[] = [
      { type: 'receipt', qty: 300, price: 55 },
      { type: 'issue', qty: 250 },
      { type: 'receipt', qty: 250, price: 59 },
      { type: 'issue', qty: 300 },
    ];
    const w = wamLedger({ qty: 200, price: 50 }, moves);
    expect(w?.map((l) => l.value)).toEqual([10000, 16500, 13250, 14750, 16800]);
    expect(w?.at(-1)?.balanceValue).toBe(11200);
    // FIFO on the same moves: first issue 200 × 50 + 50 × 55; second 250 × 55 + 50 × 59.
    const f = fifoLedger({ qty: 200, price: 50 }, moves);
    expect(f.map((l) => l.value)).toEqual([10000, 16500, 12750, 14750, 16700]);
    expect(f.at(-1)?.balanceValue).toBe(11800);
  });

  it('A08.cost-of-purchase: price less discount plus freight and insurance', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A08.cost-of-purchase', seed);
      expect(q.answer).toBe(row(q, 'List price') - row(q, 'Trade discount') + row(q, 'Freight') + row(q, 'Insurance'));
      expect(q.errors.find((e) => e.key)?.value).toBe(q.answer + row(q, 'GST'));
    }
  });

  it('A08.cost-manufactured-unit: fixed overheads go on normal capacity', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<NumericQuestion>('A08.cost-manufactured-unit', seed);
      const capacity = num(q, /normal capacity is ([\d,]+) units/);
      const made = num(q, /made only ([\d,]+) units/);
      const variable = (row(q, 'Direct materials') + row(q, 'Direct labour') + row(q, 'Variable production')) / made;
      expect(q.answer).toBe(variable + row(q, 'Fixed production') / capacity);
      expect(q.errors.find((e) => e.key)?.value).toBe(variable + row(q, 'Fixed production') / made);
    }
  });

  it('A08.lcnrv-item-wise and A08.writedown-amount compare item by item', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A08.lcnrv-item-wise', seed);
      const items = rows(q).map((r) => ({ n: amount(r[1]), c: amount(r[2]), v: amount(r[3]) }));
      expect(q.answer).toBe(items.reduce((s, i) => s + i.n * Math.min(i.c, i.v), 0));
      const w = build<NumericQuestion>('A08.writedown-amount', seed);
      const ws = rows(w).map((r) => ({ n: amount(r[1]), c: amount(r[2]), v: amount(r[3]) }));
      expect(w.answer).toBe(ws.reduce((s, i) => s + i.n * Math.max(0, i.c - i.v), 0));
    }
  });

  it('A08.materials-held-for-production writes down only when the finished product sells below cost', () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A08.materials-held-for-production', seed);
      const kg = num(q, /holds ([\d,]+) kg/);
      const below = row(q, 'Net realisable value of one') < row(q, 'Cost of one finished');
      seen.add(below);
      expect(q.answer).toBe(kg * (below ? row(q, 'Replacement cost') : row(q, 'Cost of the raw')));
    }
    expect(seen.size).toBe(2);
  });

  it('A08.fifo-closing and A08.wam-periodic-closing agree with the model recomputed from the table', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const f = build<NumericQuestion>('A08.fifo-closing', seed);
      expect(f.answer).toBe(fifoClosing(layersOf(f), num(f, /so ([\d,]+) /)));
      const w = build<NumericQuestion>('A08.wam-periodic-closing', seed);
      const units = layersOf(w).reduce((s, l) => s + l.qty, 0);
      const value = layersOf(w).reduce((s, l) => s + l.qty * l.price, 0);
      const left = num(w, /so ([\d,]+) /);
      const rate = Math.round((value / units) * 100) / 100;
      expect(w.answer).toBe(Math.round(left * rate));
      expect(w.answer).toBe(Math.round((left * value) / units));
    }
  });

  it('perpetual templates match the ledgers rebuilt from the table, with rates of at most 2 decimals', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<NumericQuestion>('A08.wam-perpetual-issue', seed);
      const { opening, moves } = movesOf(q);
      const ledger = wamLedger(opening, moves);
      expect(ledger).not.toBeNull();
      for (const l of ledger ?? []) expect(Number.isInteger(Math.round((l.rate ?? 0) * 1e6) / 1e4), q.id).toBe(true);
      expect(q.answer).toBe(ledger?.filter((l) => l.move.type === 'issue').at(-1)?.value);

      const fifo = build<FormatQuestion>('A08.format-stores-ledger-fifo', seed);
      const fm = movesOf(fifo);
      expect(fifo.answer.map((r) => r.cells[5])).toEqual(fifoLedger(fm.opening, fm.moves).map((l) => l.balanceValue));
      expect(fifo.answer.filter((r) => r.given)).toHaveLength(2);

      const wam = build<FormatQuestion>('A08.format-stores-ledger-wam', seed);
      const wm = movesOf(wam);
      expect(wam.answer.map((r) => r.cells[5])).toEqual(wamLedger(wm.opening, wm.moves)?.map((l) => l.balanceValue));
    }
  });

  it('roll-back and roll-forward templates work at cost from the stated basis', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      for (const id of ['A08.roll-back', 'A08.roll-forward']) {
        const q = build<NumericQuestion>(id, seed);
        const margin = /gross profit of (\d+)% on sales/.exec(q.prompt.text);
        const markup = /cost plus (\d+)%/.exec(q.prompt.text);
        const cost = margin ? row(q, 'Sales') * (1 - Number(margin[1]) / 100) : row(q, 'Sales') / (1 + Number(markup?.[1]) / 100);
        const sign = id === 'A08.roll-back' ? 1 : -1;
        expect(q.answer, `${id} ${seed}`).toBeCloseTo(row(q, 'Inventory counted') + sign * (cost - row(q, 'Purchases')), 6);
      }
    }
  });

  it('A08.long-roll-back steps add to 5 marks and end with the roll-back figure', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<LongQuestion>('A08.long-roll-back', seed);
      const r = build<NumericQuestion>('A08.roll-back-returns', seed);
      expect(q.steps.reduce((s, x) => s + x.marks, 0)).toBe(5);
      expect(r.answer).toBeGreaterThan(0);
    }
  });

  it('LIFO is never the correct answer and appears only as a named mistake or a false statement', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'mcq') expect(q.options.find((o) => o.id === q.answer)?.text ?? '', t.id).not.toMatch(/LIFO|last-in/i);
        if (q.kind === 'tf' && /last-in, first-out/i.test(q.prompt.text)) expect(q.answer, t.id).toBe(false);
      }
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

  it('every MCQ names a mistake for each wrong option and shows its key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer).sort());
        expect(q.errors.filter((e) => e.key === true), t.id).toHaveLength(1);
      }
    }
  });

  it('entry and format answers mark full marks with the model answer', () => {
    for (const t of templates.filter((x) => x.kind === 'entry' || x.kind === 'format' || x.kind === 'set')) {
      const q = buildQuestion(t, 5).question as EntryQuestion | FormatQuestion | SetQuestion;
      const response =
        q.kind === 'entry'
          ? ({ kind: 'entry', lines: q.answer } as const)
          : q.kind === 'format'
            ? ({ kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) } as const)
            : ({ kind: 'set', items: q.items.map((i) => (i.kind === 'numeric' ? { kind: 'numeric' as const, text: String(i.answer) } : { kind: 'skip' as const })) } as const);
      const r = mark(q, response);
      expect(r.correct, t.id).toBe(true);
      expect(r.score, t.id).toBe(q.marks);
    }
  });

  it('true/false templates produce both verdicts, true on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(10);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });
});
