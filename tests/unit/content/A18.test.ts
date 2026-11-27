import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, NumericQuestion, Question, Response, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A18';
import { NO_GOODWILL_AC, NO_RATE_AGREED, columnarBalances, twoSidedBalances } from '@/generators/A/A18.shared';
import { ratioOfPair, reduced } from '@/engine/accounting/partnership';
import { Fraction } from '@/engine/math/fraction';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const PLANNED: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A18.gaining-ratio-no-agreement', 'numeric', 'easy', 'c1'],
  ['A18.gaining-ratio-agreed', 'numeric', 'medium', 'c1'],
  ['A18.new-ratio-taken-over', 'numeric', 'medium', 'c1'],
  ['A18.mcq-which-ratio', 'mcq', 'easy', 'c1'],
  ['A18.tf-gaining-ratio', 'tf', 'easy', 'c1'],
  ['A18.revaluation-result', 'numeric', 'easy', 'c2'],
  ['A18.revaluation-share', 'numeric', 'medium', 'c2'],
  ['A18.entry-revaluation-transfer', 'entry', 'easy', 'c2'],
  ['A18.tf-revaluation', 'tf', 'medium', 'c2'],
  ['A18.format-revaluation-account', 'format', 'medium', 'c2'],
  ['A18.goodwill-adjustment-amount', 'numeric', 'easy', 'c3'],
  ['A18.goodwill-valued-share', 'numeric', 'medium', 'c3'],
  ['A18.hidden-goodwill', 'numeric', 'medium', 'c3'],
  ['A18.entry-goodwill-gaining', 'entry', 'medium', 'c3'],
  ['A18.entry-goodwill-written-off', 'entry', 'easy', 'c3'],
  ['A18.entry-goodwill-with-sacrifice', 'entry', 'complex', 'c3'],
  ['A18.tf-goodwill', 'tf', 'medium', 'c3'],
  ['A18.reserve-share', 'numeric', 'easy', 'c4'],
  ['A18.reserve-share-special', 'numeric', 'medium', 'c4'],
  ['A18.entry-reserves', 'entry', 'easy', 'c4'],
  ['A18.amount-due', 'numeric', 'medium', 'c5'],
  ['A18.loan-interest-default', 'numeric', 'easy', 'c5'],
  ['A18.entry-settlement', 'entry', 'easy', 'c5'],
  ['A18.capital-adjustment', 'numeric', 'complex', 'c5'],
  ['A18.mcq-unpaid-balance', 'mcq', 'medium', 'c5'],
  ['A18.format-capital-accounts-retirement', 'format', 'complex', 'c5'],
  ['A18.format-loan-schedule', 'format', 'complex', 'c5'],
  ['A18.set-journalise-retirement', 'set', 'medium', 'c5'],
  ['A18.set-full-retirement', 'set', 'complex', 'c5'],
  ['A18.long-retirement-adjustments', 'long', 'medium', 'c5'],
  ['A18.death-profit-time', 'numeric', 'easy', 'c6'],
  ['A18.death-profit-turnover', 'numeric', 'medium', 'c6'],
  ['A18.death-profit-average', 'numeric', 'medium', 'c6'],
  ['A18.entry-profit-suspense', 'entry', 'easy', 'c6'],
  ['A18.tf-death-profit', 'tf', 'easy', 'c6'],
  ['A18.entry-jlp-distribution', 'entry', 'medium', 'c7'],
  ['A18.separate-policies-share', 'numeric', 'complex', 'c7'],
  ['A18.tf-life-policies', 'tf', 'medium', 'c7'],
  ['A18.entry-executor-transfer', 'entry', 'easy', 'c8'],
  ['A18.executor-interest', 'numeric', 'medium', 'c8'],
  ['A18.format-executor-account', 'format', 'complex', 'c8'],
  ['A18.format-deceased-capital', 'format', 'complex', 'c8'],
  ['A18.set-full-death', 'set', 'complex', 'c8'],
  ['A18.long-death-adjustments', 'long', 'complex', 'c8'],
];

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
const FY_MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Read an amount back out of a cell such as '₹ 1,20,000' or 'Loss of ₹ 4,000'. */
function amt(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d]/g, ''));
}

/** All '₹ 1,20,000' amounts in a string. */
const money = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

/** Firm sentence: partner names and old ratio. */
function firmOf(text: string): { names: string[]; ratio: number[] } {
  const m = /([\p{L}, ]+?) are partners in [^,]+, sharing profits in the ratio ([\d:]+)\./u.exec(text);
  if (!m) throw new Error(`no firm sentence in: ${text}`);
  return { names: (m[1] ?? '').split(/, | and /), ratio: (m[2] ?? '').split(':').map(Number) };
}

