import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { withBase } from '@/ui/basePath';
import { AppProviders } from '@/ui/shell/AppProviders';
import { THEME_COLORS, themeScript } from '@/ui/theme/themeScript';
import './globals.css';

export const metadata: Metadata = {
  title: 'CA Ladder',
  description: 'Learn and practise the whole CA course, Foundation to Final, one small step at a time.',
  manifest: withBase('/manifest.webmanifest'),
  icons: {
    icon: [
      { url: withBase('/icons/icon.svg'), type: 'image/svg+xml' },
      { url: withBase('/icons/favicon-48.png'), sizes: '48x48', type: 'image/png' },
    ],
    apple: withBase('/icons/apple-touch-icon.png'),
  },
  appleWebApp: { capable: true, title: 'CA Ladder', statusBarStyle: 'default' },
};

// Self-hosted variable fonts (SIL OFL, see public/fonts/OFL.txt), so the build needs no network
// and the files join the offline shell. QuantMaster sets everything in Inter; Lumen uses Outfit for
// headings (src/ui/theme/tokens.css picks them through --font-inter and --font-outfit). The options
// must be literals; the unicode-range is the Latin subset each file holds, so other characters fall
// back to the system font. The Inter file also carries the rupee sign (U+20B9, copied from Inter's
// latin-ext subset); Outfit has no rupee glyph, so in Lumen headings it comes from the system font.
// Outfit is not preloaded: QuantMaster never uses it, and the offline shell precaches it anyway.
const inter = localFont({
  src: '../src/fonts/Inter-Variable.woff2',
  weight: '100 900',
  variable: '--font-inter',
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+20B9, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});
const outfit = localFont({
  src: '../src/fonts/Outfit-Variable.woff2',
  weight: '100 900',
  variable: '--font-outfit',
  preload: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD' }],
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The inline script sets data-skin, data-theme and the motion class before first paint.
    <html lang="en" className={`${inter.variable} ${outfit.variable}`} suppressHydrationWarning>
      <head>
        {/*
          The browser frame's colour: the default look's page background in each mode. Before first paint
          the inline script puts a meta with the saved look's colour ahead of these (see FRAME_META_ID); once
          the app starts, ThemeProvider sets every theme-color meta to the chosen look and theme. Rendered here rather than
          through `viewport.themeColor`, which Next renders again on every navigation and so would undo that.
        */}
        <meta name="theme-color" media="(prefers-color-scheme: light)" content={THEME_COLORS.quantmaster.light} />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content={THEME_COLORS.quantmaster.dark} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-bg text-fg antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
