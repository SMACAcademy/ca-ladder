'use client';

import type { McqQuestion, OptionId } from '@/content/types';
import { isTestMode } from '@/test/testMode';
import { ChoiceButtons } from './ChoiceButtons';
import type { DraftOf } from './draft';
import { InlineText } from './RichTextView';

export const MCQ_KEYS: string[][] = [
  ['1', 'a'],
  ['2', 'b'],
  ['3', 'c'],
  ['4', 'd'],
];

export function McqInput({
  question,
  draft,
  onChange,
  label = 'Choose one answer',
  arrows,
  markCorrect = true,
}: {
  question: McqQuestion;
  draft: DraftOf<'mcq'>;
  onChange: (d: DraftOf<'mcq'>) => void;
  label?: string;
  /** See ChoiceButtons: a mock paper moves focus only, and keeps left and right for moving between questions. */
  arrows?: 'all' | 'focus';
  /** Test mode only: mark the right option for end-to-end tests. A mock paper never does, so it shows nothing of the answer. */
  markCorrect?: boolean;
}) {
  const test = isTestMode() && markCorrect;
  return (
    <ChoiceButtons<OptionId>
      label={label}
      keys={MCQ_KEYS}
      {...(arrows ? { arrows } : {})}
      value={draft.option}
      onChange={(option) => onChange({ kind: 'mcq', option })}
      options={question.options.map((o) => ({
        value: o.id,
        badge: o.id.toUpperCase(),
        label: <InlineText text={o.text} />,
        correct: test && o.id === question.answer,
      }))}
    />
  );
}
