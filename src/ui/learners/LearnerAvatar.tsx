import type { Learner } from '@/storage';
import { AVATAR_COUNT } from '@/ui/store/actions';

/** The learner's initial in a coloured circle. Decorative: the nickname is always shown beside it. */
export function LearnerAvatar({ learner, size = 44 }: { learner: Pick<Learner, 'nickname' | 'avatar'>; size?: number }) {
  const colour = `var(--avatar-${((learner.avatar % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT})`;
  const initial = Array.from(learner.nickname.trim())[0]?.toUpperCase() ?? '?';
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full border-2 bg-surface-2 font-bold"
      style={{ width: size, height: size, borderColor: colour, color: colour, fontSize: size * 0.42 }}
    >
      {initial}
    </span>
  );
}
