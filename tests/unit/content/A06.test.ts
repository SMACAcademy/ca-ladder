import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { makeRng } from '@/generators/rng';
import { templates } from '@/generators/A/A06';
import { accountsTouched, profitChange, readError, rectifyFrom, trialBalanceGap } from '@/generators/A/A06.check';
import { NOMINAL_ACCOUNTS, SCENARIOS, isOneSided, nextYearOf, profitEffect, suspenseIn, wrongFigure } from '@/generators/A/A06.errors';
import { sameLines } from '@/generators/A/A06.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A06.entry-two-sided', 'entry', 'easy', 'c5'],
  ['A06.entry-error-of-principle', 'entry', 'easy', 'c5'],
  ['A06.entry-wrong-figure-in-book', 'entry', 'medium', 'c5'],
  ['A06.entry-wrong-book', 'entry', 'medium', 'c5'],
  ['A06.entry-casting', 'entry', 'easy', 'c4'],
  ['A06.entry-one-sided-posting', 'entry', 'medium', 'c4'],
  ['A06.entry-two-accounts-and-suspense', 'entry', 'complex', 'c4'],
  ['A06.entry-next-year', 'entry', 'complex', 'c6'],
  ['A06.difference-from-wrong-amount', 'numeric', 'easy', 'c2'],
  ['A06.suspense-opening-balance', 'numeric', 'medium', 'c4'],
  ['A06.suspense-remaining', 'numeric', 'complex', 'c4'],
  ['A06.corrected-net-profit', 'numeric', 'medium', 'c7'],
  ['A06.corrected-net-profit-with-suspense', 'numeric', 'complex', 'c7'],
  ['A06.format-suspense-account', 'format', 'medium', 'c4'],
  ['A06.set-eight-errors-suspense', 'set', 'complex', 'c4'],
  ['A06.set-effect-on-profit', 'set', 'complex', 'c7'],
  ['A06.set-next-year', 'set', 'complex', 'c6'],
  ['A06.mcq-affects-trial-balance', 'mcq', 'easy', 'c2'],
  ['A06.mcq-disclosed-by-trial-balance', 'mcq', 'easy', 'c2'],
  ['A06.mcq-type-of-error', 'mcq', 'easy', 'c1'],
  ['A06.mcq-one-sided-or-two-sided', 'mcq', 'easy', 'c3'],
  ['A06.mcq-rectification-stage', 'mcq', 'medium', 'c5'],
  ['A06.mcq-effect-on-profit', 'mcq', 'medium', 'c7'],
  ['A06.mcq-pl-adjustment-balance', 'mcq', 'complex', 'c6'],
  ['A06.tf-trial-balance', 'tf', 'easy', 'c2'],
  ['A06.tf-types-of-errors', 'tf', 'easy', 'c1'],
  ['A06.tf-one-or-two-sided', 'tf', 'easy', 'c3'],
  ['A06.tf-suspense', 'tf', 'medium', 'c4'],
  ['A06.tf-rectification-stage', 'tf', 'medium', 'c6'],
  ['A06.tf-effect-on-profit', 'tf', 'medium', 'c7'],
  ['A06.long-types-of-errors', 'long', 'easy', 'c1'],
  ['A06.long-errors-not-disclosed', 'long', 'medium', 'c2'],
  ['A06.long-stages-of-rectification', 'long', 'medium', 'c5'],
  ['A06.long-suspense-account', 'long', 'medium', 'c4'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

const l = (account: string, side: 'dr' | 'cr', amount: number): EntryLine => ({ account, side, amount });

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
      const dr = q.answer.findIndex((x) => x.side === 'dr');
      const cr = q.answer.findIndex((x) => x.side === 'cr');
      return { ...q, answer: q.answer.map((x, i) => (i === dr || i === cr ? { ...x, amount: x.amount + 1000 } : x)) };
    }
    case 'format': {
      // Add 1000 to one scored row on each side and to the total, so the sides still agree.
      const left = q.answer.findIndex((r) => !r.subtotal && r.cells[0] !== null);
      const right = q.answer.findIndex((r) => !r.subtotal && r.cells[1] !== null);
      return {
        ...q,
        answer: q.answer.map((r, i) =>
          i === left ? { ...r, cells: [(r.cells[0] ?? 0) + 1000, null] } : i === right ? { ...r, cells: [null, (r.cells[1] ?? 0) + 1000] } : r.subtotal ? { ...r, cells: r.cells.map((c) => (c ?? 0) + 1000) } : r,
        ),
      };
    }
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
  }
}

