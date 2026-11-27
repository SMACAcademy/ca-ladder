import { normaliseLabel } from '@/content/labels';
import { syllabusOf, type SyllabusTopic } from '@/content/syllabus';
import type { CourseId } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import { masteryLabel, topicMastery, weakConcepts, type MasteryLabel } from '@/learning/mastery';
import { topicStarted, type Progress } from '@/learning/progress';
import { topicById } from '@/ui/outline';

/** A syllabus topic with the learner's standing in it. */
export interface CatalogueTopic extends SyllabusTopic {
  /** The topic's pack is written, so it can be opened. */
  available: boolean;
  levelsPassed: number;
  levelsTotal: number;
  /** Mean concept mastery, 0 to 100. */
  mastery: number;
  label: MasteryLabel;
  /** A level was played, a question answered or a card reviewed (see `topicStarted`). */
  started: boolean;
  /** At least one concept answered often enough and still weak. */
  weak: boolean;
}

export type StatusFilter = 'all' | 'not-started' | 'in-progress' | 'weak';

export const STATUS_FILTERS: readonly { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'weak', label: 'Weak' },
];

function standing(topic: SyllabusTopic, progress: Progress): CatalogueTopic {
  const outlined = topicById(topic.id);
  if (!outlined) {
    return { ...topic, available: false, levelsPassed: 0, levelsTotal: 0, mastery: 0, label: 'Not started', started: false, weak: false };
  }
  const keys = outlined.concepts.map((c) => conceptKey(topic.id, c.id));
  const attempts = keys.reduce((sum, key) => sum + (progress.conceptMastery[key]?.attempts ?? 0), 0);
  const mastery = topicMastery(
    topic.id,
    outlined.concepts,
    progress,
  );
  return {
    ...topic,
    available: true,
    levelsPassed: outlined.levels.filter((l) => progress.levels[l.id]?.passed).length,
    levelsTotal: outlined.levels.length,
    mastery,
    label: masteryLabel(mastery, attempts),
    started: topicStarted(progress, topic.id),
    weak: weakConcepts(progress, keys).length > 0,
  };
}

/** Every syllabus topic of the paper in syllabus order, with the learner's standing in that paper. */
export function catalogueTopics(courseId: CourseId, progress: Progress): CatalogueTopic[] {
  return syllabusOf(courseId).map((t) => standing(t, progress));
}

function matchesStatus(topic: CatalogueTopic, filter: StatusFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'not-started':
      return !topic.started;
    case 'in-progress':
      return topic.started && topic.label !== 'Mastered';
    case 'weak':
      return topic.weak;
  }
}

/** Topics whose title holds every word of `query` (any case), and that match the status filter. */
export function filterTopics(topics: readonly CatalogueTopic[], query: string, filter: StatusFilter): CatalogueTopic[] {
  const words = normaliseLabel(query).split(' ').filter(Boolean);
  return topics.filter((t) => {
    const title = normaliseLabel(t.title);
    return matchesStatus(t, filter) && words.every((w) => title.includes(w));
  });
}
