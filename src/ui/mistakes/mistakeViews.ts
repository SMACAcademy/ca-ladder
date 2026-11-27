import type { Question } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import type { LoadedTopic } from '@/learning/load';
import type { OpenMistake } from '@/learning/mistakes';
import { mistakeQuestion } from '@/learning/practice';

/**
 * Why a topic of the mistakes did not load: `not_on_device` (its code did not arrive: offline and
 * not saved on this device), `unavailable` (anything else, e.g. the topic is no longer in the app).
 */
export type TopicFailure = 'not_on_device' | 'unavailable';

/**
 * An open mistake as the Mistakes screen shows it. `ready`: its question can be served again;
 * `changed`: the question is no longer made the same way; `not_on_device` / `unavailable`: its
 * topic did not load (see TopicFailure). Only `ready` ones are reviewed.
 */
export type MistakeView =
  | { mistake: OpenMistake; state: 'ready'; question: Question; conceptTitle?: string }
  | { mistake: OpenMistake; state: 'changed' | TopicFailure };

/** Each open mistake with its question as served today, or why it cannot be shown. Keeps the order of `open`. */
export function mistakeViews(
  open: readonly OpenMistake[],
  topics: ReadonlyMap<string, LoadedTopic>,
  failed: ReadonlyMap<string, TopicFailure>,
): MistakeView[] {
  return open.map((mistake): MistakeView => {
    const topic = topics.get(mistake.topicId);
    if (!topic) return { mistake, state: failed.get(mistake.topicId) ?? 'unavailable' };
    const question = mistakeQuestion(mistake, topic);
    if (!question) return { mistake, state: 'changed' };
    const concept = topic.pack.concepts.find((c) => conceptKey(topic.pack.topic.id, c.id) === mistake.conceptKey);
    return { mistake, state: 'ready', question, ...(concept ? { conceptTitle: concept.title } : {}) };
  });
}

/**
 * The views (oldest first, as `openMistakes` gives them) grouped by topic, newest first: the topic
 * with the latest mistake first, and the latest mistake first within each topic.
 */
export function byTopicNewestFirst(views: readonly MistakeView[]): { topicId: string; views: MistakeView[] }[] {
  const groups = new Map<string, MistakeView[]>();
  for (const view of [...views].reverse()) {
    const list = groups.get(view.mistake.topicId) ?? [];
    list.push(view);
    groups.set(view.mistake.topicId, list);
  }
  return [...groups].map(([topicId, list]) => ({ topicId, views: list }));
}
