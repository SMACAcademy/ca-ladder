/**
 * The path the site is served under: '' at a domain's root (local runs and tests), `/<repository>` on GitHub Pages.
 * Set at build time with NEXT_PUBLIC_BASE_PATH (next.config.ts passes the same value to Next as `basePath`).
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * A root path (`/outline.2.json`) as the browser must ask for it. Next adds the base path to `<Link>` and the
 * router by itself; everything else (fetch, the worker, plain `<a>` and `<img>`, metadata icons) goes through here.
 */
export function withBase(path: string): string {
  if (!path.startsWith('/')) throw new Error(`withBase takes a root path, not "${path}"`);
  return `${BASE_PATH}${path}`;
}