describe('A06 rectification of errors generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A06']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all A06 templates pass the harness over 300 seeds', () => {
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
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        prompts.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('every numeric template marks its key mistake and gives its feedback', () => {
    for (const t of templates.filter((x) => x.kind === 'numeric')) {
      for (const seed of [3, 7, 11]) {
        const q = buildQuestion(t, seed).question as NumericQuestion;
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(q.errors.length, t.id).toBeGreaterThanOrEqual(2);
        const r = mark(q, { kind: 'numeric', text: String(key?.value) });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct, t.id).toBe(true);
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

  it('mcq templates show four distinct options and mark the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
      }
    }
  });

  it('entry, format and set answers can be marked correct with their own answers', () => {
    for (const t of templates.filter((x) => x.kind === 'entry' || x.kind === 'format' || x.kind === 'set')) {
      const q = buildQuestion(t, 5).question;
      const items = q.kind === 'set' ? q.items : [q];
      for (const item of items) {
        const r =
          item.kind === 'entry'
            ? mark(item, { kind: 'entry', lines: item.answer })
            : item.kind === 'format'
              ? mark(item, { kind: 'format', rows: item.answer.map((x) => ({ label: x.label, cells: x.cells })) })
              : item.kind === 'mcq'
                ? mark(item, { kind: 'mcq', option: item.answer })
                : item.kind === 'numeric'
                  ? mark(item, { kind: 'numeric', text: String(item.answer) })
                  : null;
        expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
      }
    }
  });

  it('no learner-facing text uses an older or banned treatment or names a source', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/\bLIFO\b|study material|textbook|publisher/i);
        }
      }
    }
  });
});

