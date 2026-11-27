import type { Ref } from 'react';
import { roundTo } from '@/engine/math/money';
import { Button, ButtonLink } from '@/ui/components/Button';
import { marksText } from '@/ui/question/marks';
import type { SaveStatus } from './useSessionSaver';

/** The end of a practice set: score and xp earned (practice has no pass mark and no stars), then play again or go back. */
export function PracticeResult({
  summary,
  correct,
  questionCount,
  xpEarned,
  saveStatus,
  onRetrySave,
  onAgain,
  practiceHref,
  headingRef,
}: {
  summary: { score: number; max: number };
  /** Questions answered fully right. */
  correct: number;
  questionCount: number;
  xpEarned: number;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  onAgain: () => void;
  /** Where "Back to practice" goes. */
  practiceHref: string;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  const percent = summary.max > 0 ? Math.round((summary.score / summary.max) * 100) : 0;
  return (
    <section aria-labelledby="practice-result-title" className="flex flex-col gap-4">
      <div className="fl-hero flex flex-col items-center gap-2 px-4 py-6 text-center">
        <h2 id="practice-result-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
          Practice complete
        </h2>
        <p className="font-semibold">
          {correct} of {questionCount} right
        </p>
        <p className="text-lg">
          {roundTo(summary.score, 2)} of {marksText(summary.max)} ({percent}%)
        </p>
        <p className="font-semibold">+{xpEarned} XP this time</p>
        <p className="text-muted">Every answer counts towards your concept mastery.</p>
      </div>

      {saveStatus === 'error' ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-danger px-4 py-3">
          <p className="min-w-0 flex-1">Your answers are not all saved yet.</p>
          <Button variant="secondary" onClick={onRetrySave}>
            Retry saving
          </Button>
        </div>
      ) : saveStatus === 'saving' ? (
        <p role="status" className="text-muted">
          Saving your answers…
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button block onClick={onAgain} disabled={saveStatus !== 'saved'}>
          Practise again
        </Button>
        <ButtonLink href={practiceHref} variant="ghost" block>
          Back to practice
        </ButtonLink>
      </div>
    </section>
  );
}
