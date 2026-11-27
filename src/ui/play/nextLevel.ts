import type { LevelSpec } from '@/content/types';
import { isUnlocked } from '@/learning/ladder';
import type { Progress } from '@/learning/progress';

/**
 * The level after `levelId` when it is open to play, judged by `isUnlocked` on the progress as it
 * is once this run's result counts (the stored progress may not include it yet); else null.
 */
export function nextOpenLevel(
  ladder: readonly Pick<LevelSpec, 'id'>[],
  levelId: string,
  progress: Progress,
  passedNow: boolean,
  unlockAll: boolean,
): string | null {
  const index = ladder.findIndex((l) => l.id === levelId);
  const next = index < 0 ? undefined : ladder[index + 1];
  if (!next) return null;
  const current = progress.levels[levelId];
  const withResult: Progress = {
    ...progress,
    levels: {
      ...progress.levels,
      [levelId]: {
        levelId,
        bestScore: current?.bestScore ?? 0,
        stars: current?.stars ?? 0,
        attempts: current?.attempts ?? 0,
        lastAt: current?.lastAt ?? 0,
        passed: (current?.passed ?? false) || passedNow,
      },
    },
  };
  return isUnlocked(ladder, next.id, withResult, unlockAll) ? next.id : null;
}
