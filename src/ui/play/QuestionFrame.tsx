import type { ReactNode, Ref } from 'react';
import type { Question } from '@/content/types';
import { marksText } from '@/ui/question/marks';
import { RichTextView } from '@/ui/question/RichTextView';

/**
 * A question's heading, prompt and conventions. While a set is answered its shared prompt sits in a
 * sticky panel, so it stays in view above every part (it can be folded away to make room).
 */
export function QuestionFrame({
  question,
  heading,
  headingRef,
  headingId,
  stickyPrompt = false,
  children,
}: {
  question: Question;
  heading: string;
  headingRef?: Ref<HTMLHeadingElement>;
  headingId?: string;
  /** While a set is answered, keep its shared prompt in view. */
  stickyPrompt?: boolean;
  /** The answer area (or feedback), inside the same box so a set's sticky prompt stays above it. */
  children?: ReactNode;
}) {
  const body = (
    <>
      <RichTextView value={question.prompt} />
      {question.conventions.length > 0 ? (
        <div className="text-sm text-muted">
          <p className="font-semibold">Take it that:</p>
          <ul className="list-disc pl-5">
            {question.conventions.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 ref={headingRef} id={headingId} tabIndex={-1} className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold focus:outline-none">
        {heading}
        <span className="text-sm font-normal text-muted">{marksText(question.kind === 'long' ? question.steps.reduce((s, x) => s + x.marks, 0) : question.marks)}</span>
      </h2>
      {question.kind === 'set' && stickyPrompt ? (
        <details open className="sticky top-0 z-10 rounded-2xl border border-divider bg-surface shadow-sm">
          <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">The question (stays in view)</summary>
          <div className="flex max-h-[30vh] flex-col gap-3 overflow-y-auto px-4 pb-4">{body}</div>
        </details>
      ) : (
        body
      )}
      {children}
    </div>
  );
}
