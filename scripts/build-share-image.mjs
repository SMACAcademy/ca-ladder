/**
 * Draws the link-preview picture (public/share/ca-ladder.png, 1200 × 630): what LinkedIn, WhatsApp, X and others
 * show when someone shares the site. It is drawn as HTML in Playwright's Chromium and saved as a PNG, so it can be
 * redrawn after a change of name or wording:  node scripts/build-share-image.mjs
 */
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'share', 'ca-ladder.png');
// Inlined: a page set from a string may not load file: URLs.
const font = async (file) => `data:font/woff2;base64,${(await readFile(join(ROOT, 'src', 'fonts', file))).toString('base64')}`;
const INTER = await font('Inter-Variable.woff2');
const OUTFIT = await font('Outfit-Variable.woff2');

const PAPERS = [
  ['Accounting', '#f59e0b'],
  ['Business Laws', '#34d399'],
  ['Quantitative Aptitude', '#38bdf8'],
  ['Business Economics', '#f472b6'],
];

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(${INTER}); font-weight: 100 900; }
@font-face { font-family: Outfit; src: url(${OUTFIT}); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; font-family: Inter, sans-serif; color: #e2e8f0;
  background: radial-gradient(900px 520px at 85% 20%, rgba(99,102,241,.45), transparent 60%),
              radial-gradient(700px 420px at 0% 100%, rgba(236,72,153,.22), transparent 60%), #0b1020; }
.wrap { position: absolute; inset: 0; padding: 64px 72px; display: flex; flex-direction: column; }
.brand { display: flex; align-items: center; gap: 16px; font-family: Outfit, sans-serif; font-size: 40px; font-weight: 800; color: #fff; }
.brand svg { width: 52px; height: 52px; color: #a5b4fc; }
h1 { margin-top: 56px; max-width: 700px; font-family: Outfit, sans-serif; font-size: 72px; line-height: 1.04; font-weight: 800; color: #fff; letter-spacing: -1px; }
h1 span { background: linear-gradient(90deg, #a5b4fc, #f0abfc); -webkit-background-clip: text; color: transparent; }
.lede { margin-top: 24px; font-size: 27px; color: #cbd5e1; }
.papers { margin-top: auto; display: flex; gap: 12px; flex-wrap: wrap; }
.paper { padding: 10px 18px; border-radius: 999px; font-size: 22px; font-weight: 600; background: rgba(255,255,255,.07); border: 2px solid var(--c); color: #fff; }
.ladder { position: absolute; right: 100px; top: 140px; width: 200px; height: 320px; }
.url { position: absolute; right: 72px; top: 76px; font-size: 22px; color: #94a3b8; }
</style></head><body>
<svg class="ladder" viewBox="0 0 250 400" aria-hidden="true">
  <line x1="40" y1="390" x2="40" y2="10" stroke="#6366f1" stroke-opacity=".7" stroke-width="10" stroke-linecap="round"/>
  <line x1="210" y1="390" x2="210" y2="10" stroke="#6366f1" stroke-opacity=".7" stroke-width="10" stroke-linecap="round"/>
  ${PAPERS.map(([, c], i) => `<line x1="40" x2="210" y1="${330 - i * 85}" y2="${330 - i * 85}" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`).join('')}
  <circle cx="125" cy="${330 - 3 * 85 - 26}" r="16" fill="#fbbf24"/>
</svg>
<div class="wrap">
  <div class="brand"><svg viewBox="0 0 24 24"><path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>CA Ladder</div>
  <h1>Climb CA Foundation, <span>one rung at a time</span></h1>
  <p class="lede">Free practice for all four papers · works offline · no sign-in</p>
  <div class="papers">${PAPERS.map(([name, c]) => `<span class="paper" style="--c:${c}">${name}</span>`).join('')}</div>
</div>
<p class="url">smacacademy.github.io/ca-ladder</p>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await mkdir(dirname(OUT), { recursive: true });
  await page.screenshot({ path: OUT, type: 'png' });
  console.log(`Wrote ${OUT}`);
} finally {
  await browser.close();
}
