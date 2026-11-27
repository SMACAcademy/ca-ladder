'use client';

import Link from 'next/link';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type { Question, Response } from '@/content/types';
import type { Template } from '@/generators/api';
import type { MarathonAnswer } from '@/learning/marathon';
import { xpForAttempt } from '@/learning/xp';
import { marathonAnswers } from '@/play/marathonAnswers';
import { reduce, summary, type SessionState } from '@/play/session';
import { useCountdown } from '@/play/timer';
import type { Learner, MissTag, Store } from '@/storage';
import { Button } from '@/ui/components/Button';
import { useToast } from '@/ui/components/Toast';
import type { OutlineTopic } from '@/ui/outline';
import { MarathonResult } from '@/ui/practice/marathon/MarathonResult';
import { routes } from '@/ui/routes';
import { useProgress, useSettings } from '@/ui/store/StoreProvider';
import { useTheme } from '@/ui/theme/useTheme';
import { AnswerArea } from './AnswerArea';
import { Countdown } from './Countdown';
import { Feedback, spokenVerdict } from './Feedback';
import { LevelResult } from './LevelResult';
import { MarkChange, markChange, netText } from './negativeMarks';
import { nextOpenLevel } from './nextLevel';
import { PracticePanel } from './PracticePanel';
import { PracticeResult } from './PracticeResult';
import { QuestionFrame } from './QuestionFrame';
import { canTrySimilar, similarQuestion } from './similar';
import { chooseMissTag, type TagMap } from './tagChoice';
import { useSessionSaver } from './useSessionSaver';

/** A practice set with no fixed length (a marathon): more questions are asked for as the learner goes on. */
export interface EndlessRun {
  /** The next questions, given every answer so far; none when the scope has nothing left to serve. */
  nextBatch: (answered: MarathonAnswer[]) => Question[];
}

/**
 * What is being played: a ladder level (its result shows stars and the next level) or a practice
 * set (its result shows the score and xp only, with "Practise again" and a way back). A practice set
 * may be `endless` (no total, a Stop button, the next batch asked for when the last question of the
 * batch is answered) and `negative` (a running net score, Skip, and +1 / −¼ / 0 feedback).
 */
export type PlayerMode =
  | { kind: 'level'; topic: OutlineTopic; alreadyPassed: boolean; onRetryLevel: () => void }
  | {
      kind: 'practice';
      back: { href: string; label: string };
      practiceHref: string;
      onAgain: () => void;
      endless?: EndlessRun;
      negative?: boolean;
    };

export interface PlayerProps {
  initial: SessionState;
  /** Templates the questions may come from, for "Try a similar question". */
  templates: Template[];
  levelTitle: string;
  learner: Learner;
  store: Store;
  resumed: number;
  mode: PlayerMode;
}

