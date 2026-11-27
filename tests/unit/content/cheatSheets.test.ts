import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CHEAT_SHEETS, cheatSheetFile, cheatSheetSheetFile, cheatSheetsForTopic } from '@/content/cheatSheets';
import { SYLLABUS } from '@/content/syllabus';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const publicFile = (rootPath: string) => join(ROOT, 'public', rootPath);

/** Pages in a PDF, by its page objects (the sheets are PDF 1.4 without object streams). */
function pdfPages(file: string): number {
  return (readFileSync(file).toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) ?? []).length;
}

describe('cheat sheets', () => {
  it('has one cheat sheet for each of the four papers', () => {
    expect(CHEAT_SHEETS.map((p) => p.courseId).sort()).toEqual(['A', 'E', 'L', 'Q']);
  });

  for (const paper of CHEAT_SHEETS) {
    describe(paper.name, () => {
      it('maps every sheet of the whole PDF, and the PDF has no sheet the map leaves out', () => {
        expect(pdfPages(publicFile(cheatSheetFile(paper)))).toBe(paper.sheets.length);
      });

      it('has each sheet as a one-sheet PDF, and no other file in its folder', () => {
        const expected = [cheatSheetFile(paper), ...paper.sheets.map((_, i) => cheatSheetSheetFile(paper, i + 1))];
        for (const file of expected) expect(pdfPages(publicFile(file)), file).toBe(file === expected[0] ? paper.sheets.length : 1);
        const names = readdirSync(publicFile(`/cheat-sheets/${paper.slug}`)).sort();
        expect(names).toEqual(expected.map((f) => f.split('/').pop()).sort());
      });

      it('keeps the HTML source the PDF was printed from', () => {
        expect(existsSync(join(ROOT, 'docs', 'cheat-sheets', 'source', `${paper.slug}.html`))).toBe(true);
      });

      it('names only topics of its own paper, each once a sheet', () => {
        const own = new Set(SYLLABUS.filter((t) => t.courseId === paper.courseId).map((t) => t.id));
        for (const sheet of paper.sheets) {
          expect(sheet.title.trim()).not.toBe('');
          expect(sheet.topics.length).toBeGreaterThan(0);
          expect(new Set(sheet.topics).size).toBe(sheet.topics.length);
          for (const id of sheet.topics) expect(own.has(id), `${id} on ${paper.name}`).toBe(true);
        }
      });

      it('covers every topic of the paper on at least one sheet', () => {
        const covered = new Set(paper.sheets.flatMap((s) => s.topics));
        const missing = SYLLABUS.filter((t) => t.courseId === paper.courseId && !covered.has(t.id)).map((t) => t.id);
        expect(missing).toEqual([]);
      });
    });
  }

  it('gives a topic its sheets in order, with the paths of the sheets and of the whole PDF', () => {
    expect(cheatSheetsForTopic('A09')).toEqual({
      paper: 'Accounting',
      whole: '/cheat-sheets/accounting/accounting-cheat-sheet.pdf',
      total: 8,
      sheets: [
        { sheet: 3, title: CHEAT_SHEETS[0]!.sheets[2]!.title, href: '/cheat-sheets/accounting/accounting-cheat-sheet-3-of-8.pdf' },
        { sheet: 4, title: CHEAT_SHEETS[0]!.sheets[3]!.title, href: '/cheat-sheets/accounting/accounting-cheat-sheet-4-of-8.pdf' },
      ],
    });
    expect(cheatSheetsForTopic('L20')?.sheets.map((s) => s.sheet)).toEqual([11, 12]);
    expect(cheatSheetsForTopic('Z99')).toBeNull();
  });
});
