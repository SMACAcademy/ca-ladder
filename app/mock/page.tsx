'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { MockHub } from '@/ui/mock/MockHub';
import { LoadingState } from '@/ui/store/StoreGate';

function HubFromQuery() {
  const paper = useSearchParams().get('paper');
  // A paper chosen by link ("Go to…") starts the hub afresh on that paper.
  return <MockHub key={paper ?? ''} paper={paper} />;
}

export default function MockHubPage() {
  return (
    <Suspense fallback={<LoadingState label="Getting things ready…" />}>
      <HubFromQuery />
    </Suspense>
  );
}
