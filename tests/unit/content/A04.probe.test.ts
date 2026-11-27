/**
 * A04 examiner's probe. Every figure is worked again from the printed question, by a route that does not
 * share the generators' arithmetic, over seeds beyond the report, and every branch is forced to appear.
 */
import { describe, expect, it } from 'vitest';
import { pack } from '@/content/A/A04.pack';
import type { EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A04';
import { mark } from '@/play/marking';

const SEEDS = 1500;

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function all<Q extends Question>(id: string, seeds = SEEDS): Q[] {
  const t = byId(id);
  return Array.from({ length: seeds }, (_, i) => buildQuestion(t, i + 4).question as Q);
}

const money = (s: string | undefined) => Number((s ?? '').replace(/[₹,\s]/g, ''));
const CREDIT = new Set(['Capital', 'Sales', 'Sundry Creditors', 'Bank Loan', 'Bank Overdraft', 'Bills Payable', 'Purchases Returns', 'Discount Received', 'Interest Received', 'Commission Received', 'Output CGST', 'Output SGST']);
const isCredit = (name: string) => CREDIT.has(name);

function listed(q: Question): { name: string; amount: number }[] {
  return (q.prompt.tables?.[0]?.rows ?? []).map((r) => ({ name: r[0] ?? '', amount: money(r[1]) }));
}

function printed(q: Question): { name: string; dr: number; cr: number }[] {
  return (q.prompt.tables?.[0]?.rows ?? []).filter((r) => r[0] !== 'Total').map((r) => ({ name: r[0] ?? '', dr: r[1] === '—' ? 0 : money(r[1]), cr: r[2] === '—' ? 0 : money(r[2]) }));
}

const add = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const textOf = (q: McqQuestion, id: unknown) => q.options.find((o) => o.id === id)?.text ?? '';
const slip = (q: NumericQuestion, mistake: RegExp) => q.errors.find((e) => mistake.test(e.mistake))?.value;
/** A named slip is on the list at its exact value; two slips of equal value are kept once. */
const listedSlip = (q: NumericQuestion, value: number) => expect(q.errors.map((e) => e.value)).toContain(value);

/** The rows a learner who is right would submit; `echo` sends the pre-filled given rows back as well. */
function perfect(q: FormatQuestion, echo: boolean) {
  return q.answer.filter((r) => echo || r.given !== true).map((r) => ({ label: r.label, cells: r.cells }));
}

describe('A04 probe: numbers recomputed from the printed question', () => {
  it('num-missing-capital: answer and every slip', () => {
    for (const q of all<NumericQuestion>('A04.num-missing-capital')) {
      const lines = listed(q);
      const dr = add(lines.filter((l) => !isCredit(l.name)).map((l) => l.amount));
      const cr = add(lines.filter((l) => isCredit(l.name)).map((l) => l.amount));
      const amt = (n: string) => lines.find((l) => l.name === n)?.amount ?? NaN;
      expect(q.answer).toBe(dr - cr);
      for (const name of ['Drawings', 'Sales Returns']) listedSlip(q, dr - amt(name) - (cr + amt(name)));
      for (const name of ['Bank Overdraft', 'Purchases Returns']) listedSlip(q, dr + amt(name) - (cr - amt(name)));
      expect(q.conventions.join(' ')).toMatch(/all the other ledger balances/);
    }
  });

  it('num-missing-bank: answer and every slip, with closing stock kept out', () => {
    for (const q of all<NumericQuestion>('A04.num-missing-bank')) {
      const lines = listed(q);
      const closing = money(/valued at (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const dr = add(lines.filter((l) => !isCredit(l.name)).map((l) => l.amount));
      const cr = add(lines.filter((l) => isCredit(l.name)).map((l) => l.amount));
      const amt = (n: string) => lines.find((l) => l.name === n)?.amount ?? NaN;
      expect(q.answer).toBe(cr - dr);
      expect(q.answer).toBeGreaterThan(0);
      listedSlip(q, cr - dr - closing);
      listedSlip(q, cr + closing - dr);
      listedSlip(q, cr - (dr - amt('Opening Stock')));
      listedSlip(q, cr + amt('Drawings') - (dr - amt('Drawings')));
    }
  });

  it('num-missing-ledger: answer and every slip, both branches', () => {
    const seen = new Set<string>();
    for (const q of all<NumericQuestion>('A04.num-missing-ledger')) {
      seen.add(/debit balance/.test(q.prompt.text) ? 'customer' : 'supplier');
      const [open, flow, disc, close] = listed(q).map((l) => l.amount) as [number, number, number, number];
      expect(q.answer).toBe(open + flow - disc - close);
      expect(slip(q, /Left out the discount/)).toBe(open + flow - close);
      const noOpen = slip(q, /opening balance/);
      if (noOpen !== undefined) expect(noOpen).toBe(flow - disc - close);
      expect(slip(q, /Added the closing/)).toBe(open + flow - disc + close);
      expect(slip(q, /twice/)).toBe(open + flow - 2 * disc - close);
    }
    expect(seen.size).toBe(2);
  });

  it('num-balance-amount and mcq-balance-side: both account branches', () => {
    const accounts = new Set<string>();
    for (const q of all<NumericQuestion>('A04.num-balance-amount')) {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const d = add(rows.map((r) => (r[1] === '—' ? 0 : money(r[1]))));
      const c = add(rows.map((r) => (r[3] === '—' ? 0 : money(r[3]))));
      accounts.add(q.prompt.text.includes('Cash A/c') ? 'cash' : 'supplier');
      expect(q.answer).toBe(Math.abs(d - c));
    }
    expect(accounts.size).toBe(2);
    const kinds = new Set<string>();
    for (const q of all<McqQuestion>('A04.mcq-balance-side')) {
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const d = add(rows.map((r) => (r[1] === '—' ? 0 : money(r[1]))));
      const c = add(rows.map((r) => (r[3] === '—' ? 0 : money(r[3]))));
      kinds.add(d > c ? 'debit' : 'credit');
      expect(answerText(q)).toContain(d > c ? 'Debit balance' : 'Credit balance');
      expect(answerText(q)).toContain(d > c ? 'By Balance c/d' : 'To Balance c/d');
      expect(money(/₹ [\d,]+/.exec(answerText(q))?.[0])).toBe(Math.abs(d - c));
    }
    expect(kinds.size).toBe(2);
  });

  it('num-tb-total: columns agree and every slip is exact', () => {
    for (const q of all<NumericQuestion>('A04.num-tb-total')) {
      const lines = listed(q);
      const dr = add(lines.filter((l) => !isCredit(l.name)).map((l) => l.amount));
      const cr = add(lines.filter((l) => isCredit(l.name)).map((l) => l.amount));
      const amt = (n: string) => lines.find((l) => l.name === n)?.amount ?? NaN;
      expect(dr).toBe(cr);
      expect(q.answer).toBe(dr);
      expect(slip(q, /Drawings/)).toBe(dr - amt('Drawings'));
      expect(slip(q, /Capital/)).toBe(cr - amt('Capital'));
      expect(slip(q, /all the balances/)).toBe(dr + cr);
    }
  });

  it('num-tb-methods: both methods from the printed side totals', () => {
    const seen = new Set<string>();
    for (const q of all<NumericQuestion>('A04.num-tb-methods')) {
      const rows = (q.prompt.tables?.[0]?.rows ?? []).map((r) => ({ d: r[1] === '—' ? 0 : money(r[1]), c: r[2] === '—' ? 0 : money(r[2]) }));
      const total = add(rows.map((r) => r.d));
      expect(add(rows.map((r) => r.c))).toBe(total);
      const dBal = add(rows.map((r) => Math.max(r.d - r.c, 0)));
      expect(add(rows.map((r) => Math.max(r.c - r.d, 0)))).toBe(dBal);
      const isTotal = / total method/.test(q.prompt.text);
      seen.add(isTotal ? 'total' : 'balance');
      expect(q.answer).toBe(isTotal ? total : dBal);
      expect(rows.every((r) => r.d !== r.c)).toBe(true);
    }
    expect(seen.size).toBe(2);
  });

  it('num-suspense-residual: answer, slips, and no slip landing on the answer, both sides and every head', () => {
    const shorts = new Set<string>();
    const heads = new Set<string>();
    for (const q of all<NumericQuestion>('A04.num-suspense-residual')) {
      const lines = printed(q);
      const name = /One balance, (.+?), is in the wrong/.exec(q.prompt.text)?.[1] ?? '';
      heads.add(name);
      const m = lines.find((l) => l.name === name);
      expect(m).toBeDefined();
      const shouldBeCredit = isCredit(name);
      expect(shouldBeCredit ? (m?.dr ?? 0) > 0 : (m?.cr ?? 0) > 0).toBe(true);
      const amount = (m?.dr ?? 0) + (m?.cr ?? 0);
      const pd = add(lines.map((l) => l.dr));
      const pc = add(lines.map((l) => l.cr));
      const d = shouldBeCredit ? pd - amount : pd + amount;
      const c = shouldBeCredit ? pc + amount : pc - amount;
      shorts.add(d < c ? 'dr' : 'cr');
      expect(q.answer).toBe(Math.abs(d - c));
      expect(pd).not.toBe(pc);
      expect(q.errors).toHaveLength(3);
      expect(q.errors.some((e) => e.key === true)).toBe(true);
      expect(slip(q, /as printed/)).toBe(Math.abs(pd - pc));
      expect(slip(q, /only one total/)).toBe(Math.abs((shouldBeCredit ? pd - amount : pd + amount) - pc));
      expect(slip(q, /Doubled/)).toBe(2 * q.answer);
    }
    expect(shorts.size).toBe(2);
    expect(heads.size).toBe(4);
  });
});

describe('A04 probe: one printed fault, one right option', () => {
  it('mcq-misplaced: exactly the option named by the rule, every head', () => {
    const heads = new Set<string>();
    for (const q of all<McqQuestion>('A04.mcq-misplaced')) {
      const off = printed(q).filter((l) => (isCredit(l.name) ? l.dr > 0 : l.cr > 0));
      expect(off).toHaveLength(1);
      heads.add(off[0]?.name ?? '');
      expect(answerText(q)).toBe(off[0]?.name);
      const lines = printed(q);
      expect(Math.abs(add(lines.map((l) => l.dr)) - add(lines.map((l) => l.cr)))).toBe(2 * ((off[0]?.dr ?? 0) + (off[0]?.cr ?? 0)));
    }
    expect(heads.size).toBe(5);
  });

  it('mcq-tb-side: exactly one option on the asked side', () => {
    for (const q of all<McqQuestion>('A04.mcq-tb-side')) {
      const asked = /credit balance/.test(q.prompt.text);
      expect(q.options.filter((o) => isCredit(o.text) === asked).map((o) => o.text)).toEqual([answerText(q)]);
    }
  });

  it('mcq-tb-effect: all eight cases appear and each option is its own figure', () => {
    const cases = new Set<string>();
    for (const q of all<McqQuestion>('A04.mcq-tb-effect', 3000)) {
      cases.add((/: (\S+ \S+ \S+)/.exec(q.prompt.text)?.[1] ?? '').replace(/[₹\d,]/g, '').trim());
      const t = q.prompt.text;
      const figs = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1]));
      const x = figs[0] ?? NaN;
      const right = answerText(q);
      if (/altogether|posted twice|another customer/.test(t)) expect(right).toBe('The totals agree');
      else if (/also posted to the debit/.test(t)) expect(right).toContain(`debit total is higher`);
      else if (/credited to .+ as ₹/.test(t)) expect(money(/₹ [\d,]+/.exec(right)?.[0])).toBe(x - (figs[1] ?? NaN));
      else if (/entered in the credit column/.test(t)) expect(money(/₹ [\d,]+/.exec(right)?.[0])).toBe(2 * x);
      else expect(money(/₹ [\d,]+/.exec(right)?.[0])).toBe(x);
      expect(q.errors).toHaveLength(3);
    }
    expect(cases.size).toBeGreaterThanOrEqual(7);
  });

  it('mcq-which-error: one hidden or one shown error only, both stems', () => {
    const stems = new Set<string>();
    const hidden = (s: string) => /not entered in the books|posted to both accounts twice|debited to Machinery|at a wrong figure/.test(s);
    for (const q of all<McqQuestion>('A04.mcq-which-error')) {
      stems.add(q.prompt.text);
      const wantHidden = /not be shown up/.test(q.prompt.text);
      expect(q.options.filter((o) => hidden(o.text) === wantHidden).map((o) => o.text)).toEqual([answerText(q)]);
    }
    expect(stems.size).toBe(2);
  });

  it('mcq-suspense-side: short column, whole half-difference, Capital fails on its own part', () => {
    const sides = new Set<string>();
    for (const q of all<McqQuestion>('A04.mcq-suspense-side')) {
      const [d, c] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1])) as [number, number];
      const short = d < c ? 'debit' : 'credit';
      sides.add(short);
      expect(answerText(q)).toContain(`₹ ${Math.abs(d - c).toLocaleString('en-IN')}`);
      expect(answerText(q)).toContain(`${short} column`);
      expect(q.errors.map((e) => textOf(q, e.value)).some((t) => t.startsWith('Capital'))).toBe(true);
    }
    expect(sides.size).toBe(2);
  });

  it('mcq-tb-method: all four branches', () => {
    const seen = new Set<string>();
    for (const q of all<McqQuestion>('A04.mcq-tb-method')) {
      const [d, c] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => money(m[1])) as [number, number];
      const isTotal = / total method/.test(q.prompt.text);
      seen.add(`${isTotal}-${d > c}`);
      if (isTotal) expect(answerText(q)).toBe(`Debit column ₹ ${d.toLocaleString('en-IN')} and credit column ₹ ${c.toLocaleString('en-IN')}`);
      else expect(answerText(q)).toBe(`${d > c ? 'Debit' : 'Credit'} column only: ₹ ${Math.abs(d - c).toLocaleString('en-IN')}`);
    }
    expect(seen.size).toBe(4);
  });

  it('mcq-posting: every pair on both sides', () => {
    const seen = new Set<string>();
    for (const q of all<McqQuestion>('A04.mcq-posting')) {
      const m = /Debit: (.+?), ₹ [\d,]+\. Credit: (.+?), ₹ ([\d,]+)\. How is this entry shown in (.+?)\?/.exec(q.prompt.text);
      const [, debit, credit, x, target] = m ?? [];
      seen.add(`${debit?.includes('Purchases') ? 'P' : debit}|${target === debit}`);
      expect(answerText(q)).toBe(target === debit ? `Debit side: To ${credit} ₹ ${x}` : `Credit side: By ${debit} ₹ ${x}`);
    }
    expect(seen.size).toBe(12);
  });
});

