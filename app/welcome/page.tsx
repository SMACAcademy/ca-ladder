import type { Metadata } from 'next';
import { landingStats } from '@/ui/buildOutlineIds';
import { shareMetadata } from '@/ui/shareMetadata';
import { WelcomePage } from '@/ui/welcome/WelcomePage';

export const metadata: Metadata = {
  ...shareMetadata,
  title: 'CA Ladder · Climb CA Foundation, one rung at a time',
  description:
    'Lessons, fresh questions every attempt and exam-style mocks for all four CA Foundation papers. Free, open source, no sign-in, and it works offline.',
};

export default function Welcome() {
  return <WelcomePage stats={landingStats()} />;
}
