import { MISS_TAG_LABELS, type OpenMistake } from '@/learning/mistakes';
import { InlineText, RichTextView } from '@/ui/question/RichTextView';
import { rightAnswerLines, yourAnswerLines } from './answerText';
import type { MistakeView } from './mistakeViews';

function Lines({ lines }: { lines: string[] }) {
  return (
    <div className="flex flex-col gap-0.5">
      {lines.map((line, i) => (
        <p key={i} className="break-words">
          <InlineText text={line} />
        </p>
      ))}
    </div>
  );
}

function NamedMistake({ feedback }: { feedback: OpenMistake['feedback'] }) {
  if (!feedback) return null;
  return (
    <div className="fl-verdict fl-hue-wrong rounded-xl border-0 border-l-4 px-3 py-2">
      <p className="font-semibold">What went wrong: {feedback.mistake}</p>
      <p className="mt-1">{feedback.why}</p>
    </div>
  );
}

/** One open mistake: the question, the learner's answer, the named mistake when known, and the right answer on request. */
export function MistakeItem({ view }: { view: MistakeView }) {
  const { mistake } = view;
  const title = view.state === 'ready' ? (view.conceptTitle ?? 'Question') : 'Question';
  return (
    <li className="fl-card flex min-w-0 flex-col gap-3 p-4">
      <h3 className="font-semibold leading-snug">
        {title}
      </h3>
      {mistake.tag ? <p className="text-sm text-muted">Reason: {MISS_TAG_LABELS[mistake.tag]}</p> : null}
      {view.state === 'ready' ? (
        <>
          <RichTextView value={view.question.prompt} />
          <div>
            <p className="font-semibold">Your answer</p>
            <Lines lines={yourAnswerLines(view.question, mistake.response)} />
          </div>
          <NamedMistake feedback={mistake.feedback} />
          <details className="group rounded-xl border border-divider">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 font-semibold [&::-webkit-details-marker]:hidden">
              Show answer
              {/* Points down while closed and up while open; the summary itself tells screen readers. */}
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <div className="px-3 pb-3">
              <p className="font-semibold">Correct answer</p>
              <Lines lines={rightAnswerLines(view.question)} />
            </div>
          </details>
        </>
      ) : view.state === 'changed' ? (
        <>
          <p>This question has changed, so it is left out of the review.</p>
          <NamedMistake feedback={mistake.feedback} />
        </>
      ) : view.state === 'unavailable' ? (
        <>
          <p>This question is no longer available, so it is left out of the review.</p>
          <NamedMistake feedback={mistake.feedback} />
        </>
      ) : (
        <p className="text-muted">This question is not on this device yet. Connect once to see it.</p>
      )}
    </li>
  );
}
