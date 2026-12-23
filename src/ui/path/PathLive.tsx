'use client';

import { EXAM_SITTINGS, examOf, sittingsOf, type ExamId } from '@/content/exams';
import { useLocalDay } from '@/ui/practice/daily/useDailyState';
import { useSnapshot } from '@/ui/store/StoreProvider';

const longDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** "You are here" on the exam the learner is working on. */
export function HereBadge({ exam }: { exam: ExamId }) {
  const { learner } = useSnapshot();
  if (!learner || examOf(learner.courseId).id !== exam) return null;
  return <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-fg">You are here</span>;
}

/** The deadlines still to come, by the learner's day. */
export function Deadlines({ items }: { items: readonly { date: string; what: string; expected?: true }[] }) {
  const today = useLocalDay();
  const ahead = items.filter((d) => d.date >= today);
  if (ahead.length === 0) return <p className="mt-1 text-muted">No dates to show just now. Check the official announcements.</p>;
  return (
    <ul className="mt-2 flex flex-col gap-2">
      {ahead.map((d) => (
        <li key={d.date + d.what} className="flex flex-col sm:flex-row sm:gap-3">
          <span className="shrink-0 font-semibold tabular-nums sm:w-40">{longDate(d.date)}</span>
          <span>
            {d.what}
            {d.expected ? <span className="text-muted"> (worked out from the rule; check the announcement)</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The dates of an exam's sittings that are not over. */
export function SittingDates({ exam }: { exam: ExamId }) {
  const today = useLocalDay();
  const sittings = sittingsOf(exam).flatMap((id) => {
    const { label, exams } = EXAM_SITTINGS[id];
    const dates = exams[exam];
    if (dates && dates.lastPaper < today) return [];
    return [{ id, text: dates ? `${label}: ${longDate(dates.firstPaper)} to ${longDate(dates.lastPaper)}` : `${label}: dates to be announced` }];
  });
  return (
    <ul className="mt-2 flex flex-col gap-1 text-sm">
      {sittings.map((s) => (
        <li key={s.id} className="font-medium">
          {s.text}
        </li>
      ))}
    </ul>
  );
}