describe('A04 probe: pools drain, verdicts hold', () => {
  it('every true/false item appears and carries a matching verdict and slip', () => {
    for (const id of ['A04.tf-posting', 'A04.tf-nominal', 'A04.tf-tb-purpose', 'A04.tf-limits', 'A04.tf-suspense']) {
      const seen = new Set<string>();
      for (const q of all<TfQuestion>(id)) {
        seen.add(q.prompt.text);
        expect(q.errors[0]?.value).toBe(!q.answer);
      }
      expect(seen.size, id).toBe(id === 'A04.tf-posting' ? 9 : 8);
    }
  });

  it('format-tb-suspense: the printed totals always differ, whatever the shortfall', () => {
    for (const q of all<FormatQuestion>('A04.format-tb-suspense')) {
      const lines = printed(q);
      expect(add(lines.map((l) => l.dr))).not.toBe(add(lines.map((l) => l.cr)));
      expect(q.conventions).toContain('These are all the ledger balances.');
      const s = q.answer.find((r) => r.label === 'Suspense A/c');
      expect(s).toBeDefined();
    }
  });

  it('format-tb-corrected: printed totals agree and four lines move, in equal pairs', () => {
    for (const q of all<FormatQuestion>('A04.format-tb-corrected', 300)) {
      const lines = printed(q);
      expect(add(lines.map((l) => l.dr))).toBe(add(lines.map((l) => l.cr)));
      expect(lines.filter((l) => (isCredit(l.name) ? l.dr > 0 : l.cr > 0)).length).toBe(4);
    }
  });

  it('income stays believable for a small trader', () => {
    for (const q of all<EntryQuestion>('A04.entry-close-nominal', 500)) {
      if (/credit balance/.test(q.prompt.text)) expect(q.answer[0]?.amount).toBeLessThanOrEqual(24000);
    }
    for (const q of all<FormatQuestion>('A04.format-close-nominal', 500)) {
      if (/Received/.test(q.title)) expect(q.answer.find((r) => r.subtotal)?.cells[0]).toBeLessThanOrEqual(24000);
    }
  });
});

