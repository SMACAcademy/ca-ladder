/**
 * Test-only switches. Every use is gated by `isTestMode()`, which is a build-time constant
 * (`NEXT_PUBLIC_*` is inlined), so production builds drop the gated code.
 */
export function isTestMode(): boolean {
  return process.env.NEXT_PUBLIC_TEST_MODE === '1';
}

/** In test mode only: `?__noidb=1` makes the app open the in-memory store, as if IndexedDB were blocked. */
export function shouldForceMemoryStore(): boolean {
  if (!isTestMode()) return false;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('__noidb') === '1';
}

/**
 * In test mode only: `?__sw=1` asks for the service worker on this page load (test-mode builds
 * otherwise never register it). Gated here, next to `isTestMode()`, so a production build drops the
 * switch's name along with the code (scripts/check-no-test-code.mjs fails if it is left in).
 */
export function testAsksForServiceWorker(search: string): boolean {
  if (!isTestMode()) return false;
  return new URLSearchParams(search).get('__sw') === '1';
}
