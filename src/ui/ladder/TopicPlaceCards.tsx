import Link from 'next/link';
import type { TopicPlace } from '@/content/path/study';
import { examOf } from '@/content/exams';
import type { CourseId } from '@/content/types';
import { Card } from '@/ui/components/Card';
import { topicById } from '@/ui/outline';
import { routes } from '@/ui/routes';

const LINK = 'font-medium text-accent underline underline-offset-4';
const levelOf = (topicId: string) => examOf(topicId[0] as CourseId).title.replace('CA ', '');

/** A topic's title, as a link once the topic is in the app. */
function TopicLink({ id, title }: { id: string; title: string }) {
  return topicById(id) ? (
    <Link href={routes.topic(id)} prefetch={false} className={LINK}>
      {title}
    </Link>
  ) : (
    <span className="font-medium">{title}</span>
  );
}

/** Where the topic stands in the course: what to know first, the same idea at the other levels, and the official chapters. */
export function TopicPlaceCards({ topicId, place }: { topicId: string; place: TopicPlace }) {
  const { before, threads, chapters } = place;
  return (
    <>
      {before.length > 0 ? (
        <Card title="Know this first">
          <ul className="mt-1 flex flex-col">
            {before.map((t) => (
              <li key={t.id} className="flex min-h-9 flex-wrap items-center gap-x-2">
                <TopicLink {...t} />
                <span className="text-sm text-muted">{levelOf(t.id)}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {threads.map((thread) => (
        <Card key={thread.id} title={thread.title} eyebrow="One idea, three levels">
          <ol className="mt-2 flex flex-col gap-2">
            {thread.steps.map((s) => (
              <li key={s.id} aria-current={s.id === topicId ? 'step' : undefined} className={`border-l-2 pl-3 ${s.id === topicId ? 'border-accent' : 'border-divider'}`}>
                <p className="text-sm text-muted">
                  {levelOf(s.id)}
                  {s.id === topicId ? ' · this topic' : ''}
                </p>
                {s.id === topicId ? <p className="font-medium">{s.title}</p> : <TopicLink id={s.id} title={s.title} />}
                <p className="text-sm">{s.what}</p>
              </li>
            ))}
          </ol>
          <p className="mt-3">
            <strong>Think differently:</strong> {thread.thinkDifferently}
          </p>
          <Link href={`${routes.compare}#${thread.id}`} prefetch={false} className={`${LINK} mt-2 inline-flex min-h-9 items-center text-sm`}>
            Open the whole sheet
          </Link>
        </Card>
      ))}
      {chapters.length > 0 ? (
        <Card title="Official chapter">
          <p className="mt-1 text-sm text-muted">The full chapter from the official books, for deeper reading and more problems. Each is a PDF on the official site and needs a connection.</p>
          <ul className="mt-1 flex flex-col">
            {chapters.map((c) => (
              <li key={c.href}>
                <a href={c.href} target="_blank" rel="noopener noreferrer" className={`${LINK} inline-flex min-h-9 items-center break-words`}>
                  {c.title} (PDF)
                </a>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </>
  );
}
