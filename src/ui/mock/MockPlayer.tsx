'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import type { Question } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { mockClock } from '@/learning/mockClock';
import { mockStates, remainingMs, type MockState } from '@/learning/mockState';
import { unansweredIn } from '@/learning/paperMarks';
import type { Learner, Store } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { Sheet } from '@/ui/components/Sheet';
import { typingInto } from '@/ui/components/typingInto';
import { useMediaQuery } from '@/ui/components/useMediaQuery';
import { QuestionFrame } from '@/ui/play/QuestionFrame';
import { McqInput } from '@/ui/question/McqInput';
import { paperLine } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { Breadcrumbs, type Crumb } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useRefresh, useSnapshot, useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { MockClock } from './MockClock';
import { mockCrumbs, mockKindTitle } from './mockTitles';
import { questionLabels } from './paperLabels';
import { inFilter, paletteState, type PaletteFilter, type PaletteState } from './paletteState';
import { QuestionPalette } from './QuestionPalette';
import { stintMadeAt } from './stint';
import { SubmitSheet } from './SubmitSheet';
import { useMockQuestions, type MockQuestions } from './useMockQuestions';
import { CaseText, WriteOnPaper, WrittenRule } from './WrittenParts';

/** One question's answer as the player holds it; stored (debounced) as a `mock_answer`. */
interface LocalAnswer {
  /** The option chosen, or 'done' for a written answer finished on paper. */
  option: string | null;
  marked: boolean;
  msSpent: number;
}

/** The parts of an answer the learner can change; only those changed here are stored with the time. */
type Choice = 'option' | 'marked';

const NO_ANSWER: LocalAnswer = { option: null, marked: false, msSpent: 0 };

/** Option keys: A to D, or 1 to 4. */
const OPTION_KEYS: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };

type MockActions = typeof import('@/ui/store/mockActions');

/** Monotonic time for the time spent on a question: a change to the device clock does not move it. */
const monotonic = () => performance.now();

/** The paper's reading column (about 760 px), with the palette beside it from 1024 px. */
function PaperFrame({ crumbs, children }: { crumbs: Crumb[]; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4 lg:max-w-[calc(760px+20rem)]">
      <Breadcrumbs items={crumbs} />
      {children}
    </div>
  );
}

/** The bar that stays in view on a phone: the clock first, then whatever the paper adds. */
function PaperBar({ remaining, children }: { remaining: number; children?: ReactNode }) {
  return (
    <div className="fl-glass sticky top-0 z-10 -mx-4 flex items-center gap-2 border-b border-divider px-4 py-2 lg:top-(--topbar-h) lg:mx-0 lg:rounded-card lg:border">
      <MockClock remainingMs={remaining} />
      {children}
    </div>
  );
}

/**
 * Sits one mock paper: one question at a time with no feedback, a palette, mark for review, and a
 * clock read from the paper's deadline that nothing pauses. At 0 the paper is handed in for time and
 * its result opens; a paper already handed in opens its result straight away.
 */
export function MockPlayer({ mockId }: { mockId: string | null }) {
  const active = useRequiredLearner();
  const { events } = useSnapshot();
  const router = useRouter();
  const mock = useMemo(() => (mockId ? (mockStates(events).find((m) => m.started.mockId === mockId) ?? null) : null), [events, mockId]);
  const submitted = mock?.submitted != null;

  useEffect(() => {
    if (mockId && submitted) router.replace(routes.mockResult(mockId));
  }, [mockId, submitted, router]);

  if (!active) return <LoadingState label="Getting things ready…" />;
  if (!mock) return <NotAvailable />;
  if (submitted) return <LoadingState label="Opening the result…" />;
  return <Paper key={mock.started.mockId} mock={mock} learner={active.learner} />;
}

function NotAvailable() {
  usePageTitle('Mock paper');
  return (
    <PaperFrame crumbs={[{ label: 'Mock papers', href: routes.mocks }, { label: 'Paper not found' }]}>
      <h1 className="text-xl font-bold leading-snug">Mock paper</h1>
      <EmptyState title="This paper is not available" action={<ButtonLink href={routes.home}>Go to home</ButtonLink>}>
        <p>The link may be out of date, or the paper belongs to another learner.</p>
      </EmptyState>
    </PaperFrame>
  );
}

