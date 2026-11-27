import { Fragment } from 'react';
import type { RichText, Table } from '@/content/types';
import { boldRuns } from './inline';

/** One line of learner text: `**bold**` only, rendered as React text (never as HTML). */
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {boldRuns(text).map((run, i) =>
        run.bold ? (
          <strong key={i} className="font-semibold">
            {run.text}
          </strong>
        ) : (
          <Fragment key={i}>{run.text}</Fragment>
        ),
      )}
    </>
  );
}

/** Text with `**bold**` and line breaks. */
export function LinesText({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.split('\n');
  return (
    <p className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? <br /> : null}
          <InlineText text={line} />
        </Fragment>
      ))}
    </p>
  );
}

/** A real table; wide tables scroll sideways inside their own box, never the page. */
export function TableView({ table, label }: { table: Table; label?: string }) {
  return (
    <div
      className="relative max-w-full overflow-x-auto rounded-xl border border-divider"
      role="region"
      aria-label={label ?? table.caption ?? 'Table'}
      tabIndex={0}
    >
      <table className="w-full border-collapse text-sm [overflow-wrap:normal]">
        {table.caption ? <caption className="px-3 pt-2 text-left font-semibold">{table.caption}</caption> : null}
        <thead>
          <tr className="bg-surface-2">
            {table.head.map((cell, i) => (
              <th key={i} scope="col" className="whitespace-nowrap px-3 py-2 text-left font-semibold">
                <InlineText text={cell} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r} className="border-t border-divider">
              {row.map((cell, c) => (
                <td key={c} className={`px-3 py-2 align-top ${cell.length <= 16 ? 'whitespace-nowrap' : ''}`}>
                  <InlineText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * A question prompt or other rich text: paragraphs, then its tables. `tablesOf` names its tables
 * apart from those of other prompts on the same page ("Question 3: table").
 */
export function RichTextView({ value, className = '', tablesOf }: { value: RichText; className?: string; tablesOf?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-3 ${className}`}>
      <LinesText text={value.text} />
      {value.tables?.map((t, i) => (
        <TableView
          key={i}
          table={t}
          {...(tablesOf ? { label: `${tablesOf}: ${t.caption ?? (value.tables && value.tables.length > 1 ? `table ${i + 1}` : 'table')}` } : {})}
        />
      ))}
    </div>
  );
}
