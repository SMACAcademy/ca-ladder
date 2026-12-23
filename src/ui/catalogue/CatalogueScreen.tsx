'use client';

import { useMemo, useState } from 'react';
import { examOf, paperNumber } from '@/content/exams';
import type { PaperPlan } from '@/content/path/study';
import type { CourseId } from '@/content/types';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { courseTitle } from '@/ui/outline';
import { DownloadPaper } from '@/ui/pwa/DownloadPaper';
import { LoadingState } from '@/ui/store/StoreGate';
import { useProgressIn } from '@/ui/store/StoreProvider';
import { usePageTitle } from '@/ui/shell/TopBar';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { paperHue } from '@/ui/theme/hues';
import { catalogueTopics, filterTopics, type CatalogueTopic, type StatusFilter } from './catalogueData';
import { PaperPlanCard } from './PaperPlanCard';
import { CatalogueFilters } from './CatalogueFilters';
import { TopicCard } from './TopicCard';

interface UnitGroup {
  id: string;
  title: string;
  topics: CatalogueTopic[];
}

/** Consecutive topics of the same unit, in syllabus order. */
function byUnit(topics: CatalogueTopic[]): UnitGroup[] {
  const units: UnitGroup[] = [];
  for (const t of topics) {
    const last = units.at(-1);
    if (last && last.id === t.unitId) last.topics.push(t);
    else units.push({ id: t.unitId, title: t.unitTitle, topics: [t] });
  }
  return units;
}

/** Every topic of a paper's syllabus, by unit, with search and status filters. */
export function CatalogueScreen({ courseId, plan }: { courseId: CourseId; plan: PaperPlan }) {
  const active = useRequiredLearner();
  const progress = useProgressIn(courseId);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const topics = useMemo(() => (progress ? catalogueTopics(courseId, progress) : []), [courseId, progress]);
  // The paper is the page's own title, so the line above it names the exam and the paper's number.
  usePageTitle(courseTitle(courseId), `${examOf(courseId).title} · Paper ${paperNumber(courseId)}`);

  if (!active || !progress) return <LoadingState label="Getting things ready…" />;

  const shown = filterTopics(topics, query, status);
  const ready = topics.filter((t) => t.available).length;
  const clear = () => {
    setQuery('');
    setStatus('all');
  };

  return (
    // The paper's hue washes its header and marks each topic card.
    <div className={`${paperHue(courseId)} flex flex-col gap-4`}>
      <header className="fl-card fl-card-washed p-4 pt-5">
        <h1 className="text-2xl font-bold">{courseTitle(courseId)}</h1>
        <p className="mt-1 text-sm text-muted">
          {topics.length} topics · {ready} ready to learn
        </p>
        {ready === 0 ? (
          <p className="mt-1 text-sm text-muted">Topics for this paper are being written. The full list is below.</p>
        ) : null}
      </header>
      <PaperPlanCard plan={plan} topics={topics} />
      <CatalogueFilters query={query} onQuery={setQuery} status={status} onStatus={setStatus} />
      <p role="status" className="text-sm text-muted">
        Showing {shown.length} of {topics.length} topics
      </p>
      {shown.length > 0 ? (
        <div className="flex flex-col gap-6">
          {byUnit(shown).map((unit) => (
            <section key={unit.id} aria-labelledby={`unit-${unit.id}`} className="flex flex-col gap-3">
              <h2 id={`unit-${unit.id}`} className="text-lg font-semibold leading-snug">
                {unit.title}
              </h2>
              <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-2 xl:grid-cols-3">
                {unit.topics.map((topic) => (
                  <TopicCard key={topic.id} topic={topic} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No topics match"
          action={
            <Button variant="secondary" onClick={clear}>
              Show all topics
            </Button>
          }
        >
          Try another word, or a different filter.
        </EmptyState>
      )}
      {ready > 0 ? <DownloadPaper courseId={courseId} cardTitle="Offline use" /> : null}
    </div>
  );
}
