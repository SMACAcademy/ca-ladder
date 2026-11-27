'use client';

import { useEffect, type ReactNode } from 'react';
import { Button } from '@/ui/components/Button';
import { loadOutline, useOutline, useOutlineFailed } from '@/ui/outline';
import { LoadingState } from '@/ui/store/StoreGate';

/** Starts the one-time outline load and renders its children once the outline is in; until then a quiet loading state. */
export function OutlineGate({ children }: { children: ReactNode }) {
  const outline = useOutline();
  const failed = useOutlineFailed();
  useEffect(() => {
    // A load the app frame started is shared; one that already failed waits for "Try again".
    if (!failed) loadOutline().catch(() => undefined);
  }, [failed]);
  if (outline) return children;
  if (failed) {
    return (
      <div role="alert" className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <p>The topic list could not be loaded just now. Check your connection.</p>
        <Button
          onClick={() => {
            loadOutline().catch(() => undefined);
          }}
        >
          Try again
        </Button>
      </div>
    );
  }
  return <LoadingState label="Opening the topics…" />;
}
