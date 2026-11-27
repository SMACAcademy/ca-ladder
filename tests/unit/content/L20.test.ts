import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L20';
import { deadlines, deadlinesB } from '@/generators/L/L20.dishonour';
import { payableOn } from '@/generators/L/L20.maturity';
import { ACT, COMPLAINT_MONTHS, DEPOSIT_PCT, ENDORSER_RATE, FINE_TIMES, INTERIM_PCT, NOTICE_DAYS, PAY_DAYS, VALIDITY_MONTHS, addDays, addMonths, fmt, parseDay, plusDaysB, plusMonthsB, readBack, weekday, weekdayB } from '@/generators/L/L20.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L20.mcq-feature', 'mcq', 'easy', 'c1'],
  ['L20.tf-nature', 'tf', 'easy', 'c1'],
  ['L20.mcq-identify-instrument', 'mcq', 'easy', 'c2'],
  ['L20.mcq-valid-note', 'mcq', 'medium', 'c2'],
  ['L20.set-match-instrument', 'set', 'medium', 'c2'],
  ['L20.mcq-classify-instrument', 'mcq', 'medium', 'c3'],
  ['L20.mcq-inland-foreign', 'mcq', 'medium', 'c3'],
  ['L20.tf-classification', 'tf', 'medium', 'c3'],
  ['L20.set-match-endorsement', 'set', 'medium', 'c4'],
  ['L20.tf-negotiation', 'tf', 'easy', 'c4'],
  ['L20.mcq-delivery', 'mcq', 'medium', 'c4'],
  ['L20.mcq-holder-in-due-course', 'mcq', 'medium', 'c5'],
  ['L20.long-holder-in-due-course', 'long', 'complex', 'c5'],
  ['L20.mcq-maturity-months', 'mcq', 'easy', 'c6'],
  ['L20.mcq-maturity-term', 'mcq', 'medium', 'c6'],
  ['L20.mcq-maturity-holiday', 'mcq', 'complex', 'c6'],
  ['L20.tf-presentment', 'tf', 'medium', 'c6'],
  ['L20.mcq-presentment', 'mcq', 'medium', 'c6'],
  ['L20.mcq-s138-timeline', 'mcq', 'medium', 'c7'],
  ['L20.mcq-s138-applies', 'mcq', 'medium', 'c7'],
  ['L20.num-s138-sums', 'numeric', 'medium', 'c7'],
  ['L20.tf-s138', 'tf', 'medium', 'c7'],
  ['L20.set-cheque-case', 'set', 'complex', 'c7'],
  ['L20.long-s138', 'long', 'complex', 'c7'],
  ['L20.mcq-notice-of-dishonour', 'mcq', 'medium', 'c8'],
  ['L20.num-compensation', 'numeric', 'medium', 'c8'],
  ['L20.mcq-compensation-rules', 'mcq', 'medium', 'c8'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'tf':
      return { ...q, answer: !q.answer, errors: q.errors.map((e) => ({ ...e, value: q.answer })) };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'numeric':
      return { ...q, answer: q.answer + 100 };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

const optionOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;
const n = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));

describe('L20 Negotiable Instruments Act, 1881 generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L20']);
    }
  });

  it('all L20 templates pass the harness over 300 seeds', () => {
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

  it('every question names the governing Act first in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 9, 17]) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions[0], t.id).toBe(ACT);
        if (q.kind === 'set') for (const item of q.items) expect(item.conventions[0], item.id).toBe(ACT);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        prompts.add(q.prompt.text + JSON.stringify(q.prompt.tables ?? []) + (q.kind === 'set' ? q.items.map((i) => i.prompt.text).join() : ''));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(10);
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options and mark the key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19, 27]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.find((e) => e.key === true);
        expect(key, t.id).toBeDefined();
        expect(mark(q, { kind: 'mcq', option: key?.value ?? 'a' }).feedback?.mistake, t.id).toBe(key?.mistake);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('no yes/no option reaches the right conclusion for a wrong reason', () => {
    for (const id of ['L20.mcq-valid-note', 'L20.mcq-holder-in-due-course']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build<McqQuestion>(id, seed);
        const verdict = (s: string) => s.split(',')[0];
        const right = verdict(optionOf(q) ?? '');
        for (const o of q.options) if (o.id !== q.answer) expect(verdict(o.text), o.text).not.toBe(right);
      }
    }
  });

  it('set answers can be marked correct with their own answers', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [5, 6, 7]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        for (const item of q.items) {
          const r = item.kind === 'mcq' ? mark(item, { kind: 'mcq', option: item.answer }) : item.kind === 'tf' ? mark(item, { kind: 'tf', value: item.answer }) : null;
          expect(r?.correct, `${t.id} ${item.id}`).toBe(true);
        }
      }
    }
  });

  it('long answers follow provision, facts, conclusion, variation, variation conclusion for 2/2/1/1/1 of 7 marks', () => {
    for (const t of templates.filter((x) => x.kind === 'long')) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question as LongQuestion;
        expect(q.marks, t.id).toBe(7);
        expect(q.steps.map((s) => s.marks), t.id).toEqual([2, 2, 1, 1, 1]);
        expect(q.working.map((w) => w.title), t.id).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.prompt.text, t.id).toMatch(/\(b\) What would be your answer if /);
        expect(q.explanation, t.id).toMatch(/^On the facts given: .+ On the changed facts: /);
      }
    }
  });

  it('cites sections only as "Section N" and names no source or case', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|the book|\bv\.\s|\bvs\.?\s|\bs\.\s?\d|\bsec\.\s?\d|\bu\/s\b|AIR \d|SCC/i);
        }
      }
    }
  });
});

