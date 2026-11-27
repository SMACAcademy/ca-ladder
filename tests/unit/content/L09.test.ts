import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L09';
import { BAILEE, BAILOR, ESSENTIALS, FINDER, GRATUITOUS, LIEN, OWNER_LOST, OWNER_READY, OWNER_REFUSED, SALE_NO, SALE_YES, SPOILING } from '@/generators/L/L09.bailment';
import { EVENT_KEY, EVENTS } from '@/generators/L/L09.cases';
import { FROM_PAWNEE, FROM_PAWNOR, NON_OWNER, PAWNEE, PLEDGE } from '@/generators/L/L09.pledge';
import { ACT, optionText, readBack, rupeesIn } from '@/generators/L/L09.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L09.tf-essentials', 'tf', 'easy', 'c1'],
  ['L09.mcq-is-bailment', 'mcq', 'medium', 'c1'],
  ['L09.tf-bailor', 'tf', 'easy', 'c2'],
  ['L09.mcq-bailor-liable', 'mcq', 'medium', 'c2'],
  ['L09.tf-bailee', 'tf', 'medium', 'c3'],
  ['L09.mcq-who-bears-loss', 'mcq', 'medium', 'c3'],
  ['L09.tf-gratuitous', 'tf', 'medium', 'c4'],
  ['L09.mcq-recall-amount', 'mcq', 'easy', 'c4'],
  ['L09.tf-finder', 'tf', 'medium', 'c5'],
  ['L09.mcq-finder-sell', 'mcq', 'complex', 'c5'],
  ['L09.tf-lien', 'tf', 'easy', 'c6'],
  ['L09.mcq-lien-type', 'mcq', 'easy', 'c6'],
  ['L09.tf-pledge', 'tf', 'easy', 'c7'],
  ['L09.tf-non-owner', 'tf', 'medium', 'c8'],
  ['L09.mcq-pledge-valid', 'mcq', 'medium', 'c8'],
  ['L09.tf-pawnee', 'tf', 'medium', 'c9'],
  ['L09.mcq-pawnee-sale', 'mcq', 'complex', 'c9'],
  ['L09.set-loss-events', 'set', 'complex', 'c3'],
  ['L09.long-bailee-case', 'long', 'complex', 'c3'],
  ['L09.long-lien-case', 'long', 'complex', 'c6'],
  ['L09.long-pledge-case', 'long', 'complex', 'c8'],
  ['L09.long-pawnee-case', 'long', 'complex', 'c9'],
  ['L09.long-distinguish', 'long', 'medium', 'c7'],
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
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

/** Figures in the first table row, read back from '₹ 1,20,000' cells. */
const figures = (q: Question) => (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => rupeesIn(c)[0] ?? NaN);

