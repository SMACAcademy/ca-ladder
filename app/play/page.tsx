'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PlayScreen } from '@/ui/play/PlayScreen';
import { LoadingState } from '@/ui/store/StoreGate';

function PlayFromQuery() {
  const levelId = useSearchParams().get('level');
  // A new level is a new screen: nothing carries over from the previous one.
  return <PlayScreen key={levelId ?? ''} levelId={levelId} />;
}

export default function PlayPage() {
  return (
    <Suspense fallback={<LoadingState label="Getting things ready…" />}>
      <PlayFromQuery />
    </Suspense>
  );
}