const factOf = (q: Question, label: string) => {
  for (const t of q.prompt.tables ?? []) {
    const row = t.rows.find((r) => (r[0] ?? '').startsWith(label));
    if (row) return row[1] ?? '';
  }
  throw new Error(`no fact ${label}`);
};

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** The response a learner gives by entering the model answer. */
function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: q.unit === 'ratio' ? q.display : String(q.answer) };
    case 'entry':
      return { kind: 'entry', lines: q.answer };
    case 'format':
      return { kind: 'format', rows: q.answer.map((r) => ({ label: r.label, cells: r.cells })) };
    case 'set':
      return { kind: 'set', items: q.items.map(correctResponse) };
    case 'long':
      return { kind: 'long', tickedSteps: q.steps.map((_, i) => i) };
  }
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.unit === 'ratio' ? q.answer + 0.5 : q.answer + 1000 };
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

describe('A18 retirement and death generators: shape and harness', () => {
  it('A18 has at least 30 templates, each planned with its kind, difficulty and concept', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(PLANNED.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLANNED) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A18']);
    }
  });

  it('covers every concept at more than one difficulty', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']) {
      const ds = new Set(templates.filter((t) => t.conceptId === c).map((t) => t.difficulty));
      expect(ds.size, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('all A18 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(tampered(q) as never), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('the model answer scores full marks for every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question;
        const result = mark(q, correctResponse(q));
        expect(result.correct, `${t.id} seed ${seed}`).toBe(true);
        expect(result.score, `${t.id} seed ${seed}`).toBe(result.maxScore);
      }
    }
  });

  it('every listed mistake is marked wrong and explains itself, and the key mistake is shown', () => {
    for (const t of templates.filter((x) => ['numeric', 'entry', 'mcq', 'tf'].includes(x.kind))) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question;
        if (q.kind !== 'numeric' && q.kind !== 'entry' && q.kind !== 'mcq' && q.kind !== 'tf') continue;
        expect(q.errors.filter((e) => e.key === true), `${t.id} seed ${seed}`).toHaveLength(1);
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'mcq'
              ? { kind: 'mcq', option: e.value as never }
              : q.kind === 'tf'
                ? { kind: 'tf', value: e.value as boolean }
                : q.kind === 'numeric'
                  ? { kind: 'numeric', text: q.unit === 'ratio' ? `${e.value}:1` : String(e.value) }
                  : { kind: 'entry', lines: e.value as EntryQuestion['answer'] };
          const result = mark(q, response);
          expect(result.correct, `${t.id} seed ${seed}: ${e.mistake}`).toBe(false);
          expect(result.feedback?.mistake, `${t.id} seed ${seed}`).toBe(e.mistake);
        }
      }
    }
  });

  it('true/false templates give both verdicts, each on 25% to 75% of 200 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 200; seed++) if ((buildQuestion(t, seed).question as TfQuestion).answer) trues += 1;
      expect(trues, t.id).toBeGreaterThanOrEqual(50);
      expect(trues, t.id).toBeLessThanOrEqual(150);
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const texts = new Set([1, 2, 3, 4, 5, 6].map((s) => buildQuestion(t, s).question.prompt.text));
      expect(texts.size, t.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('every format balances, stays within 25 rows and offers each answer label', () => {
    const formats = (q: Question): FormatQuestion[] => (q.kind === 'format' ? [q] : q.kind === 'set' ? q.items.filter((i): i is FormatQuestion => i.kind === 'format') : []);
    for (const t of templates) {
      for (const seed of SEEDS) {
        for (const f of formats(buildQuestion(t, seed).question)) {
          expect(f.answer.length, t.id).toBeLessThanOrEqual(25);
          const ok = f.columns.length === 2 ? twoSidedBalances(f.answer) : columnarBalances(f.answer, f.columns.length);
          expect(ok, `${t.id} seed ${seed} ${f.title}`).toBe(true);
          for (const r of f.answer) if (!r.given) expect(f.labels, `${t.id} ${r.label}`).toContain(r.label);
        }
      }
    }
  });
});

