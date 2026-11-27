import type { ReactNode, Ref } from 'react';
import type { MarkResult, Question, Response } from '@/content/types';
import { reportMistakeUrl } from '@/ui/about';
import { Icon } from '@/ui/components/Icon';
import { marksText } from '@/ui/question/marks';
import { LinesText } from '@/ui/question/RichTextView';
import type { MissTag } from '@/storage';
import { AnswerReview } from './AnswerReview';
import { MissTagChips } from './MissTagChips';

export function verdict(response: Response, result: MarkResult): { title: string; ok: boolean } {
  if (response.kind === 'timeout') return { title: 'Time is up', ok: false };
  if (response.kind === 'skip') return { title: 'Skipped', ok: false };
  if (result.correct) return { title: 'Correct', ok: true };
  if (result.score > 0) return { title: 'Partly right', ok: false };
  return { title: 'Not quite', ok: false };
}

/** "Correct, 1 of 1 mark": what a screen reader is told when an answer is marked. */
export function spokenVerdict(response: Response, result: MarkResult, marks?: string): string {
  return `${verdict(response, result).title}, ${marks ?? `${Math.round(result.score * 100) / 100} of ${marksText(result.maxScore)}`}`;
}

/**
 * Feedback on one answer: the verdict and marks, the named mistake when the answer matches a known
 * one, the right answer, the working (open after a wrong answer) and the explanation. `actions`
 * holds the buttons (Try a similar question, Next). `marksLine` replaces the usual "1 of 2 marks" line
 * (negative marking says "+1", "−¼" or "0").
 */
export function Feedback({
  question,
  response,
  result,
  headingRef,
  headingLevel = 2,
  marksLine,
  actions,
  missTag,
}: {
  question: Question;
  response: Response;
  result: MarkResult;
  headingRef?: Ref<HTMLHeadingElement>;
  headingLevel?: 2 | 3;
  marksLine?: ReactNode;
  actions?: ReactNode;
  /** Offers the optional "What went wrong?" chips after a miss: the tag chosen so far and what to do when one is tapped. */
  missTag?: { value: MissTag | undefined; onChoose: (tag: MissTag) => void };
}) {
  const { title, ok } = verdict(response, result);
  const partly = !ok && result.score > 0;
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  // The verdict's hue (right, partly right, or not) frames the feedback; its words and icon say the same.
  const hue = ok ? 'fl-hue-correct' : partly ? 'fl-hue-review' : 'fl-hue-wrong';
  return (
    <section
      aria-label={`Feedback: ${title}`}
      className={`fl-verdict ${hue} flex min-w-0 flex-col gap-4 rounded-card border-2 p-4`}
    >
      <div className="flex flex-col gap-1">
        <Heading ref={headingRef} tabIndex={-1} className="flex items-center gap-2 text-xl font-bold focus:outline-none">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--hue)] bg-surface text-[var(--hue)]">
            <Icon name={ok ? 'check' : partly ? 'half' : 'cross'} size={18} strokeWidth={3} />
          </span>
          {title}
        </Heading>
        <p className="font-medium">
          {marksLine ?? `${Math.round(result.score * 100) / 100} of ${marksText(result.maxScore)}`}
        </p>
      </div>

      {result.feedback ? (
        <div className="rounded-xl border-l-4 border-wrong bg-surface px-3 py-2">
          <p className="font-semibold">What went wrong: {result.feedback.mistake}</p>
          <p className="mt-1">{result.feedback.why}</p>
        </div>
      ) : null}

      <AnswerReview question={question} response={response} result={result} partHeading={headingLevel === 2 ? 3 : 4} />

      {question.working.length > 0 ? (
        <details open={!result.correct} className="rounded-xl border border-divider bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold">Working</summary>
          <ol className="flex flex-col gap-2 px-3 pb-3">
            {question.working.map((step, i) => (
              <li key={i}>
                <p className="font-semibold">{step.title}</p>
                <LinesText text={step.text} className="tabular-nums" />
              </li>
            ))}
          </ol>
        </details>
      ) : null}

      <div>
        <p className="font-semibold">Why</p>
        <LinesText text={question.explanation} />
        <p className="mt-2 text-sm text-muted">
          Think this is wrong?{' '}
          <a href={reportMistakeUrl(question)} target="_blank" rel="noopener noreferrer" className="font-medium text-accent underline underline-offset-4">
            Report a mistake
          </a>
        </p>
      </div>

      {missTag && !result.correct ? <MissTagChips value={missTag.value} onChoose={missTag.onChoose} /> : null}

      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </section>
  );
}
