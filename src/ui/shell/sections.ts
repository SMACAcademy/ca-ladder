import { samePath } from '@/ui/routes';

/** The parts of the app the main navigation marks as current. */
export type Section = 'home' | 'learn' | 'practice' | 'cards' | 'progress' | 'settings' | 'path';

/** The section a page belongs to, shared by the bottom navigation and the sidebar; null for pages in none. */
export function sectionOf(pathname: string): Section | null {
  if (pathname === '/' || pathname === '') return 'home';
  if (/^\/(course|topic|play)(\/|$)/.test(pathname)) return 'learn';
  if (/^\/(practice|mistakes|mock)(\/|$)/.test(pathname)) return 'practice';
  if (/^\/cards(\/|$)/.test(pathname)) return 'cards';
  if (/^\/path(\/|$)/.test(pathname)) return 'path';
  if (/^\/progress(\/|$)/.test(pathname)) return 'progress';
  if (/^\/(settings|learners)(\/|$)/.test(pathname)) return 'settings';
  return null;
}

/** A navigation item's `aria-current`: "page" on its own page, "true" elsewhere in its section, else none. */
export function ariaCurrentFor(pathname: string, href: string, section: Section): 'page' | 'true' | undefined {
  if (sectionOf(pathname) !== section) return undefined;
  return samePath(pathname, href) ? 'page' : 'true';
}
