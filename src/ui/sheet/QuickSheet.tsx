'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { courseOfTopic, paperLine, topicById } from '@/ui/outline';
import { useLoadedTopic } from '@/ui/play/useLoadedTopic';
import { NOT_ON_DEVICE_MESSAGE } from '@/ui/pwa/offlinePacks';
import { useOnline } from '@/ui/pwa/OnlineBadge';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { quickSheet } from './sheetModel';

/** A printable page of the topic's rules, formulas and formats, grouped by concept, with the glossary last. */
export function QuickSheet({ topicId }: { topicId: string }) {
  const topic = topicById(topicId);
  const { load, retry } = useLoadedTopic(topicId);
  const online = useOnline();
  const sheet = useMemo(() => (load.status === 'ready' ? quickSheet(load.loaded.pack) : null), [load]);
  const course = courseOfTopic(topicId);
  usePageTitle(topic ? `Quick sheet: ${topic.title}` : 'Quick sheet', course ? paperLine(course.id) : undefined);
  if (!topic) return <EmptyState title="This topic is not available" />;

  return (
    // A reading column from 1024 px; on paper the page's own margins take over.
    <div className="fl-sheet mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4 print:max-w-none">
      {course ? (
        <Breadcrumbs
          items={[{ label: course.title, href: routes.course(course.id) }, { label: topic.title, href: routes.topic(topic.id) }, { label: 'Quick sheet' }]}
        />
      ) : null}
      <Link
        href={routes.topic(topicId)}
        className={`inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 print:hidden ${course ? 'lg:hidden' : ''}`}
      >
        Back to {topic.title}
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Quick sheet: {topic.title}</h1>
        {sheet ? (
          <Button variant="secondary" className="self-start print:hidden" onClick={() => window.print()}>
            Print
          </Button>
        ) : null}
      </header>
      {load.status === 'loading' ? (
        <p role="status" className="text-muted">
          Loading the quick sheet…
        </p>
      ) : null}
      {load.status === 'error' ? (
        <div className="flex flex-col items-start gap-2 print:hidden">
          <p>{online ? 'The quick sheet could not be loaded.' : NOT_ON_DEVICE_MESSAGE}</p>
          <Button variant="secondary" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : null}
      {sheet ? (
        <>
          {sheet.sections.map((section) => (
            <section key={section.conceptId} aria-labelledby={`sheet-${section.conceptId}`} className="fl-sheet-section flex flex-col gap-3">
              <h2 id={`sheet-${section.conceptId}`} className="border-b border-divider pb-1 text-lg font-semibold">
                {section.title}
              </h2>
              <ul className="flex flex-col gap-3">
                {section.items.map((item, i) => (
                  <li key={i} className="fl-sheet-item flex flex-col gap-1">
                    <p className="font-semibold">{item.rule}</p>
                    <p className="whitespace-pre-line">{item.detail}</p>
                    {item.example ? <p className="text-sm text-muted">Example: {item.example}</p> : null}
                    {item.watchOut ? (
                      <p className="fl-watch-out rounded-lg border-l-4 border-warning-fg bg-warning-bg px-3 py-2 text-sm text-warning-fg">
                        <span className="font-semibold">Watch out:</span> {item.watchOut}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {sheet.glossary.length > 0 ? (
            <section aria-labelledby="sheet-glossary" className="fl-sheet-section flex flex-col gap-3">
              <h2 id="sheet-glossary" className="border-b border-divider pb-1 text-lg font-semibold">
                Glossary
              </h2>
              <dl className="flex flex-col gap-2">
                {sheet.glossary.map((g, i) => (
                  <div key={`${i}-${g.term}`} className="fl-sheet-item">
                    <dt className="font-semibold">{g.term}</dt>
                    <dd>{g.definition}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
