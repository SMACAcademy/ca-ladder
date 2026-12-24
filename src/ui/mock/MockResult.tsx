'use client';

import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { roundTo } from '@/engine/math/money';
import { CONFIG } from '@/learning/config';
import { mockResult, mockStates, type MockState } from '@/learning/mockState';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { paperLine } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useSnapshot } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { mockCrumbs, mockKindTitle } from './mockTitles';
import { markText as mark } from './resultFigures';
import { useMockQuestions } from './useMockQuestions';

/** The marks by chapter, time report, coach and marked script: loaded apart, after the headline. */
const ResultDetails = lazy(() => import('./resultBodies').then((m) => ({ default: m.ResultDetails })));
/** The whole result of a paper with written answers. */
const WrittenResult = lazy(() => import('./resultBodies').then((m) => ({ default: m.WrittenResult })));

/** "−1" or "−0.25": the marks lost to wrong answers. */
const lost = (wrong: number) => `−${roundTo(wrong * 0.25, 2)}`;

/**
 * The pass line of a full paper (40 of 100), or of a practice paper (the same share of its marks),
 * and how far the net mark is from it. Other kinds of paper have none.
 */
function PassLine({ mock, net, counted }: { mock: MockState; net: number; counted: number }) {
  if (mock.started.kind !== 'full' || counted === 0) return null;
  const line = roundTo(CONFIG.mock.passShare * counted, 2);
  const gap = roundTo(net - line, 2);
  return (
    <p>
      Pass line: {mark(line)} of {counted}
      {mock.started.isFull ? '' : ` (${Math.round(CONFIG.mock.passShare * 100)}% of the marks, as in the exam)`}.{' '}
      {gap >= 0 ? (gap === 0 ? 'You reached it exactly.' : `You are ${mark(gap)} above it.`) : `You are ${mark(-gap)} short of it.`}
    </p>
  );
}

/**
 * A handed-in mock paper: how it was handed in (submitted, or when time was up) and its net mark with
 * its parts. A paper still open offers the way back to it.
 */
export function MockResult({ mockId }: { mockId: string | null }) {
  const active = useRequiredLearner();
  const { events } = useSnapshot();
  const mock = useMemo(() => (mockId ? (mockStates(events).find((m) => m.started.mockId === mockId) ?? null) : null), [events, mockId]);

  if (!active) return <LoadingState label="Getting things ready…" />;
  if (!mock) return <ResultNotAvailable />;
  return <Result mock={mock} />;
}

function ResultNotAvailable() {
  usePageTitle('Mock result');
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Mock papers', href: routes.mocks }, { label: 'Result not found' }]} />
      <h1 className="text-xl font-bold leading-snug">Mock result</h1>
      <EmptyState title="This result is not available" action={<ButtonLink href={routes.home}>Go to home</ButtonLink>}>
        <p>The link may be out of date, or the paper belongs to another learner.</p>
      </EmptyState>
    </div>
  );
}

function Result({ mock }: { mock: MockState }) {
  const { started, submitted } = mock;
  const title = mockKindTitle(started);
  usePageTitle(`${title}: result`, paperLine(started.courseId));
  const { questions, retry } = useMockQuestions(started.mockId, started.questionIds);
  const heading = useRef<HTMLHeadingElement>(null);
  // The result is where a hand-in (by the learner or at time up) lands: focus starts at its heading.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  let body;
  if (!submitted) {
    body = (
      <EmptyState title="This paper is still open" action={<ButtonLink href={routes.mockRun(started.mockId)}>Back to the paper</ButtonLink>}>
        <p>The result is ready once the paper is submitted or its time is up.</p>
      </EmptyState>
    );
  } else if (questions.status === 'loading') {
    body = <LoadingState label="Marking the paper…" />;
  } else if (questions.status === 'error') {
    body = (
      <EmptyState title="The result could not be worked out" action={<Button onClick={retry}>Try again</Button>}>
        <p>Your answers are saved. Check your connection, then try again.</p>
      </EmptyState>
    );
  } else if (started.paper) {
    body = (
      <Suspense fallback={<LoadingState label="Marking the paper…" />}>
        <WrittenResult mock={mock} byId={questions.byId} cases={questions.cases} />
      </Suspense>
    );
  } else {
    const result = mockResult(mock, [...questions.byId.values()]);
    const counted = result.perQuestion.length;
    body = (
      <>
        <section aria-label="Your mark" className="fl-card flex flex-col gap-2 p-4">
          <p className="text-sm font-semibold text-muted">{submitted.reason === 'time' ? 'Time up: the paper was handed in when the clock reached 0.' : 'Submitted.'}</p>
          <p className="text-2xl font-bold">
            {mark(result.net)} of {counted}
          </p>
          <p>
            {result.right} right, {result.wrong} wrong ({result.wrong > 0 ? lost(result.wrong) : '0'}), {result.skipped} skipped: {mark(result.net)} of {counted}
          </p>
          <PassLine mock={mock} net={result.net} counted={counted} />
          {result.unavailable.length > 0 ? (
            <p className="text-sm text-muted">
              {result.unavailable.length} {result.unavailable.length === 1 ? 'question has' : 'questions have'} changed since the paper was set and{' '}
              {result.unavailable.length === 1 ? 'is' : 'are'} not scored.
            </p>
          ) : null}
        </section>
        <Suspense fallback={<LoadingState label="Getting the detail ready…" />}>
          <ResultDetails mock={mock} result={result} byId={questions.byId} changed={questions.changed} />
        </Suspense>
      </>
    );
  }

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <Breadcrumbs items={mockCrumbs(started, `${title}: result`)} />
      <h1 ref={heading} tabIndex={-1} className="text-xl font-bold leading-snug focus:outline-none">
        {title}: result
      </h1>
      {body}
    </div>
  );
}
