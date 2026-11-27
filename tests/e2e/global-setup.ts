import type { FullConfig } from '@playwright/test';

/**
 * Routes compiled before the tests start, so `next dev` is not compiling under parallel load. Every
 * route the suite opens is listed: a route compiled on first request (once `/play/`, right after a
 * production build) took longer than a whole 30 s test.
 */
const DEV_WARM_ROUTES = [
  '/',
  '/learners/',
  '/settings/',
  '/offline/',
  '/play/',
  '/practice/',
  '/practice/topic/',
  '/practice/play/',
  '/practice/marathon/',
  '/mistakes/',
  '/progress/',
  '/mock/',
  '/mock/run/',
  '/mock/result/',
  '/topic/A09/',
  '/topic/A09/sheet/',
  '/topic/Q05/',
  '/course/A/',
  '/course/Q/',
  '/cards/',
];
/**
 * Against the static export (`BASE=static`): the same routes. Each page and the scripts and styles
 * it names are fetched once, so the first parallel navigations do not all hit a cold server and
 * disk at the same time.
 */
const STATIC_WARM_ROUTES = DEV_WARM_ROUTES;

/** `/_next/...` script and style URLs named in a page. */
function assetsOf(html: string): string[] {
  const found = new Set<string>();
  for (const match of html.matchAll(/(?:src|href)="(\/_next\/[^"]+\.(?:js|css))"/g)) {
    if (match[1]) found.add(match[1]);
  }
  return [...found];
}

export default async function globalSetup(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) return;
  const isStatic = process.env.BASE === 'static';
  const assets = new Set<string>();
  for (const route of isStatic ? STATIC_WARM_ROUTES : DEV_WARM_ROUTES) {
    const response = await fetch(new URL(route, baseURL));
    const html = await response.text();
    for (const asset of assetsOf(html)) assets.add(asset);
    // A click on a link fetches the route's RSC payload rather than its HTML, which `next dev` compiles
    // apart: the first click-through to a cold route on CI once took longer than the 10 s URL wait.
    if (!isStatic) await (await fetch(new URL(route, baseURL), { headers: { RSC: '1' } })).arrayBuffer();
  }
  await Promise.all(
    [...assets].map(async (asset) => {
      const response = await fetch(new URL(asset, baseURL));
      await response.arrayBuffer();
    }),
  );
}
