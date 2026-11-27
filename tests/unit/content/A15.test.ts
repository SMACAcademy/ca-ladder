import { describe, expect, it } from 'vitest';
import type {
  EntryQuestion,
  FormatQuestion,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  Response,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A15';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const PLAN: [string, Question['kind'], Question['difficulty']][] = [
  ['A15.iod-no-dates', 'numeric', 'easy'],
  ['A15.iod-dated-drawings', 'numeric', 'easy'],
  ['A15.iod-even-pattern', 'numeric', 'medium'],
  ['A15.iod-product-method', 'numeric', 'complex'],
  ['A15.ioc-full-year', 'numeric', 'easy'],
  ['A15.ioc-with-changes', 'numeric', 'medium'],
  ['A15.ioc-opening-from-closing', 'numeric', 'complex'],
  ['A15.ioc-insufficient-profit', 'numeric', 'complex'],
  ['A15.loan-interest-default', 'numeric', 'easy'],
  ['A15.default-profit-share', 'numeric', 'medium'],
  ['A15.commission-on-profit', 'numeric', 'medium'],
  ['A15.share-after-appropriations', 'numeric', 'medium'],
  ['A15.guarantee-by-one-partner', 'numeric', 'medium'],
  ['A15.guarantee-shared', 'numeric', 'complex'],
  ['A15.closing-capital-fluctuating', 'numeric', 'medium'],
  ['A15.current-account-balance', 'numeric', 'complex'],
  ['A15.past-adjustment-net-effect', 'numeric', 'complex'],
  ['A15.tf-deed-silent', 'tf', 'easy'],
  ['A15.tf-charge-or-appropriation', 'tf', 'medium'],
  ['A15.tf-fixed-fluctuating', 'tf', 'easy'],
  ['A15.tf-llp-and-firm', 'tf', 'easy'],
  ['A15.tf-iod-average-period', 'tf', 'medium'],
  ['A15.tf-guarantee', 'tf', 'medium'],
  ['A15.tf-past-adjustment', 'tf', 'medium'],
  ['A15.mcq-charge-or-appropriation', 'mcq', 'easy'],
  ['A15.mcq-average-period', 'mcq', 'easy'],
  ['A15.mcq-llp-or-firm', 'mcq', 'easy'],
  ['A15.mcq-fixed-capital-placement', 'mcq', 'medium'],
  ['A15.mcq-guarantee-borne', 'mcq', 'medium'],
  ['A15.mcq-deed-silent', 'mcq', 'easy'],
  ['A15.long-firm-vs-llp', 'long', 'medium'],
  ['A15.long-fixed-vs-fluctuating', 'long', 'easy'],
  ['A15.long-deed-silent-rules', 'long', 'easy'],
  ['A15.long-deed-contents', 'long', 'medium'],
  ['A15.entry-interest-on-capital', 'entry', 'easy'],
  ['A15.entry-interest-on-drawings', 'entry', 'medium'],
  ['A15.entry-loan-interest', 'entry', 'easy'],
  ['A15.entry-guarantee', 'entry', 'medium'],
  ['A15.entry-past-adjustment', 'entry', 'complex'],
  ['A15.format-appropriation-account', 'format', 'medium'],
  ['A15.format-capital-accounts-fluctuating', 'format', 'medium'],
  ['A15.format-current-accounts-fixed', 'format', 'complex'],
  ['A15.set-journalise-appropriations', 'set', 'medium'],
  ['A15.set-appropriation-and-partners-accounts', 'set', 'complex'],
];

