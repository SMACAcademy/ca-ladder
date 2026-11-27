'use client';

import { usePathname } from 'next/navigation';
import { useCallback, useEffect, type ReactNode } from 'react';
import { useHydrated, useMediaQuery } from '@/ui/components/useMediaQuery';
import { startOutlineLoad } from '@/ui/outline';
import { StoreGate } from '@/ui/store/StoreGate';
import { useStoreStatus } from '@/ui/store/StoreProvider';
import { InstallHint } from '@/ui/pwa/InstallHint';
import { OnlineBadge } from '@/ui/pwa/OnlineBadge';
import { UpdateToast } from '@/ui/pwa/UpdateToast';
import { routes, samePath } from '@/ui/routes';
import { BottomNav } from './BottomNav';
import { CommandPalette } from './CommandPalette';
import { OutlineGate } from './OutlineGate';
import { Sidebar } from './Sidebar';
import { ShortcutsSheet } from './ShortcutsSheet';
import { PageTitleProvider, TopBar } from './TopBar';
import { OpenPaletteProvider, useShortcuts } from './useShortcuts';

export const STORAGE_WARNING =
  'Progress will not be saved on this device after you close the app. Export a backup from Settings.';

/** Shown on every screen while the app runs on the in-memory store; cannot be dismissed. */
function StorageWarning() {
  const state = useStoreStatus();
  if (state.status !== 'ready' || state.snapshot.store.persistent) return null;
  return (
    <aside aria-label="Storage warning" className="border-b border-divider bg-warning-bg text-warning-fg">
      <p className="mx-auto max-w-2xl px-4 py-3 text-sm font-medium">{STORAGE_WARNING}</p>
    </aside>
  );
}

/**
 * Ctrl K ("Go to…") and "?" (the shortcuts) on every screen and at every width. The open overlay is kept
 * here, around the app rather than in it, so opening one re-renders only the overlays: `children` and the
 * opener given to the sidebar stay the same.
 */
function ShortcutsHost({ children }: { children: ReactNode }) {
  const { overlay, setOverlay } = useShortcuts();
  const openPalette = useCallback(() => setOverlay('palette'), [setOverlay]);
  const closeOverlay = useCallback(() => setOverlay(null), [setOverlay]);
  return (
    <OpenPaletteProvider value={openPalette}>
      {children}
      <CommandPalette open={overlay === 'palette'} onClose={closeOverlay} />
      <ShortcutsSheet open={overlay === 'shortcuts'} onClose={closeOverlay} />
    </OpenPaletteProvider>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  // The outline is fetched while the store opens; OutlineGate still gates rendering and offers the retry.
  useEffect(() => {
    startOutlineLoad();
  }, []);
  // Below 1024 px: one column with the bottom navigation. From 1024 px: the sidebar, then the top bar over the content.
  // The sidebar and the top bar (and the progress they show) are mounted from 1024 px only. Before hydration the
  // width is not known: the static HTML carries both navigations, and CSS shows the one that fits.
  const wide = useMediaQuery('(min-width: 64rem)');
  const hydrated = useHydrated();
  const sidebar = wide || !hydrated;
  // The landing page stands alone: no navigation, and nothing it shows waits on the store or the outline.
  const bare = samePath(usePathname(), routes.welcome);
  if (bare) return <>{children}</>;
  return (
    <ShortcutsHost>
      <PageTitleProvider>
        <div className={`min-h-dvh ${sidebar ? 'lg:grid lg:grid-cols-[216px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]' : ''}`}>
          <a
            href="#main"
            className="sr-only z-50 print:hidden rounded-control bg-accent px-4 py-3 text-accent-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            Skip to content
          </a>
          {sidebar ? <Sidebar /> : null}
          <div className="flex min-h-dvh min-w-0 flex-col">
            {sidebar ? <TopBar /> : null}
            <div className="print:hidden">
              <UpdateToast />
              <OnlineBadge />
              <StorageWarning />
              <InstallHint />
            </div>
            <main
              id="main"
              tabIndex={-1}
              className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] focus:outline-none lg:max-w-[1200px] lg:px-8 lg:pt-6 lg:pb-10"
            >
              <StoreGate>
                <OutlineGate>{children}</OutlineGate>
              </StoreGate>
            </main>
          </div>
          <BottomNav besideSidebar={sidebar} />
        </div>
      </PageTitleProvider>
    </ShortcutsHost>
  );
}
