import Link from 'next/link';
import type { PaperPlan } from '@/content/path/study';
import { routes } from '@/ui/routes';
import type { CatalogueTopic } from './catalogueData';

/** How to study the paper: how it is asked, the habit and the trap, and its topics in study order. Closed until asked for. */
export function PaperPlanCard({ plan, topics }: { plan: PaperPlan; topics: readonly CatalogueTopic[] }) {
  const byId = new Map(topics.map((t) => [t.id, t]));
  return (
    <details className="fl-card p-4">
      <summary className="min-h-6 cursor-pointer font-semibold">How to study this paper, and what to learn first</summary>
      <div className="mt-3 flex flex-col gap-2">
        <p>
          <strong>How it is asked:</strong> {plan.howItIsExamined}
        </p>
        <p>
          <strong>Time to plan:</strong> about {plan.hours.replace('-', '–')} hours, as a coach’s estimate.
        </p>
        <p>
          <strong>Daily habit:</strong> {plan.habit}
        </p>
        <p>
          <strong>Common trap:</strong> {plan.trap}
        </p>
        <h2 className="mt-2 font-semibold">Study order</h2>
        <p>{plan.why}</p>
        <ol className="list-decimal gap-x-8 pl-8 lg:columns-2">
          {plan.startWith.map((id) => {
            const topic = byId.get(id);
            if (!topic) return null;
            return (
              <li key={id} className="break-inside-avoid py-1">
                {topic.available ? (
                  <Link href={routes.topic(id)} prefetch={false} className="font-medium text-accent underline-offset-4 hover:underline">
                    {topic.title}
                  </Link>
                ) : (
                  topic.title
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </details>
  );
}