describe('L20 hand-computed checks', () => {
  it('the two date routes agree with each other and with the Act', () => {
    // Section 23: 30 and 31 August at three months both reach 30 November, then grace gives 3 December.
    for (const d of [30, 31]) expect(fmt(addDays(addMonths({ y: 2026, m: 8, d }, 3), 3))).toBe('3 December 2026');
    expect(fmt(addDays(addMonths({ y: 2026, m: 1, d: 31 }, 1), 3))).toBe('3 March 2026');
    for (let i = 0; i < 800; i++) {
      const x = addDays({ y: 2025, m: 1, d: 1 }, i);
      expect(weekdayB(x)).toBe(weekday(x));
      expect(plusDaysB(x, 45)).toEqual(addDays(x, 45));
      expect(plusMonthsB(x, 3)).toEqual(addMonths(x, 3));
    }
  });

  it('works the Section 138 timeline by hand', () => {
    const t = { cheque: { y: 2026, m: 1, d: 10 }, info: { y: 2026, m: 3, d: 2 }, received: { y: 2026, m: 3, d: 20 } };
    const d = deadlines(t);
    expect(deadlinesB(t)).toEqual(d);
    expect([VALIDITY_MONTHS, NOTICE_DAYS, PAY_DAYS, COMPLAINT_MONTHS]).toEqual([3, 30, 15, 1]);
    expect(fmt(d.lastPresent)).toBe('10 April 2026');
    expect(fmt(d.lastNotice)).toBe('1 April 2026');
    expect(fmt(d.lastPay)).toBe('4 April 2026');
    expect(fmt(d.earliest)).toBe('5 April 2026');
    expect(fmt(d.lastComplaint)).toBe('5 May 2026');
  });

  it('moves a due date back over Sundays and printed holidays', () => {
    // 2 August 2026 is a Sunday.
    expect(fmt(payableOn({ y: 2026, m: 8, d: 2 }, undefined))).toBe('1 August 2026');
    // A Monday holiday goes back over the Sunday to the Saturday.
    expect(fmt(payableOn({ y: 2026, m: 8, d: 3 }, { y: 2026, m: 8, d: 3 }))).toBe('1 August 2026');
    expect(fmt(payableOn({ y: 2026, m: 8, d: 5 }, { y: 2026, m: 8, d: 5 }))).toBe('4 August 2026');
    expect(fmt(payableOn({ y: 2026, m: 8, d: 5 }, undefined))).toBe('5 August 2026');
  });

  it('every maturity answer is worked from the printed facts', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<McqQuestion>('L20.mcq-maturity-months', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const date = parseDay(rows.find((r) => r[0] === 'Date of the instrument')?.[1]);
      const months = Number(/^(\d+) month/.exec(rows.find((r) => r[0] === 'Term')?.[1] ?? '')?.[1]);
      if (date === undefined) throw new Error('no date');
      expect(optionOf(q)).toBe(fmt(addDays(addMonths(date, months), 3)));
    }
  });

  it('a holiday answer is always a business day before the due date', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<McqQuestion>('L20.mcq-maturity-holiday', seed);
      const paid = parseDay(optionOf(q));
      if (paid === undefined) throw new Error('no date');
      expect(weekday(paid)).not.toBe(0);
    }
  });

  it('Section 138 sums use the current multiples', () => {
    expect([FINE_TIMES, INTERIM_PCT, DEPOSIT_PCT, ENDORSER_RATE]).toEqual([2, 20, 20, 18]);
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('L20.num-s138-sums', seed);
      const money = [...q.prompt.text.matchAll(/₹ [\d,]+/g)].map((m) => n(m[0]));
      if (/highest fine/.test(q.prompt.text)) expect(q.answer).toBe((money[0] ?? 0) * 2);
      else if (/interim/.test(q.prompt.text)) expect(q.answer).toBe((money[0] ?? 0) / 5);
      else expect(q.answer).toBe((money[1] ?? 0) / 5);
      expect(q.errors.every((e) => e.value !== q.answer), q.prompt.text).toBe(true);
    }
  });

  it('compensation is the amount paid, simple interest and expenses, in whole rupees', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<NumericQuestion>('L20.num-compensation', seed);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const paid = n(rows[0]?.[1]) + n(rows[1]?.[1]);
      expect(q.answer).toBe(paid + (paid * 18 * Number(rows[3]?.[1])) / 1200 + n(rows[2]?.[1]));
      expect(Number.isInteger(q.answer)).toBe(true);
    }
  });

  it('the case set judges the complaint and the officer from the facts', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<SetQuestion>('L20.set-cheque-case', seed);
      const [, , , e, f] = q.items;
      if (e?.kind !== 'tf' || f?.kind !== 'tf') throw new Error('kinds');
      seen.add(`${e.answer}${f.answer}${/LLP/.test(q.prompt.text)}`);
      expect(f.answer).toBe(/proceeded against along with/.test(f.prompt.text));
    }
    expect(seen.size).toBe(8);
  });

  it('the long answer on Section 138 reaches each outcome', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const q = build<LongQuestion>('L20.long-s138', seed);
      seen.add(`${q.steps[2]?.text} ${q.steps[4]?.text}`);
    }
    expect(seen.size).toBe(2);
  });

  it('reads a filled bank text back to its tokens', () => {
    expect(readBack('{p} pays {p}', 'A pays A')).toEqual({ p: 'A' });
    expect(readBack('{p} pays {p}', 'A pays B')).toBeNull();
  });
});
