'use client';

import Link from 'next/link';
import { useCallback, useRef, useState } from 'react';
import type { LessonBlock, TopicPack } from '@/content/types';
import { XP } from '@/learning/xp';
import { eventForCheck, eventsForReadingLevel } from '@/play/completion';
import type { Learner, Store } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { useToast } from '@/ui/components/Toast';
import type { OutlineTopic } from '@/ui/outline';
import { nextOpenLevel } from '@/ui/play/nextLevel';
import { RunComplete } from '@/ui/play/RunComplete';
import { SaveAlert } from '@/ui/play/SaveAlert';
import { useEventSaver } from '@/ui/play/useEventSaver';
import { routes } from '@/ui/routes';
import { useProgress, useSettings } from '@/ui/store/StoreProvider';
import { BlockCheck } from './BlockCheck';
import { BlockDiagram } from './BlockDiagram';
import { BlockExample } from './BlockExample';
import { BlockSteps } from './BlockSteps';
import { BlockTable } from './BlockTable';
import { BlockText } from './BlockText';
import { BlockWhy } from './BlockWhy';

export interface LessonViewProps {
  pack: TopicPack;
  topic: OutlineTopic;
  levelId: string;
  levelTitle: string;
  learner: Learner;
  store: Store;
  /** Fixed when the lesson opens. */
  sessionId: string;
  alreadyPassed: boolean;
  /** Starts the lesson again from the top. */
  onAgain: () => void;
}

type ReadingBlock = Exclude<LessonBlock, { type: 'check' }>;

function Block({ block }: { block: ReadingBlock }) {
  switch (block.type) {
    case 'text':
      return <BlockText md={block.md} />;
    case 'example':
      return <BlockExample title={block.title} md={block.md} {...(block.table ? { table: block.table } : {})} />;
    case 'steps':
      return <BlockSteps title={block.title} steps={block.steps} />;
    case 'table':
      return <BlockTable table={block.table} />;
    case 'diagram':
      return <BlockDiagram svg={block.svg} alt={block.alt} />;
    case 'why':
      return <BlockWhy md={block.md} />;
  }
}

/**
 * A lesson: the pack's blocks in order, then Finish. Checks are answered in place and each right
 * answer earns xp once; they never gate finishing. Finishing writes the level result (see
 * eventsForReadingLevel) in one call.
 */
export function LessonView({ pack, topic, levelId, levelTitle, learner, store, sessionId, alreadyPassed, onAgain }: LessonViewProps) {
  const toast = useToast();
  const progress = useProgress();
  const { unlockAll } = useSettings();
  const saver = useEventSaver({
    store,
    learner,
    onError: (retry) => toast.show('Your progress could not be saved on this device.', 'error', { label: 'Retry', onClick: retry }),
  });
  const [finished, setFinished] = useState(false);
  /** Checks answered right, by block index: each earns xp once. */
  const rewarded = useRef(new Set<number>());
  const [checkXp, setCheckXp] = useState(0);

  const checkAt = pack.lesson.flatMap((b, i) => (b.type === 'check' ? [i] : []));

  const onCorrect = useCallback(
    (index: number) => {
      if (alreadyPassed || rewarded.current.has(index)) return;
      rewarded.current.add(index);
      setCheckXp((n) => n + XP.answer);
      saver.save([eventForCheck(learner, Date.now())]);
    },
    [alreadyPassed, learner, saver],
  );

  const finish = useCallback(() => {
    setFinished(true);
    saver.save(eventsForReadingLevel({ learner, levelId, sessionId, alreadyPassed, at: Date.now() }));
  }, [alreadyPassed, learner, levelId, saver, sessionId]);

  if (finished) {
    const next = progress ? nextOpenLevel(topic.levels, levelId, progress, true, unlockAll) : null;
    return (
      <div className="flex flex-col gap-4">
        <h1 className="sr-only">{levelTitle}</h1>
        <RunComplete
          title="Lesson complete"
          star
          summary="You have read the lesson."
          xpEarned={checkXp + (alreadyPassed ? 0 : XP.levelPass) + saver.bonusXp}
          saveStatus={saver.status}
          onRetrySave={saver.retry}
        >
          {next && saver.status === 'saved' ? (
            <ButtonLink href={routes.play(next)} block>
              Next level
            </ButtonLink>
          ) : null}
          <Button variant={next ? 'secondary' : 'primary'} block onClick={onAgain} disabled={saver.status !== 'saved'}>
            Read it again
          </Button>
          <ButtonLink href={routes.topic(topic.id)} variant="ghost" block>
            Back to topic
          </ButtonLink>
        </RunComplete>
      </div>
    );
  }

  return (
    <article className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-col gap-2">
        <Link
          href={routes.topic(topic.id)}
          className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 lg:hidden"
        >
          Back to {topic.title}
        </Link>
        <h1 className="text-xl font-bold leading-snug">{levelTitle}</h1>
        <SaveAlert status={saver.status} onRetry={saver.retry} message="Some of your progress is not saved yet. It is kept here until saving works." />
      </header>

      {pack.lesson.map((block, i) => {
        if (block.type !== 'check') return <Block key={i} block={block} />;
        return (
          <BlockCheck
            key={i}
            question={block.question}
            heading={`Quick check ${checkAt.indexOf(i) + 1} of ${checkAt.length}`}
            xpOnCorrect={!alreadyPassed}
            onCorrect={() => onCorrect(i)}
          />
        );
      })}

      <div className="flex flex-col gap-2 border-t border-divider pt-4">
        <Button block onClick={finish}>
          Finish lesson
        </Button>
        <p className="text-center text-sm text-muted">The quick checks are for practice; you can finish without them.</p>
      </div>
    </article>
  );
}
