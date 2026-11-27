import { describe, expect, it } from 'vitest';
import type { EntryQuestion, McqQuestion, NumericQuestion, Question, Response, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A03';
import { readPrompt, readSentence } from '@/generators/A/A03.check';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

const DENYLIST = loadDenylist();

const build = <Q extends Question>(id: string, seed: number): Q => {
  const t = templates.find((x) => x.id === id);
  if (t === undefined) throw new Error(id);
  return buildQuestion(t, seed).question as Q;
};

describe('A03 templates', () => {
  it('has the planned number of templates with unique ids and a topic id of A03', () => {
    expect(templates.length).toBeGreaterThanOrEqual(30);
    expect(templates.length).toBeLessThanOrEqual(36);
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
    for (const t of templates) expect(t.topicId).toBe('A03');
  });

  it('every template passes the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 30_000);

  it('every answer earns full marks and no listed mistake does, over 40 seeds', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'mcq') {
          expect(mark(q, { kind: 'mcq', option: q.answer }).correct).toBe(true);
          for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).correct, t.id).toBe(false);
        }
        if (q.kind === 'entry') {
          expect(mark(q, { kind: 'entry', lines: q.answer }).correct).toBe(true);
          for (const e of q.errors) expect(mark(q, { kind: 'entry', lines: e.value }).correct, t.id).toBe(false);
        }
        if (q.kind === 'numeric') {
          expect(mark(q, { kind: 'numeric', text: String(q.answer) }).correct).toBe(true);
          for (const e of q.errors) expect(e.value, t.id).not.toBe(q.answer);
        }
      }
    }
  }, 30_000);

  it('every mistake on an entry balances and uses offered accounts, so it can be keyed in', () => {
    const total = (ls: EntryQuestion['answer'], s: 'dr' | 'cr') => ls.filter((l) => l.side === s).reduce((a, l) => a + l.amount, 0);
    for (const t of templates.filter((x) => x.kind === 'entry')) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = buildQuestion(t, seed).question as EntryQuestion;
        for (const e of q.errors) {
          expect(total(e.value, 'dr'), `${t.id} ${e.mistake}`).toBe(total(e.value, 'cr'));
          for (const l of e.value) expect(q.accounts, `${t.id} ${e.mistake}`).toContain(l.account);
        }
      }
    }
  });

  it('mcq options never tie, and no text names a source', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        if (q.kind === 'mcq') expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        for (const s of visibleStrings(q)) expect(s).not.toMatch(/study material|the book\b|ICAI/);
      }
    }
  });
});

describe('A03 hand-worked checks', () => {
  it('reads a settlement sentence by hand', () => {
    expect(readSentence('Kiran Joshi, who owed ₹ 50,000, paid ₹ 48,000 by cheque in full settlement.')).toEqual([
      { account: 'Bank A/c', side: 'dr', amount: 48000 },
      { account: 'Discount Allowed A/c', side: 'dr', amount: 2000 },
      { account: 'Kiran Joshi A/c', side: 'cr', amount: 50000 },
    ]);
  });

  it('reads a purchase with CGST and SGST at 9% each', () => {
    expect(readSentence('Bought goods for resale from Rekha Stores for ₹ 1,00,000 plus CGST and SGST at 9% each, on credit.')).toEqual([
      { account: 'Purchases A/c', side: 'dr', amount: 100000 },
      { account: 'Input CGST A/c', side: 'dr', amount: 9000 },
      { account: 'Input SGST A/c', side: 'dr', amount: 9000 },
      { account: 'Rekha Stores A/c', side: 'cr', amount: 118000 },
    ]);
  });

  it('reads a sale at a price including IGST at 18%', () => {
    expect(readSentence('Sold goods to Deepa Nair for ₹ 1,18,000 including IGST at 18%, on credit.')).toEqual([
      { account: 'Deepa Nair A/c', side: 'dr', amount: 118000 },
      { account: 'Sales A/c', side: 'cr', amount: 100000 },
      { account: 'Output IGST A/c', side: 'cr', amount: 18000 },
    ]);
  });

  it('reads goods drawn with input tax reversed', () => {
    expect(readSentence('The owner took goods costing ₹ 20,000 for personal use; they had been bought with CGST and SGST at 9% each.')).toEqual([
      { account: 'Drawings A/c', side: 'dr', amount: 23600 },
      { account: 'Purchases A/c', side: 'cr', amount: 20000 },
      { account: 'Input CGST A/c', side: 'cr', amount: 1800 },
      { account: 'Input SGST A/c', side: 'cr', amount: 1800 },
    ]);
  });

  it('a recovered bad debt never touches the customer’s account', () => {
    expect(readSentence('A debt of ₹ 30,000 from Harish Gupta was written off last year; Harish Gupta has now paid ₹ 5,000 by cheque.')).toEqual([
      { account: 'Bank A/c', side: 'dr', amount: 5000 },
      { account: 'Bad Debts Recovered A/c', side: 'cr', amount: 5000 },
    ]);
  });

  it('every sentence-based entry question is read by the independent reader', () => {
    for (const t of templates.filter((x) => x.kind === 'entry' && x.id !== 'A03.entry-opening' && x.id !== 'A03.entry-gst-set-off')) {
      const q = buildQuestion(t, 7).question as EntryQuestion;
      expect(readPrompt(q.prompt.text), t.id).not.toBeNull();
    }
  });

  it('GST set-off leaves CGST credit unused rather than paying SGST with it', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('A03.numeric-gst-cash', seed);
      const [c, s, i] = (q.prompt.tables?.[0]?.rows ?? []).map((r) => [Number((r[1] ?? '').replace(/\D/g, '')), Number((r[2] ?? '').replace(/\D/g, ''))] as const);
      if (!c || !s || !i) throw new Error('table');
      const spare = c[1] - c[0];
      expect(spare).toBeGreaterThan(0);
      expect(q.answer).toBe(s[0] - s[1] + Math.max(i[0] - i[1] - spare, 0));
    }
  });

  it('a profit-or-loss answer always says which it is', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('A03.mcq-profit-or-loss', seed);
      const answer = q.options.find((o) => o.id === q.answer)?.text ?? '';
      expect(answer).toMatch(/^(Profit|Loss) of ₹ /);
    }
  });

  it('true/false statements come out both ways', () => {
    const seen = new Set<boolean>();
    for (let seed = 1; seed <= 30; seed++) seen.add(build<TfQuestion>('A03.tf-gst', seed).answer);
    expect(seen.size).toBe(2);
  });

  it('sets mark in full when answered in full', () => {
    for (const id of ['A03.set-journalise-month', 'A03.set-journalise-gst', 'A03.set-classify-accounts']) {
      const q = build<SetQuestion>(id, 3);
      const items: Response[] = q.items.map((i) => (i.kind === 'entry' ? { kind: 'entry', lines: i.answer } : i.kind === 'mcq' ? { kind: 'mcq', option: i.answer } : { kind: 'skip' }));
      const r = mark(q, { kind: 'set', items });
      expect(r.correct, id).toBe(true);
      expect(r.score, id).toBe(q.marks);
    }
  });
});
