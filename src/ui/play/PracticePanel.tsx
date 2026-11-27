'use client';

import { useEffect, useRef } from 'react';
import type { Response } from '@/content/types';
import type { PracticeState } from '@/play/session';
import { Button } from '@/ui/components/Button';
import { RichTextView } from '@/ui/question/RichTextView';
import { AnswerArea } from './AnswerArea';
import { Feedback } from './Feedback';

/** A similar question with new numbers: marked with feedback, but never scored or saved. */
export function PracticePanel({
  practice,
  onAnswer,
  onAnother,
  onNext,
  isLast,
}: {
  practice: PracticeState;
  onAnswer: (response: Response) => void;
  onAnother: () => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);
  const { question, response, result } = practice;
  const answered = response !== undefined && result !== undefined;

  useEffect(() => {
    (answered ? feedbackHeading : heading).current?.focus();
  }, [answered, question.id]);

  return (
    <section aria-labelledby={`practice-${question.id}`} className="flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-dashed border-control p-4">
      <h2 id={`practice-${question.id}`} ref={heading} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
        Similar question <span className="text-sm font-normal text-muted">(practice, not scored)</span>
      </h2>
      <RichTextView value={question.prompt} />
      {question.conventions.length > 0 ? (
        <ul className="list-disc pl-5 text-sm text-muted">
          {question.conventions.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      ) : null}
      {answered ? (
        <Feedback
          question={question}
          response={response}
          result={result}
          headingRef={feedbackHeading}
          headingLevel={3}
          actions={
            <>
              <Button onClick={onNext}>{isLast ? 'See your result' : 'Next question'}</Button>
              <Button variant="secondary" onClick={onAnother}>
                Try another
              </Button>
            </>
          }
        />
      ) : (
        <AnswerArea key={question.id} question={question} submitLabel="Check" onSubmit={onAnswer} />
      )}
    </section>
  );
}