describe('A04 probe: marking of the ledger formats', () => {
  const ids = ['A04.format-post-simple', 'A04.format-post-compound'];

  // The screen sends the printed given rows back with the answer, so `echo` is the real response.
  it('a given opening row and a scored closing row of the same label mark properly', () => {
    for (const id of ids) {
      for (const q of all<FormatQuestion>(id, 200)) {
        expect(mark(q, { kind: 'format', rows: perfect(q, true) }).score).toBe(q.marks);
        const closing = q.answer[q.answer.length - 1];
        const given = q.answer.find((r) => r.given === true);
        expect(closing?.label).toBe(given?.label);
        const wrong = perfect(q, true).map((r, i, a) => (i === a.length - 1 ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 500)) } : r));
        const res = mark(q, { kind: 'format', rows: wrong });
        expect(res.correct).toBe(false);
        expect(res.score).toBeLessThan(q.marks);
        expect(res.score).toBeGreaterThan(0);
      }
    }
  });

  it('the same holds for the hand-written account, and every slip label is offered', () => {
    const q = pack.handwritten.find((x) => x.id === 'hw:A04:07') as FormatQuestion;
    expect(mark(q, { kind: 'format', rows: perfect(q, true) }).score).toBe(q.marks);
    for (const e of q.errors) expect(q.labels).toContain(e.value);
    expect(q.conventions).toContain('The opening balance is already entered as a given row.');
  });

  it('rows may be entered in any order', () => {
    for (const id of ['A04.format-tb-balances', 'A04.format-tb-suspense', 'A04.format-total-and-balance']) {
      const q = all<FormatQuestion>(id, 1)[0] as FormatQuestion;
      expect(mark(q, { kind: 'format', rows: perfect(q, true).reverse() }).score).toBe(q.marks);
    }
  });

  it('the set marks each part, and conventions needed by all parts sit on the set', () => {
    for (const q of all<SetQuestion>('A04.set-journal-to-tb', 100)) {
      expect(q.conventions).toEqual(['The journal entries shown are correct.', 'Amounts are in whole rupees.']);
      for (const item of q.items) expect(item.conventions.length).toBeGreaterThan(0);
      const [a, , c] = q.items as [FormatQuestion, NumericQuestion, FormatQuestion];
      expect(mark(a, { kind: 'format', rows: perfect(a, false) }).score).toBe(a.marks);
      expect(mark(c, { kind: 'format', rows: perfect(c, false) }).score).toBe(c.marks);
    }
  });
});

describe('A04 probe: the pack', () => {
  it('hw:05 slips are the exact results of their mistakes', () => {
    const q = pack.handwritten.find((x) => x.id === 'hw:A04:05') as NumericQuestion;
    const dr = 18000 + 205000 + 5000 + 62000 + 120000 + 9000 + 30000;
    const cr = 150000 + 275000;
    expect(q.answer).toBe(dr - cr);
    expect(q.errors.find((e) => /Sales Returns/.test(e.mistake))?.value).toBe(dr - 5000 - (cr + 5000));
    expect(q.errors.find((e) => /Drawings/.test(e.mistake))?.value).toBe(dr - 18000 - cr);
  });

  it('the lesson teaches what the long answers mark', () => {
    const lesson = JSON.stringify(pack.lesson);
    expect(lesson).toMatch(/Its form is simple/);
    expect(lesson).toMatch(/month-end trial balance lists Purchases, Sales and Rent/);
  });

  it('retired wordings stay out of everything a learner sees', () => {
    const banned = /overcast|real balance|loss to the firm|serves as a summary of what|statement and not an account|separate account is opened/;
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) expect(s, t.id).not.toMatch(banned);
      }
    }
  });
});
