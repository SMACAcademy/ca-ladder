import { useId } from 'react';
import type { Table } from '@/content/types';
import { TableView } from '@/ui/question/RichTextView';
import { Paragraphs } from './Paragraphs';

/** A worked example: a titled box, its text, and an optional table. */
export function BlockExample({ title, md, table }: { title: string; md: string; table?: Table }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-divider border-l-4 border-l-accent bg-surface p-4">
      <h2 id={id} className="text-lg font-semibold leading-snug">
        {title}
      </h2>
      <Paragraphs text={md} />
      {table ? <TableView table={table} /> : null}
    </section>
  );
}
