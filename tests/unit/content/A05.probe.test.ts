/**
 * Examiner's probe for A05. Every answer is reworked from the printed question alone, on seeds beyond
 * the report (seeds 4 to 500), and each branch a generator can take is counted, so a branch that never
 * fires fails. The house rules are also checked: every wrong entry balances, every account in a slip
 * is offered, multiple-choice options are distinct, the cash column never runs short, and the format
 * marking cannot accept a wrong side.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/A/A05';
import { mark } from '@/play/marking';

const SEEDS = Array.from({ length: 497 }, (_, i) => i + 4);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const money = (s: string | undefined) => Number((/[\d,]+/.exec((s ?? '').replace(/₹ /, ''))?.[0] ?? '').replace(/,/g, ''));
const rows = (q: Question) => q.prompt.tables?.[0]?.rows ?? [];
const pctIn = (t: string, re: RegExp) => Number(re.exec(t)?.[1]);
const total = (ls: EntryLine[], side: 'dr' | 'cr') => ls.filter((l) => l.side === side).reduce((s, l) => s + l.amount, 0);
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

function netOf(r: string[]): number {
  const rate = r[3] === 'Nil' ? 0 : pctIn(r[3] ?? '', /(\d+)%/);
  return (money(r[2]) * (100 - rate)) / 100;
}

describe('A05 house rules over every template', () => {
  it('holds counts: 36 templates, every concept with at least two', () => {
    expect(templates).toHaveLength(36);
    const perConcept = new Map<string, number>();
    for (const t of templates) perConcept.set(t.conceptId, (perConcept.get(t.conceptId) ?? 0) + 1);
    for (const n of perConcept.values()) expect(n).toBeGreaterThanOrEqual(2);
  });

  it('every wrong entry balances and names only offered accounts; MCQ options are four and distinct', () => {
    for (const t of templates) {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question;
        const items: Question[] = q.kind === 'set' ? q.items : [q];
        for (const item of items) {
          if (item.kind === 'entry') {
            expect(total(item.answer, 'dr'), item.id).toBe(total(item.answer, 'cr'));
            for (const l of item.answer) expect(item.accounts, item.id).toContain(l.account);
            for (const e of item.errors) {
              expect(total(e.value, 'dr'), `${item.id} ${e.mistake}`).toBe(total(e.value, 'cr'));
              for (const l of e.value) expect(item.accounts, `${item.id} ${e.mistake}`).toContain(l.account);
            }
          }
          if (item.kind === 'mcq') {
            expect(new Set(item.options.map((o) => o.text)).size, item.id).toBe(4);
            expect(item.errors, item.id).toHaveLength(3);
            expect(item.errors.some((e) => e.key === true), item.id).toBe(true);
          }
          if (item.kind === 'numeric' && item.errors.length > 0) {
            const vals = item.errors.map((e) => e.value);
            expect(new Set(vals).size, item.id).toBe(vals.length);
            expect(vals, item.id).not.toContain(item.answer);
          }
        }
      }
    }
  });

  it('every response equal to the answer marks full', () => {
    for (const t of templates.filter((x) => x.kind === 'format')) {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question as FormatQuestion;
        const r = mark(q, { kind: 'format', rows: q.answer.map((a) => ({ label: a.label, cells: a.cells })) });
        expect(r.correct, q.id).toBe(true);
      }
    }
  });
});

describe('A05 subsidiary books reworked from the print', () => {
  it('reaches every which-book scene and journal-proper item', () => {
    const books = new Set<string>();
    for (const seed of SEEDS) books.add(answerText(build<McqQuestion>('A05.mcq-which-book', seed)) ?? '');
    expect(books).toEqual(new Set(['Purchases Book', 'Sales Book', 'Sales Returns Book', 'Purchases Returns Book', 'Bills Receivable Book', 'Bills Payable Book', 'Cash Book', 'Journal proper']));
    const items = new Set<string>();
    for (const seed of SEEDS) {
      const a = answerText(build<McqQuestion>('A05.mcq-journal-proper', seed)) ?? '';
      items.add(a.replace(/from .*| .*insolvent/, '').slice(0, 12));
    }
    expect(items.size).toBeGreaterThanOrEqual(6);
  });

  it('posts each book total and each discount total to the right side', () => {
    const want: [RegExp, string][] = [
      [/the Purchases Book/, 'Debit Purchases A/c'],
      [/the Sales Book/, 'Credit Sales A/c'],
      [/the Sales Returns Book/, 'Debit Sales Returns A/c'],
      [/the Purchases Returns Book/, 'Credit Purchases Returns A/c'],
    ];
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A05.mcq-post-book-total', seed);
      const hit = want.find(([re]) => re.test(q.prompt.text));
      expect(answerText(q)).toBe(hit?.[1]);
      seen.add(hit?.[1] ?? '');
      for (const o of q.options) expect(o.text).toMatch(/^(Debit|Credit) (Sales|Purchases)( Returns)? A\/c$/);
      const d = build<McqQuestion>('A05.mcq-post-discount-total', seed);
      expect(answerText(d)).toBe(/debit side/.test(d.prompt.text) ? 'Debit Discount Allowed A/c' : 'Credit Discount Received A/c');
    }
    expect(seen.size).toBe(4);
  });

  it('purchases-book-net and sales-book-gst, with both GST forms', () => {
    let intra = 0;
    let inter = 0;
    for (const seed of SEEDS) {
      const p = build<NumericQuestion>('A05.purchases-book-net', seed);
      const m = /(\d+) .*? at ₹ ([\d,]+) each and (\d+) .*? at ₹ ([\d,]+) each/.exec(p.prompt.text) as RegExpExecArray;
      const gross = Number(m[1]) * money(m[2]) + Number(m[3]) * money(m[4]);
      expect(p.answer).toBe((gross * (100 - pctIn(p.prompt.text, /less (\d+)%/))) / 100);

      const s = build<NumericQuestion>('A05.sales-book-gst', seed);
      const n = /(\d+) .*? at ₹ ([\d,]+) each and (\d+) .*? at ₹ ([\d,]+) each/.exec(s.prompt.text) as RegExpExecArray;
      const g = Number(n[1]) * money(n[2]) + Number(n[3]) * money(n[4]);
      const net = (g * (100 - pctIn(s.prompt.text, /less (\d+)%/))) / 100;
      const freight = money(/freight of (₹ [\d,]+)/.exec(s.prompt.text)?.[1]);
      const isIntra = /CGST and SGST/.test(s.prompt.text);
      const rate = isIntra ? 2 * pctIn(s.prompt.text, /at (\d+)% each/) : pctIn(s.prompt.text, /IGST at (\d+)%/);
      if (isIntra) intra += 1;
      else inter += 1;
      expect(s.answer).toBe(((net + freight) * (100 + rate)) / 100);
      expect(s.errors.map((e) => e.value)).toContain(net + freight + ((g + freight) * rate) / 100);
    }
    expect(intra).toBeGreaterThan(50);
    expect(inter).toBeGreaterThan(50);
  });

  it('sales and returns totals leave out cash and assets', () => {
    for (const seed of SEEDS) {
      const s = build<NumericQuestion>('A05.sales-book-total', seed);
      const keep = rows(s).filter((r) => /on credit to/.test(r[1] ?? '') && !/printer/.test(r[1] ?? ''));
      expect(s.answer).toBe(keep.reduce((a, r) => a + netOf(r), 0));
      const q = build<NumericQuestion>('A05.returns-book-total', seed);
      const back = rows(q).filter((r) => /bought on credit/.test(r[1] ?? '') && !/photocopier/.test(r[1] ?? ''));
      expect(back).toHaveLength(2);
      expect(q.answer).toBe(back.reduce((a, r) => a + netOf(r), 0));
      const f = build<FormatQuestion>('A05.format-purchases-book', seed);
      const buy = rows(f).filter((r) => /^Bought (?!a photocopier).* on credit/.test(r[1] ?? ''));
      expect(f.answer.find((r) => r.label === 'Total')?.cells[2]).toBe(buy.reduce((a, r) => a + netOf(r), 0));
    }
  });

  it('entry-post-returns takes both directions; the set adds up from its table', () => {
    let inward = 0;
    let outward = 0;
    for (const seed of SEEDS) {
      const q = build<EntryQuestion>('A05.entry-post-returns', seed);
      if (/Sales Returns Book/.test(q.prompt.text)) {
        inward += 1;
        expect(q.answer.find((l) => l.side === 'dr')?.account).toBe('Sales Returns A/c');
      } else {
        outward += 1;
        expect(q.answer.find((l) => l.side === 'cr')?.account).toBe('Purchases Returns A/c');
      }
      const s = build<SetQuestion>('A05.set-month-books', seed);
      const t = rows(s);
      const sum = (re: RegExp) => t.filter((r) => re.test(r[1] ?? '')).reduce((a, r) => a + money(r[2]), 0);
      expect((s.items[0] as NumericQuestion).answer).toBe(sum(/^Bought (?!a delivery).* on credit/));
      expect((s.items[1] as NumericQuestion).answer).toBe(sum(/^Sold .* on credit/));
    }
    expect(inward).toBeGreaterThan(50);
    expect(outward).toBeGreaterThan(50);
  });

  it('entry-opening: assets less liabilities', () => {
    for (const seed of SEEDS) {
      const q = build<EntryQuestion>('A05.entry-opening', seed);
      const t = rows(q).map((r) => money(r[1]));
      const cap = (t[0] ?? 0) + (t[1] ?? 0) + (t[2] ?? 0) + (t[3] ?? 0) + (t[4] ?? 0) - (t[5] ?? 0) - (t[6] ?? 0);
      expect(q.answer.find((l) => l.account === 'Capital A/c')?.amount).toBe(cap);
      expect(q.accounts).toEqual(expect.arrayContaining(['Sundry Creditors A/c', 'Sundry Debtors A/c', 'Stock A/c']));
    }
  });
});

describe('A05 cash book reworked from the print', () => {
  const simpleMove = (t: string, n: number) => (/^Cash in hand|^Received cash|^Cash sales/.test(t) ? n : /^Paid|^Bought/.test(t) ? -n : 0);

  it('the simple Cash Book balances and cash never runs short', () => {
    for (const seed of SEEDS) {
      for (const id of ['A05.simple-cash-balance', 'A05.format-simple-cash-book']) {
        const q = build<NumericQuestion | FormatQuestion>(id, seed);
        let run = 0;
        for (const r of rows(q)) {
          run += simpleMove(r[1] ?? '', money(r[2]));
          expect(run, q.id).toBeGreaterThan(0);
        }
        const close = q.kind === 'numeric' ? q.answer : q.answer.find((r) => r.label === 'By Balance c/d')?.cells[1];
        expect(close).toBe(run);
      }
    }
  });

  it('the bank column, with no overdraft at any date', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A05.bank-column-balance', seed);
      let bal = 0;
      for (const r of rows(q)) {
        const t = r[1] ?? '';
        bal += /^Balance at|^Received|^Deposited|^Sales by/.test(t) ? money(r[2]) : -money(r[2]);
        expect(bal, q.id).toBeGreaterThan(0);
      }
      expect(q.answer).toBe(bal);
    }
  });

  it('every contra scene and closing overdraft option', () => {
    const scenes = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A05.mcq-contra-entry', seed);
      const want = /personal use/.test(q.prompt.text)
        ? 'Bank column on the credit side only, against Drawings A/c'
        : /deposited/.test(q.prompt.text)
          ? 'Bank column on the debit side and cash column on the credit side, marked C'
          : 'Cash column on the debit side and bank column on the credit side, marked C';
      scenes.add(want);
      expect(answerText(q)).toBe(want);

      const o = build<McqQuestion>('A05.mcq-closing-overdraft', seed);
      const [od, dep, rec, pay] = rows(o).map((r) => money(r[1])) as [number, number, number, number];
      const close = od + pay - dep - rec;
      expect(close).toBeGreaterThan(0);
      expect(answerText(o)).toContain(`To Balance c/d on the debit side`);
      expect(money(/₹ [\d,]+/.exec(answerText(o) ?? '')?.[0])).toBe(close);
      // No other option may reach the same closing position by the same wording.
      expect(o.options.filter((x) => x.text.includes('To Balance c/d') && money(/₹ [\d,]+/.exec(x.text)?.[0]) === close)).toHaveLength(1);
    }
    expect(scenes.size).toBe(3);
  });

  it('GST-inclusive sale and discount settlement, both directions', () => {
    let customer = 0;
    let supplier = 0;
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A05.gst-inclusive-cash-sale', seed);
      const paid = money(/₹ [\d,]+/.exec(q.prompt.text)?.[0]);
      expect(q.answer).toBe((paid * 100) / (100 + 2 * pctIn(q.prompt.text, /at (\d+)% each/)));
      expect(q.answer).not.toBe(80000);
      const e = build<EntryQuestion>('A05.entry-settle-with-discount', seed);
      const due = money(/₹ [\d,]+/.exec(e.prompt.text)?.[0]);
      const y = (due * pctIn(e.prompt.text, /a (\d+)% cash/)) / 100;
      if (/in cash/.test(e.prompt.text)) {
        customer += 1;
        expect(e.answer.find((l) => l.account === 'Discount Allowed A/c')).toEqual({ account: 'Discount Allowed A/c', side: 'dr', amount: y });
      } else {
        supplier += 1;
        expect(e.answer.find((l) => l.account === 'Discount Received A/c')).toEqual({ account: 'Discount Received A/c', side: 'cr', amount: y });
      }
    }
    expect(customer).toBeGreaterThan(50);
    expect(supplier).toBeGreaterThan(50);
  });

  it('format-three-column: every bank case that occurs, cash always positive, labels show nothing', () => {
    const cases = new Set<string>();
    let closingOverdraft = 0;
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A05.format-three-column', seed);
      const t = rows(q);
      let cash = 0;
      let bank = 0;
      let allowed = 0;
      let received = 0;
      for (const r of t) {
        const x = r[1] ?? '';
        const n = money(r[2]);
        const full = /settlement of (₹ [\d,]+)/.exec(x);
        const disc = full ? money(full[1]) - n : 0;
        if (/^Cash in hand|^Cash sales/.test(x)) cash += n;
        else if (/^Balance at bank/.test(x)) bank += n;
        else if (/^Overdraft/.test(x)) bank -= n;
        else if (/^Sales by/.test(x)) bank += n;
        else if (/^Deposited/.test(x)) { cash -= n; bank += n; }
        else if (/for office use/.test(x)) { cash += n; bank -= n; }
        else if (/^Received a cheque/.test(x)) { bank += n; allowed += disc; }
        else if (/^Received cash/.test(x)) { cash += n; allowed += disc; }
        else if (/^Paid .* by cheque/.test(x)) { bank -= n; received += disc; }
        else if (/^Paid salaries/.test(x)) cash -= n;
        else bank -= n;
        expect(cash, q.id).toBeGreaterThan(0);
      }
      const dr = q.answer.find((r) => r.label === 'Total of debit side');
      const cr = q.answer.find((r) => r.label === 'Total of credit side');
      expect(dr?.cells[0]).toBe(allowed);
      expect(cr?.cells[0]).toBe(received);
      expect(dr?.cells[1]).toBe(cr?.cells[1]);
      expect(dr?.cells[2]).toBe(cr?.cells[2]);
      expect(q.labels).toEqual(expect.arrayContaining(['To Balance c/d', 'By Balance b/d', 'By Balance c/d']));
      const opened = /^Overdraft/.test(t[1]?.[1] ?? '') ? 'overdrawn' : 'favourable';
      if (bank < 0) {
        expect(q.answer.find((r) => r.label === 'To Balance c/d')?.cells).toEqual([null, null, -bank]);
        expect(q.answer.find((r) => r.label === 'By Balance c/d')?.cells).toEqual([null, cash, null]);
      } else {
        expect(q.answer.find((r) => r.label === 'By Balance c/d')?.cells).toEqual([null, cash, bank]);
      }
      cases.add(`${opened}-${bank < 0 ? 'overdrawn' : 'favourable'}`);
      if (bank < 0) closingOverdraft += 1;
    }
    // A favourable opening balance large enough never turns to an overdraft in these ranges; the other three occur.
    expect(cases).toEqual(new Set(['favourable-favourable', 'overdrawn-favourable', 'overdrawn-overdrawn']));
    expect(closingOverdraft).toBeGreaterThan(10);
  });

  it('format marking cannot accept a wrong side', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A05.format-three-column', seed);
      const right = q.answer.map((a) => ({ label: a.label, cells: a.cells }));
      const flip = (label: string) => (label.startsWith('To ') ? `By ${label.slice(3)}` : label.startsWith('By ') ? `To ${label.slice(3)}` : label);
      for (const target of q.answer.filter((a) => !a.given && !a.subtotal)) {
        const wrong = right.map((r) => (r.label === target.label ? { ...r, label: flip(r.label) } : r));
        expect(mark(q, { kind: 'format', rows: wrong }).correct, `${q.id} ${target.label}`).toBe(false);
      }
      // The two sales rows are held to date order: cash first, cards second.
      const sales = right.filter((r) => r.label === 'To Sales A/c');
      expect(sales).toHaveLength(2);
      const swapped = right.map((r) => (r === sales[0] ? sales[1] : r === sales[1] ? sales[0] : r)) as typeof right;
      expect(mark(q, { kind: 'format', rows: swapped }).correct).toBe(false);
    }
  });
});

describe('A05 petty cash and cards reworked from the print', () => {
  it('reimbursement, format, analysis and both card templates', () => {
    for (const seed of SEEDS) {
      const r = build<NumericQuestion>('A05.petty-reimbursement', seed);
      expect(r.answer).toBe(rows(r).reduce((a, x) => a + money(x[2]), 0));

      const f = build<FormatQuestion>('A05.format-petty-cash-book', seed);
      const spent = rows(f).reduce((a, x) => a + money(x[2]), 0);
      const imprest = money(/₹ [\d,]+/.exec(f.prompt.text)?.[0]);
      expect(f.answer.filter((x) => x.label === 'To Cash A/c').map((x) => x.cells[0])).toEqual([imprest, spent]);
      expect(f.answer.find((x) => x.label === 'By Balance c/d')?.cells[1]).toBe(imprest - spent);

      const e = build<EntryQuestion>('A05.entry-petty-analysis', seed);
      expect(e.answer.find((l) => l.account === 'Petty Cash A/c')).toEqual({ account: 'Petty Cash A/c', side: 'cr', amount: rows(e).reduce((a, x) => a + money(x[1]), 0) });

      const c = build<NumericQuestion>('A05.card-net-receipt', seed);
      const cards = money(rows(c)[0]?.[1]) + money(rows(c)[1]?.[1]);
      expect(c.answer).toBe((cards * (100 - pctIn(c.prompt.text, /of (\d+)%/))) / 100);

      const s = build<EntryQuestion>('A05.entry-card-sale', seed);
      const sale = money(/₹ [\d,]+/.exec(s.prompt.text)?.[0]);
      const cm = (sale * pctIn(s.prompt.text, /of (\d+)%/)) / 100;
      expect(s.answer).toEqual(expect.arrayContaining([{ account: 'Bank A/c', side: 'dr', amount: sale - cm }, { account: 'Commission A/c', side: 'dr', amount: cm }, { account: 'Sales A/c', side: 'cr', amount: sale }]));
    }
  });
});

describe('A05 true or false statements', () => {
  it('reaches every statement of every template, both verdicts', () => {
    const want: Record<string, number> = { 'A05.tf-subsidiary-books': 9, 'A05.tf-returns-and-bills': 8, 'A05.tf-cash-book': 7, 'A05.tf-cheques': 9, 'A05.tf-petty-cash': 7 };
    for (const [id, n] of Object.entries(want)) {
      const seen = new Map<string, boolean>();
      for (let seed = 1; seed <= 1500; seed += 1) {
        const q = build<TfQuestion>(id, seed);
        const text = q.prompt.text.split('\n\n')[1] ?? '';
        seen.set(text.replace(/of [A-Z][a-z]+ [A-Z][a-z ]+|[A-Z][a-z]+ [A-Z][a-z]+( [A-Z][a-z]+)?/g, '#'), q.answer);
      }
      expect(seen.size, id).toBeGreaterThanOrEqual(n);
      expect(new Set(seen.values()).size, id).toBe(2);
    }
  });
});
