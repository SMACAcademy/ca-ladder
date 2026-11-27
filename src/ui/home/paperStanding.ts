import type { CourseId } from '@/content/types';
import type { Progress } from '@/learning/progress';
import { catalogueTopics } from '@/ui/catalogue/catalogueData';

/** How far the learner is through a paper: its started topics, of all its syllabus topics, and their mastery. */
export interface PaperStanding {
  /** Ids of the started topics, in syllabus order. */
  startedIds: string[];
  /** Mastery (0 to 100) of each started topic. */
  startedMastery: number[];
  total: number;
  /** Mean mastery of the started topics, rounded; 0 before any is started. */
  mastery: number;
}

export const meanMastery = (values: readonly number[]): number =>
  values.length === 0 ? 0 : Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);

export function paperStanding(courseId: CourseId, progress: Progress): PaperStanding {
  const topics = catalogueTopics(courseId, progress);
  const started = topics.filter((t) => t.started);
  const startedMastery = started.map((t) => t.mastery);
  return { startedIds: started.map((t) => t.id), startedMastery, total: topics.length, mastery: meanMastery(startedMastery) };
}
