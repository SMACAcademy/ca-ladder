'use client';

import { useEffect, useId, useState } from 'react';
import type { Question, Response } from '@/content/types';
import { Button } from '@/ui/components/Button';
import { emptyDraft, toResponse, unansweredParts, type Draft } from '@/ui/question/draft';
import { MCQ_KEYS } from '@/ui/question/McqInput';
import { QuestionInput } from '@/ui/question/QuestionInput';
import { TF_KEYS } from '@/ui/question/TfInput';
import { HintPanel } from './HintPanel';

function typingIn(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) || target.closest('[role="radiogroup"]') !== null;
}

/**
 * The answer area of the question being answered: hints, the input, and Submit (plus Skip in
 * challenge MCQs and negative-marking marathons). Holds the learner's draft until it is submitted;
 * mount it with `key` set to the question id so each question starts blank.
 */
export function AnswerArea({
  question,
  hintsOpen = 0,
  guided = false,
  onHint,
  allowSkip = false,
  skipLabel = 'Skip (scores 0)',
  submitLabel = 'Submit',
  keyShortcuts = true,
  onSubmit,
}: {
  question: Question;
  hintsOpen?: number;
  guided?: boolean;
  /** Omit to show no hints (practice questions). */
  onHint?: () => void;
  allowSkip?: boolean;
  skipLabel?: string;
  submitLabel?: string;
  /** Answer a single MCQ or true/false with its keys from anywhere on the page (off where several questions share a page). */
  keyShortcuts?: boolean;
  onSubmit: (response: Response) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(question));
  const [showErrors, setShowErrors] = useState(false);
  const check = toResponse(question, draft);
  const missing = unansweredParts(question, draft);

  // A single MCQ or true/false can be answered from anywhere on the page with its keys.
  useEffect(() => {
    if (!keyShortcuts || (question.kind !== 'mcq' && question.kind !== 'tf')) return;
    const keys = question.kind === 'mcq' ? MCQ_KEYS : TF_KEYS;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || typingIn(e.target)) return;
      const i = keys.findIndex((group) => group.includes(e.key.toLowerCase()));
      if (i < 0) return;
      e.preventDefault();
      if (question.kind === 'mcq') {
        const option = question.options[i];
        if (option) setDraft({ kind: 'mcq', option: option.id });
      } else {
        setDraft({ kind: 'tf', value: i === 0 });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [question, keyShortcuts]);

  function submit() {
    if (check.status === 'ready') onSubmit(check.response);
    else {
      setShowErrors(true);
      document.getElementById(`${id}-msg`)?.focus();
    }
  }

  const message =
    check.status === 'invalid' && showErrors
      ? check.message
      : check.status === 'incomplete' && showErrors
        ? 'Answer the question first.'
        : missing.length > 0 && check.status === 'ready'
          ? `Part${missing.length > 1 ? 's' : ''} ${missing.map((p) => `(${p})`).join(', ')} not answered yet; ${missing.length > 1 ? 'they score' : 'it scores'} 0 if you submit now.`
          : '';

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {onHint ? <HintPanel hints={question.hints} open={hintsOpen} guided={guided} onHint={onHint} /> : null}
      <QuestionInput question={question} draft={draft} onChange={setDraft} showErrors={showErrors} />
      <p
        id={`${id}-msg`}
        tabIndex={-1}
        role={check.status === 'invalid' && showErrors ? 'alert' : undefined}
        className={`text-sm focus:outline-none ${check.status === 'ready' ? 'text-muted' : 'font-medium text-danger'} ${message ? '' : 'sr-only'}`}
      >
        {message}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={submit} aria-disabled={check.status !== 'ready' || undefined} className="min-w-32">
          {submitLabel}
        </Button>
        {allowSkip ? (
          <Button variant="secondary" onClick={() => onSubmit({ kind: 'skip' })}>
            {skipLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
