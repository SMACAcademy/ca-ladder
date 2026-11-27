import { describe, expect, it } from 'vitest';
import type { McqQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { bankBuilders, fill, mcqOk, readBack, TF_ASK, type McqScenario, type TfEntry } from '@/generators/L/law.shared';

describe('fill and readBack', () => {
  it('fills tokens and reads them back; a repeated token must repeat its value', () => {
    const pattern = '{p} asks {q}, and {p} pays.';
    const text = fill(pattern, { p: 'Asha', q: 'Bimal' });
    expect(text).toBe('Asha asks Bimal, and Asha pays.');
    expect(readBack(pattern, text)).toEqual({ p: 'Asha', q: 'Bimal' });
    expect(readBack(pattern, 'Asha asks Bimal, and Chitra pays.')).toBeNull();
  });

  it('throws on a token with no value', () => {
    expect(() => fill('{p} and {q}', { p: 'Asha' })).toThrow('no value for token q');
  });

  it('reads a token across lines only with the s flag', () => {
    expect(readBack('Facts: {f}.', 'Facts: one\ntwo.')).toBeNull();
    expect(readBack('Facts: {f}.', 'Facts: one\ntwo.', 's')).toEqual({ f: 'one\ntwo' });
  });
});

const FRAME = 'Answer under the Test Act.';
const SCENARIOS: McqScenario[] = [
  {
    id: 's1',
    text: '{p} lends a book to {q}.',
    answer: 'A loan of goods',
    wrong: [
      { value: 'A sale', mistake: 'Took {p} to sell.', why: 'Nothing is paid.', key: true },
      { value: 'A gift', mistake: 'Took the book as given away.', why: '{q} must return it.' },
      { value: 'A pledge', mistake: 'Took the book as security.', why: 'No debt is secured.' },
    ],
    rule: 'Goods handed over to be returned are lent',
  },
];
const ENTRIES: TfEntry[] = [
  { id: 't1', text: '{p} may keep what {q} lent.', answer: false, reason: 'A borrower returns what was lent.', mistake: 'Thought {p} owns it.', why: 'Lending passes no ownership.' },
  { id: 't2', text: '{p} must return what {q} lent.', answer: true, reason: 'A borrower returns what was lent.', mistake: 'Thought {p} may keep it.', why: 'Lending passes no ownership.' },
];
const KEY = { t1: false, t2: true };
const pickVars = () => ({ p: 'Asha', q: 'Bimal' });
const ASK = 'What is the transaction?';

describe('bankBuilders', () => {
  it('builds a multiple-choice template whose verify reads the facts back against the key', () => {
    const { bankMcq } = bankBuilders({ topic: 'X01', frame: FRAME, pickVars });
    const t = bankMcq({ id: 'X01.lend', conceptId: 'c1', difficulty: 'easy', ask: ASK, scenarios: SCENARIOS, key: { s1: 'A loan of goods' }, hints: [] });
    expect([t.id, t.topicId, t.kind, t.marks, t.version]).toEqual(['X01.lend', 'X01', 'mcq', 1, 1]);
    const q = buildQuestion(t, 7).question as McqQuestion;
    expect(q.prompt.text).toBe(`Asha lends a book to Bimal.\n\n${ASK}`);
    expect(q.conventions[0]).toBe(FRAME);
    expect(q.working[0]?.title).toBe('Apply the rule');
    expect(q.explanation).toBe('A loan of goods. Goods handed over to be returned are lent');
    expect(mcqOk(q, 'A loan of goods')).toBe(true);
    expect(t.verify(q)).toBe(true);
    expect(t.verify({ ...q, conventions: ['Another frame.'] })).toBe(false);
  });

  it('takes the topic’s titles, explanation style and reader', () => {
    const reads: string[] = [];
    const { bankMcq, bankTf } = bankBuilders({
      topic: 'X02',
      frame: FRAME,
      pickVars,
      readBack: (pattern, text) => {
        reads.push(pattern);
        return readBack(pattern, text);
      },
      mcqTitle: 'Apply the provision',
      tfTitle: 'Check the statement',
      ruleOnly: true,
    });
    const m = bankMcq({ id: 'X02.lend', conceptId: 'c1', difficulty: 'easy', ask: ASK, scenarios: SCENARIOS, key: { s1: 'A loan of goods' }, hints: [] });
    const mq = buildQuestion(m, 3).question as McqQuestion;
    expect(mq.working[0]?.title).toBe('Apply the provision');
    expect(mq.explanation).toBe('Goods handed over to be returned are lent');
    const t = bankTf({ id: 'X02.return', conceptId: 'c1', difficulty: 'easy', entries: ENTRIES, key: KEY, hints: [] });
    const tq = buildQuestion(t, 3).question as TfQuestion;
    expect(tq.working[0]?.title).toBe('Check the statement');
    expect(m.verify(mq) && t.verify(tq)).toBe(true);
    expect(reads.length).toBeGreaterThan(0);
  });

  it('builds a true/false template that draws both verdicts and checks them against the key', () => {
    const { bankTf } = bankBuilders({ topic: 'X03', frame: FRAME, pickVars });
    const t = bankTf({ id: 'X03.return', conceptId: 'c1', difficulty: 'medium', entries: ENTRIES, key: KEY, hints: ['Who owns it?'], version: 2 });
    expect([t.kind, t.marks, t.version]).toEqual(['tf', 2, 2]);
    const verdicts = new Set<boolean>();
    for (let seed = 1; seed <= 20; seed++) {
      const q = buildQuestion(t, seed).question as TfQuestion;
      verdicts.add(q.answer);
      expect(q.prompt.text.startsWith(`${TF_ASK}\n\n`)).toBe(true);
      expect(q.explanation).toBe(`${q.answer ? 'True' : 'False'}. A borrower returns what was lent.`);
      expect(t.verify(q)).toBe(true);
      expect(t.verify({ ...q, answer: !q.answer })).toBe(false);
    }
    expect([...verdicts].sort()).toEqual([false, true]);
  });

  it('a template can pass its own token values', () => {
    const { bankTf } = bankBuilders({ topic: 'X04', frame: FRAME, pickVars });
    const t = bankTf({ id: 'X04.return', conceptId: 'c1', difficulty: 'easy', entries: ENTRIES, key: KEY, hints: [], vars: () => ({ p: 'Chitra', q: 'Deepak' }) });
    expect((buildQuestion(t, 1).question as TfQuestion).prompt.text).toContain('Chitra');
  });
});
