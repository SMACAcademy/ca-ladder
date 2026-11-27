import type { CourseId } from '@/content/types';
import type { Progress } from '@/learning/progress';
import { startedTopicIds } from '@/ui/cards/startedCards';
import { catalogueTopics, type CatalogueTopic } from '@/ui/catalogue/catalogueData';
import { topicById } from '@/ui/outline';

/** True when the topic is written and has question templates, so practice can make questions from it. */
export function hasTemplates(topicId: string): boolean {
  return (topicById(topicId)?.counts.templates ?? 0) > 0;
}

/** The paper's topics topic practice can serve, in syllabus order, each with the learner's mastery and label. */
export function practisableTopics(courseId: CourseId, progress: Progress): CatalogueTopic[] {
  return catalogueTopics(courseId, progress).filter((t) => t.available && hasTemplates(t.id));
}

/** The started topics of the paper that have templates, in course order: what fresh questions draw on. */
export function freshTopicIds(courseId: CourseId, progress: Progress): string[] {
  return startedTopicIds(courseId, progress).filter(hasTemplates);
}
