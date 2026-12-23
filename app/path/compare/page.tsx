import Link from 'next/link';
import { examOf, paperNumber } from '@/content/exams';
import { THREADS, topicRef } from '@/content/path/study';
import type { CourseId } from '@/content/types';
import { TOPIC_IDS } from '@/ui/buildOutlineIds';
import { PathNav } from '@/ui/path/PathNav';
import { routes } from '@/ui/routes';
import { PageTitle } from '@/ui/shell/PageTitle';
import { paperHue } from '@/ui/theme/hues';

const live = new Set(TOPIC_IDS);

/** One idea, three levels: the cross-reference sheet of the whole course. It prints as it stands. */
export default function ComparePage() {
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <PageTitle title="One idea, three levels" />
      <PathNav here={routes.compare} />
      <header>
        <h1 className="text-2xl font-bold">One idea, three levels</h1>
        <p className="mt-1 max-w-prose text-muted">
          The same idea comes back at each level, and the answer that was right before can be wrong now. Each sheet follows one idea and tells you what to think differently. Print this page for a
          cross-reference cheat sheet.
        </p>
      </header>
      <nav aria-label="Ideas" className="print:hidden">
        <ul className="grid gap-x-6 sm:grid-cols-2 xl:grid-cols-3">
          {THREADS.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="inline-flex min-h-9 items-center text-sm font-medium text-accent underline-offset-4 hover:underline">
                {t.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-4">
        {THREADS.map((t) => (
          <article key={t.id} id={t.id} aria-labelledby={`${t.id}-title`} className="fl-card scroll-mt-4 break-inside-avoid p-4 lg:p-5">
            <h2 id={`${t.id}-title`} className="text-lg font-semibold leading-snug">
              {t.title}
            </h2>
            <p className="mt-1 max-w-prose">{t.idea}</p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {t.steps.map((s) => {
                const courseId = s.topic[0] as CourseId;
                const title = topicRef(s.topic).title;
                return (
                  <li key={s.topic} className={`fl-card fl-card-hued ${paperHue(courseId)} p-3 pt-4`}>
                    <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                      {examOf(courseId).title.replace('CA ', '')} · Paper {paperNumber(courseId)}
                    </p>
                    {live.has(s.topic) ? (
                      <Link href={routes.topic(s.topic)} prefetch={false} className="font-semibold text-accent underline-offset-4 hover:underline">
                        {title}
                      </Link>
                    ) : (
                      <p className="font-semibold">{title}</p>
                    )}
                    <p className="mt-1 text-sm">{s.what}</p>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 max-w-prose">
              <strong>Think differently:</strong> {t.thinkDifferently}
            </p>
            <p className="mt-2 max-w-prose text-sm">
              <strong>Trap:</strong> {t.trap}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
