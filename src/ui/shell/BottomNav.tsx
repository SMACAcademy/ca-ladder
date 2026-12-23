'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Icon } from '@/ui/components/Icon';
import { routes } from '@/ui/routes';
import { useStoreStatus } from '@/ui/store/StoreProvider';
import { ariaCurrentFor, sectionOf, type Section } from './sections';

/** The bottom navigation's five tabs; Progress and the CA path have no tab of their own here. */
type Tab = Exclude<Section, 'progress' | 'path'>;

const ICON_PROPS = {
  'aria-hidden': true,
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

// Home, Practice and Settings share the app's icons; Learn's ladder and the stacked cards are drawn only here.
const ICONS: Record<Tab, ReactNode> = {
  home: <Icon name="home" size={24} />,
  learn: (
    <svg {...ICON_PROPS}>
      <path d="M7 3v18M17 3v18M7 8h10M7 13h10M7 18h10" />
    </svg>
  ),
  practice: <Icon name="target" size={24} />,
  cards: (
    <svg {...ICON_PROPS}>
      <rect x="3" y="6" width="14" height="14" rx="2" />
      <path d="M7 3h12a2 2 0 0 1 2 2v12" />
    </svg>
  ),
  settings: <Icon name="settings" size={24} />,
};

/**
 * Main navigation below 1024 px, fixed to the bottom of the screen: frosted glass, with a pill behind the
 * current section's icon. From 1024 px the sidebar is the main navigation and this one is not displayed, but
 * only while the sidebar is there (`besideSidebar`): a resize past 1024 px never leaves the page without one.
 */
export function BottomNav({ besideSidebar }: { besideSidebar: boolean }) {
  const pathname = usePathname() ?? '/';
  const current = sectionOf(pathname);
  const state = useStoreStatus();
  const learner = state.status === 'ready' ? state.snapshot.learner : null;

  const items: { section: Tab; label: string; href: string }[] = [
    { section: 'home', label: 'Home', href: routes.home },
    { section: 'learn', label: 'Learn', href: learner ? routes.course(learner.courseId) : routes.learners },
    { section: 'practice', label: 'Practice', href: learner ? routes.practice : routes.learners },
    { section: 'cards', label: 'Cards', href: learner ? routes.cards : routes.learners },
    { section: 'settings', label: 'Settings', href: routes.settings },
  ];

  return (
    <nav
      aria-label="Main"
      className={`fl-glass fixed inset-x-0 bottom-0 z-30 print:hidden ${besideSidebar ? 'lg:hidden' : ''} border-t border-divider pb-[env(safe-area-inset-bottom)]`}
    >
      <ul className="mx-auto grid max-w-2xl grid-cols-5">
        {items.map((item) => {
          const active = current === item.section;
          // "page" only on the item's own page; elsewhere in its section, "true".
          const ariaCurrent = ariaCurrentFor(pathname, item.href, item.section);
          return (
            <li key={item.section} className="min-w-0">
              <Link
                href={item.href}
                aria-current={ariaCurrent}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1 text-xs font-medium transition-colors ${
                  active ? 'text-accent' : 'text-muted hover:text-fg'
                }`}
              >
                <span className={`flex h-7 w-14 max-w-full items-center justify-center rounded-full transition-colors ${active ? 'bg-accent-soft' : ''}`}>
                  {ICONS[item.section]}
                </span>
                <span className={active ? 'font-semibold' : ''}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
