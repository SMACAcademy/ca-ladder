import { describe, expect, it } from 'vitest';
import type { CourseId } from '@/content/types';
import { correctedCount, fixesMistake, openMistakes } from '@/learning/mistakes';
import { deriveProgress } from '@/learning/progress';
import type { MissTag, StoredEvent } from '@/storage/types';

const NOW = Date.UTC(2026, 9, 19, 6, 0, 0);

function attempt(
  at: number,
  sessionId: string,
  questionId: string,
  correct: boolean,
  extra: { courseId?: CourseId; topicId?: string; templateId?: string; feedback?: { mistake: string; why: string } } = {},
): StoredEvent<'attempt'> {
  return {
    learnerId: 'L1',
    courseId: extra.courseId ?? 'A',
    type: 'attempt',
    at,
    payload: {
      sessionId,
      levelId: 'A09.L03',
      questionId,
      templateId: extra.templateId ?? 'A09.t1',
      ...(extra.topicId === undefined ? {} : { topicId: extra.topicId }),
      conceptId: 'c1',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: correct ? 'b' : 'a' },
      result: { correct, score: correct ? 1 : 0, maxScore: 1, ...(extra.feedback ? { feedback: extra.feedback } : {}) },
      hintsUsed: 0,
      ms: 1000,
    },
  };
}

function tagged(at: number, questionId: string, tag: MissTag, courseId: CourseId = 'A'): StoredEvent<'mistake_tagged'> {
  return { learnerId: 'L1', courseId, type: 'mistake_tagged', at, payload: { sessionId: 's1', questionId, tag } };
}

