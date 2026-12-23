'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useId, type ReactNode } from 'react';
import { EXAMS, type Exam } from '@/content/exams';
import type { CourseId } from '@/content/types';
import { cardsDueFromOutline } from '@/learning/practice';
import type { PracticeMode } from '@/learning/practiceId';
import { topicStarted } from '@/learning/progress';
import { rankFor } from '@/learning/ranks';
import { withBase } from '@/ui/basePath';
import { Icon, type IconName } from '@/ui/components/Icon';
import { useDisclosure } from '@/ui/components/useDisclosure';
import { courseById, topicsOf, useOutline } from '@/ui/outline';
import { needsFullLoad, routes, samePath } from '@/ui/routes';
import { useExamChoice } from '@/ui/store/examChoice';
import { useProgress, useProgressByCourse, useSnapshot, useStoreStatus } from '@/ui/store/StoreProvider';
import { ariaCurrentFor, type Section } from './sections';
import { useModKeyLabel, useOpenPalette } from './useShortcuts';

type Current = 'page' | 'true' | undefined;

const ITEM = 'flex min-h-10 items-center gap-3 rounded-control px-3 text-sm transition-colors';

function itemClass(current: Current, sub = false): string {
  const look = current ? 'bg-accent-soft font-semibold text-accent' : 'font-medium text-muted hover:bg-surface-2 hover:text-fg';
  return `${ITEM} ${sub ? 'pl-11' : ''} ${look}`;
}

/** What a link counts: the number and what it is ("due", "open"). */
interface Badge {
  n: number;
  label: string;
  tone?: 'plain' | 'alert';
}

/**
 * A count shown beside a link. It is hidden from the link's name, so the link is named by its place
 * alone ("Cards"), and the link points at it as its description ("4 due").
 */
function Count({ id, n, label, tone = 'plain' }: Badge & { id: string }) {
  return (
    <span
      id={id}
      aria-hidden="true"
      className={`ml-auto min-w-6 rounded-full px-2 text-center text-xs leading-5 font-bold ${
        tone === 'alert' ? 'bg-danger text-danger-fg' : 'border border-divider bg-surface-2 text-fg'
      }`}
    >
      {n}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

function NavItem({ href, icon, label, current, badge }: { href: string; icon: IconName; label: string; current: Current; badge?: Badge | null }) {
  const id = useId();
  const shown = badge && badge.n > 0 ? badge : null;
  const inside = (
    <>
      <Icon name={icon} size={18} />
      <span className="min-w-0 truncate">{label}</span>
      {shown ? <Count id={`${id}-count`} {...shown} /> : null}
    </>
  );
  return (
    <li>
      {needsFullLoad(href) ? (
        // A static page outside the router: a plain link, so the browser loads it in full.
        <a href={withBase(href)} className={itemClass(current)}>
          {inside}
        </a>
      ) : (
        <Link href={href} aria-current={current} aria-describedby={shown ? `${id}-count` : undefined} className={itemClass(current)}>
          {inside}
        </Link>
      )}
    </li>
  );
}

function SubItem({ href, label, current }: { href: string; label: string; current: Current }) {
  return (
    <li>
      <Link href={href} aria-current={current} className={itemClass(current, true)}>
        <span className="min-w-0 truncate">{label}</span>
      </Link>
    </li>
  );
}

/** A practice set's link (mode and paper in the query): "page" only on that same set. */
function PracticeSetItem({ href, label, mode, scope }: { href: string; label: string; mode: PracticeMode; scope: string | null }) {
  return (
    <Suspense fallback={<SubItem href={href} label={label} current={undefined} />}>
      <PracticeSetItemLive href={href} label={label} mode={mode} scope={scope} />
    </Suspense>
  );
}

function PracticeSetItemLive({ href, label, mode, scope }: { href: string; label: string; mode: PracticeMode; scope: string | null }) {
  const pathname = usePathname() ?? '/';
  const params = useSearchParams();
  const here = scope !== null && samePath(pathname, '/practice/play/') && params.get('mode') === mode && params.get('scope') === scope;
  return <SubItem href={href} label={label} current={here ? 'page' : undefined} />;
}

/** Mock papers: "page" on the hub, "true" on a paper or result reached from it. */
function mockCurrent(pathname: string): Current {
  if (samePath(pathname, routes.mocks)) return 'page';
  return pathname.startsWith(routes.mocks) ? 'true' : undefined;
}

function GroupLabel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mx-3 mt-4 mb-1 text-xs font-semibold tracking-wider text-muted uppercase">
      {children}
    </p>
  );
}

