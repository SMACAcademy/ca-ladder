// Build-time only (generateStaticParams and page props in app/**): client code must not import this, or
// the outline would be bundled into route chunks again. Screens get the outline from src/ui/outline.ts at runtime.
import outlineJson from '@/generated/outline.json';
import type { CourseId, GeneratedOutline } from '@/content/types';

const outline = outlineJson as GeneratedOutline;
const topics = outline.courses.flatMap((c) => c.units.flatMap((u) => u.topics));

export const COURSE_IDS: readonly CourseId[] = outline.courses.map((c) => c.id);

export const TOPIC_IDS: readonly string[] = topics.map((t) => t.id);

/** A topic's summary. It is written into that topic's own page, so the app shell does not carry every summary. */
export function topicSummary(topicId: string): string | undefined {
  return topics.find((t) => t.id === topicId)?.summary;
}
