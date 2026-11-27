import { CONFIG } from './config';

export interface Rank {
  name: string;
  xp: number;
}

/** The learner's rank for their total xp, and the next one up (null at the top). */
export function rankFor(xp: number): Rank & { next: Rank | null } {
  const ranks = CONFIG.ranks;
  let index = 0;
  for (let i = 0; i < ranks.length; i += 1) if (xp >= (ranks[i]?.xp ?? Infinity)) index = i;
  const rank = ranks[index] ?? { name: '', xp: 0 };
  const next = ranks[index + 1];
  return { name: rank.name, xp: rank.xp, next: next ? { name: next.name, xp: next.xp } : null };
}
