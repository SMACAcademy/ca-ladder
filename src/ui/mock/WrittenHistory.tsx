'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { paperNumber } from '@/content/exams';
import type { HigherCourseId } from '@/content/higherBlueprint';
import { mockStates } from '@/learning/mockState';
import { paperTotals } from '@/learning/paperMarks';
import { paperLine } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { useSnapshot } from '@/ui/store/StoreProvider';
import { mockKindTitle } from './mockTitles';
import { markText } from './resultFigures';

const dateText = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** The handed-in mocks of papers of Intermediate or Final, newest first, each with its marks and what is still to be marked. */
export default function WrittenHistory({ courseIds }: { courseIds: readonly HigherCourseId[] }) {
  const { events } = useSnapshot();
  const past = useMemo(() => {
    const totals = paperTotals(events);
    return mockStates(events).flatMap((mock) => {
      const total = totals.get(mock.started.mockId);
      return total && (courseIds as readonly string[]).includes(mock.started.courseId) ? [{ mock, total }] : [];
    });
  }, [events, courseIds]);
  if (past.length === 0) {
    const only = courseIds.length === 1 ? courseIds[0] : undefined;
    return <p className="text-muted">No {only ? `Paper ${paperNumber(only)} ` : ''}mocks handed in yet.</p>;
  }
  return (
    <ol className="flex flex-col gap-2">
      {past.map(({ mock, total }) => {
        const { started } = mock;
        const date = dateText(started.startedAt);
        return (
          <li key={started.mockId} className="fl-card flex min-w-0 flex-col gap-0.5 p-3 break-words">
            <Link href={routes.mockResult(started.mockId)} className="font-semibold text-accent underline-offset-4 hover:underline">
              {mockKindTitle(started)}
              <span className="sr-only">, {date}</span>
            </Link>
            <p className="text-sm text-muted">
              {courseIds.length > 1 ? `${paperLine(started.courseId)} · ` : ''}
              {date}
            </p>
            <p className="text-sm">
              {markText(total.score)} of {total.outOf} ({Math.round((total.score / total.outOf) * 100)}%)
              {total.toMark > 0 ? ` so far · ${total.toMark} written ${total.toMark === 1 ? 'answer' : 'answers'} to mark` : ''}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
