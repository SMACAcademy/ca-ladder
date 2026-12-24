import type { CourseId } from '@/content/types';
import { isPracticeLevel, parsePracticeLevelId, type PracticeMode } from '@/learning/practiceId';
import type { ActivityItem } from '@/learning/stats';
import { mockKindTitle } from '@/ui/mock/mockTitles';
import { markText } from '@/ui/mock/resultFigures';
import { courseById, topicById } from '@/ui/outline';

const MODE_NAMES: Record<PracticeMode, string> = {
  topic: 'Topic practice',
  fresh: 'Fresh questions',
  concept: 'Concept practice',
  mistakes: 'Mistakes review',
  smart: 'Smart practice',
  marathon: 'Marathon',
  mission: 'Daily mission',
  challenge: 'Daily challenge',
};

/** "<topic title> · <level title>" from the outline, or null if the level is not in it. */
function ladderTitle(levelId: string): string | null {
  const topic = topicById(levelId.split('.')[0] ?? '');
  const level = topic?.levels.find((l) => l.id === levelId);
  return topic && level ? `${topic.title} · ${level.title}` : null;
}

/**
 * The paper or topic a practice scope is over. Scopes are a paper or topic id, followed by
 * `:<concept>` or `:<day>` for concept practice and the daily runs, and `~neg` for a negative marathon.
 */
function scopeTitle(scope: string): string | null {
  const id = scope.split(/[:~]/)[0] ?? '';
  return courseById(id as CourseId)?.title ?? topicById(id)?.title ?? null;
}

/**
 * How a finished run is named in recent activity, and its result: stars for a ladder level, "N of M"
 * for a practice set, and "N of M (net X)" for a mock paper.
 */
export function activityLabel(item: ActivityItem): { title: string; result: string } {
  if (item.mock) {
    const { kind, topicId, isFull, net } = item.mock;
    // Named as the hub and the result name it; a topic test names its topic, any other paper its paper.
    const title = mockKindTitle({ kind, ...(topicId !== undefined ? { topicId } : {}), isFull, questionIds: { length: item.max } });
    const paper = kind === 'topic' ? null : (courseById(item.courseId)?.title ?? null);
    const named = paper ? `${title} · ${paper}` : title;
    const { toMark } = item.mock;
    if (toMark !== undefined) return { title: named, result: `${markText(item.score)} of ${item.max}${toMark > 0 ? ` (${toMark} to mark)` : ''}` };
    return { title: named, result: `${item.score} of ${item.max} (net ${markText(net)})` };
  }
  if (isPracticeLevel(item.levelId)) {
    const parsed = parsePracticeLevelId(item.levelId);
    const over = parsed ? scopeTitle(parsed.scope) : null;
    return {
      title: parsed && over ? `${MODE_NAMES[parsed.mode]} · ${over}` : item.levelId,
      result: `${item.score} of ${item.max}`,
    };
  }
  return {
    title: ladderTitle(item.levelId) ?? item.levelId,
    result: '★'.repeat(item.stars) + '☆'.repeat(3 - item.stars),
  };
}
