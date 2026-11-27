import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { FRAME_META_ID, THEME_COLORS, themeScript } from '@/ui/theme/themeScript';

/**
 * Runs the inline <head> script against a stand-in page: as much of `document`, `localStorage` and
 * `matchMedia` as it reads, and a <head> holding the layout's two `theme-color` metas. `frame` is the
 * head's `theme-color` contents in order, `added` the id of any meta the script put there. `storage`
 * null makes every storage read throw (blocked storage).
 */
function run({ storage, dark = false }: { storage: Record<string, string> | null; dark?: boolean }) {
  const attributes = new Map<string, string>();
  const classes = new Set<string>();
  const localStorage = {
    getItem(key: string) {
      if (storage === null) throw new Error('SecurityError');
      return storage[key] ?? null;
    },
  };
  const window = {
    localStorage,
    matchMedia: (query: string) => ({ matches: dark && query === '(prefers-color-scheme: dark)' }),
  };
  type Meta = { name: string; content: string; id: string };
  const head: Meta[] = [THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.dark].map((content) => ({ name: 'theme-color', content, id: '' }));
  const document = {
    documentElement: {
      setAttribute: (name: string, value: string) => attributes.set(name, value),
      classList: { add: (name: string) => classes.add(name) },
    },
    createElement: (): Meta => ({ name: '', content: '', id: '' }),
    head: {
      get firstChild() {
        return head[0] ?? null;
      },
      insertBefore: (node: Meta, before: Meta | null) => head.splice(before ? head.indexOf(before) : head.length, 0, node),
    },
  };
  runInNewContext(themeScript, { window, document });
  const frame = head.filter((m) => m.name === 'theme-color').map((m) => m.content);
  return { skin: attributes.get('data-skin'), theme: attributes.get('data-theme'), classes, frame, added: head.find((m) => m.id)?.id };
}

describe('themeScript', () => {
  it('paints the saved look and theme, and puts its colour first for the browser frame, leaving the layout’s metas as rendered', () => {
    expect(run({ storage: { 'fl-skin': 'lumen', 'fl-theme': 'dark' } })).toMatchObject({
      skin: 'lumen',
      theme: 'dark',
      frame: [THEME_COLORS.lumen.dark, THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.dark],
      added: FRAME_META_ID,
    });
  });

  it('a chosen theme wins over the device for the frame colour too', () => {
    expect(run({ storage: { 'fl-skin': 'quantmaster', 'fl-theme': 'light' }, dark: true })).toMatchObject({
      theme: 'light',
      frame: [THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.dark],
      added: FRAME_META_ID,
    });
  });

  it('a saved Lumen light look gives Lumen light to the frame', () => {
    expect(run({ storage: { 'fl-skin': 'lumen', 'fl-theme': 'light' }, dark: true })).toMatchObject({
      frame: [THEME_COLORS.lumen.light, THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.dark],
      added: FRAME_META_ID,
    });
  });

  it('follows the device on a new device: QuantMaster, dark when the device is dark', () => {
    expect(run({ storage: {}, dark: true })).toMatchObject({
      skin: 'quantmaster',
      theme: 'dark',
      frame: [THEME_COLORS.quantmaster.dark, THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.dark],
      added: FRAME_META_ID,
    });
  });

  it('leaves the CSS defaults, without an error, when storage throws', () => {
    let result: ReturnType<typeof run> | undefined;
    expect(() => {
      result = run({ storage: null, dark: true });
    }).not.toThrow();
    expect(result).toEqual({
      skin: undefined,
      theme: undefined,
      classes: new Set(),
      frame: [THEME_COLORS.quantmaster.light, THEME_COLORS.quantmaster.dark],
      added: undefined,
    });
  });
});
