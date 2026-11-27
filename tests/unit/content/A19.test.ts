import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, NumericQuestion, Question, Response, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness } from '@/generators/harness';
import { templates } from '@/generators/A/A19';
import { maxLossStage, payTiers, relativeCapital } from '@/generators/A/A19.shared';
import { payByElimination } from '@/generators/A/A19.piecemeal';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];

const PLANNED: [string, Question['kind'], Question['difficulty'], string][] = [
  ['A19.tf-dissolution', 'tf', 'easy', 'c1'],
  ['A19.premium-refund', 'numeric', 'medium', 'c1'],
  ['A19.long-circumstances', 'long', 'medium', 'c1'],
  ['A19.tf-order', 'tf', 'easy', 'c2'],
  ['A19.capital-available', 'numeric', 'easy', 'c2'],
  ['A19.rateable-advances', 'numeric', 'medium', 'c2'],
  ['A19.capital-shortfall', 'numeric', 'medium', 'c2'],
  ['A19.format-settlement-order', 'format', 'medium', 'c2'],
  ['A19.realisation-profit', 'numeric', 'easy', 'c3'],
  ['A19.realisation-adjusted', 'numeric', 'medium', 'c3'],
  ['A19.entry-transfer', 'entry', 'easy', 'c3'],
  ['A19.entry-takeover', 'entry', 'medium', 'c3'],
  ['A19.tf-realisation', 'tf', 'medium', 'c3'],
  ['A19.format-realisation', 'format', 'medium', 'c3'],
  ['A19.entry-closing', 'entry', 'easy', 'c4'],
  ['A19.final-payment', 'numeric', 'medium', 'c4'],
  ['A19.format-capital-accounts', 'format', 'complex', 'c4'],
  ['A19.deficiency-fixed', 'numeric', 'easy', 'c5'],
  ['A19.fluctuating-ratio', 'numeric', 'complex', 'c5'],
  ['A19.debit-excluded', 'numeric', 'complex', 'c5'],
  ['A19.entry-deficiency', 'entry', 'medium', 'c5'],
  ['A19.tf-insolvency', 'tf', 'medium', 'c5'],
  ['A19.set-full-insolvency', 'set', 'complex', 'c5'],
  ['A19.all-insolvent-shortfall', 'numeric', 'medium', 'c6'],
  ['A19.format-all-insolvent', 'format', 'complex', 'c6'],
  ['A19.cash-for-partners', 'numeric', 'easy', 'c7'],
  ['A19.maximum-loss-payment', 'numeric', 'medium', 'c7'],
  ['A19.tf-piecemeal', 'tf', 'medium', 'c7'],
  ['A19.format-maximum-loss', 'format', 'complex', 'c7'],
  ['A19.set-maximum-loss', 'set', 'complex', 'c7'],
  ['A19.relative-excess', 'numeric', 'medium', 'c8'],
  ['A19.format-relative-capital', 'format', 'complex', 'c8'],
  ['A19.set-relative-capital', 'set', 'complex', 'c8'],
  ['A19.tf-llp', 'tf', 'easy', 'c9'],
  ['A19.llp-realisation', 'numeric', 'medium', 'c9'],
  ['A19.long-llp', 'long', 'medium', 'c9'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;

const num = (cell: string | undefined) => Number((cell ?? '').replace(/[^\d]/g, ''));
const money = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

function firmOf(text: string): { names: string[]; ratio: number[] } {
  const m = /^(.+?) are partners in [^,]+, sharing profits in the ratio ([\d:]+)\./mu.exec(text);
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

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'numeric':
      return { ...q, answer: q.answer + 1000 };
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return q;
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

describe('A19 dissolution generators: shape and harness', () => {
  it('A19 has at least 30 templates, each planned with its kind, difficulty and concept', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.map((t) => t.id).sort()).toEqual(PLANNED.map(([id]) => id).sort());
    for (const [id, kind, difficulty, concept] of PLANNED) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'A19']);
    }
  });

  it('covers every concept at more than one difficulty, or in more than one kind', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9']) {
      const ds = new Set(templates.filter((t) => t.conceptId === c).map((t) => t.difficulty));
      expect(ds.size, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('uses no multiple-choice templates, since Paper 1 is descriptive', () => {
    expect(templates.filter((t) => t.kind === 'mcq')).toEqual([]);
  });

  it('all A19 templates pass the harness over 300 seeds', () => {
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

  it('every listed mistake is marked wrong and explains itself, with one key mistake', () => {
    for (const t of templates.filter((x) => ['numeric', 'entry', 'tf'].includes(x.kind))) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question;
        if (q.kind !== 'numeric' && q.kind !== 'entry' && q.kind !== 'tf') continue;
        expect(q.errors.filter((e) => e.key === true), `${t.id} seed ${seed}`).toHaveLength(1);
        for (const e of q.errors) {
          const response: Response =
            q.kind === 'tf' ? { kind: 'tf', value: e.value as boolean } : q.kind === 'numeric' ? { kind: 'numeric', text: String(e.value) } : { kind: 'entry', lines: e.value as EntryQuestion['answer'] };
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

  it('every format stays within 25 rows and offers each answer label', () => {
    const formats = (q: Question): FormatQuestion[] => (q.kind === 'format' ? [q] : q.kind === 'set' ? q.items.filter((i): i is FormatQuestion => i.kind === 'format') : []);
    for (const t of templates) {
      for (const seed of SEEDS) {
        for (const f of formats(buildQuestion(t, seed).question)) {
          expect(f.answer.length, t.id).toBeLessThanOrEqual(25);
          for (const r of f.answer) if (!r.given) expect(f.labels, `${t.id} ${r.label}`).toContain(r.label);
        }
      }
    }
  });

  it('exam-length sets carry 10 marks', () => {
    for (const id of ['A19.set-full-insolvency', 'A19.set-maximum-loss', 'A19.set-relative-capital']) {
      for (const seed of SEEDS) {
        const q = build<SetQuestion>(id, seed);
        expect(q.marks).toBe(10);
        expect(sum(q.items.map((i) => i.marks))).toBe(10);
      }
    }
  });
});

describe('A19 piecemeal methods worked by hand', () => {
  it('maximum loss, capital rule: capitals 30,000, 36,000, 18,000 in 2:2:1, cash 1,800', () => {
    // Possible loss 82,200: shares 32,880, 32,880, 16,440. The first partner is 2,880 in debit, written
    // off 2:1 against the others (1,920 and 960), leaving 1,200 and 600.
    const st = maxLossStage([30000, 36000, 18000], [2, 2, 1], 1800, [30000, 36000, 18000]);
    expect(st?.loss).toBe(82200);
    expect(st?.lossShares).toEqual([32880, 32880, 16440]);
    expect(st?.absorbed).toEqual([0, 1920, 960]);
    expect(st?.paid).toEqual([0, 1200, 600]);
  });

  it('maximum loss deficiency falling on two partners goes wholly to the third', () => {
    // Possible loss 45,600 in 5:3:2 is 22,800, 13,680, 9,120: debits of 3,600 and 1,680 go on the third.
    const st = maxLossStage([19200, 12000, 16800], [5, 3, 2], 2400, [19200, 12000, 16800]);
    expect(st?.absorbed).toEqual([0, 0, 5280]);
    expect(st?.paid).toEqual([0, 0, 2400]);
  });

  it('highest relative capital: 1,52,000, 96,000, 72,000 in 2:2:1', () => {
    // Per unit 76,000, 48,000, 72,000. Lowest 48,000: proportionate 96,000, 96,000, 48,000; excess 56,000 and
    // 24,000. Between the two, 2:1 on 24,000 gives 48,000 and 24,000; the first 8,000 goes to the first alone.
    const rel = relativeCapital([152000, 96000, 72000], [2, 2, 1]);
    expect(rel.perUnit).toEqual([76000, 48000, 72000]);
    expect(rel.order).toEqual([0, 2, 1]);
    expect(rel.excess).toEqual([56000, 0, 24000]);
    expect(rel.secondProportionate).toEqual([48000, 0, 24000]);
    expect(rel.topExcess).toBe(8000);
    expect(rel.tiers[1]?.amount).toBe(72000);
    expect(payTiers(rel.tiers, 0, 11000)).toEqual([10000, 0, 1000]);
    expect(payTiers(rel.tiers, 8000, 72000)).toEqual([48000, 0, 24000]);
    expect(payTiers(rel.tiers, 80000, 5000)).toEqual([2000, 2000, 1000]);
  });

  it('elimination, maximum loss and proportionate capital all pay the same', () => {
    const caps = [152000, 96000, 72000];
    const ratio = [2, 2, 1];
    const rel = relativeCapital(caps, ratio);
    for (const cash of [6000, 8000, 30000, 80000, 120000]) {
      const byTier = payTiers(rel.tiers, 0, cash) ?? [];
      const byElim = payByElimination(caps, ratio, cash);
      byTier.forEach((x, i) => expect(byElim[i]).toBeCloseTo(x, 6));
    }
  });
});

describe('A19 answers recomputed by hand from the printed prompt', () => {
  it('realisation result: gains and losses on each item, less the expenses', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A19.realisation-profit', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const book = sum(rows.filter((r) => (r[0] ?? '').endsWith('at book value') && !(r[0] ?? '').startsWith('Creditors')).map((r) => num(r[1])));
      const expected = num(factOf(q, 'Total realised')) - book + num(factOf(q, 'Creditors at book value')) - num(factOf(q, 'Paid to creditors')) - num(factOf(q, 'Realisation expenses'));
      expect(q.answer, `seed ${seed}`).toBe(expected);
    }
  });

  it('realisation account: both sides meet, and the partner’s share is in the profit-sharing ratio', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A19.format-realisation', seed);
      const total = q.answer.at(-1);
      expect(total?.subtotal).toBe(true);
      const body = q.answer.filter((r) => !r.subtotal);
      expect(sum(body.map((r) => r.cells[0] ?? 0)), `seed ${seed}`).toBe(total?.cells[0]);
      expect(sum(body.map((r) => r.cells[1] ?? 0)), `seed ${seed}`).toBe(total?.cells[1]);
      const { ratio } = firmOf(q.prompt.text);
      const shares = body.filter((r) => /\((profit|loss)\)$/.test(r.label)).map((r) => r.cells[0] ?? r.cells[1] ?? 0);
      expect(shares).toHaveLength(3);
      shares.forEach((x, i) => expect(x * (ratio[0] ?? 1)).toBe((shares[0] ?? 0) * (ratio[i] ?? 1)));
    }
  });

  it('capital accounts: payments equal the cash left after outsiders', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A19.format-capital-accounts', seed);
      const paid = sum((q.answer.find((r) => r.label === 'To Bank A/c')?.cells ?? []).map((c) => c ?? 0));
      const bs = q.prompt.tables?.[0]?.rows ?? [];
      const bank = num(bs.find((r) => r[2] === 'Bank')?.[3]);
      const loanRow = bs.find((r) => (r[0] ?? '').endsWith('’s Loan'));
      const inflow = ['Machinery realised', 'Furniture realised', 'Debtors realised'].reduce((a, l) => a + num(factOf(q, l)), 0);
      expect(paid, `seed ${seed}`).toBe(bank + inflow - num(factOf(q, 'Creditors settled for')) - num(factOf(q, 'Realisation expenses paid')) - (loanRow ? num(loanRow[1]) : 0));
    }
  });

  it('capital shortfall: amounts paid add up to the cash and the loss follows the profit-sharing ratio', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A19.format-settlement-order', seed);
      const { names, ratio } = firmOf(q.prompt.text);
      const total = q.answer.at(-1);
      expect(total?.cells[1]).toBe(money(q.prompt.text)[0]);
      const losses = names.map((n) => {
        const r = q.answer.find((x) => x.label === `${n}’s capital`);
        return (r?.cells[0] ?? 0) - (r?.cells[1] ?? 0);
      });
      losses.forEach((l, i) => expect(l * (ratio[0] ?? 1)).toBe((losses[0] ?? 0) * (ratio[i] ?? 1)));
    }
  });

  it('deficiency under fixed capitals is shared in the capital ratio', () => {
    for (const seed of SEEDS) {
      const q = build<NumericQuestion>('A19.deficiency-fixed', seed);
      const X = /(\p{L}+) is insolvent/u.exec(q.prompt.text)?.[1] ?? '';
      const A = /borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1] ?? '';
      const { names } = firmOf(q.prompt.text);
      const d = money(q.prompt.text)[0] ?? 0;
      const B = names.find((n) => n !== X && n !== A) ?? '';
      const [ca, cb] = [num(factOf(q, `${A}’s fixed capital`)), num(factOf(q, `${B}’s fixed capital`))];
      expect(q.answer * (ca + cb)).toBeCloseTo(d * ca, 6);
    }
  });

  it('full insolvency: bank closes, and the capital columns balance', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('A19.set-full-insolvency', seed);
      const [a, b, c] = q.items as FormatQuestion[];
      for (const f of [a, c]) {
        const total = f?.answer.at(-1);
        const body = (f?.answer ?? []).filter((r) => !r.subtotal);
        expect(sum(body.map((r) => r.cells[0] ?? 0)), `seed ${seed}`).toBe(total?.cells[0]);
        expect(sum(body.map((r) => r.cells[1] ?? 0)), `seed ${seed}`).toBe(total?.cells[1]);
      }
      const total = b?.answer.at(-1);
      for (let col = 0; col < 3; col++) {
        const body = (b?.answer ?? []).filter((r) => !r.subtotal);
        expect(sum(body.filter((r) => r.label.startsWith('To ')).map((r) => r.cells[col] ?? 0)), `seed ${seed} col ${col}`).toBe(total?.cells[col]);
        expect(sum(body.filter((r) => r.label.startsWith('By ')).map((r) => r.cells[col] ?? 0)), `seed ${seed} col ${col}`).toBe(total?.cells[col]);
      }
    }
  });

  it('all partners insolvent: deficiency rows add up to what the creditors lose', () => {
    for (const seed of SEEDS) {
      const q = build<FormatQuestion>('A19.format-all-insolvent', seed);
      const def = sum((q.answer.find((r) => r.label === 'By Deficiency A/c')?.cells ?? []).map((c) => c ?? 0));
      const estates = sum((q.prompt.tables?.[0]?.rows[1] ?? []).slice(1).map(num));
      const cash = num(factOf(q, 'Bank balance')) + num(factOf(q, 'Realised from')) - num(factOf(q, 'Realisation expenses')) + estates;
      expect(def, `seed ${seed}`).toBe(num(factOf(q, 'Creditors')) - cash);
    }
  });

  it('distribution statements end with a loss in the profit-sharing ratio', () => {
    for (const id of ['A19.set-maximum-loss', 'A19.set-relative-capital']) {
      for (const seed of SEEDS) {
        const q = build<SetQuestion>(id, seed);
        const st = q.items[2] as FormatQuestion;
        const { ratio } = firmOf(q.prompt.text);
        const loss = (st.answer.at(-1)?.cells ?? []).slice(2).map((c) => c ?? 0);
        loss.forEach((l, i) => expect(l * (ratio[0] ?? 1), `${id} seed ${seed}`).toBe((loss[0] ?? 0) * (ratio[i] ?? 1)));
      }
    }
  });
});
