'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { paperNumber } from '@/content/exams';
import { topicOfAttempt } from '@/learning/conceptKey';
import { CONFIG } from '@/learning/config';
import { loadTopic, TopicLoadError, type LoadedTopic } from '@/learning/load';
import { mockResult, mockStates, rebuildMockQuestions, remainingMs, type MockState } from '@/learning/mockState';
import { Button } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { paperLine } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { LoadingState } from '@/ui/store/StoreGate';
import { useSnapshot } from '@/ui/store/StoreProvider';
import { mockKindTitle, paperTimeText } from './mockTitles';
import { markText } from './resultFigures';

/** The exam's pass line as a percentage of the marks, drawn on the trend. */
const PASS_PERCENT = Math.round(CONFIG.mock.passShare * 100);

/** A handed-in mock paper's figures, as its result page works them out. */
interface PastPaper {
  mock: MockState;
  net: number;
  /** The questions scored (those that could still be rebuilt). */
  outOf: number;
  /** Net over `outOf` as a whole percentage; null when nothing could be scored. */
  percent: number | null;
  /** Right over answered as a whole percentage; null when nothing was answered. */
  accuracy: number | null;
  usedMs: number;
}

type Loaded = { status: 'loading' } | { status: 'error' } | { status: 'ready'; topics: LoadedTopic[] };

/**
 * The topics of every question of `mocks`, loaded once for each set of topics; a topic gone from the
 * app is left out. A new set of topics (another paper handed in) is loading again until it lands.
 */
