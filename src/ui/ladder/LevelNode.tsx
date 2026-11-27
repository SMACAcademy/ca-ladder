import Link from 'next/link';
import type { ReactNode } from 'react';
import type { LevelKind } from '@/content/types';
import type { LevelProgress, Progress } from '@/learning/progress';
import { StarIcon } from '@/ui/components/StarIcon';
import type { OutlineTopic } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { levelStars, starsText } from './levelStars';

type Level = OutlineTopic['levels'][number];

export const KIND_LABEL: Record<LevelKind, string> = {
  lesson: 'Lesson',
  cards: 'Cards',
  recognition: 'Recognition',
  practice: 'Practice',
  guided: 'Guided practice',
  medium: 'Medium',
  complex: 'Complex',
  mixed: 'Mixed review',
  challenge: 'Challenge',
  lookback: 'Look-back',
  long: 'Exam-length',
};

export type LevelState = 'locked' | 'unlocked' | 'passed';

export function levelState(unlocked: boolean, done: LevelProgress | undefined): LevelState {
  if (done?.passed) return 'passed';
  return unlocked ? 'unlocked' : 'locked';
}

const ICON = {
  'aria-hidden': true,
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'shrink-0',
} as const;

const STATE_ICON: Record<LevelState, ReactNode> = {
  locked: (
    <svg {...ICON}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  ),
  unlocked: (
    <svg {...ICON}>
      <circle cx="12" cy="12" r="9" />
      <path d="M10 8.5l5 3.5-5 3.5z" />
    </svg>
  ),
  passed: (
    <svg {...ICON}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l3 3 5-6" />
    </svg>
  ),
};

interface LevelNodeProps {
  level: Level;
  unlocked: boolean;
  progress: Progress;
  /** An unfinished run of this level exists. */
  resume: boolean;
}

/** One rung of the ladder. Only unlocked levels are links; state is always written out, never colour alone. */
export function LevelNode({ level, unlocked, progress, resume }: LevelNodeProps) {
  const state = levelState(unlocked, progress.levels[level.id]);
  const stars = levelStars(level, progress);
  const body = (
    <>
      {/* A passed level's mark is in the correct hue; the word "Passed" says it too. */}
      <span className={`shrink-0 ${state === 'passed' ? 'text-correct' : state === 'unlocked' ? 'text-accent' : ''}`}>{STATE_ICON[state]}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="break-words font-semibold leading-snug">{level.title}</span>
        <span className="text-sm text-muted">{KIND_LABEL[level.kind]}</span>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium">
          {state === 'locked' ? (
            <span>
              Locked<span className="sr-only">: pass the previous level first</span>
            </span>
          ) : state === 'passed' ? (
            <>
              <span>Passed</span>
              <span className="inline-flex items-center gap-1">
                <StarIcon />
                {starsText(stars)}
              </span>
            </>
          ) : (
            <span>Unlocked</span>
          )}
          {resume ? (
            <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-fg">Resume</span>
          ) : null}
        </span>
      </span>
    </>
  );

  const base = 'flex min-h-14 items-center gap-3 rounded-card border px-4 py-3';
  if (state === 'locked') {
    return <li className={`${base} border-divider bg-surface-2 text-muted`}>{body}</li>;
  }
  return (
    <li>
      {/* An open level not yet passed is the one to play: it carries the accent wash. */}
      <Link href={routes.play(level.id)} className={`${base} fl-card ${state === 'passed' ? '' : 'fl-card-accent'} text-fg`}>
        {body}
      </Link>
    </li>
  );
}
