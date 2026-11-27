'use client';

import { lazy, Suspense, type ReactNode } from 'react';
import { ToastProvider } from '@/ui/components/Toast';
import { StoreProvider } from '@/ui/store/StoreProvider';
import { ThemeProvider } from '@/ui/theme/ThemeProvider';
import { AppShell } from './AppShell';

/**
 * Test mode only: the `window.__fl` bridge for end-to-end tests. The condition is written out (not
 * `isTestMode()`) so the bundler sees a constant and leaves the bridge out of production builds.
 */
const TestBridge =
  process.env.NEXT_PUBLIC_TEST_MODE === '1' ? lazy(() => import('@/test/TestBridge').then((m) => ({ default: m.TestBridge }))) : null;

/** Client-side providers and the app frame, rendered by the (server) root layout. */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      {TestBridge ? (
        <Suspense fallback={null}>
          <TestBridge />
        </Suspense>
      ) : null}
      <ThemeProvider>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </ThemeProvider>
    </StoreProvider>
  );
}
