'use client';

import { useEffect, useRef, useState } from 'react';
import type { MarkResult, Question, Response } from '@/content/types';
import { mark } from '@/play/marking';
import { XP } from '@/learning/xp';
import { AnswerArea } from '@/ui/play/AnswerArea';
import { Feedback, spokenVerdict } from '@/ui/play/Feedback';
import { QuestionFrame } from '@/ui/play/QuestionFrame';

type Answered = { response: Response; result: MarkResult };

/**
 * A question inside a lesson, answered in place with the same inputs and marking as a level. It
 * shows the marked answer straight away (named mistake and working included); it never blocks the
 * lesson. `onCorrect` is called once, when the answer is marked right.
 */
export function BlockCheck({
  question,
  heading,
  xpOnCorrect,
  onCorrect,
}: {
  question: Question;
  heading: string;
  /** The answer earns xp (shown beside the feedback). */
  xpOnCorrect: boolean;
  onCorrect: () => void;
}) {
  const [answered, setAnswered] = useState<Answered | null>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (answered) feedbackHeading.current?.focus();
  }, [answered]);

  function submit(response: Response) {
    if (answered) return;
    const result = mark(question, response);
    setAnswered({ response, result });
    if (result.correct) onCorrect();
  }

  return (
    <div className="min-w-0 rounded-2xl border-2 border-divider bg-surface p-4">
    <QuestionFrame question={question} heading={heading} headingRef={questionHeading}>
      {answered ? null : <AnswerArea question={question} keyShortcuts={false} submitLabel="Check answer" onSubmit={submit} />}
      <p className="sr-only" aria-live="polite">
        {answered ? spokenVerdict(answered.response, answered.result) : ''}
      </p>
      {answered ? (
        <>
          <Feedback
            question={question}
            response={answered.response}
            result={answered.result}
            headingLevel={3}
            headingRef={feedbackHeading}
          />
          {answered.result.correct && xpOnCorrect ? <p className="font-semibold text-accent">+{XP.answer} XP</p> : null}
        </>
      ) : null}
    </QuestionFrame>
    </div>
  );
}
