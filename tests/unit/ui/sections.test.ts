import { describe, expect, it } from 'vitest';
import { ariaCurrentFor, sectionOf } from '@/ui/shell/sections';

describe('sectionOf', () => {
  it.each([
    ['/', 'home'],
    ['/course/A/', 'learn'],
    ['/topic/A09/', 'learn'],
    ['/play/', 'learn'],
    ['/practice/', 'practice'],
    ['/practice/marathon/', 'practice'],
    ['/mistakes/', 'practice'],
    ['/mock/', 'practice'],
    ['/mock/run/', 'practice'],
    ['/cards/', 'cards'],
    ['/progress/', 'progress'],
    ['/settings/', 'settings'],
    ['/learners/', 'settings'],
  ] as const)('%s belongs to %s', (pathname, section) => {
    expect(sectionOf(pathname)).toBe(section);
  });

  it('places pages outside the sections nowhere', () => {
    expect(sectionOf('/offline/')).toBeNull();
    expect(sectionOf('/progressive/')).toBeNull();
  });
});

describe('ariaCurrentFor', () => {
  it('is "page" on the item’s own page', () => {
    expect(ariaCurrentFor('/practice/marathon/', '/practice/marathon/', 'practice')).toBe('page');
    expect(ariaCurrentFor('/settings', '/settings/', 'settings')).toBe('page');
  });

  it('is "true" elsewhere in the item’s section', () => {
    expect(ariaCurrentFor('/practice/marathon/', '/practice/', 'practice')).toBe('true');
    expect(ariaCurrentFor('/mistakes/', '/practice/', 'practice')).toBe('true');
  });

  it('is absent outside the item’s section', () => {
    expect(ariaCurrentFor('/cards/', '/practice/', 'practice')).toBeUndefined();
    // Without a learner, Learn points at the learners page, which is not part of Learn.
    expect(ariaCurrentFor('/learners/', '/learners/', 'learn')).toBeUndefined();
  });
});
