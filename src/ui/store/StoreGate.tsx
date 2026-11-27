'use client';

import type { ReactNode } from 'react';
import { Button } from '@/ui/components/Button';
import { useRefresh, useStoreStatus } from './StoreProvider';

/** A quiet placeholder while a screen gets ready. */
export function LoadingState({ label = 'Opening your progress…' }: { label?: string }) {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center text-muted">
      <p>{label}</p>
    </div>
  );
}

/** Renders its children once the store is open and read; until then a quiet loading state. */
export function StoreGate({ children }: { children: ReactNode }) {
  const state = useStoreStatus();
  const refresh = useRefresh();
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') {
    return (
      <div role="alert" className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <p>Your progress could not be read on this device just now.</p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </div>
    );
  }
  return children;
}
