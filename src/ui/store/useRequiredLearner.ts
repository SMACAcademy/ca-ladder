'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { Progress } from '@/learning/progress';
import type { Learner } from '@/storage';
import { routes } from '@/ui/routes';
import { useLearner, useProgress } from './StoreProvider';

/**
 * The active learner and their progress, or null while there is none; with no learner the
 * screen is sent to the learner picker (progress belongs to a learner).
 */
export function useRequiredLearner(): { learner: Learner; progress: Progress } | null {
  const learner = useLearner();
  const progress = useProgress();
  const router = useRouter();

  useEffect(() => {
    if (!learner) router.replace(routes.learners);
  }, [learner, router]);

  return learner && progress ? { learner, progress } : null;
}
