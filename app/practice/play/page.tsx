'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { PracticePlayScreen } from '@/ui/practice/PracticePlayScreen';
import { LoadingState } from '@/ui/store/StoreGate';

function PracticeFromQuery() {
  const params = useSearchParams();
  const mode = params.get('mode');
  const scope = params.get('scope');
  // A new practice set is a new screen: nothing carries over from the previous one.
  return <PracticePlayScreen key={params.toString()} mode={mode} scope={scope} params={params} />;
}

export default function PracticePlayPage() {
  return (
    <Suspense fallback={<LoadingState label="Getting things ready…" />}>
      <PracticeFromQuery />
    </Suspense>
  );
}
