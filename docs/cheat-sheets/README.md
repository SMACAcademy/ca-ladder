# Revision cheat sheets

One revision cheat sheet for each paper, written by SMAC Academy from its own class notes and the syllabus: A4 sheets
of rules, formats, formulas, mnemonics and exam traps. Each topic page links to the sheets that cover it.

| Paper | Sheets | Whole PDF |
|---|---|---|
| Paper 1 Accounting | 8 | `public/cheat-sheets/accounting/accounting-cheat-sheet.pdf` |
| Paper 2 Business Laws | 12 | `public/cheat-sheets/business-laws/business-laws-cheat-sheet.pdf` |
| Paper 3 Quantitative Aptitude | 8 | `public/cheat-sheets/quantitative-aptitude/quantitative-aptitude-cheat-sheet.pdf` |
| Paper 4 Business Economics | 7 | `public/cheat-sheets/business-economics/business-economics-cheat-sheet.pdf` |

## Where things are

- **Sources:** `docs/cheat-sheets/source/<paper>.html`, one self-contained HTML document a paper, with its own A4
  print styles. The PDFs were printed from them with Chromium (Playwright).
- **PDFs:** `public/cheat-sheets/<paper>/`: the whole PDF, and each sheet on its own as
  `<paper>-cheat-sheet-<n>-of-<total>.pdf` (the pages copied as they are, so a single sheet looks exactly like
  the same sheet in the whole PDF).
- **Map of sheets to topics:** [src/content/cheatSheets.ts](../../src/content/cheatSheets.ts). For every sheet: what
  it covers and the topic ids, main sections first, then the topics its traps or memory boxes touch. A sheet may
  cover several topics; every topic of the syllabus is on at least one sheet.
- **Offline:** the PDFs (about 11 MB) are not saved by the service worker or a paper download; they open when online.

## Fix or update a sheet

1. Edit the source HTML and print it again to A4 with Chromium, with the same header and footer, to replace the
   whole PDF in `public/cheat-sheets/<paper>/`.
2. Split it into single sheets: `pip install pymupdf`, then `python scripts/split-cheat-sheets.py`.
3. If sheets were added, removed or reordered, update `src/content/cheatSheets.ts`.
4. Run `npm run check:core`. The cheat sheet test checks the sheet counts against the PDFs, the files in each
   folder, and every topic id against the syllabus.

Write in your own words, as for all content ([CONTRIBUTING.md](../../CONTRIBUTING.md)). The sheets are content under
CC BY-NC-SA 4.0 ([LICENSE-CONTENT.md](../../LICENSE-CONTENT.md)) and the [disclaimer](../../DISCLAIMER.md) applies.
