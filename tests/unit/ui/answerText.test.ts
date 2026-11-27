import { describe, expect, it } from 'vitest';
import type { Question, Response } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { sampleTemplates } from '@/generators/samples';
import { rightAnswerLines, yourAnswerLines } from '@/ui/mistakes/answerText';

function sample<K extends Question['kind']>(kind: K): Extract<Question, { kind: K }> {
  const template = sampleTemplates.find((t) => t.kind === kind);
  if (!template) throw new Error(`No ${kind} sample`);
  return buildQuestion(template, 7).question as Extract<Question, { kind: K }>;
}

/** No empty lines, no double spaces and nothing left at either end: the text rules for learner text. */
function clean(lines: string[]): boolean {
  return lines.every((l) => l.length > 0 && l === l.trim() && !l.includes('  ') && !l.includes('{{'));
}

describe('mistake answer text', () => {
  it('writes out the answer and the right answer of every kind as plain lines', () => {
    for (const template of sampleTemplates) {
      const q = buildQuestion(template, 7).question;
      const right = rightAnswerLines(q);
      expect(right.length, q.kind).toBeGreaterThan(0);
      expect(clean(right), `${q.kind}: ${right.join(' | ')}`).toBe(true);
      for (const response of [{ kind: 'skip' }, { kind: 'timeout' }] as Response[]) {
        expect(clean(yourAnswerLines(q, response)), q.kind).toBe(true);
      }
    }
  });

  it('names the option, value or entry the learner gave', () => {
    const mcq = sample('mcq');
    const other = mcq.options.find((o) => o.id !== mcq.answer);
    expect(yourAnswerLines(mcq, { kind: 'mcq', option: other!.id })).toEqual([`${other!.id.toUpperCase()}. ${other!.text}`]);
    expect(rightAnswerLines(mcq)[0]).toMatch(new RegExp(`^${mcq.answer.toUpperCase()}\\. `));

    const tf = sample('tf');
    expect(yourAnswerLines(tf, { kind: 'tf', value: !tf.answer })).toEqual([tf.answer ? 'False' : 'True']);
    expect(rightAnswerLines(tf)).toEqual([tf.answer ? 'True' : 'False', `Reason: ${tf.reason}`]);

    const numeric = sample('numeric');
    expect(rightAnswerLines(numeric)).toEqual([numeric.display]);

    const entry = sample('entry');
    expect(yourAnswerLines(entry, { kind: 'entry', lines: [] })).toEqual(['No entry.']);
    expect(yourAnswerLines(entry, { kind: 'entry', lines: [{ account: 'Cash', side: 'dr', amount: 120000 }, { account: 'Capital', side: 'cr', amount: 120000 }] })).toEqual([
      'Cash Dr 1,20,000',
      'To Capital 1,20,000',
    ]);
    expect(rightAnswerLines(entry).at(-1)).toBe(`Narration: ${entry.narration}`);

    expect(yourAnswerLines(mcq, { kind: 'timeout' })).toEqual(['No answer: the time ran out.']);
  });

  it('counts the amounts right in a statement and answers each part of a set', () => {
    const format = sample('format');
    expect(yourAnswerLines(format, { kind: 'format', rows: [] })[0]).toMatch(/^0 of \d+ amounts? right$/);

    const set = sample('set');
    const lines = yourAnswerLines(set, { kind: 'set', items: [] });
    expect(lines).toHaveLength(set.items.length);
    expect(lines[0]).toBe('Part (a): Not answered.');
    expect(rightAnswerLines(set)[0]).toMatch(/^Part \(a\): /);
  });
});