/** The main navigation from 1024 px: brand, exam, grouped links and the learner's rank. */
export function Sidebar() {
  const pathname = usePathname() ?? '/';
  const status = useStoreStatus();
  const learner = status.status === 'ready' ? status.snapshot.learner : null;
  const courseId: CourseId | null = learner?.courseId ?? null;
  const id = useId();

  // Without a learner, the learner's own pages lead to choosing one, as in the bottom navigation.
  const mine = (href: string) => (learner ? href : routes.learners);
  const at = (href: string, section: Section) => ariaCurrentFor(pathname, href, section);
  const own = (href: string): Current => (samePath(pathname, href) ? 'page' : undefined);

  const learnHref = courseId ? routes.course(courseId) : routes.learners;
  const underMocks = mockCurrent(pathname) !== undefined;

  return (
    <nav
      aria-label="Main"
      className="fl-glass sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-divider px-3 py-4 print:hidden lg:flex"
    >
      {/* The brand leads back to the landing page, which offers the way back in. */}
      <Link
        href={routes.welcome}
        title="About CA Ladder"
        className="-mx-1 flex items-center gap-3 rounded-control px-3 py-1 transition-colors hover:bg-surface-2"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- the app's own mark, already in the offline shell */}
        <img src={withBase('/icons/icon.svg')} alt="" width={32} height={32} className="shrink-0 rounded-control" />
        <span className="min-w-0">
          {/* Wraps rather than truncates in the 216 px sidebar, so the whole name shows. */}
          <span className="block font-display leading-tight font-bold">CA Ladder</span>
          <span className="block text-xs text-muted">CA exams, step by step</span>
        </span>
      </Link>

      {learner ? <ExamSwitcher /> : <div className="h-4" />}

      <GoToButton />

      <ul className="flex flex-col gap-0.5">
        <NavItem href={routes.home} icon="home" label="Home" current={at(routes.home, 'home')} />
      </ul>

      <GroupLabel id={`${id}-study`}>Study</GroupLabel>
      <ul aria-labelledby={`${id}-study`} className="flex flex-col gap-0.5">
        <NavItem href={learnHref} icon="book" label="Learn" current={at(learnHref, 'learn')} />
        {learner ? (
          <CardsItem current={at(routes.cards, 'cards')} />
        ) : (
          <NavItem href={routes.learners} icon="cards" label="Cards" current={at(routes.learners, 'cards')} />
        )}
      </ul>

      <GroupLabel id={`${id}-practise`}>Practise</GroupLabel>
      <ul aria-labelledby={`${id}-practise`} className="flex flex-col gap-0.5">
        {/* On a mock page the sidebar marks Mock papers alone (the bottom navigation, with no such link, marks Practice). */}
        <NavItem href={mine(routes.practice)} icon="target" label="Practice" current={underMocks ? undefined : at(mine(routes.practice), 'practice')} />
        <SubItem href={mine(routes.mocks)} label="Mock papers" current={learner ? mockCurrent(pathname) : undefined} />
        <PracticeSetItem
          href={courseId ? routes.practicePlay('smart', courseId) : routes.learners}
          label="Smart practice"
          mode="smart"
          scope={courseId}
        />
        <SubItem href={mine(routes.marathon)} label="Marathon" current={learner ? own(routes.marathon) : undefined} />
        <SubItem href={mine(routes.mission)} label="Daily mission" current={learner ? own(routes.mission) : undefined} />
        <PracticeSetItem
          href={courseId ? routes.practicePlay('challenge', courseId) : routes.learners}
          label="Daily challenge"
          mode="challenge"
          scope={courseId}
        />
        <NavItem href={routes.numpad} icon="keypad" label="Calculator practice" current={undefined} />
        {learner ? (
          <MistakesItem current={own(routes.mistakes)} />
        ) : (
          <NavItem href={routes.learners} icon="alert" label="Mistakes" current={undefined} />
        )}
      </ul>

      <GroupLabel id={`${id}-course`}>The course</GroupLabel>
      <ul aria-labelledby={`${id}-course`} className="flex flex-col gap-0.5">
        <NavItem href={routes.path} icon="flag" label="CA path" current={own(routes.path)} />
        <SubItem href={routes.plan} label="Study plan" current={own(routes.plan)} />
        <SubItem href={routes.compare} label="One idea, three levels" current={own(routes.compare)} />
        <SubItem href={routes.links} label="Official links" current={own(routes.links)} />
      </ul>

      <GroupLabel id={`${id}-you`}>You</GroupLabel>
      <ul aria-labelledby={`${id}-you`} className="flex flex-col gap-0.5">
        <NavItem href={mine(routes.progress)} icon="chart" label="Progress" current={at(mine(routes.progress), 'progress')} />
        <NavItem href={routes.settings} icon="settings" label="Settings" current={at(routes.settings, 'settings')} />
      </ul>

      {learner ? <RankCard /> : null}
    </nav>
  );
}