describe('A06 error catalogue', () => {
  it('the hand-written rectification and the netting of the printed error agree for every scenario, 300 draws each', () => {
    for (const s of SCENARIOS) {
      let built = 0;
      for (let i = 0; i < 300; i++) {
        const e = s.build(makeRng(`a06-scenario:${s.key}:${i}`), { used: new Set(), owner: 'Nitin Arora' });
        if (e === null) continue;
        built++;
        const r = readError(e.text);
        expect(r, e.text).not.toBeNull();
        if (r === null) continue;
        expect(sameLines(rectifyFrom(r, 'same-year'), e.rectify), e.text).toBe(true);
        expect(sameLines(rectifyFrom(r, 'next-year'), nextYearOf(e.rectify)), e.text).toBe(true);
        expect(profitChange(r), e.text).toBe(profitEffect(e.rectify));
        expect(trialBalanceGap(r) + suspenseIn(e.rectify), e.text).toBe(0);
        expect(r.type, e.text).toBe(e.type);
        expect(accountsTouched(r).length === 1, e.text).toBe(isOneSided(e.rectify));
        // Every slip is a different entry from the answer, and exactly one is the key.
        expect(e.slips.filter((x) => x.key === true), e.text).toHaveLength(1);
        expect(e.slips.some((x) => sameLines(x.value, e.rectify)), e.text).toBe(false);
      }
      expect(built, s.key).toBeGreaterThan(250);
    }
  });

  it('rectifies hand-worked errors exactly as worked on paper', () => {
    const cases: [string, EntryLine[], EntryLine[], number, number][] = [
      // [error, same-year entry, next-year entry, change in profit, trial balance gap (negative: debit total too high)]
      ['The sales book was undercast by ₹ 2,000.', [l('Suspense A/c', 'dr', 2000), l('Sales A/c', 'cr', 2000)], [l('Suspense A/c', 'dr', 2000), l('Profit and Loss Adjustment A/c', 'cr', 2000)], 2000, -2000],
      ['The purchases returns book was overcast by ₹ 700.', [l('Purchases Returns A/c', 'dr', 700), l('Suspense A/c', 'cr', 700)], [l('Profit and Loss Adjustment A/c', 'dr', 700), l('Suspense A/c', 'cr', 700)], -700, 700],
      ['Cash of ₹ 3,000 received from Kiran Joshi was posted to the debit of the account of Kiran Joshi.', [l('Suspense A/c', 'dr', 6000), l('Kiran Joshi A/c', 'cr', 6000)], [l('Suspense A/c', 'dr', 6000), l('Kiran Joshi A/c', 'cr', 6000)], 0, -6000],
      ['Goods bought on credit from Rekha Stores for ₹ 5,000 were entered in the sales book.', [l('Purchases A/c', 'dr', 5000), l('Sales A/c', 'dr', 5000), l('Rekha Stores A/c', 'cr', 10000)], [l('Profit and Loss Adjustment A/c', 'dr', 10000), l('Rekha Stores A/c', 'cr', 10000)], -10000, 0],
      ['Goods sold on credit to Anita Verma for ₹ 4,500 were entered in the sales book as ₹ 5,400.', [l('Sales A/c', 'dr', 900), l('Anita Verma A/c', 'cr', 900)], [l('Profit and Loss Adjustment A/c', 'dr', 900), l('Anita Verma A/c', 'cr', 900)], -900, 0],
      ['Furniture bought on credit from Bhatia Brothers for ₹ 25,000 was entered in the purchases book.', [l('Furniture A/c', 'dr', 25000), l('Purchases A/c', 'cr', 25000)], [l('Furniture A/c', 'dr', 25000), l('Profit and Loss Adjustment A/c', 'cr', 25000)], 25000, 0],
      ['Rent of ₹ 8,000 for the house of Nitin Arora, the proprietor, was paid from the business cash and debited to Rent A/c.', [l('Drawings A/c', 'dr', 8000), l('Rent A/c', 'cr', 8000)], [l('Drawings A/c', 'dr', 8000), l('Profit and Loss Adjustment A/c', 'cr', 8000)], 8000, 0],
      ['₹ 4,000 spent in cash on repairs to the machinery was posted to the debit of Machinery A/c as ₹ 4,400.', [l('Repairs A/c', 'dr', 4000), l('Suspense A/c', 'dr', 400), l('Machinery A/c', 'cr', 4400)], [l('Profit and Loss Adjustment A/c', 'dr', 4000), l('Suspense A/c', 'dr', 400), l('Machinery A/c', 'cr', 4400)], -4000, -400],
      ['Discount of ₹ 300 allowed to Farah Khan was credited to Discount Received A/c; the account of Farah Khan was posted correctly.', [l('Discount Allowed A/c', 'dr', 300), l('Discount Received A/c', 'dr', 300), l('Suspense A/c', 'cr', 600)], [l('Profit and Loss Adjustment A/c', 'dr', 600), l('Suspense A/c', 'cr', 600)], -600, 600],
      ['Salaries of ₹ 12,000 paid in cash were posted twice to Salaries A/c.', [l('Suspense A/c', 'dr', 12000), l('Salaries A/c', 'cr', 12000)], [l('Suspense A/c', 'dr', 12000), l('Profit and Loss Adjustment A/c', 'cr', 12000)], 12000, -12000],
      ['The purchases book was undercast by ₹ 1,500 and the sales book was also undercast by ₹ 1,500.', [l('Purchases A/c', 'dr', 1500), l('Sales A/c', 'cr', 1500)], [], 0, 0],
      ['Goods sold on credit to Deepa Nair for ₹ 6,000 were correctly entered in the sales book but posted to the credit of the account of Pooja Sinha.', [l('Deepa Nair A/c', 'dr', 6000), l('Pooja Sinha A/c', 'dr', 6000), l('Suspense A/c', 'cr', 12000)], [l('Deepa Nair A/c', 'dr', 6000), l('Pooja Sinha A/c', 'dr', 6000), l('Suspense A/c', 'cr', 12000)], 0, 12000],
    ];
    for (const [text, same, next, profit, gap] of cases) {
      const r = readError(text);
      expect(r, text).not.toBeNull();
      if (r === null) continue;
      expect(sameLines(rectifyFrom(r, 'same-year'), same), text).toBe(true);
      expect(sameLines(rectifyFrom(r, 'next-year'), next), text).toBe(true);
      expect(profitChange(r), text).toBe(profit);
      expect(trialBalanceGap(r), text).toBe(gap);
    }
  });

  it('refuses errors it cannot read and names that do not match', () => {
    expect(readError('The sales book was miscast by ₹ 2,000.')).toBeNull();
    expect(readError('Goods sold on credit to Kiran Joshi for ₹ 4,000 were correctly entered in the sales book but not posted to the account of Anita Verma.')).toBeNull();
    expect(readError('Cash of ₹ 3,000 paid to Rekha Stores was posted to the credit of the account of Gill Wholesalers.')).toBeNull();
  });

  it('a wrong figure is a swap of two neighbouring digits or a slip of at most a quarter of the amount', () => {
    for (let i = 0; i < 500; i++) {
      const rng = makeRng(`a06-figure:${i}`);
      const a = rng.step(1200, 36000, 100);
      const b = wrongFigure(rng, a);
      if (b === null) continue;
      expect(b).not.toBe(a);
      expect(b).toBeGreaterThan(0);
      const swapped = String(a).split('').sort().join() === String(b).split('').sort().join();
      expect(swapped || Math.abs(a - b) <= Math.max(100, a / 4), `${a} ${b}`).toBe(true);
    }
  });
});

