'use client';

import { usePageTitle } from './TopBar';

/** Gives the top bar its title from a page rendered at build time. */
export function PageTitle({ title, eyebrow }: { title: string; eyebrow?: string }) {
  usePageTitle(title, eyebrow);
  return null;
}