/** Opens the "Go to…" palette, showing its shortcut (Ctrl K, or ⌘ K on Apple devices). */
function GoToButton() {
  const openPalette = useOpenPalette();
  const mod = useModKeyLabel();
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-keyshortcuts={mod === '⌘' ? 'Meta+K' : 'Control+K'}
      className="mb-3 flex min-h-10 w-full items-center gap-3 rounded-control border border-divider bg-surface px-3 text-left text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
    >
      <Icon name="search" size={18} />
      <span className="min-w-0 flex-1 truncate">Go to…</span>
      <kbd aria-hidden="true" className="shrink-0 rounded-control border border-divider bg-surface-2 px-1.5 font-sans text-xs font-semibold text-fg">
        {mod} K
      </kbd>
    </button>
  );
}

/** The exam in use, opening the list of exams to choose from. */
function ExamSwitcher() {
  const choice = useExamChoice();
  const { open, setOpen, rootRef, buttonRef } = useDisclosure();
  const id = useId();
  if (!choice) return null;

  const pick = (exam: Exam) => {
    setOpen(false);
    buttonRef.current?.focus();
    void choice.choose(exam);
  };

  return (
    <div ref={rootRef} className="relative my-4">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-exams`}
        onClick={() => setOpen(!open)}
        className="fl-card flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="min-w-0">
          <span className="block text-xs font-semibold tracking-wider text-muted uppercase">
            {/* Read as "Exam: CA Foundation"; a zero-size colon joins the two lines without a space before it. */}
            Exam<span className="text-[0px]">:</span>
          </span>
          <span className="block truncate font-semibold">{choice.exam.title}</span>
        </span>
        <Icon name="chevron" size={16} />
      </button>
      <ul id={`${id}-exams`} hidden={!open} className="fl-card absolute inset-x-0 top-full z-30 mt-1 flex flex-col gap-1 bg-surface p-2">
        {EXAMS.map((exam) => {
          const current = exam.id === choice.exam.id;
          return (
            <li key={exam.id}>
              <button
                type="button"
                aria-current={current ? 'true' : undefined}
                onClick={() => pick(exam)}
                className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-control px-3 text-left text-sm ${
                  current ? 'bg-accent-soft font-semibold text-accent' : 'font-medium hover:bg-surface-2'
                }`}
              >
                {exam.title}
                {current ? <Icon name="check" size={16} /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Cards, with the cards due in the current paper, counted as Home counts them. */
function CardsItem({ current }: { current: Current }) {
  const { learner, readAt } = useSnapshot();
  const progress = useProgress();
  const outline = useOutline();
  const course = outline && learner ? courseById(learner.courseId) : undefined;
  const started = progress && course ? topicsOf(course).filter((t) => topicStarted(progress, t.id)) : null;
  const due = progress && started ? cardsDueFromOutline(progress, started, readAt) : 0;
  return <NavItem href={routes.cards} icon="cards" label="Cards" current={current} badge={{ n: due, label: 'due' }} />;
}

/** Mistakes, with the open mistakes across every paper. */
function MistakesItem({ current }: { current: Current }) {
  const byCourse = useProgressByCourse();
  const open = byCourse ? Object.values(byCourse).reduce((sum, p) => sum + p.openMistakes.length, 0) : 0;
  return <NavItem href={routes.mistakes} icon="alert" label="Mistakes" current={current} badge={{ n: open, label: 'open', tone: 'alert' }} />;
}

/** The rank, a bar to the next one and what it takes. */
function RankCard() {
  const progress = useProgress();
  if (!progress) return null;
  const rank = rankFor(progress.xpTotal);
  const share = rank.next ? Math.round(((progress.xpTotal - rank.xp) / (rank.next.xp - rank.xp)) * 100) : 100;
  return (
    <div className="fl-card fl-hue-learn mt-auto p-3">
      <p className="flex items-center gap-2 text-sm font-bold">
        <span className="text-(--hue)">
          <Icon name="medal" size={18} />
        </span>
        <span className="min-w-0 truncate">{rank.name}</span>
      </p>
      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
        <div className="fl-fill h-full rounded-full" style={{ width: `${share}%` }} />
      </div>
      <p className="mt-1.5 text-xs text-muted">{rank.next ? `${rank.next.xp - progress.xpTotal} XP to ${rank.next.name}` : 'Top rank'}</p>
    </div>
  );
}
