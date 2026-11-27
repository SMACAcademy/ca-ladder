import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Reads src/ui/theme/tokens.css as the browser would see each skin × mode block, and checks the
 * contrast floors: text 4.5:1, large text, hues, focus and control borders 3:1.
 */
const css = readFileSync(new URL('../../../src/ui/theme/tokens.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

interface Block {
  selectors: string[];
  decls: Record<string, string>;
}

/** Every innermost rule: its selector list and declarations (at-rule wrappers are skipped). */
const blocks: Block[] = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
  selectors: (m[1] ?? '').split(',').map((s) => s.trim()),
  decls: Object.fromEntries(
    (m[2] ?? '')
      .split(';')
      .map((d) => d.trim())
      .filter((d) => d.startsWith('--'))
      .map((d) => {
        const i = d.indexOf(':');
        return [d.slice(0, i).trim(), d.slice(i + 1).trim().replace(/\s+/g, ' ')];
      }),
  ),
}));

function blockFor(selector: string): Record<string, string> {
  const found = blocks.filter((b) => b.selectors.includes(selector));
  expect(found, selector).toHaveLength(1);
  return found[0]!.decls;
}

type Rgba = [number, number, number, number];

function parseColour(value: string): Rgba {
  const v = value.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v)?.[1];
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)).concat(1) as Rgba;
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(v)?.[1];
  if (fn) {
    const [r = 0, g = 0, b = 0, a = 1] = fn.split(/[\s,/]+/).filter(Boolean).map(Number);
    return [r, g, b, a];
  }
  throw new Error(`Not a colour: ${value}`);
}

/** `top` painted over an opaque `base`. */
function over(top: Rgba, base: Rgba): Rgba {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i]! * a + base[i]! * (1 - a)).concat(1) as Rgba;
}

/** Every colour stop written as rgba() in a gradient or shadow value. */
const stops = (value: string): Rgba[] => [...value.matchAll(/rgba?\([^)]+\)/g)].map((m) => parseColour(m[0]));

