import { paperNumber } from '@/content/exams';
import type { OutlineCourse } from '@/ui/outline';
import type { PracticeLink, PracticeLinkId } from '@/ui/practice/practiceLinks';
import { routes } from '@/ui/routes';

/** One place the "Go to…" palette can go. */
export interface PaletteItem {
  id: string;
  label: string;
  group: 'Pages' | 'Practice' | 'Papers' | 'Topics';
  href: string;
  /** Other words it is found by, matched after the label. */
  keywords?: string;
}

/** The ways of practising the palette offers, in the Practice screen's order. */
const PRACTICE: readonly { id: PracticeLinkId; label: string; keywords: string }[] = [
  { id: 'topic', label: 'Topic practice', keywords: 'questions' },
  { id: 'fresh', label: 'Fresh questions', keywords: 'new practice' },
  { id: 'smart', label: 'Smart practice', keywords: 'weak' },
  { id: 'marathon', label: 'Marathon', keywords: 'practice run' },
  { id: 'mission', label: 'Daily mission', keywords: 'today' },
  { id: 'challenge', label: 'Daily challenge', keywords: 'today timed' },
];

/**
 * Every destination of the palette, in the order shown: the pages, the ways of practising (from the
 * same links as the Practice screen's tiles, leaving out one that cannot open yet, then the mock
 * papers and Keypad Coach), the papers of the exam (`courses`, in exam order), the mock of each
 * objective paper, and every topic in the outline, which are those with a pack.
 * `practice` is null without a learner: then only the pages that need none are offered.
 */
export function paletteItems(input: {
  courses: readonly OutlineCourse[];
  practice: Partial<Record<PracticeLinkId, PracticeLink>> | null;
}): PaletteItem[] {
  const { courses, practice } = input;
  const page = (id: string, label: string, href: string, keywords?: string): PaletteItem =>
    keywords === undefined ? { id: `page:${id}`, label, group: 'Pages', href } : { id: `page:${id}`, label, group: 'Pages', href, keywords };

  if (!practice) {
    return [page('home', 'Home', routes.home), page('settings', 'Settings', routes.settings), page('learners', 'Learners', routes.learners, 'switch learner')];
  }

  const items: PaletteItem[] = [
    page('home', 'Home', routes.home, 'dashboard'),
    page('practice', 'Practice', routes.practice),
    page('cards', 'Cards', routes.cards, 'flashcards revise'),
    page('mistakes', 'Mistakes', routes.mistakes, 'review wrong answers'),
    page('progress', 'Progress', routes.progress, 'stats activity'),
    page('settings', 'Settings', routes.settings, 'theme backup exam'),
    page('learners', 'Learners', routes.learners, 'switch learner'),
  ];
  items.push(
    page('path', 'CA path', routes.path, 'route registration training articleship spom exam dates'),
    page('plan', 'Study plan', routes.plan, 'order schedule revision weeks'),
    page('compare', 'One idea, three levels', routes.compare, 'compare cross reference as ind as difference cheat sheet'),
    page('links', 'Official links', routes.links, 'icai portal results past papers rtp mtp bare act'),
  );
  for (const way of PRACTICE) {
    const href = practice[way.id]?.href;
    if (href) items.push({ id: `practice:${way.id}`, label: way.label, group: 'Practice', href, keywords: way.keywords });
  }
  items.push({ id: 'practice:mocks', label: 'Mock papers', group: 'Practice', href: routes.mocks, keywords: 'mock exam rehearsal sprint test timed' });
  // Keypad Coach is a static page outside the router: the palette opens it with a full page load.
  items.push({ id: 'practice:numpad', label: 'Calculator practice', group: 'Practice', href: routes.numpad, keywords: 'keypad numpad calculator fingering speed' });
  for (const course of courses) {
    items.push({ id: `paper:${course.id}`, label: `Paper ${paperNumber(course.id)} · ${course.title}`, group: 'Papers', href: routes.course(course.id), keywords: course.title });
  }
  // The objective papers have mock papers; the written ones have none yet.
  for (const course of courses) {
    if (course.id !== 'Q' && course.id !== 'E') continue;
    items.push({ id: `mock:${course.id}`, label: `Paper ${paperNumber(course.id)} mock`, group: 'Papers', href: routes.mockPaper(course.id), keywords: `mock exam ${course.title}` });
  }
  for (const course of courses) {
    for (const unit of course.units) {
      for (const topic of unit.topics) {
        items.push({ id: `topic:${topic.id}`, label: topic.title, group: 'Topics', href: routes.topic(topic.id), keywords: `${unit.title} ${course.title}` });
      }
    }
  }
  return items;
}

/** How well an item matches: 0 label prefix, 1 a word of the label starts with it, 2 inside the label, 3 in its keywords; null for no match. */
function rankOf(item: PaletteItem, query: string): number | null {
  const label = item.label.toLowerCase();
  const at = label.indexOf(query);
  if (at === 0) return 0;
  if (at > 0) {
    for (let i = at; i !== -1; i = label.indexOf(query, i + 1)) {
      if (!/[\p{L}\p{N}]/u.test(label.charAt(i - 1))) return 1;
    }
    return 2;
  }
  return item.keywords?.toLowerCase().includes(query) ? 3 : null;
}

/**
 * The items matching `query` (any case), best first: a label that starts with it, then a word of the label
 * that does, then the label containing it, then the keywords; within a rank, in the given order. At most
 * `limit`. An empty query returns all the pages and ways of practising, so the palette opens on them.
 */
export function searchPalette(items: PaletteItem[], query: string, limit = 8): PaletteItem[] {
  const q = query.trim().toLowerCase();
  if (q === '') return items.filter((i) => i.group === 'Pages' || i.group === 'Practice');
  return items
    .map((item, index) => ({ item, index, rank: rankOf(item, q) }))
    .filter((m): m is { item: PaletteItem; index: number; rank: number } => m.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .slice(0, limit)
    .map((m) => m.item);
}
