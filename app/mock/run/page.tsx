'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { MockPlayer } from '@/ui/mock/MockPlayer';
import { LoadingState } from '@/ui/store/StoreGate';

function MockFromQuery() {
  const mockId = useSearchParams().get('id');
  // Another paper is another screen: nothing carries over from the previous one.
  return <MockPlayer key={mockId ?? ''} mockId={mockId} />;
}

export default function MockRunPage() {
  return (
    <Suspense fallback={<LoadingState label="Getting things ready…" />}>
      <MockFromQuery />
    </Suspense>
  );
}
