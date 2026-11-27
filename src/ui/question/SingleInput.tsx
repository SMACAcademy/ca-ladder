'use client';

import type { Question, SetQuestion } from '@/content/types';
import type { Draft, DraftOf } from './draft';
import { EntryInput } from './EntryInput';
import { FormatInput } from './FormatInput';
import { LongInput } from './LongInput';
import { McqInput } from './McqInput';
import { NumericInput } from './NumericInput';
import { TfInput } from './TfInput';

export type SingleQuestion = Exclude<Question, SetQuestion>;

export interface SingleInputProps {
  question: SingleQuestion;
  draft: Draft;
  onChange: (d: Draft) => void;
  showErrors: boolean;
  /** Prefix for the input's accessible name, e.g. "Part (a): ". */
  labelPrefix?: string;
}

/** The input for one question of any kind except a set. */
export function SingleInput({ question: q, draft, onChange, showErrors, labelPrefix = '' }: SingleInputProps) {
  if (q.kind !== draft.kind) return null;
  switch (q.kind) {
    case 'mcq':
      return <McqInput question={q} draft={draft as DraftOf<'mcq'>} onChange={onChange} label={`${labelPrefix}Choose one answer`} />;
    case 'tf':
      return <TfInput question={q} draft={draft as DraftOf<'tf'>} onChange={onChange} label={`${labelPrefix}True or false`} />;
    case 'numeric':
      return (
        <NumericInput question={q} draft={draft as DraftOf<'numeric'>} onChange={onChange} showErrors={showErrors} label={`${labelPrefix}Your answer`} />
      );
    case 'entry':
      return <EntryInput question={q} draft={draft as DraftOf<'entry'>} onChange={onChange} showErrors={showErrors} />;
    case 'format':
      return <FormatInput question={q} draft={draft as DraftOf<'format'>} onChange={onChange} showErrors={showErrors} />;
    case 'long':
      return <LongInput question={q} draft={draft as DraftOf<'long'>} onChange={onChange} />;
  }
}
