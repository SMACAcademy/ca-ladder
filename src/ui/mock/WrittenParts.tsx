import type { SetQuestion } from '@/content/types';
import type { WrittenPaper } from '@/storage';
import { RichTextView } from '@/ui/question/RichTextView';
import { choiceRule } from './paperLabels';

/** The case a multiple-choice question stands on, open above it; it can be folded away. */
export function CaseText({ question, open = true }: { question: SetQuestion; open?: boolean }) {
  return (
    <details open={open} className="rounded-xl border border-divider bg-surface-2">
      <summary className="min-h-11 cursor-pointer px-3 py-2.5 font-semibold">The case</summary>
      <div className="flex flex-col gap-3 px-3 pb-3">
        <RichTextView value={question.prompt} />
        {question.conventions.length > 0 ? (
          <div className="text-sm text-muted">
            <p className="font-semibold">Take it that:</p>
            <ul className="list-disc pl-5">
              {question.conventions.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </details>
  );
}

/** What must be answered in the written part, over each of its questions, and a word when more than that is answered. */
export function WrittenRule({ paper, questionId, isAnswered }: { paper: WrittenPaper; questionId: string; isAnswered: (id: string) => boolean }) {
  const group = paper.groups.find((g) => g.ids.includes(questionId));
  if (!group) return null;
  const answered = paper.groups.filter((g) => !g.compulsory && g.ids.some(isAnswered)).length;
  const over = paper.answerAny > 0 && answered > paper.answerAny;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <p className="text-muted">
        {choiceRule(paper)}
        {paper.answerAny > 0 && !group.compulsory ? ` You have begun ${answered}.` : ''}
      </p>
      {over ? (
        <p role="status" className="rounded-xl border-l-4 border-warning-fg bg-warning-bg px-3 py-2 text-warning-fg">
          You have begun {answered}. Only the first {paper.answerAny} in the paper are counted, as in the exam. Untick the one you want left out.
        </p>
      ) : null}
    </div>
  );
}

/** A written question while the paper is sat: the answer goes on paper, and the learner says when it is finished. */
export function WriteOnPaper({ done, disabled, onChange }: { done: boolean; disabled: boolean; onChange: (done: boolean) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted">Write this answer on paper. You mark it against the marking scheme once the paper is handed in.</p>
      <label
        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
          done ? 'border-accent bg-accent-soft' : 'border-control bg-surface'
        }`}
      >
        <input
          type="checkbox"
          checked={done}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="size-6 shrink-0 accent-[var(--accent)] focus-visible:outline-none"
        />
        <span className="font-semibold">I have written this answer</span>
      </label>
    </div>
  );
}
