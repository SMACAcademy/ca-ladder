import type { CSSProperties, Ref } from 'react';
import { roundTo } from '@/engine/math/money';
import { Button, ButtonLink } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { StarIcon } from '@/ui/components/StarIcon';
import { marksText } from '@/ui/question/marks';
import { routes } from '@/ui/routes';
import type { SaveStatus } from './useSessionSaver';

export interface LevelSummary {
  score: number;
  max: number;
  passed: boolean;
  stars: 0 | 1 | 2 | 3;
  netNegative?: number;
}

const BURST = [
  [-70, -40],
  [70, -45],
  [-45, -75],
  [50, -80],
  [-90, 5],
  [90, 0],
  [0, -95],
  [-20, 50],
  [25, 55],
];

/** The celebration's sparks, in the skin's accent and challenge hues by turns. */
const SPARKS = ['var(--accent)', 'var(--challenge)', 'var(--accent-strong)'];

function Celebration() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {BURST.map(([dx, dy], i) => (
        <span
          key={i}
          className="fl-burst absolute size-2.5 rounded-full"
          style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, background: SPARKS[i % SPARKS.length], animationDelay: `${120 + i * 25}ms` } as CSSProperties}
        />
      ))}
    </div>
  );
}

/**
 * The end of a level: score, stars, xp earned in this run, the negative-marking figure for MCQ-only
 * levels, and where to go next.
 */
export function LevelResult({
  summary,
  passMark,
  questionCount,
  xpEarned,
  topicId,
  nextLevelId,
  celebrate,
  saveStatus,
  onRetrySave,
  onRetryLevel,
  headingRef,
}: {
  summary: LevelSummary;
  passMark: number;
  questionCount: number;
  xpEarned: number;
  topicId: string;
  /** The next level when it is open to play now. */
  nextLevelId: string | null;
  celebrate: boolean;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  onRetryLevel: () => void;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const percent = summary.max > 0 ? Math.round((summary.score / summary.max) * 100) : 0;
  const saved = saveStatus === 'saved';
  return (
    <section aria-labelledby="level-result-title" className="flex flex-col gap-4">
      {/* A passed level is shown on the accent and challenge washes; a miss on a plain card. */}
      <div className={`${summary.passed ? 'fl-hero' : 'fl-card'} relative flex flex-col items-center gap-2 px-4 py-6 text-center`}>
        {celebrate && summary.passed ? <Celebration /> : null}
        <h2 id="level-result-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
          {summary.passed ? 'Level passed' : 'Not passed yet'}
        </h2>
        <div className="flex items-center gap-1 text-accent" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={celebrate && n <= summary.stars ? 'fl-pop' : ''} style={{ animationDelay: `${n * 150}ms` }}>
              <StarIcon filled={n <= summary.stars} size={36} />
            </span>
          ))}
        </div>
        <p className="font-semibold">
          {summary.stars} of 3 stars
        </p>
        <p className="text-lg">
          {roundTo(summary.score, 2)} of {marksText(summary.max)} ({percent}%)
        </p>
        {!summary.passed ? (
          <p className="text-muted">You need {Math.round(passMark * 100)}% to pass. Every answer is saved, so have another go.</p>
        ) : null}
        <p className="fl-stat-pill fl-hue-challenge">
          <Icon name="bolt" size={18} />
          <span>+{xpEarned} XP this time</span>
        </p>
      </div>

      {summary.netNegative !== undefined ? (
        <div className="fl-card px-4 py-3">
          <p className="font-semibold">With exam negative marking: {roundTo(summary.netNegative, 2)} out of {questionCount}</p>
          <p className="text-sm text-muted">
            In the exam each wrong answer costs ¼ mark and a skipped question scores 0, so skip when you are guessing blind.
          </p>
        </div>
      ) : null}

      {saveStatus === 'error' ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-danger px-4 py-3">
          <p className="min-w-0 flex-1">Your result is not saved yet.</p>
          <Button variant="secondary" onClick={onRetrySave}>
            Retry saving
          </Button>
        </div>
      ) : saveStatus === 'saving' ? (
        <p role="status" className="text-muted">
          Saving your result…
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        {nextLevelId && saved ? (
          <ButtonLink href={routes.play(nextLevelId)} block>
            Next level
          </ButtonLink>
        ) : null}
        <Button variant={nextLevelId ? 'secondary' : 'primary'} block onClick={onRetryLevel} disabled={!saved}>
          Retry this level
        </Button>
        <ButtonLink href={routes.topic(topicId)} variant="ghost" block>
          Back to topic
        </ButtonLink>
      </div>
    </section>
  );
}
