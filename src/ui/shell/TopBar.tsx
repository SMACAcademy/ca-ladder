'use client';

import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Icon } from '@/ui/components/Icon';
import { useToast } from '@/ui/components/Toast';
import { useProgress, useStore, useStoreStatus } from '@/ui/store/StoreProvider';
import { useTheme, writeThemeMirror } from '@/ui/theme/useTheme';
import { LearnerMenu } from './LearnerMenu';
import { sectionOf, type Section } from './sections';

interface PageTitle {
  title: string;
  eyebrow?: string;
}

const PageTitleContext = createContext<PageTitle | null>(null);
const SetPageTitleContext = createContext<((title: PageTitle | null) => void) | null>(null);

/** Holds the title the current screen gives the top bar. */
export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [title, setTitle] = useState<PageTitle | null>(null);
  return (
    <SetPageTitleContext.Provider value={setTitle}>
      <PageTitleContext.Provider value={title}>{children}</PageTitleContext.Provider>
    </SetPageTitleContext.Provider>
  );
}

/**
 * Gives the top bar this screen's title, and a small line above it (the paper's name on pages tied to a
 * paper). The screen keeps its own <h1>; the top bar only repeats it.
 */
export function usePageTitle(title: string, eyebrow?: string): void {
  const set = useContext(SetPageTitleContext);
  useEffect(() => {
    if (!set) return;
    set(eyebrow === undefined ? { title } : { title, eyebrow });
    return () => set(null);
  }, [set, title, eyebrow]);
}

/** The title shown until a screen gives its own: the name of its section. */
const SECTION_TITLES: Record<Section, string> = {
  home: 'Home',
  learn: 'Learn',
  practice: 'Practice',
  cards: 'Cards',
  progress: 'Progress',
  settings: 'Settings',
  path: 'CA path',
};

function fallbackTitle(pathname: string): string {
  if (/^\/learners(\/|$)/.test(pathname)) return 'Learners';
  const section = sectionOf(pathname);
  return section ? SECTION_TITLES[section] : 'CA Ladder';
}

/** The bar across the top of the content from 1024 px: the page title, the learner's figures, the theme and the learner. */
export function TopBar() {
  const pathname = usePathname() ?? '/';
  const given = useContext(PageTitleContext);
  const shown = given?.title ?? fallbackTitle(pathname);
  const line = given?.eyebrow;
  const status = useStoreStatus();
  const ready = status.status === 'ready';
  const hasLearner = ready && status.snapshot.learner !== null;

  return (
    <header className="fl-glass sticky top-0 z-20 hidden border-b border-divider print:hidden lg:block">
      {/* The same 1200 px column as the content, so the title and the figures line up with its edges. */}
      <div className="mx-auto flex min-h-(--topbar-h) w-full max-w-[1200px] items-center gap-2 px-8 py-2">
        <div className="mr-auto min-w-0">
          {line ? <p className="truncate text-xs font-semibold tracking-wide text-muted uppercase">{line}</p> : null}
          <p className="truncate font-display text-lg leading-tight font-bold">{shown}</p>
        </div>
        {hasLearner ? <LearnerStats /> : null}
        {ready ? <ThemeToggle /> : null}
        {ready ? <LearnerMenu /> : null}
      </div>
    </header>
  );
}

/** XP in all, the streak (cold until something is earned today) and the saved freezes. */
function LearnerStats() {
  const progress = useProgress();
  if (!progress) return null;
  const cold = progress.xpToday === 0;
  const { freezes } = progress.streakState;
  return (
    <div className="flex shrink-0 items-center gap-2">
      <p className="fl-stat-pill fl-hue-challenge">
        <Icon name="bolt" size={16} />
        <span>
          {progress.xpTotal} <span className="font-medium text-muted">XP</span>
        </span>
      </p>
      <p className={`fl-stat-pill fl-hue-review${cold ? ' is-cold' : ''}`}>
        <Icon name="flame" size={16} />
        <span>
          {progress.streak} <span className="font-medium text-muted">{progress.streak === 1 ? 'day' : 'days'}</span>
          {cold ? <span className="sr-only">, nothing earned today yet</span> : null}
        </span>
      </p>
      {freezes > 0 ? (
        <p className="fl-stat-pill fl-hue-learn">
          <Icon name="snowflake" size={16} />
          <span>
            {freezes}
            <span className="sr-only"> {freezes === 1 ? 'freeze' : 'freezes'} saved</span>
          </span>
        </p>
      ) : null}
    </div>
  );
}

/** Switches between light and dark, saved the same way as the Theme choice in Settings. */
function ThemeToggle() {
  const store = useStore();
  const toast = useToast();
  const { skin, resolvedTheme } = useTheme();
  const status = useStoreStatus();
  const reducedMotion = status.status === 'ready' ? status.snapshot.settings.reducedMotion : 'system';
  const dark = resolvedTheme === 'dark';

  async function toggle() {
    const theme = dark ? 'light' : 'dark';
    try {
      await store.setSettings({ theme });
      writeThemeMirror({ skin, theme, reducedMotion });
    } catch (err) {
      console.error(err);
      toast.show('That change could not be saved. Try again.', 'error');
    }
  }

  return (
    <button
      type="button"
      aria-pressed={dark}
      onClick={() => void toggle()}
      className="fl-chip shrink-0 justify-center px-0"
    >
      <Icon name={dark ? 'moon' : 'sun'} size={18} />
      <span className="sr-only">Dark theme</span>
    </button>
  );
}
