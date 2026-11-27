import type { Ref } from 'react';
import type { Learner, Store } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { netText } from '@/ui/play/negativeMarks';
import type { SaveStatus } from '@/ui/play/useSessionSaver';
import { runText } from './BestRunText';
import { useBestRun } from './useBestRun';

/**
 * The end of a marathon: what was answered and got right, the net score in negative mode, xp, the best
 * run for the choice ("New best run" when this one beats it), then play again or go back.
 */
export function MarathonResult({
  answered,
  correct,
  net,
  negative,
  exhausted,
  xpEarned,
  saveStatus,
  onRetrySave,
  onAgain,
  practiceHref,
  headingRef,
  store,
  learner,
  levelId,
  sessionId,
}: {
  answered: number;
  correct: number;
  net: number;
  negative: boolean;
  /** The run ended because the choice had no more questions to serve. */
  exhausted: boolean;
  xpEarned: number;
  saveStatus: SaveStatus;
  onRetrySave: () => void;
  onAgain: () => void;
  practiceHref: string;
  headingRef?: Ref<HTMLHeadingElement>;
  store: Store;
  learner: Pick<Learner, 'id' | 'courseId'>;
  levelId: string;
  sessionId: string;
}) {
  // The best run is read once the answers are stored, so this run is part of it.
  const best = useBestRun(store, learner, levelId, negative, sessionId, saveStatus === 'saved');
  return (
    <section aria-labelledby="marathon-result-title" className="flex flex-col gap-4">
      <div className="fl-hero flex flex-col items-center gap-2 px-4 py-6 text-center">
        <h2 id="marathon-result-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold focus:outline-none">
          Marathon complete
        </h2>
        {exhausted ? <p className="text-muted">You have been through every question this choice has.</p> : null}
        <p className="font-semibold">{answered} answered</p>
        <p className="font-semibold">
          {correct} of {answered} right
        </p>
        {negative ? <p className="text-lg font-semibold">Net {netText(net)}</p> : null}
        <p className="font-semibold">+{xpEarned} XP this time</p>
        {best.status === 'ready' && best.newBest ? <p className="font-bold text-accent">New best run</p> : null}
        {best.status === 'ready' && best.best ? <p>Best run: {runText(best.best, negative)}</p> : null}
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
