'use client';

import { useState } from 'react';
import type { McqQuestion, Question } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import type { MockQuestionResult, MockResult } from '@/learning/mockState';
import { ButtonLink } from '@/ui/components/Button';
import { Verdict } from '@/ui/play/AnswerReview';
import { InlineText, LinesText, RichTextView } from '@/ui/question/RichTextView';
import { routes } from '@/ui/routes';
import { durationText, TAG } from './resultFigures';

type ScriptFilter = 'all' | 'wrong' | 'marked';

const FILTERS: { value: ScriptFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'wrong', label: 'Wrong' },
  { value: 'marked', label: 'Marked' },
];

function shown(row: MockQuestionResult | undefined, filter: ScriptFilter): boolean {
  if (filter === 'all') return true;
  if (!row) return false;
  return filter === 'wrong' ? row.correct === false : row.marked;
}

/** One marked question: the learner's answer against the right one, the mark, the time, and why. */
function ScriptQuestion({ n, question, row }: { n: number; question: McqQuestion; row: MockQuestionResult }) {
  const verdict = row.correct === null ? 'Skipped' : row.correct ? 'Right' : 'Wrong';
  return (
    <>
      <p className="flex flex-wrap items-center gap-2">
        {row.correct === null ? <span className={TAG}>Skipped</span> : <Verdict ok={row.correct}>{verdict}</Verdict>}
        <span className="font-semibold tabular-nums">
          <span aria-hidden="true">{row.correct === null ? '0' : row.correct ? '+1' : '−¼'}</span>
          <span className="sr-only">{row.correct === null ? 'no mark lost' : row.correct ? 'plus one mark' : 'minus a quarter mark'}</span>
        </span>
        <span className="text-sm text-muted">Time: {durationText(row.msSpent)}</span>
        {row.marked ? <span className={TAG}>Marked for review</span> : null}
      </p>
      <RichTextView value={question.prompt} tablesOf={`Question ${n}`} />
      <ul className="flex flex-col gap-1" aria-label={`Options of question ${n}`}>
        {question.options.map((o) => {
          const yours = row.option === o.id;
          const right = question.answer === o.id;
          return (
            <li
              key={o.id}
              className={`flex flex-wrap items-baseline gap-2 rounded-control border px-3 py-2 ${right ? 'border-correct' : yours ? 'border-wrong' : 'border-divider'}`}
            >
              <span className="font-semibold">{o.id.toUpperCase()}.</span>
              <span className="min-w-0 flex-1">
                <InlineText text={o.text} />
              </span>
              {yours ? <span className={TAG}>Your answer</span> : null}
              {right ? <span className={TAG}>Right answer</span> : null}
            </li>
          );
        })}
      </ul>
      {row.option === null ? <p className="text-sm text-muted">Not answered.</p> : null}
      {question.working.length > 0 ? (
        <details className="rounded-xl border border-divider bg-surface">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold">Working</summary>
          <ol className="flex flex-col gap-2 px-3 pb-3">
            {question.working.map((step, i) => (
              <li key={i}>
                <p className="font-semibold">{step.title}</p>
                <LinesText text={step.text} className="tabular-nums" />
              </li>
            ))}
          </ol>
        </details>
      ) : null}
      <div>
        <p className="font-semibold">Why</p>
        <LinesText text={question.explanation} />
      </div>
      {row.correct === false ? (
        <div>
          <ButtonLink href={routes.practicePlay('concept', conceptKey(question.topicId, question.conceptId))} variant="soft" aria-label={`Practise this concept: question ${n}`}>
            Practise this concept
          </ButtonLink>
        </div>
      ) : null}
    </>
  );
}

/**
 * The marked paper: every question in paper order with the learner's answer, the right answer, the
 * mark, the time spent and why. A filter shows only the wrong or only the marked ones. A question
 * that changed since the paper was set (or is gone) is shown so, with no figures.
 */
export function MarkedScript({
  questionIds,
  result,
  byId,
  changed,
}: {
  questionIds: readonly string[];
  result: MockResult;
  byId: ReadonlyMap<string, Question>;
  changed: ReadonlySet<string>;
}) {
  const [filter, setFilter] = useState<ScriptFilter>('all');
  const rows = new Map(result.perQuestion.map((r) => [r.questionId, r]));
  const visible = questionIds.map((id, i) => ({ id, n: i + 1 })).filter(({ id }) => shown(rows.get(id), filter));
  return (
    <section id="script" aria-labelledby="script-title" className="flex scroll-mt-4 flex-col gap-3">
      <h2 id="script-title" className="text-lg font-semibold">
        Marked script
      </h2>
      <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`inline-flex min-h-11 items-center rounded-control border px-3 text-sm font-medium ${
              filter === f.value ? 'border-accent bg-accent-soft text-fg' : 'border-control bg-surface text-fg hover:bg-surface-2'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted" aria-live="polite">
        Showing {visible.length} of {questionIds.length} {questionIds.length === 1 ? 'question' : 'questions'}.
      </p>
      <ol className="flex flex-col gap-3">
        {visible.map(({ id, n }) => {
          const question = byId.get(id);
          const row = rows.get(id);
          return (
            <li key={id}>
              {/* A full paper has 100 cards: the browser lays out and paints only those near the screen,
                  keeping a typical card's height for the rest so the scroll bar stays steady. */}
              <article
                aria-labelledby={`script-q${n}`}
                className="fl-card flex min-w-0 flex-col gap-3 p-4 [contain-intrinsic-size:auto_520px] [content-visibility:auto]"
              >
                <h3 id={`script-q${n}`} className="font-semibold">
                  Question {n}
                </h3>
                {question?.kind === 'mcq' && row ? (
                  <ScriptQuestion n={n} question={question} row={row} />
                ) : (
                  <p className="text-muted">{changed.has(id) ? 'Changed since the paper was set' : 'No longer in the app'}: not scored.</p>
                )}
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
