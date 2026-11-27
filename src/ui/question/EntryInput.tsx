'use client';

import { useId, useState } from 'react';
import type { EntryQuestion } from '@/content/types';
import { Button } from '@/ui/components/Button';
import { emptyEntryLine, entryLineIssue, entryTotals, groupIndian, type DraftOf, type EntryDraftLine } from './draft';

const FIELD =
  'min-h-11 w-full min-w-0 rounded-xl border-2 border-control bg-surface px-3 text-base aria-invalid:border-danger';

function SideToggle({ value, onChange, label }: { value: 'dr' | 'cr'; onChange: (v: 'dr' | 'cr') => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 overflow-hidden rounded-xl border-2 border-control">
      {(['dr', 'cr'] as const).map((side) => (
        <button
          key={side}
          type="button"
          aria-pressed={value === side}
          onClick={() => onChange(side)}
          className={`min-h-11 min-w-12 px-3 font-semibold ${value === side ? 'bg-accent text-accent-fg' : 'bg-surface text-fg'}`}
        >
          {side === 'dr' ? 'Dr' : 'Cr'}
          <span className="sr-only">{side === 'dr' ? ' (debit)' : ' (credit)'}</span>
        </button>
      ))}
    </div>
  );
}

/** Journal entry: lines of account, debit or credit, and amount, with running totals. */
export function EntryInput({
  question,
  draft,
  onChange,
  showErrors,
}: {
  question: EntryQuestion;
  draft: DraftOf<'entry'>;
  onChange: (d: DraftOf<'entry'>) => void;
  showErrors: boolean;
}) {
  const id = useId();
  const [touched, setTouched] = useState<Set<number>>(() => new Set());
  const totals = entryTotals(draft.lines);
  const balanced = totals.dr > 0 && Math.abs(totals.dr - totals.cr) < 1e-9;

  const update = (key: number, patch: Partial<EntryDraftLine>) =>
    onChange({ ...draft, lines: draft.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) });

  function addLine() {
    const side = totals.dr > totals.cr ? 'cr' : 'dr';
    const key = draft.nextKey;
    onChange({ ...draft, lines: [...draft.lines, emptyEntryLine(key, side)], nextKey: key + 1 });
    // Focus the new line's account once it is drawn.
    requestAnimationFrame(() => document.getElementById(`${id}-acc-${key}`)?.focus());
  }

  function removeLine(index: number) {
    const lines = draft.lines.filter((_, i) => i !== index);
    onChange({ ...draft, lines });
    requestAnimationFrame(() => {
      const target = lines[Math.min(index, lines.length - 1)];
      (target ? document.getElementById(`${id}-acc-${target.key}`) : document.getElementById(`${id}-add`))?.focus();
    });
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-1 font-semibold">Journal entry</legend>
      <ol className="flex flex-col gap-3">
        {draft.lines.map((line, i) => {
          const issue = showErrors || touched.has(line.key) ? entryLineIssue(line) : null;
          const n = i + 1;
          return (
            <li key={line.key} className="flex flex-col gap-2 rounded-xl border border-divider bg-surface-2 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-muted">Line {n}</span>
                <Button
                  variant="ghost"
                  onClick={() => removeLine(i)}
                  disabled={draft.lines.length <= 1}
                  aria-label={`Remove line ${n}`}
                  className="px-2 text-sm"
                >
                  Remove
                </Button>
              </div>
              <label htmlFor={`${id}-acc-${line.key}`} className="sr-only">
                Account, line {n}
              </label>
              <select
                id={`${id}-acc-${line.key}`}
                value={line.account}
                onChange={(e) => update(line.key, { account: e.target.value })}
                aria-invalid={issue === 'Choose an account.' ? true : undefined}
                className={FIELD}
              >
                <option value="">Choose an account</option>
                {question.accounts.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <SideToggle value={line.side} onChange={(side) => update(line.key, { side })} label={`Debit or credit, line ${n}`} />
                <label htmlFor={`${id}-amt-${line.key}`} className="sr-only">
                  Amount in rupees, line {n}
                </label>
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <span aria-hidden="true" className="font-semibold text-muted">
                    ₹
                  </span>
                  <input
                    id={`${id}-amt-${line.key}`}
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    value={line.amount}
                    onChange={(e) => update(line.key, { amount: e.target.value })}
                    onBlur={() => setTouched((t) => new Set(t).add(line.key))}
                    aria-invalid={issue && issue !== 'Choose an account.' ? true : undefined}
                    aria-describedby={issue ? `${id}-err-${line.key}` : undefined}
                    className={FIELD}
                  />
                </div>
              </div>
              {issue ? (
                <p id={`${id}-err-${line.key}`} className="text-sm font-medium text-danger">
                  <span aria-hidden="true">✗ </span>
                  {issue}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      <Button id={`${id}-add`} variant="secondary" onClick={addLine} className="self-start">
        Add line
      </Button>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-divider px-3 py-2 text-sm">
        <span>
          Dr total <strong>₹ {groupIndian(totals.dr)}</strong>
        </span>
        <span>
          Cr total <strong>₹ {groupIndian(totals.cr)}</strong>
        </span>
        <span role="status" className="font-semibold">{balanced ? '✓ Balanced' : totals.dr + totals.cr > 0 ? 'Not balanced yet' : ''}</span>
      </div>
    </fieldset>
  );
}
