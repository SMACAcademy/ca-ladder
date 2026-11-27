'use client';

import type { SetQuestion } from '@/content/types';
import { emptyDraft, partConventions, partLetter, type Draft, type DraftOf } from './draft';
import { marksText } from './marks';
import { RichTextView } from './RichTextView';
import { SingleInput } from './SingleInput';

/**
 * The parts of a set, stacked, each with the input of its kind. The shared question stays in view
 * above them (see QuestionFrame); one Submit sends every part.
 */
export function SetInput({
  question,
  draft,
  onChange,
  showErrors,
}: {
  question: SetQuestion;
  draft: DraftOf<'set'>;
  onChange: (d: DraftOf<'set'>) => void;
  showErrors: boolean;
}) {
  const setItem = (i: number, d: Draft) => onChange({ kind: 'set', items: question.items.map((item, j) => (j === i ? d : (draft.items[j] ?? emptyDraft(item)))) });
  return (
    <ol className="flex flex-col gap-4">
      {question.items.map((item, i) => {
        const letter = partLetter(i);
        const conventions = partConventions(question, item);
        return (
          <li key={item.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-divider bg-surface p-4">
            <h3 className="font-semibold">
              Part ({letter}) <span className="font-normal text-muted">· {marksText(item.marks)}</span>
            </h3>
            <RichTextView value={item.prompt} />
            {conventions.length > 0 ? (
              <div className="text-sm text-muted">
                <p className="font-semibold">Take it that:</p>
                <ul className="list-disc pl-5">
                  {conventions.map((c, j) => (
                    <li key={j}>{c}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <SingleInput
              question={item}
              draft={draft.items[i] ?? emptyDraft(item)}
              onChange={(d) => setItem(i, d)}
              showErrors={showErrors}
              labelPrefix={`Part (${letter}): `}
            />
          </li>
        );
      })}
    </ol>
  );
}
