import type { Learner } from '@/storage';
import type { Choice } from '@/ui/components/ChoiceGroup';
import { getOutline } from '@/ui/outline';

export const NICKNAME_MAX = 20;

export type GoalValue = '20' | '50' | '100' | '200';

export const GOAL_OPTIONS: readonly Choice<GoalValue>[] = [
  { value: '20', label: '20 XP', description: 'A few minutes a day' },
  { value: '50', label: '50 XP', description: 'A steady session' },
  { value: '100', label: '100 XP', description: 'A long session' },
  { value: '200', label: '200 XP', description: 'Exam push' },
];

export function goalValue(goal: Learner['dailyGoalXp']): GoalValue {
  return String(goal) as GoalValue;
}

export function goalXp(value: GoalValue): Learner['dailyGoalXp'] {
  return Number(value) as Learner['dailyGoalXp'];
}

/** The trimmed nickname, or an error message to show. */
export function checkNickname(raw: string): { ok: true; nickname: string } | { ok: false; message: string } {
  const nickname = raw.trim().replace(/\s+/g, ' ');
  if (nickname.length === 0) return { ok: false, message: 'Enter a nickname.' };
  if (nickname.length > NICKNAME_MAX) return { ok: false, message: `Use ${NICKNAME_MAX} characters or fewer.` };
  return { ok: true, nickname };
}

/** Courses with at least one topic ready, for the note under the course picker. */
export function readyCourseTitles(): string[] {
  return getOutline()
    .courses.filter((c) => c.units.some((u) => u.topics.length > 0))
    .map((c) => c.title);
}
