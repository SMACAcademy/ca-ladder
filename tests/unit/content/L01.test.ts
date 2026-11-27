import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L01';
import { BODY, FRAME, readBack, readLabelled, sequenceText } from '@/generators/L/L01.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L01.mcq-source-of-law', 'mcq', 'easy', 'c1'],
  ['L01.tf-sources', 'tf', 'medium', 'c1'],
  ['L01.mcq-law-making-order', 'mcq', 'medium', 'c2'],
  ['L01.mcq-bill-route', 'mcq', 'complex', 'c2'],
  ['L01.tf-law-making', 'tf', 'easy', 'c2'],
  ['L01.mcq-enforcement', 'mcq', 'easy', 'c3'],
  ['L01.tf-enforcement', 'tf', 'medium', 'c3'],
  ['L01.mcq-court-order', 'mcq', 'easy', 'c4'],
  ['L01.mcq-appeal-forum', 'mcq', 'medium', 'c4'],
  ['L01.set-appeal-route', 'set', 'complex', 'c4'],
  ['L01.tf-judiciary', 'tf', 'medium', 'c4'],
  ['L01.long-note-judiciary', 'long', 'complex', 'c4'],
  ['L01.mcq-ministry-role', 'mcq', 'easy', 'c5'],
  ['L01.tf-ministries', 'tf', 'medium', 'c5'],
  ['L01.mcq-corporate-regulator', 'mcq', 'easy', 'c6'],
  ['L01.tf-mca-ibbi', 'tf', 'medium', 'c6'],
  ['L01.mcq-financial-regulator', 'mcq', 'easy', 'c7'],
  ['L01.tf-sebi-rbi', 'tf', 'medium', 'c7'],
  ['L01.set-match-regulator', 'set', 'medium', 'c8'],
  ['L01.mcq-regulator-near-miss', 'mcq', 'complex', 'c8'],
  ['L01.long-note-regulator', 'long', 'complex', 'c8'],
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
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

const NAME_FREE = ['L01.mcq-bill-route', 'L01.mcq-ministry-role'];

const optionOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;

describe('L01 Indian regulatory framework generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(15);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L01']);
    }
  });

  it('all L01 templates pass the harness over 300 seeds', () => {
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

  it('every question names the framework first in its conventions', () => {
    for (const t of templates) {
      for (const seed of [1, 9, 17]) {
        const q = buildQuestion(t, seed).question;
        expect(q.conventions[0], t.id).toBe(FRAME);
        if (q.kind === 'set') for (const item of q.items) expect(item.conventions[0], item.id).toBe(FRAME);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        prompts.add([q.prompt.text, ...(q.kind === 'set' ? q.items.map((i) => i.prompt.text) : [])].join('|'));
      }
      // A bank without names (each true/false bank, the Bill-route and ministry banks) has seven or eight entries; every other template varies more.
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(t.kind === 'tf' || NAME_FREE.includes(t.id) ? 6 : 10);
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(20);
        expect(q.errors.every((e) => e.value !== q.answer && e.key === true), t.id).toBe(true);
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

  it('set answers can be marked correct with their own answers, and each item has a key mistake', () => {
    for (const t of templates.filter((x) => x.kind === 'set')) {
      for (const seed of [5, 6, 7]) {
        const q = buildQuestion(t, seed).question as SetQuestion;
        expect(q.items).toHaveLength(4);
        for (const item of q.items) {
          if (item.kind !== 'mcq') throw new Error('set items are mcq');
          expect(mark(item, { kind: 'mcq', option: item.answer }).correct, `${t.id} ${item.id}`).toBe(true);
          expect(item.errors.filter((e) => e.key === true), item.id).toHaveLength(1);
        }
      }
    }
  });

  it('short notes have four one-mark points', () => {
    for (const t of templates.filter((x) => x.kind === 'long')) {
      for (const seed of [1, 2, 3, 4]) {
        const q = buildQuestion(t, seed).question as LongQuestion;
        expect(q.marks, t.id).toBe(4);
        expect(q.steps.map((s) => s.marks), t.id).toEqual([1, 1, 1, 1]);
        expect(q.prompt.text, t.id).toMatch(/Write a short note on .+\. \(4 marks\)$/);
        expect(q.working.map((w) => w.title), t.id).toEqual(q.steps.map((s) => s.text.split(':')[0]));
      }
    }
  });

  it('names no source or case, and prints no membership or judge count', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|the book|\bv\.\s|\bvs\.?\s|AIR \d|SCC/i);
          expect(s, t.id).not.toMatch(/\b\d+ (?:judges|members|whole-time members|departments)\b/i);
        }
      }
    }
  });
});

