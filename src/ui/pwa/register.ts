import { isTestMode, testAsksForServiceWorker } from '@/test/testMode';
import { withBase } from '@/ui/basePath';

/** Where the build script writes the worker (see scripts/build-sw.mjs). */
export const SERVICE_WORKER_URL = withBase('/sw.js');

export interface RegisterEnvironment {
  nodeEnv: string | undefined;
  testMode: boolean;
  /** In test mode: the page asked for the worker with `?__sw=1` (see testAsksForServiceWorker). */
  workerRequested: boolean;
}

/**
 * Only production builds register the worker, so `next dev` never serves stale pages from a cache.
 * In test mode a test turns it on for one page load with `?__sw=1`.
 */
export function shouldRegisterServiceWorker({ nodeEnv, testMode, workerRequested }: RegisterEnvironment): boolean {
  if (nodeEnv !== 'production') return false;
  if (testMode) return workerRequested;
  return true;
}

export interface WorkerSession {
  container: ServiceWorkerContainer;
  /** Reloads the page. */
  reload: () => void;
  /**
   * Called when a new version has been saved and is waiting. `apply` asks it to take over; the page
   * then reloads by itself once it has.
   */
  onUpdateReady: (apply: () => void) => void;
}

/** Registers the worker and wires update handling. Returns a function that stops listening. */
export function startServiceWorker({ container, reload, onUpdateReady }: WorkerSession): () => void {
  let stopped = false;
  let hasController = container.controller !== null;
  let reloading = false;

  // The first install takes control of a page that had none: that is not an update, so no reload.
  const onControllerChange = () => {
    if (!hasController) {
      hasController = true;
      return;
    }
    if (reloading) return;
    reloading = true;
    reload();
  };
  container.addEventListener('controllerchange', onControllerChange);

  const announce = (worker: ServiceWorker) => onUpdateReady(() => worker.postMessage({ type: 'SKIP_WAITING' }));

  let removeVisibilityListener = () => {};
  container
    .register(SERVICE_WORKER_URL)
    .then((registration) => {
      if (stopped) return;
      if (registration.waiting && container.controller) announce(registration.waiting);

      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && container.controller) announce(worker);
        });
      });

      // An installed app can stay open for days; look for a new version when it comes back to the front.
      const onVisible = () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', onVisible);
      removeVisibilityListener = () => document.removeEventListener('visibilitychange', onVisible);
    })
    .catch((error: unknown) => console.error('Could not register the service worker.', error));

  return () => {
    stopped = true;
    container.removeEventListener('controllerchange', onControllerChange);
    removeVisibilityListener();
  };
}

/** Registers `/sw.js` after the page has loaded, when this build and browser should. Returns a cleanup. */
export function registerServiceWorker(onUpdateReady: WorkerSession['onUpdateReady']): () => void {
  const allowed = shouldRegisterServiceWorker({
    nodeEnv: process.env.NODE_ENV,
    testMode: isTestMode(),
    workerRequested: testAsksForServiceWorker(window.location.search),
  });
  if (!allowed || !('serviceWorker' in navigator)) return () => {};

  let stop = () => {};
  let cancelled = false;
  const start = () => {
    if (cancelled) return;
    stop = startServiceWorker({
      container: navigator.serviceWorker,
      reload: () => window.location.reload(),
      onUpdateReady,
    });
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });

  return () => {
    cancelled = true;
    window.removeEventListener('load', start);
    stop();
  };
}
