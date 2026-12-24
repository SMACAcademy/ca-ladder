'use client';

import { useMemo } from 'react';
import type { Question } from '@/content/types';
import { isObjectiveCourse, mockResult, mockStates, type MockResult, type MockState } from '@/learning/mockState';
import { coachAdvice, coachPool } from '@/learning/negativeCoach';
import { ButtonLink } from '@/ui/components/Button';
import { topicById } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { useSnapshot } from '@/ui/store/StoreProvider';
import { MarkedScript } from './MarkedScript';
import { NegativeCoach } from './NegativeCoach';
import { chapterMarks, chapterOf, markText, partMarks, weakestChapters, type Marks } from './resultFigures';
import { TimeReport } from './TimeReport';
import { useMockQuestions } from './useMockQuestions';

const parts = (m: Marks) => `${m.right} right, ${m.wrong} wrong, ${m.skipped} skipped`;

function ChapterList({ courseId, chapters }: { courseId: 'Q' | 'E'; chapters: (Marks & { chapterId: string })[] }) {
  return (
    <ul className="flex flex-col divide-y divide-divider">
      {chapters.map((c) => (
        <li key={c.chapterId} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2">
          <span className="min-w-0">{chapterOf(courseId, c.chapterId)?.title ?? 'Other questions'}</span>
          <span className="tabular-nums">
            <span className="font-semibold">
              {markText(c.net)} of {c.questions}
            </span>{' '}
            <span className="text-sm text-muted">({parts(c)})</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The marks of each chapter, under its part for Paper 3 (every part shown, with or without questions). */
function MarksByChapter({ courseId, result }: { courseId: 'Q' | 'E'; result: MockResult }) {
  const byPart = partMarks(courseId, result);
  return (
    <section id="marks" aria-labelledby="marks-title" className="fl-card flex scroll-mt-4 flex-col gap-3 p-4">
      <h2 id="marks-title" className="text-lg font-semibold">
        {byPart ? 'Marks by part and chapter' : 'Marks by chapter'}
      </h2>
      {byPart ? (
        byPart.map(({ part, marks, chapters }) => (
          <div key={part} className="flex flex-col gap-1">
            <h3 className="font-semibold">
              Part {part}
              {marks ? (
                <span className="font-normal">
                  : {markText(marks.net)} of {marks.questions} <span className="text-sm text-muted">({parts(marks)})</span>
                </span>
              ) : null}
            </h3>
            {marks ? <ChapterList courseId={courseId} chapters={chapters} /> : <p className="text-sm text-muted">No questions from this part in this paper.</p>}
          </div>
        ))
      ) : (
        <ChapterList courseId={courseId} chapters={chapterMarks(result)} />
      )}
    </section>
  );
}

/** The weakest chapters, each with a way to practise its weakest topic. */
function WhatToPractise({ courseId, result }: { courseId: 'Q' | 'E'; result: MockResult }) {
  const weakest = weakestChapters(result);
  const marks = new Map(chapterMarks(result).map((c) => [c.chapterId, c]));
  return (
    <section id="practise" aria-labelledby="practise-title" className="fl-card flex scroll-mt-4 flex-col gap-3 p-4">
      <h2 id="practise-title" className="text-lg font-semibold">
        What to practise
      </h2>
      {weakest.length === 0 ? (
        <p>Every chapter kept full marks: nothing to put right from this paper.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {weakest.map(({ chapterId, topicId }) => {
            const chapter = marks.get(chapterId);
            const topic = topicById(topicId)?.title ?? topicId;
            return (
              <li key={chapterId} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="font-semibold">{chapterOf(courseId, chapterId)?.title ?? 'Other questions'}</span>
                  {chapter ? (
                    <span className="tabular-nums">
                      : {markText(chapter.net)} of {chapter.questions}
                    </span>
                  ) : null}
                  <span className="block text-sm text-muted">Weakest topic: {topic}</span>
                </span>
                <ButtonLink href={routes.practicePlay('topic', topicId)} variant="soft" aria-label={`Practise this: ${topic}`}>
                  Practise this
                </ButtonLink>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** The coach's advice from this paper and the papers of the same paper handed in before it (up to `CONFIG.mock.coach.papers` in all). */
function Coach({ mock, result }: { mock: MockState; result: MockResult }) {
  const { events } = useSnapshot();
  // Up to 4 papers of this same paper handed in before this one (see coachPool).
  const earlier = useMemo(
    () => coachPool(mockStates(events), mock),
    // Keyed by the paper only, not `events`: the pool holds papers started before this one and already
    // handed in, and a handed-in paper's state never changes (later answers and hand-ins are ignored by
    // mockStates). New events can only add later papers, which the pool leaves out anyway, so re-running
    // on every event would rebuild the same list and restart the question load for nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mock.started.mockId],
  );
  const { questions } = useMockQuestions(`coach:${mock.started.mockId}`, [...new Set(earlier.flatMap((m) => m.started.questionIds))]);
  const advice = useMemo(() => {
    if (questions.status === 'loading') return null;
    // A paper whose questions could not be loaded is left out; the advice stands on the rest.
    const rebuilt = questions.status === 'ready' ? [...questions.byId.values()] : [];
    return coachAdvice([result, ...(questions.status === 'ready' ? earlier.map((m) => mockResult(m, rebuilt)) : [])]);
  }, [questions, earlier, result]);
  const papers = 1 + (questions.status === 'ready' ? earlier.length : 0);
  return <NegativeCoach advice={advice} papers={papers} />;
}

/**
 * The detail of a mock result, loaded apart from the page: marks by part and chapter, what to
 * practise, the time report, the negative-marking coach and the marked script.
 */
export default function ResultDetails({
  mock,
  result,
  byId,
  changed,
}: {
  mock: MockState;
  result: MockResult;
  byId: ReadonlyMap<string, Question>;
  changed: ReadonlySet<string>;
}) {
  const { courseId, questionIds } = mock.started;
  if (!isObjectiveCourse(courseId)) return null;
  return (
    <>
      <nav aria-label="On this page" className="text-sm">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {[
            ['#marks', 'Marks'],
            ['#practise', 'What to practise'],
            ['#time', 'Time'],
            ['#coach', 'Answer or skip?'],
            ['#script', 'Marked script'],
          ].map(([href, label]) => (
            <li key={href}>
              <a href={href} className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <MarksByChapter courseId={courseId} result={result} />
      <WhatToPractise courseId={courseId} result={result} />
      <TimeReport courseId={courseId} result={result} />
      <Coach mock={mock} result={result} />
      <MarkedScript questionIds={questionIds} result={result} byId={byId} changed={changed} />
    </>
  );
}
