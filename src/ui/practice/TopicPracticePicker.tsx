'use client';

import Link from 'next/link';
import { ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { ProgressRing } from '@/ui/components/ProgressRing';
import { courseTitle, paperLine } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { practisableTopics } from './practiceTopics';

/** Topic practice: the paper's topics that can be practised, each with its mastery; a topic starts a set on it. */
export function TopicPracticePicker() {
  const active = useRequiredLearner();
  usePageTitle('Topic practice', active ? paperLine(active.learner.courseId) : undefined);
  if (!active) return <LoadingState label="Getting things ready…" />;
  const { learner, progress } = active;
  const topics = practisableTopics(learner.courseId, progress);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Practice', href: routes.practice }, { label: 'Topic practice' }]} />
      <Link
        href={routes.practice}
        className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 lg:hidden"
      >
        Back to practice
      </Link>
      <header>
        <h1 className="text-2xl font-bold">Topic practice</h1>
        <p className="mt-1 text-muted">Pick a topic for a set of questions at your level. Harder ones come as your mastery grows.</p>
      </header>
      {topics.length === 0 ? (
        <EmptyState
          title="No topics to practise yet"
          action={<ButtonLink href={routes.course(learner.courseId)}>Go to {courseTitle(learner.courseId)}</ButtonLink>}
        >
          <p>Topics appear here once they are ready.</p>
        </EmptyState>
      ) : (
        <ul aria-label="Topics to practise" className="flex flex-col gap-2 lg:grid lg:grid-cols-2 lg:gap-3">
          {topics.map((t) => (
            <li key={t.id}>
              <Link
                href={routes.practicePlay('topic', t.id)}
                className="flex min-h-14 items-center gap-3 rounded-2xl border border-divider bg-surface px-4 py-3 text-fg"
              >
                {/* The ring repeats the figure written out below, so screen readers skip it. */}
                <span aria-hidden="true" className="inline-flex">
                  <ProgressRing value={t.mastery} max={100} size={44} stroke={5} label="Mastery">
                    <span className="text-xs font-bold leading-none">{t.mastery}%</span>
                  </ProgressRing>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="break-words font-semibold leading-snug">{t.title}</span>
                  <span className="text-sm">
                    <span className="font-medium">{t.label}</span>
                    <span className="sr-only">, mastery {t.mastery} percent</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
