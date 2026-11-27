'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import { typingInto } from '@/ui/components/typingInto';

/** What the app-wide keys have open: the "Go to…" palette, the keyboard shortcuts sheet, or neither. */
export type ShortcutOverlay = 'palette' | 'shortcuts' | null;

/** The parts of a key press that decide whether it opens the palette. */
export type KeyPress = Pick<KeyboardEvent, 'key' | 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>;

/**
 * True for the palette's key: ⌘ K on Apple devices (Ctrl K stays the text fields' delete-to-end there),
 * Ctrl K elsewhere. The K is read from the character typed, so on Dvorak or Colemak the key printed K is
 * meant; only a layout without Latin letters (Cyrillic, say) falls back to the key in the K position.
 */
export function isPaletteKey(e: KeyPress, apple: boolean): boolean {
  const mod = apple ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  if (!mod || e.altKey || e.shiftKey) return false;
  const key = e.key.toLowerCase();
  if (key === 'k') return true;
  return !/^[a-z]$/.test(key) && e.code === 'KeyK';
}

/**
 * The app-wide keys: Ctrl K (⌘ K) opens "Go to…" from anywhere, even a text field; "?" opens the
 * keyboard shortcuts unless a text field has focus. Neither opens over another open dialog, and no
 * other key is touched, so a screen's own keys (the catalogue's "/") keep working.
 */
export function useShortcuts(): { overlay: ShortcutOverlay; setOverlay: (next: ShortcutOverlay) => void } {
  const [overlay, setOverlay] = useState<ShortcutOverlay>(null);

  useEffect(() => {
    const apple = onApple();
    const onKey = (e: KeyboardEvent) => {
      // A held key repeats, and a key pressed while composing text (an IME) belongs to the composition.
      if (e.defaultPrevented || e.repeat || e.isComposing) return;
      const modK = isPaletteKey(e, apple);
      const help = e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !typingInto(e.target);
      if (!modK && !help) return;
      e.preventDefault();
      // A dialog already open (this one or a screen's) keeps the keyboard.
      if (document.querySelector('dialog[open]')) return;
      setOverlay(modK ? 'palette' : 'shortcuts');
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return { overlay, setOverlay };
}

const OpenPaletteContext = createContext<() => void>(() => undefined);

/** Gives the sidebar's "Go to…" button the way to open the palette. */
export const OpenPaletteProvider = OpenPaletteContext.Provider;

export function useOpenPalette(): () => void {
  return useContext(OpenPaletteContext);
}

const noSubscribe = () => () => undefined;

/** True on Apple devices (Mac, iPhone, iPad), read in the browser only. */
function onApple(): boolean {
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform;
  return /mac|iphone|ipad|ipod/i.test(platform) || /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
}

/**
 * "⌘" on Apple devices, "Ctrl" elsewhere. The server and the first render say "Ctrl"; the device is
 * read only after hydration, so the two never differ.
 */
export function useModKeyLabel(): 'Ctrl' | '⌘' {
  return useSyncExternalStore(noSubscribe, () => (onApple() ? '⌘' : 'Ctrl'), () => 'Ctrl');
}