const CONCEPTS = new Set(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** Read an amount back out of a cell such as '₹ 1,20,000'. */
function amount(cell: string | undefined): number {
  if (cell === undefined) throw new Error('missing cell');
  return Number(cell.replace(/[^\d.]/g, ''));
}

/** Every '₹ 1,20,000' amount in a text, in order. */
const amountsIn = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
/** Months from the first of the named month to 31 March, both counted: 1 January gives 3. */
const monthsLeft = (date: string) => 12 - MONTHS.findIndex((m) => date.includes(m));
const rateOf = (conventions: string[], what: string) => Number(new RegExp(`${what} is (?:allowed|charged) at (\\d+)% a year`).exec(conventions.join(' '))?.[1]);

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
      return {
        ...q,
        answer: q.answer.map((r, i) => (i === at ? { ...r, cells: r.cells.map((c) => (c === null ? null : c + 1000)) } : r)),
      };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

/** The response a learner gives by entering the model answer. */
function correctResponse(q: Question): Response {
  switch (q.kind) {
    case 'mcq':
      return { kind: 'mcq', option: q.answer };
    case 'tf':
      return { kind: 'tf', value: q.answer };
    case 'numeric':
      return { kind: 'numeric', text: String(q.answer) };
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

describe('A15 partnership generators', () => {
  it('has the 44 planned templates with their kind, difficulty, topic and concept', () => {
    expect(templates).toHaveLength(PLAN.length);
    expect(templates.length).toBeGreaterThanOrEqual(30);
    for (const [id, kind, difficulty] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.topicId, id).toBe('A15');
      expect(CONCEPTS.has(t.conceptId), id).toBe(true);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const c of CONCEPTS) expect(templates.some((t) => t.conceptId === c), c).toBe(true);
  });

  it('all A15 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 60_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('the correct response scores full marks for every template', () => {
    for (const t of templates) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const q = buildQuestion(t, seed).question;
        const r = mark(q, correctResponse(q));
        expect(r.correct, `${t.id} seed ${seed}`).toBe(true);
        expect(r.score, `${t.id} seed ${seed}`).toBe(q.marks);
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
        expect(q.errors.every((e) => e.value !== q.answer), t.id).toBe(true);
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
      }
    }
  });

  it('true/false templates give both verdicts, roughly half true, with a reason', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(q.marks, t.id).toBe(2);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options and errors for exactly the wrong ones', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [1, 5, 9, 13]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        expect(q.errors.filter((e) => e.key === true), t.id).toHaveLength(1);
      }
    }
  });

  it('the answer option is not stuck at one position', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      const at = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) at.add((buildQuestion(t, seed).question as McqQuestion).answer);
      expect(at.size, t.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('every entry marks its key mistake with feedback and offers spare accounts', () => {
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (const seed of [1, 2, 3, 4, 5]) {
        const q = buildQuestion(t, seed).question as EntryQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        const r = mark(q, { kind: 'entry', lines: key?.value ?? [] });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        const used = new Set(q.answer.map((l) => l.account));
        expect(q.accounts.filter((a) => !used.has(a)).length, t.id).toBeGreaterThanOrEqual(1);
        expect(q.narration, t.id).toMatch(/^Being [^.]+\.$/);
      }
    }
  });

  it('every format row sits on one side only and each column balances', () => {
    const check = (q: FormatQuestion, where: string) => {
      const twoSided = q.columns.length === 2 && q.columns[0] === 'Dr ₹';
      for (const row of q.answer) {
        expect(/^(To|By) /.test(row.label) || row.subtotal === true, `${where} ${row.label}`).toBe(true);
        if (twoSided && !row.subtotal) expect(row.cells[row.label.startsWith('To ') ? 1 : 0], `${where} ${row.label}`).toBeNull();
      }
      const total = q.answer.find((r) => r.subtotal);
      expect(total, where).toBeDefined();
      for (let j = 0; j < q.columns.length; j++) {
        const sum = (prefix: string, col: number) =>
          q.answer.filter((r) => !r.subtotal && r.label.startsWith(prefix)).reduce((s, r) => s + (r.cells[col] ?? 0), 0);
        if (twoSided) {
          expect(sum('To ', 0), where).toBe(sum('By ', 1));
          expect(total?.cells[0], where).toBe(sum('To ', 0));
        } else {
          expect(sum('To ', j), `${where} column ${j}`).toBe(sum('By ', j));
          expect(total?.cells[j], `${where} column ${j}`).toBe(sum('To ', j));
        }
      }
    };
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'format') check(q, `${t.id} seed ${seed}`);
        if (q.kind === 'set') q.items.forEach((item, i) => item.kind === 'format' && check(item, `${t.id} seed ${seed} item ${i}`));
      }
    }
  });

  it('hand-checked: interest on drawings with unknown dates is six months on the named partner only', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A15.iod-no-dates', seed);
      const name = /charged to (\w+)\./.exec(q.prompt.text)?.[1];
      const row = q.prompt.tables?.[0]?.rows.find((r) => r[0] === name);
      const r = rateOf(q.conventions, 'Interest on drawings');
      expect(q.answer).toBe((amount(row?.[1]) * r * 6) / 1200);
      expect(q.errors.find((e) => e.key)?.value).toBe((amount(row?.[1]) * r) / 100);
    }
  });

  it('hand-checked: the product method counts months from each drawing to 31 March', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A15.iod-product-method', seed);
      const r = rateOf(q.conventions, 'Interest on drawings');
      const products = (q.prompt.tables?.[0]?.rows ?? []).reduce((s, row) => s + amount(row[1]) * monthsLeft(row[0] ?? ''), 0);
      expect(q.answer).toBe((products * r) / 1200);
    }
  });

  it('hand-checked: equal drawings use 6.5, 6, 5.5, 7.5 or 4.5 months as their timing requires', () => {
    const periods: [RegExp, number, number][] = [
      [/beginning of every month/, 6.5, 12],
      [/middle of every month/, 6, 12],
      [/end of every month/, 5.5, 12],
      [/beginning of every quarter/, 7.5, 4],
      [/end of every quarter/, 4.5, 4],
    ];
    const seen = new Set<number>();
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<NumericQuestion>('A15.iod-even-pattern', seed);
      const [re, m, count] = periods.find(([p]) => p.test(q.prompt.text)) ?? [/x/, NaN, NaN];
      expect(re.test(q.prompt.text), `seed ${seed}`).toBe(true);
      seen.add(m);
      const a = amountsIn(q.prompt.text)[0] ?? NaN;
      expect(q.answer, `seed ${seed}`).toBe((a * count * rateOf(q.conventions, 'Interest on drawings') * m) / 1200);
    }
    expect(seen.size).toBe(5);
  });

  it('hand-checked: interest on capital follows each change in capital for its months', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A15.ioc-with-changes', seed);
      const r = rateOf(q.conventions, 'Interest on capital');
      let product = 0;
      for (const [date, what, cell] of q.prompt.tables?.[0]?.rows ?? []) {
        const m = /start of the year/.test(what ?? '') ? 12 : monthsLeft(date ?? '');
        product += (/withdrawn/.test(what ?? '') ? -1 : 1) * amount(cell) * m;
      }
      expect(q.answer).toBe((product * r) / 1200);
    }
  });

  it('hand-checked: a silent deed gives 6% a year on a partner’s loan, never the rate asked for', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A15.loan-interest-default', seed);
      const [L = NaN] = amountsIn(q.prompt.text);
      const date = /On (\d+ \w+ \d{4})/.exec(q.prompt.text)?.[1] ?? '';
      expect(q.answer).toBe((L * 6 * monthsLeft(date)) / 1200);
      const asked = Number(/interest at (\d+)% a year|claims interest at (\d+)%/.exec(q.prompt.text)?.slice(1).find(Boolean));
      expect(q.errors.find((e) => e.key)?.value).toBe(Math.round((L * asked * monthsLeft(date)) / 1200));
    }
  });

  it('hand-checked: commission after charging itself is c/(100 + c) of the profit before it', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A15.commission-on-profit', seed);
      const c = Number(/commission of (\d+)%/.exec(q.prompt.text)?.[1]);
      const [P = NaN] = amountsIn(q.prompt.text);
      const after = /after charging such commission/.test(q.prompt.text);
      expect(q.answer).toBe(after ? (P * c) / (100 + c) : (P * c) / 100);
    }
  });

  it('hand-checked: only the guarantor bears the deficiency', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<NumericQuestion>('A15.guarantee-by-one-partner', seed);
      const [x, y, z] = /(\w+), (\w+) and (\w+) (?:are partners|share profits)/.exec(q.prompt.text)?.slice(1) ?? [];
      const ratio = (/ratio (\d+):(\d+):(\d+)/.exec(q.prompt.text)?.slice(1) ?? []).map(Number);
      const [G = NaN, P = NaN] = amountsIn(q.prompt.text);
      const sum = ratio.reduce((a, b) => a + b, 0);
      const zShare = (P * (ratio[2] ?? 0)) / sum;
      expect(zShare).toBeLessThan(G);
      const who = /(\w+)’s final share/.exec(q.prompt.text)?.[1];
      expect([x, y]).toContain(who);
      const base = (P * (ratio[who === x ? 0 : 1] ?? 0)) / sum;
      expect(q.answer, `seed ${seed} (${z} guaranteed)`).toBe(who === x ? base - (G - zShare) : base);
    }
  });

  it('hand-checked: a past omission of interest gives net effects that add to nil', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<EntryQuestion>('A15.entry-past-adjustment', seed);
      const dr = q.answer.filter((l) => l.side === 'dr').reduce((s, l) => s + l.amount, 0);
      const cr = q.answer.filter((l) => l.side === 'cr').reduce((s, l) => s + l.amount, 0);
      expect(dr).toBe(cr);
      expect(q.answer.every((l) => /’s Current A\/c$/.test(l.account))).toBe(true);
    }
  });

  it('the appropriation account starts from the printed net profit and shares the rest in the ratio', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<FormatQuestion>('A15.format-appropriation-account', seed);
      const [P = NaN] = amountsIn(q.prompt.text);
      const pl = q.answer.find((r) => r.label === 'By Profit and Loss A/c');
      expect(pl?.given).toBe(true);
      expect(pl?.cells[1]).toBe(P);
      const ratio = (/ratio (\d+(?::\d+)+)/.exec(q.prompt.text)?.[1] ?? '').split(':').map(Number);
      const shares = q.answer.filter((r) => r.label.startsWith('To Share of Profit: ')).map((r) => r.cells[0] ?? 0);
      expect(shares).toHaveLength(ratio.length);
      const total = shares.reduce((a, b) => a + b, 0);
      shares.forEach((s, i) => expect(s * ratio.reduce((a, b) => a + b, 0)).toBe(total * (ratio[i] ?? 0)));
    }
  });

  it('the exam-length case is two five-mark formats, both methods of capital appear, and parts are markable alone', () => {
    const methods = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<SetQuestion>('A15.set-appropriation-and-partners-accounts', seed);
      expect(q.marks).toBe(10);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([
        ['format', 5],
        ['format', 5],
      ]);
      methods.add(/fixed capitals/.test(q.prompt.text) ? 'fixed' : 'fluctuating');
      const second = q.items[1] as FormatQuestion;
      expect(second.title).toMatch(/Current|Capital/);
      expect(second.columns.length).toBeGreaterThanOrEqual(2);
      const first = q.items[0] as Question;
      const partial = mark(q, { kind: 'set', items: [correctResponse(first), { kind: 'skip' }] });
      expect(partial.score).toBe(5);
      expect(partial.correct).toBe(false);
      expect(q.prompt.text.length).toBeLessThanOrEqual(1200);
    }
    expect(methods).toEqual(new Set(['fixed', 'fluctuating']));
  });

  it('the journal set has four two-mark entries through the appropriation account', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<SetQuestion>('A15.set-journalise-appropriations', seed);
      expect(q.items.map((i) => [i.kind, i.marks])).toEqual([
        ['entry', 2],
        ['entry', 2],
        ['entry', 2],
        ['entry', 2],
      ]);
      for (const item of q.items as EntryQuestion[]) expect(item.answer.some((l) => l.account === 'Profit and Loss Appropriation A/c')).toBe(true);
    }
  });

  it('long answers carry one mark per step', () => {
    for (const t of templates.filter((x) => x.kind === 'long')) {
      const q = buildQuestion(t, 3).question as LongQuestion;
      expect(q.steps.every((s) => s.marks === 1), t.id).toBe(true);
      expect(q.marks, t.id).toBe(q.steps.length);
      expect(q.steps.length, t.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('a partner’s loan always earns 6% under a silent deed and never appears as an appropriation answer', () => {
    for (const id of ['A15.loan-interest-default', 'A15.default-profit-share', 'A15.entry-loan-interest']) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build(id, seed);
        const all = visibleStrings(q).join(' ');
        expect(all, id).toMatch(/6%/);
        if (q.kind === 'entry') expect(q.answer.some((l) => l.account === 'Profit and Loss Appropriation A/c'), id).toBe(false);
      }
    }
  });

  it('every question that depends on the capital method states it', () => {
    for (const t of templates.filter((x) => ['entry', 'format', 'set'].includes(x.kind) || /capital-fluctuating|current-account|past-adjustment/.test(x.id))) {
      for (const seed of [1, 2, 3]) {
        const q = buildQuestion(t, seed).question;
        const all = [q.prompt.text, ...q.conventions].join(' ');
        // The answer itself posts to a partner's capital or current account.
        const posted = (x: Question): string[] =>
          x.kind === 'entry' ? x.answer.map((l) => l.account) : x.kind === 'format' ? [x.title] : x.kind === 'set' ? x.items.flatMap(posted) : [x.prompt.text];
        const needsMethod = /’s (Capital|Current) A\/c|Capital Accounts|Current Accounts|capital account|current account/.test(posted(q).join(' '));
        if (needsMethod) expect(all, t.id).toMatch(/fixed|fluctuating/);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 12; seed++) prompts.add(buildQuestion(t, seed).question.prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.kind === 'long' ? 2 : 6);
    }
  });
});
