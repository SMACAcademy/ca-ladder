'use client';

import type { ExamSitting } from '@/content/exams';
import { ChoiceGroup, type Choice } from '@/ui/components/ChoiceGroup';
import type { SaveResult } from '@/ui/components/useOptimisticValue';

type SittingValue = ExamSitting | 'not-set';

const SITTING_OPTIONS: readonly Choice<SittingValue>[] = [
  { value: 'jan-2027', label: 'January 2027 (3–9 January)' },
  { value: 'may-2027', label: 'May 2027 (dates to be announced)' },
  { value: 'not-set', label: 'Not set' },
];

/** The sitting the learner is aiming for; "Not set" hands back `undefined`, which clears it. */
export function ExamSittingChoice({
  value,
  onChange,
}: {
  value: ExamSitting | undefined;
  onChange: (sitting: ExamSitting | undefined) => SaveResult;
}) {
  return (
    <ChoiceGroup
      legend="Exam sitting"
      options={SITTING_OPTIONS}
      value={value ?? 'not-set'}
      onChange={(v) => onChange(v === 'not-set' ? undefined : v)}
    />
  );
}
