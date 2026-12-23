'use client';

import Link from 'next/link';
import type { TopicCheatSheets } from '@/content/cheatSheets';
import type { TopicPlace } from '@/content/path/study';
import { ButtonLink } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { EmptyState } from '@/ui/components/EmptyState';
import { courseOfTopic, paperLine, topicById } from '@/ui/outline';
import { hasTemplates } from '@/ui/practice/practiceTopics';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { ConceptMap } from '@/ui/topic/ConceptMap';
import { useProgressIn, useSettings } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { paperHue } from '@/ui/theme/hues';
import { CheatSheetCard } from './CheatSheetCard';
import { LadderView } from './LadderView';
import { TopicPlaceCards } from './TopicPlaceCards';

export function TopicScreen({
  topicId,
  summary,
  cheatSheets = null,
  place,
}: {
  topicId: string;
  summary: string | undefined;
  /** The cheat sheet sheets that cover the topic (worked out on the server, so the data travels in this page only). */
  cheatSheets?: TopicCheatSheets | null;
  /** The topic's place in the course (worked out on the server too). */
  place: TopicPlace;
}) {
  const active = useRequiredLearner();
  const { unlockAll } = useSettings();
  const topic = topicById(topicId);
  const course = courseOfTopic(topicId);
  // The topic's own paper, which need not be the learner's current one.
  const progress = useProgressIn(course?.id ?? null);
  usePageTitle(topic?.title ?? 'Learn', course ? paperLine(course.id) : undefined);
  if (!topic || !course) return <EmptyState title="This topic is not available" />;
  if (!active || !progress) return <LoadingState label="Getting things ready…" />;

  return (
    <div className={`${paperHue(course.id)} flex flex-col gap-4`}>
      <Breadcrumbs items={[{ label: course.title, href: routes.course(course.id) }, { label: topic.title }]} />
      <Link
        href={routes.course(course.id)}
        className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 lg:hidden"
      >
        Back to {course.title}
      </Link>
      <header className="fl-card fl-card-washed p-4 pt-5">
        <h1 className="text-2xl font-bold">{topic.title}</h1>
        <p className="mt-1 text-muted">{summary}</p>
        {hasTemplates(topic.id) ? (
          <ButtonLink href={routes.practicePlay('topic', topic.id)} variant="secondary" className="mt-3">
            Practise this topic
          </ButtonLink>
        ) : null}
      </header>
      {/* From 1024 px the ladder sits beside the concepts and the quick sheet. */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <LadderView topic={topic} progress={progress} unlockAll={unlockAll} />
        <div className="flex min-w-0 flex-col gap-4">
          <ConceptMap topic={topic} progress={progress} />
          <Card title="Quick sheet">
            <p className="mt-1 text-sm text-muted">The rules, formulas and formats of this topic on one page, ready to print.</p>
            <ButtonLink href={routes.topicSheet(topic.id)} variant="secondary" className="mt-3">
              Open the quick sheet
            </ButtonLink>
          </Card>
          {cheatSheets ? <CheatSheetCard cheatSheets={cheatSheets} /> : null}
          <TopicPlaceCards topicId={topic.id} place={place} />
        </div>
      </div>
    </div>
  );
}