describe('L01 hand-computed checks', () => {
  it('reads a filled statement back to its tokens', () => {
    expect(readBack('{p} asks the {body} and the {body}', 'Ritu Sharma asks the RBI and the RBI')).toEqual({ p: 'Ritu Sharma', body: 'RBI' });
    expect(readBack('{p} asks the {body} and the {body}', 'Ritu Sharma asks the RBI and the IBBI')).toBeNull();
  });

  it('writes a sequence of labels by hand', () => {
    const shown = ['C', 'A', 'D', 'B'];
    expect(sequenceText(shown, ['A', 'B', 'C', 'D'])).toBe('(ii), (iv), (i), (iii)');
    expect(readLabelled('Arrange:\n(i) High Court\n(ii) Supreme Court of India')).toEqual(['High Court', 'Supreme Court of India']);
  });

  const RANK = ['Supreme Court of India', 'High Court', 'Court of the District Judge', 'Court of Session', 'Court of the Civil Judge (Senior Division)', 'Court of the Chief Judicial Magistrate', 'Court of the Civil Judge (Junior Division)', 'Court of a Judicial Magistrate of the first class', 'Court of a Judicial Magistrate of the second class'];

  it('court order: the answer lists the courts from the highest down, and every wrong order swaps one pair', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<McqQuestion>('L01.mcq-court-order', seed);
      const shown = readLabelled(q.prompt.text);
      const civilOnly = shown.some((s) => /Civil Judge|District Judge/.test(s));
      const criminalOnly = shown.some((s) => /Session|Magistrate/.test(s));
      expect(civilOnly && criminalOnly, q.prompt.text).toBe(false);
      const sorted = [...shown].sort((a, b) => RANK.indexOf(a) - RANK.indexOf(b));
      expect(optionOf(q)).toBe(sequenceText(shown, sorted));
      for (const o of q.options) {
        if (o.id === q.answer) continue;
        const seq = o.text.split(', ');
        const right = (optionOf(q) ?? '').split(', ');
        expect(seq.filter((x, i) => x !== right[i]), o.text).toHaveLength(2);
      }
    }
  });

  const STAGE_ORDER = [/first reading/, /second reading/, /third reading/, /Rajya Sabha/, /^Assent/, /^Publication/];

  it('law-making order: introduction, readings, the other House, assent, publication', () => {
    for (let seed = 1; seed <= 80; seed++) {
      const q = build<McqQuestion>('L01.mcq-law-making-order', seed);
      const shown = readLabelled(q.prompt.text);
      const rank = (s: string) => STAGE_ORDER.findIndex((re) => re.test(s));
      expect(shown.every((s) => rank(s) >= 0)).toBe(true);
      const sorted = [...shown].sort((a, b) => rank(a) - rank(b));
      expect(optionOf(q)).toBe(sequenceText(shown, sorted));
      const key = q.errors.find((e) => e.key === true);
      if (shown.some((s) => /^Assent/.test(s)) && !/^Assent/.test(sorted[0] ?? '')) expect(key?.mistake).toMatch(/^Put “Assent of the President” before/);
    }
  });

  it('appeals: each order goes to the forum the law names', () => {
    const expected: [RegExp, string][] = [
      [/lost (?:its|an) appeal before/, 'The Supreme Court of India'],
      [/National Company Law Tribunal (?:passes|admits)/, 'The National Company Law Appellate Tribunal (NCLAT)'],
      [/Competition Commission/, 'The National Company Law Appellate Tribunal (NCLAT)'],
      [/^SEBI imposes/, 'The Securities Appellate Tribunal (SAT)'],
      [/Debts Recovery Tribunal/, 'The Debts Recovery Appellate Tribunal'],
      [/Court of Session convicts/, 'The High Court'],
      [/Judicial Magistrate of the first class convicts/, 'The Court of Session'],
    ];
    const answerFor = (text: string) => expected.find(([re]) => re.test(text))?.[1];
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<McqQuestion>('L01.mcq-appeal-forum', seed);
      expect(optionOf(q), q.prompt.text).toBe(answerFor(q.prompt.text));
      const s = build<SetQuestion>('L01.set-appeal-route', seed);
      for (const item of s.items) expect(optionOf(item as McqQuestion), item.prompt.text).toBe(answerFor(item.prompt.text.replace(/^\([a-d]\) /, '')));
    }
  });

  it('match: each body appears once and each function goes to its own body', () => {
    const owner: [RegExp, string][] = [
      [/Budget|taxes|disinvestment/, BODY.mof],
      [/Registrars|Liability Partnership|Companies Act/, BODY.mca],
      [/brokers|investors|insider/, BODY.sebi],
      [/notes|banks|non-banking/, BODY.rbi],
      [/insolvency|information utilities/, BODY.ibbi],
      [/Drafts|interpretation|judges/, BODY.mlj],
    ];
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<SetQuestion>('L01.set-match-regulator', seed);
      const answers = q.items.map((i) => optionOf(i as McqQuestion));
      expect(new Set(answers).size).toBe(4);
      for (const item of q.items) expect(optionOf(item as McqQuestion), item.prompt.text).toBe(owner.find(([re]) => re.test(item.prompt.text))?.[1]);
    }
  });

  it('regulator questions: the answer is one of the six bodies and the wrong options are other bodies', () => {
    const bodies = new Set(Object.values(BODY));
    for (const id of ['L01.mcq-ministry-role', 'L01.mcq-corporate-regulator', 'L01.mcq-financial-regulator', 'L01.mcq-regulator-near-miss']) {
      for (let seed = 1; seed <= 40; seed++) {
        const q = build<McqQuestion>(id, seed);
        for (const o of q.options) expect(bodies.has(o.text), `${id} ${o.text}`).toBe(true);
      }
    }
  });

  it('spot checks: listed lender goes to the RBI, valuer to the IBBI, an amending Bill to the law ministry', () => {
    const seen = new Map<string, string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = build<McqQuestion>('L01.mcq-regulator-near-miss', seed);
      if (/non-banking financial company/.test(q.prompt.text)) seen.set('nbfc', optionOf(q) ?? '');
      if (/registered as a valuer/.test(q.prompt.text)) seen.set('valuer', optionOf(q) ?? '');
      if (/A Bill amending/.test(q.prompt.text)) seen.set('bill', optionOf(q) ?? '');
    }
    expect(seen.get('nbfc')).toBe(BODY.rbi);
    expect(seen.get('valuer')).toBe(BODY.ibbi);
    expect(seen.get('bill')).toBe(BODY.mlj);
  });

  it('short note on a body covers what it is and three functions, under the body named', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const q = build<LongQuestion>('L01.long-note-regulator', seed);
      const body = /role of the (.+)\. \(4 marks\)$/.exec(q.prompt.text)?.[1];
      expect(Object.values(BODY)).toContain(body);
      if (body === BODY.sebi) expect(q.steps[0]?.text).toMatch(/1988.*1992/);
      if (body === BODY.rbi) expect(q.steps[0]?.text).toMatch(/1 April 1935/);
      if (body === BODY.ibbi) expect(q.steps[0]?.text).toMatch(/1 October 2016/);
      if (body === BODY.mlj) expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Legislative Department', 'Department of Legal Affairs', 'Litigation', 'Department of Justice']);
    }
  });
});
