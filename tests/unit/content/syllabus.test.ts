import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COURSE_IDS, type CourseId } from '@/content/types';
import { SYLLABUS, syllabusOf } from '@/content/syllabus';
import type { TopicPack } from '@/content/types';

const contentDir = fileURLToPath(new URL('../../../src/content/', import.meta.url));

/** Every topic pack under src/content/<course>/. */
async function loadPacks(): Promise<TopicPack[]> {
  const packs: TopicPack[] = [];
  for (const course of ['A', 'L', 'Q', 'E']) {
    let files: string[];
    try {
      files = readdirSync(join(contentDir, course)).filter((f) => f.endsWith('.pack.ts'));
    } catch {
      continue;
    }
    for (const f of files) {
      const mod = (await import(pathToFileURL(join(contentDir, course, f)).href)) as { pack: TopicPack };
      packs.push(mod.pack);
    }
  }
  return packs;
}

describe('syllabus', () => {
  it('lists 93 Foundation topics across four papers, and every paper of Intermediate and Final', () => {
    expect(['A', 'L', 'Q', 'E'].flatMap((id) => syllabusOf(id as CourseId))).toHaveLength(93);
    const sizes = Object.fromEntries(COURSE_IDS.slice(4).map((id) => [id, syllabusOf(id).length]));
    expect(sizes).toEqual({ B: 28, C: 16, T: 14, G: 13, K: 14, U: 13, F: 11, S: 6, R: 35, M: 15, V: 22, D: 25, X: 27, I: 8 });
    expect(syllabusOf('A')).toHaveLength(24);
    expect(syllabusOf('L')).toHaveLength(20);
    expect(syllabusOf('Q')).toHaveLength(26);
    expect(syllabusOf('E')).toHaveLength(23);
    expect(new Set(SYLLABUS.map((t) => t.id)).size).toBe(SYLLABUS.length);
    expect(SYLLABUS.find((t) => t.id === 'L01')?.weight).toBe('Up to 6 marks');
    expect(SYLLABUS.find((t) => t.id === 'A11')?.weight).toBe('15–20 marks');
    for (const t of SYLLABUS) {
      expect(t.id, t.id).toMatch(new RegExp(`^${t.courseId}\\d{2}$`));
      expect(t.unitId, t.id).toMatch(new RegExp(`^${t.courseId}-U\\d+$`));
      expect(t.weight, t.id).toMatch(/^(Up to \d+|[1-9]\d*(–\d+)?) (marks|questions)(, shared by \d+ topics)?$/);
    }
  });

  it('keeps topics in id order and each unit together', () => {
    for (const course of COURSE_IDS) {
      const ids = syllabusOf(course).map((t) => t.id);
      expect(ids).toEqual([...ids].sort());
      const units = syllabusOf(course).map((t) => t.unitId);
      const firstSeen = units.filter((u, i) => units.indexOf(u) === i);
      // A unit never reappears after another unit has started.
      expect(units.filter((u, i) => i === 0 || u !== units[i - 1])).toEqual(firstSeen);
    }
  });

  it('gives each unit one title', () => {
    const titles = new Map<string, Set<string>>();
    for (const t of SYLLABUS) titles.set(t.unitId, (titles.get(t.unitId) ?? new Set()).add(t.unitTitle));
    for (const [unit, set] of titles) expect([...set], unit).toHaveLength(1);
  });

  it('carries no chapter or unit numbering of any source in learner-facing text', () => {
    for (const t of SYLLABUS) {
      for (const text of [t.title, t.unitTitle, t.weight]) {
        expect(text, t.id).not.toMatch(/\b(Ch|Chapter|U)\s*\d|\(|\)|\b(he|she|him|his|hers|her)\b|\s{2}|^\s|\s$/i);
      }
    }
  });

  it('every pack topic is in the syllabus with the same course and unit', async () => {
    const packs = await loadPacks();
    expect(packs.length).toBeGreaterThan(0);
    for (const { topic } of packs) {
      const entry = SYLLABUS.find((t) => t.id === topic.id);
      expect(entry, topic.id).toBeDefined();
      expect(
        { courseId: entry?.courseId, unitId: entry?.unitId, unitTitle: entry?.unitTitle },
        topic.id,
      ).toEqual({ courseId: topic.courseId, unitId: topic.unitId, unitTitle: topic.unitTitle });
    }
  });
});
