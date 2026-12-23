import { describe, expect, it } from 'vitest';
import { EXAMS } from '@/content/exams';
import type { Learner } from '@/storage';
import { deriveProgress } from '@/learning/progress';
import { courseById, type OutlineCourse } from '@/ui/outline';
import { practiceLinks } from '@/ui/practice/practiceLinks';
import { needsFullLoad } from '@/ui/routes';
import { paletteItems, searchPalette, type PaletteItem } from '@/ui/shell/paletteItems';

const NOW = Date.UTC(2026, 9, 21, 6, 0, 0);
const learner: Learner = { id: 'L1', nickname: 'Asha', courseId: 'A', createdAt: 0, dailyGoalXp: 50, avatar: 0 };
const courses = EXAMS[0].papers.flatMap((id) => courseById(id) ?? []) as OutlineCourse[];
const practice = practiceLinks({ learner, progress: deriveProgress([], NOW, { courseId: 'A', tz: 'Asia/Kolkata' }), focusTopic: null, daily: null, now: NOW });
const items = paletteItems({ courses, practice });

const labels = (list: PaletteItem[]) => list.map((i) => i.label);

describe('paletteItems', () => {
  it('lists the pages, the ways of practising, every paper and every topic with a pack', () => {
    expect(labels(items.filter((i) => i.group === 'Pages'))).toEqual(['Home', 'Practice', 'Cards', 'Mistakes', 'Progress', 'Settings', 'Learners', 'CA path', 'Study plan', 'One idea, three levels', 'Official links']);
    expect(labels(items.filter((i) => i.group === 'Practice'))).toEqual([
      'Topic practice',
      'Fresh questions',
      'Smart practice',
      'Marathon',
      'Daily mission',
      'Daily challenge',
      'Mock papers',
      'Calculator practice',
    ]);
    expect(items.filter((i) => i.group === 'Papers').map((i) => [i.label, i.href])).toEqual([
      ['Paper 1 · Accounting', '/course/A/'],
      ['Paper 2 · Business Laws', '/course/L/'],
      ['Paper 3 · Quantitative Aptitude', '/course/Q/'],
      ['Paper 4 · Business Economics', '/course/E/'],
      ['Paper 3 mock', '/mock/?paper=Q'],
      ['Paper 4 mock', '/mock/?paper=E'],
    ]);
    const topics = items.filter((i) => i.group === 'Topics');
    expect(topics.find((i) => i.label === 'Depreciation and amortisation')?.href).toBe('/topic/A09/');
    // Only topics in the outline (those with a pack) are targets; ones still to come are not.
    const outlined = courses.flatMap((c) => c.units.flatMap((u) => u.topics.map((t) => `/topic/${t.id}/`)));
    expect(topics.map((i) => i.href)).toEqual(outlined);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  it('uses the practice links for where each way of practising goes, leaving out one that cannot open', () => {
    expect(items.find((i) => i.label === 'Marathon')?.href).toBe(practice.marathon.href);
    const none = paletteItems({ courses, practice: { ...practice, challenge: { status: 'No topics yet' } } });
    expect(none.find((i) => i.label === 'Daily challenge')).toBeUndefined();
  });

  it('offers Keypad Coach as Calculator practice, an address that needs a full page load', () => {
    const coach = items.find((i) => i.id === 'practice:numpad');
    expect(coach).toMatchObject({ label: 'Calculator practice', group: 'Practice', href: '/numpad/' });
    expect(searchPalette(items, 'numpad')[0]?.href).toBe('/numpad/');
    expect(searchPalette(items, 'fingering')[0]?.label).toBe('Calculator practice');
    expect(needsFullLoad(coach?.href ?? '')).toBe(true);
    // Every other destination stays inside the router.
    expect(items.filter((i) => i.id !== 'practice:numpad').some((i) => needsFullLoad(i.href))).toBe(false);
  });

  it('offers the mock papers hub and a mock of each objective paper, found by "mock"', () => {
    expect(items.find((i) => i.id === 'practice:mocks')).toMatchObject({ label: 'Mock papers', group: 'Practice', href: '/mock/' });
    expect(labels(searchPalette(items, 'mock'))).toEqual(['Mock papers', 'Paper 3 mock', 'Paper 4 mock']);
    expect(searchPalette(items, 'sprint')[0]?.label).toBe('Mock papers');
    // A paper not in the exam's list has no mock item.
    const q = courses.filter((c) => c.id === 'Q');
    expect(paletteItems({ courses: q, practice }).filter((i) => i.id.startsWith('mock:')).map((i) => i.label)).toEqual(['Paper 3 mock']);
  });

  it('without a learner, offers only the pages that need none', () => {
    expect(labels(paletteItems({ courses, practice: null }))).toEqual(['Home', 'Settings', 'Learners']);
  });
});

describe('searchPalette', () => {
  it('ranks "depr" to Depreciation and amortisation first', () => {
    expect(searchPalette(items, 'depr')[0]?.label).toBe('Depreciation and amortisation');
    expect(searchPalette(items, 'DEPR')[0]?.href).toBe('/topic/A09/');
  });

  it('puts Marathon before topics that contain "mar"', () => {
    const extra: PaletteItem[] = [
      { id: 't1', label: 'Summary of rules', group: 'Topics', href: '/topic/X1/' },
      { id: 't2', label: 'Primary markets', group: 'Topics', href: '/topic/X2/' },
      ...items,
    ];
    const found = labels(searchPalette(extra, 'mar'));
    expect(found[0]).toBe('Marathon');
    expect(found.indexOf('Primary markets')).toBeLessThan(found.indexOf('Summary of rules'));
  });

  it('ranks a label prefix above a word start, and that above a substring, keeping input order within a rank', () => {
    const list: PaletteItem[] = [
      { id: 'a', label: 'Bad debts', group: 'Topics', href: '/a/' },
      { id: 'b', label: 'Debt recovery', group: 'Topics', href: '/b/' },
      { id: 'c', label: 'Small debts', group: 'Topics', href: '/c/' },
      { id: 'd', label: 'Debtors', group: 'Topics', href: '/d/' },
    ];
    expect(searchPalette(list, 'debt').map((i) => i.id)).toEqual(['b', 'd', 'a', 'c']);
    expect(searchPalette(list, 'ebt').map((i) => i.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('matches keywords below the label', () => {
    const list: PaletteItem[] = [
      { id: 'k', label: 'Cards', group: 'Pages', href: '/cards/', keywords: 'flashcards revise' },
      { id: 'l', label: 'Revision notes', group: 'Pages', href: '/r/' },
    ];
    expect(searchPalette(list, 'revis').map((i) => i.id)).toEqual(['l', 'k']);
  });

  it('with an empty query returns the pages and ways of practising only', () => {
    const found = searchPalette(items, '  ');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((i) => i.group === 'Pages' || i.group === 'Practice')).toBe(true);
    expect(found).toEqual(items.filter((i) => i.group === 'Pages' || i.group === 'Practice'));
  });

  it('returns nothing for "zzz" and at most the limit', () => {
    expect(searchPalette(items, 'zzz')).toEqual([]);
    expect(searchPalette(items, 'e', 3)).toHaveLength(3);
    expect(searchPalette(items, 'e').length).toBeLessThanOrEqual(8);
  });
});
