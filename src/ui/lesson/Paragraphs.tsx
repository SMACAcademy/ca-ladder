import { LinesText } from '@/ui/question/RichTextView';

/** Learner text with `**bold**`: a blank line starts a new paragraph, a single line break stays a line break. */
export function Paragraphs({ text, className = '' }: { text: string; className?: string }) {
  const paragraphs = text.split(/\n[ \t]*\n/).filter((p) => p.trim() !== '');
  return (
    <div className={`flex min-w-0 flex-col gap-3 ${className}`}>
      {paragraphs.map((p, i) => (
        <LinesText key={i} text={p} />
      ))}
    </div>
  );
}
