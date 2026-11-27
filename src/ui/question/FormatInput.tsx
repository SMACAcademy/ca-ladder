'use client';

import { useId, useMemo, useState } from 'react';
import { normaliseLabel } from '@/content/labels';
import type { FormatQuestion } from '@/content/types';
import { isTestMode } from '@/test/testMode';
import { Button } from '@/ui/components/Button';
import { formatCellIssue, groupIndian, type DraftOf, type FormatDraftRow } from './draft';

const CELL = 'min-h-11 w-28 rounded-lg border-2 border-control bg-surface px-2 text-right text-base aria-invalid:border-danger';

/** Labels that name a total or subtotal row (with their accepted alternatives). */
function subtotalLabels(q: FormatQuestion): Set<string> {
  const out = new Set<string>();
  for (const row of q.answer) {
    if (!row.subtotal) continue;
    out.add(normaliseLabel(row.label));
    for (const alt of q.alternatives[row.label] ?? []) out.add(normaliseLabel(alt));
  }
  return out;
}

/**
 * An account or statement to complete: per row, the particulars (picked from the question's labels)
 * and one amount per column. Rows printed in the question are filled in and cannot be changed.
 * Wide tables scroll sideways inside their own box.
 */
export function FormatInput({
  question,
  draft,
  onChange,
  showErrors,
}: {
  question: FormatQuestion;
  draft: DraftOf<'format'>;
  onChange: (d: DraftOf<'format'>) => void;
  showErrors: boolean;
}) {
  const id = useId();
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const totals = useMemo(() => subtotalLabels(question), [question]);
  const test = isTestMode();

  const update = (key: number, patch: Partial<FormatDraftRow>) =>
    onChange({ ...draft, rows: draft.rows.map((r) => (r.key === key ? { ...r, ...patch } : r)) });

  function addRow() {
    const key = draft.nextKey;
    onChange({ ...draft, rows: [...draft.rows, { key, label: '', cells: question.columns.map(() => ''), given: false }], nextKey: key + 1 });
    requestAnimationFrame(() => document.getElementById(`${id}-label-${key}`)?.focus());
  }

  function removeRow(index: number) {
    const rows = draft.rows.filter((_, i) => i !== index);
    onChange({ ...draft, rows });
    requestAnimationFrame(() => {
      const next = rows.slice(index).find((r) => !r.given) ?? [...rows.slice(0, index)].reverse().find((r) => !r.given);
      (next ? document.getElementById(`${id}-label-${next.key}`) : document.getElementById(`${id}-add`))?.focus();
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative max-w-full overflow-x-auto rounded-xl border border-divider" role="region" aria-labelledby={`${id}-caption`} tabIndex={0}>
        <table className="border-collapse text-sm [overflow-wrap:normal]">
          <caption id={`${id}-caption`} className="px-3 pt-2 text-left text-base font-semibold">
            {question.title}
          </caption>
          <thead>
            <tr className="bg-surface-2">
              <th scope="col" className="px-2 py-2 text-left font-semibold">
                Particulars
              </th>
              {question.columns.map((c) => (
                <th key={c} scope="col" className="whitespace-nowrap px-2 py-2 text-right font-semibold">
                  {c}
                </th>
              ))}
              <th scope="col" className="px-2 py-2">
                <span className="sr-only">Remove row</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {draft.rows.map((row, r) => {
              const n = r + 1;
              const isTotal = totals.has(normaliseLabel(row.label));
              const expected = test && row.key < question.answer.length ? question.answer[row.key] : undefined;
              return (
                <tr key={row.key} className={`border-t ${isTotal ? 'border-t-2 border-fg font-semibold' : 'border-divider'}`}>
                  <th scope="row" className="px-2 py-1.5 text-left align-middle font-normal">
                    {row.given ? (
                      <span className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap">
                        {row.label}
                        <span className="rounded bg-surface-2 px-1.5 text-xs text-muted">given</span>
                      </span>
                    ) : (
                      <>
                        <label htmlFor={`${id}-label-${row.key}`} className="sr-only">
                          Particulars, row {n}
                        </label>
                        <select
                          id={`${id}-label-${row.key}`}
                          value={row.label}
                          onChange={(e) => update(row.key, { label: e.target.value })}
                          data-correct={expected?.label}
                          className="min-h-11 w-40 rounded-lg border-2 border-control bg-surface px-2 text-base"
                        >
                          <option value="">Choose…</option>
                          {question.labels.map((l) => (
                            <option key={l} value={l}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                    {isTotal ? <span className="sr-only"> (total row)</span> : null}
                  </th>
                  {question.columns.map((column, c) => {
                    const text = row.cells[c] ?? '';
                    if (row.given) {
                      const value = text === '' ? '' : groupIndian(Number(text));
                      return (
                        <td key={column} className="px-2 py-1.5 text-right tabular-nums">
                          {value}
                        </td>
                      );
                    }
                    const cellId = `${id}-cell-${row.key}-${c}`;
                    const issue = showErrors || touched.has(cellId) ? formatCellIssue(text) : null;
                    const correct = expected?.cells[c];
                    return (
                      <td key={column} className="px-2 py-1.5">
                        <input
                          id={cellId}
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          aria-label={`${column}, row ${n}`}
                          value={text}
                          onChange={(e) => update(row.key, { cells: row.cells.map((t, i) => (i === c ? e.target.value : t)) })}
                          onBlur={() => setTouched((t) => new Set(t).add(cellId))}
                          aria-invalid={issue ? true : undefined}
                          aria-describedby={issue ? `${id}-cell-msg` : undefined}
                          data-correct={expected ? (correct === null || correct === undefined ? '' : String(correct)) : undefined}
                          className={`${CELL} tabular-nums`}
                        />
                      </td>
                    );
                  })}
                  <td className="px-1 py-1.5">
                    {row.given ? null : (
                      <button
                        type="button"
                        onClick={() => removeRow(r)}
                        aria-label={`Remove row ${n}`}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted"
                      >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none">
                          <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {draft.rows.some((row) => row.cells.some((t, c) => !row.given && (showErrors || touched.has(`${id}-cell-${row.key}-${c}`)) && formatCellIssue(t))) ? (
        <p id={`${id}-cell-msg`} className="text-sm font-medium text-danger">
          <span aria-hidden="true">✗ </span>
          Amounts must be numbers, for example 1,20,000. Fix the outlined cells.
        </p>
      ) : null}
      <p className="text-sm text-muted">Leave a cell blank when that side has no amount.</p>
      <Button id={`${id}-add`} variant="secondary" onClick={addRow} className="self-start">
        Add row
      </Button>
    </div>
  );
}
