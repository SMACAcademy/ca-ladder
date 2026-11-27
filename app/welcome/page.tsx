import type { Metadata } from 'next';
import { landingStats } from '@/ui/buildOutlineIds';
import { WelcomePage } from '@/ui/welcome/WelcomePage';

export const metadata: Metadata = {
  title: 'Foundation Ladder · Climb CA Foundation, one rung at a time',
  description:
    'Lessons, fresh questions every attempt and exam-style mocks for all four CA Foundation papers. Free, open source, no sign-in, and it works offline.',
};

export default function Welcome() {
  return <WelcomePage stats={landingStats()} />;
}