describe('A18 answers recomputed by hand from the printed prompt', () => {
  it('ratio helpers reduce to lowest terms', () => {
    expect(reduced(6, 4)).toEqual([3, 2]);
    expect(ratioOfPair(new Fraction(3, 42), new Fraction(4, 42))).toEqual([3, 4]);
    expect(ratioOfPair(new Fraction(1, 10), new Fraction(3, 20))).toEqual([2, 3]);
  });

  it('gaining ratio with nothing agreed is the old ratio of the continuing partners', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.gaining-ratio-no-agreement', seed);
      const { names, ratio } = firmOf(q.prompt.text);
      const out = names.findIndex((n) => q.prompt.text.includes(`${n} retires`));
      const stay = ratio.filter((_, i) => i !== out);
      const [a, b] = stay as [number, number];
      expect(q.answer).toBeCloseTo(a / b, 9);
    }
  });

  it('gaining ratio with a new ratio agreed: hand-worked on a common denominator', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.gaining-ratio-agreed', seed);
      const { names, ratio } = firmOf(q.prompt.text);
      const out = names.findIndex((n) => q.prompt.text.includes(`${n} retire`) || q.prompt.text.includes(`${n}’s retirement`));
      const [p, r] = (/ratio (\d+):(\d+)\. /.exec(q.prompt.text) ?? []).slice(1).map(Number) as [number, number];
      const S = sum(ratio);
      const stay = ratio.filter((_, i) => i !== out) as [number, number];
      // Common denominator S(p + r): gain = new numerator − old numerator.
      const ga = p * S - stay[0] * (p + r);
      const gb = r * S - stay[1] * (p + r);
      expect(ga > 0 && gb > 0).toBe(true);
      expect(q.answer).toBeCloseTo(ga / gb, 9);
    }
  });

  it('revaluation result: gains less losses, with the provision worked on debtors', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.revaluation-result', seed);
      let net = 0;
      for (const [item = '', cell = ''] of q.prompt.tables?.[0]?.rows ?? []) {
        const [x = 0] = money(cell);
        if (cell.startsWith('To be created at')) net -= (x * Number(/(\d+)%/.exec(cell)?.[1])) / 100;
        else if (cell.startsWith('Not yet recorded')) net -= x;
        else if (cell.startsWith('Not recorded in the books') || cell.startsWith('Value increased')) net += x;
        else if (item === 'Creditors') net += x;
        else net -= x;
      }
      expect(q.answer, `seed ${seed}`).toBe(net);
    }
  });

  it('share of profit to the date of death on time and on sales', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.death-profit-time', seed);
      const { names, ratio } = firmOf(q.prompt.text);
      const out = names.findIndex((n) => q.prompt.text.includes(`${n} dies`));
      const monthsIn = FY_MONTHS.indexOf(/dies on \d+ (\p{L}+)/u.exec(q.prompt.text)?.[1] ?? '') + 1;
      const profit = amt(q.prompt.tables?.[0]?.rows[0]?.[1]);
      expect(q.answer).toBe((profit * monthsIn * (ratio[out] ?? 0)) / (12 * sum(ratio)));

      const t = build<NumericQuestion>('A18.death-profit-turnover', seed);
      const f = firmOf(t.prompt.text);
      const o = f.names.findIndex((n) => t.prompt.text.includes(`${n} dies`));
      const [lastSales, lastProfit, sales] = (t.prompt.tables?.[0]?.rows ?? []).map((r) => amt(r[1]));
      expect(t.answer).toBe(((sales as number) * (lastProfit as number) * (f.ratio[o] ?? 0)) / ((lastSales as number) * sum(f.ratio)));
    }
  });

  it('interest on an unpaid balance: 6% when nothing is agreed, months to 31 March', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.loan-interest-default', seed);
      expect(q.conventions).toContain(NO_RATE_AGREED);
      const [due = 0] = money(q.prompt.text);
      const month = /(?:retires on|retirement on) \d+ (\p{L}+)/u.exec(q.prompt.text)?.[1] ?? '';
      const left = 11 - ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(month);
      expect(q.answer).toBe((due * 6 * left) / 1200);

      const e = build<NumericQuestion>('A18.executor-interest', seed);
      const rate = e.conventions.includes(NO_RATE_AGREED) ? 6 : Number(/Interest at (\d+)% a year is agreed/.exec(e.conventions.join(' '))?.[1]);
      const [d = 0, paid = 0] = money(e.prompt.text);
      const dm = /dies on \d+ (\p{L}+)/u.exec(e.prompt.text)?.[1] ?? '';
      const em = 11 - ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(dm);
      expect(e.answer).toBe(((d - paid) * rate * em) / 1200);
    }
  });

  it('amount due: capital plus shares of reserve, revaluation and goodwill, less drawings', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.amount-due', seed);
      const { names, ratio } = firmOf(q.prompt.text);
      const out = names.findIndex((n) => q.prompt.text.includes(`${n} retires`));
      const L = names[out] ?? '';
      const reval = factOf(q, 'Result of revaluation');
      const firmLevel = amt(factOf(q, 'General Reserve')) + (reval.startsWith('Loss') ? -1 : 1) * amt(reval) + amt(factOf(q, 'Goodwill of the firm'));
      const want = amt(factOf(q, `Balance of ${L}’s`)) + (firmLevel * (ratio[out] ?? 0)) / sum(ratio) - amt(factOf(q, `${L}’s drawings`));
      expect(q.answer).toBe(want);
    }
  });

  it('separate life policies: the sum assured on the deceased partner’s policy plus the other surrender values, shared', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A18.separate-policies-share', seed);
      const { names, ratio } = firmOf(q.prompt.text);
      const out = names.findIndex((n) => q.prompt.text.includes(`${n} dies`));
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const claim = sum(rows.map((r, i) => amt(r[i === out ? 1 : 2])));
      expect(q.answer).toBe((claim * (ratio[out] ?? 0)) / sum(ratio));
    }
  });

  it('loan schedule: total interest is rate × principal × (n + 1) / 2, and the payments clear principal and interest', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A18.format-loan-schedule', seed);
      const principal = amt(q.prompt.tables?.[0]?.rows[0]?.[1]);
      const n = Number(q.prompt.tables?.[0]?.rows[1]?.[1]);
      const rate = q.conventions.includes(NO_RATE_AGREED) ? 6 : Number(/Interest at (\d+)% a year/.exec(q.conventions.join(' '))?.[1]);
      const interest = sum(q.answer.filter((r) => r.label === 'By Interest A/c').map((r) => r.cells[1] ?? 0));
      expect(interest).toBe((principal * rate * (n + 1)) / 200);
      const paid = sum(q.answer.filter((r) => r.label === 'To Bank A/c').map((r) => r.cells[0] ?? 0));
      expect(paid).toBe(principal + interest);
      expect(q.answer.at(-1)?.subtotal).toBe(true);
    }
  });

  it('full retirement set: the new balance sheet balances, the bank stays positive and the loan is the unpaid balance', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A18.set-full-retirement', seed);
      const [, capQ, bsQ] = q.items as [FormatQuestion, FormatQuestion, FormatQuestion];
      expect(twoSidedBalances(bsQ.answer)).toBe(true);
      const bank = bsQ.answer.find((r) => r.label === 'Bank')?.cells[1] ?? -1;
      expect(bank).toBeGreaterThanOrEqual(0);
      const loanRow = capQ.answer.find((r) => r.label.endsWith('’s Loan A/c'));
      const loanBs = bsQ.answer.find((r) => r.label.endsWith('’s Loan A/c'));
      expect(loanRow?.cells.find((c) => c !== null)).toBe(loanBs?.cells[0]);
      expect(q.items.map((i) => i.marks)).toEqual([3, 4, 3]);
      expect(q.marks).toBe(10);
    }
  });

  it('death set: the executor balance carried down is the amount due plus interest less the payment', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A18.set-full-death', seed);
      const [, capQ, exQ] = q.items as [NumericQuestion, FormatQuestion, FormatQuestion];
      const due = capQ.answer.find((r) => r.label.endsWith('Executor’s A/c'))?.cells[0] ?? NaN;
      const cell = (label: string, i: number) => exQ.answer.find((r) => r.label === label)?.cells[i] ?? NaN;
      expect(cell('To Balance c/d', 0)).toBe(due + cell('By Interest A/c', 1) - cell('To Bank A/c', 0));
      expect(q.marks).toBe(10);
    }
  });

  it('goodwill is never put in a Goodwill Account: every goodwill entry and account states the convention', () => {
    for (const id of ['A18.entry-goodwill-gaining', 'A18.entry-goodwill-with-sacrifice', 'A18.format-capital-accounts-retirement', 'A18.format-deceased-capital']) {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        expect(q.conventions, id).toContain(NO_GOODWILL_AC);
        if (q.kind === 'entry') expect(q.answer.some((l) => l.account === 'Goodwill A/c'), id).toBe(false);
        if (q.kind === 'format') expect(q.answer.some((r) => /Goodwill A\/c/.test(r.label)), id).toBe(false);
      }
    }
  });

  it('every question about interest states the rate or the no-agreement rule', () => {
    for (const id of ['A18.loan-interest-default', 'A18.executor-interest', 'A18.format-loan-schedule', 'A18.format-executor-account']) {
      for (const seed of SEEDS) {
        const q = build(id, seed);
        expect(q.conventions.some((c) => c === NO_RATE_AGREED || /^Interest at \d+% a year is agreed/.test(c)), id).toBe(true);
      }
    }
  });

  it('hand-checked: a sacrifice by a continuing partner credits that partner as well', () => {
    for (const seed of SEEDS) {
      const q = build<EntryQuestion>('A18.entry-goodwill-with-sacrifice', seed);
      expect(q.answer.filter((l) => l.side === 'cr')).toHaveLength(2);
      expect(q.answer.filter((l) => l.side === 'dr')).toHaveLength(1);
    }
  });
});
