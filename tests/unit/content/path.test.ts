import { describe, expect, it } from 'vitest';
import { EXAMS } from '@/content/exams';
import chapters from '@/content/path/chapters.json';
import { DEADLINES, OFFICIAL_LINKS, ROUTE } from '@/content/path/route';
import { PAPER_ORDER, PAPER_PLANS, PREREQUISITES, THREADS, topicPlace } from '@/content/path/study';
import { SYLLABUS, syllabusOf } from '@/content/syllabus';
import { COURSE_IDS, type CourseId } from '@/content/types';

const ids = new Set(SYLLABUS.map((t) => t.id));
const levelOf = (topicId: string) => EXAMS.findIndex((e) => e.papers.includes(topicId[0] as CourseId));

describe('the study path', () => {
  it('orders every topic of every paper exactly once', () => {
    for (const courseId of COURSE_IDS) {
      expect([...PAPER_PLANS[courseId].startWith].sort(), courseId).toEqual(syllabusOf(courseId).map((t) => t.id).sort());
    }
  });

  it('puts what a topic needs before the topic', () => {
    for (const [id, before] of Object.entries(PREREQUISITES)) {
      const order = PAPER_PLANS[id[0] as CourseId].startWith;
      for (const b of before) {
        expect(ids.has(b), `${id} needs ${b}`).toBe(true);
        if (b[0] === id[0]) expect(order.indexOf(b), `${b} before ${id}`).toBeLessThan(order.indexOf(id));
        else expect(levelOf(b), `${b} before ${id}`).toBeLessThanOrEqual(levelOf(id));
      }
    }
  });

  it('orders the papers of each group of the higher levels', () => {
    for (const { exam, group, order } of PAPER_ORDER) {
      const papers = EXAMS.find((e) => e.id === exam)?.groups[group - 1]?.papers ?? [];
      expect([...order].sort()).toEqual([...papers].sort());
    }
  });

  it('follows each idea upwards, through topics that exist', () => {
    expect(new Set(THREADS.map((t) => t.id)).size).toBe(THREADS.length);
    for (const t of THREADS) {
      expect(t.steps.length, t.id).toBeGreaterThan(1);
      const levels = t.steps.map((s) => levelOf(s.topic));
      expect(levels, t.id).toEqual([...levels].sort());
      for (const s of t.steps) expect(ids.has(s.topic), s.topic).toBe(true);
    }
  });

  it('gives a topic page its place in the course', () => {
    const place = topicPlace('R09');
    expect(place.threads.map((t) => t.id)).toContain('inventories');
    expect(place.before.length).toBeGreaterThan(0);
    expect(place.chapters[0]?.href).toMatch(/^https:\/\/resource\.cdn\.icai\.org\/.+\.pdf$/);
    expect(topicPlace('A03').chapters).toEqual([]);
  });

  it('has an official chapter for every Intermediate and Final topic but the integrated paper', () => {
    const higher = SYLLABUS.filter((t) => !'ALQEI'.includes(t.courseId)).map((t) => t.id);
    expect(Object.keys(chapters).sort()).toEqual([...higher].sort());
  });
});

describe('the CA path', () => {
  it('has the three exams in order, among steps with ids of their own', () => {
    expect(ROUTE.flatMap((s) => s.exam ?? [])).toEqual(['foundation', 'intermediate', 'final']);
    expect(new Set(ROUTE.map((s) => s.id)).size).toBe(ROUTE.length);
  });

  it('lists its deadlines by date', () => {
    const dates = DEADLINES.map((d) => d.date);
    expect(dates).toEqual([...dates].sort());
  });

  it('links only to secure pages, each once', () => {
    const hrefs = OFFICIAL_LINKS.flatMap((g) => g.links.map((l) => l.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    for (const href of hrefs) expect(new URL(href).protocol).toBe('https:');
  });
});