describe('A06 hand-checked templates', () => {
  it('a posting on the wrong side is always corrected by twice the amount', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<EntryQuestion>('A06.entry-one-sided-posting', seed);
      const m = /^Error: Cash of ₹ ([\d,]+) (?:received from|paid to) (.+?) was posted to the (debit|credit) of the account of \2\.$/m.exec(q.prompt.text);
      if (m === null) continue;
      const a = Number((m[1] ?? '').replace(/,/g, ''));
      expect(q.answer.find((x) => x.account === `${m[2]} A/c`)?.amount, q.prompt.text).toBe(2 * a);
      expect(q.answer.find((x) => x.account === 'Suspense A/c')?.amount).toBe(2 * a);
    }
  });

  it('a casting error is always rectified between the book’s ledger account and Suspense A/c', () => {
    const accountOf: Record<string, string> = { sales: 'Sales A/c', purchases: 'Purchases A/c', 'sales returns': 'Sales Returns A/c', 'purchases returns': 'Purchases Returns A/c' };
    const normal: Record<string, 'dr' | 'cr'> = { sales: 'cr', purchases: 'dr', 'sales returns': 'dr', 'purchases returns': 'cr' };
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<EntryQuestion>('A06.entry-casting', seed);
      const m = /^Error: The (sales|purchases|sales returns|purchases returns) book was (undercast|overcast) by ₹ ([\d,]+)\.$/m.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      if (m === null) continue;
      const book = m[1] ?? '';
      const side = m[2] === 'undercast' ? normal[book] : normal[book] === 'dr' ? 'cr' : 'dr';
      const a = Number((m[3] ?? '').replace(/,/g, ''));
      expect(sameLines(q.answer, [l(accountOf[book] ?? '', side ?? 'dr', a), l('Suspense A/c', side === 'dr' ? 'cr' : 'dr', a)]), q.prompt.text).toBe(true);
    }
  });

  it('next-year entries never use a nominal account', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<EntryQuestion>('A06.entry-next-year', seed);
      expect(q.answer.some((x) => NOMINAL_ACCOUNTS.has(x.account)), q.prompt.text).toBe(false);
      expect(q.answer.some((x) => x.account === 'Profit and Loss Adjustment A/c'), q.prompt.text).toBe(true);
      const set = build<SetQuestion>('A06.set-next-year', seed);
      for (const item of set.items) if (item.kind === 'entry') expect(item.answer.some((x) => NOMINAL_ACCOUNTS.has(x.account)), item.id).toBe(false);
    }
  });

  it('the wrong-figure difference is the gap between the two printed figures', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<NumericQuestion>('A06.difference-from-wrong-amount', seed);
      const [a, b] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
      expect(q.answer).toBe(Math.abs((a ?? 0) - (b ?? 0)));
    }
  });

  it('the Suspense Account closes: its opening difference is the answer to the opening-balance question for the same errors', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const f = build<FormatQuestion>('A06.format-suspense-account', seed);
      const total = f.answer.find((r) => r.subtotal)?.cells ?? [];
      expect(total[0]).toBe(total[1]);
      expect(['To Difference in Trial Balance', 'By Difference in Trial Balance']).toContain(f.answer[0]?.label);
      // Re-work the opening figure from the other rows alone.
      const rows = f.answer.slice(1, -1);
      const net = rows.reduce((s, r) => s + (r.cells[0] ?? 0) - (r.cells[1] ?? 0), 0);
      expect(f.answer[0]?.cells).toEqual(net < 0 ? [-net, null] : [null, net]);
    }
  });

  it('the eight-error set is exam size and its Suspense Account takes exactly the entries through Suspense A/c', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('A06.set-eight-errors-suspense', seed);
      expect(q.marks).toBe(12);
      expect(q.items.map((i) => i.kind)).toEqual([...Array<string>(8).fill('entry'), 'format']);
      const entries = q.items.slice(0, 8) as EntryQuestion[];
      const viaSuspense = entries.filter((e) => e.answer.some((x) => x.account === 'Suspense A/c'));
      expect(viaSuspense.length).toBeGreaterThanOrEqual(5);
      const format = q.items[8] as FormatQuestion;
      expect(format.answer.length).toBe(viaSuspense.length + 2);
      for (const e of viaSuspense) {
        const s = e.answer.find((x) => x.account === 'Suspense A/c');
        const other = e.answer.find((x) => x.account !== 'Suspense A/c');
        const row = format.answer.find((r) => r.label === `${s?.side === 'dr' ? 'To' : 'By'} ${other?.account ?? ''}`);
        expect(row?.cells, e.id).toEqual(s?.side === 'dr' ? [s.amount, null] : [null, s?.amount ?? 0]);
      }
    }
  });

  it('the corrected profit adds up the effects shown in the profit set', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<SetQuestion>('A06.set-effect-on-profit', seed);
      const p = Number((/net profit of ₹ ([\d,]+)\./.exec(q.prompt.text)?.[1] ?? '').replace(/,/g, ''));
      const effects = (q.items.slice(0, 5) as McqQuestion[]).map((m) => {
        const text = m.options.find((o) => o.id === m.answer)?.text ?? '';
        const n = Number((/₹ ([\d,]+)/.exec(text)?.[1] ?? '0').replace(/,/g, ''));
        return text.includes('increases') ? n : text.includes('decreases') ? -n : 0;
      });
      expect((q.items[5] as NumericQuestion).answer).toBe(p + effects.reduce((a, b) => a + b, 0));
    }
  });

  it('the profit questions leave errors between personal accounts out of the profit', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('A06.mcq-effect-on-profit', seed);
      const text = /^Error: (.+)$/m.exec(q.prompt.text)?.[1] ?? '';
      const r = readError(text);
      if (r === null) throw new Error(text);
      const nominal = accountsTouched(r).some((a) => NOMINAL_ACCOUNTS.has(a));
      expect(q.options.find((o) => o.id === q.answer)?.text === 'No effect on the net profit', text).toBe(!nominal || profitChange(r) === 0);
    }
  });
});
