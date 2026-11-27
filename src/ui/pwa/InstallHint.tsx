'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Button } from '@/ui/components/Button';
import { useStoreStatus } from '@/ui/store/StoreProvider';
import { isIosSafari } from './platform';

/** The install prompt Chromium browsers hand over (not in the DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const IOS_INSTALL_HINT = 'Add to Home Screen from the Share menu to install this app.';
const PROMPT_HINT = 'Install the app to open it from your home screen, even offline.';

/** How the app is being viewed. 'installed' is also what the server and the first paint assume, so nothing flashes. */
type Surface = 'installed' | 'ios-browser' | 'browser';

function readSurface(): Surface {
  // Safari on iOS sets `standalone`: true inside an app added to the Home Screen, false in the browser, absent elsewhere.
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone;
  if (iosStandalone === true || window.matchMedia('(display-mode: standalone)').matches) return 'installed';
  if (iosStandalone === false && isIosSafari(navigator.userAgent, navigator.platform, navigator.maxTouchPoints)) return 'ios-browser';
  return 'browser';
}

function subscribeSurface(onChange: () => void): () => void {
  const query = window.matchMedia('(display-mode: standalone)');
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/**
 * Offers to install the app: an "Install app" button where the browser allows it, or the
 * Add to Home Screen steps on iOS Safari. Closing it is remembered on this device; it is never
 * shown in the installed app, and never over a level.
 */
export function InstallHint() {
  const state = useStoreStatus();
  const pathname = usePathname();
  const surface = useSyncExternalStore(subscribeSurface, readSurface, (): Surface => 'installed');
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (state.status !== 'ready') return null;
  const { store, settings } = state.snapshot;
  if (surface === 'installed' || closed || settings.installHintDismissed) return null;
  if (!promptEvent && surface !== 'ios-browser') return null;
  if (/^\/play(\/|$)/.test(pathname)) return null;

  const dismiss = () => {
    setClosed(true);
    store
      .setSettings({ installHintDismissed: true })
      .catch((error: unknown) => console.error('Could not save the choice on this device.', error));
  };

  const install = async () => {
    if (!promptEvent) return;
    // The browser lets each prompt event be used once.
    setPromptEvent(null);
    try {
      await promptEvent.prompt();
      await promptEvent.userChoice;
    } catch (error) {
      console.error('The install prompt failed.', error);
    }
  };

  return (
    <aside aria-label="Install app" className="border-b border-divider bg-accent-soft text-fg">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2">
        <p className="min-w-0 flex-1 text-sm font-medium">{promptEvent ? PROMPT_HINT : IOS_INSTALL_HINT}</p>
        {promptEvent ? <Button onClick={() => void install()}>Install app</Button> : null}
        <Button variant="ghost" onClick={dismiss}>
          Dismiss
        </Button>
      </div>
    </aside>
  );
}
