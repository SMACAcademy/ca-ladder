import Link from 'next/link';
import { ProgressRing } from '@/ui/components/ProgressRing';
import { routes } from '@/ui/routes';
import type { CatalogueTopic } from './catalogueData';

/** One topic of the catalogue: a link to its ladder with weight, mastery and levels passed, or "Coming soon". */
export function TopicCard({ topic }: { topic: CatalogueTopic }) {
  return (
    // The paper's hue (set on the catalogue) marks an open topic; one still to come stays plain.
    <li className={`fl-card min-w-0 p-4 ${topic.available ? 'fl-card-hued' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-snug">
            {topic.available ? (
              <Link
                href={routes.topic(topic.id)}
                className="inline-flex min-h-11 items-center break-words text-accent underline underline-offset-4"
              >
                {topic.title}
              </Link>
            ) : (
              <span className="break-words">{topic.title}</span>
            )}
          </h3>
          <p className="mt-1 text-sm text-muted">
            <span className="sr-only">Exam weight: </span>
            {topic.weight}
          </p>
        </div>
        {topic.available ? (
          <ProgressRing
            value={topic.mastery}
            max={100}
            size={48}
            stroke={5}
            label="Mastery"
            valueText={`${topic.mastery} percent, ${topic.label}`}
          >
            <span className="text-xs font-bold leading-none">{topic.mastery}%</span>
          </ProgressRing>
        ) : null}
      </div>
      {topic.available ? (
        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          <span className="font-medium">{topic.label}</span>
          <span className="text-muted">
            {topic.levelsPassed} of {topic.levelsTotal} levels passed
          </span>
        </p>
      ) : (
        <p className="mt-2 text-sm font-medium text-muted">Coming soon</p>
      )}
    </li>
  );
}