describe('L09 bailment and pledge generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L09']);
    }
  });

  it('all L09 templates pass the harness over 300 seeds', () => {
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
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('every question states the Act, cites sections only as "Section N" and names no case or source', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions, t.id).toContain(ACT);
        if (q.kind === 'set') for (const item of q.items) expect(item.conventions, t.id).toContain(ACT);
        for (const s of visibleStrings(q)) {
          expect(s, t.id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|\bv\.\s|\bvs\.?\s|\bAIR\b|\bSCC\b|study material|the book\b|textbook|\bauthors?\b/i);
          expect(s, t.id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
          expect(s, t.id).not.toMatch(/\.\.|\.,/);
        }
      }
    }
  });

  it('true/false banks are balanced and every statement is unique', () => {
    for (const bank of [ESSENTIALS, BAILOR, BAILEE, GRATUITOUS, FINDER, LIEN, PLEDGE, NON_OWNER, PAWNEE]) {
      const trues = bank.filter((s) => s.answer).length;
      expect(trues).toBeGreaterThanOrEqual(5);
      expect(bank.length - trues).toBeGreaterThanOrEqual(4);
      expect(new Set(bank.map((s) => s.text)).size).toBe(bank.length);
      expect(new Set(bank.map((s) => s.id)).size).toBe(bank.length);
    }
  });

  it('true/false verdicts come out about evenly', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 100; seed++) if ((buildQuestion(t, seed).question as TfQuestion).answer) trues++;
      expect(trues, t.id).toBeGreaterThan(30);
      expect(trues, t.id).toBeLessThan(70);
    }
  });

  it('every mcq marks its own answer right and each wrong option wrong with its named slip', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
        expect(q.errors.map((e) => e.value).sort(), t.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
        for (const e of q.errors) expect(mark(q, { kind: 'mcq', option: e.value }).feedback?.mistake, t.id).toBe(e.mistake);
      }
    }
  });

  it('no wrong option on a yes/no law question reaches the right conclusion', () => {
    const conclusion = (s: string) => s.split(':')[0]?.trim();
    for (const id of ['L09.mcq-is-bailment', 'L09.mcq-bailor-liable', 'L09.mcq-who-bears-loss', 'L09.mcq-pledge-valid', 'L09.mcq-finder-sell']) {
      for (let seed = 1; seed <= 60; seed++) {
        const q = build<McqQuestion>(id, seed);
        const right = conclusion(optionText(q, q.answer));
        for (const o of q.options.filter((x) => x.id !== q.answer)) expect(conclusion(o.text), `${id} ${seed}: ${o.text}`).not.toBe(right);
      }
    }
  });

  it('early recall costs the excess of the loss over the benefit, if any (hand check)', () => {
    let nil = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L09.mcq-recall-amount', seed);
      const [loss = 0, benefit = 0] = figures(q);
      const due = Math.max(loss - benefit, 0);
      if (due === 0) nil++;
      expect(optionText(q, q.answer)).toBe(due === 0 ? 'Nil' : `₹ ${due.toLocaleString('en-IN')}`);
    }
    expect(nil).toBeGreaterThan(0);
  });

  it('a finder may sell only with an owner lost or refusing and a ground of sale (hand check)', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 150; seed++) {
      const q = build<McqQuestion>('L09.mcq-finder-sell', seed);
      const [value = 0, charges = 0] = figures(q);
      const t = q.prompt.text;
      expect(charges).toBeLessThan(value);
      const twoThirds = (2 * value) / 3;
      expect(Number.isInteger(charges)).toBe(true);
      expect(charges).not.toBe(twoThirds);
      const owner = t.includes(OWNER_LOST) ? 'lost' : t.includes(OWNER_REFUSED) ? 'refused' : t.includes(OWNER_READY) ? 'ready' : '';
      expect(owner).not.toBe('');
      const can = owner !== 'ready' && (t.includes(SPOILING) || charges > twoThirds);
      expect(optionText(q, q.answer).startsWith(can ? SALE_YES : SALE_NO)).toBe(true);
      seen.add(`${owner}-${can}`);
      if (optionText(q, q.answer).includes('below two-thirds')) {
        expect(charges).toBeLessThan(twoThirds);
        expect(charges).toBeGreaterThan(value / 2);
      }
    }
    expect([...seen].sort()).toEqual(['lost-false', 'lost-true', 'ready-false', 'refused-true']);
  });

  it('after a sale the shortfall or surplus is measured against debt, interest and expenses (hand check)', () => {
    const dirs = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L09.mcq-pawnee-sale', seed);
      const [debt = 0, interest = 0, expenses = 0, sale = 0] = figures(q);
      const balance = sale - debt - interest - expenses;
      const shown = optionText(q, q.answer);
      expect(rupeesIn(shown)[0]).toBe(Math.abs(balance));
      expect(shown.endsWith(balance > 0 ? FROM_PAWNEE : FROM_PAWNOR)).toBe(true);
      dirs.add(balance > 0 ? 'surplus' : 'shortfall');
      const slips = q.options.filter((o) => o.id !== q.answer).map((o) => rupeesIn(o.text)[0] ?? 0);
      expect(slips).toContain(Math.abs(sale - debt));
      expect(slips).toContain(Math.abs(sale - debt - interest));
    }
    expect(dirs.size).toBe(2);
  });

  it('the loss set mixes verdicts and each verdict follows its event', () => {
    expect(Object.keys(EVENT_KEY).sort()).toEqual(EVENTS.map((e) => e.id).sort());
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L09.set-loss-events', seed);
      const verdicts = q.items.map((i) => (i as TfQuestion).answer);
      expect(verdicts).toContain(true);
      expect(verdicts).toContain(false);
      const lines = (q.prompt.text.split('\n\n')[1] ?? '').split('\n');
      lines.forEach((line, n) => {
        const event = EVENTS.find((e) => readBack(e.text, line.slice(4)) !== null);
        expect(event, line).toBeDefined();
        expect(verdicts[n]).toBe(EVENT_KEY[event?.id ?? '']);
      });
    }
  });

  it('law-case long answers follow provision, facts applied, conclusion, variation, variation conclusion (2/2/1/1/1)', () => {
    for (const id of ['L09.long-bailee-case', 'L09.long-lien-case', 'L09.long-pledge-case', 'L09.long-pawnee-case']) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => [s.text.split(':')[0], s.marks])).toEqual([
          ['Provision', 2],
          ['Facts applied', 2],
          ['Conclusion', 1],
          ['Variation', 1],
          ['Variation conclusion', 1],
        ]);
        expect(q.steps[0]?.text).toMatch(/Section \d+/);
        expect(q.prompt.text).toMatch(/What would be your answer/);
        expect(q.explanation).toContain(' On the changed facts: ');
        expect(mark(q, { kind: 'long', tickedSteps: [0, 1, 2, 3, 4] }).score).toBe(7);
      }
    }
  });

  it('case figures add up (hand check)', () => {
    const texts = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<LongQuestion>('L09.long-pawnee-case', seed);
      texts.add(q.steps.map((s) => s.text).join(' '));
    }
    const sale = [...texts].find((t) => t.includes('₹ 2,40,000'));
    expect(sale).toContain('₹ 60,000');
    expect(sale).toContain('₹ 50,000');
    expect(300000 - 240000).toBe(60000);
    expect(350000 - 300000).toBe(50000);
  });

  it('the distinction answer gives six one-mark points', () => {
    const q = build<LongQuestion>('L09.long-distinguish', 1);
    expect(q.marks).toBe(6);
    expect(q.steps).toHaveLength(6);
  });
});
