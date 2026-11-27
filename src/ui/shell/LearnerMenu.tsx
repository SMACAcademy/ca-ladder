'use client';

import Link from 'next/link';
import { useId } from 'react';
import { Icon } from '@/ui/components/Icon';
import { useDisclosure } from '@/ui/components/useDisclosure';
import { LearnerAvatar } from '@/ui/learners/LearnerAvatar';
import { routes } from '@/ui/routes';
import { useLearner } from '@/ui/store/StoreProvider';

/** The learner in the top bar: avatar and name, opening a small menu to switch learner or open Settings. */
export function LearnerMenu() {
  const learner = useLearner();
  const { open, setOpen, rootRef, buttonRef } = useDisclosure();
  const id = useId();

  if (!learner) {
    return (
      <Link href={routes.learners} className="fl-chip shrink-0">
        Choose a learner
      </Link>
    );
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => setOpen(!open)}
        className="fl-chip gap-2 pl-1"
      >
        <LearnerAvatar learner={learner} size={32} />
        <span className="max-w-32 truncate">
          <span className="sr-only">Learner: </span>
          {learner.nickname}
        </span>
        <Icon name="chevron" size={16} />
      </button>
      <ul
        id={`${id}-menu`}
        hidden={!open}
        className="fl-card absolute top-full right-0 z-30 mt-2 flex w-48 flex-col gap-1 bg-surface p-2"
      >
        <li>
          <Link href={routes.learners} className="flex min-h-11 items-center rounded-control px-3 font-medium hover:bg-surface-2">
            Switch learner
          </Link>
        </li>
        <li>
          <Link href={routes.settings} className="flex min-h-11 items-center rounded-control px-3 font-medium hover:bg-surface-2">
            Settings
          </Link>
        </li>
      </ul>
    </div>
  );
}
