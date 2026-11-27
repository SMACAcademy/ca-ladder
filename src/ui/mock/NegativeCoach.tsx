import { roundTo } from '@/engine/math/money';
import { CONFIG } from '@/learning/config';
import type { CoachAdvice } from '@/learning/negativeCoach';
import { netText } from '@/ui/play/negativeMarks';

/** What the coach says for each advice: drawn from the break-even rule, not from opinion. */
export const COACH_TEXT: Record<CoachAdvice['advice'], string> = {
  'keep-guessing': 'Your not-sure answers are right often enough to gain marks: keep answering them.',
  'skip-more': 'Your not-sure answers are costing marks: skip a question unless you can rule out at least two options.',
  'not-enough-data': 'Mark the questions you are unsure of. After a few papers this card will tell you whether to answer or skip them.',
};

/**
 * The negative-marking coach: whether answering not-sure questions (those marked for review) gains
 * marks, from the last few papers pooled, with the figures behind it. `papers` is how many were pooled.
 */
export function NegativeCoach({ advice, papers }: { advice: CoachAdvice | null; papers: number }) {
  return (
    <section id="coach" aria-labelledby="coach-title" className="fl-card fl-card-accent flex scroll-mt-4 flex-col gap-2 p-4">
      <h2 id="coach-title" className="text-lg font-semibold">
        Answer or skip?
      </h2>
      {advice ? (
        <>
          <p className="font-medium">{COACH_TEXT[advice.advice]}</p>
          {advice.markedAnswered > 0 ? (
            <p className="text-sm">
              In your last {papers === 1 ? 'paper' : `${papers} papers`}: {advice.markedAnswered} {advice.markedAnswered === 1 ? 'answer' : 'answers'} marked
              for review, {advice.markedRight} right ({roundTo((advice.markedAccuracy ?? 0) * 100, 0)}%), net {netText(advice.netGainFromMarked)}.
            </p>
          ) : null}
          {advice.advice === 'not-enough-data' ? (
            <p className="text-sm text-muted">
              It needs {CONFIG.mock.coach.minMarked} answered questions marked for review, from up to {CONFIG.mock.coach.papers} papers.
            </p>
          ) : null}
          <p className="text-sm text-muted">
            With four options, +1 for a right answer and −¼ for a wrong one, a not-sure answer gains marks on average only when the chance it is right is
            above {Math.round(advice.breakEven * 100)}%.
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">Working out the advice…</p>
      )}
    </section>
  );
}
