import { beforeAll, describe, expect, it } from 'vitest';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import type { OpenMistake } from '@/learning/mistakes';
import { byTopicNewestFirst, mistakeViews, type TopicFailure } from '@/ui/mistakes/mistakeViews';

let a09: LoadedTopic;

beforeAll(async () => {
  a09 = await loadTopic('A09');
});

function mistake(questionId: string, topicId: string, at: number, conceptId = 'c7'): OpenMistake {
  return { questionId, topicId, conceptKey: `${topicId}:${conceptId}`, at, response: { kind: 'skip' } };
}

describe('mistake views', () => {
  it('says for each mistake whether it can be reviewed, has changed, or its topic did not load, and why', () => {
    const open = [
      mistake('hw:A09:02', 'A09', 1),
      mistake('hw:A09:999', 'A09', 2),
      mistake('hw:A17:01', 'A17', 3),
      mistake('hw:Z99:01', 'Z99', 4),
    ];
    const failed = new Map<string, TopicFailure>([
      ['A17', 'not_on_device'],
      ['Z99', 'unavailable'],
    ]);
    const views = mistakeViews(open, new Map([['A09', a09]]), failed);
    expect(views.map((v) => [v.mistake.questionId, v.state])).toEqual([
      ['hw:A09:02', 'ready'],
      ['hw:A09:999', 'changed'],
      ['hw:A17:01', 'not_on_device'],
      ['hw:Z99:01', 'unavailable'],
    ]);
    const [ready] = views;
    expect(ready?.state === 'ready' && ready.question.id).toBe('hw:A09:02');
    expect(ready?.state === 'ready' && ready.conceptTitle).toBe(a09.pack.concepts.find((c) => c.id === 'c7')?.title);
  });

  it('groups by topic with the newest mistake first, topics ordered by their newest mistake', () => {
    // Oldest first, as openMistakes gives them.
    const open = [mistake('q1', 'A09', 1), mistake('q2', 'A11', 2), mistake('q3', 'A09', 3), mistake('q4', 'A15', 4), mistake('q5', 'A11', 5)];
    const failed = new Map<string, TopicFailure>([
      ['A09', 'not_on_device'],
      ['A11', 'not_on_device'],
      ['A15', 'not_on_device'],
    ]);
    const groups = byTopicNewestFirst(mistakeViews(open, new Map(), failed));
    expect(groups.map((g) => [g.topicId, g.views.map((v) => v.mistake.questionId)])).toEqual([
      ['A11', ['q5', 'q2']],
      ['A15', ['q4']],
      ['A09', ['q3', 'q1']],
    ]);
  });
});
