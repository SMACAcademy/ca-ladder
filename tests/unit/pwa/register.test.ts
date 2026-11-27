import { afterEach, describe, expect, it, vi } from 'vitest';
import { testAsksForServiceWorker } from '@/test/testMode';
import { isIos, isIosSafari } from '@/ui/pwa/platform';
import { shouldRegisterServiceWorker, startServiceWorker } from '@/ui/pwa/register';

describe('shouldRegisterServiceWorker', () => {
  it('never registers outside production builds', () => {
    expect(shouldRegisterServiceWorker({ nodeEnv: 'development', testMode: false, workerRequested: false })).toBe(false);
    expect(shouldRegisterServiceWorker({ nodeEnv: 'development', testMode: true, workerRequested: true })).toBe(false);
    expect(shouldRegisterServiceWorker({ nodeEnv: undefined, testMode: false, workerRequested: false })).toBe(false);
  });

  it('registers in production builds', () => {
    expect(shouldRegisterServiceWorker({ nodeEnv: 'production', testMode: false, workerRequested: false })).toBe(true);
  });

  it('in test mode registers only when the page asked for it', () => {
    expect(shouldRegisterServiceWorker({ nodeEnv: 'production', testMode: true, workerRequested: false })).toBe(false);
    expect(shouldRegisterServiceWorker({ nodeEnv: 'production', testMode: true, workerRequested: true })).toBe(true);
  });
});

describe('testAsksForServiceWorker', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads ?__sw=1 in test mode', () => {
    vi.stubEnv('NEXT_PUBLIC_TEST_MODE', '1');
    expect(testAsksForServiceWorker('')).toBe(false);
    expect(testAsksForServiceWorker('?__sw=0')).toBe(false);
    expect(testAsksForServiceWorker('?level=A09.L03&__sw=1')).toBe(true);
  });

  it('is always false outside test mode', () => {
    vi.stubEnv('NEXT_PUBLIC_TEST_MODE', '');
    expect(testAsksForServiceWorker('?__sw=1')).toBe(false);
  });
});

/** A minimal stand-in for the browser's worker objects. */
class FakeWorker extends EventTarget {
  state: ServiceWorkerState = 'installing';
  postMessage = vi.fn();
  setState(state: ServiceWorkerState) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class FakeRegistration extends EventTarget {
  waiting: FakeWorker | null = null;
  installing: FakeWorker | null = null;
  update = vi.fn(() => Promise.resolve());
  startInstall(worker: FakeWorker) {
    this.installing = worker;
    this.dispatchEvent(new Event('updatefound'));
  }
}

class FakeContainer extends EventTarget {
  controller: object | null;
  registration = new FakeRegistration();
  register = vi.fn<(url: string) => Promise<FakeRegistration>>(() => Promise.resolve(this.registration));
  constructor(controller: object | null) {
    super();
    this.controller = controller;
  }
  controllerChanged() {
    this.controller = {};
    this.dispatchEvent(new Event('controllerchange'));
  }
}

function start(container: FakeContainer) {
  const reload = vi.fn();
  const onUpdateReady = vi.fn();
  const stop = startServiceWorker({ container: container as unknown as ServiceWorkerContainer, reload, onUpdateReady });
  return { reload, onUpdateReady, stop };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

// startServiceWorker also listens on `document` once registered; the node test environment has none.
vi.stubGlobal('document', new EventTarget());

describe('startServiceWorker', () => {
  it('registers /sw.js', async () => {
    const container = new FakeContainer(null);
    start(container);
    await settled();
    expect(container.register).toHaveBeenCalledWith('/sw.js');
  });

  it('does not announce or reload on the very first install', async () => {
    const container = new FakeContainer(null);
    const { reload, onUpdateReady } = start(container);
    await settled();

    const worker = new FakeWorker();
    container.registration.startInstall(worker);
    worker.setState('installed');
    container.controllerChanged(); // the new worker claims the page
    expect(onUpdateReady).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('announces an update once it is installed and a worker already controls the page', async () => {
    const container = new FakeContainer({});
    const { onUpdateReady } = start(container);
    await settled();

    const worker = new FakeWorker();
    container.registration.startInstall(worker);
    expect(onUpdateReady).not.toHaveBeenCalled(); // still installing
    worker.setState('installed');
    expect(onUpdateReady).toHaveBeenCalledTimes(1);

    const apply = onUpdateReady.mock.calls[0]?.[0] as () => void;
    apply();
    expect(worker.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('announces a worker that was already waiting when the page opened', async () => {
    const container = new FakeContainer({});
    const waiting = new FakeWorker();
    waiting.state = 'installed';
    container.registration.waiting = waiting;
    const { onUpdateReady } = start(container);
    await settled();
    expect(onUpdateReady).toHaveBeenCalledTimes(1);
  });

  it('reloads once when a new worker takes over, however many times the event fires', async () => {
    const container = new FakeContainer({});
    const { reload } = start(container);
    await settled();
    container.controllerChanged();
    container.controllerChanged();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('after a first install, a later takeover reloads once', async () => {
    const container = new FakeContainer(null);
    const { reload } = start(container);
    await settled();
    container.controllerChanged(); // first install claims the page
    expect(reload).not.toHaveBeenCalled();
    container.controllerChanged(); // a later update takes over
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('stops listening when stopped', async () => {
    const container = new FakeContainer({});
    const { reload, stop } = start(container);
    await settled();
    stop();
    container.controllerChanged();
    expect(reload).not.toHaveBeenCalled();
  });

  it('logs and carries on when registration fails', async () => {
    const container = new FakeContainer(null);
    container.register.mockImplementation(() => Promise.reject(new Error('blocked')));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    start(container);
    await settled();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});

describe('iOS detection', () => {
  const SAFARI =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const CHROME_IOS =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1';
  const MAC_SAFARI =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  const ANDROID =
    'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';

  it('recognises iPhone Safari', () => {
    expect(isIosSafari(SAFARI, 'iPhone', 5)).toBe(true);
  });

  it('recognises iPadOS Safari, which reports itself as a Mac with a touch screen', () => {
    expect(isIos(MAC_SAFARI, 'MacIntel', 5)).toBe(true);
    expect(isIosSafari(MAC_SAFARI, 'MacIntel', 5)).toBe(true);
  });

  it('does not treat a Mac, Android or another iOS browser as iOS Safari', () => {
    expect(isIosSafari(MAC_SAFARI, 'MacIntel', 0)).toBe(false);
    expect(isIosSafari(ANDROID, 'Linux armv8l', 5)).toBe(false);
    expect(isIosSafari(CHROME_IOS, 'iPhone', 5)).toBe(false);
  });
});
