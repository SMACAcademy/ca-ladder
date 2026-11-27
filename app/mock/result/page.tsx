'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { MockResult } from '@/ui/mock/MockResult';
import { LoadingState } from '@/ui/store/StoreGate';

function ResultFromQuery() {
  const mockId = useSearchParams().get('id');
  return <MockResult key={mockId ?? ''} mockId={mockId} />;
}

export default function MockResultPage() {
  return (
    <Suspense fallback={<LoadingState label="Getting things ready…" />}>
      <ResultFromQuery />
    </Suspense>
  );
}
