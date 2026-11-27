'use client';

import { useId, useState } from 'react';
import type { NumericQuestion, NumericUnit } from '@/content/types';
import { isTestMode } from '@/test/testMode';
import { numericPreview, toResponse, type DraftOf } from './draft';

const AFFIX: Partial<Record<NumericUnit, { prefix?: string; suffix?: string }>> = {
  rupees: { prefix: '₹' },
  percent: { suffix: '%' },
  years: { suffix: 'years' },
  months: { suffix: 'months' },
};

export function NumericInput({
  question,
  draft,
  onChange,
  showErrors,
  label = 'Your answer',
}: {
  question: NumericQuestion;
  draft: DraftOf<'numeric'>;
  onChange: (d: DraftOf<'numeric'>) => void;
  /** Show the "cannot read this" message even before the field loses focus (after a submit try). */
  showErrors: boolean;
  label?: string;
}) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const affix = AFFIX[question.unit] ?? {};
  const ratio = question.unit === 'ratio';
  const check = toResponse(question, draft);
  const preview = numericPreview(question, draft.text);
  const error = check.status === 'invalid' && (touched || showErrors) ? check.message : null;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div
        className={`flex min-h-12 items-center gap-2 rounded-xl border-2 bg-surface px-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus ${
          error ? 'border-danger' : 'border-control'
        }`}
      >
        {affix.prefix ? (
          <span aria-hidden="true" className="font-semibold text-muted">
            {affix.prefix}
          </span>
        ) : null}
        <input
          id={id}
          type="text"
          inputMode={ratio ? 'text' : 'decimal'}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          placeholder={ratio ? 'e.g. 3:2' : undefined}
          value={draft.text}
          onChange={(e) => onChange({ kind: 'numeric', text: e.target.value })}
          onBlur={() => setTouched(true)}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-unit ${id}-msg`}
          data-correct={isTestMode() ? String(question.answer) : undefined}
          className="fl-bare min-h-11 min-w-0 flex-1 bg-transparent text-lg"
        />
        {affix.suffix ? (
          <span aria-hidden="true" className="font-semibold text-muted">
            {affix.suffix}
          </span>
        ) : null}
      </div>
      <span id={`${id}-unit`} className="sr-only">
        {affix.prefix === '₹' ? 'In rupees.' : affix.suffix ? `In ${affix.suffix === '%' ? 'per cent' : affix.suffix}.` : ''}
      </span>
      <p id={`${id}-msg`} className={`min-h-6 text-sm ${error ? 'font-medium text-danger' : 'text-muted'}`}>
        {error ? (
          <>
            <span aria-hidden="true">✗ </span>
            {error}
          </>
        ) : preview ? (
          `You entered ${preview}`
        ) : (
          ''
        )}
      </p>
    </div>
  );
}
