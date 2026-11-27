'use client';

import { useCallback, useSyncExternalStore } from 'react';
import type { DeviceSettings, Skin } from '@/storage';
import { useStoreStatus } from '@/ui/store/StoreProvider';
import {
  DARK_QUERY,
  MOTION_MIRROR_KEY,
  REDUCED_MOTION_QUERY,
  resolveTheme,
  SKIN_MIRROR_KEY,
  THEME_COLORS,
  THEME_MIRROR_KEY,
  toSkin,
  type ResolvedTheme,
  type ThemeSetting,
} from './themeScript';

/** Live result of a media query; false on the server. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** The look the inline script would paint now, from the localStorage mirror and the device. */
export function mirroredTheme(): { skin: Skin; resolvedTheme: ResolvedTheme; reducedMotion: boolean } {
  let skin: string | null = null;
  let theme: string | null = null;
  let motion: string | null = null;
  try {
    skin = window.localStorage.getItem(SKIN_MIRROR_KEY);
    theme = window.localStorage.getItem(THEME_MIRROR_KEY);
    motion = window.localStorage.getItem(MOTION_MIRROR_KEY);
  } catch {
    // Storage blocked: follow the device.
  }
  const setting: ThemeSetting = theme === 'light' || theme === 'dark' ? theme : 'system';
  return {
    skin: toSkin(skin),
    resolvedTheme: resolveTheme(setting, window.matchMedia(DARK_QUERY).matches),
    reducedMotion: motion === 'on' || window.matchMedia(REDUCED_MOTION_QUERY).matches,
  };
}

/** Keeps the localStorage copy the inline script reads; storage may be unavailable. */
export function writeThemeMirror(settings: { skin: Skin } & Pick<DeviceSettings, 'theme' | 'reducedMotion'>): void {
  try {
    window.localStorage.setItem(SKIN_MIRROR_KEY, settings.skin);
    window.localStorage.setItem(THEME_MIRROR_KEY, settings.theme);
    window.localStorage.setItem(MOTION_MIRROR_KEY, settings.reducedMotion);
  } catch {
    // Private mode or blocked storage: the theme still applies, it just may flash on reload.
  }
}

/**
 * Points the browser frame (every `theme-color` meta, whatever its media) at the page background of
 * the look shown, so a chosen theme wins over the device's.
 */
export function writeThemeColor(skin: Skin, theme: ResolvedTheme): void {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = THEME_COLORS[skin][theme];
  }
}

export interface ThemeState {
  /** The look: QuantMaster unless Lumen is chosen. */
  skin: Skin;
  /** The setting: light, dark or follow the device. */
  theme: ThemeSetting;
  /** What is shown now. */
  resolvedTheme: ResolvedTheme;
  /** True when motion should be kept to a minimum (setting or device preference). */
  reducedMotion: boolean;
  /** Whether the values come from saved settings (false while the store opens). */
  fromSettings: boolean;
}

/** The current look, theme and motion preference from saved settings (defaults while the store opens). */
export function useTheme(): ThemeState {
  const status = useStoreStatus();
  const prefersDark = useMediaQuery(DARK_QUERY);
  const prefersReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const settings = status.status === 'ready' ? status.snapshot.settings : null;

  const theme: ThemeSetting = settings?.theme ?? 'system';
  const motion: DeviceSettings['reducedMotion'] = settings?.reducedMotion ?? 'system';

  return {
    skin: toSkin(settings?.skin),
    theme,
    resolvedTheme: resolveTheme(theme, prefersDark),
    reducedMotion: motion === 'on' || prefersReducedMotion,
    fromSettings: settings !== null,
  };
}
