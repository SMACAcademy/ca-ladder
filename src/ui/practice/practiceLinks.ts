import { CONFIG } from '@/learning/config';
import { practiceCounts } from '@/learning/practice';
import type { Progress } from '@/learning/progress';
import type { Learner } from '@/storage';
import { startedTopicIds } from '@/ui/cards/startedCards';
import { topicById, type OutlineTopic } from '@/ui/outline';
import { routes } from '@/ui/routes';
import type { DailyState } from './daily/useDailyState';
import { freshTopicIds, practisableTopics } from './practiceTopics';

/** A way of practising: where its tile goes (none when it cannot be opened yet) and what is waiting in it. */
export interface PracticeLink {
  href?: string;
  status: string;
}

export type PracticeLinkId = 'topic' | 'fresh' | 'smart' | 'marathon' | 'mistakes' | 'cards' | 'mission' | 'challenge';

const questions = (n: number) => `${n} ${n === 1 ? 'question' : 'questions'}`;
const topicCount = (n: number) => `${n} ${n === 1 ? 'topic' : 'topics'}`;

/**
 * Where each way of practising goes and what it shows as waiting, for the learner's current paper:
 * what the Practice screen's tiles show, and Home's quick actions and daily sets. `focusTopic` narrows
 * topic practice, fresh questions and smart practice to one started topic; `daily` is today's mission
 * and challenge (null until it is read, when they say nothing); `now` is when cards due are counted.
 */
export function practiceLinks(input: {
  learner: Learner;
  progress: Progress;
  focusTopic: OutlineTopic | null;
  daily: DailyState | null;
  now: number;
}): Record<PracticeLinkId, PracticeLink> {
  const { learner, progress, focusTopic, daily, now } = input;
  const courseId = learner.courseId;
  const started = startedTopicIds(courseId, progress);
  const freshTopics = freshTopicIds(courseId, progress);
  const topics = practisableTopics(courseId, progress);

  const topic: PracticeLink = focusTopic
    ? { href: routes.practicePlay('topic', focusTopic.id), status: `${questions(CONFIG.practice.topicCount)} on ${focusTopic.title}` }
    : topics.length > 0
      ? { href: routes.practiceTopics, status: `${topicCount(topics.length)} to choose from` }
      : { href: routes.course(courseId), status: 'No topics to practise yet' };
  // Fresh questions and smart practice draw on the same topics, so their tiles read alike.
  const startedLink = (mode: 'fresh' | 'smart', count: number): PracticeLink =>
    focusTopic
      ? { href: routes.practicePlay(mode, focusTopic.id), status: `${questions(count)} on ${focusTopic.title}` }
      : freshTopics.length > 0
        ? { href: routes.practicePlay(mode, courseId), status: `${questions(count)} from ${topicCount(freshTopics.length)}` }
        : { href: routes.course(courseId), status: 'Start a topic first' };
  const marathon: PracticeLink =
    freshTopics.length > 0
      ? { href: routes.marathon, status: `${topicCount(freshTopics.length)} to choose from` }
      : { href: routes.course(courseId), status: 'Start a topic first' };
  // The cards are counted from the outline, so no topic has to load for the number.
  const counts = practiceCounts(
    progress,
    now,
    started.flatMap((id) => topicById(id) ?? []),
  );
  // Until today's log is read the daily sets say nothing, so they never flash a state that then changes.
  const dailyStatus = (set: 'mission' | 'challenge') => (daily === null ? '' : daily[set] === 'done' ? 'Done today' : 'Ready');

  return {
    topic,
    fresh: startedLink('fresh', CONFIG.practice.freshCount),
    smart: startedLink('smart', CONFIG.practice.smart.count),
    marathon,
    mistakes: { href: routes.mistakes, status: counts.mistakes > 0 ? `${counts.mistakes} waiting` : 'None waiting' },
    cards: { href: routes.cards, status: counts.cardsDue === 0 ? 'Nothing due' : `${counts.cardsDue} due` },
    // The mission draws on started topics; the challenge on the whole paper.
    mission: { href: routes.mission, status: freshTopics.length === 0 ? 'Start a topic first' : dailyStatus('mission') },
    challenge:
      topics.length === 0
        ? { status: 'No topics yet' }
        : { href: routes.practicePlay('challenge', courseId), status: dailyStatus('challenge') },
  };
}
