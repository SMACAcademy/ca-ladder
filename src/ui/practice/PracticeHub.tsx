'use client';

import Link from 'next/link';
import { useId, useState, type ReactNode } from 'react';
import { examOf } from '@/content/exams';
import type { Progress } from '@/learning/progress';
import type { Learner } from '@/storage';
import { withBase } from '@/ui/basePath';
import { Icon, type IconName } from '@/ui/components/Icon';
import { courseTitle, paperLine, topicById } from '@/ui/outline';
import { LoadingState } from '@/ui/store/StoreGate';
import { needsFullLoad, routes } from '@/ui/routes';
import { usePageTitle } from '@/ui/shell/TopBar';
import { useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { useDailyState } from './daily/useDailyState';
import { practiceLinks } from './practiceLinks';
import { freshTopicIds } from './practiceTopics';

/** The title link of an open tile, stretched over the whole tile. */
const TITLE_LINK = "text-lg font-semibold leading-snug after:absolute after:inset-0 after:rounded-card after:content-['']";

/** The semantic hue of a way of practising: learning, reviewing, a challenge, or today's mission. */
type Hue = 'learn' | 'review' | 'challenge' | 'correct';

/**
 * One way to practise. Open tiles: the title is the link (named by its title alone, with the
 * description and what is waiting as its description) and it stretches over the whole tile, so
 * the tile is one tap target. With no `href`, a tile that cannot be opened yet. An open tile wears
 * its hue as a stripe and an icon badge.
 */
function Tile({
  title,
  description,
  status,
  href,
  hue,
  icon,
}: {
  title: string;
  description: string;
  status: ReactNode;
  href?: string;
  hue: Hue;
  icon: IconName;
}) {
  const id = useId();
  const rest = (
    <>
      <span id={`${id}-description`} className="text-sm text-muted">
        {description}
      </span>
      <span id={`${id}-status`} className="mt-auto pt-1 font-semibold">
        {status}
      </span>
    </>
  );
  const base = 'flex h-full min-h-28 min-w-0 flex-col gap-1 rounded-card border p-4 break-words';
  if (!href) {
    return (
      <li className={`${base} border-dashed border-control bg-surface-2 text-muted`}>
        <span className="mb-1 inline-flex size-9 items-center justify-center">
          <Icon name={icon} size={20} />
        </span>
        <span className="text-lg font-semibold leading-snug">{title}</span>
        {rest}
      </li>
    );
  }
  return (
    <li className={`fl-card fl-card-interactive fl-card-hued fl-hue-${hue} relative ${base} text-fg`}>
      <span className="fl-hue-badge mb-1">
        <Icon name={icon} size={20} />
      </span>
      {needsFullLoad(href) ? (
        // A static page outside the router: a plain link, so the browser loads it in full.
        <a href={withBase(href)} aria-describedby={`${id}-description ${id}-status`} className={TITLE_LINK}>
          {title}
        </a>
      ) : (
        <Link href={href} aria-describedby={`${id}-description ${id}-status`} className={TITLE_LINK}>
          {title}
        </Link>
      )}
      {rest}
    </li>
  );
}

/**
 * A choice of the "Focus on" row: a real radio button drawn as a chip, so the row is one tab stop
 * and the arrow keys move the choice. The chip shows the focus ring of its hidden radio.
 */
function FocusChip({ name, checked, onSelect, children }: { name: string; checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <label className="relative inline-flex max-w-full cursor-pointer">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="peer sr-only" />
      <span className="fl-chip max-w-full py-2 text-left break-words peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
        {children}
      </span>
    </label>
  );
}

function Hub({ learner, progress }: { learner: Learner; progress: Progress }) {
  const focusId = useId();
  const daily = useDailyState(useStore(), learner, progress);
  const courseId = learner.courseId;
  const paper = courseTitle(courseId);
  usePageTitle('Practice', paperLine(courseId));
  const freshTopics = freshTopicIds(courseId, progress);
  // A topic id, or null for the whole paper.
  const [focus, setFocus] = useState<string | null>(null);
  const focusTopic = focus && freshTopics.includes(focus) ? topicById(focus) : undefined;
  // What is due is counted as of opening the screen.
  const [now] = useState(() => Date.now());
  const links = practiceLinks({ learner, progress, focusTopic: focusTopic ?? null, daily, now });

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <h1 className="text-2xl font-bold">Practice</h1>
        <p className="mt-1 text-muted">Pick a way to practise. What is waiting is shown on each tile.</p>
      </header>

      <section aria-labelledby={`${focusId}-title`} className="flex flex-col gap-2">
        <div>
          <h2 id={`${focusId}-title`} className="text-lg font-semibold">
            Focus on
          </h2>
          <p id={`${focusId}-hint`} className="text-sm text-muted">
            Applies to topic practice, fresh questions and smart practice.
          </p>
        </div>
        <div role="radiogroup" aria-labelledby={`${focusId}-title`} aria-describedby={`${focusId}-hint`} className="flex flex-wrap gap-2">
          <FocusChip name={`${focusId}-focus`} checked={!focusTopic} onSelect={() => setFocus(null)}>
            {paper}
          </FocusChip>
          {freshTopics.map((id) => (
            <FocusChip key={id} name={`${focusId}-focus`} checked={focusTopic?.id === id} onSelect={() => setFocus(id)}>
              {topicById(id)?.title ?? id}
            </FocusChip>
          ))}
        </div>
      </section>

      <section aria-label="Ways to practise">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Tile
            title="Topic practice" hue="learn" icon="book"
            description="Questions from one topic at your level: harder ones come as your mastery grows."
            {...links.topic}
          />
          <Tile
            title="Fresh questions" hue="learn" icon="sparkle"
            description="Newly made questions from the topics you have started, leaning towards what you know least."
            {...links.fresh}
          />
          <Tile
            title="Review mistakes" hue="review" icon="redo"
            description="Answer again what you got wrong, until it sticks."
            {...links.mistakes}
          />
          <Tile title="Revise cards" hue="review" icon="cards" description="Flip through the rules and formats, due ones first." {...links.cards} />
          <Tile
            title="Smart practice" hue="learn" icon="target"
            description="A mix of your weakest ideas, ideas due for review and new ground, leaning towards the topics worth most marks."
            {...links.smart}
          />
          <Tile
            title="Marathon" hue="challenge" icon="timer"
            description="Questions on a topic or a whole paper for as long as you like."
            {...links.marathon}
          />
          <Tile
            title="Daily mission" hue="correct" icon="flag"
            description="Cards and questions picked for today."
            {...links.mission}
          />
          <Tile
            title="Daily challenge" hue="challenge" icon="trophy"
            description="Harder questions, the same for everyone today."
            {...links.challenge}
          />
          <Tile
            title="Mock papers" hue="challenge" icon="paper"
            description={
              examOf(courseId).id === 'foundation'
                ? 'Exam-style papers for Papers 3 and 4: the real clock, −¼ marking, and a result that tells you what to practise.'
                : 'Timed mocks for this exam come later. Until then, see which levels are set in the exam’s style.'
            }
            status={examOf(courseId).id === 'foundation' ? 'Full, half, sprint or topic' : 'Coming later'}
            href={routes.mocks}
          />
          <Tile
            title="Calculator practice" hue="review" icon="keypad"
            description="Train your fingers on the number pad and the simple calculator allowed in the exam: lessons, games and speed tests."
            status="Keypad Coach"
            href={routes.numpad}
          />
        </ul>
      </section>
    </div>
  );
}

/** The Practice screen: every way to practise, each with what is waiting. */
export function PracticeHub() {
  const active = useRequiredLearner();
  if (!active) return <LoadingState label="Getting things ready…" />;
  // A new paper starts with the whole paper in focus.
  return <Hub key={active.learner.courseId} learner={active.learner} progress={active.progress} />;
}
