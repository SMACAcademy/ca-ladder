'use client';

import type { TfQuestion } from '@/content/types';
import { isTestMode } from '@/test/testMode';
import { ChoiceButtons } from './ChoiceButtons';
import type { DraftOf } from './draft';

export const TF_KEYS: string[][] = [
  ['t', '1'],
  ['f', '2'],
];

/** True or false; the reason is shown with the feedback. */
export function TfInput({
  question,
  draft,
  onChange,
  label = 'True or false',
}: {
  question: TfQuestion;
  draft: DraftOf<'tf'>;
  onChange: (d: DraftOf<'tf'>) => void;
  label?: string;
}) {
  const test = isTestMode();
  return (
    <ChoiceButtons<boolean>
      label={label}
      layout="row"
      keys={TF_KEYS}
      value={draft.value}
      onChange={(value) => onChange({ kind: 'tf', value })}
      options={[
        { value: true, badge: 'T', label: 'True', correct: test && question.answer },
        { value: false, badge: 'F', label: 'False', correct: test && !question.answer },
      ]}
    />
  );
}
