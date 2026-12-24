'use client';

import { useMemo, useState } from 'react';
import { isHigher } from '@/content/exams';
import { HIGHER_BLUEPRINT } from '@/content/higherBlueprint';
import type { Question, SetQuestion } from '@/content/types';
import { CONFIG } from '@/learning/config';
import type { MockState } from '@/learning/mockState';
import { writtenResult, type ChoiceRow, type GroupResult, type WrittenResult as Marks, type WrittenRow } from '@/learning/writtenResult';
import { mark } from '@/play/marking';
import { Button, ButtonLink } from '@/ui/components/Button';
import { topicById } from '@/ui/outline';
import { AnswerReview, Verdict } from '@/ui/play/AnswerReview';
import { LongInput } from '@/ui/question/LongInput';
import { marksText } from '@/ui/question/marks';
import { LinesText, RichTextView } from '@/ui/question/RichTextView';
import { routes } from '@/ui/routes';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { choiceRule, questionLabels } from './paperLabels';
import { durationText, markText, TAG } from './resultFigures';
import { CaseText } from './WrittenParts';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** Topics named as the ones to practise. */
const TO_PRACTISE = 3;

/** The pass line of a full or half paper, once every written answer is marked. */
function PassLine({ mock, marks }: { mock: MockState; marks: Marks }) {
  const { kind } = mock.started;
  if ((kind !== 'full' && kind !== 'half') || marks.toMark > 0) return null;
  const line = CONFIG.mock.passShare * marks.outOf;
  const gap = marks.score - line;
  return (
    <p>
      Pass line: {markText(line)} of {marks.outOf}. {gap >= 0 ? `You are ${markText(gap)} above it.` : `You are ${markText(-gap)} short of it.`} A group also needs 50% of its
      total marks.
    </p>
  );
}

function Headline({ mock, marks }: { mock: MockState; marks: Marks }) {
  return (
    <section aria-label="Your mark" className="fl-card flex flex-col gap-2 p-4">
      <p className="text-sm font-semibold text-muted">{mock.submitted?.reason === 'time' ? 'Time up: the paper was handed in when the clock reached 0.' : 'Submitted.'}</p>
      <p className="text-2xl font-bold">
        {marks.toMark > 0 ? 'So far: ' : ''}
        {markText(marks.score)} of {marks.outOf}
      </p>
      <p>
        Multiple choice: {markText(marks.choice.score)} of {markText(marks.choice.outOf)}
        {marks.written.outOf > 0 ? ` · Written: ${markText(marks.written.score)} of ${markText(marks.written.outOf)}` : ''}
      </p>
      {marks.toMark > 0 ? (
        <p role="status" className="rounded-xl border-l-4 border-warning-fg bg-warning-bg px-3 py-2 text-warning-fg">
          {plural(marks.toMark, 'written answer is', 'written answers are')} waiting for you to mark. Your result is complete once every answer is marked.
        </p>
      ) : null}
      <PassLine mock={mock} marks={marks} />
      {marks.unavailable > 0 ? (
        <p className="text-sm text-muted">{plural(marks.unavailable, 'question has', 'questions have')} changed since the paper was set and cannot be marked.</p>
      ) : null}
    </section>
  );
}

