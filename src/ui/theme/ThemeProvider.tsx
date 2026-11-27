'use client';

import { useLayoutEffect, type ReactNode } from 'react';
import { useStoreStatus } from '@/ui/store/StoreProvider';
import { REDUCE_MOTION_CLASS } from './themeScript';
import { mirroredTheme, useTheme, writeThemeColor, writeThemeMirror } from './useTheme';

/**
 * Applies `data-skin`, `data-theme` and the reduced-motion class to <html> from the saved settings,
 * sets the browser frame's `theme-color` to match, follows the device live when the setting is
 * "system", and keeps the localStorage mirror
 * that the inline <head> script reads before first paint.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { skin, resolvedTheme, reducedMotion, fromSettings } = useTheme();
  const status = useStoreStatus();
  const settings = status.status === 'ready' ? status.snapshot.settings : null;
  const themeSetting = settings?.theme;
  const motionSetting = settings?.reducedMotion;

  // Layout effect: runs before paint. Until settings are read, repeat what the inline
  // script did (React's development remount clears attributes on <html>).
  useLayoutEffect(() => {
    const applied = fromSettings ? { skin, resolvedTheme, reducedMotion } : mirroredTheme();
    const root = document.documentElement;
    root.setAttribute('data-skin', applied.skin);
    root.setAttribute('data-theme', applied.resolvedTheme);
    root.classList.toggle(REDUCE_MOTION_CLASS, applied.reducedMotion);
    writeThemeColor(applied.skin, applied.resolvedTheme);
  }, [fromSettings, skin, resolvedTheme, reducedMotion]);

  useLayoutEffect(() => {
    // Once settings are read, `skin` is the saved one (QuantMaster when none is saved).
    if (themeSetting && motionSetting) writeThemeMirror({ skin, theme: themeSetting, reducedMotion: motionSetting });
  }, [skin, themeSetting, motionSetting]);

  return children;
}
