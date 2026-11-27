import { isUnlocked } from '@/learning/ladder';
import type { Progress } from '@/learning/progress';
import { topicsOf, type OutlineCourse, type OutlineTopic } from '@/ui/outline';

interface Place {
  topicId: string;
  topicTitle: string;
  levelId: string;
  levelTitle: string;
}

export type ContinueTarget =
  /** An unfinished run of a level. */
  | ({ kind: 'resume'; answered: number; total: number } & Place)
  /** Nothing played yet in this course. */
  | ({ kind: 'start' } & Place)
  /** The next level to work on. */
  | ({ kind: 'next' } & Place)
  /** Every level is passed; go over the first one again. */
  | ({ kind: 'review' } & Place);

function place(topic: OutlineTopic, levelId: string): Place | null {
  const level = topic.levels.find((l) => l.id === levelId);
  if (!level) return null;
  return { topicId: topic.id, topicTitle: topic.title, levelId: level.id, levelTitle: level.title };
}

function firstOpenLevel(topic: OutlineTopic, progress: Progress, unlockAll: boolean): Place | null {
  const level = topic.levels.find(
    (l) => progress.levels[l.id]?.passed !== true && isUnlocked(topic.levels, l.id, progress, unlockAll),
  );
  return level ? place(topic, level.id) : null;
}

/**
 * What the home screen's Continue card points at: the open session; else the first unlocked,
 * unpassed level of the most recently played topic (then of any topic, in course order);
 * else the course's first level. `null` when the course has no topics yet.
 */
export function continueTarget(course: OutlineCourse, progress: Progress, unlockAll: boolean): ContinueTarget | null {
  const topics = topicsOf(course);
  const first = topics[0];
  if (!first) return null;

  const open = progress.openSession;
  if (open) {
    for (const topic of topics) {
      const at = place(topic, open.levelId);
      if (at) return { kind: 'resume', ...at, answered: open.answered, total: open.questionIds.length };
    }
  }

  let lastTopic: OutlineTopic | undefined;
  let lastAt = -Infinity;
  for (const topic of topics) {
    for (const level of topic.levels) {
      const played = progress.levels[level.id];
      if (played && played.lastAt > lastAt) {
        lastAt = played.lastAt;
        lastTopic = topic;
      }
    }
  }

  if (!lastTopic) {
    const start = firstOpenLevel(first, progress, unlockAll);
    if (start) return { kind: 'start', ...start };
  }

  const ordered = lastTopic ? [lastTopic, ...topics.filter((t) => t !== lastTopic)] : topics;
  for (const topic of ordered) {
    const next = firstOpenLevel(topic, progress, unlockAll);
    if (next) return { kind: 'next', ...next };
  }

  const firstLevel = first.levels[0];
  const review = firstLevel ? place(first, firstLevel.id) : null;
  return review ? { kind: 'review', ...review } : null;
}
