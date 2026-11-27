import type { Card, CourseId } from '@/content/types';
import { loadTopic, type LoadedTopic } from '@/learning/load';
import { topicStarted, type Progress } from '@/learning/progress';
import { courseById, topicsOf } from '@/ui/outline';

export type TopicCards = { topicId: string; cards: Card[] };

/** Ids of the course's topics the learner has started, in course order: the only ones whose cards are reviewed. */
export function startedTopicIds(courseId: CourseId, progress: Progress): string[] {
  const course = courseById(courseId);
  return (course ? topicsOf(course) : []).filter((t) => topicStarted(progress, t.id)).map((t) => t.id);
}

/**
 * The cards of the given topics; only those topics are loaded, so a paper need not be fully downloaded.
 * A topic that does not load (offline and not on the device) is left out and counted in `failed`
 * (and named in `failedTopicIds`, in the order given) instead of failing the whole load.
 */
export async function loadTopicCardsSettled(
  topicIds: readonly string[],
  load: (topicId: string) => Promise<Pick<LoadedTopic, 'pack'>> = loadTopic,
): Promise<{ topics: TopicCards[]; failed: number; failedTopicIds: string[] }> {
  const settled = await Promise.allSettled(topicIds.map((id) => load(id)));
  const topics: TopicCards[] = [];
  const failedTopicIds: string[] = [];
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') topics.push({ topicId: topicIds[i] as string, cards: r.value.pack.cards });
    else failedTopicIds.push(topicIds[i] as string);
  });
  return { topics, failed: failedTopicIds.length, failedTopicIds };
}

/** `topicId`, when the topics' code did not arrive: the first topic that did not load, for the message. */
export type ReviewCardsLoad = { status: 'ready'; topics: TopicCards[] } | { status: 'error'; topicNotLoaded: boolean; topicId?: string | undefined };

/** The cards review's topics: the started topics that load are reviewed; it fails only when none of them loads. */
export async function loadReviewCards(
  topicIds: readonly string[],
  load: (topicId: string) => Promise<Pick<LoadedTopic, 'pack'>> = loadTopic,
): Promise<ReviewCardsLoad> {
  const { topics, failedTopicIds } = await loadTopicCardsSettled(topicIds, load);
  return failedTopicIds.length > 0 && topics.length === 0
    ? { status: 'error', topicNotLoaded: true, topicId: failedTopicIds[0] }
    : { status: 'ready', topics };
}
