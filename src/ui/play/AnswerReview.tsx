import type { ReactNode } from 'react';
import type { EntryLine, FormatQuestion, MarkResult, Question, Response } from '@/content/types';
import { mark } from '@/play/marking';
import { groupIndian, numericPreview, partLetter } from '@/ui/question/draft';
import { marksText } from '@/ui/question/marks';
import { InlineText, LinesText } from '@/ui/question/RichTextView';

const TAG = 'rounded-full px-2 py-0.5 text-xs font-semibold';

/** Right or wrong, written out (never colour alone). */
export function Verdict({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span className={`${TAG} inline-flex items-center gap-1 border text-fg ${ok ? 'border-correct bg-correct-soft' : 'border-wrong bg-wrong-soft'}`}>
      <span aria-hidden="true">{ok ? '✓' : '✗'}</span>
      {children}
    </span>
  );
}

function EntryTable({ lines, caption }: { lines: EntryLine[]; caption: string }) {
  return (
    <div className="relative max-w-full overflow-x-auto rounded-xl border border-divider" role="region" aria-label={caption} tabIndex={0}>
      <table className="w-full border-collapse text-sm [overflow-wrap:normal]">
        <caption className="px-3 pt-2 text-left font-semibold">{caption}</caption>
        <thead>
          <tr className="bg-surface-2">
            <th scope="col" className="px-3 py-2 text-left">Account</th>
            <th scope="col" className="px-3 py-2 text-right">Dr ₹</th>
            <th scope="col" className="px-3 py-2 text-right">Cr ₹</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-t border-divider">
              <td className={`px-3 py-2 ${l.side === 'cr' ? 'pl-8' : ''}`}>
                {l.side === 'dr' ? `${l.account} Dr` : `To ${l.account}`}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{l.side === 'dr' ? groupIndian(l.amount) : ''}</td>
              <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{l.side === 'cr' ? groupIndian(l.amount) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The correct statement, each cell marked with whether the learner had it. */
function FormatReview({ question, cells }: { question: FormatQuestion; cells: boolean[][] | undefined }) {
  return (
    <div className="relative max-w-full overflow-x-auto rounded-xl border border-divider" role="region" aria-label={`Correct ${question.title}`} tabIndex={0}>
      <table className="w-full border-collapse text-sm [overflow-wrap:normal]">
        <caption className="px-3 pt-2 text-left font-semibold">Correct {question.title}</caption>
        <thead>
          <tr className="bg-surface-2">
            <th scope="col" className="px-3 py-2 text-left">Particulars</th>
            {question.columns.map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap px-3 py-2 text-right">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {question.answer.map((row, r) => (
            <tr key={r} className={`border-t ${row.subtotal ? 'border-t-2 border-fg font-semibold' : 'border-divider'}`}>
              <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-normal">
                {row.label}
                {row.given ? <span className="ml-2 text-xs text-muted">given</span> : null}
              </th>
              {row.cells.map((cell, c) => {
                const ok = cells?.[r]?.[c] ?? false;
                return (
                  <td key={c} className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                    {cell === null ? (
                      ''
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        {groupIndian(cell)}
                        {row.given ? null : (
                          <span className={ok ? 'text-fg' : 'font-bold text-danger'}>
                            <span aria-hidden="true">{ok ? '✓' : '✗'}</span>
                            <span className="sr-only">{ok ? ' you had this' : ' you missed this'}</span>
                          </span>
                        )}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <span className="font-semibold">{label}: </span>
      {children}
    </p>
  );
}

/** What the learner answered and the right answer, for any kind. `partHeading`: heading level of a set's parts. */
export function AnswerReview({
  question: q,
  response,
  result,
  partHeading = 3,
}: {
  question: Question;
  response: Response;
  result: MarkResult;
  partHeading?: 3 | 4;
}) {
  const unanswered = response.kind === 'timeout' || response.kind === 'skip';
  switch (q.kind) {
    case 'mcq': {
      const picked = response.kind === 'mcq' ? response.option : null;
      return (
        <ul className="flex flex-col gap-2" aria-label="Options">
          {q.options.map((o) => {
            const right = o.id === q.answer;
            const mine = o.id === picked;
            return (
              <li
                key={o.id}
                className={`flex flex-col gap-1 rounded-xl border-2 px-3 py-2 ${right ? 'border-correct' : mine ? 'border-wrong' : 'border-divider'}`}
              >
                <span className="flex gap-2">
                  <span className="font-bold">{o.id.toUpperCase()}.</span>
                  <span className="min-w-0 flex-1">
                    <InlineText text={o.text} />
                  </span>
                </span>
                {right || mine ? (
                  <span className="flex flex-wrap gap-2">
                    {right ? <Verdict ok>Correct answer</Verdict> : null}
                    {mine && !right ? <Verdict ok={false}>Your answer</Verdict> : null}
                    {mine && right ? <span className={`${TAG} bg-surface-2`}>Your answer</span> : null}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      );
    }
    case 'tf':
      return (
        <div className="flex flex-col gap-1">
          {response.kind === 'tf' ? <Labelled label="Your answer">{response.value ? 'True' : 'False'}</Labelled> : null}
          <Labelled label="Correct answer">{q.answer ? 'True' : 'False'}</Labelled>
          <Labelled label="Reason">
            <InlineText text={q.reason} />
          </Labelled>
        </div>
      );
    case 'numeric':
      return (
        <div className="flex flex-col gap-1">
          {response.kind === 'numeric' ? <Labelled label="Your answer">{numericPreview(q, response.text) ?? response.text}</Labelled> : null}
          <Labelled label="Correct answer">{q.display}</Labelled>
        </div>
      );
    case 'entry':
      return (
        <div className="flex flex-col gap-3">
          {response.kind === 'entry' ? <EntryTable lines={response.lines} caption="Your entry" /> : null}
          <EntryTable lines={q.answer} caption="Correct entry" />
          <p className="text-sm">
            <span className="font-semibold">Narration: </span>
            {q.narration}
          </p>
        </div>
      );
    case 'format':
      return <FormatReview question={q} cells={unanswered ? undefined : result.cells} />;
    case 'long': {
      const ticked = new Set(response.kind === 'long' ? response.tickedSteps : []);
      return (
        <ol className="flex flex-col gap-2" aria-label="Model answer">
          {q.steps.map((step, i) => (
            <li key={i} className="rounded-xl border border-divider px-3 py-2">
              <LinesText text={step.text} />
              <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                {marksText(step.marks)}
                {ticked.has(i) ? <Verdict ok>You wrote this</Verdict> : <span className={`${TAG} bg-surface-2 text-fg`}>Not ticked</span>}
              </span>
            </li>
          ))}
        </ol>
      );
    }
    case 'set': {
      const items = response.kind === 'set' ? response.items : [];
      const PartHeading = partHeading === 3 ? 'h3' : 'h4';
      return (
        <ol className="flex flex-col gap-3">
          {q.items.map((item, i) => {
            const r: Response = items[i] ?? { kind: 'skip' };
            const res = mark(item, r);
            const letter = partLetter(i);
            return (
              <li key={item.id} className="flex flex-col gap-2 rounded-2xl border border-divider p-3">
                <PartHeading className="flex flex-wrap items-center gap-2 font-semibold">
                  Part ({letter})
                  <Verdict ok={res.correct}>
                    {r.kind === 'skip' ? 'Not answered' : res.correct ? 'Right' : res.score > 0 ? 'Partly right' : 'Not right'}
                  </Verdict>
                  <span className="text-sm font-normal text-muted">
                    {Math.round(res.score * 100) / 100} of {marksText(res.maxScore)}
                  </span>
                </PartHeading>
                <LinesText text={item.prompt.text} className="text-sm text-muted" />
                {res.feedback ? (
                  <p className="text-sm">
                    <span className="font-semibold">{res.feedback.mistake}</span> {res.feedback.why}
                  </p>
                ) : null}
                <AnswerReview question={item} response={r} result={res} />
              </li>
            );
          })}
        </ol>
      );
    }
  }
}