describe('mistakes', () => {
  it('wrong attempt opens a mistake', () => {
    const feedback = { mistake: 'Used the opening balance', why: 'The closing balance is asked for.' };
    const events = [attempt(NOW - 3000, 's1', 'gen:A09.t1:1:7', false, { topicId: 'A09', feedback }), attempt(NOW - 2000, 's1', 'q-right', true)];
    expect(openMistakes(events, 'A')).toEqual([
      {
        questionId: 'gen:A09.t1:1:7',
        topicId: 'A09',
        conceptKey: 'A09:c1',
        at: NOW - 3000,
        response: { kind: 'mcq', option: 'a' },
        feedback,
      },
    ]);
    expect(correctedCount(events, 'A')).toBe(0);
    // Another paper's mistakes are its own.
    expect(openMistakes(events, 'Q')).toEqual([]);
  });

  it('immediate retry does not clear a mistake', () => {
    const events = [attempt(NOW - 3000, 's1', 'q1', false), attempt(NOW - 2000, 's1', 'q1', true)];
    expect(openMistakes(events, 'A').map((m) => m.questionId)).toEqual(['q1']);
    expect(correctedCount(events, 'A')).toBe(0);
    expect(fixesMistake(events, 'A', { questionId: 'q1', sessionId: 's1' })).toBe(false);
    expect(fixesMistake(events, 'A', { questionId: 'q1', sessionId: 's2' })).toBe(true);
  });

  it('a right answer in a later session closes it and counts it once', () => {
    const events = [
      attempt(NOW - 4000, 's1', 'q1', false),
      attempt(NOW - 3000, 's2', 'q1', true),
      attempt(NOW - 2000, 's3', 'q1', true),
    ];
    expect(openMistakes(events, 'A')).toEqual([]);
    expect(correctedCount(events, 'A')).toBe(1);
    expect(fixesMistake(events, 'A', { questionId: 'q1', sessionId: 's4' })).toBe(false);
  });

  it('a wrong answer in a later session keeps the first time but needs yet another session', () => {
    const events = [
      attempt(NOW - 5000, 's1', 'q1', false),
      attempt(NOW - 4000, 's2', 'q1', false, { feedback: { mistake: 'Second slip', why: 'Because.' } }),
      attempt(NOW - 3000, 's2', 'q1', true),
    ];
    const [open] = openMistakes(events, 'A');
    expect(open?.at).toBe(NOW - 5000);
    expect(open?.feedback?.mistake).toBe('Second slip');
    expect(fixesMistake(events, 'A', { questionId: 'q1', sessionId: 's2' })).toBe(false);
    // Put right, then wrong again: a new mistake that can be put right again.
    const later = [...events, attempt(NOW - 2000, 's3', 'q1', true), attempt(NOW - 1500, 's4', 'q1', false), attempt(NOW - 1000, 's5', 'q1', true)];
    expect(openMistakes(later, 'A')).toEqual([]);
    expect(correctedCount(later, 'A')).toBe(2);
  });

  it('lists open mistakes oldest first and reads the topic of older attempts', () => {
    const events = [
      attempt(NOW - 1000, 's2', 'hw:A11:02', false, { templateId: 'hw' }),
      attempt(NOW - 3000, 's1', 'gen:A09.t1:1:7', false, { templateId: 'A09.t1' }),
      attempt(NOW - 2000, 's1', 'no-topic', false, { templateId: 'hw' }),
    ];
    const open = openMistakes(events, 'A');
    expect(open.map((m) => [m.questionId, m.topicId])).toEqual([
      ['gen:A09.t1:1:7', 'A09'],
      ['hw:A11:02', 'A11'],
    ]);
  });

  it('progress carries the open mistakes and the corrected count of its paper', () => {
    const events = [
      attempt(NOW - 4000, 's1', 'q1', false),
      attempt(NOW - 3500, 's1', 'q2', false),
      attempt(NOW - 3000, 's2', 'q1', true),
      attempt(NOW - 2000, 's1', 'gen:Q05.x:1:1', false, { courseId: 'Q', templateId: 'Q05.x' }),
    ];
    const progress = deriveProgress(events, NOW, { courseId: 'A', tz: 'Asia/Kolkata' });
    expect(progress.openMistakes.map((m) => m.questionId)).toEqual(['q2']);
    expect(progress.mistakesCorrected).toBe(1);
  });

  it('latest tag wins', () => {
    const events = [attempt(NOW - 5000, 's1', 'q1', false, { topicId: 'A09' }), tagged(NOW - 4000, 'q1', 'rushed'), tagged(NOW - 3000, 'q1', 'concept')];
    expect(openMistakes(events, 'A')[0]?.tag).toBe('concept');
    expect(deriveProgress(events, NOW, { courseId: 'A', tz: 'UTC' }).openMistakes[0]?.tag).toBe('concept');
    // An untagged mistake carries no tag at all.
    expect('tag' in openMistakes([attempt(NOW - 5000, 's1', 'q1', false)], 'A')[0]!).toBe(false);
  });

  it('tag on a closed mistake is ignored', () => {
    const events = [
      tagged(NOW - 9000, 'never-missed', 'careless'),
      attempt(NOW - 8000, 's1', 'q1', false),
      attempt(NOW - 7000, 's2', 'q1', true),
      tagged(NOW - 6000, 'q1', 'careless'),
    ];
    expect(openMistakes(events, 'A')).toEqual([]);
    // A later miss on the same question is a new mistake: the ignored tag does not come back.
    const again = [...events, attempt(NOW - 5000, 's3', 'q1', false)];
    expect(openMistakes(again, 'A')[0]?.tag).toBeUndefined();
  });

  it('a new wrong answer starts without the earlier tag, and another paper tags are its own', () => {
    const events = [
      attempt(NOW - 5000, 's1', 'q1', false),
      tagged(NOW - 4000, 'q1', 'rule'),
      attempt(NOW - 3000, 's2', 'q1', false),
      tagged(NOW - 2000, 'q1', 'misread', 'Q'),
    ];
    expect(openMistakes(events, 'A')[0]?.tag).toBeUndefined();
    expect(openMistakes(events, 'A')[0]?.at).toBe(NOW - 5000);
  });
});
