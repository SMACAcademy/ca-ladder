/**
 * Theme bootstrapping shared by the inline <head> script (runs before first paint) and
 * ThemeProvider. IndexedDB settings are the source of truth; localStorage only mirrors
 * them so the first paint already has the right look and theme.
 */

import type { Skin } from '@/storage/types';

export type ThemeSetting = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

/** The look used when none is saved (new devices, older backups). */
export const DEFAULT_SKIN: Skin = 'quantmaster';

export const SKIN_MIRROR_KEY = 'fl-skin';
export const THEME_MIRROR_KEY = 'fl-theme';
export const MOTION_MIRROR_KEY = 'fl-motion';
export const REDUCE_MOTION_CLASS = 'reduce-motion';

export const DARK_QUERY = '(prefers-color-scheme: dark)';
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * The page background of each look in each mode (see tokens.css), for the browser frame's
 * `theme-color`. The manifest keeps QuantMaster light.
 */
export const THEME_COLORS: Record<Skin, Record<ResolvedTheme, string>> = {
  quantmaster: { light: '#f6f7fb', dark: '#0a0e1a' },
  lumen: { light: '#f4f6fb', dark: '#070b17' },
};

export function resolveTheme(setting: ThemeSetting, prefersDark: boolean): ResolvedTheme {
  if (setting === 'system') return prefersDark ? 'dark' : 'light';
  return setting;
}

/** A saved skin, or the default when nothing (or something unknown) is saved. */
export function toSkin(value: string | null | undefined): Skin {
  return value === 'lumen' ? 'lumen' : DEFAULT_SKIN;
}

/**
 * The id of the `theme-color` meta the inline script puts first in <head>, so the browser frame has the
 * look's colour from the first paint. The layout's own metas are left as rendered: React matches them on
 * hydration by their attributes, and adds copies of any whose content was changed. React leaves this
 * extra meta alone (removing it would break React's hold on <head>); `writeThemeColor` keeps it in step
 * with the others.
 */
export const FRAME_META_ID = 'fl-frame-color';

/**
 * Plain ES5 so it runs anywhere; any failure leaves the CSS default (QuantMaster, device theme). It also
 * adds the first-paint `theme-color` meta (see `FRAME_META_ID`); the first matching one in the document wins.
 */
export const themeScript = `(function(){try{var d=document.documentElement,s=window.localStorage,k=s.getItem("${SKIN_MIRROR_KEY}"),t=s.getItem("${THEME_MIRROR_KEY}"),m=s.getItem("${MOTION_MIRROR_KEY}");function q(x){return !!(window.matchMedia&&window.matchMedia(x).matches)}if(k!=="lumen")k="${DEFAULT_SKIN}";d.setAttribute("data-skin",k);if(t!=="light"&&t!=="dark")t=q("${DARK_QUERY}")?"dark":"light";d.setAttribute("data-theme",t);if(m==="on"||q("${REDUCED_MOTION_QUERY}"))d.classList.add("${REDUCE_MOTION_CLASS}");var c=t=="dark"?(k=="lumen"?"${THEME_COLORS.lumen.dark}":"${THEME_COLORS.quantmaster.dark}"):k=="lumen"?"${THEME_COLORS.lumen.light}":"${THEME_COLORS.quantmaster.light}",x=document.createElement("meta");x.name="theme-color";x.content=c;x.id="${FRAME_META_ID}";document.head.insertBefore(x,document.head.firstChild)}catch(e){}})();`;