/** The paper's clock: the time now by the mock clock (never before the latest event), read again every second, at the deadline and when the page is shown. */
function usePaperClock(mock: MockState): { remaining: number; readNow: () => number } {
  const { events } = useSnapshot();
  const { deadline } = mock.started;
  const latestAt = useMemo(() => events.reduce((max, e) => (Number.isFinite(e.at) ? Math.max(max, e.at) : max), 0), [events]);
  const latestRef = useRef(latestAt);
  useEffect(() => {
    latestRef.current = latestAt;
  }, [latestAt]);
  const readNow = useCallback(() => Math.max(mockClock.now(), latestRef.current), []);
  const [now, setNow] = useState(() => Math.max(mockClock.now(), latestAt));
  const tick = useCallback(() => setNow(readNow()), [readNow]);

  // Nothing counts down here, so nothing can pause it: each reading is the deadline less the time now.
  useEffect(() => {
    const interval = setInterval(tick, 1000);
    // Read again the moment the deadline comes, not up to a second later.
    const atDeadline = setTimeout(tick, Math.max(0, deadline - readNow()) + 1);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      clearTimeout(atDeadline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [tick, readNow, deadline]);

  return { remaining: remainingMs(mock, now), readNow };
}

/** Stores every change of the paper and waits for the writes; true when nothing is left unsaved. */
type Flush = () => Promise<boolean>;

type HandInState = 'idle' | 'submitting' | 'failed';

/** Loads the paper's questions and keeps its clock (shown, and handing in at 0, even while they load). */
function Paper({ mock, learner }: { mock: MockState; learner: Learner }) {
  const { started } = mock;
  const title = mockKindTitle(started);
  usePageTitle(title, paperLine(started.courseId));
  const { questions, retry } = useMockQuestions(started.mockId, started.questionIds);
  const crumbs = mockCrumbs(started);
  const store: Store = useStore();
  const refresh = useRefresh();
  const router = useRouter();
  const { remaining, readNow } = usePaperClock(mock);

  // The mock actions read and write the log; they are loaded with the paper, never with the app's shell.
  const [actions] = useState<Promise<MockActions>>(() => {
    const loading = import('@/ui/store/mockActions');
    // A failed load is reported where the actions are used (a save or the hand-in); it is never left unhandled.
    loading.catch((error: unknown) => console.error('Could not load the mock paper code.', error));
    return loading;
  });

  /** The run's way to store everything before the hand-in; nothing to store while the questions load. */
  const flush = useRef<Flush>(async () => true);
  const [handIn, setHandIn] = useState<HandInState>('idle');
  const handingIn = useRef(false);

  /** Stores every change, waits for the writes, then hands the paper in and opens its result. */
  const submit = useCallback(
    async (reason: 'submit' | 'time') => {
      if (handingIn.current) return;
      handingIn.current = true;
      setHandIn('submitting');
      try {
        const stored = await flush.current();
        if (!stored && reason === 'submit') throw new Error('An answer could not be saved');
        const m = await actions;
        await m.submitMock(store, learner, started.mockId, reason);
        await refresh();
        router.replace(routes.mockResult(started.mockId));
      } catch (error) {
        console.error('Could not hand in the mock paper.', error);
        handingIn.current = false;
        setHandIn('failed');
      }
    },
    [actions, store, learner, started.mockId, refresh, router],
  );

  const timeUp = remaining <= 0;
  useEffect(() => {
    if (timeUp) void submit('time');
  }, [timeUp, submit]);

  const failedAlert =
    handIn === 'failed' ? (
      <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger px-3 py-2 text-sm">
        <p className="min-w-0 flex-1">The paper could not be handed in just now. Your answers are kept.</p>
        <Button variant="secondary" onClick={() => void submit(timeUp ? 'time' : 'submit')}>
          Try again
        </Button>
      </div>
    ) : null;
  const status = handIn === 'submitting' ? <p role="status" className="text-sm text-muted">{timeUp ? 'Time up. Handing in the paper…' : 'Handing in the paper…'}</p> : null;

  if (questions.status !== 'ready') {
    return (
      <PaperFrame crumbs={crumbs}>
        <h1 className="text-xl font-bold leading-snug">{title}</h1>
        <PaperBar remaining={remaining} />
        {failedAlert}
        {status}
        {questions.status === 'loading' ? (
          <LoadingState label="Getting the paper ready…" />
        ) : (
          <EmptyState title="The paper could not be opened" action={<Button onClick={retry}>Try again</Button>}>
            <p>The clock is still running. Check your connection, then try again.</p>
          </EmptyState>
        )}
      </PaperFrame>
    );
  }
  return (
    <PaperFrame crumbs={crumbs}>
      <PaperRun
        mock={mock}
        title={title}
        questions={questions}
        learner={learner}
        actions={actions}
        remaining={remaining}
        readNow={readNow}
        flushRef={flush}
        handIn={handIn}
        submit={submit}
        failedAlert={failedAlert}
        status={status}
      />
    </PaperFrame>
  );
}

function PaperRun({
  mock,
  title,
  questions,
  learner,
  actions,
  remaining,
  readNow,
  flushRef,
  handIn,
  submit,
  failedAlert,
  status,
}: {
  mock: MockState;
  title: string;
  questions: Extract<MockQuestions, { status: 'ready' }>;
  learner: Learner;
  actions: Promise<MockActions>;
  remaining: number;
  readNow: () => number;
  flushRef: MutableRefObject<Flush>;
  handIn: HandInState;
  submit: (reason: 'submit' | 'time') => Promise<void>;
  failedAlert: ReactNode;
  status: ReactNode;
}) {
  const { started } = mock;
  const ids = started.questionIds;
  const total = ids.length;
  const { paper } = started;
  const labels = useMemo(() => questionLabels(started), [started]);
  const store: Store = useStore();
  const wide = useMediaQuery('(min-width: 64rem)');

  // Answers live here and show at once; each change is stored a moment later (see `save`).
  const [answers, setAnswers] = useState<Record<string, LocalAnswer>>(() =>
    Object.fromEntries(Object.entries(mock.answers).map(([id, a]) => [id, { option: a.option, marked: a.marked, msSpent: a.msSpent }])),
  );
  /** The same answers, for the handlers and timers; `patch` changes both together. */
  const answersRef = useRef(answers);
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set([...Object.keys(mock.answers), ...ids.slice(0, 1)]));
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteFocus, setPaletteFocus] = useState(0);
  const [filter, setFilter] = useState<PaletteFilter>('all');
  const [submitOpen, setSubmitOpen] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  /** An answer was tried after the deadline: it is refused, and said so. */
  const [late, setLate] = useState(false);

  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  /** Questions changed and not yet stored. */
  const dirty = useRef(new Set<string>());
  /**
   * The option and mark changed here and not yet stored, by question. A question left out had only its
   * time changed: its option and mark are not sent, so the stored ones (perhaps chosen in another tab
   * since this one opened) stay.
   */
  const chosen = useRef(new Map<string, Set<Choice>>());
  /** Writes started and not yet settled. */
  const pending = useRef(new Set<Promise<void>>());
  /** When (by the mock clock) each question was last changed: a change made in time counts even if written a moment late. */
  const changedAt = useRef(new Map<string, number>());
  /** The question on screen and when it was shown (monotonic, and by the mock clock); null while the page is hidden. */
  const stint = useRef<{ id: string; since: number; begunAt: number } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);

  const patch = useCallback((id: string, change: Partial<LocalAnswer>) => {
    answersRef.current = { ...answersRef.current, [id]: { ...(answersRef.current[id] ?? NO_ANSWER), ...change } };
    setAnswers(answersRef.current);
  }, []);

  /** Stores the question's answer as it stands now, if it changed since it was last stored. */
  const save = useCallback(
    (id: string) => {
      const timer = timers.current.get(id);
      if (timer !== undefined) clearTimeout(timer);
      timers.current.delete(id);
      if (!dirty.current.has(id)) return;
      dirty.current.delete(id);
      const a = answersRef.current[id] ?? NO_ANSWER;
      const fields = chosen.current.get(id) ?? new Set<Choice>();
      chosen.current.delete(id);
      const change = {
        questionId: id,
        ...(fields.has('option') ? { option: a.option } : {}),
        ...(fields.has('marked') ? { marked: a.marked } : {}),
        msSpent: Math.round(a.msSpent),
      };
      const madeAt = changedAt.current.get(id);
      const write: Promise<void> = actions
        .then((m) => m.answerMock(store, learner, started.mockId, change, madeAt === undefined ? {} : { madeAt }))
        .then(
          () => {
            if (dirty.current.size === 0) setSaveFailed(false);
          },
          (error: unknown) => {
            console.error('Could not save an answer of the mock paper.', error);
            dirty.current.add(id);
            chosen.current.set(id, new Set([...fields, ...(chosen.current.get(id) ?? [])]));
            setSaveFailed(true);
          },
        )
        .finally(() => {
          pending.current.delete(write);
        });
      pending.current.add(write);
    },
    [actions, store, learner, started.mockId],
  );

  /** Stores the change of `choice` `CONFIG.mock.saveDelayMs` after the last change to the question (sooner right at the end). */
  const saveSoon = useCallback(
    (id: string, choice: Choice) => {
      dirty.current.add(id);
      chosen.current.set(id, new Set([...(chosen.current.get(id) ?? []), choice]));
      changedAt.current.set(id, readNow());
      const timer = timers.current.get(id);
      if (timer !== undefined) clearTimeout(timer);
      const delay = Math.max(0, Math.min(CONFIG.mock.saveDelayMs, started.deadline - readNow() - 500));
      timers.current.set(
        id,
        setTimeout(() => save(id), delay),
      );
    },
    [save, started.deadline, readNow],
  );

  const saveAll = useCallback(() => {
    for (const id of new Set([...dirty.current, ...timers.current.keys()])) save(id);
  }, [save]);

  /** Adds the time the question on screen has been shown to its time spent. */
  const endStint = useCallback(() => {
    const s = stint.current;
    if (!s) return;
    stint.current = null;
    const spent = Math.max(0, monotonic() - s.since);
    if (spent <= 0) return;
    patch(s.id, { msSpent: (answersRef.current[s.id]?.msSpent ?? 0) + spent });
    // A change still waiting to be stored keeps its time: the time spent rides along with it. A stint
    // begun in time and ended after the deadline (time up) is dated at the deadline, so its time counts.
    if (!dirty.current.has(s.id)) changedAt.current.set(s.id, stintMadeAt(s.begunAt, readNow(), started.deadline));
    dirty.current.add(s.id);
  }, [patch, readNow, started.deadline]);

  const beginStint = useCallback(
    (id: string) => {
      stint.current = document.visibilityState === 'hidden' ? null : { id, since: monotonic(), begunAt: readNow() };
    },
    [readNow],
  );

  // The hand-in stores everything first, and waits for it.
  useEffect(() => {
    flushRef.current = async () => {
      endStint();
      saveAll();
      await Promise.allSettled([...pending.current]);
      if (dirty.current.size > 0) {
        // A write failed: try once more.
        saveAll();
        await Promise.allSettled([...pending.current]);
      }
      return dirty.current.size === 0;
    };
    return () => {
      flushRef.current = async () => true;
    };
  }, [flushRef, endStint, saveAll]);

  // A failed hand-in leaves the paper open: time on the question counts again.
  useEffect(() => {
    if (handIn === 'failed' && !stint.current) beginStint(ids[indexRef.current] as string);
  }, [handIn, beginStint, ids]);

  const go = useCallback(
    (target: number) => {
      const from = indexRef.current;
      if (target < 0 || target >= total || target === from) return;
      endStint();
      save(ids[from] as string);
      indexRef.current = target;
      setIndex(target);
      setLate(false);
      const id = ids[target] as string;
      setSeen((s) => (s.has(id) ? s : new Set([...s, id])));
      beginStint(id);
    },
    [total, ids, endStint, save, beginStint],
  );

  // Time on a question counts while the page is shown; hiding or leaving the page stores everything at once.
  useEffect(() => {
    beginStint(ids[indexRef.current] as string);
    const away = () => {
      endStint();
      saveAll();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') away();
      else if (!stint.current) beginStint(ids[indexRef.current] as string);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', away);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', away);
      // Leaving the page keeps the paper open; what was changed is still stored.
      away();
    };
  }, [ids, beginStint, endStint, saveAll]);

  // Closing the page asks first only while a change is not stored yet.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current.size === 0 && pending.current.size === 0) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const timeUp = remaining <= 0;
  const id = ids[index] as string;
  const question: Question | undefined = questions.byId.get(id);
  const answer = answers[id] ?? NO_ANSWER;
  const answerable = question?.kind === 'mcq' || question?.kind === 'long';
  const label = labels[index];
  // The written part of a case study leans on the case its other questions stand on.
  const siblings = paper?.groups.find((g) => g.ids.includes(id))?.ids ?? [];
  const caseOf = [id, ...siblings].map((qid) => questions.cases.get(qid)).find((c) => c !== undefined);
  const caseId = caseOf?.id;

  // Focus follows the question. A question on another case than the last one opens at the case, which is read first.
  const lastCase = useRef<string | undefined>(undefined);
  useEffect(() => {
    const newCase = caseId !== undefined && caseId !== lastCase.current;
    lastCase.current = caseId;
    heading.current?.focus({ preventScroll: newCase });
    if (newCase) section.current?.scrollIntoView({ block: 'start' });
  }, [index, caseId]);
  const open = answerable && !timeUp && handIn !== 'submitting';

  /**
   * True when a change may be made now: the question can be answered and the deadline has not come by
   * the mock clock, read at this moment (the clock on screen may be up to a second behind).
   */
  const canChange = useCallback((): boolean => {
    if (!answerable || handIn === 'submitting') return false;
    if (readNow() >= started.deadline) {
      setLate(true);
      return false;
    }
    return true;
  }, [answerable, handIn, readNow, started.deadline]);

  const choose = useCallback(
    (option: string | null) => {
      if (!canChange()) return;
      patch(id, { option });
      saveSoon(id, 'option');
    },
    [canChange, id, patch, saveSoon],
  );
  const clear = () => choose(null);
  const toggleMark = useCallback(() => {
    if (!canChange()) return;
    patch(id, { marked: !(answersRef.current[id] ?? NO_ANSWER).marked });
    saveSoon(id, 'marked');
  }, [canChange, id, patch, saveSoon]);

  /** The questions that can be answered and scored (not changed or gone since the paper was set). */
  const scored = (qid: string) => {
    const kind = questions.byId.get(qid)?.kind;
    return kind === 'mcq' || kind === 'long';
  };
  const states: PaletteState[] = ids.map((qid) => {
    const a = answers[qid];
    return paletteState({ answered: scored(qid) && (a?.option ?? null) !== null, marked: a?.marked ?? false, seen: seen.has(qid) });
  });
  const answeredCount = states.filter((s) => s === 'answered' || s === 'answered-marked').length;
  const markedCount = states.filter((s) => s === 'marked' || s === 'answered-marked').length;
  const notScored = ids.filter((qid) => !scored(qid)).length;
  const isAnswered = (qid: string) => scored(qid) && (answers[qid]?.option ?? null) !== null;
  /** What is still to be answered. A paper with a choice wants only as many of its written questions as it asks for. */
  const unanswered = paper ? unansweredIn({ questionIds: ids.filter(scored), paper }, isAnswered) : total - notScored - answeredCount;

  /** P: the palette, at the question on screen (a filter that hides it is cleared). */
  const openPalette = () => {
    if (!wide) {
      setPaletteOpen(true);
      return;
    }
    const state = states[index];
    if (state && !inFilter(state, filter)) setFilter('all');
    setPaletteFocus((n) => n + 1);
  };

  // The paper's keys: A–D or 1–4 choose, M marks, ← and → move, P opens the palette, S opens submit.
  // Ignored while typing, with a modifier held, or while a sheet is open.
  const keysRef = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    keysRef.current = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (typingInto(e.target) || document.querySelector('dialog[open]')) return;
      const key = e.key.toLowerCase();
      const option = OPTION_KEYS[key];
      if (option !== undefined) {
        const picked = question?.kind === 'mcq' ? question.options[option] : undefined;
        if (!picked) return;
        choose(picked.id);
      } else if (key === 'm') toggleMark();
      else if (key === 'arrowleft') go(index - 1);
      else if (key === 'arrowright') go(index + 1);
      else if (key === 'p') openPalette();
      else if (key === 's') setSubmitOpen(true);
      else return;
      e.preventDefault();
    };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keysRef.current(e);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);


  const palette = (
    <QuestionPalette
      states={states}
      labels={labels}
      current={index}
      filter={filter}
      onFilter={setFilter}
      focusRequest={paletteFocus}
      onChoose={(i) => {
        setPaletteOpen(false);
        go(i);
      }}
    />
  );

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-1 flex-col gap-4 lg:max-w-[760px]">
        <h1 className="text-xl font-bold leading-snug">{title}</h1>
        {/* The bar stays in view on a phone: the clock, where the learner is, the palette and submit. */}
        <PaperBar remaining={remaining}>
          <span className="mr-auto min-w-0 text-sm text-muted">
            {answeredCount}
            {/* A paper with a choice is never answered in full, so its count stands alone. */}
            {paper ? null : (
              <>
                <span className="hidden sm:inline"> of </span>
                <span aria-hidden="true" className="sm:hidden">
                  /
                </span>
                <span className="sr-only sm:hidden"> of </span>
                {total}
              </>
            )}
            <span className={paper ? '' : 'sr-only sm:not-sr-only'}> answered</span>
          </span>
          <div className="flex shrink-0 gap-2">
            <Button variant="secondary" className="px-3 lg:hidden" onClick={() => setPaletteOpen(true)}>
              Questions
            </Button>
            <Button className="px-3" onClick={() => setSubmitOpen(true)}>
              Submit
            </Button>
          </div>
        </PaperBar>
        {saveFailed ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger px-3 py-2 text-sm">
            <p className="min-w-0 flex-1">An answer is not saved yet. It is kept here until saving works.</p>
            <Button variant="secondary" onClick={saveAll}>
              Retry
            </Button>
          </div>
        ) : null}
        {submitOpen ? null : failedAlert}
        {status}

        <section ref={section} aria-labelledby="mock-question" className="fl-card flex scroll-mt-36 flex-col gap-4 p-4">
          {paper ? <WrittenRule paper={paper} questionId={id} isAnswered={isAnswered} /> : null}
          {caseOf ? <CaseText key={caseOf.id} question={caseOf} /> : null}
          {question ? (
            <QuestionFrame question={question} heading={paper && label ? label.name : `Question ${index + 1} of ${total}`} headingRef={heading} headingId="mock-question">
              {question.kind === 'mcq' ? (
                <McqInput
                  key={id}
                  question={question}
                  draft={{ kind: 'mcq', option: question.options.find((o) => o.id === answer.option)?.id ?? null }}
                  onChange={(d) => {
                    if (d.option) choose(d.option);
                  }}
                  arrows="focus"
                  markCorrect={false}
                />
              ) : question.kind === 'long' ? (
                <WriteOnPaper key={id} done={answer.option !== null} disabled={!open} onChange={(done) => choose(done ? 'done' : null)} />
              ) : null}
            </QuestionFrame>
          ) : (
            <div className="flex flex-col gap-3">
              <h2 ref={heading} id="mock-question" tabIndex={-1} className="text-lg font-semibold focus:outline-none">
                {paper && label ? label.name : `Question ${index + 1} of ${total}`}
              </h2>
              <p className="text-muted">
                {questions.changed.has(id) ? 'This question has changed since the paper was set.' : 'This question is no longer available.'} It is not
                scored.
              </p>
            </div>
          )}
          {late ? (
            <p role="alert" className="rounded-xl border-l-4 border-danger px-3 py-2 text-sm font-semibold">
              Time is up. That answer was not saved.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" aria-pressed={answer.marked} disabled={!open} onClick={toggleMark}>
              Mark for review
            </Button>
            {question?.kind === 'long' ? null : (
              <Button variant="ghost" disabled={!open || answer.option === null} onClick={clear}>
                Clear answer
              </Button>
            )}
          </div>
        </section>

        <div className="flex items-center justify-between gap-2">
          <Button variant="secondary" disabled={index === 0} onClick={() => go(index - 1)}>
            Previous
          </Button>
          <Button variant="secondary" disabled={index === total - 1} onClick={() => go(index + 1)}>
            Next
          </Button>
        </div>
      </div>

      {wide ? (
        <aside aria-label="Question palette" className="fl-card flex w-80 shrink-0 flex-col gap-3 p-4 lg:sticky lg:top-[calc(var(--topbar-h)+1.5rem)]">
          <h2 className="font-semibold">Question palette</h2>
          {palette}
        </aside>
      ) : (
        <Sheet open={paletteOpen} onClose={() => setPaletteOpen(false)} title="Question palette">
          {palette}
        </Sheet>
      )}
      <SubmitSheet
        open={submitOpen}
        onClose={() => setSubmitOpen(false)}
        onSubmit={() => {
          void submit('submit');
        }}
        answered={answeredCount}
        marked={markedCount}
        unanswered={unanswered}
        notScored={notScored}
        submitting={handIn === 'submitting'}
        failed={handIn === 'failed'}
      />
    </div>
  );
}
