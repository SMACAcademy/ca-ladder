import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A10';
import { MONTH_END_CASE_COUNT } from '@/generators/A/A10.dates';
import {
  ALL_NAMES,
  addDays,
  addMonths,
  addMonthsOverflow,
  fmt,
  fromOrdinal,
  monthsLaterB,
  ordinal,
  parseDate,
  weekday,
  weekdayB,
  type Ymd,
} from '@/generators/A/A10.shared';
import { makeRng } from '@/generators/rng';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();
const CONCEPTS = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const cell = (q: Question, label: string, t = 0) => q.prompt.tables?.[t]?.rows.find((r) => r[0] === label)?.[1];
const amt = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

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
      const at = q.answer.findIndex((r) => !r.given && !r.subtotal);
      return { ...q, answer: q.answer.map((r, i) => (i === at ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1000)) } : r)) };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A10 date routes', () => {
  it('route A (JavaScript dates) and route B (day counting) agree on every day from 2023 to 2028', () => {
    for (let n = ordinal({ y: 2023, m: 1, d: 1 }); n <= ordinal({ y: 2028, m: 12, d: 31 }); n++) {
      const x = fromOrdinal(n);
      expect(weekday(x)).toBe(weekdayB(x));
      expect(ordinal(addDays(x, 63))).toBe(n + 63);
      for (const k of [1, 2, 3, 4, 5, 6]) expect(addMonths(x, k)).toEqual(monthsLaterB(x, k));
    }
  });

  it('known dates', () => {
    const d = (y: number, m: number, day: number): Ymd => ({ y, m, d: day });
    expect(weekdayB(d(1900, 1, 1))).toBe(1);
    expect(weekday(d(2026, 4, 17))).toBe(5);
    expect(fmt(addMonths(d(2026, 1, 31), 1))).toBe('28 February 2026');
    expect(fmt(addMonths(d(2024, 1, 31), 1))).toBe('29 February 2024');
    expect(fmt(addMonthsOverflow(d(2026, 1, 31), 1))).toBe('3 March 2026');
    expect(fmt(addDays(d(2026, 3, 10), 63))).toBe('12 May 2026');
    expect(fmt(addDays(d(2026, 1, 25), 48))).toBe('14 March 2026');
    expect(parseDate('due on 7 February 2027.')).toEqual(d(2027, 2, 7));
    expect(MONTH_END_CASE_COUNT).toBeGreaterThan(50);
    expect(ALL_NAMES.every((n) => !n.endsWith('.'))).toBe(true);
  });
});

