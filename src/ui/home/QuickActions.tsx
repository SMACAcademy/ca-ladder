'use client';

import Link from 'next/link';
import { useId } from 'react';
import { Icon, type IconName } from '@/ui/components/Icon';
import type { PracticeLink, PracticeLinkId } from '@/ui/practice/practiceLinks';

/** A quick action: one way to practise, in its hue, with what is waiting in it. */
interface Action {
  id: string;
  title: string;
  icon: IconName;
  hue: 'learn' | 'review' | 'challenge' | 'correct';
  link: PracticeLink;
}

const ACTIONS: readonly (Omit<Action, 'link'> & { from: PracticeLinkId | 'sheets' })[] = [
  { id: 'smart', from: 'smart', title: 'Smart practice', icon: 'target', hue: 'learn' },
  { id: 'marathon', from: 'marathon', title: 'Marathon', icon: 'timer', hue: 'challenge' },
  { id: 'mistakes', from: 'mistakes', title: 'Review mistakes', icon: 'redo', hue: 'review' },
  { id: 'cards', from: 'cards', title: 'Revise cards', icon: 'cards', hue: 'review' },
  { id: 'fresh', from: 'fresh', title: 'Fresh questions', icon: 'sparkle', hue: 'learn' },
  { id: 'sheets', from: 'sheets', title: 'Quick sheets', icon: 'book', hue: 'correct' },
];

/**
 * Six ways to practise from Home, from 1024 px, each a tile named by its title with what is waiting
 * as its description; the link stretches over the tile. `links` are the Practice screen's own;
 * `sheets` is the quick sheet to open.
 */
export function QuickActions({ links, sheets }: { links: Record<PracticeLinkId, PracticeLink>; sheets: PracticeLink }) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className="hidden lg:block">
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        Quick actions
      </h2>
      <ul className="mt-2 grid grid-cols-3 gap-3 xl:grid-cols-6">
        {ACTIONS.map(({ from, ...action }) => {
          const link = from === 'sheets' ? sheets : links[from];
          return <ActionTile key={action.id} {...action} link={link} />;
        })}
      </ul>
    </section>
  );
}

function ActionTile({ title, icon, hue, link }: Action) {
  const id = useId();
  return (
    <li className={`fl-card fl-card-interactive fl-card-hued fl-hue-${hue} relative flex min-w-0 flex-col items-start gap-1 p-3 break-words`}>
      <span className="fl-hue-badge mb-1">
        <Icon name={icon} size={18} />
      </span>
      {link.href ? (
        <Link
          href={link.href}
          aria-describedby={`${id}-status`}
          className="font-semibold leading-snug after:absolute after:inset-0 after:rounded-card after:content-['']"
        >
          {title}
        </Link>
      ) : (
        <span className="font-semibold leading-snug">{title}</span>
      )}
      <span id={`${id}-status`} className="text-sm text-muted">
        {link.status}
      </span>
    </li>
  );
}
