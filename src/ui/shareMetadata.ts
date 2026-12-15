import type { Metadata } from 'next';
import { SITE_ORIGIN } from '@/ui/about';
import { withBase } from '@/ui/basePath';

const TITLE = 'CA Ladder · Climb CA Foundation, one rung at a time';
const TEXT =
  'Free practice for all four CA Foundation papers: short lessons, fresh questions every attempt and exam-style mocks. Works offline, no sign-in.';
const IMAGE = {
  url: withBase('/share/ca-ladder.png'),
  width: 1200,
  height: 630,
  alt: 'CA Ladder: climb CA Foundation, one rung at a time. Accounting, Business Laws, Quantitative Aptitude, Business Economics.',
};

/**
 * The link preview on LinkedIn, WhatsApp, X and others (the picture is public/share/, drawn by
 * scripts/build-share-image.mjs). Only the addresses people share carry it, Home and the landing page: on every page
 * it would add about 180 KB to the offline shell. The tags need full addresses, made from the live site's origin.
 */
export const shareMetadata: Pick<Metadata, 'metadataBase' | 'openGraph' | 'twitter'> = {
  metadataBase: new URL(SITE_ORIGIN),
  openGraph: {
    type: 'website',
    siteName: 'CA Ladder',
    title: TITLE,
    description: TEXT,
    url: withBase('/'),
    locale: 'en_IN',
    images: [IMAGE],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: TEXT, images: [IMAGE] },
};