/** Plays one run of a question level or practice set: question, feedback, next, and the result at the end. */
export function Player({ initial, templates, levelTitle, learner, store, resumed, mode }: PlayerProps) {
  const [state, dispatch] = useReducer(reduce, initial);
  useCountdown(state, dispatch);
  const toast = useToast();
  const settings = useSettings();
  const progress = useProgress();
  const { reducedMotion } = useTheme();
  const saver = useSessionSaver({
    state,
    store,
    learner,
    // A practice set earns no pass bonus.
    alreadyPassed: mode.kind === 'level' ? mode.alreadyPassed : true,
    resumed,
    progress,
    onError: (retry) => toast.show('Your answer could not be saved on this device.', 'error', { label: 'Retry', onClick: retry }),
  });

  const questionHeading = useRef<HTMLHeadingElement>(null);
  const feedbackHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const [similarFailed, setSimilarFailed] = useState<string | null>(null);
  const endless = mode.kind === 'practice' ? mode.endless : undefined;
  const negative = mode.kind === 'practice' && mode.negative === true;
  /** An endless run whose scope has nothing left to serve: the last question answered is the last. */
  const [exhausted, setExhausted] = useState(false);

  const { plan, index, phase } = state;
  const question = plan.questions[index];
  const total = plan.questions.length;
  const attempt = phase === 'feedback' ? state.attempts[state.attempts.length - 1] : undefined;

  // Focus follows the screen: the question heading, then the feedback heading, then the result.
  useEffect(() => {
    const target = phase === 'answering' ? questionHeading : phase === 'feedback' ? feedbackHeading : resultHeading;
    target.current?.focus();
  }, [index, phase]);

  /** The tag chosen for each answer of this run (the log keeps every choice; the latest counts). */
  const [tags, setTags] = useState<TagMap>({});
  const tagKey = state.attempts.length - 1;
  function chooseTag(questionId: string, key: number, tag: MissTag) {
    if (tags[key] === tag) return;
    void chooseMissTag({
      store,
      learner,
      sessionId: plan.sessionId,
      questionId,
      key,
      tag,
      previous: tags[key],
      setTags,
      onFailed: () =>
        toast.show('That choice could not be saved on this device.', 'error', { label: 'Try again', onClick: () => chooseTag(questionId, key, tag) }),
    });
  }

  const next = useCallback(() => dispatch({ type: 'next', now: Date.now() }), []);

  // Answers the question. In an endless run, when it is the last of the batch served, the next batch is
  // asked for right here (every answer so far is known, this one included) and added before the
  // feedback shows, so "Next" always has somewhere to go unless the scope has run out.
  function submitAnswer(response: Response) {
    const now = Date.now();
    const action = { type: 'answer', response, now } as const;
    dispatch(action);
    if (!endless || !question || index + 1 < total) return;
    // The answer as the reducer records it (a skip, or a late answer recorded as a timeout), every answer so far included.
    const batch = endless.nextBatch(marathonAnswers(reduce(state, action).attempts, plan.questions));
    if (batch.length === 0) setExhausted(true);
    else dispatch({ type: 'append', questions: batch, now });
  }

  const trySimilar = useCallback(
    (q: Question) => {
      const fresh = similarQuestion(q, templates);
      if (fresh) {
        setSimilarFailed(null);
        dispatch({ type: 'try_similar', question: fresh });
      } else {
        setSimilarFailed(q.id);
      }
    },
    [templates],
  );

  const practice = state.practice;
  const back = mode.kind === 'level' ? { href: routes.topic(mode.topic.id), label: `Back to ${mode.topic.title}` } : mode.back;
  // A practice result has its own "Back to practice"; a header link to the same place would repeat it.
  const showBack = !(phase === 'done' && mode.kind === 'practice' && mode.back.href === mode.practiceHref);
  // From 1024 px the breadcrumbs above lead to the topic (a level) and to Practice; a link anywhere else stays.
  const backInCrumbs = mode.kind === 'level' || back.href === routes.practice;
  const xpEarned = state.attempts.reduce((sum, a) => sum + xpForAttempt(a.result, a.hintsUsed, true), 0) + saver.bonusXp;
  const liveSummary =
    phase !== 'feedback' || !attempt
      ? ''
      : practice?.response && practice.result
        ? `Similar question: ${spokenVerdict(practice.response, practice.result)}`
        : spokenVerdict(attempt.response, attempt.result, negative ? markChange(attempt.response, attempt.result).spoken : undefined);
  const answeredCount = state.attempts.filter((a) => a.response.kind !== 'skip' && a.response.kind !== 'timeout').length;
  const rightCount = state.attempts.filter((a) => a.result.correct).length;
  const net = summary(state).netNegative ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          {showBack ? (
            <Link
              href={back.href}
              className={`inline-flex min-h-11 items-center text-sm font-medium text-accent underline underline-offset-4 ${backInCrumbs ? 'lg:hidden' : ''}`}
            >
              {back.label}
            </Link>
          ) : null}
          {phase === 'answering' && state.timer ? <Countdown key={index} remainingMs={state.timer.remainingMs} /> : null}
        </div>
        <h1 className="text-xl font-bold leading-snug">{levelTitle}</h1>
        {phase !== 'done' && endless ? (
          <div className="flex items-center justify-between gap-3">
            <p className="flex min-w-0 flex-wrap gap-x-4 text-sm">
              <span className="text-muted">{answeredCount} answered</span>
              {negative ? <span className="font-semibold">Net {netText(net)}</span> : null}
            </p>
            <Button variant="secondary" onClick={() => dispatch({ type: 'stop', now: Date.now() })}>
              Stop
            </Button>
          </div>
        ) : null}
        {phase !== 'done' && !endless ? (
          <div className="flex items-center gap-3">
            <div
              role="progressbar"
              aria-label="Questions answered"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={state.attempts.length}
              className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"
            >
              <div className="fl-fill h-full rounded-full" style={{ width: `${total ? (state.attempts.length / total) * 100 : 0}%` }} />
            </div>
            <span className="text-sm text-muted">
              {Math.min(index + 1, total)} / {total}
            </span>
          </div>
        ) : null}
        {saver.status === 'error' && phase !== 'done' ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-danger px-3 py-2 text-sm">
            <p className="min-w-0 flex-1">An answer is not saved yet. It is kept here until saving works.</p>
            <Button variant="secondary" onClick={saver.retry}>
              Retry
            </Button>
          </div>
        ) : null}
      </header>

      {question && phase !== 'done' ? (
        <QuestionFrame
          question={question}
          heading={endless ? `Question ${index + 1}` : `Question ${index + 1} of ${total}`}
          headingRef={questionHeading}
          stickyPrompt={phase === 'answering'}
        >
          {phase === 'answering' ? (
            <AnswerArea
              key={question.id}
              question={question}
              hintsOpen={state.hintsOpen}
              guided={plan.hintsOpen}
              allowSkip={(plan.levelKind === 'challenge' || negative) && question.kind === 'mcq'}
              {...(negative ? { skipLabel: 'Skip (no mark lost)' } : {})}
              onHint={() => dispatch({ type: 'hint', now: Date.now() })}
              onSubmit={submitAnswer}
            />
          ) : null}
          {/* Screen readers hear a one-line summary; the feedback itself is not live (inputs inside the
              practice question would otherwise be read out as they change). */}
          <p className="sr-only" aria-live="polite">
            {liveSummary}
          </p>
          {phase === 'feedback' && attempt ? (
            <div className="flex flex-col gap-4">
              <Feedback
                question={question}
                response={attempt.response}
                result={attempt.result}
                headingRef={feedbackHeading}
                missTag={{ value: tags[tagKey], onChoose: (tag) => chooseTag(question.id, tagKey, tag) }}
                marksLine={negative ? <MarkChange response={attempt.response} result={attempt.result} /> : undefined}
                actions={
                  <>
                    <Button onClick={next}>{index + 1 < total ? 'Next' : 'See your result'}</Button>
                    {canTrySimilar(question, templates) && !state.practice ? (
                      <Button variant="secondary" onClick={() => trySimilar(question)}>
                        Try a similar question
                      </Button>
                    ) : null}
                  </>
                }
              />
              {similarFailed === question.id ? <p className="text-sm text-muted">No similar question could be made just now.</p> : null}
              {state.practice ? (
                <PracticePanel
                  practice={state.practice}
                  onAnswer={(response) => dispatch({ type: 'practice_answer', response, now: Date.now() })}
                  onAnother={() => trySimilar(question)}
                  onNext={next}
                  isLast={index + 1 >= total}
                />
              ) : null}
            </div>
          ) : null}
        </QuestionFrame>
      ) : null}

      {phase === 'done' && mode.kind === 'level' ? (
        <LevelResult
          summary={summary(state)}
          passMark={plan.passMark}
          questionCount={total}
          xpEarned={xpEarned}
          topicId={mode.topic.id}
          nextLevelId={progress ? nextOpenLevel(mode.topic.levels, plan.levelId, progress, summary(state).passed, settings.unlockAll) : null}
          celebrate={settings.celebrations && !reducedMotion}
          saveStatus={saver.status}
          onRetrySave={saver.retry}
          onRetryLevel={mode.onRetryLevel}
          headingRef={resultHeading}
        />
      ) : null}
      {phase === 'done' && mode.kind === 'practice' && endless ? (
        <MarathonResult
          answered={answeredCount}
          correct={rightCount}
          net={net}
          negative={negative}
          exhausted={exhausted}
          xpEarned={xpEarned}
          saveStatus={saver.status}
          onRetrySave={saver.retry}
          onAgain={mode.onAgain}
          practiceHref={mode.practiceHref}
          headingRef={resultHeading}
          store={store}
          learner={learner}
          levelId={plan.levelId}
          sessionId={plan.sessionId}
        />
      ) : null}
      {phase === 'done' && mode.kind === 'practice' && !endless ? (
        <PracticeResult
          summary={summary(state)}
          correct={state.attempts.filter((a) => a.result.correct).length}
          questionCount={total}
          xpEarned={xpEarned}
          saveStatus={saver.status}
          onRetrySave={saver.retry}
          onAgain={mode.onAgain}
          practiceHref={mode.practiceHref}
          headingRef={resultHeading}
        />
      ) : null}
    </div>
  );
}
