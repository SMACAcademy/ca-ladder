import type { Table } from '@/content/types';
import { TableView } from '@/ui/question/RichTextView';

/** A table; a wide one scrolls inside its own box, never the page. */
export function BlockTable({ table }: { table: Table }) {
  return <TableView table={table} />;
}
