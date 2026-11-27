import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { templates } from '@/generators/A/A07';
import { classify, gapSign, readItem } from '@/generators/A/A07.check';
import { EFFECT, adjustsCashBook, makeItemRetry, type ItemKind } from '@/generators/A/A07.model';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A07.pass-book-from-cash-book', 'numeric', 'easy', 'c2'],
  ['A07.cash-book-from-pass-book', 'numeric', 'medium', 'c6'],
  ['A07.overdraft-pass-book', 'numeric', 'medium', 'c5'],
  ['A07.overdraft-cash-book', 'numeric', 'complex', 'c5'],
  ['A07.adjusted-cash-book-balance', 'numeric', 'medium', 'c7'],
  ['A07.corrected-cash-book', 'numeric', 'medium', 'c4'],
  ['A07.missing-figure', 'numeric', 'complex', 'c2'],
  ['A07.mcq-one-item-from-cash-book', 'mcq', 'easy', 'c3'],
  ['A07.mcq-one-item-from-pass-book', 'mcq', 'medium', 'c6'],
  ['A07.mcq-one-item-overdraft', 'mcq', 'medium', 'c5'],
  ['A07.mcq-other-book-side', 'mcq', 'medium', 'c1'],
  ['A07.mcq-sign-change', 'mcq', 'medium', 'c5'],
  ['A07.format-brs-starter', 'format', 'easy', 'c2'],
  ['A07.format-brs-from-cash-book', 'format', 'medium', 'c2'],
  ['A07.format-brs-from-pass-book', 'format', 'medium', 'c6'],
  ['A07.format-brs-overdraft-pass-book', 'format', 'complex', 'c5'],
  ['A07.format-brs-overdraft-cash-book', 'format', 'complex', 'c5'],
  ['A07.format-brs-exam', 'format', 'complex', 'c6'],
  ['A07.format-brs-sign-change', 'format', 'complex', 'c5'],
  ['A07.format-adjusted-cash-book', 'format', 'medium', 'c7'],
  ['A07.format-brs-after-adjustment', 'format', 'complex', 'c7'],
  ['A07.set-adjusted-cash-book-and-brs', 'set', 'complex', 'c7'],
  ['A07.tf-mirror-entries', 'tf', 'easy', 'c1'],
  ['A07.tf-balance-meaning', 'tf', 'easy', 'c5'],
  ['A07.tf-timing-or-error', 'tf', 'medium', 'c4'],
  ['A07.tf-adjusted-cash-book', 'tf', 'medium', 'c7'],
  ['A07.tf-direction', 'tf', 'medium', 'c6'],
  ['A07.mcq-pick-the-item', 'mcq', 'easy', 'c6'],
  ['A07.mcq-nature-of-difference', 'mcq', 'easy', 'c4'],
  ['A07.mcq-adjusted-cash-book-item', 'mcq', 'medium', 'c7'],
  ['A07.entry-pass-book-item', 'entry', 'medium', 'c3'],
  ['A07.long-reasons-for-difference', 'long', 'easy', 'c1'],
  ['A07.long-purpose-of-brs', 'long', 'easy', 'c1'],
  ['A07.long-adjusted-cash-book', 'long', 'medium', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Every '₹ 1,20,000' amount in a string. */
const amounts = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

/** The signed starting balance read from a prompt by a plain rule: cash book debit or pass book credit is favourable. */
function start(text: string): number {
  const m = /(cash book|pass book) of .+? showed a (debit|credit) balance(?: \(overdraft\))? of ₹ ([\d,]+)/.exec(text);
  if (!m) throw new Error('no start');
  const n = Number((m[3] ?? '').replace(/,/g, ''));
  const favourable = (m[1] === 'cash book') === (m[2] === 'debit');
  return favourable ? n : -n;
}

/**
 * A third route for simple items, by hand: how much the pass book exceeds the cash book because of the item.
 * Used only for the templates whose items are timing differences and bank items.
 */
function passBookExcess(text: string): number {
  const [a = NaN] = amounts(text);
  if (/dishonoured|charges|standing instruction|on the overdraft/.test(text)) return -a;
  if (/directly into|bank transfer|dividend|[Ii]nterest/.test(text)) return a;
  if (/presented/.test(text)) return a;
  if (/collected|credited by the bank only/.test(text)) return -a;
  throw new Error(`unknown item: ${text}`);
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
    case 'entry':
      return { ...q, answer: q.answer.map((l) => ({ ...l, amount: l.amount + 1000 })) };
    case 'format': {
      // Move one scored item to the other column.
      const i = q.answer.findIndex((r) => !r.given && !r.subtotal);
      return { ...q, answer: q.answer.map((r, j) => (j === i ? { ...r, cells: [r.cells[1] ?? null, r.cells[0] ?? null] } : r)) };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A07 bank reconciliation generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A07']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all A07 templates pass the harness over 300 seeds', () => {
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
      for (const seed of [3, 11, 19, 27]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
      }
    }
  });

  it('the two checking routes agree: every item text is read back as its own kind, direction and amount', () => {
    const kinds = Object.keys(EFFECT) as ItemKind[];
    for (const kind of kinds) {
      for (let seed = 1; seed <= 30; seed++) {
        const item = makeItemRetry(makeRng(`a07-item:${kind}:${seed}`), kind);
        if (item === null) throw new Error(`no item for ${kind}`);
        const read = readItem(item.text);
        expect(read?.kind, item.text).toBe(kind);
        expect((read?.bank ?? 0) - (read?.cb ?? 0), item.text).toBe(EFFECT[kind].e * item.amount);
        expect(read?.acb, item.text).toBe(item.acb);
        expect(adjustsCashBook(kind), kind).toBe((read?.truth ?? 0) !== (read?.cb ?? 0));
        expect(gapSign(kind), kind).toBe(EFFECT[kind].e);
      }
    }
    expect(classify('A cheque was lost in the post.')).toBeNull();
  });

  it('pass book from cash book, seeds 1 to 8, worked by hand from the printed items', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const q = build<NumericQuestion>('A07.pass-book-from-cash-book', seed);
      const items = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r[1] ?? '');
      const excess = items.reduce((s, t) => s + passBookExcess(t), 0);
      expect(q.answer, `seed ${seed}`).toBe(start(q.prompt.text) + excess);
      expect(q.errors.find((e) => e.key === true)?.value, `seed ${seed}`).toBe(start(q.prompt.text) - excess);
    }
  });

  it('the starter statement, seeds 1 to 8: Plus and Minus by hand, and the result on the last line', () => {
    for (let seed = 1; seed <= 8; seed++) {
      const q = build<FormatQuestion>('A07.format-brs-starter', seed);
      const items = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r[1] ?? '');
      const s = start(q.prompt.text);
      const plus = s + items.map(passBookExcess).filter((x) => x > 0).reduce((a, b) => a + b, 0);
      const minus = -items.map(passBookExcess).filter((x) => x < 0).reduce((a, b) => a + b, 0);
      const total = q.answer.find((r) => r.subtotal)?.cells;
      expect(total, `seed ${seed}`).toEqual([plus, minus]);
      expect(q.answer.at(-1), `seed ${seed}`).toEqual({ label: 'Balance as per Pass Book', cells: [plus - minus, null] });
    }
  });

  it('every statement: the Total row sums its columns and the last line is Plus less Minus in the column of its sign', () => {
    const statements = ['A07.format-brs-starter', 'A07.format-brs-from-cash-book', 'A07.format-brs-from-pass-book', 'A07.format-brs-overdraft-pass-book', 'A07.format-brs-overdraft-cash-book', 'A07.format-brs-exam', 'A07.format-brs-after-adjustment'];
    for (const id of statements) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = build<FormatQuestion>(id, seed);
        const body = q.answer.slice(0, -2);
        const P = body.reduce((s, r) => s + (r.cells[0] ?? 0), 0);
        const M = body.reduce((s, r) => s + (r.cells[1] ?? 0), 0);
        expect(q.answer.at(-2)?.cells, `${id} ${seed}`).toEqual([P, M]);
        const last = q.answer.at(-1);
        expect(last?.cells, `${id} ${seed}`).toEqual(P >= M ? [P - M, null] : [null, M - P]);
        expect(last?.label.startsWith(P >= M ? 'Balance as per' : 'Overdraft as per'), `${id} ${seed}`).toBe(true);
        expect(body.every((r) => (r.cells[0] === null) !== (r.cells[1] === null)), `${id} ${seed}`).toBe(true);
      }
    }
  });

  it('a statement that starts from an overdraft keeps the overdraft in the Minus column and ends in an overdraft', () => {
    for (const id of ['A07.format-brs-overdraft-pass-book', 'A07.format-brs-overdraft-cash-book']) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = build<FormatQuestion>(id, seed);
        expect(q.answer[0]?.label.startsWith('Overdraft as per'), id).toBe(true);
        expect(q.answer[0]?.cells[0], id).toBeNull();
        expect(q.answer.at(-1)?.label.startsWith('Overdraft as per'), id).toBe(true);
        expect(q.errors.find((e) => e.key === true)?.value, id).toBe(q.answer.at(-1)?.label);
      }
    }
  });

  it('starting from the pass book reverses the columns of a cash-book start', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<FormatQuestion>('A07.format-brs-from-pass-book', seed);
      const items = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r[1] ?? '');
      for (const text of items) {
        const read = readItem(text);
        if (read === null) throw new Error(text);
        const row = q.answer.find((r) => r.label === read.label);
        // From the pass book, an item that makes the pass book higher is deducted.
        expect(row?.cells[read.bank - read.cb > 0 ? 1 : 0], text).toBe(Math.abs(read.bank - read.cb));
      }
    }
  });

  it('the adjusted cash book takes only the items the cash book records or corrects, and balances', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<FormatQuestion>('A07.format-adjusted-cash-book', seed);
      const labels = q.answer.map((r) => r.label);
      expect(labels.some((l) => /presented|not credited|by the bank$/i.test(l)), `seed ${seed}`).toBe(false);
      const total = q.answer.at(-1)?.cells ?? [];
      expect(total[0], `seed ${seed}`).toBe(total[1]);
      const dr = q.answer.slice(0, -1).reduce((s, r) => s + (r.cells[0] ?? 0), 0);
      expect(dr).toBe(total[0]);
      expect(q.answer.every((r) => r.subtotal === true || r.label.startsWith('To ') === (r.cells[0] !== null)), `seed ${seed}`).toBe(true);
    }
  });

  it('the exam set links up: the statement starts from the balance the adjusted cash book carries down', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<SetQuestion>('A07.set-adjusted-cash-book-and-brs', seed);
      expect(q.marks).toBe(10);
      const [acb, brs] = q.items as FormatQuestion[];
      const closing = acb?.answer.find((r) => /Balance c\/d/.test(r.label));
      const opening = brs?.answer[0];
      expect(opening?.given).toBeUndefined();
      expect(Math.max(opening?.cells[0] ?? 0, opening?.cells[1] ?? 0), `seed ${seed}`).toBe(Math.max(closing?.cells[0] ?? 0, closing?.cells[1] ?? 0));
      expect((q.prompt.tables?.[0]?.rows.length ?? 0)).toBeGreaterThanOrEqual(8);
    }
  });

  it('the exam-size statement lists 8 to 10 items within 25 rows for 10 marks', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<FormatQuestion>('A07.format-brs-exam', seed);
      const n = q.prompt.tables?.[0]?.rows.length ?? 0;
      expect(n).toBeGreaterThanOrEqual(8);
      expect(n).toBeLessThanOrEqual(10);
      expect(q.answer.length).toBeLessThanOrEqual(25);
      expect(q.marks).toBe(10);
    }
  });

  it('the missing figure, seeds 1 to 10, worked by hand: the gap left after the known items', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const q = build<NumericQuestion>('A07.missing-figure', seed);
      const cb = start(q.prompt.text);
      const pb = Number((/same date the pass book showed a credit balance of ₹ ([\d,]+)/.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => r[1] ?? '');
      const unknown = rows.find((t) => amounts(t).length === 0) ?? '';
      const known = rows.filter((t) => t !== unknown).reduce((s, t) => {
        const r = readItem(t);
        return s + ((r?.bank ?? 0) - (r?.cb ?? 0));
      }, 0);
      const left = pb - cb - known;
      expect(q.answer, `seed ${seed}`).toBe(/issued/.test(unknown) ? left : -left);
    }
  });

  it('one-item questions: the key option is the balance moved the wrong way', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<McqQuestion>('A07.mcq-one-item-from-cash-book', seed);
      const s = start(q.prompt.text);
      const right = amounts(q.options.find((o) => o.id === q.answer)?.text ?? '')[0] ?? NaN;
      const key = q.errors.find((e) => e.key === true);
      const keyText = q.options.find((o) => o.id === key?.value)?.text ?? '';
      expect(amounts(keyText)[0], `seed ${seed}`).toBe(2 * s - right);
    }
  });

  it('the other book’s side is the mirror of the starting side', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<McqQuestion>('A07.mcq-other-book-side', seed);
      const text = q.options.find((o) => o.id === q.answer)?.text ?? '';
      const s = start(q.prompt.text);
      const fromCash = /cash book of/.test(q.prompt.text);
      // Cash book debit (favourable) is a pass book credit; an overdraft is the reverse.
      const expected = fromCash === s >= 0 ? 'Credit' : 'Debit';
      expect(text.startsWith(expected), `seed ${seed}: ${text}`).toBe(true);
    }
  });

  it('the pass book entry debits the bank for money in and credits it for money out', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<EntryQuestion>('A07.entry-pass-book-item', seed);
      const text = q.prompt.tables?.[0]?.rows[0]?.[1] ?? '';
      const bank = q.answer.find((l) => l.account === 'Bank A/c');
      const moneyIn = /interest|dividend|directly into|bank transfer/i.test(text);
      expect(bank?.side, text).toBe(moneyIn ? 'dr' : 'cr');
      expect(bank?.amount, text).toBe(amounts(text)[0]);
    }
  });

  it('format answers can be marked correct with their own rows', () => {
    for (const t of templates.filter((x) => x.kind === 'format' || x.kind === 'set')) {
      const q = buildQuestion(t, 5).question;
      const formats = q.kind === 'set' ? (q.items as FormatQuestion[]) : [q as FormatQuestion];
      for (const f of formats) {
        const r = mark(f, { kind: 'format', rows: f.answer.map((x) => ({ label: x.label, cells: x.cells })) });
        expect(r.correct, t.id).toBe(true);
      }
    }
  });

  it('no learner-facing text names a source or an older treatment', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|\bedition\b/i);
        }
      }
    }
  });
});
