'use client';

import { useMemo } from 'react';
import { deriveStats, type LearnerStats } from '@/learning/stats';
import { useSnapshot } from '@/ui/store/StoreProvider';

/** The learner's figures from the event log (the snapshot holds the active learner's events only), derived again only when they change. */
export function useLearnerStats(learnerId: string): LearnerStats {
  const { events } = useSnapshot();
  return useMemo(() => deriveStats(events, learnerId, Intl.DateTimeFormat().resolvedOptions().timeZone), [events, learnerId]);
}
