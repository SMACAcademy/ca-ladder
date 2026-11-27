import { XP } from '@/learning/xp';
import { Button } from '@/ui/components/Button';
import { LinesText } from '@/ui/question/RichTextView';

/**
 * Hints for the question being answered. Closed by default, each opened hint costs xp (an answer
 * never earns less than zero); in guided levels every hint is open from the start and free.
 */
export function HintPanel({ hints, open, guided, onHint }: { hints: string[]; open: number; guided: boolean; onHint: () => void }) {
  if (hints.length === 0) return null;
  const shown = hints.slice(0, open);
  const cost = -XP.hint;
  return (
    <section aria-label="Hints" className="flex flex-col gap-2">
      {shown.length > 0 ? (
        <ol className="flex flex-col gap-2">
          {shown.map((hint, i) => (
            <li key={i} className="rounded-xl border border-divider bg-surface-2 px-3 py-2">
              <span className="text-sm font-semibold text-muted">Hint {i + 1}</span>
              <LinesText text={hint} />
            </li>
          ))}
        </ol>
      ) : null}
      {!guided && open < hints.length ? (
        <Button variant="ghost" className="self-start px-0" onClick={onHint}>
          {open === 0 ? 'Show a hint' : 'Show another hint'} <span className="font-normal text-muted">(−{cost} XP)</span>
        </Button>
      ) : null}
    </section>
  );
}
