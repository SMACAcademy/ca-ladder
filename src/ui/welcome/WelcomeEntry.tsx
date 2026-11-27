'use client';

import Link from 'next/link';
import { routes } from '@/ui/routes';
import { useStoreStatus } from '@/ui/store/StoreProvider';

/** The learner already on this device, once the store has opened; null before then and on a first visit. */
function useReturningName(): string | null {
  const status = useStoreStatus();
  return status.status === 'ready' ? (status.snapshot.learner?.nickname ?? null) : null;
}

/**
 * The way into the app from the landing page. A first visit goes to making a learner ("Start climbing"); a
 * returning learner goes straight to Home ("Continue as …"). The built page carries the first-visit link, and it
 * changes once the store has opened.
 */
export function EntryLink({ className, firstVisit }: { className: string | undefined; firstVisit: string }) {
  const name = useReturningName();
  if (name) {
    return (
      <Link href={routes.home} className={className}>
        Continue as {name} <span aria-hidden="true">→</span>
      </Link>
    );
  }
  return (
    <Link href={routes.learners} className={className}>
      {firstVisit} <span aria-hidden="true">→</span>
    </Link>
  );
}

/** The short top-bar link: Continue for a returning learner, Open the app otherwise. */
export function BarEntryLink({ className }: { className: string | undefined }) {
  const name = useReturningName();
  return (
    <Link href={name ? routes.home : routes.learners} className={className}>
      {name ? 'Continue' : 'Open the app'}
    </Link>
  );
}

/** For a returning learner only: a way to pick or add a different learner instead. */
export function SwitchLearnerNote({ className, linkClassName }: { className: string | undefined; linkClassName: string | undefined }) {
  const name = useReturningName();
  if (!name) return null;
  return (
    <p className={className}>
      Not {name}?{' '}
      <Link href={routes.learners} className={linkClassName}>
        Choose another learner
      </Link>
    </p>
  );
}
