import { Paragraphs } from './Paragraphs';

/** The "why it works" callout. */
export function BlockWhy({ md }: { md: string }) {
  return (
    <div role="note" className="min-w-0 rounded-2xl border-2 border-accent bg-accent-soft p-4">
      <Paragraphs text={md} />
    </div>
  );
}
