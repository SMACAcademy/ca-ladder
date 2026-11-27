'use client';

import type { Question } from '@/content/types';
import type { Draft, DraftOf } from './draft';
import { SetInput } from './SetInput';
import { SingleInput } from './SingleInput';

/** The input for a question of any kind. */
export function QuestionInput({
  question,
  draft,
  onChange,
  showErrors,
}: {
  question: Question;
  draft: Draft;
  onChange: (d: Draft) => void;
  showErrors: boolean;
}) {
  if (question.kind === 'set') {
    return draft.kind === 'set' ? <SetInput question={question} draft={draft as DraftOf<'set'>} onChange={onChange} showErrors={showErrors} /> : null;
  }
  return <SingleInput question={question} draft={draft} onChange={onChange} showErrors={showErrors} />;
}
