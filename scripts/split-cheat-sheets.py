"""Split each paper's cheat sheet PDF into one PDF per A4 sheet.

Reads public/cheat-sheets/<slug>/<slug>-cheat-sheet.pdf and writes <slug>-cheat-sheet-<n>-of-<total>.pdf beside it.
The pages are copied as they are (nothing is re-rendered), so each single sheet looks exactly like the same sheet
in the whole PDF. Run it after replacing a whole PDF, then update src/content/cheatSheets.ts if the sheets changed:

    pip install pymupdf
    python scripts/split-cheat-sheets.py

See docs/cheat-sheets/README.md.
"""
import pathlib
import sys

import fitz  # PyMuPDF

ROOT = pathlib.Path(__file__).resolve().parent.parent / "public" / "cheat-sheets"
PAPERS = {
    "accounting": "Accounting",
    "business-laws": "Business Laws",
    "quantitative-aptitude": "Quantitative Aptitude",
    "business-economics": "Business Economics",
}


def split(slug: str, name: str) -> None:
    folder = ROOT / slug
    whole = fitz.open(folder / f"{slug}-cheat-sheet.pdf")
    total = whole.page_count
    for old in folder.glob(f"{slug}-cheat-sheet-*-of-*.pdf"):
        old.unlink()
    for i in range(total):
        single = fitz.open()
        single.insert_pdf(whole, from_page=i, to_page=i)
        single.set_metadata({
            "title": f"CA Foundation {name} cheat sheet, sheet {i + 1} of {total}",
            "creator": "Foundation Ladder (SMAC Academy)",
        })
        single.save(folder / f"{slug}-cheat-sheet-{i + 1}-of-{total}.pdf", garbage=4, deflate=True)
    print(f"{slug}: {total} sheets")


if __name__ == "__main__":
    for slug, name in PAPERS.items():
        split(slug, name)
    sys.exit(0)