function useTopicsOf(mocks: readonly MockState[]): { loaded: Loaded; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const key = [...new Set(mocks.flatMap((m) => m.started.questionIds.flatMap((id) => topicOfAttempt({ questionId: id }) ?? [])))].sort().join(' ');
  const request = `${attempt}|${key}`;
  // What landed, and for which request: one for an earlier request counts as still loading.
  const [landed, setLanded] = useState<{ request: string; loaded: Loaded } | null>(null);

  useEffect(() => {
    let live = true;
    const ids = key === '' ? [] : key.split(' ');
    Promise.all(
      ids.map((id) =>
        loadTopic(id).catch((error: unknown): LoadedTopic | null => {
          if (error instanceof TopicLoadError) throw error;
          return null;
        }),
      ),
    ).then(
      (topics) => {
        if (live) setLanded({ request, loaded: { status: 'ready', topics: topics.flatMap((t) => (t ? [t] : [])) } });
      },
      (error: unknown) => {
        console.error('Could not load the questions of past mock papers.', error);
        if (live) setLanded({ request, loaded: { status: 'error' } });
      },
    );
    return () => {
      live = false;
    };
  }, [key, request]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { loaded: landed?.request === request ? landed.loaded : { status: 'loading' }, retry };
}

function figuresOf(mock: MockState, topics: readonly LoadedTopic[]): PastPaper {
  const { questions } = rebuildMockQuestions(topics, mock.started.questionIds);
  const result = mockResult(mock, questions);
  const outOf = result.perQuestion.length;
  const answered = result.right + result.wrong;
  const { startedAt, deadline } = mock.started;
  return {
    mock,
    net: result.net,
    outOf,
    percent: outOf > 0 ? Math.round((result.net / outOf) * 100) : null,
    accuracy: answered > 0 ? Math.round((result.right / answered) * 100) : null,
    usedMs: deadline - startedAt - remainingMs(mock, mock.submitted?.at ?? deadline),
  };
}

const dateText = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * The handed-in mock papers of `courseIds`, newest first, each with its date, kind, net mark, out of,
 * accuracy and time used, opening its result; above each paper's list, the trend of its net mark over
 * its last papers. With more than one paper, each has its own heading.
 */
export default function MockHistory({ courseIds }: { courseIds: readonly ('Q' | 'E')[] }) {
  const { events } = useSnapshot();
  const papers = useMemo(() => mockStates(events).filter((m) => m.submitted !== null && (courseIds as readonly string[]).includes(m.started.courseId)), [events, courseIds]);
  const { loaded, retry } = useTopicsOf(papers);

  if (loaded.status === 'loading') return <LoadingState label="Marking your papers…" />;
  if (loaded.status === 'error') {
    return (
      <EmptyState level={3} title="Your past papers could not be marked" action={<Button onClick={retry}>Try again</Button>}>
        <p>Check your connection, then try again.</p>
      </EmptyState>
    );
  }
  const past = papers.map((m) => figuresOf(m, loaded.topics));
  return (
    <div className="flex flex-col gap-4">
      {courseIds.map((courseId) => (
        <PaperHistory key={courseId} courseId={courseId} past={past.filter((p) => p.mock.started.courseId === courseId)} titled={courseIds.length > 1} />
      ))}
    </div>
  );
}

function PaperHistory({ courseId, past, titled }: { courseId: 'Q' | 'E'; past: PastPaper[]; titled: boolean }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {titled ? (
        <h3 id={id} className="font-semibold">
          {paperLine(courseId)}
        </h3>
      ) : null}
      {past.length === 0 ? (
        <p className="text-muted">No Paper {paperNumber(courseId)} mocks handed in yet.</p>
      ) : (
        <>
          <Trend past={past} />
          <ol aria-labelledby={titled ? id : undefined} className="flex flex-col gap-2">
            {past.map((p) => (
              <PastPaperItem key={p.mock.started.mockId} paper={p} />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

function PastPaperItem({ paper }: { paper: PastPaper }) {
  const { mock, net, outOf, percent, accuracy, usedMs } = paper;
  const title = mockKindTitle(mock.started);
  const date = dateText(mock.started.startedAt);
  return (
    <li className="fl-card flex min-w-0 flex-col gap-0.5 p-3 break-words">
      <Link href={routes.mockResult(mock.started.mockId)} className="font-semibold text-accent underline-offset-4 hover:underline">
        {title}
        <span className="sr-only">, {date}</span>
      </Link>
      <p className="text-sm text-muted">
        {date}
        {mock.submitted?.reason === 'time' ? ' · handed in when time was up' : ''}
      </p>
      <p className="text-sm">
        Net {markText(net)} of {outOf}
        {percent === null ? '' : ` (${percent}%)`} · {accuracy === null ? 'No answers' : `Accuracy ${accuracy}%`} · Time used {paperTimeText(usedMs)}
      </p>
    </li>
  );
}

/**
 * The net mark of the paper's last papers as a percentage of each, oldest on the left, with the pass
 * line dashed and named. One series, so no legend; its accessible name gives every value, and the list
 * below it is the same figures as text.
 */
function Trend({ past }: { past: PastPaper[] }) {
  const captionId = useId();
  const points = past
    .filter((p): p is PastPaper & { percent: number } => p.percent !== null)
    .slice(0, CONFIG.mock.trendPapers)
    .reverse();
  if (points.length === 0) return null;

  const W = 320;
  const H = 170;
  const left = 44;
  /** Room on the right for the pass line's name, outside the plot, so the series never meets it. */
  const right = 62;
  const top = 20;
  const bottom = 14;
  const min = Math.min(0, ...points.map((p) => p.percent)) < 0 ? -25 : 0;
  const y = (v: number) => top + ((100 - v) / (100 - min)) * (H - top - bottom);
  const x = (i: number) => (points.length === 1 ? (left + W - right) / 2 : left + (i * (W - left - right)) / (points.length - 1));
  const ticks = [100, PASS_PERCENT, 0, ...(min < 0 ? [min] : [])];
  const values = points.map((p) => `${p.percent}%`).join(', ');
  const name = points.length === 1 ? `Net mark of the last paper: ${values}` : `Net mark of the last ${points.length} papers, oldest first: ${values}`;
  const last = points[points.length - 1] as PastPaper & { percent: number };

  return (
    <figure className="fl-card flex min-w-0 flex-col gap-2 p-3">
      <svg role="img" aria-label={name} aria-describedby={captionId} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-[560px]">
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={left}
              x2={W - right}
              y1={y(t)}
              y2={y(t)}
              className={t === PASS_PERCENT ? 'stroke-muted' : 'stroke-divider'}
              strokeWidth={1}
              strokeDasharray={t === PASS_PERCENT ? '4 3' : undefined}
            />
            <text x={left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="fill-muted text-[12px]">
              {t}%
            </text>
          </g>
        ))}
        <text x={W - right + 6} y={y(PASS_PERCENT)} dy="0.32em" className="fill-muted text-[12px]">
          pass line
        </text>
        {points.length > 1 ? (
          <polyline
            points={points.map((p, i) => `${x(i)},${y(p.percent)}`).join(' ')}
            fill="none"
            className="stroke-accent"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}
        {points.map((p, i) => (
          <circle key={p.mock.started.mockId} cx={x(i)} cy={y(p.percent)} r={4} className="fill-accent stroke-surface" strokeWidth={2}>
            <title>
              {dateText(p.mock.started.startedAt)}: {p.percent}%
            </title>
          </circle>
        ))}
        <text
          x={points.length === 1 ? x(0) : x(points.length - 1) - 8}
          y={y(last.percent) - 10}
          textAnchor={points.length === 1 ? 'middle' : 'end'}
          className="fill-fg text-[13px] font-semibold">
          {last.percent}%
        </text>
      </svg>
      <figcaption id={captionId} className="text-sm text-muted">
        Net mark as a share of each paper, oldest on the left. The dashed line is the pass line ({PASS_PERCENT}%).
      </figcaption>
    </figure>
  );
}
