import { describe, expect, it } from 'vitest';
import type { CourseId } from '@/content/types';
import { deriveProgress } from '@/learning/progress';
import type { Learner } from '@/storage';
import type { StoredEvent } from '@/storage/types';
import { courseById, getOutline, setOutline, topicById, topicsOf } from '@/ui/outline';
import { practiceLinks } from '@/ui/practice/practiceLinks';

const NOW = Date.UTC(2026, 9, 19, 6, 0, 0);

const learnerIn = (courseId: CourseId): Learner => ({ id: 'L1', nickname: 'Asha', courseId, createdAt: 0, dailyGoalXp: 50, avatar: 0 });

/** Progress in `courseId` after one answer (right or wrong) to a question of each of `topicIds`. */
function answeredIn(courseId: CourseId, topicIds: string[], correct: boolean) {
  const events: StoredEvent[] = topicIds.map((topicId, i) => ({
    learnerId: 'L1',
    courseId,
    type: 'attempt',
    at: NOW - 1000 + i,
    payload: {
      sessionId: 's1',
      levelId: `${topicId}.L03`,
      questionId: `hw:${topicId}:01`,
      templateId: 'hw',
      topicId,
      conceptId: 'c2',
      kind: 'mcq',
      difficulty: 'easy',
      response: { kind: 'mcq', option: 'a' },
      result: { correct, score: correct ? 1 : 0, maxScore: 1 },
      hintsUsed: 0,
      ms: 1000,
    },
  }));
  return deriveProgress(events, NOW, { courseId, tz: 'Asia/Kolkata' });
}

const topicCountOf = (courseId: CourseId) => {
  const course = courseById(courseId);
  return course ? topicsOf(course).length : 0;
};

describe('practiceLinks', () => {
  it('with no topic started, points the started-topic ways at the paper and counts nothing waiting', () => {
    const links = practiceLinks({ learner: learnerIn('A'), progress: answeredIn('A', [], true), focusTopic: null, daily: null, now: NOW });
    expect(links).toEqual({
      topic: { href: '/practice/topic/', status: `${topicCountOf('A')} topics to choose from` },
      fresh: { href: '/course/A/', status: 'Start a topic first' },
      smart: { href: '/course/A/', status: 'Start a topic first' },
      marathon: { href: '/course/A/', status: 'Start a topic first' },
      mistakes: { href: '/mistakes/', status: 'None waiting' },
      cards: { href: '/cards/', status: 'Nothing due' },
      mission: { href: '/practice/mission/', status: 'Start a topic first' },
      // Until today's log is read, the challenge says nothing.
      challenge: { href: '/practice/play/?mode=challenge&scope=A', status: '' },
    });
  });

  it('with a started topic, draws on it and counts its cards and mistakes', () => {
    const links = practiceLinks({
      learner: learnerIn('A'),
      progress: answeredIn('A', ['A06'], false),
      focusTopic: null,
      daily: { mission: 'done', challenge: 'todo' },
      now: NOW,
    });
    expect(links.fresh).toEqual({ href: '/practice/play/?mode=fresh&scope=A', status: '10 questions from 1 topic' });
    expect(links.smart).toEqual({ href: '/practice/play/?mode=smart&scope=A', status: '10 questions from 1 topic' });
    expect(links.marathon).toEqual({ href: '/practice/marathon/', status: '1 topic to choose from' });
    expect(links.mistakes).toEqual({ href: '/mistakes/', status: '1 waiting' });
    // A06's cards are all new: the review serves its limit of new cards.
    expect(links.cards).toEqual({ href: '/cards/', status: '10 due' });
    expect(links.mission).toEqual({ href: '/practice/mission/', status: 'Done today' });
    expect(links.challenge).toEqual({ href: '/practice/play/?mode=challenge&scope=A', status: 'Ready' });
  });

  it('with a focus topic, narrows topic practice, fresh questions and smart practice to it', () => {
    const focusTopic = topicById('A06') ?? null;
    const links = practiceLinks({ learner: learnerIn('A'), progress: answeredIn('A', ['A06', 'A07'], true), focusTopic, daily: null, now: NOW });
    expect(links.topic).toEqual({ href: '/practice/play/?mode=topic&scope=A06', status: '10 questions on Rectification of errors' });
    expect(links.fresh).toEqual({ href: '/practice/play/?mode=fresh&scope=A06', status: '10 questions on Rectification of errors' });
    expect(links.smart).toEqual({ href: '/practice/play/?mode=smart&scope=A06', status: '10 questions on Rectification of errors' });
    // Marathon is chosen on its own screen, so the focus does not narrow it.
    expect(links.marathon).toEqual({ href: '/practice/marathon/', status: '2 topics to choose from' });
  });

  it('on a paper with no topics yet, offers its catalogue and no daily challenge', () => {
    // A paper with no topics, whatever the papers hold today.
    const outline = getOutline();
    setOutline({ ...outline, courses: outline.courses.map((c) => (c.id === 'E' ? { ...c, units: [] } : c)) });
    try {
      const links = practiceLinks({ learner: learnerIn('E'), progress: answeredIn('E', [], true), focusTopic: null, daily: null, now: NOW });
      expect(links.topic).toEqual({ href: '/course/E/', status: 'No topics to practise yet' });
      expect(links.challenge).toEqual({ status: 'No topics yet' });
      expect('href' in links.challenge).toBe(false);
    } finally {
      setOutline(outline);
    }
  });
});
