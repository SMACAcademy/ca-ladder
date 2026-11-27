'use client';

import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { topicById } from '@/ui/outline';
import { notOnDeviceMessage } from '@/ui/pwa/offlinePacks';
import { useOnline } from '@/ui/pwa/OnlineBadge';

/** A level or practice set that could not be opened: why, "Try again" and a way back. */
export function RunStartError({
  title,
  topicNotLoaded,
  topicId,
  back,
  onRetry,
}: {
  title: string;
  /** The topic's code did not arrive (offline, that means it is not on this device). */
  topicNotLoaded: boolean;
  /** The topic that did not arrive, when known: the message then names it. */
  topicId?: string | undefined;
  back: { href: string; label: string };
  onRetry: () => void;
}) {
  const online = useOnline();
  return (
    <EmptyState
      title={title}
      action={
        <div className="flex flex-col items-center gap-2">
          <Button onClick={onRetry}>Try again</Button>
          <ButtonLink href={back.href} variant="ghost">
            {back.label}
          </ButtonLink>
        </div>
      }
    >
      <p>
        {topicNotLoaded && !online
          ? notOnDeviceMessage(topicId === undefined ? undefined : topicById(topicId)?.title)
          : 'Nothing was lost. Check your connection if this is the first time you open this topic.'}
      </p>
    </EmptyState>
  );
}
