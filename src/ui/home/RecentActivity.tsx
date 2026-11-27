'use client';

import { useEffect, useRef, useState } from 'react';
import { isPracticeLevel } from '@/learning/practiceId';
import type { ActivityItem } from '@/learning/stats';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { activityLabel } from '@/ui/progress/activityLabel';
import { relativeTime } from './relativeTime';

/** How many finished runs Home lists. */
export const RECENT_COUNT = 5;

/**
 * The learner's last `limit` finished levels and practice sets, newest first: what each was, its result
 * and when. With `more`, a "Show more" button adds `limit` more at a time and moves focus to the first
 * one it added.
 */
export function RecentActivity({
  activity,
  limit = RECENT_COUNT,
  more = false,
  className = '',
}: {
  activity: readonly ActivityItem[];
  limit?: number;
  more?: boolean;
  className?: string;
}) {
  // Times are told as of opening the screen.
  const [now] = useState(() => Date.now());
  const [shown, setShown] = useState(limit);
  // The first item a "Show more" added, to be focused once it is drawn.
  const focusFrom = useRef<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const recent = activity.slice(0, shown);

  useEffect(() => {
    if (focusFrom.current === null) return;
    (list.current?.children[focusFrom.current] as HTMLElement | undefined)?.focus();
    focusFrom.current = null;
  }, [shown]);

  return (
    <Card title="Recent activity" className={className}>
      {recent.length === 0 ? (
        <p className="mt-2 text-muted">Nothing yet. Your finished levels and practice sets will show here.</p>
      ) : (
        <ol ref={list} className="mt-2 divide-y divide-divider">
          {recent.map((item, index) => {
            const { title, result } = activityLabel(item);
            return (
              <li key={`${item.levelId}-${item.at}-${index}`} tabIndex={more ? -1 : undefined} className="flex items-start justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{title}</span>
                  {isPracticeLevel(item.levelId) || item.mock ? (
                    <span className="block text-sm text-muted">{result}</span>
                  ) : (
                    <span className="block text-sm text-muted">
                      {/* The stars are drawn; the words are read. */}
                      <span aria-hidden="true">{result}</span>
                      <span className="sr-only">{`${item.stars} of 3 stars`}</span>
                    </span>
                  )}
                </span>
                <time dateTime={new Date(item.at).toISOString()} className="shrink-0 text-sm text-muted">
                  {relativeTime(item.at, now)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
      {more && activity.length > shown ? (
        <Button
          variant="secondary"
          className="mt-3"
          onClick={() => {
            focusFrom.current = shown;
            setShown(shown + limit);
          }}
        >
          Show more
        </Button>
      ) : null}
    </Card>
  );
}
