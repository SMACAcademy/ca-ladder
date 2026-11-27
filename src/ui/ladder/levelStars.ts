import type { Progress } from '@/learning/progress';
import type { OutlineTopic } from '@/ui/outline';

type LevelRef = OutlineTopic['levels'][number];

export interface Stars {
  earned: number;
  max: number;
}

/** Lesson and cards levels are worth one star (earned by passing); every other level up to three. */
export function levelStars(level: LevelRef, progress: Progress): Stars {
  const done = progress.levels[level.id];
  if (level.kind === 'lesson' || level.kind === 'cards') return { earned: done?.passed ? 1 : 0, max: 1 };
  return { earned: done?.stars ?? 0, max: 3 };
}

export function starsText({ earned, max }: Stars): string {
  return `${earned} of ${max} ${max === 1 ? 'star' : 'stars'}`;
}