describe('A10 bills generators', () => {
  it('has at least 30 templates, unique ids, known concepts, every kind', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const t of templates) {
      expect(t.topicId).toBe('A10');
      expect(CONCEPTS.has(t.conceptId), t.id).toBe(true);
    }
    for (const c of CONCEPTS) expect(templates.some((t) => t.conceptId === c), c).toBe(true);
    for (const k of ['mcq', 'tf', 'numeric', 'entry', 'format', 'set', 'long'] as const) expect(templates.some((t) => t.kind === k), k).toBe(true);
    for (const d of ['easy', 'medium', 'complex'] as const) expect(templates.filter((t) => t.difficulty === d).length, d).toBeGreaterThanOrEqual(6);
  });

  it('all A10 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 15)).toEqual([]);
  }, 120_000);

  it('verify rejects a tampered answer for every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q as never), `${t.id} ${seed}`).toBe(true);
        expect(t.verify(tampered(q) as never), `${t.id} ${seed} tampered`).toBe(false);
      }
    }
  });

  it('hand-checked: a months-after-date bill is due on the matching date plus three days', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const q = build<McqQuestion>('A10.mcq-due-date-months', seed);
      const drawn = parseDate(cell(q, 'Date of the bill')) as Ymd;
      const n = amt(cell(q, 'Term'));
      // By hand: same day number n months on (days here are 1 to 28), then three more days.
      const months = drawn.m - 1 + n;
      const end: Ymd = { y: drawn.y + Math.floor(months / 12), m: (months % 12) + 1, d: drawn.d };
      expect(answerText(q)).toBe(fmt(fromOrdinal(ordinal(end) + 3)));
      expect(q.errors.find((e) => e.key)?.mistake).toMatch(/days of grace/);
    }
  });

  it('hand-checked: an after-sight bill runs from acceptance', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<McqQuestion>('A10.mcq-due-date-after-sight', seed);
      const accepted = parseDate(cell(q, 'Date of acceptance')) as Ymd;
      const term = cell(q, 'Term') ?? '';
      const n = amt(term);
      const end = term.includes('month') ? monthsLaterB(accepted, n) : fromOrdinal(ordinal(accepted) + n);
      expect(answerText(q)).toBe(fmt(fromOrdinal(ordinal(end) + 3)));
    }
  });

  it('the holiday template serves all three holiday cases and always lands on a business day', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<McqQuestion>('A10.mcq-due-date-holiday', seed);
      const cal = q.prompt.tables?.[1]?.rows ?? [];
      const row = cal.find((r) => r[0] === answerText(q));
      expect(row?.[2], `seed ${seed}`).toBe('Business day');
      for (const r of cal) if (r[2] !== 'Business day') seen.add(r[2] as string);
      const key = q.errors.find((e) => e.key);
      expect(key?.mistake).toMatch(/Moved the due date to the (next|preceding) business day/);
    }
    expect([...seen].sort()).toEqual(['Emergency holiday declared by the Government', 'Public holiday', 'Public holiday (Sunday)']);
  });

  it('hand-checked: discount, renewal, rebate, insolvency and accommodation figures', () => {
    const d = build<NumericQuestion>('A10.discount-on-bill', 4);
    const drawn = parseDate(cell(d, 'Date of the bill')) as Ymd;
    const disc = parseDate(cell(d, 'Date of discounting')) as Ymd;
    const left = amt(cell(d, 'Term')) - (disc.y * 12 + disc.m - drawn.y * 12 - drawn.m);
    expect(d.answer).toBe((amt(cell(d, 'Amount of the bill')) * amt(cell(d, 'Rate of discount')) * left) / 1200);

    const ri = build<NumericQuestion>('A10.renewal-interest', 4);
    expect(ri.answer).toBe(((amt(cell(ri, 'Amount of the old bill')) - amt(cell(ri, 'Cash paid by the acceptor'))) * amt(cell(ri, 'Rate of interest')) * amt(cell(ri, 'Term of the new bill'))) / 1200);

    const ins = build<NumericQuestion>('A10.insolvency-bad-debts', 4);
    const due = amt(cell(ins, 'Amount of the bill')) + amt(cell(ins, 'Noting charges paid by the drawer'));
    expect(ins.answer).toBe(due - (due * amt(cell(ins, 'First and final dividend'))) / 100);

    const rd = build<NumericQuestion>('A10.rebate-days', 4);
    const dueDate = fromOrdinal(ordinal(monthsLaterB(parseDate(cell(rd, 'Date of the bill')) as Ymd, amt(cell(rd, 'Term')))) + 3);
    const days = ordinal(dueDate) - ordinal(parseDate(cell(rd, 'Date of retirement')) as Ymd);
    expect(rd.answer).toBe(Math.round((amt(cell(rd, 'Amount of the bill')) * amt(cell(rd, 'Rate of rebate')) * days) / 36500));
    expect(rd.errors.find((e) => e.key)?.value).toBe(Math.round((amt(cell(rd, 'Amount of the bill')) * amt(cell(rd, 'Rate of rebate')) * (days - 3)) / 36500));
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

  it('entry templates with two sets of books serve both over 60 seeds', () => {
    for (const id of ['A10.entry-dishonour-endorsed', 'A10.entry-renewal-new-bill', 'A10.entry-retirement', 'A10.entry-insolvency', 'A10.entry-collection']) {
      const seen = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = build<EntryQuestion>(id, seed);
        seen.add(q.answer.map((l) => `${l.account.replace(/^.* A\/c$/, (a) => (/^(Bills|Bank|Cash|Rebate|Bad|Deficiency|Noting|Discount|Interest)/.test(a) ? a : 'Party'))}:${l.side}`).join(','));
      }
      expect(seen.size, id).toBeGreaterThanOrEqual(2);
    }
  });

  it('true/false templates give both verdicts, true on 35% to 65% of 300 seeds', () => {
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

  it('the renewal set: ten one-mark entries, the new bill equals amount less cash plus interest', () => {
    for (const seed of [1, 2, 3]) {
      const q = build<SetQuestion>('A10.set-renewal-two-books', seed);
      expect(q.items).toHaveLength(10);
      expect(q.items.every((i) => i.marks === 1)).toBe(true);
      const a = amt(cell(q, 'Amount of the old bill'));
      const c = amt(cell(q, 'Cash paid by the acceptor'));
      const fresh = Math.round((a - c) * (1 + (amt(cell(q, 'Rate of interest')) * amt(cell(q, 'Term of the new bill'))) / 1200));
      const item5 = q.items[4] as EntryQuestion;
      const item10 = q.items[9] as EntryQuestion;
      expect(item5.answer.find((l) => l.side === 'dr')?.amount).toBe(fresh);
      expect(item10.answer.find((l) => l.side === 'cr')?.amount).toBe(fresh);
      expect(mark(q, { kind: 'set', items: q.items.map((i) => ({ kind: 'entry', lines: (i as EntryQuestion).answer })) }).score).toBe(10);
    }
  });

  it('the Bills Receivable Account balances and ignores the endorsed bill dishonoured', () => {
    for (const seed of [1, 2, 3, 4]) {
      const q = build<FormatQuestion>('A10.format-bills-receivable-account', seed);
      const total = q.answer.find((r) => r.subtotal)?.cells[0];
      expect(total).toBe(amt(cell(q, 'Bills in hand at the start of the month')) + amt(cell(q, 'Bills received from customers (Bills Receivable Book total)')));
      const credits = q.answer.filter((r) => !r.subtotal).reduce((s, r) => s + (r.cells[1] ?? 0), 0);
      expect(credits).toBe(total);
      expect(q.answer.find((r) => r.label === 'By Sundry Debtors A/c')?.cells[1]).toBe(amt(cell(q, 'Bills held by the firm and dishonoured')));
      expect(mark(q, { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) }).correct).toBe(true);
    }
  });

  it('templates use only the rng they are given (same seed, same question)', () => {
    const rng = makeRng('x');
    expect(rng.int(1, 1)).toBe(1);
    for (const t of templates) expect(buildQuestion(t, 11).question).toEqual(buildQuestion(t, 11).question);
  });
});
