import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CourseId, TopicPack } from '@/content/types';
import type { Template } from '@/generators/api';
import { syllabusOf } from '@/content/syllabus';
import { loadDenylist } from '../../../scripts/audit-originality';
import { guideIssues } from '../../../scripts/check-guide';

/**
 * Runs the checks of scripts/check-guide.ts over every written topic of an Intermediate or Final paper. Each paper has
 * its own test file (`guides.<paper>.test.ts`), so the papers are checked side by side.
 */
export function checkGuidePaper(paper: CourseId): void {
  const dir = join(process.cwd(), 'src', 'content', paper);
  const ids = readdirSync(dir).flatMap((f) => /^([A-Z]\d{2})\.pack\.ts$/.exec(f)?.[1] ?? []);
  const denylist = loadDenylist();

  describe(`guide topics of paper ${paper}`, () => {
    it('has a file for every topic of the syllabus, and no other', () => {
      expect(ids.sort()).toEqual(syllabusOf(paper).map((t) => t.id).sort());
    });

    it.each(ids)('%s passes the guide checks', async (id) => {
      // A plain path, not a pattern: a pattern is turned into a fixed list of files, which the test cache then keeps
      // after a new topic is added.
      const file = join(dir, `${id}.pack.ts`).replace(/\\/g, '/');
      const { pack, templates } = (await import(/* @vite-ignore */ file)) as { pack: TopicPack; templates: Template[] };
      expect(pack.topic.id).toBe(id);
      expect(guideIssues(pack, templates, denylist)).toEqual([]);
    });
  });
}
