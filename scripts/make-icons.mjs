// Generates the app icons from the single mark in scripts/icon-mark.svg.
// Run with `node scripts/make-icons.mjs`; the PNGs and icon.svg are committed, so this is only
// needed when the mark or the colours change.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
// QuantMaster's palette: the mark runs from indigo to violet on the dark navy page, under a soft indigo glow.
const BACKGROUND = '#0a0e1a';
const GLOW = 'rgba(99, 102, 241, 0.32)';
const MARK_FROM = '#4f46e5';
const MARK_TO = '#a855f7';

/** The mark's shapes without their <svg> wrapper, stroked with the indigo-to-violet gradient. */
async function readMark() {
  const svg = await readFile(join(root, 'scripts', 'icon-mark.svg'), 'utf8');
  const match = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(svg);
  if (!match) throw new Error('scripts/icon-mark.svg has no <svg> element.');
  return match[1].replace(/stroke="#[0-9a-f]+"/i, 'stroke="url(#mark)"');
}

/**
 * A 512 x 512 icon: the mark scaled about the centre, on a rounded or full-bleed background.
 * Maskable icons keep the mark inside the central safe zone (a circle of 40% of the width).
 */
function compose(mark, { scale, radius }) {
  const shift = (512 * (1 - scale)) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="glow" cx="0.25" cy="0.15" r="0.9">
      <stop offset="0" stop-color="${GLOW}" />
      <stop offset="1" stop-color="${BACKGROUND}" stop-opacity="0" />
    </radialGradient>
    <linearGradient id="mark" gradientUnits="userSpaceOnUse" x1="140" y1="84" x2="372" y2="428">
      <stop offset="0" stop-color="${MARK_FROM}" />
      <stop offset="1" stop-color="${MARK_TO}" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="${BACKGROUND}" />
  <rect width="512" height="512" rx="${radius}" fill="url(#glow)" />
  <g transform="translate(${shift} ${shift}) scale(${scale})">${mark}</g>
</svg>
`;
}

const mark = await readMark();
const rounded = compose(mark, { scale: 1, radius: 112 });
const maskable = compose(mark, { scale: 0.68, radius: 0 });
const appleTouch = compose(mark, { scale: 0.86, radius: 0 });

await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, 'icon.svg'), rounded);

const targets = [
  ['icon-192.png', rounded, 192],
  ['icon-512.png', rounded, 512],
  ['icon-maskable-512.png', maskable, 512],
  ['apple-touch-icon.png', appleTouch, 180],
  ['favicon-48.png', rounded, 48],
];
for (const [name, svg, size] of targets) {
  await sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9, palette: true }).toFile(join(outDir, name));
  console.log(`public/icons/${name} (${size} x ${size})`);
}