/** One written answer: its question, then the marking scheme to tick, or the marks given. */
function WrittenAnswer({ mockId, name, row }: { mockId: string; name: string; row: WrittenRow }) {
  const store = useStore();
  const refresh = useRefresh();
  const active = useRequiredLearner();
  const { question } = row;
  const [ticked, setTicked] = useState<number[]>(row.mark?.ticked ?? []);
  const [marking, setMarking] = useState(row.done && !row.mark);
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');
  const outOf = question.steps.reduce((n, s) => n + s.marks, 0);

  const save = async () => {
    if (!active) return;
    setState('saving');
    try {
      const { markWritten } = await import('@/ui/store/mockActions');
      await markWritten(store, active.learner, mockId, row.id, ticked);
      await refresh();
      setMarking(false);
      setState('idle');
    } catch (error) {
      console.error('Could not save the marks of a written answer.', error);
      setState('failed');
    }
  };

  const response = { kind: 'long', tickedSteps: row.mark?.ticked ?? [] } as const;
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h4 className="flex flex-wrap items-center gap-2 font-semibold">
        {name}
        <span className="text-sm font-normal text-muted">{marksText(outOf)}</span>
        {row.done ? null : <span className={TAG}>Not answered</span>}
        {row.mark && !marking ? (
          <span className={TAG}>
            You gave {markText(row.mark.score)} of {markText(outOf)}
          </span>
        ) : null}
      </h4>
      <RichTextView value={question.prompt} tablesOf={name} />
      {marking ? (
        <>
          <LongInput question={question} draft={{ kind: 'long', revealed: true, ticked }} onChange={(d) => setTicked(d.ticked)} />
          {state === 'failed' ? (
            <p role="alert" className="text-sm">
              The marks could not be saved. Try again.
            </p>
          ) : null}
          <Button className="self-start" aria-busy={state === 'saving'} disabled={state === 'saving'} onClick={() => void save()}>
            Save marks<span className="sr-only"> of {name}</span>
          </Button>
        </>
      ) : (
        <>
          <details className="rounded-xl border border-divider bg-surface">
            <summary className="min-h-11 cursor-pointer px-3 py-2.5 font-semibold">Model answer</summary>
            <div className="flex flex-col gap-3 px-3 pb-3">
              <AnswerReview question={question} response={response} result={mark(question, response)} />
              <ol className="flex flex-col gap-2">
                {question.working.map((step, i) => (
                  <li key={i}>
                    <p className="font-semibold">{step.title}</p>
                    <LinesText text={step.text} className="tabular-nums" />
                  </li>
                ))}
              </ol>
              <LinesText text={question.explanation} />
            </div>
          </details>
          {row.done ? (
            <Button variant="secondary" className="self-start" onClick={() => setMarking(true)}>
              Mark again<span className="sr-only">: {name}</span>
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}

function WrittenGroups({ mock, marks, names, cases }: { mock: MockState; marks: Marks; names: ReadonlyMap<string, string>; cases: ReadonlyMap<string, SetQuestion> }) {
  const { paper, mockId } = mock.started;
  if (!paper || paper.groups.length === 0) return null;
  /** The text of a case study, which its written part leans on. */
  const caseOf = (g: GroupResult) => g.choices.map((c) => cases.get(c.id)).find((c) => c !== undefined);
  return (
    <section id="written" aria-labelledby="written-title" className="flex scroll-mt-4 flex-col gap-3">
      <h2 id="written-title" className="text-lg font-semibold">
        Written answers
      </h2>
      <p className="text-muted">
        {choiceRule(paper)} Read your answer against each step below and tick only what you really wrote. Be as strict as an examiner: that is what makes the mark worth having.
      </p>
      {marks.groups.map((g) => {
        const text = caseOf(g);
        return (
          <article key={g.label} aria-label={g.label} className="fl-card flex min-w-0 flex-col gap-4 p-4 [contain-intrinsic-size:auto_520px] [content-visibility:auto]">
            <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
              {g.label}
              {g.compulsory && paper.answerAny > 0 ? <span className={TAG}>Compulsory</span> : null}
              {g.counts ? null : <span className={TAG}>{g.written.some((r) => r.done) || g.choices.some((c) => c.option !== null) ? 'Not counted: more than asked for' : 'Not chosen'}</span>}
            </h3>
            {text ? <CaseText question={text} open={false} /> : null}
            {g.written.map((r) => (
              <WrittenAnswer key={r.id} mockId={mockId} name={names.get(r.id) ?? g.label} row={r} />
            ))}
          </article>
        );
      })}
    </section>
  );
}

/** The marks of each section, against the section's share, and the weakest topics with a way to practise them. */
function Sections({ mock, marks }: { mock: MockState; marks: Marks }) {
  const { courseId } = mock.started;
  const sections = isHigher(courseId) ? HIGHER_BLUEPRINT[courseId].sections : [];
  const rows = sections.flatMap((s) => {
    const own = marks.byTopic.filter((t) => s.topicIds.includes(t.topicId));
    const outOf = own.reduce((n, t) => n + t.outOf, 0);
    return outOf > 0 ? [{ title: s.title, score: own.reduce((n, t) => n + t.score, 0), outOf }] : [];
  });
  const weakest = marks.byTopic
    .filter((t) => t.score < t.outOf)
    .sort((a, b) => a.score / a.outOf - b.score / b.outOf || b.outOf - a.outOf)
    .slice(0, TO_PRACTISE);
  return (
    <section id="practise" aria-labelledby="practise-title" className="fl-card flex scroll-mt-4 flex-col gap-3 p-4">
      <h2 id="practise-title" className="text-lg font-semibold">
        Where the marks went
      </h2>
      {marks.toMark > 0 ? <p className="text-sm text-muted">Written answers join these figures as you mark them.</p> : null}
      <ul className="flex flex-col divide-y divide-divider">
        {rows.map((r) => (
          <li key={r.title} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
            <span className="min-w-0">{r.title}</span>
            <span className="font-semibold tabular-nums">
              {markText(r.score)} of {markText(r.outOf)}
            </span>
          </li>
        ))}
      </ul>
      {weakest.length > 0 ? (
        <>
          <h3 className="font-semibold">Practise next</h3>
          <ul className="flex flex-col gap-3">
            {weakest.map((t) => {
              const title = topicById(t.topicId)?.title ?? t.topicId;
              return (
                <li key={t.topicId} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0">
                    {title}: {markText(t.score)} of {markText(t.outOf)}
                  </span>
                  <ButtonLink href={routes.practicePlay('topic', t.topicId)} variant="soft" aria-label={`Practise this: ${title}`}>
                    Practise this
                  </ButtonLink>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function Choice({ name, row }: { name: string; row: ChoiceRow }) {
  const { question, option } = row;
  const picked = question.options.find((o) => o.id === option)?.id;
  const response = picked ? ({ kind: 'mcq', option: picked } as const) : ({ kind: 'skip' } as const);
  const result = mark(question, response);
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h4 className="flex flex-wrap items-center gap-2 font-semibold">
        {name}
        {picked ? <Verdict ok={result.correct}>{result.correct ? 'Right' : 'Wrong'}</Verdict> : <span className={TAG}>Skipped</span>}
        <span className="text-sm font-normal text-muted">
          {markText(row.score)} of {marksText(question.marks)} · Time: {durationText(row.msSpent)}
        </span>
      </h4>
      <RichTextView value={question.prompt} tablesOf={name} />
      <AnswerReview question={question} response={response} result={result} />
      {result.feedback ? (
        <p className="text-sm">
          <span className="font-semibold">{result.feedback.mistake}.</span> {result.feedback.why}
        </p>
      ) : null}
      <LinesText text={question.explanation} />
    </div>
  );
}

/** Every multiple-choice question marked, those of one case together under its text. */
function ChoiceScript({ marks, names }: { marks: Marks; names: ReadonlyMap<string, string> }) {
  const [wrongOnly, setWrongOnly] = useState(false);
  const rows = [...marks.objective, ...marks.groups.flatMap((g) => g.choices)];
  const shown = rows.filter((r) => !wrongOnly || r.score === 0);
  const blocks: { key: string; whole: SetQuestion | undefined; rows: ChoiceRow[] }[] = [];
  for (const r of shown) {
    const last = blocks.at(-1);
    if (r.whole && last?.whole?.id === r.whole.id) last.rows.push(r);
    else blocks.push({ key: r.id, whole: r.whole, rows: [r] });
  }
  if (rows.length === 0) return null;
  return (
    <section id="script" aria-labelledby="script-title" className="flex scroll-mt-4 flex-col gap-3">
      <h2 id="script-title" className="text-lg font-semibold">
        Multiple choice, marked
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" aria-pressed={wrongOnly} onClick={() => setWrongOnly((v) => !v)}>
          Only wrong or skipped
        </Button>
        <p className="text-sm text-muted" aria-live="polite">
          Showing {shown.length} of {rows.length}.
        </p>
      </div>
      {blocks.map((b) => (
        <article
          key={b.key}
          aria-label={b.whole ? `Case with ${b.rows.map((r) => names.get(r.id)).join(', ')}` : names.get(b.rows[0]?.id ?? '')}
          className="fl-card flex min-w-0 flex-col gap-5 p-4 [contain-intrinsic-size:auto_520px] [content-visibility:auto]"
        >
          <h3 className="sr-only">{b.whole ? 'A case and its questions' : 'A single question'}</h3>
          {b.whole ? <CaseText question={b.whole} /> : null}
          {b.rows.map((r) => (
            <Choice key={r.id} name={names.get(r.id) ?? 'Question'} row={r} />
          ))}
        </article>
      ))}
    </section>
  );
}

/** The time the learner gave each part of the paper, against the exam's pace for its marks. */
function PartTimes({ mock, marks }: { mock: MockState; marks: Marks }) {
  const { courseId } = mock.started;
  if (!isHigher(courseId)) return null;
  const pace = HIGHER_BLUEPRINT[courseId].msPerMark;
  const spent = (rows: readonly { msSpent: number }[]) => rows.reduce((n, r) => n + r.msSpent, 0);
  const minutes = (ms: number) => plural(Math.round(ms / 60_000), 'minute', 'minutes');
  const parts = [
    { name: 'Multiple choice', ms: spent([...marks.objective, ...marks.groups.flatMap((g) => g.choices)]), outOf: marks.choice.outOf },
    { name: 'Written answers', ms: spent(marks.groups.flatMap((g) => g.written)), outOf: marks.written.outOf },
  ].filter((p) => p.outOf > 0);
  return (
    <section aria-labelledby="time-title" className="fl-card flex flex-col gap-2 p-4">
      <h2 id="time-title" className="text-lg font-semibold">
        Your time
      </h2>
      <ul className="flex flex-col gap-1">
        {parts.map((p) => (
          <li key={p.name}>
            {p.name}: {minutes(p.ms)}. The exam’s pace for {markText(p.outOf)} marks is {minutes(p.outOf * pace)}.
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The result of a mock of Intermediate or Final: the marks so far, the written answers to mark, and the marked multiple choice. */
export default function WrittenResult({ mock, byId, cases }: { mock: MockState; byId: ReadonlyMap<string, Question>; cases: ReadonlyMap<string, SetQuestion> }) {
  const marks = useMemo(() => writtenResult(mock, byId, cases), [mock, byId, cases]);
  const names = useMemo(() => {
    const labels = questionLabels(mock.started);
    return new Map(mock.started.questionIds.map((id, i) => [id, labels[i]?.name ?? `Question ${i + 1}`]));
  }, [mock.started]);
  return (
    <>
      <Headline mock={mock} marks={marks} />
      <WrittenGroups mock={mock} marks={marks} names={names} cases={cases} />
      <Sections mock={mock} marks={marks} />
      <PartTimes mock={mock} marks={marks} />
      <ChoiceScript marks={marks} names={names} />
    </>
  );
}
