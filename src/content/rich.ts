import type { RichText, Table } from './types';

/** Build a RichText, omitting `tables` when there are none. */
export function rich(text: string, tables?: Table[]): RichText {
  return tables && tables.length > 0 ? { text, tables } : { text };
}

/** Build a Table, omitting `caption` when it is not given. */
export function table(head: string[], rows: string[][], caption?: string): Table {
  return caption === undefined ? { head, rows } : { caption, head, rows };
}
