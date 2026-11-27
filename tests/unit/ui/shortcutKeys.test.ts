import { describe, expect, it } from 'vitest';
import { isPaletteKey, type KeyPress } from '@/ui/shell/useShortcuts';

const press = (p: Partial<KeyPress> & { key: string }): KeyPress => ({
  code: '',
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...p,
});

describe('isPaletteKey', () => {
  it('is Ctrl K off Apple devices', () => {
    expect(isPaletteKey(press({ key: 'k', code: 'KeyK', ctrlKey: true }), false)).toBe(true);
    expect(isPaletteKey(press({ key: 'K', code: 'KeyK', ctrlKey: true }), false)).toBe(true);
    expect(isPaletteKey(press({ key: 'k', code: 'KeyK', metaKey: true }), false)).toBe(false);
    expect(isPaletteKey(press({ key: 'k', code: 'KeyK' }), false)).toBe(false);
  });

  it('is ⌘ K on Apple devices, leaving Ctrl K to text fields', () => {
    expect(isPaletteKey(press({ key: 'k', code: 'KeyK', metaKey: true }), true)).toBe(true);
    expect(isPaletteKey(press({ key: 'k', code: 'KeyK', ctrlKey: true }), true)).toBe(false);
  });

  it('reads the letter typed, so another Latin layout keeps its own Ctrl E or Ctrl T', () => {
    expect(isPaletteKey(press({ key: 'e', code: 'KeyK', ctrlKey: true }), false)).toBe(false);
    expect(isPaletteKey(press({ key: 't', code: 'KeyK', ctrlKey: true }), false)).toBe(false);
    // Dvorak's K sits where QWERTY has V.
    expect(isPaletteKey(press({ key: 'k', code: 'KeyV', ctrlKey: true }), false)).toBe(true);
  });

  it('falls back to the K position on a layout without Latin letters', () => {
    expect(isPaletteKey(press({ key: 'л', code: 'KeyK', ctrlKey: true }), false)).toBe(true);
    expect(isPaletteKey(press({ key: 'л', code: 'KeyK', metaKey: true }), true)).toBe(true);
    expect(isPaletteKey(press({ key: 'о', code: 'KeyJ', ctrlKey: true }), false)).toBe(false);
  });

  it('is not K with Alt or Shift too', () => {
    expect(isPaletteKey(press({ key: 'k', code: 'KeyK', ctrlKey: true, altKey: true }), false)).toBe(false);
    expect(isPaletteKey(press({ key: 'K', code: 'KeyK', ctrlKey: true, shiftKey: true }), false)).toBe(false);
  });
});
