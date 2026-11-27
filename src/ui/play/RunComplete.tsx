'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { StarIcon } from '@/ui/components/StarIcon';
import { Button } from '@/ui/components/Button';
import type { SaveStatus } from './useSessionSaver';

/**
 * The end of a lesson, cards level or cards review: what was done, the xp earned, whether it is
 * saved, and where to go next (`children`). Takes focus when it appears.
 */
export function RunComplete({
  title,
  children: actions,
  summary,
  star = false,
  xpEarned,
  saveStatus,
  onRetrySave,
}: {
  title: string;
  summary: string;
  /** Show the star earned for finishing a lesson or cards level. */
  star?: boolean;
  xpEarned: number;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section aria-labelledby="run-complete-title" className="flex flex-col gap-4">
      <div className="fl-hero flex flex-col items-center gap-2 px-4 py-6 text-center">
        <h2 id="run-complete-title" ref={heading} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
          {title}
        </h2>
        {star ? (
          <>
            <div className="text-accent" aria-hidden="true">
              <StarIcon filled size={36} />
            </div>
            <p className="font-semibold">1 of 1 star</p>
          </>
        ) : null}
        <p className="text-lg">{summary}</p>
        <p className="font-semibold">+{xpEarned} XP this time</p>
      </div>

      {saveStatus === 'error' ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-danger px-4 py-3">
          <p className="min-w-0 flex-1">Your result is not saved yet.</p>
          <Button variant="secondary" onClick={onRetrySave}>
            Retry saving
          </Button>
        </div>
      ) : saveStatus === 'saving' ? (
        <p role="status" className="text-muted">
          Saving your result…
        </p>
      ) : null}

      <div className="flex flex-col gap-2">{actions}</div>
    </section>
  );
}