function luminance([r, g, b]: Rgba): number {
  const [lr, lg, lb] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const COMBINATIONS = [
  ['quantmaster', 'light'],
  ['quantmaster', 'dark'],
  ['lumen', 'light'],
  ['lumen', 'dark'],
] as const;

const selectorOf = (skin: string, mode: string) => `[data-skin='${skin}'][data-theme='${mode}']`;

const HUES = ['learn', 'correct', 'review', 'challenge', 'wrong', 'paper-a', 'paper-l', 'paper-q', 'paper-e'];
const AVATARS = [0, 1, 2, 3, 4, 5].map((i) => `avatar-${i}`);

const COLOUR_TOKENS = [
  'bg', 'surface', 'surface-2', 'fg', 'muted', 'divider', 'control-border', 'accent', 'accent-strong', 'accent-fg', 'accent-soft',
  'danger', 'danger-fg', 'warning-bg', 'warning-fg', 'focus', 'ring-track', 'scrim', ...AVATARS,
  ...HUES.flatMap((h) => [h, `${h}-soft`]),
];
const EFFECT_TOKENS = ['bg-image', 'surface-grad', 'shadow-card', 'shadow-glow'];
const SKIN_TOKENS = ['font-sans', 'font-display', 'radius-card', 'radius-control'];

describe('tokens.css', () => {
  it('every text and control pair meets its contrast floor in every skin and mode', () => {
    const failures: string[] = [];
    for (const [skin, mode] of COMBINATIONS) {
      const t = blockFor(selectorOf(skin, mode));
      const c = (name: string) => parseColour(t[`--${name}`] ?? `missing --${name}`);
      const surface = c('surface');
      const bg = c('bg');
      // The page gradient and the card fill, at their strongest (every tint stacked).
      const pageWorst = stops(t['--bg-image'] ?? '').reduce((base, stop) => over(stop, base), bg);
      const cardWorst = stops(t['--surface-grad'] ?? '').reduce((base, stop) => over(stop, base), surface);
      const backgrounds: Record<string, Rgba> = {
        bg,
        surface,
        'surface-2': c('surface-2'),
        'bg-image': pageWorst,
        'surface-grad': cardWorst,
        'accent-soft': over(c('accent-soft'), surface),
      };
      const check = (fg: string, fgColour: Rgba, bgName: string, bgColour: Rgba, floor: number) => {
        const ratio = contrast(fgColour, bgColour);
        if (ratio < floor) failures.push(`${skin} ${mode}: ${fg} on ${bgName} is ${ratio.toFixed(2)}, under ${floor}`);
      };

      // Body text, secondary text and accent or danger text, wherever it sits.
      for (const text of ['fg', 'muted', 'accent']) {
        for (const [name, colour] of Object.entries(backgrounds)) check(text, c(text), name, colour, 4.5);
      }
      for (const name of ['bg', 'surface', 'surface-2']) check('danger', c('danger'), name, backgrounds[name]!, 4.5);
      // Text on filled controls and notices.
      check('accent-fg', c('accent-fg'), 'accent', c('accent'), 4.5);
      // The primary button runs from accent to accent-strong.
      check('accent-fg', c('accent-fg'), 'accent-strong', c('accent-strong'), 4.5);
      check('danger-fg', c('danger-fg'), 'danger', c('danger'), 4.5);
      check('warning-fg', c('warning-fg'), 'warning-bg', over(c('warning-bg'), bg), 4.5);
      // Control borders and the focus ring.
      for (const name of ['bg', 'surface']) {
        check('control-border', c('control-border'), name, backgrounds[name]!, 3);
        check('focus', c('focus'), name, backgrounds[name]!, 3);
      }
      // The progress ring's arc stands out from its track.
      check('accent', c('accent'), 'ring-track', over(c('ring-track'), surface), 3);
      // Hues, as large text, icons and borders, on cards and on their own soft fill.
      for (const hue of HUES) {
        check(hue, c(hue), 'surface', surface, 3);
        check(hue, c(hue), `${hue}-soft`, over(c(`${hue}-soft`), surface), 3);
      }
      // Avatar initials are large and bold, on the raised surface.
      for (const avatar of AVATARS) check(avatar, c(avatar), 'surface-2', c('surface-2'), 3);
    }
    expect(failures).toEqual([]);
  });

  it('text stays readable on the screens’ hue fills in every skin and mode', () => {
    const failures: string[] = [];
    for (const [skin, mode] of COMBINATIONS) {
      const t = blockFor(selectorOf(skin, mode));
      const c = (name: string) => parseColour(t[`--${name}`] ?? `missing --${name}`);
      const surface = c('surface');
      const check = (fg: string, bgName: string, bgColour: Rgba, floor: number) => {
        const ratio = contrast(c(fg), bgColour);
        if (ratio < floor) failures.push(`${skin} ${mode}: ${fg} on ${bgName} is ${ratio.toFixed(2)}, under ${floor}`);
      };
      // Feedback, paper tiles and headers, mistake notes: a hue's soft fill over a card.
      // Only single fills are checked. A soft fill stacked on another (a tag inside a verdict frame) takes muted and
      // danger text under 4.5:1 in some skins, so text inside a nested soft fill stays fg.
      for (const hue of HUES) {
        const fill = over(c(`${hue}-soft`), surface);
        for (const text of ['fg', 'muted']) check(text, `${hue}-soft`, fill, 4.5);
      }
      // A missed figure is marked in danger red inside the feedback, whatever its verdict.
      for (const verdict of ['correct', 'review', 'wrong']) check('danger', `${verdict}-soft`, over(c(`${verdict}-soft`), surface), 4.5);
      // The greeting and result cards: an accent wash in one corner and a challenge wash in the other (they never overlap).
      for (const wash of ['accent-soft', 'challenge-soft']) {
        for (const text of ['fg', 'muted', 'accent']) check(text, wash, over(c(wash), surface), 4.5);
      }
      // Stat pill icons sit on the raised surface.
      for (const hue of HUES) check(hue, 'surface-2', c('surface-2'), 3);
    }
    expect(failures).toEqual([]);
  });

  it('defines every token for each skin and mode', () => {
    for (const [skin, mode] of COMBINATIONS) {
      const t = blockFor(selectorOf(skin, mode));
      const missing = [...COLOUR_TOKENS, ...EFFECT_TOKENS].filter((name) => !(`--${name}` in t));
      expect(missing, `${skin} ${mode}`).toEqual([]);
    }
    for (const skin of ['quantmaster', 'lumen']) {
      const t = blockFor(`[data-skin='${skin}']`);
      expect(SKIN_TOKENS.filter((name) => !(`--${name}` in t)), skin).toEqual([]);
    }
  });

  it('applies QuantMaster when no skin is set', () => {
    // Before the inline script runs, or if storage is blocked, :root carries QuantMaster light.
    expect(blocks.find((b) => b.selectors.includes(selectorOf('quantmaster', 'light')))?.selectors).toContain(':root');
    expect(blocks.find((b) => b.selectors.includes(`[data-skin='quantmaster']`))?.selectors).toContain(':root');
    // A saved dark theme without a saved skin is QuantMaster dark.
    expect(blocks.find((b) => b.selectors.includes(selectorOf('quantmaster', 'dark')))?.selectors).toContain(
      ":root:not([data-skin])[data-theme='dark']",
    );
    // A dark device before the script runs is QuantMaster dark too.
    expect(blockFor(':root:not([data-theme])')).toEqual(blockFor(selectorOf('quantmaster', 'dark')));
  });

  it('QuantMaster uses Inter throughout and Lumen uses Outfit for display type', () => {
    expect(blockFor(`[data-skin='quantmaster']`)['--font-sans']).toMatch(/^var\(--font-inter\)/);
    expect(blockFor(`[data-skin='quantmaster']`)['--font-display']).toMatch(/^var\(--font-inter\)/);
    expect(blockFor(`[data-skin='lumen']`)['--font-sans']).toMatch(/^system-ui/);
    expect(blockFor(`[data-skin='lumen']`)['--font-display']).toMatch(/^var\(--font-outfit\)/);
  });
});
