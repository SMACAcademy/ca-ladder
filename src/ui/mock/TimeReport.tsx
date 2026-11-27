import { CONFIG } from '@/learning/config';
import type { MockResult } from '@/learning/mockState';
import { withBase } from '@/ui/basePath';
import { routes } from '@/ui/routes';
import { chapterOf, chapterTimes, paperSeconds, TAG } from './resultFigures';

const list = (items: string[]) => (items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/**
 * How the time a question went against the exam's pace, by chapter, with the slowest chapters over
 * the pace named (or, when none is over it, saying so; when no question was opened, there is no pace
 * to judge). A Paper 3 result also points to Calculator practice, a standalone page opened with a full
 * page load (see `routes.numpad`).
 */
export function TimeReport({ courseId, result }: { courseId: 'Q' | 'E'; result: MockResult }) {
  const pace = CONFIG.mock.msPerQuestion / 1000;
  const rows = chapterTimes(result).map((r) => ({ ...r, title: chapterOf(courseId, r.chapterId)?.title ?? 'Other questions' }));
  // Named slowest first; ties in paper order. Only chapters over the pace are ever flagged.
  const slow = rows.filter((r) => r.slow).sort((a, b) => (b.seconds ?? 0) - (a.seconds ?? 0));
  const overall = paperSeconds(result.perQuestion);
  const against = (s: number) => (s === pace ? 'on the pace' : s > pace ? `${s - pace} s over the pace` : `${pace - s} s under the pace`);
  return (
    <section id="time" aria-labelledby="time-title" className="fl-card flex scroll-mt-4 flex-col gap-3 p-4">
      <h2 id="time-title" className="text-lg font-semibold">
        Time per question
      </h2>
      <p>
        {overall === null
          ? 'No question was opened.'
          : `On average ${overall} s a question opened, against the exam's pace of ${pace} s (${against(overall)}).`}
      </p>
      {overall === null ? null : (
        <p className="font-medium">
          {slow.length === 0
            ? `All chapters within the ${pace}-second pace.`
            : `${slow.length === 1 ? 'Slowest chapter' : 'Slowest chapters'}: ${list(slow.map((r) => `${r.title} (${r.seconds} s a question)`))}.`}
        </p>
      )}
      <ul className="flex flex-col divide-y divide-divider" aria-label="Seconds a question by chapter">
        {rows.map((r) => (
          <li key={r.chapterId} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
            <span className="min-w-0">
              {r.title}
              {r.slow ? ' ' : null}
              {r.slow ? <span className={`ml-1 ${TAG}`}>Slowest</span> : null}
            </span>
            <span className="tabular-nums">
              {r.seconds === null ? (
                <span className="text-muted">not reached</span>
              ) : (
                <>
                  {r.seconds} s a question <span className="text-sm text-muted">({against(r.seconds)})</span>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      {courseId === 'Q' ? (
        <p>
          Slow on calculations? Practise on{' '}
          <a href={withBase(routes.numpad)} className="font-medium text-accent underline underline-offset-4">
            Calculator practice
          </a>
        </p>
      ) : null}
    </section>
  );
}
