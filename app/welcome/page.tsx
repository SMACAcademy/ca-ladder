import type { Metadata } from 'next';
import { landingStats } from '@/ui/buildOutlineIds';
import { shareMetadata } from '@/ui/shareMetadata';
import { WelcomePage } from '@/ui/welcome/WelcomePage';

export const metadata: Metadata = {
  ...shareMetadata,
  title: 'CA Ladder · Climb the CA course, one rung at a time',
  description:
    'Lessons, cards and practice for every paper of CA Foundation, Intermediate and Final, with the whole path from registration to membership. Free, open source, no sign-in, and it works offline.',
};

export default function Welcome() {
  return <WelcomePage stats={landingStats()} />;
}
